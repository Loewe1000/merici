// Uhrrad: ein Band mit Sekunden, das unter dem Zeiger durchläuft. Ziehen, tippen oder Knöpfe.
import { ENDE } from "./regeln.js";

const PFEIL = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
/** beiZeit(t): das Kind hat gedreht */
export function baueRad(r, halter, beiZeit) {
  halter.innerHTML =
    `<button class="taste" type="button" aria-label="Eine Sekunde zurück">${PFEIL("M15 5l-7 7 7 7")}</button>` +
    '<div class="band" role="slider" tabindex="0" aria-label="Uhrrad, Zeit in Sekunden" aria-valuemin="0" aria-valuemax="12"><svg ' +
      'aria-hidden="true"></svg><b></b></div>' +
    `<button class="taste" type="button" aria-label="Eine Sekunde vor">${PFEIL("M9 5l7 7-7 7")}</button>`;
  const [zurueck, band, vor] = halter.children,
    [streifen, jetzt] = band.children;
  let t = 0,
    offen = true,
    zug = null,
    ziel = null,
    bild = 0;
  const schritt = () => Math.max(46, Math.min(66, band.clientWidth / 7)); // Pixel je Sekunde
  function zeige(neu) {
    t = Math.max(0, Math.min(ENDE, neu));
    const B = band.clientWidth,
      H = band.clientHeight,
      s = schritt(),
      mitte = jetzt.offsetWidth / 2 + 9;
    let aus = "";
    for (let i = 0; i <= ENDE * 2; i++) {
      const x = B / 2 + (i / 2 - t) * s;
      if (x < 12 || x > B - 12 || Math.abs(x - B / 2) < mitte) continue; // unter dem Zeiger steht die Zeit groß
      aus += i % 2 ? `<path d="M${x.toFixed(1)} ${H * 0.34}v${H * 0.32}"/>`
        : `<text x="${x.toFixed(1)}" y="${H / 2}" dy="0.36em" text-anchor="middle">${i / 2}</text>`;
    }
    streifen.innerHTML = aus;
    const n = Math.round(t);
    jetzt.textContent = n + "\u202fs";
    band.setAttribute("aria-valuenow", String(n));
  }
  const dreh = (neu) => (zeige(neu), beiZeit(t));
  /** weich auf eine ganze Sekunde rollen */
  function rolle(auf) {
    ziel = Math.max(0, Math.min(ENDE, auf));
    cancelAnimationFrame(bild);
    let alt = performance.now();
    const lauf = (z) => {
      if (ziel === null) return;
      const d = ziel - t,
        s = Math.min(1, (z - alt) / 75);
      alt = z;
      if (Math.abs(d) < 0.015) return dreh(ziel), void (ziel = null);
      dreh(t + d * s);
      bild = requestAnimationFrame(lauf);
    };
    bild = requestAnimationFrame(lauf);
  }
  const knopf = (d) => () => {
    if (!offen) return;
    r.klang.tipp();
    rolle(Math.round(ziel ?? t) + d);
  };
  r.beiMass(() => zeige(t));
  r.hoer(zurueck, "click", knopf(-1));
  r.hoer(vor, "click", knopf(1));
  r.hoer(band, "pointerdown", (e) => {
    if (!offen || zug || (e.button ?? 0) > 0) return;
    ziel = null;
    zug = { id: e.pointerId, x: e.clientX, t, weit: false, takt: Math.round(t) };
    band.setPointerCapture(e.pointerId);
  });
  r.hoer(band, "pointermove", (e) => {
    if (!zug || e.pointerId !== zug.id) return;
    const d = e.clientX - zug.x;
    if (!zug.weit && Math.abs(d) < 5) return;
    zug.weit = true;
    dreh(zug.t - d / schritt());
    if (Math.round(t) !== zug.takt) (zug.takt = Math.round(t)), r.klang.ton(900, { dauer: 0.03, staerke: 0.03, art: "square" });
  });
  const los = (e) => {
    if (!zug || e.pointerId !== zug.id) return;
    const q = band.getBoundingClientRect(),
      z = zug;
    zug = null;
    if (z.weit) return rolle(Math.round(t));
    rolle(Math.round(t + (e.clientX - q.left - q.width / 2) / schritt()));
  };
  r.hoer(band, "pointerup", los);
  r.hoer(band, "pointercancel", () => zug && ((zug = null), rolle(Math.round(t))));
  r.hoer(band, "keydown", (e) => {
    const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
    if (d && offen) (e.preventDefault(), e.stopPropagation(), rolle(Math.round(ziel ?? t) + d));
  });
  return {
    zeige,
    rolle,
    zeit: () => t,
    ruht: () => !zug && ziel === null,
    halt() {
      ziel = zug = null;
      cancelAnimationFrame(bild);
    },
    offen(ja) {
      offen = ja;
      if (!ja) (ziel = zug = null), cancelAnimationFrame(bild);
      halter.classList.toggle("zu", !ja);
      zurueck.disabled = vor.disabled = !ja;
    },
  };
}
