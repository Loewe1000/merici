// Gedachte Kinder zum Messen der Level. Nur für Tests und Prüfskripte, das Spiel lädt diese Datei nicht.
import { wuerfel } from "../../spielwerk/zufall.js";
import {
  anteile,
  ast,
  bedarf,
  beginneBrett,
  brettVon,
  FAUST,
  fehlt,
  hunger,
  KAUM,
  aussicht,
  letztes,
  nachVerhaeltnis,
  maxKugeln,
  neuePartie,
  nochmal,
  oeffne,
  NETZE,
  plane,
  rest,
  ruhig,
  SCHRITT,
  stand,
  stellungen,
  wege,
  wert,
} from "./regeln.js";

const auf10 = (x) => Math.max(SCHRITT, Math.ceil(x / SCHRITT - 1e-9) * SCHRITT);
const rund10 = (x) => Math.max(SCHRITT, Math.round(x / SCHRITT) * SCHRITT);
const zufaellig = (lage, brett, z) => z.wahl(stellungen(lage, brett));
/**
 * Gibt an jeder Weiche der hungrigeren Seite den größeren Anteil. genau:
 * trifft das Verhältnis möglichst gut, sonst irgendeine passende Weiche */
function nachGefuehl(lage, brett, p, z, genau) {
  const h = hunger(lage, brett, p.da),
    frei = brett.weichen.map((_, i) => i);
  const aus = h.map(() => null),
    folge = h.map((_, k) => k).sort((a, b) => (h[b][0] + h[b][1] > 0) - (h[a][0] + h[a][1] > 0)); // erst die Plätze auf dem Weg
  for (const k of folge) {
    if (brett.fest?.[k]) continue;
    const [l, r] = h[k],
      soll = l + r ? l / (l + r) : 0.5;
    const wahl = frei.flatMap((w) =>
      (lage.drehen ? [false, true] : [false]).map((um) => ({ w, um, v: wert(um ? rest(brett.weichen[w]) : brett.weichen[w]) })),
    );
    const passend = wahl.filter((x) => (soll > 0.55 ? x.v > 0.5 : soll < 0.45 ? x.v < 0.5 : Math.abs(x.v - 0.5) < 0.2));
    const x = genau ? wahl.reduce((a, b) => (Math.abs(b.v - soll) < Math.abs(a.v - soll) ? b : a)) : z.wahl(passend.length ? passend : wahl);
    frei.splice(frei.indexOf(x.w), 1);
    aus[k] = { w: x.w, um: x.um };
  }
  return aus;
}
/** Eine Weiche umdrehen oder gegen eine andere (auch aus dem Kasten) tauschen */
function aendere(lage, brett, stellung, z) {
  const aus = stellung.map((s) => s && { ...s }),
    k = z.wahl(aus.map((s, i) => (s ? i : -1)).filter((i) => i >= 0));
  if (lage.drehen && z.zahl() < 0.4) aus[k].um = !aus[k].um;
  else {
    const w = z.wahl(brett.weichen.map((_, i) => i).filter((i) => i !== aus[k].w)),
      j = aus.findIndex((s) => s?.w === w);
    if (j >= 0) [aus[j], aus[k]] = [aus[k], aus[j]];
    else aus[k].w = w;
  }
  return aus;
}
const mitP = (lage, brett, stellung) => ({ stellung, p: anteile(lage, brett, stellung).map(wert) });
const grob = (lage, p) => p.vorrat / (lage.bretter.length - p.nr);
/** Fehler: rechnet mit einem falschen Anteil für jeden Weg */
function falsch(lage, brett, s, art) {
  return NETZE[lage.netz].faecher.map((_, f) => {
    const w = wege(lage.netz, f).map((weg) => weg.map(([k, seite]) => wert(ast(brett, s.stellung, k, seite))));
    const je = w.map((x) => (art === "letzte" ? x.at(-1) : x.reduce((a, b) => a + b, 0) / x.length));
    return je.reduce((a, b) => a + b, 0) / je.length;
  });
}
const beste = (liste, brett, p, feld = "p") =>
  liste.reduce((a, b) => (bedarf(brett.gaeste, p.da, b[feld]) < bedarf(brett.gaeste, p.da, a[feld]) ? b : a));

