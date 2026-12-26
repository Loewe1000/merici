// Regeln von „Voller Kreis“, ohne Bild: Teile und ihre Winkel, Zug, Rudi, Löser für die Rätsel, gedachte Kinder.
import { wuerfel } from "../../spielwerk/zufall.js";

export const VOLL = 360;
/** Kleinster Winkel, den ein Teil haben kann. Bleibt weniger frei, passt nie wieder etwas hinein */
export const KLEINSTER = 30;
export const ZIEL = 2;
export const FARBEN = 7;

// ---------- Teile ----------
// Ein Teil: { art, w: Winkel der Reihe nach um die Figur, zeigt: Nummern der Ecken mit aufgedruckter Größe, farbe }
const zahlen = (von, bis, schritt) => Array.from({ length: Math.floor((bis - von) / schritt) + 1 }, (_, i) => von + i * schritt);

/** Je Art: w(z, schritt) würfelt Winkel, zeigt(z, w) wählt die aufgedruckten Ecken */
const ARTEN = {
  dreieck: {
    w(z, s) {
      const a = z.wahl(zahlen(30, 110, s)),
        b = z.wahl(zahlen(30, 150 - a, s));
      return z.mische([a, b, 180 - a - b]);
    },
    zeigt: (z) => z.mische([0, 1, 2]).slice(0, 2),
  },
  rechteck: { w: () => [90, 90, 90, 90], zeigt: () => [0, 1, 2, 3] },
  gleichseitig: { w: () => [60, 60, 60], zeigt: () => [] },
  // Ecke 0 ist die Spitze
  gleichschenklig: {
    w(z, s) {
      const b = z.wahl(zahlen(30, 75, s).filter((x) => x !== 60));
      return [180 - 2 * b, b, b];
    },
    zeigt: (z) => [z.wahl([0, 0, 1, 2])],
  },
  raute: { w: (z, s) => schief(z, s), zeigt: (z) => [z.ganz(0, 3)] },
  parallelogramm: { w: (z, s) => schief(z, s), zeigt: (z) => [z.ganz(0, 3)] },
  // Spiegelachse durch Ecke 0 und Ecke 2
  drachen: {
    w(z, s) {
      for (;;) {
        const b = z.wahl(zahlen(80, 130, s)),
          a = z.wahl(zahlen(40, 130, s)),
          c = VOLL - a - 2 * b;
        if (c >= KLEINSTER && c < a && (b > 90 || c <= 80) && a !== 90 && b !== 90 && c !== 90) return [a, b, c, b];
      }
    },
    zeigt: (z) => z.wahl([[0, 2], [0, 1], [2, 3], [1, 2], [0, 3]]),
  },
  // Ecken 0 und 1 an der langen Grundseite
  trapez: {
    w(z, s) {
      const a = z.wahl(zahlen(40, 80, s));
      return [a, a, 180 - a, 180 - a];
    },
    zeigt: (z) => [z.ganz(0, 3)],
  },
  viereck: {
    w(z, s) {
      for (;;) {
        const w = [0, 0, 0].map(() => z.wahl(zahlen(50, 130, s)));
        w.push(VOLL - w[0] - w[1] - w[2]);
        if (w[3] >= 40 && w[3] <= 140 && new Set(w).size > 2 && w[0] + w[1] !== 180 && w[1] + w[2] !== 180) return w;
      }
    },
    zeigt: (z) => z.mische([0, 1, 2, 3]).slice(0, 3),
  },
};
function schief(z, s) {
  const a = z.wahl([...zahlen(40, 80, s), ...zahlen(100, 140, s)]);
  return [a, 180 - a, a, 180 - a];
}

export function erzeugeTeil(z, arten, schritt = 10) {
  const art = z.wahl(arten),
    w = ARTEN[art].w(z, schritt);
  return { art, w, zeigt: ARTEN[art].zeigt(z, w).sort(), farbe: z.ganz(0, FARBEN - 1) };
}
/** Teil von Hand: teil("dreieck", [40, 60, 80], [0, 1], farbe) */
export const teil = (art, w, zeigt, farbe = 0) => ({ art, w, zeigt, farbe });

