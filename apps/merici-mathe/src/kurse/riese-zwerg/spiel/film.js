// Der Gang durch Bogen und Hindernis als fertiger Film: Vor dem Loslaufen wird jede Bewegung samt Kamera in Schritten von 1/60 s
// durchgerechnet und aufgezeichnet. Beim Abspielen wird nichts mehr gebaut, und rückwärts geht es genauso. Ohne three.js.
import { hang, imBogen, planBlick, rechts, stationsBlick, winzig, zielBlick } from "./strecke.js";

export const BILDER = 60;
const DT = 1 / BILDER,
  misch = (a, b, k) => a + (b - a) * k,
  klemm = (x, a, b) => Math.max(a, Math.min(b, x)),
  sanft = (t) => t * t * (3 - 2 * t),
  raus = (t) => 1 - (1 - t) ** 2,
  glocke = (t) => Math.sin(Math.PI * t),
  GREIFT = 0.65, // so hoch kommen die Hände im Stand
  SPRUNG = 0.35; // so hoch springt er aus dem Stand. Zusammen: Er greift genau so hoch, wie er groß ist
/** Arm der Länge 1 in der Haltung a (0 hängt, 1 streckt sich nach oben): So viel länger ist er dabei */
export const armLang = (a) => 1 + 0.75 * a * a;
/** Höhe der Hände über den Füßen bei der Haltung a */
const hand = (a) => 0.335 - 0.185 * armLang(a) * Math.cos(0.18 + 2.5 * a);
function armFuer(hoch) {
  let [a, b] = [0, 1];
  for (let i = 0; i < 14; i++) hand((a + b) / 2) < hoch ? (a = (a + b) / 2) : (b = (a + b) / 2);
  return a;
}
export const GEHT = 1.02; // Blick beim Gehen, 0 = zur Kamera
const STEHT = 0.6;

/** Werte eines Wichtels in jedem Bild */
export const HALTUNG = {
  x: 0, y: 0, z: 0, h: 1, ry: STEHT, neig: 0, roll: 0, streck: 1, arme: 0, vor: 0, bein: 0, knie: 0, zappel: 0, blick: 0, schau: 0, gang: 0, lauf: 0, schreck: 0, traurig: 0,
};
const KAMERA = { l: 0, cx: 0, beben: 0 },
  BOGENTEIL = { x: 0, h: 1, hoch: 1, haut: 1 },
  TEILE = { a0: 0, a1: 0, a2: 0, fx: 0, fy: 0, fz: 0, fs: 1, ast: 0 }; // Seerosen, Kirsche, Ast

/**
 * e: Etappe (strecke.js), hs und neu: Größen vorher und nachher, grund: null, "klein" oder "gross", wer: bei welchem Wichtel es hakt
 * hinten: die Etappen davor
 * danach: { e: nächste Etappe } oder { ziel: Ort } oder null (nach einem Fehlversuch bleibt er stehen)
 * sicht: freie Bühne in Einheiten, kamera: Stand der Kamera am Anfang { l, cx, vl, vo }, sonst der Blick beim Überlegen
 */
