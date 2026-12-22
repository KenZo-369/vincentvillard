const ruhig = matchMedia("(prefers-reduced-motion: reduce)").matches;
const istVideo = (pfad) => pfad.endsWith(".mp4");
const standbild = (pfad) => pfad.replace(".mp4", ".jpg");

function stummesVideo(pfad) {
  const v = document.createElement("video");
  v.muted = v.loop = v.playsInline = true;
  v.src = pfad;
  return v;
}

/* Videos laufen stumm, solange sie sichtbar sind */
if (!ruhig) {
  const sicht = new IntersectionObserver((eintraege) => {
    for (const { target, isIntersecting } of eintraege) {
      let v = target.querySelector("video");
      if (isIntersecting) {
        if (!v) {
          v = stummesVideo(target.getAttribute("href"));
          target.append(v);
        }
        v.play().catch(() => {});
      } else if (v) v.pause();
    }
  }, { threshold: 0.2 });
  document.querySelectorAll('.reihe a[href$=".mp4"]').forEach((a) => sicht.observe(a));
}

/* Startseite: der Index zeigt rechts das jeweilige Projekt, weich überblendet */
const projektion = document.querySelector(".projektion");
const anfang = projektion.querySelector(".anfang");
const index = document.querySelector(".start ul");
const ebenen = new Map();
let aktiv = anfang;
let wechsel, videostart;

function lasseLaufen(ebene, pfad) {
  if (ruhig) return;
  let v = ebene.querySelector("video");
  if (!v) {
    v = stummesVideo(pfad);
    v.addEventListener("playing", () => ebene.classList.add("laeuft"), { once: true });
    ebene.append(v);
  }
  v.play().catch(() => {});
}

function ebeneFuer(pfad) {
  if (!ebenen.has(pfad)) {
    const ebene = document.createElement("div");
    ebene.className = "ebene";
    const bild = new Image();
    bild.alt = "";
    bild.src = standbild(pfad);
    ebene.append(bild);
    projektion.append(ebene);
    ebenen.set(pfad, ebene);
  }
  return ebenen.get(pfad);
}

function blendeZu(ebene, pfad) {
  clearTimeout(videostart);
  if (ebene === aktiv) return;
  const vorher = aktiv;
  aktiv = ebene;
  const bild = ebene.querySelector("img");
  bild.decode().catch(() => {}).then(() => {
    if (aktiv !== ebene) return;
    projektion.querySelectorAll(".ebene.an").forEach((e) => e.classList.remove("an"));
    ebene.classList.add("an");
    if (vorher !== anfang) vorher.querySelector("video")?.pause();
    /* Das Video beginnt erst, wenn man auf dem Titel verweilt */
    if (pfad && istVideo(pfad)) videostart = setTimeout(() => lasseLaufen(ebene, pfad), 600);
  });
}

const zeigeProjekt = (a, warten) => {
  clearTimeout(wechsel);
  wechsel = setTimeout(() => blendeZu(ebeneFuer(a.dataset.bild), a.dataset.bild), warten);
};
const zeigeAnfang = () => {
  clearTimeout(wechsel);
  wechsel = setTimeout(() => blendeZu(anfang), 150);
};

if (matchMedia("(hover: hover)").matches) {
  index.addEventListener("pointerover", (e) => {
    const a = e.target.closest("a");
    if (a) zeigeProjekt(a, 70);
  });
  index.addEventListener("pointerleave", zeigeAnfang);
  /* Bilder im Voraus laden, damit der Wechsel sofort sitzt */
  addEventListener("load", () => index.querySelectorAll("a").forEach((a) => ebeneFuer(a.dataset.bild)));
}
index.addEventListener("focusin", (e) => {
  if (e.target.matches(":focus-visible")) zeigeProjekt(e.target, 0);
});
index.addEventListener("focusout", zeigeAnfang);

lasseLaufen(anfang, "medien/reloveution-ecke.mp4");
new IntersectionObserver(([e]) => {
  const v = anfang.querySelector("video");
  if (v) e.isIntersecting ? v.play().catch(() => {}) : v.pause();
}).observe(projektion);

/* Grosse Ansicht: Bilder ganz, Videos mit Ton */
const ansicht = document.querySelector(".ansicht");
const buehne = ansicht.querySelector(".buehne");
const alle = [...document.querySelectorAll(".reihe a")];
let nr = 0;

function zeige(n) {
  nr = (n + alle.length) % alle.length;
  const pfad = alle[nr].getAttribute("href");
  const text = alle[nr].querySelector("img").alt;
  let el;
  if (istVideo(pfad)) {
    el = document.createElement("video");
    el.controls = el.loop = el.playsInline = true;
    el.poster = standbild(pfad);
    el.src = pfad;
    el.setAttribute("aria-label", text);
  } else {
    el = new Image();
    el.src = pfad;
    el.alt = text;
  }
  buehne.replaceChildren(el);
  if (istVideo(pfad)) el.play().catch(() => {});
}

alle.forEach((a, i) => a.addEventListener("click", (e) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  ansicht.showModal();
  zeige(i);
}));

const tun = {
  zurueck: () => zeige(nr - 1),
  weiter: () => zeige(nr + 1),
  schliessen: () => ansicht.close(),
};
ansicht.addEventListener("click", (e) => tun[e.target.dataset?.tun]?.());
ansicht.addEventListener("keydown", (e) => {
  if (e.target.tagName === "VIDEO") return;
  if (e.key === "ArrowLeft") tun.zurueck();
  if (e.key === "ArrowRight") tun.weiter();
});
ansicht.addEventListener("close", () => {
  buehne.replaceChildren();
  alle[nr].focus({ preventScroll: true });
  alle[nr].scrollIntoView({ block: "nearest" });
});
