// Was im Netz hervorgehoben wird (gemeinsam für die 3D-Szene und die flache Fassung). Ohne React und three.js.
import { doppelte, netzEcken, randKanten, schliesst, type Aufgabe, type Flaeche, type Netz, type P2 } from "../../faltwerkstatt";

export const FARBEN = ["#f4a259", "#63b39b", "#7ba7e0", "#ea7d8c", "#bb98e0", "#f2cc5b"];
export const ROT = "#d62f25", BLAU = "#1456c8", GRUEN = "#0c8f4a";

export interface Ansichtsdaten {
  aufgabe: Aufgabe;
  /** die gezeigte Figur (beim Bauen mit der gesetzten Fläche) */
  netz: Netz;
  /** 0 = flach, 1 = gefaltet */
  falt: number;
  /** animiert zum neuen Faltstand (false: sofort, z. B. am Regler) */
  weich: boolean;
  /** angetippt (noch nicht oder schon gefaltet) */
  wahl: number | null;
  /** Antwort ist aufgedeckt */
  gezeigt: boolean;
  /** richtig beantwortet (Funken) */
  gut: boolean;
}

export interface Marken {
  /** freie Plätze zum Antippen (nur solange das Netz flach liegt) */
  plaetze: Flaeche[];
  /** falsch hängende Fläche beim Reparieren (−1: keine) */
  kaputt: number;
  /** so müsste die letzte Fläche hängen; hier bleibt der Körper offen */
  loch: Flaeche | null;
  /** Rahmen um Flächen */
  rahmen: { flaeche: number; farbe: string }[];
  /** Flächen, die übereinander liegen */
  doppelt: number[];
  /** hof: durchsichtige Hülle (richtige Ecke), damit der rote Punkt darin sichtbar bleibt */
  punkte: { flaeche: number; p: P2; farbe: string; r: number; hof: boolean }[];
  striche: { flaeche: number; a: P2; b: P2; farbe: string; dick: number }[];
}

export function marken({ aufgabe: a, netz, wahl, gezeigt, falt }: Ansichtsdaten): Marken {
  const m: Marken = { rahmen: [], doppelt: [], punkte: [], striche: [], plaetze: [], kaputt: -1, loch: null };
  const farbe = (nr: number): string | null => {
    if (nr === a.marke) return ROT;
    if (gezeigt && a.richtig.includes(nr)) return GRUEN;
    return nr === wahl ? BLAU : null;
  };
  if (gezeigt && netz.flaechen.length && !schliesst(netz)) {
    m.loch = netz.loch ?? null;
    m.doppelt = doppelte(netz);
    // nichts liegt übereinander: dann steht die versetzte Fläche über
    if (!m.doppelt.length) m.doppelt = [netz.flaechen.length - 1];
  }
  if (a.plaetze) {
    if (!gezeigt && falt === 0) m.plaetze = a.plaetze.filter((_, i) => i !== wahl);
    if (a.art === "repariere" && wahl === null) m.kaputt = netz.flaechen.length - 1;
    if (wahl !== null && !gezeigt) m.rahmen.push({ flaeche: netz.flaechen.length - 1, farbe: BLAU });
  } else if (a.art === "netz" || a.art === "frei") {
    // nur Loch und doppelte Flächen
  } else if (a.art === "flaeche") {
    a.netz.flaechen.forEach((_, i) => { const f = farbe(i); if (f) m.rahmen.push({ flaeche: i, farbe: f }); });
  } else if (a.art === "ecke") {
    netzEcken(a.netz).forEach((e, i) => {
      const f = farbe(i);
      m.punkte.push({ flaeche: e.flaeche, p: e.p, farbe: f ?? "#ffffff", r: f ? 0.14 : 0.085, hof: f === GRUEN });
    });
  } else {
    randKanten(a.netz).forEach((k, i) => {
      const f = farbe(i);
      m.striche.push({ flaeche: k.flaeche, a: k.a, b: k.b, farbe: f ?? "#ffffff", dick: f ? 0.13 : 0.06 });
    });
  }
  return m;
}