/**
 * Wie man den Winkel einer Ecke herausbekommt. teile: Zahlen der Rechnung „von − a − b“, durch: am Ende geteilt.
 * null, wenn er aufgedruckt ist. gleich: Er ist so groß wie ein aufgedruckter.
 */
export function rechnung(t, e) {
  const w = t.w[e],
    da = t.zeigt.map((i) => t.w[i]);
  if (t.zeigt.includes(e)) return null;
  switch (t.art) {
    case "dreieck":
      return { von: 180, minus: da, w };
    case "viereck":
      return { von: VOLL, minus: da, w };
    case "gleichseitig":
      return { von: 180, minus: [], durch: 3, w };
    case "gleichschenklig":
      if (t.zeigt[0] === 0) return { von: 180, minus: da, durch: 2, w };
      return e === 0 ? { von: 180, minus: [da[0], da[0]], w } : { gleich: w, w };
    case "drachen": {
      const seite = t.zeigt.find((i) => i % 2 === 1);
      if (e % 2 === 1 && seite !== undefined) return { gleich: w, w };
      if (e % 2 === 1) return { von: VOLL, minus: da, durch: 2, w };
      return { von: VOLL, minus: [t.w[2 - e], t.w[1], t.w[1]], w };
    }
    default:
      return da[0] === w ? { gleich: w, w } : { von: 180, minus: da, w };
  }
}

// ---------- Partie ----------
/**
 * lage: { frei: [Rest je Blüte] , teile: feste Teile am Anfang, plaetze, arten, schritt, saat, rudi,
   allein: Höchstzahl der Teile (Rätsel ohne Rudi), voraus: das Teil, das als Nächstes kommt, liegt offen in p.naechstes }
 * Eine Blüte: { anfang: [Winkel der Blätter vom Start], blaetter: [{ w, farbe, teil?, ecke? }], frei, wem: null | "ich" | "rudi" }
 */
