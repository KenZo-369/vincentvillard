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

/* Startseite: der Index projiziert das jeweilige Projekt */
const projektion = document.querySelector(".projektion");
const START = "medien/reloveution-ecke.mp4";
let aktuell = "";

function projiziere(pfad) {
  if (pfad === aktuell) return;
  aktuell = pfad;
  const bild = new Image();
  bild.alt = "";
  bild.src = standbild(pfad);
  bild.decode().catch(() => {}).then(() => {
    if (pfad !== aktuell) return;
    projektion.classList.toggle("projekt-bild", pfad !== START);
    projektion.replaceChildren(bild);
    if (istVideo(pfad) && !ruhig) {
      const v = stummesVideo(pfad);
      v.addEventListener("playing", () => { if (pfad === aktuell) projektion.replaceChildren(v); }, { once: true });
      v.play().catch(() => {});
    }
  });
}
projiziere(START);

const index = document.querySelector(".start ul");
if (matchMedia("(hover: hover)").matches) {
  index.addEventListener("pointerover", (e) => {
    const a = e.target.closest("a");
    if (a) projiziere(a.dataset.bild);
  });
  index.addEventListener("pointerleave", () => projiziere(START));
}
index.addEventListener("focusin", (e) => {
  if (e.target.matches(":focus-visible")) projiziere(e.target.dataset.bild);
});
index.addEventListener("focusout", () => projiziere(START));

new IntersectionObserver(([e]) => {
  const v = projektion.querySelector("video");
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
