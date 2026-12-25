// Fertige Blüten als kleine Bilder und das Album dazu.
import { blattForm, startForm } from "./form.js";
import { GLAS } from "./zeichnung.js";

const HOECHSTENS = 24;
/** Blüte platzsparend: je Blatt [Farbe, Startwinkel, x, y, x, y …] in Hundertsteln */
export function packe(bluete) {
  let summe = 0;
  return bluete.blaetter.map((b) => {
    const p = b.teil ? blattForm(b.teil.art, b.teil.w, b.ecke) : startForm(b.w).map((q) => q.map((x) => x * 0.9)),
      aus = [b.farbe, summe, ...p.slice(1).flatMap((q) => q.map((x) => Math.round(x * 100)))];
    summe += b.w;
    return aus;
  });
}
export function bild(blaetter, groesse) {
  const teile = blaetter.map(([f, a, ...z]) => {
    const p = [];
    for (let i = 0; i < z.length; i += 2) p.push(z[i] + " " + -z[i + 1]);
    return `<path d="M0 0L${p.join("L")}Z" fill="${GLAS[f] ?? GLAS[0]}" transform="rotate(${-a})"/>`;
  });
  const kopf = `<svg class="bluete" width="${groesse}" height="${groesse}" viewBox="-112 -112 224 224" aria-hidden="true">`,
    scheibe = '<circle r="107" fill="#fbf8ee" stroke="#e0a521" stroke-width="7"/>';
  return `${kopf}${scheibe}<g stroke="#3d4256" stroke-width="5" stroke-linejoin="round">${teile.join("")}</g></svg>`;
}
export function baueAlbum(r) {
  const e = document.createElement("div");
  e.id = "album";
  e.hidden = true;
  r.$("blatt").append(e);
  const liste = () => (Array.isArray(r.lies().blueten) ? r.lies().blueten : []);
  r.hoer(e, "click", (ev) => (ev.target === e || ev.target.closest("button")) && (e.hidden = true));
  return {
    dazu: (b) => r.merke({ blueten: [...liste(), b].slice(-HOECHSTENS) }),
    zu: () => (e.hidden = true),
    zeige() {
      const l = liste();
      e.innerHTML = `<div class="blatt"><h2>Deine Blüten</h2><div class="reihe">${
        l.length ? l.map((b) => bild(b, 92)).reverse().join("") : "<p>Jede Blüte, die du voll machst, kommt hierher.</p>"
      }</div><button class="haupt" type="button">Zurück zum Spiel</button></div>`;
      e.hidden = false;
      e.querySelector("button").focus({ preventScroll: true });
    },
  };
}