export function neuePartie(lage) {
  const z = wuerfel(lage.saat ?? 1),
    p = {
      lage,
      z,
      hand: wuerfel((lage.saat ?? 1) + 77),
      zug: 0,
      gebraucht: 0,
      punkte: { ich: 0, rudi: 0 },
      nachschub: [...(lage.teile ?? [])],
      naechstes: null,
      auslage: Array(lage.plaetze ?? lage.teile.length).fill(null),
      blueten: lage.frei.map((frei, i) => {
        const anfang = anfangsBlaetter(VOLL - frei, z, i);
        return { anfang, blaetter: [...anfang], frei, wem: null };
      }),
    };
  fuelleAuf(p);
  return p;
}
/** Lage für das Zufallslevel */
export function zufallsLage(level, saat) {
  const z = wuerfel(saat + 5),
    g = (a, b) => 5 * z.ganz(a / 5, b / 5);
  return { ...level, frei: z.mische([g(140, 180), g(230, 280), g(310, 340)]), saat };
}
function anfangsBlaetter(summe, z, nr) {
  const aus = [];
  let rest = summe;
  for (let i = 0; rest > 0; i++) {
    let w = rest <= 100 ? rest : Math.min(rest - 30, z.wahl([60, 70, 80, 90]));
    if (rest - w > 0 && rest - w < 30) w = rest - 30;
    aus.push({ w, farbe: (nr * 2 + i * 3 + 1) % FARBEN });
    rest -= w;
  }
  return aus;
}
/** Leere Plätze der Auslage neu belegen, gibt ihre Nummern zurück */
export function fuelleAuf(p) {
  const neu = [];
  p.auslage.forEach((t, i) => {
    if (t) return;
    const n = p.naechstes ?? (p.nachschub.length ? p.nachschub.shift() : p.lage.allein ? null : neuesTeil(p));
    p.naechstes = null;
    if (!n) return;
    p.auslage[i] = n;
    neu.push(i);
  });
  if (p.lage.voraus) p.naechstes ??= neuesTeil(p);
  return neu;
}
const offeneLuecken = (p) => p.blueten.filter((b) => !b.wem).map((b) => b.frei);
/** Kein neues Teil trägt eine Zahl, die gerade genau passt: Sonst gewinnt man mit Ablesen */
function verdecke(p, t) {
  const frei = offeneLuecken(p),
    verraet = () => t.zeigt.some((e) => frei.includes(t.w[e]));
  for (let i = 0; i < 12 && verraet(); i++) t.zeigt = ARTEN[t.art].zeigt(p.z, t.w).sort();
  return !verraet();
}
function neuesTeil(p) {
  const da = [...p.auslage, p.naechstes].filter(Boolean);
  let t;
  // nicht dreimal dieselbe Art und keine zwei gleichen Farben nebeneinander liegen lassen
  for (let i = 0; i < 12; i++) {
    t = erzeugeTeil(p.z, p.lage.arten, p.lage.schritt);
    const gleiche = da.filter((d) => d.art === t.art);
    if (gleiche.length < Math.max(2, Math.ceil(p.auslage.length / new Set(p.lage.arten).size))
      && !gleiche.some((d) => String([...d.w].sort()) === String([...t.w].sort())) && verdecke(p, t)) break;
  }
  const farben = Array.from({ length: FARBEN }, (_, i) => i).filter((f) => !da.some((d) => d.farbe === f));
  if (farben.length) t.farbe = p.z.wahl(farben);
  return t;
}
/** Was geschähe: „zu“ (genau voll), „liegt“, „welkt“ (es bliebe zu wenig frei) oder „klemmt“ (zu groß) */
export function folge(frei, w) {
  const rest = frei - w;
  return rest < 0 ? "klemmt" : rest === 0 ? "zu" : rest < KLEINSTER ? "welkt" : "liegt";
}
/** Ein ausgerechneter Winkel steht ab jetzt am Teil */
export const trageEin = (t, ecke) => (t.zeigt.includes(ecke) ? t : { ...t, zeigt: [...t.zeigt, ecke].sort(), gelernt: true });
/** Zug ausführen. wer: "ich" | "rudi". Ein zu großes Teil bleibt in der Auslage, der Zug ist trotzdem vorbei */
export function lege(p, wer, platz, ecke, b) {
  const t = p.auslage[platz],
    bl = p.blueten[b],
    w = t.w[ecke],
    art = folge(bl.frei, w),
    erg = { wer, platz, ecke, b, teil: t, w, art, vorher: bl.frei };
  p.zug++;
  p.gebraucht++;
  if (art === "klemmt") {
    p.auslage[platz] = trageEin(t, ecke);
    return { ...erg, frei: bl.frei };
  }
  p.auslage[platz] = null;
  bl.blaetter.push({ w, farbe: t.farbe, teil: t, ecke, wer });
  bl.frei -= w;
  if (art === "zu") {
    bl.wem = wer;
    p.punkte[wer]++;
  }
  if (art === "welkt") {
    erg.rest = bl.frei;
    bl.blaetter = [...bl.anfang];
    bl.frei = VOLL - bl.anfang.reduce((s, x) => s + x.w, 0);
  }
  return { ...erg, frei: bl.frei };
}
export const kopie = (p) => ({
  ...p,
  auslage: [...p.auslage],
  punkte: { ...p.punkte },
  blueten: p.blueten.map((b) => ({ ...b, blaetter: [...b.blaetter] })),
});