/** Jedes Kind: (lage, partie, z) → { stellung, n } */
export const KINDER = {
  /** stellt und zählt irgendwie */
  raet(lage, p, z) {
    return { ...zufaellig(lage, brettVon(lage, p), z), n: grob(lage, p) * (0.5 + z.zahl()) };
  },
  /** dorthin mehr, wo es hungriger ist, Kugeln gleich verteilt. Nachlegen nach Verhältnis */
  gefuehl(lage, p, z) {
    const b = brettVon(lage, p),
      alt = p.regen.at(-1);
    if (alt) {
      const n = Math.max(...b.gaeste.map((g) => (fehlt(p, g) * alt.n) / Math.max(1, alt.faecher[g.fach])));
      return { stellung: alt.stellung, n: n * 1.3 };
    }
    return { ...mitP(lage, b, nachGefuehl(lage, b, p, z, false)), n: grob(lage, p) };
  },
  /** wie gefuehl, schätzt die Kugeln aber am Hunger ab: dreimal so viele, wie der hungrigste Vogel braucht */
  schaetzt(lage, p, z) {
    const b = brettVon(lage, p);
    return { ...KINDER.gefuehl(lage, p, z), ...(p.regen.length ? {} : { n: 3 * Math.max(...b.gaeste.map((g) => fehlt(p, g))) }) };
  },
  /** Fehlvorstellung: nur die letzte Weiche vor dem Vogel zählt */
  letzte(lage, p) {
    const b = brettVon(lage, p),
      l = stellungen(lage, b).map((s) => ({ ...s, q: falsch(lage, b, s, "letzte") })),
      s = beste(l, b, p, "q");
    return { ...s, n: bedarf(b.gaeste, p.da, s.q) * 1.2 };
  },
  /** Fehlvorstellung: Mittelwert der Brüche am Weg */
  mittel(lage, p) {
    const b = brettVon(lage, p),
      l = stellungen(lage, b).map((s) => ({ ...s, q: falsch(lage, b, s, "mittel") })),
      s = beste(l, b, p, "q");
    return { ...s, n: bedarf(b.gaeste, p.da, s.q) * 1.2 };
  },
  /** rechnet richtig, nimmt aber genau den Mittelwert */
  genau(lage, p) {
    const b = brettVon(lage, p),
      s = beste(stellungen(lage, b), b, p);
    return { ...s, n: bedarf(b.gaeste, p.da, s.p) };
  },
  /**
   * rechnet richtig und gibt ein Fünftel Reserve dazu. Beginnt nach dem Hungerverhältnis, rechnet dann sechs Änderungen durch
   * (zwei Weichen tauschen oder eine umdrehen) und behält jede, die weniger Kugeln braucht. Kein Blick auf die nächsten Bretter
   */
  rechnet(lage, p, z) {
    const b = brettVon(lage, p),
      kosten = (x) => bedarf(b.gaeste, p.da, x.p) * (ruhig(b.gaeste, p.da, x.p, bedarf(b.gaeste, p.da, x.p) * 1.2) ? 1 : 5); // auch der Kauz wird ausgerechnet
    let s = mitP(lage, b, nachVerhaeltnis(lage, b, p.da, z));
    for (let i = 0; i < 6; i++) {
      const neu = mitP(lage, b, aendere(lage, b, s.stellung, z));
      if (kosten(neu) < kosten(s)) s = neu;
    }
    const n = bedarf(b.gaeste, p.da, s.p);
    return { ...s, n: Math.max(n * 1.2, n + 8) };
  },
  /** ohne Pfadregel: jede Weiche nach dem Hungerverhältnis, Kugeln als festes Vielfaches des Hungers, danach hochrechnen, was ankam */
  ...Object.fromEntries(
    [...Object.entries(FAUST), ["gleich", (_, lage, p) => grob(lage, p)]].map(([name, regel]) => [
      name,
      (lage, p, z) => {
        const b = brettVon(lage, p),
          h = b.gaeste.filter((g) => g.braucht).map((g) => fehlt(p, g)),
          alt = p.regen.at(-1);
        if (!alt) return { stellung: nachVerhaeltnis(lage, b, p.da, z), n: rund10(regel(h, lage, p)) };
        const n = 1.3 * Math.max(...b.gaeste.map((g) => (fehlt(p, g) * alt.n) / Math.max(1, alt.faecher[g.fach])));
        return { stellung: alt.stellung, n: rund10(n) };
      },
    ]),
  ),
  /** sucht die sparsamste Aufstellung und wägt die Reserve ab */
  plant(lage, p) {
    return plane(lage, brettVon(lage, p), p.da, p.vorrat);
  },
};
/** Spielt eine Partie. wieder: so oft darf ein Brett wiederholt werden. Ergebnis { sieg, bretter, vorrat, regen, warum } */
export function spiele(lage, kind, saat, wieder = 0) {
  const z = wuerfel(saat),
    p = neuePartie(lage);
  let regen = 0;
  for (;;) {
    const { stellung, n } = KINDER[kind](lage, p, z),
      max = maxKugeln(lage, p);
    oeffne(lage, p, stellung, lage.kugeln ? max : Math.min(max, auf10(n)), z.zahl);
    regen++;
    const s = stand(lage, p);
    if (s === "satt") {
      if (letztes(lage, p)) return { sieg: true, bretter: p.nr + 1, vorrat: p.vorrat, regen };
      beginneBrett(lage, p, p.nr + 1);
      if (!lage.kugeln && aussicht(lage, { ...p, nr: p.nr - 1 }, 1).chance < KAUM) {
        if (wieder-- <= 0) return { sieg: false, bretter: p.nr, regen, warum: "leer" };
        neuePartie(lage, p); // mit diesem Rest geht es nur von vorn
      }
    } else if (s !== "hungrig") {
      if (wieder-- > 0) nochmal(lage, p);
      else return { sieg: false, bretter: p.nr, regen, warum: s };
    }
  }
}
export function quote(lage, kind, n = 400, wieder = 0) {
  let s = 0;
  for (let i = 0; i < n; i++) s += spiele(typeof lage === "function" ? lage(i) : lage, kind, 1000 + i * 7, wieder).sieg;
  return Math.round((100 * s) / n);
}
