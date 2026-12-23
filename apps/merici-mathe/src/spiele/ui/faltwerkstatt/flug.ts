// Das neue Stück im Heft oder Regal fliegt sichtbar von der Werkbank an seinen Platz.
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { wenigBewegung } from "@schule/kern/src/ui/spiele/gefuehl/funken";

export function fliege(von: Element, ziel: HTMLElement): () => void {
  const bild = ziel.querySelector("svg");
  if (!bild || wenigBewegung() || !("animate" in ziel)) return () => {};
  const a = von.getBoundingClientRect(), z = bild.getBoundingClientRect();
  const flieger = document.createElement("div");
  flieger.className = "fw-flieger";
  flieger.appendChild(bild.cloneNode(true));
  Object.assign(flieger.style, { left: `${z.left}px`, top: `${z.top}px`, width: `${z.width}px`, height: `${z.height}px` });
  document.body.appendChild(flieger);
  ziel.classList.add("fliegt");
  const dx = a.left + a.width * 0.8 - (z.left + z.width / 2), dy = a.top + a.height / 2 - (z.top + z.height / 2);
  const weg = () => { flieger.remove(); ziel.classList.remove("fliegt"); };
  const gross = `translate(${dx}px, ${dy}px) scale(3.5)`;
  const lauf = flieger.animate(
    [
      { transform: `translate(${dx}px, ${dy}px) scale(0.5)`, opacity: 0 },
      { transform: gross, opacity: 1, offset: 0.3 },
      { transform: gross, opacity: 1, offset: 0.55 },
      { transform: "translate(0, 0) scale(1)", opacity: 1 },
    ],
    // erst klappt der Körper in der Szene zu, dann löst sich das Stück
    { duration: 1400, delay: 500, easing: "ease-in-out", fill: "backwards" },
  );
  lauf.onfinish = () => { weg(); klang("plopp"); };
  return weg;
}