/** null, solange gespielt wird; sonst "ich" | "rudi" (zuerst zwei Blüten), im Rätsel "ich" | "aus" */
export function sieger(p) {
  if (p.lage.allein) {
    const offen = p.blueten.filter((b) => !b.wem).length;
    if (!offen) return "ich";
    return p.lage.allein - p.gebraucht < offen || !zuege(p).length ? "aus" : null;
  }
  return p.punkte.ich >= ZIEL ? "ich" : p.punkte.rudi >= ZIEL ? "rudi" : null;
}
/** Alle Züge, bei denen das Teil hineinpasst, ohne gleiche Ecken doppelt */
export function zuege(p) {
  const aus = [];
  p.auslage.forEach((t, platz) => {
    if (!t) return;
    t.w.forEach((w, ecke) => {
      if (t.w.indexOf(w) !== ecke) return;
      p.blueten.forEach((bl, b) => {
        if (bl.wem) return;
        const art = folge(bl.frei, w);
        if (art !== "klemmt") aus.push({ platz, ecke, b, w, art, frei: bl.frei - w });
      });
    });
  });
  return aus;
}
/** Mit welchem anderen Teil ließe sich nach diesem Zug eine Lücke genau füllen? */
export function antworten(p, z) {
  const frei = p.blueten.flatMap((bl, b) => (bl.wem ? [] : [b === z.b ? (z.art === "liegt" ? z.frei : null) : bl.frei]));
  const aus = [];
  p.auslage.forEach((t, platz) => t && platz !== z.platz && t.w.forEach((w, ecke) => frei.includes(w) && aus.push({ platz, ecke, w, teil: t })));
  return aus;
}
export const sicher = (p, z) => !antworten(p, z).length;
/** Fände das nächste Teil nach diesem Zug eine Lücke, die es genau füllt? */
export const bereitet = (p, z) => !!p.naechstes && p.blueten.some((bl, b) => !bl.wem && p.naechstes.w.includes(b === z.b ? z.frei : bl.frei));

// ---------- Rudi ----------
/** rudi: { uebersieht: [Anteil der aufgedruckten, Anteil der unbekannten Schlussecken, die er nicht bemerkt],
  legt: "irgendwie" | "sicher" | "stark", stoert: Anteil, mit dem er auf das nächste Teil achtet, das du als Erstes bekommst } */
export function rudisZug(p) {
  const { uebersieht = [0, 0], legt = "sicher", stoert = 0 } = p.lage.rudi ?? {},
    z = p.hand,
    alle = zuege(p);
  if (!alle.length) return null;
  const zu = alle.filter((m) => m.art === "zu"),
    offen = zu.filter((m) => p.auslage[m.platz].zeigt.some((i) => p.auslage[m.platz].w[i] === m.w)),
    glueck = z.zahl();
  if (offen.length && glueck >= uebersieht[0]) return z.wahl(offen);
  if (zu.length > offen.length && glueck >= uebersieht[1]) return z.wahl(zu.filter((m) => !offen.includes(m)));
  const liegt = alle.filter((m) => m.art === "liegt"),
    rest = liegt.length ? liegt : alle.filter((m) => m.art !== "zu");
  if (!rest.length) return z.wahl(alle);
  if (legt === "irgendwie") return z.wahl(rest);
  let gut = rest.filter((m) => sicher(p, m));
  if (stoert && z.zahl() < stoert) {
    const ohne = gut.filter((m) => !bereitet(p, m));
    if (ohne.length) gut = ohne;
  }
  const wahl = gut.length ? gut : rest;
  if (legt !== "stark" || !gut.length) return z.wahl(wahl);
  // lässt dir möglichst wenige sichere Züge
  const wert = (m) => {
    const q = kopie(p);
    lege(q, "rudi", m.platz, m.ecke, m.b);
    const l = zuege(q).filter((x) => x.art !== "welkt");
    return l.length ? l.filter((x) => sicher(q, x)).length / l.length : 1;
  };
  const w = wahl.map(wert),
    best = Math.min(...w);
  return z.wahl(wahl.filter((_, i) => w[i] <= best + 0.02));
}

