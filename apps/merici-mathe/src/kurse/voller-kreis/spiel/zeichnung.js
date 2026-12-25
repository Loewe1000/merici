// Zeichnet die Teile der Auslage als SVG: Glas mit Bleirand, Winkelbögen, Gleichheitsstriche, Parallelenpfeile.
import { skizzenWinkel, vieleck, ZEICHEN } from "./form.js";

/** Glasfarben für Auslage und Blüten */
export const GLAS = ["#2f74d6", "#f2a62b", "#dc4450", "#2ea56c", "#8c58c9", "#22aebf", "#ec7db0"];
export const TINTE = "#1e2436";
const misch = (hex, zu, k) => "#" + [1, 3,
  5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + parseInt(zu.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0"))
    .join("");
export const hell = (f, k = 0.52) => misch(GLAS[f], "#ffffff", k);
const z = (x) => x.toFixed(1);

/** Lage der Skizze: Drehungen, bei denen die Figur gut in ein breites Feld passt */
const DREHUNG = { stumpf: [0, 180, 12], spitz: [90, 270, 75, 0], drachen: [90, 90, 82], raute: [0, 20, 20], viereck: [0, 180],
  gleichseitig: [0, 180] };
/** Eckpunkte der Skizze in Pixeln, passend in b × h */
export function skizze(t, b, h, rand) {
  const kenn = t.w.reduce((s, x, i) => s + x * (i + 1), t.farbe * 7 + t.w.length),
    wahl = DREHUNG[t.art === "gleichschenklig" ? (t.w[0] < 60 ? "spitz" : "stumpf") : t.art] ?? [0, 0, 180],
    dreh = ((wahl[(kenn / 5) % wahl.length | 0] * Math.PI) / 180) * (t.art === "raute" && t.w[0] < 90 ? -1 : 1),
    spiegel = kenn % 2 && t.art !== "drachen" ? -1 : 1,
    roh = vieleck(t.art, skizzenWinkel(t), 1.5);
  if (t.art === "gleichschenklig") roh.splice(0, 3, ...grundUnten(roh));
  if (t.art === "dreieck" && Math.max(...t.w) >= 90) roh.splice(0, 3, ...schenkelUnten(roh, t.w));
  const p = roh.map(([x, y]) => [spiegel * (x * Math.cos(dreh) - y * Math.sin(dreh)), -(x * Math.sin(dreh) + y * Math.cos(dreh))]),
    x0 = Math.min(...p.map((q) => q[0])),
    x1 = Math.max(...p.map((q) => q[0])),
    y0 = Math.min(...p.map((q) => q[1])),
    y1 = Math.max(...p.map((q) => q[1])),
    k = Math.min((b - 2 * rand) / (x1 - x0), (h - 2 * rand) / (y1 - y0));
  return p.map(([x, y]) => [b / 2 + (x - (x0 + x1) / 2) * k, h / 2 + (y - (y0 + y1) / 2) * k]);
}
/** Recht- oder stumpfwinkliges Dreieck auf seinen längeren Schenkel stellen, so nutzt es das breite Feld */
function schenkelUnten(p, w) {
  const g = w.indexOf(Math.max(...w)),
    k = w.indexOf(Math.min(...w)),
    f = -Math.atan2(p[k][1] - p[g][1], p[k][0] - p[g][0]);
  return p.map(([x, y]) => [x * Math.cos(f) - y * Math.sin(f), x * Math.sin(f) + y * Math.cos(f)]);
}
/** Dreieck so drehen, dass die Seite gegenüber Ecke 0 unten liegt */
function grundUnten(p) {
  const f = -Math.atan2(p[2][1] - p[1][1], p[2][0] - p[1][0]);
  return p.map(([x, y]) => [x * Math.cos(f) - y * Math.sin(f), x * Math.sin(f) + y * Math.cos(f)])
    .map(([x, y], _, l) => (l[0][1] < l[1][1] ? [-x, -y] : [x, y]));
}

let kennung = 0;
/** SVG-Text. gewaehlt: Nummer der gewählten Ecke. schrift in Pixeln */
export function zeichneTeil(t, b, h, schrift, gewaehlt = -1) {
  const strich = Math.max(2, schrift * 0.13),
    zug = schrift * 0.36,
    p = skizze(t, b, h, zug + 2),
    n = p.length,
    m = [p.reduce((s, q) => s + q[0], 0) / n, p.reduce((s, q) => s + q[1], 0) / n],
    weg = "M" + p.map((q) => q.map(z).join(" ")).join("L") + "Z";
  let aus = `<path d="${weg}" fill="${hell(t.farbe, 0.42)}" stroke="none"/>`;
  aus += `<path d="${weg}" fill="#fff" opacity=".28" transform="translate(${z(m[0])} ${z(m[1])}) scale(.8) translate(${z(-m[0])} ${z(-m[1])})"/>`;
  let gewaehlte = null; // Ecke mit dunklem Feld
  const worte = []; // aufgedruckte Größen: { x, y, hb, hh, wort, an }
  for (let i = 0; i < n; i++) {
    const e = p[i],
      u = eins(e, p[(i + 1) % n]),
      v = eins(e, p[(i + n - 1) % n]),
      seite = Math.min(u[2], v[2]),
      halb = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]))) / 2,
      mi = norm([u[0] + v[0], u[1] + v[1]]),
      da = t.zeigt.includes(i),
      recht = da && t.w[i] === 90,
      an = i === gewaehlt;
    let r = Math.min(seite * 0.46, schrift * (recht ? 1.1 : 1.3));
    if (da && !recht) {
      const wort = t.w[i] + "°",
        hb = schrift * 0.265 * wort.length,
        hh = schrift * 0.36;
      let d = 4;
      const passt = () => [[-hb, -hh], [hb, -hh], [-hb, hh], [hb, hh]].every(([x, y]) => {
        const q = [mi[0] * d + x, mi[1] * d + y],
          s = Math.atan2(Math.abs(q[0] * mi[1] - q[1] * mi[0]), q[0] * mi[0] + q[1] * mi[1]);
        return s < halb && Math.sin(halb - s) * Math.hypot(...q) > strich * 0.7 + 1;
      });
      while (!passt() && d < seite) d += 1;
      r = Math.min(seite * 0.7, Math.hypot(Math.abs(mi[0] * d) + hb * 0.8, Math.abs(mi[1] * d) + hh * 0.6) + 3);
      worte.push({ x: e[0] + mi[0] * d, y: e[1] + mi[1] * d, hb: hb * 1.05, hh, wort, an });
    }
    const A = [e[0] + u[0] * r, e[1] + u[1] * r],
      B = [e[0] + v[0] * r, e[1] + v[1] * r],
      sinn = u[0] * v[1] - u[1] * v[0] > 0 ? 1 : 0,
      bogen = `${z(A[0])} ${z(A[1])}A${z(r)} ${z(r)} 0 0 ${sinn} ${z(B[0])} ${z(B[1])}`;
    if (an) {
      const sektor = (r) => `<path clip-path="url(#teil${kennung})" fill="${TINTE}" d="M${z(e[0])} ${z(e[1])}` +
        `L${z(e[0] + u[0] * r)} ${z(e[1] + u[1] * r)}A${z(r)} ${z(r)} 0 0 ${sinn} ${z(e[0] + v[0] * r)} ${z(e[1] + v[1] * r)}Z"/>`;
      aus += `<clipPath id="teil${++kennung}"><path d="${weg}"/></clipPath>`;
      gewaehlte = { e, r, sektor };
    } else {
      aus += `<path d="M${z(e[0])} ${z(e[1])}L${bogen}Z" fill="#fff" opacity=".62"/>`;
      aus += `<path d="M${bogen}" fill="none" stroke="${TINTE}" stroke-width="${z(strich * 0.62)}"/>`;
    }
    if (recht) {
      const [x, y] = [e[0] + mi[0] * r * 0.58, e[1] + mi[1] * r * 0.58];
      const punkt = `<circle cx="${z(x)}" cy="${z(y)}" r="${z(strich * 0.85)}" fill="${an ? "#fff" : TINTE}"/>`;
      if (an) gewaehlte.punkt = punkt;
      else aus += punkt;
    }
  }
  if (t.achse) aus += achse(p, zug, strich);
  let zeichen = `<path d="${weg}" fill="none" stroke="${TINTE}" stroke-width="${z(strich)}" stroke-linejoin="round"/>`;
  (ZEICHEN[t.art] ?? []).forEach((q, i) => {
    if (!q) return;
    const [art, zahl, richtung = 1] = q,
      a = p[i],
      e = eins(a, p[(i + 1) % n]),
      M = [a[0] + (e[0] * e[2]) / 2, a[1] + (e[1] * e[2]) / 2];
    for (let k = 0; k < zahl; k++) {
      const s = (k - (zahl - 1) / 2) * zug * 0.85,
        c = [M[0] + e[0] * s, M[1] + e[1] * s],
        quer = [-e[1] * zug, e[0] * zug];
      const spitz = [e[0] * richtung * zug * 0.45, e[1] * richtung * zug * 0.45];
      const [hin, her] = [1, -1].map((f) => [c[0] + quer[0] * 0.85 * f - spitz[0], c[1] + quer[1] * 0.85 * f - spitz[1]]);
      const d = art === "strich" ? linie([c[0] - quer[0], c[1] - quer[1]], [c[0] + quer[0], c[1] + quer[1]])
        : linie(her, [c[0] + spitz[0], c[1] + spitz[1]], hin);
      zeichen += `<path d="${d}" fill="none" stroke="${TINTE}" stroke-width="${z(strich * 0.95)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
  });
  // zwei Zahlen, die sich berühren, rücken etwas auseinander
  for (const a of worte)
    for (const c of worte) {
      const eng = a.hh + c.hh + 2 - Math.abs(a.y - c.y);
      if (a === c || eng <= 0 || Math.abs(a.x - c.x) > a.hb + c.hb) continue;
      const s = (Math.min(eng, schrift * 0.8) / 2) * (a.y < c.y ? -1 : 1);
      a.y += s;
      c.y -= s;
    }
  if (gewaehlte) aus += dunklesFeld(gewaehlte, worte);
  aus += zeichen;
  const zahl = (q) =>
    `<text fill="${q.an ? "#fff" : TINTE}" font-size="${z(schrift)}" ` +
    `x="${z(q.x + schrift * 0.06)}" y="${z(q.y + schrift * 0.35)}">${q.wort}</text>`;
  const texte = worte.map(zahl).join("");
  return `<svg width="${b}" height="${h}" viewBox="0 0 ${b} ${h}" aria-hidden="true">${aus}
    <g class="gradzahl" text-anchor="middle" font-weight="700">${texte}</g></svg>`;
}
/** Feld der gewählten Ecke mit der ganzen Zahl samt Gradzeichen darin. Läge eine andere Zahl darunter, bleibt es kleiner */
function dunklesFeld({ e, r, sektor, punkt = "" }, worte) {
  const q = worte.find((x) => x.an);
  if (!q) return sektor(r) + punkt;
  const weit = Math.hypot(Math.abs(q.x - e[0]) + q.hb, Math.abs(q.y - e[1]) + q.hh) + 4,
    frei = (x) => Math.hypot(Math.max(0, Math.abs(x.x - e[0]) - x.hb), Math.max(0, Math.abs(x.y - e[1]) - x.hh)) > weit;
  if (worte.every((x) => x === q || frei(x))) return sektor(weit);
  const schild = (x, rand, farbe) => `<rect clip-path="url(#teil${kennung})" x="${z(x.x - x.hb - rand)}" y="${z(x.y - x.hh - rand)}"
    width="${z(2 * (x.hb + rand))}" height="${z(2 * (x.hh + rand))}" rx="${z(x.hh)}" fill="${farbe}"/>`;
  const andere = worte.filter((x) => x !== q && !frei(x)).map((x) => schild(x, 0.6, "#fff"));
  return sektor(r) + schild(q, 1.5, TINTE) + andere.join("") + schild(q, 0, TINTE);
}
/** Symmetrieachse des Drachenvierecks durch Ecke 0 und 2, gestrichelt und etwas länger als die Figur */
function achse([a, , c], ueber, strich) {
  const [x, y] = eins(a, c);
  return `<path d="${linie([a[0] - x * ueber, a[1] - y * ueber], [c[0] + x * ueber, c[1] + y * ueber])}" stroke="${GLAS[0]}"
    stroke-width="${z(strich)}" stroke-dasharray="${z(strich * 2.6)} ${z(strich * 1.7)}" fill="none"/>`;
}
const linie = (...p) => "M" + p.map(([x, y]) => `${z(x)} ${z(y)}`).join("L");
const norm = ([x, y]) => {
  const l = Math.hypot(x, y) || 1;
  return [x / l, y / l];
};
const eins = (a, b) => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, l];
};