export function dreheFilm({ e, hinten = [], hs, neu, grund = null, wer = 0, danach = null, sicht, kamera = null }) {
  const leute = hs.map((h, k) => ({ ...HALTUNG, h, x: e.x0 - k * 0.62 * hs[0], z: k * 0.34 * hs[0], gang: k })),
    kam = { ...KAMERA },
    bogen = { ...BOGENTEIL, x: e.bogen, h: hs[0] },
    teile = { ...TEILE },
    spalten = [kam, bogen, teile, ...leute].flatMap((o) => Object.keys(o).map((k) => [o, k])),
    werte = [],
    ereignisse = [],
    erster = leute[0],
    h1 = neu[0];
  let bild = 0,
    einblenden = 0, // ab dann steht der nächste Platz da, vorher wäre er im Bild aufgetaucht
    abBild = 0,
    fest = null, // die Kamera wird geführt: () => { S }
    soll = { ...planBlick(e, sicht), genau: true },
    vl = kamera?.vl ?? 0,
    vo = kamera?.vo ?? 0,
    imBild = 0, // Abstand des Wichtels von der Bildmitte in Einheiten
    omega = 6.5;
  kam.l = kamera?.l ?? Math.log(soll.S);
  kam.cx = kamera?.cx ?? soll.cx;
  const rosen = [0, 1, 2].map(() => ({ v: 0, last: 0 }));

  const ruf = (art, k = 0, mehr = {}) => ereignisse.push({ t: bild / BILDER, art, k, x: leute[k].x, h: leute[k].h, ...mehr });
  // ---- Ablauf aus kleinen Stücken
  function* dauert(sek, tu, kurve = (t) => t) {
    const n = Math.max(1, Math.round(sek * BILDER));
    for (let i = 1; i <= n; i++) {
      tu(kurve(i / n));
      yield;
    }
  }
  const warte = (sek) => dauert(sek, () => {});
  function* zugleich(...alle) {
    let offen = alle;
    while (offen.length) {
      offen = offen.filter((g) => !g.next().done);
      if (offen.length) yield;
    }
  }
  /** nebenher, ohne darauf zu warten */
  const nebenher = new Set();
  const dazu = (g) => nebenher.add(g);
  const haltung = (p, ziel, sek = 0.15, kurve = sanft) => {
    const von = Object.fromEntries(Object.keys(ziel).map((k) => [k, p[k]]));
    return dauert(sek, (q) => Object.keys(ziel).forEach((k) => (p[k] = misch(von[k], ziel[k], q))), kurve);
  };
  /** Gehen: Die Beine drehen sich mit der Strecke, die Füße rutschen also nicht. v in Körpergrößen je Sekunde. an, ab: weich anlaufen und anhalten */
  function* geh(p, x, { v = 2.7, an = 1, ab = 1, laengstens = 0.85, z = p.z } = {}) {
    const k = leute.indexOf(p),
      d = x - p.x,
      x0 = p.x,
      z0 = p.z,
      weit = Math.abs(d) / p.h;
    if (weit < 0.01) return;
    const rampe = 0.13,
      ganz = weit / v + ((an + ab) * rampe) / 2,
      T = Math.max(0.12, ganz > laengstens ? laengstens + Math.log(ganz / laengstens) * 0.2 : ganz),
      n = Math.max(1, Math.round(T * BILDER)),
      tempo = (t) => (an ? klemm(t / rampe, 0, 1) : 1) * (ab ? klemm((T - t) / rampe, 0, 1) : 1);
    let summe = 0;
    const stuecke = Array.from({ length: n }, (_, i) => (summe += tempo((i + 0.5) * DT) + 0.02));
    const ry = d > 0 ? GEHT : -GEHT,
      r0 = p.ry;
    let alt = 0;
    for (let i = 0; i < n; i++) {
      const q = stuecke[i] / summe,
        schnell = ((q - alt) * weit) / DT, // Körpergrößen je Sekunde
        schritt = Math.max(0.5, schnell / 8.5); // höchstens 8,5 Schritte in der Sekunde, sonst größere
      const vorher = Math.floor(p.gang / Math.PI);
      p.gang += (((q - alt) * weit) / schritt) * Math.PI;
      if (Math.floor(p.gang / Math.PI) !== vorher) ruf("tritt", k);
      p.x = x0 + d * q;
      p.z = misch(z0, z, sanft(q));
      p.lauf = klemm(schnell / 1.3, 0, 1);
      p.ry = misch(r0, ry, klemm((i + 1) / 9, 0, 1));
      alt = q;
      yield;
    }
    if (ab) p.lauf = 0;
  }
  /** Ausholen: in die Knie, Arme zurück */
  const hol = (p, sek = 0.12, tief = 0.2) => haltung(p, { streck: 1 - tief, vor: -0.7, neig: 0.12, lauf: 0 }, sek);
  /** Flug von hier nach (x, y) mit Scheitel hoch über dem höheren Ende */
  function* flug(p, x, y, hoch, sek, { arme = 0.25, neig = 0.12, knie = 0.6 } = {}) {
    const x0 = p.x,
      y0 = p.y,
      s0 = p.streck,
      a0 = p.arme,
      v0 = p.vor,
      gipfel = Math.max(y0, y) + hoch,
      a = Math.sqrt(gipfel - y0),
      b = Math.sqrt(Math.max(1e-9, gipfel - y)),
      tg = a / (a + b); // Wurfparabel: gleiche Schwerkraft hinauf und hinunter
    p.auf = undefined;
    yield* dauert(sek, (q) => {
      p.x = misch(x0, x, q);
      p.y = gipfel - (gipfel - y0) * ((q - tg) / tg) ** 2 * (q < tg ? 1 : 0) - (q >= tg ? (gipfel - y) * ((q - tg) / (1 - tg)) ** 2 : 0);
      p.streck = q < 0.25 ? misch(s0, 1.07, q * 4) : misch(1.07, 0.98, (q - 0.25) / 0.75);
      p.arme = misch(a0, arme, sanft(klemm(q * 3, 0, 1)));
      p.vor = misch(v0, 0.5, klemm(q * 3, 0, 1));
      p.knie = knie * glocke(q);
      p.neig = misch(0.12, -neig * 0.4, q);
    });
    p.y = y;
  }
  /** Landung mit federnden Knien, läuft nebenher weiter */
  function lande(p, stark = 1, art = "lande") {
    ruf(art, leute.indexOf(p), { stark });
    if (p.h >= 8) kam.beben = Math.max(kam.beben, 0.9 * stark);
    p.streck = 1 - 0.2 * stark;
    dazu(
      dauert(0.26, (q) => {
        p.streck = 1 - 0.2 * stark * Math.cos(q * 4.7) * (1 - q);
        p.arme = p.arme * (1 - q);
        p.vor = p.vor * (1 - q);
        p.neig = p.neig * (1 - q);
        p.knie = 0;
      }),
    );
  }
  const dreh = (p, ry, sek = 0.2) => haltung(p, { ry }, sek);

  const LEHNT = 0.42; // so weit beugt er sich am Hang vor
  /** Am Berg: mit zwei Schritten die Flanke hinauf, bis die Hände in Höhe hoch liegen */
  function* steig(p, hoch) {
    yield* geh(p, e.nah - 0.12 * p.h, { ab: 0 });
    const y = Math.max(0, hoch - GREIFT * Math.cos(LEHNT) * p.h),
      x0 = p.x,
      x1 = e.nah + (e.X - 0.12 * e.A - e.nah) * (y / e.A),
      g0 = p.gang,
      n0 = p.neig,
      arm = armFuer(Math.min(GREIFT, (hoch - y) / p.h / Math.cos(LEHNT)));
    p.blick = -0.35;
    yield* dauert(0.16 + (0.42 * y) / p.h, (q) => {
      p.x = misch(x0, x1, q);
      p.y = hang(e, p.x);
      p.gang = g0 + q * 6.28;
      p.lauf = 0.9 * (1 - klemm((q - 0.8) / 0.2, 0, 1));
      p.neig = misch(n0, LEHNT, sanft(q));
      p.arme = arm * sanft(klemm((q - 0.45) / 0.5, 0, 1));
    });
    p.lauf = 0;
  }
  // ---- Hindernisse nehmen. bis: Ort danach, dort läuft er gleich weiter
  const nimm = {
    *mauer(p) {
      const r = e.A / p.h,
        z = p.z;
      if (e.berg && r > 0.5) {
        // die Flanke hinauf, Hände auf den Sattel, hochdrücken, drüben hinunterlaufen und abspringen
        yield* steig(p, e.A);
        ruf("griff", leute.indexOf(p));
        yield* warte(0.06);
        const x0 = p.x,
          y0 = p.y,
          g0 = p.gang,
          x1 = e.X - 0.04 * e.A;
        yield* dauert(0.36, (q) => {
          p.x = misch(x0, x1, sanft(klemm((q - 0.12) / 0.88, 0, 1)));
          p.y = Math.max(misch(y0, e.A, sanft(klemm(q / 0.8, 0, 1))), hang(e, p.x));
          p.neig = LEHNT * (1 - sanft(klemm((q - 0.5) / 0.5, 0, 1)));
          p.arme = armFuer((e.A - p.y) / p.h / Math.cos(p.neig)) * (1 - 0.6 * klemm((q - 0.75) / 0.25, 0, 1));
          p.lauf = 0.75 * (1 - q);
          p.gang = g0 + q * 6.28;
          p.streck = 1 - 0.14 * glocke(q);
          p.knie = 0.7 * glocke(q);
        });
        p.knie = 0;
        p.streck = 1;
        p.blick = 0.15;
        const g1 = p.gang,
          x2 = e.X + 0.36 * e.A;
        yield* dauert(0.34, (q) => {
          p.x = misch(x1, x2, q);
          p.y = hang(e, p.x);
          p.gang = g1 + q * 9.42;
          p.lauf = 0.85;
          p.neig = -0.12 * glocke(q);
          p.arme = 0.16;
        });
        p.lauf = 0;
        yield* flug(p, e.fern + 0.36 * p.h, 0, 0.05 * p.h, 0.24, { arme: 0.45, knie: 0.3 });
        p.blick = 0;
        lande(p, 1);
      } else if (r > 0.5) {
        // Hände auf die Krone, hochziehen, drüben hinunterspringen
        yield* geh(p, e.nah - 0.24 * p.h, { z });
        yield* hol(p, 0.13);
        const y1 = Math.max(0, e.A - GREIFT * p.h),
          x0 = p.x,
          x1 = e.nah - 0.15 * p.h;
        p.blick = -0.35;
        yield* dauert(0.1 + 0.12 * (y1 / (SPRUNG * p.h)), (q) => {
          p.y = y1 * raus(q) + Math.max(0, 0.06 * p.h - y1) * glocke(q); // an niedrigen Mauern nur ein kleiner Hüpfer heran
          p.x = misch(x0, x1, q);
          p.streck = misch(0.8, 1.06, q);
          p.arme = q;
          p.vor = misch(-0.7, 0, q);
          p.neig = 0.12 * (1 - q);
        });
        ruf("griff", leute.indexOf(p));
        yield* dauert(0.08, (q) => (p.y = y1 - 0.03 * p.h * glocke(q * 0.5)));
        const y2 = p.y,
          g0 = p.gang,
          oben = e.X - 0.35 * e.vor;
        yield* dauert(0.36, (q) => {
          p.y = misch(y2, e.A, sanft(klemm(q / 0.68, 0, 1)));
          p.x = misch(x1, oben, sanft(klemm((q - 0.42) / 0.58, 0, 1)));
          // Die Hände bleiben auf der Krone liegen, während er sich hochdrückt
          p.arme = armFuer((e.A - p.y) / p.h) * (1 - 0.6 * klemm((q - 0.75) / 0.25, 0, 1));
          p.neig = 0.6 * glocke(klemm((q - 0.15) / 0.85, 0, 1));
          p.lauf = 0.75 * (1 - q);
          p.gang = g0 + q * 7;
          p.streck = misch(1.06, 0.78, sanft(q));
          p.knie = 0.8 * glocke(q);
        });
        p.lauf = 0;
        p.blick = 0.15;
        if (e.nach > 0.3 * p.h) yield* geh(p, e.X + 0.5 * e.nach, { v: 3, laengstens: 0.3 });
        else yield* warte(0.05);
        yield* flug(p, e.fern + 0.42 * p.h, 0, 0.07 * p.h, 0.24 + 0.1 * Math.sqrt(r), { arme: 0.45, knie: 0.3 });
        p.blick = 0;
        lande(p, 1);
      } else if (r > 0.2) {
        // hüfthoch: aufstützen und hinüberschwingen
        yield* geh(p, e.nah - 0.3 * p.h, { z, ab: 0 });
        yield* hol(p, 0.09, 0.16);
        ruf("griff", leute.indexOf(p));
        yield* flug(p, e.fern + 0.36 * p.h, 0, e.A * 1.15 + 0.06 * p.h, 0.46, { arme: 0.12, neig: 0.3, knie: 1 });
        lande(p, 0.8);
      } else {
        // ein großer Schritt darüber
        yield* geh(p, e.nah - 0.22 * p.h, { z, ab: 0 });
        const x0 = p.x,
          x1 = e.fern + 0.24 * p.h;
        yield* dauert(0.42, (q) => {
          p.x = misch(x0, x1, sanft(q));
          p.y = (e.A * 0.75 + 0.02 * p.h) * glocke(q);
          p.bein = q < 0.55 ? glocke(q / 0.55) * klemm(r / 0.12, 0.45, 1) : -glocke((q - 0.55) / 0.45) * klemm(r / 0.12, 0.45, 1);
          p.arme = 0.16 * glocke(q);
          p.neig = 0.08 * glocke(q);
          p.lauf = 0;
        });
        p.bein = p.y = 0;
        ruf("tritt", leute.indexOf(p));
      }
    },
    *loch(p) {
      const eng = p.h / e.A,
        zieht = eng > 0.86 ? 1 - (eng - 0.86) * 0.85 : 1; // zieht den Kopf ein
      yield* geh(p, e.nah - 0.25 * p.h, { z: Math.min(p.z, 0.1 * e.A), ab: 0 });
      if (zieht < 1) dazu(haltung(p, { streck: zieht, blick: 0.2, neig: 0.1 }, 0.16));
      yield* geh(p, e.fern + 0.2 * p.h, { an: 0, ab: 0, v: zieht < 1 ? 2.4 : 3, laengstens: 1.1 });
      if (zieht < 1) dazu(haltung(p, { streck: 1, blick: 0, neig: 0 }, 0.2));
      yield* geh(p, e.fern + 0.4 * p.h, { an: 0, ab: 0 });
    },
    *teich(p) {
      yield* geh(p, e.nah - 0.04 * p.h, { z: 0, ab: 0 });
      const k = leute.indexOf(p);
      for (let i = 0; i < 3; i++) {
        yield* hol(p, i ? 0.07 : 0.12, i ? 0.17 : 0.2);
        if (i) ((rosen[i - 1].last -= 1), (rosen[i - 1].v += 0.35));
        yield* flug(p, e.X + (i - 1) * 0.92 * e.U, 0.05 * e.U, 0.3 * p.h, 0.27, { arme: 0.3 });
        p.auf = i;
        rosen[i].last += 1;
        rosen[i].v -= 1.1;
        ruf("rose", k, { i });
        p.streck = 0.86;
        yield* dauert(0.05, () => (p.streck = 0.83));
      }
      yield* hol(p, 0.07, 0.17);
      p.auf = undefined;
      rosen[2].last -= 1;
      rosen[2].v += 0.35;
      yield* flug(p, e.fern + 0.24 * p.h, 0, 0.3 * p.h, 0.28, { arme: 0.3 });
      lande(p, 0.8);
    },
    *kirsche(p) {
      const k = leute.indexOf(p);
      yield* geh(p, e.X - 0.02 * p.h, { z: k * 0.1 * p.h });
      if (k) return;
      p.blick = -0.4;
      yield* hol(p, 0.13);
      yield* dauert(0.19, (q) => {
        p.y = SPRUNG * p.h * raus(q);
        p.streck = misch(0.8, 1.04, q);
        p.arme = misch(p.arme, 1, q);
        p.vor = misch(-0.7, 0, q);
        p.neig = 0;
      });
      ruf("pflueckt", k);
      // herunter, die Kirsche in den Händen, dann zum Mund
      yield* dauert(0.2, (q) => {
        p.y = SPRUNG * p.h * (1 - q * q);
        teile.fy = -SPRUNG * q * q * (p.h / e.U);
        teile.ast = 0.25 * Math.cos(q * 9) * (1 - q);
      });
      p.y = 0;
      const stark = p.streck;
      yield* dauert(0.26, (q) => {
        p.arme = misch(1, 0.3, sanft(q));
        p.blick = misch(-0.4, 0, q);
        p.streck = misch(stark * 0.86, 1, sanft(q));
        teile.fy = misch(-SPRUNG * (p.h / e.U), -0.72, sanft(q));
        teile.fz = 0.2 * sanft(q);
        teile.fs = 1 - sanft(klemm((q - 0.55) / 0.45, 0, 1));
      });
      teile.fs = 0;
      dazu(haltung(p, { arme: 0 }, 0.15));
      yield* geh(p, e.fern + 0.4 * p.h, { ab: 0 });
    },
  };

  // ---- Scheitern: Man sieht, woran es liegt
  const enttaeuscht = (p, mehr = {}) => haltung(p, { traurig: 1, schreck: 0, arme: 0, vor: 0, neig: 0, streck: 0.96, blick: 0.16, knie: 0, lauf: 0, ry: 0.35, ...mehr }, 0.3);
  const kopfschuetteln = (p, blick = 0.2) => dauert(0.6, (q) => ((p.schau = 0.45 * Math.sin(q * 12.6) * (1 - q * 0.4)), (p.blick = blick)));
  /** aus dem Stand hochspringen, die Hände suchen nach oben */
  function* streckeDich(p, wand) {
    yield* hol(p, 0.14);
    p.blick = -0.45;
    yield* dauert(0.2, (q) => {
      p.y = SPRUNG * p.h * raus(q);
      p.streck = misch(0.8, 1.05, q);
      p.arme = q;
      p.vor = misch(-0.7, 0, q);
    });
    if (wand) {
      // rutscht an der Mauer ab
      ruf("rutscht", leute.indexOf(p));
      yield* dauert(0.36, (q) => ((p.y = SPRUNG * p.h * (1 - q ** 1.7)), (p.knie = 0.4 * glocke(q))));
    } else yield* dauert(0.2, (q) => (p.y = SPRUNG * p.h * (1 - q * q)));
    p.y = 0;
    lande(p, 0.8);
    yield* warte(0.16);
  }
  /** Winzling: geht heran, schaut hoch, hüpft, gibt auf */
  function* winzling(p) {
    yield* geh(p, Math.min(e.nah - 0.24 * p.h, p.x + 9 * p.h));
    yield* haltung(p, { blick: -0.65, streck: 1.03 }, 0.25);
    for (let i = 0; i < 2; i++) {
      yield* hol(p, 0.08, 0.14);
      yield* flug(p, p.x, 0, 0.32 * p.h, 0.28, { arme: 0.9 });
      lande(p, 0.6);
      yield* warte(0.06);
    }
    yield* enttaeuscht(p);
  }
  /** Viel zu groß: Er bleibt davor stehen, beugt sich hinunter und schüttelt den Kopf. Das Winzige liegt frei neben seinen Füßen */
  function* staune(p) {
    yield* geh(p, e.nah - 0.4 * p.h, { z: 0 });
    yield* haltung(p, { neig: 0.24, blick: 0.45, ry: 0.85 }, 0.28);
    yield* warte(0.3);
    yield* kopfschuetteln(p, 0.45);
    yield* enttaeuscht(p, { arme: 0, blick: 0.4 });
  }
  const scheitere = {
    *mauer(p) {
      const r = e.A / p.h;
      if (e.berg && r < 2) {
        // kommt die Flanke ein Stück hinauf, reicht nicht bis zum Sattel und rutscht wieder hinunter
        for (let i = 0; i < 2; i++) {
          yield* steig(p, Math.min(0.97 * e.A, 0.94 * p.h));
          ruf("rutscht", leute.indexOf(p));
          const x0 = p.x,
            x1 = e.nah - 0.2 * p.h;
          yield* dauert(0.4, (q) => {
            p.x = misch(x0, x1, q ** 1.6);
            p.y = hang(e, p.x);
            p.knie = 0.5 * glocke(q);
            p.neig = LEHNT * (1 - q);
          });
          lande(p, 0.8);
          yield* warte(0.18);
        }
        return yield* enttaeuscht(p);
      }
      yield* geh(p, Math.min(e.nah - 0.24 * p.h, p.x + 9 * p.h), {});
      if (r < 2) for (let i = 0; i < 2; i++) yield* streckeDich(p, true);
      else return yield* winzling(p);
      yield* enttaeuscht(p);
    },
    *loch(p) {
      const r = p.h / e.A;
      if (winzig(e, p.h)) return yield* staune(p);
      if (r < 1.7) {
        // stößt oben am Tor an
        yield* geh(p, e.nah - 0.13 * p.h, { ab: 0, v: 2.2 });
        ruf("stoss", 0);
        kam.beben = Math.max(kam.beben, p.h >= 8 ? 0.7 : 0.25);
        const x = p.x;
        p.lauf = 0;
        yield* dauert(0.34, (q) => {
          p.x = x - 0.24 * p.h * raus(q);
          p.neig = -0.42 * glocke(klemm(q * 1.2, 0, 1));
          p.streck = 1 - 0.13 * Math.cos(q * 6) * (1 - q);
          p.schreck = 1;
          p.arme = 0.7 * sanft(q);
        });
        yield* haltung(p, { arme: 0.62, neig: 0.05 }, 0.2);
        yield* kopfschuetteln(p, -0.2);
      } else {
        yield* geh(p, Math.min(e.nah - 0.3 * p.h, e.nah - 0.2 * p.h));
        yield* haltung(p, { neig: 0.5, blick: 0.45, streck: 0.86, ry: 0.85 }, 0.28);
        yield* warte(0.3);
        yield* kopfschuetteln(p, 0.45);
      }
      yield* enttaeuscht(p, { arme: 0 });
    },
    *teich(p) {
      const klein = grund === "klein",
        r = klein ? e.A / p.h : p.h / e.B;
      if (klein && r > 9) return yield* winzling(p); // schon die Steine am Ufer sind höher als er
      if (winzig(e, p.h)) return yield* staune(p);
      yield* geh(p, Math.min(e.nah - 0.04 * p.h, p.x + 9 * p.h), { z: 0, ab: 0 });
      yield* hol(p, 0.13);
      if (klein) {
        const weit = Math.min(0.72 * e.U, 0.95 * p.h);
        yield* flug(p, e.nah + 0.1 * e.U + weit * 0.62, -0.05 * p.h, 0.34 * p.h, 0.3, { arme: 0.8 });
        ruf("platsch", leute.indexOf(p), { stark: 0.7 });
        p.schreck = 1;
        yield* dauert(0.5, (q) => {
          p.y = -0.05 * p.h - 0.3 * p.h * (1 - Math.cos(q * 7) * (1 - q) * 0.6) * klemm(q * 5, 0, 1);
          p.arme = 0.75 + 0.15 * Math.sin(q * 20);
        });
        yield* enttaeuscht(p, { arme: 0.35, zappel: 0.25, blick: -0.1 });
      } else if (r < 3) {
        yield* flug(p, e.X - 0.92 * e.U, 0.05 * e.U, 0.24 * p.h, 0.3, { arme: 0.5 });
        p.schreck = 1;
        rosen[0].last += 4;
        rosen[0].v -= 2;
        ruf("rose", 0, { i: 0 });
        yield* dauert(0.12, () => {});
        ruf("platsch", 0, { stark: 1 });
        const tief = 0.24 * p.h;
        yield* dauert(0.5, (q) => {
          p.y = 0.05 * e.U - (tief + 0.05 * e.U) * (1 - Math.cos(q * 8) * (1 - q)) * klemm(q * 4, 0, 1);
          p.arme = 0.7 + 0.2 * Math.sin(q * 18);
          p.roll = 0.14 * Math.sin(q * 11) * (1 - q);
        });
        yield* enttaeuscht(p, { arme: 0.3, blick: 0.25 });
      } else {
        // Für ihn ist der Teich eine Pfütze
        yield* flug(p, e.X, -0.02 * p.h, 0.1 * p.h, 0.26, { arme: 0.2, knie: 0.2 });
        rosen.forEach((x) => ((x.last += 4), (x.v -= 2)));
        ruf("platsch", 0, { stark: 1.2 });
        if (p.h >= 8) kam.beben = 0.6;
        p.schreck = 1;
        yield* haltung(p, { streck: 0.94, arme: 0.4 }, 0.12);
        yield* haltung(p, { blick: 0.5, streck: 1, arme: 0.1, neig: 0.15 }, 0.25);
        yield* kopfschuetteln(p, 0.5);
        yield* enttaeuscht(p, { blick: 0.4 });
      }
    },
    *kirsche(p) {
      const r = e.A / p.h;
      if (winzig(e, p.h)) return yield* staune(p);
      if (grund === "klein") {
        yield* geh(p, Math.min(e.X - 0.02 * p.h, p.x + 9 * p.h), { z: 0 });
        for (let i = 0; i < 2; i++) {
          if (r < 2.5) yield* streckeDich(p, false);
          else {
            yield* haltung(p, { blick: -0.65 }, 0.15);
            yield* hol(p, 0.08, 0.14);
            yield* flug(p, p.x, 0, 0.32 * p.h, 0.28, { arme: 1 });
            lande(p, 0.6);
          }
        }
        yield* enttaeuscht(p);
      } else {
        const stoesst = 1 / r < 2;
        yield* geh(p, stoesst ? e.X - 0.16 * p.h : e.nah - 0.25 * p.h, { z: 0, ab: stoesst ? 0 : 1 });
        if (stoesst) {
          // Der Ast schnellt gegen die Mütze, die Kirsche schwingt weg
          ruf("stoss", 0);
          p.schreck = 1;
          p.lauf = 0;
          const x = p.x;
          yield* dauert(0.5, (q) => {
            teile.ast = Math.sin(q * 14) * (1 - q);
            p.x = x - 0.16 * p.h * raus(klemm(q * 2, 0, 1));
            p.neig = -0.3 * glocke(klemm(q * 1.6, 0, 1));
          });
          teile.ast = 0;
        } else yield* haltung(p, { blick: 0.5, neig: 0.22, ry: 0.8 }, 0.25);
        yield* kopfschuetteln(p, stoesst ? -0.1 : 0.45);
        yield* enttaeuscht(p, stoesst ? {} : { blick: 0.4 });
      }
    },
  };

  // ---- Durch den Bogen
  const auf = Math.log(h1 / hs[0]),
    vorIhm = (x, k = 0, bis) => stationsBlick(e, x, neu[k], h1, sicht, !(grund && k === wer), bis);
  function* wandle() {
    const T = (0.8 + 0.09 * Math.abs(auf)) * (hinten.length ? 1 - 0.24 * Math.max(0, 1 - Math.abs(auf) / 4) : 1), // ab der zweiten Etappe kennt man es schon
      vor = leute.map((p) => ({ x: (p.x - e.nah) / hs[0], z: p.z / hs[0] })),
      s0 = Math.log(hs[0]) - kam.l, // so groß ist er jetzt im Bild, in Einheiten
      ziel = vorIhm(imBogen(e, h1)),
      s1 = Math.log(h1 / ziel.S),
      puls = klemm(auf * 0.3, -0.42, 0.42);
    ruf("zauber", 0, { auf: auf > 0, dauer: T });
    let w = 0;
    fest = () => misch(s0, s1, sanft(w)) + puls * glocke(sanft(w));
    soll = ziel;
    yield* dauert(T, (t) => {
      w = t;
      const q = sanft(klemm((t - 0.04) / 0.9, 0, 1)),
        wabbel = Math.sin(t * 22) * glocke(t) * 0.055;
      leute.forEach((p, k) => {
        p.h = hs[k] * (neu[k] / hs[k]) ** q;
        p.x = e.nah + vor[k].x * hs[0] * (h1 / hs[0]) ** q;
        p.z = vor[k].z * hs[0] * (h1 / hs[0]) ** q;
        p.streck = 1 + wabbel + (auf > 0 ? 0.05 : -0.05) * glocke(t);
        p.arme = 0.42 * glocke(t);
        p.schreck = t > 0.05 && t < 0.92 ? 1 : 0;
        p.ry = misch(GEHT, 0.5, glocke(klemm(t * 1.1, 0, 1)));
        p.lauf *= 0.8;
      });
      bogen.h = leute[0].h;
      bogen.x = imBogen(e, bogen.h);
      bogen.hoch = 1 + wabbel * 1.6; // elastisch: Er dehnt sich mit dem Wichtel
      bogen.haut = 1 - 0.75 * sanft(klemm(t * 5, 0, 1));
    });
    fest = null;
    leute.forEach((p) => ((p.streck = 1), (p.arme = 0), (p.schreck = 0)));
    bogen.hoch = 1;
    ruf("fertig", 0);
    if (auf < 0) abBild = bild;
    if (h1 >= 6 && auf > 0) ((kam.beben = 1), ruf("lande", 0, { stark: 1.2 }));
  }
  function* ablauf() {
    // Heran an den Wichtel, er geht in den Bogen
    const nahe = Math.max(hs[0] * 0.95, (2.05 * hs[0]) / sicht.h);
    soll = { S: Math.min(soll.S, Math.max(nahe, soll.S * 0.5)), cx: 0, an: e.bogen + 0.1 * hs[0] };
    yield* zugleich(...leute.map((p, k) => geh(p, e.bogen - k * 0.1 * hs[0], { ab: 0, z: k ? 0.3 * hs[0] : 0 })));
    yield* wandle();
    const drueben = [];
    if (grund) {
      soll = { folgt: () => vorIhm(erster.x) };
      for (let k = 0; k < wer; k++) {
        yield* nimm[e.art](leute[k]); // der Große ist schon drüben und wartet
        yield* geh(leute[k], leute[k].x + 0.5 * leute[k].h, { an: 0 });
        yield* dreh(leute[k], -0.5);
      }
      if (wer) ((omega = 5), (soll = { folgt: () => vorIhm(leute[wer].x, wer), wer }));
      yield* scheitere[e.art](leute[wer]);
      return;
    }
    soll = { folgt: () => vorIhm(Math.min(...leute.map((p) => p.x)), 0, Math.max(...leute.map((p) => p.x)) + 0.4 * h1) }; // beide bleiben im Bild
    omega = leute.length > 1 ? 7.5 : 5.5;
    const weiter = (p, k) => {
      const h = h1;
      if (danach?.ziel !== undefined) return geh(p, danach.ziel + 0.12 * h - k * 0.55 * h, { an: 0, z: k * 0.36 * h, laengstens: 0.7 });
      return geh(p, danach.e.x0 - k * 0.62 * h, { an: 0, z: k * 0.34 * h, laengstens: 0.7 });
    };
    yield* zugleich(
      ...leute.map(function* (p, k) {
        if (k) yield* warte(e.art === "teich" ? 0.62 : 0.3);
        yield* nimm[e.art](p);
        drueben.push(k);
        if (drueben.length === leute.length) {
          omega = 5.5;
          soll = danach.e ? { ...planBlick(danach.e, sicht), genau: true } : { ...zielBlick(danach.ziel, h1, sicht), genau: true };
        } else if (leute.length > 1) {
          // wartet auf den anderen, ohne im Weg zu stehen
          yield* geh(p, p.x + 0.35 * p.h, { an: 0 });
          while (drueben.length < leute.length) yield;
        }
        yield* weiter(p, k);
        yield* haltung(p, { ry: danach.e ? STEHT : 0.25 }, 0.18);
      }),
    );
    if (danach.ziel === undefined) return;
    ruf("ziel", 0);
    leute.forEach((p) => dazu(haltung(p, { arme: 1 }, 0.14)));
    const huepf = function* () {
      yield* zugleich(...leute.map((p) => hol(p, 0.1, 0.15)));
      leute.forEach((p) => (p.vor = 0));
      yield* zugleich(...leute.map((p) => flug(p, p.x, 0, 0.26 * p.h, 0.34, { arme: 1, knie: 0.4 })));
      leute.forEach((p) => lande(p, 0.7));
      yield* warte(0.12);
    };
    yield* huepf();
    dazu(huepf()); // beim zweiten Mal steht das Ergebnis schon da
  }

  /** Kamera: gedämpfte Feder auf Maßstab und Ort des Wichtels im Bild, beides ohne Sprung in Ort und Tempo */
  function schwenk() {
    let ziel = soll.folgt ? soll.folgt() : soll;
    const p = leute[soll.wer ?? 0],
      S = Math.exp(kam.l);
    if (ziel.an !== undefined) ziel = { S: ziel.S, cx: ziel.an };
    // Beim Verwandeln rückt er mit seiner Größe über die Wiese. Im Bild bleibt er dabei, wo er ist, und gleitet nur sanft an den neuen Platz
    let o = fest ? imBild : (p.x - kam.cx) / S,
      oZiel = (p.x - ziel.cx) / ziel.S;
    // Auch auf dem Weg zum nächsten Platz eilt die Kamera ihm nicht so weit voraus, dass er links hinausfiele
    oZiel = ziel.genau ? Math.max(oZiel, ((leute.length > 1 ? 1.05 : 0.5) * p.h) / ziel.S - sicht.b / 2) : klemm(oZiel, -0.33 * sicht.b, 0.3 * sicht.b);
    if (fest) {
      const l = Math.log(p.h) - fest();
      vl = (l - kam.l) / DT;
      kam.l = l;
    } else {
      vl += (omega * omega * (Math.log(ziel.S) - kam.l) - 2 * omega * vl) * DT;
      kam.l += vl * DT;
    }
    vo += (omega * omega * (oZiel - o) - 2 * omega * vo) * DT;
    o += vo * DT;
    imBild = o;
    kam.cx = p.x - o * Math.exp(kam.l);
  }
  function* kameraIstDa() {
    for (let i = 0; i < 150; i++) {
      const z = soll.folgt ? soll.folgt() : soll;
      if (Math.abs(Math.log(z.S) - kam.l) < 0.002 && Math.abs(z.cx - kam.cx) / z.S < 0.003 && Math.abs(vl) + Math.abs(vo) < 0.01) return;
      yield;
    }
  }
  function zeichneAuf() {
    // Seerosen: Feder im Wasser, sie sinken unter dem Gewicht ein
    rosen.forEach((x, i) => {
      const y = teile["a" + i];
      x.v += (-160 * (y + 0.045 * x.last) - 13 * x.v) * DT;
      teile["a" + i] = Math.max(-0.35, y + x.v * DT);
    });
    for (const p of leute) if (p.auf !== undefined) p.y = (0.05 + teile["a" + p.auf]) * e.U;
    kam.beben = Math.max(0, kam.beben - DT * 1.7);
    schwenk();
    for (const [o, k] of spalten) werte.push(o[k]);
    bild++;
  }
  const treibe = (g) => {
    for (;;) {
      const fertig = g.next().done;
      for (const n of [...nebenher]) if (n.next().done) nebenher.delete(n);
      if (fertig) return;
      zeichneAuf();
    }
  };
  zeichneAuf();
  treibe(ablauf());
  const bereit = bild / BILDER;
  treibe(kameraIstDa());
  treibe(warte(0.3)); // Nachfedern
  while (nebenher.size) treibe(warte(DT));
  if (danach) {
    // Der nächste Platz erscheint, sobald seine Stelle neben dem Bild liegt
    const links = danach.e ? danach.e.x0 - 0.62 * h1 : danach.ziel - 0.85 * h1;
    while (abBild < bild - 1 && links < rechts({ S: Math.exp(werte[abBild * spalten.length]), cx: werte[abBild * spalten.length + 1] }, sicht)) abBild++;
    einblenden = abBild / BILDER;
  }
  return {
    dauer: (bild - 1) / BILDER,
    /** ab hier darf das Kind schon den nächsten Bogen wählen */
    bereit,
    ereignisse,
    /** Wie weit ein Fähnchen aufgerichtet ist, wenn der Bogen die Größe h hat. Wird das Hindernis erst jetzt winzig für ihn, wächst es mit ihm hoch */
    fahne: (h) => (winzig(e, hs[0]) ? 1 : winzig(e, h1) ? sanft(klemm(Math.log(h / hs[0]) / auf, 0, 1)) : 0),
    /** ab hier ist der nächste Platz zu sehen */
    einblenden,
    /** Je Etappe davor: Ragte er selbst oder sein Bogen in ihr Hindernis hinein? Dann ist es fort, sobald er losgeht. Es liegt da längst links neben dem Bild */
    imWeg: hinten.map((x) => imBogen(e, h1) - 0.65 * h1 < x.fern + (x.art === "teich" ? 0.3 * x.U : 0.15 * x.H)),
    /** Werte zur Zeit t (Sekunden) in vorhandene Objekte schreiben: { kam, bogen, teile, leute } */
    zeige(t, in_) {
      const n = spalten.length,
        f = klemm(t * BILDER, 0, bild - 1),
        i = Math.floor(f),
        q = f - i,
        a = i * n,
        b = Math.min(bild - 1, i + 1) * n;
      let s = 0;
      for (const o of [in_.kam, in_.bogen, in_.teile, ...in_.leute]) for (const k of felder(o)) o[k] = misch(werte[a + s], werte[b + s], q), s++;
      // Tempo der Kamera, damit der nächste Film ohne Ruck weitermacht
      const o = (k) => (werte[k + ERSTER] - werte[k + 1]) / Math.exp(werte[k]);
      in_.kam.vl = i < bild - 1 ? (werte[b] - werte[a]) * BILDER : 0;
      in_.kam.vo = i < bild - 1 ? (o(b) - o(a)) * BILDER : 0;
      return in_;
    },
    /** leere Behälter für zeige() */
    behaelter: () => ({ kam: { ...KAMERA }, bogen: { ...BOGENTEIL }, teile: { ...TEILE }, leute: hs.map(() => ({ ...HALTUNG })) }),
  };
}
const ERSTER = Object.keys(KAMERA).length + Object.keys(BOGENTEIL).length + Object.keys(TEILE).length; // Stelle des ersten Wichtels, seine erste Zahl ist x
const FELDER = new Map();
/** Feste Reihenfolge der Werte, ohne in jedem Bild neue Listen anzulegen */
function felder(o) {
  const art = "ry" in o ? "h" : "l" in o ? "k" : "haut" in o ? "b" : "t";
  if (!FELDER.has(art)) FELDER.set(art, Object.keys({ h: HALTUNG, k: KAMERA, b: BOGENTEIL, t: TEILE }[art]));
  return FELDER.get(art);
}