// ---------- Rätsel ----------
/** Kürzeste Lösung: Liste von { platz, ecke, b } mit höchstens `hoechstens` Teilen oder null */
export function loese(p, hoechstens = 9) {
  const teile = p.auslage.map((t, platz) => t
    && { platz, ecken: t.w.map((w, ecke) => ({ w, ecke })).filter((x, i, l) => l.findIndex((y) => y.w === x.w) === i) }).filter(Boolean),
    ziele = p.blueten.map((b, i) => ({ b: i, frei: b.wem ? 0 : b.frei })).filter((x) => x.frei);
  for (let n = ziele.length; n <= Math.min(hoechstens, teile.length); n++) {
    const weg = suche(0, ziele.map((x) => x.frei), n, []);
    if (weg) return weg;
  }
  return null;
  function suche(i, frei, n, weg) {
    const offen = frei.filter((f) => f > 0).length;
    if (!offen) return weg;
    if (offen > n || i >= teile.length) return null;
    for (const { w, ecke } of teile[i].ecken)
      for (let k = 0; k < frei.length; k++) {
        if (!frei[k] || !["zu", "liegt"].includes(folge(frei[k], w))) continue;
        const f = [...frei];
        f[k] -= w;
        const r = suche(i + 1, f, n - 1, [...weg, { platz: teile[i].platz, ecke, b: ziele[k].b, w }]);
        if (r) return r;
      }
    return suche(i + 1, frei, n, weg);
  }
}

// ---------- Rückblick ----------
/** verlauf: [{ vor (Kopie der Partie vor dem Zug), zug (Ergebnis von lege) }]. Der letzte eigene Zug, nach dem Rudi schließen konnte,
  obwohl es sichere gab */
export function entscheidend(verlauf) {
  for (let i = verlauf.length - 1; i > 0; i--) {
    const r = verlauf[i].zug,
      ich = verlauf[i - 1];
    if (r.wer !== "rudi" || r.art !== "zu" || ich.zug.wer !== "ich") continue;
    const alle = zuege(ich.vor),
      selbst = alle.find((m) => m.art === "zu" && m.b === r.b),
      gut = alle.filter((m) => m.art === "liegt" && sicher(ich.vor, m));
    if (selbst || gut.length) return { nr: i - 1, ich: ich.zug, rudi: r, selbst: selbst ?? null, sichere: gut.length };
  }
  return null;
}

