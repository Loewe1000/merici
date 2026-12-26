// Zeichnet die Teile der Auslage als SVG: Glas mit Rand, Winkelbögen, gleich lange Seiten in gleicher Farbe.
import { PAARE, skizzenWinkel, vieleck } from "./form.js";

/** Glasfarben für Auslage und Blüten */
export const GLAS = ["#2f74d6", "#f2a62b", "#dc4450", "#2ea56c", "#8c58c9", "#22aebf", "#ec7db0"];
export const TINTE = "#1e2436";
/** Farben für gleich lange Seiten: erstes und zweites Paar. Kontrast zu jedem Glas mindestens 3 : 1, auch bei Farbfehlsichtigkeit verschieden */
export const SEITE = ["#c23a08", "#1b52d6"];
/** So viel Weiß ist im Glas der Auslage, damit Seiten und Zahlen sich abheben */
export const GLASHELL = 0.6;
/** Farbe der Tipps: Ring der Blüte und Ecke am Teil */
export const HINWEIS = "#2b76c9";
/** Farbe der Notizen des Kindes, dazu ein gestrichelter Bogen: So sind sie auch ohne Farbe von aufgedruckten Zahlen zu unterscheiden */
export const NOTIZ = "#0c6a70";
const misch = (hex, zu, k) => "#" + [1, 3,
  5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + parseInt(zu.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0"))
    .join("");
const hell = (f, k) => misch(GLAS[f], "#ffffff", k);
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

/** Schriftgröße der Gradzahlen in einem Platz von b × h Pixeln */
export const schriftFuer = (b, h) => Math.max(14, Math.min(b * 0.1, h * 0.14, 28));
/** halbe Breite einer Gradzahl in Jost fett: je Ziffer 0,59, das Gradzeichen 0,42 der Schriftgröße */
const halbeBreite = (wort, schrift) => (schrift * ((wort.length - 1) * 0.59 + 0.42)) / 2;

/** Platz um die Skizze, reicht für die Spitzen des Rands */
export const rand = (schrift) => schrift * 0.24 + 2;
const strichFuer = (schrift) => Math.max(2, schrift * 0.13);
/** So weit reicht Seite i nach innen: Seiten mit Partner sind farbig und breiter als die ohne */
export const seitenBreite = (t, i, schrift, bunt = true) => strichFuer(schrift) * (bunt && PAARE[t.art]?.[i] ? 1.15 : 0.45);

let kennung = 0;
/** SVG-Text. gewaehlt: Nummer der gewählten Ecke. schrift in Pixeln. bunt: gleich lange Seiten haben dieselbe Farbe.
    zeig: Nummer der Ecke, die ein Tipp blau markiert. notiz: { Ecke: Text }, vom Kind geschrieben */
export function zeichneTeil(t, b, h, schrift, gewaehlt = -1, bunt = true, zeig = -1, notiz = {}) {
  const strich = strichFuer(schrift),
    p = skizze(t, b, h, rand(schrift)),
    n = p.length,
    dick = p.map((_, i) => seitenBreite(t, i, schrift, bunt)),
    m = [p.reduce((s, q) => s + q[0], 0) / n, p.reduce((s, q) => s + q[1], 0) / n],
    weg = "M" + p.map((q) => q.map(z).join(" ")).join("L") + "Z";
  let aus = `<path d="${weg}" fill="${hell(t.farbe, GLASHELL)}" stroke="none"/>`;
  aus += `<path d="${weg}" fill="#fff" opacity=".28" transform="translate(${z(m[0])} ${z(m[1])}) scale(.8) translate(${z(-m[0])} ${z(-m[1])})"/>`;
  let marke = "",
    gewaehlte = null; // Ecke mit dunklem Feld
  // Notizen werden kleiner, wenn sonst Zahlen aneinanderstoßen oder nicht in ihre Ecke passen
  let ecken;
  for (const k of [1, 0.9, 0.8, 0.72, 0.65]) {
    ecken = p.map((_, i) => legeEcke(i, schrift * k));
    if (!Object.keys(notiz).length || ecken.every((a) => a.passt && ecken.every((c) => a === c || !stoesst(a.q, c.q)))) break;
  }
  const worte = ecken.map((x) => x.q).filter(Boolean);
  /** Alles zu Ecke i. q: Zahl daran mit Mitte, halber Breite und Höhe. r: Bogen */
  function legeEcke(i, klein) {
    const e = p[i],
      u = eins(e, p[(i + 1) % n]),
      v = eins(e, p[(i + n - 1) % n]),
      seite = Math.min(u[2], v[2]),
      halb = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]))) / 2,
      mi = norm([u[0] + v[0], u[1] + v[1]]),
      gedruckt = t.zeigt.includes(i),
      eigen = !gedruckt && notiz[i] !== undefined,
      recht = gedruckt && t.w[i] === 90,
      an = i === gewaehlt,
      aus = { e, u, v, mi, eigen, recht, an, passt: true, r: Math.min(seite * 0.46, schrift * (i === zeig ? 1.8 : recht ? 1.1 : 1.3)) };
    if (recht || !(gedruckt || eigen)) return aus;
    const gross = eigen ? klein : schrift,
      wort = eigen ? (notiz[i] === "?" ? "?" : notiz[i] + "°") : t.w[i] + "°",
      hb = halbeBreite(wort, gross),
      hh = gross * 0.36,
      luft = Math.max(dick[i], dick[(i + n - 1) % n]) + gross * 0.12;
    let d = 4;
    const passt = () => [[-hb, -hh], [hb, -hh], [-hb, hh], [hb, hh]].every(([x, y]) => {
      const q = [mi[0] * d + x, mi[1] * d + y],
        s = Math.atan2(Math.abs(q[0] * mi[1] - q[1] * mi[0]), q[0] * mi[0] + q[1] * mi[1]);
      return s < halb && Math.sin(halb - s) * Math.hypot(...q) > luft;
    });
    while (!passt() && d < seite) d += 1;
    // Bogen knapp hinter der Zahl. Das Gradzeichen steht nur oben rechts, unten rechts ist frei
    const eck = [[-hb, -hh], [hb, -hh], [-hb, hh], [hb - gross * 0.42, hh]].map(([x, y]) => Math.hypot(mi[0] * d + x, mi[1] * d + y));
    aus.r = Math.min(seite * 0.8, Math.max(...eck) + strich * 0.5 + 1);
    aus.passt = d < seite * 0.75;
    aus.q = { x: e[0] + mi[0] * d, y: e[1] + mi[1] * d, hb: hb * 1.05, hh, wort, an, eigen, gross };
    return aus;
  }
  ecken.forEach(({ e, u, v, mi, r, eigen, recht, an }, i) => {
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
      aus += `<path d="M${z(e[0])} ${z(e[1])}L${bogen}Z" fill="${i === zeig ? "#b5d7fb" : "#fff"}" opacity="${i === zeig ? 1 : 0.62}"/>`;
      aus += `<path d="M${bogen}" fill="none" stroke="${eigen ? NOTIZ : TINTE}"
        stroke-width="${z(strich * (eigen ? 0.9 : 0.62))}"${eigen ? ` stroke-dasharray="${z(strich * 1.5)} ${z(strich * 1.1)}"` : ""}/>`;
    }
    if (i === zeig)
      for (const [farbe, breit] of [["#fff", 3.2], [HINWEIS, 1.8]])
        marke += `<path d="M${bogen}" fill="none" stroke="${farbe}" stroke-width="${z(strich * breit)}"/>`;
    if (recht) {
      const [x, y] = [e[0] + mi[0] * r * 0.58, e[1] + mi[1] * r * 0.58];
      const punkt = `<circle cx="${z(x)}" cy="${z(y)}" r="${z(strich * 0.85)}" fill="${an ? "#fff" : TINTE}"/>`;
      if (an) gewaehlte.punkt = punkt;
      else aus += punkt;
    }
  });
  if (t.achse) aus += achse(p, schrift * 0.36, strich);
  // zwei Zahlen, die sich berühren, rücken etwas auseinander
  for (const a of worte)
    for (const c of worte) {
      const eng = a.hh + c.hh + 1.2 - Math.abs(a.y - c.y);
      if (a === c || eng <= 0 || Math.abs(a.x - c.x) > a.hb + c.hb) continue;
      const s = (Math.min(eng, schrift * 0.8) / 2) * (a.y < c.y ? -1 : 1);
      a.y += s;
      c.y -= s;
    }
  // mit Notizen kreuzen sich Bögen und Zahlen: Unter jeder Zahl liegt dann ein heller Zettel
  if (worte.some((q) => q.eigen))
    for (const q of worte)
      if (!q.an)
        aus += `<rect x="${z(q.x - q.hb)}" y="${z(q.y - q.hh)}" width="${z(2 * q.hb)}" height="${z(2 * q.hh)}" rx="${z(q.hh * 0.6)}"
          fill="#fff" opacity=".9"/>`;
  if (gewaehlte) aus += dunklesFeld(gewaehlte, worte);
  aus += marke + seiten(p, dick, strich / 2, bunt ? PAARE[t.art] : null);
  const zahl = (q) =>
    `<text fill="${q.an ? "#fff" : q.eigen ? NOTIZ : TINTE}" font-size="${z(q.gross)}" ` +
    `x="${z(q.x)}" y="${z(q.y + q.gross * 0.35)}">${q.wort}</text>`;
  const texte = worte.map(zahl).join("");
  return `<svg width="${b}" height="${h}" viewBox="0 0 ${b} ${h}" aria-hidden="true">${aus}
    <g class="gradzahl" text-anchor="middle" font-weight="700">${texte}</g></svg>`;
}
/** Berühren sich zwei Zahlen fast? */
const stoesst = (a, c) => !!a && !!c && Math.abs(a.x - c.x) < a.hb + c.hb + 1 && Math.abs(a.y - c.y) < a.hh + c.hh + 1;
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
/** Rand aus einem Streifen je Seite, an den Ecken auf Gehrung. Seiten ohne Partner zuerst, damit die farbigen durchgehen */
function seiten(p, innen, aussen, paar) {
  const n = p.length,
    umlauf = Math.sign(p.reduce((s, q, i) => s + q[0] * p[(i + 1) % n][1] - p[(i + 1) % n][0] * q[1], 0)),
    kante = p.map((q, i) => eins(q, p[(i + 1) % n])),
    versetzt = (d) => p.map((q, i) => {
      // Schnitt der beiden um d nach innen versetzten Seiten an Ecke i
      const u = kante[(i + n - 1) % n],
        v = kante[i],
        det = u[0] * v[1] - u[1] * v[0],
        [a, b] = [d[(i + n - 1) % n] * umlauf, d[i] * umlauf];
      return [q[0] + (v[0] * a - u[0] * b) / det, q[1] + (v[1] * a - u[1] * b) / det];
    }),
    I = versetzt(innen),
    A = versetzt(innen.map(() => -aussen));
  return p.map((_, i) => i).sort((i, k) => (paar?.[i] ?? 0) - (paar?.[k] ?? 0)).map((i) => {
    const k = (i + 1) % n,
      farbe = SEITE[(paar?.[i] ?? 0) - 1] ?? TINTE;
    return `<path d="${linie(A[i], A[k], I[k], I[i])}Z" fill="${farbe}" stroke="${farbe}" stroke-width=".4" stroke-linejoin="round"/>`;
  }).join("");
}
/** Symmetrieachse des Drachenvierecks durch Ecke 0 und 2, gestrichelt und etwas länger als die Figur */
function achse([a, , c], ueber, strich) {
  const [x, y] = eins(a, c);
  return `<path d="${linie([a[0] - x * ueber, a[1] - y * ueber], [c[0] + x * ueber, c[1] + y * ueber])}" stroke="${TINTE}"
    stroke-width="${z(strich * 0.7)}" stroke-dasharray="${z(strich * 2.6)} ${z(strich * 1.7)}" fill="none"/>`;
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