// ---------- Gedachte Kinder ----------
/** Welche Größe das Kind an einer Ecke sieht oder ausrechnet, null = weiß es nicht */
const SICHT = {
  alles: (t, e) => t.w[e],
  gedruckt: (t, e) => (t.zeigt.includes(e) ? t.w[e] : null),
  // hält in jeder Figur ohne weitere Angabe alle Winkel für gleich groß wie den aufgedruckten, rechnet nur im Dreieck mit zwei Zahlen
  falsch: (t, e) => (t.zeigt.includes(e) || t.art === "dreieck" || t.art === "gleichseitig" ? t.w[e] : t.w[t.zeigt[0]]),
};
function gedachteZuege(p, sicht) {
  const aus = [];
  p.auslage.forEach((t, platz) => t?.w.forEach((_, ecke) => {
    const w = sicht(t, ecke);
    if (w === null) return;
    p.blueten.forEach((bl, b) => !bl.wem && folge(bl.frei, w) !== "klemmt"
      && aus.push({ platz, ecke, b, w, art: folge(bl.frei, w), frei: bl.frei - w }));
  }));
  return aus;
}
const gefaehrlich = (p, m, sicht) => p.auslage.some((t, i) => t && i !== m.platz && t.w.some((_, e) => sicht(t, e) === m.frei));
export const KINDER = {
  /** tippt irgendetwas an */
  raet(p, z) {
    const l = [];
    p.auslage.forEach((t, platz) => t?.w.forEach((_, ecke) => p.blueten.forEach((bl, b) => !bl.wem && l.push({ platz, ecke, b }))));
    return z.wahl(l);
  },
  /** legt immer den größten aufgedruckten Winkel, der passt, in die vollste Blüte */
  groesster(p, z) {
    const l = gedachteZuege(p, SICHT.gedruckt);
    if (!l.length) return KINDER.raet(p, z);
    return l.sort((a, b) => p.blueten[a.b].frei - p.blueten[b.b].frei || b.w - a.w)[0];
  },
  gedruckt: (p, z) => denke(p, z, SICHT.gedruckt, true),
  falsch: (p, z) => denke(p, z, SICHT.falsch, true),
  /** kennt alle Winkel, schließt, was geht, legt sonst irgendwohin */
  rechnet: (p, z) => denke(p, z, SICHT.alles, false),
  plant: (p, z) => denke(p, z, SICHT.alles, true),
  /** plant und baut außerdem eine Lücke für das nächste Teil */
  voraus: (p, z) => denke(p, z, SICHT.alles, true, true),
  /** rechnet nichts aus, nimmt nur aufgedruckte Winkel, lässt aber große Lücken groß, weil Rudi sie kaum schließen kann */
  schlau(p, z) {
    const l = gedachteZuege(p, SICHT.gedruckt),
      zu = l.find((m) => m.art === "zu");
    if (zu || !l.length) return zu ?? KINDER.raet(p, z);
    const gross = l.filter((m) => m.frei > 140),
      ruhig = l.filter((m) => !gefaehrlich(p, m, SICHT.gedruckt)),
      vor = p.naechstes ? l.filter((m) => m.art === "liegt" && SICHT_NAECHSTES(p).includes(m.frei)) : [];
    if (vor.length) return z.wahl(vor);
    if (gross.length) return z.wahl(gross);
    const danach = (m) => (m.art === "welkt" ? VOLL : m.frei); // eine welkende Blüte ist auch wieder weit offen
    return (ruhig.length ? ruhig : l).sort((a, b) => danach(b) - danach(a))[0];
  },
};
const SICHT_NAECHSTES = (p) => p.naechstes.zeigt.map((e) => p.naechstes.w[e]);
function denke(p, z, sicht, plan, voraus) {
  const l = gedachteZuege(p, sicht),
    zu = l.filter((m) => m.art === "zu");
  if (zu.length) return z.wahl(zu);
  const liegt = l.filter((m) => m.art === "liegt"),
    gut = plan ? liegt.filter((m) => !gefaehrlich(p, m, sicht)) : liegt,
    vor = voraus ? gut.filter((m) => bereitet(p, m)) : [];
  if (vor.length) return z.wahl(vor);
  return gut.length ? z.wahl(gut) : liegt.length ? z.wahl(liegt) : l.length ? z.wahl(l) : KINDER.raet(p, z);
}
/** Eine ganze Partie ohne Bild: { wer, zuege (eigene) } */
export function spiele(lage, kind, saat = 1) {
  const p = neuePartie(lage),
    z = wuerfel(saat);
  let eigene = 0;
  while (eigene < 60) {
    if (!lage.allein && !zuege(p).length) tausche(p);
    const m = kind(p, z);
    eigene++;
    lege(p, "ich", m.platz, m.ecke, m.b);
    let s = sieger(p);
    if (s) return { wer: s, zuege: eigene, p };
    if (lage.allein) continue;
    const r = rudisZug(p);
    if (r) lege(p, "rudi", r.platz, r.ecke, r.b);
    s = sieger(p);
    if (s) return { wer: s, zuege: eigene, p };
    fuelleAuf(p);
  }
  return { wer: "aus", zuege: eigene, p };
}
/** Nichts passt mehr: alle Teile austauschen, bis eines passt */
export function tausche(p) {
  do {
    p.auslage.fill(null);
    fuelleAuf(p);
  } while (!zuege(p).length);
}
