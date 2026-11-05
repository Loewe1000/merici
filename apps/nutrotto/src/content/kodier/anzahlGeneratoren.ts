/**
 * BI4 „Wie viele Muster passen in n Bit?“ und der n-Bit-Generator mit Kontext (Plan Binaerkodierung.md, Abschnitt 3).
 * Die Mathematik (2 hoch n, kleinste Schalterzahl) steht nur hier und in anzahlHilfe.ts. Andere Unterkapitel (Braille mit
 * 6 Punkten, Farbe mit 256 Stufen je Kanal, Bild mit Graustufen) bauen keinen eigenen Generator: Sie schreiben einen
 * Rahmen (Wörter, Szenen, Anzeige) und rufen eine der drei Fabriken auf. Beispiel Braille:
 *
 *   const BRAILLE_PUNKTE = { eins: "Punkt", viele: "Punkte", mitViele: "Punkten" };
 *   const brailleMuster = musterZaehlenGenerator({
 *     id: "zc3-braille-zeichen-zaehlen", titel: "Wie viele Zeichen?", kompetenz: "ZC3", station: "Zeichencodes",
 *     schalter: BRAILLE_PUNKTE, zustaende: ["flach", "erhaben"],
 *     szenen: [{ n: [6, 6], label: "Anzahl der Zeichen", auftrag: (n) => `Eine Braillezelle hat ${n} Punkte. ...`, reiz: () => ({ art: "braille", folge: [[]] }) }],
 *   });
 *
 * und tragen { id, format: "T", kompetenz, station, titel, generator: brailleMuster } in ihren Katalog ein. Die Rückmeldungen
 * für falsche Antworten kommen automatisch (Registrierung in ANZAHL_ARTEN beim Bauen der Fabrik).
 */
import type { Anzeige, AufgabeB, AufgabeT } from "./aufgaben";
import type { Katalogeintrag } from "./katalog";
import { zufall } from "./zufall";
import { ANZAHL_ARTEN, mindestSchalter, mitWort, muster, zahlText, type SchalterWort } from "./anzahlHilfe";

/** Gemeinsame Angaben eines Rahmens */
interface RahmenBasis {
  /** Kennung der Übung (eindeutig im Katalog) */
  id: string;
  titel: string;
  kompetenz: string;
  station: string;
  schalter: SchalterWort;
  /** Die zwei Stellungen eines Schalters, Standard: aus und an */
  zustaende?: readonly [string, string];
}

const BINAER_SCHALTER: SchalterWort = { eins: "Schalter", viele: "Schalter", mitViele: "Schaltern" };
const zweiZeichen = (r: RahmenBasis): readonly [string, string] => r.zustaende ?? ["aus", "an"];
const aus0 = (n: number): Anzeige => ({ art: "bits", bits: Array.from({ length: n }, () => 0) });
const zweierProdukt = (n: number): string => Array.from({ length: n }, () => "2").join(" · ");

// ---------------------------------------------------------------------------------------------------------------------
// Wie viele Muster passen in n Schalter? (T)

export interface MusterSzene {
  /** Spanne für die Zahl der Schalter */
  n: readonly [number, number];
  /** Ganzer Auftrag, endet mit „Tippe die Zahl.“ */
  auftrag: (n: number) => string;
  /** Beschriftung des Eingabefelds */
  label?: string;
  /** Anzeige zum Auftrag (Standard: n Lampen aus, ab 9 Schaltern ein Text) */
  reiz?: (n: number) => Anzeige;
}

export interface MusterRahmen extends RahmenBasis {
  szenen: readonly MusterSzene[];
}

export function musterZaehlenGenerator(rahmen: MusterRahmen): (seed: number) => AufgabeT {
  const { eins, viele } = rahmen.schalter;
  ANZAHL_ARTEN.set(rahmen.id, { art: "muster", schalter: rahmen.schalter });
  return (seed) => {
    const z = zufall(seed);
    const szene = z.pick(rahmen.szenen);
    const n = z.int(szene.n[0], szene.n[1]);
    const anzahl = muster(n);
    const reihe = n <= 10 ? zweierProdukt(n) : `2 · 2 · … · 2 (${n} Zweien)`;
    return {
      id: rahmen.id,
      seed,
      format: "T",
      station: rahmen.station,
      kompetenz: rahmen.kompetenz,
      titel: rahmen.titel,
      auftrag: szene.auftrag(n),
      tipps: [
        `Ein ${eins} hat 2 Muster, zwei ${viele} haben 4. Wie viele sind es bei drei ${viele}?`,
        `Jeder neue ${eins} verdoppelt die Zahl der Muster. Schreibe die Reihe 2, 4, 8, … auf.`,
        `Du brauchst so viele Zahlen in der Reihe, wie es ${viele} gibt. Die ${n}. Zahl in der Reihe 2, 4, 8, … ist die Lösung.`,
      ],
      erklaerung: `Jeder der ${n} ${viele} verdoppelt die Zahl der Muster.\n${reihe} = ${zahlText(anzahl)}\nDas Muster, bei dem nichts eingeschaltet ist, ist dabei.`,
      reiz: [szene.reiz ? szene.reiz(n) : n <= 8 ? aus0(n) : { art: "text", text: `${n} ${viele}` }],
      eingabe: { label: szene.label ?? "Anzahl der Muster", platzhalter: "Zahl", art: "zahl" },
      erwartet: [String(anzahl)],
    };
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// Wie viele Schalter brauche ich? (T)

export interface SchalterSzene {
  /** Spanne für die Zahl der Schalter, die gebraucht wird */
  k: readonly [number, number];
  /** Die Dinge, die unterschieden werden sollen, in der Mehrzahl: „Meldungen“ */
  dinge: string;
  /** Ganzer Auftrag für m Dinge, endet mit „Tippe die Zahl.“ */
  auftrag: (m: number) => string;
  label?: string;
  /** Anzeige zum Auftrag (Standard: Text „20 Meldungen“) */
  reiz?: (m: number) => Anzeige;
}

export interface SchalterRahmen extends RahmenBasis {
  szenen: readonly SchalterSzene[];
}

export function schalterNoetigGenerator(rahmen: SchalterRahmen): (seed: number) => AufgabeT {
  const w = rahmen.schalter;
  /** Szene, Schalterzahl k und Anzahl m: genau k Schalter sind nötig, Randfälle (2 hoch k und 2 hoch k-1 plus 1) kommen vor */
  const plan = (seed: number) => {
    const z = zufall(seed);
    const szene = z.pick(rahmen.szenen);
    const k = z.int(szene.k[0], szene.k[1]);
    const unten = muster(k - 1) + 1;
    const oben = muster(k);
    const r = z.next();
    let m: number;
    if (r < 0.2) m = oben;
    else if (r < 0.4) m = unten;
    else m = unten + 1 <= oben - 1 ? z.int(unten + 1, oben - 1) : z.pick([unten, oben]);
    return { szene, k, m };
  };
  ANZAHL_ARTEN.set(rahmen.id, { art: "schalter", schalter: w, plan: (seed) => { const p = plan(seed); return { m: p.m, dinge: p.szene.dinge }; } });
  return (seed) => {
    const { szene, k, m } = plan(seed);
    const kleiner = Math.max(1, k - 2);
    return {
      id: rahmen.id,
      seed,
      format: "T",
      station: rahmen.station,
      kompetenz: rahmen.kompetenz,
      titel: rahmen.titel,
      auftrag: szene.auftrag(m),
      tipps: [
        `Jedes Muster darf nur für eine Sache gelten. Du brauchst mindestens so viele Muster wie ${szene.dinge}.`,
        `Schreibe die Verdopplungsreihe auf: 2, 4, 8, 16, … Die erste Zahl gehört zu 1 ${w.eins}, die zweite zu 2 ${w.mitViele}.`,
        `Mit ${kleiner} ${mitWort(w, kleiner)} sind es ${zahlText(muster(kleiner))} Muster. Reicht das für ${zahlText(m)} ${szene.dinge}? Wenn nicht, probiere einen ${w.eins} mehr.`,
      ],
      erklaerung: `Mit ${k - 1} ${mitWort(w, k - 1)} gibt es ${zahlText(muster(k - 1))} Muster. Das reicht nicht für ${zahlText(m)} ${szene.dinge}.\nMit ${k} ${mitWort(w, k)} gibt es ${zahlText(muster(k))} Muster. Das reicht.`,
      reiz: [szene.reiz ? szene.reiz(m) : { art: "text", text: `${zahlText(m)} ${szene.dinge}` }],
      eingabe: { label: szene.label ?? `Anzahl der ${w.viele}`, platzhalter: "Zahl", art: "zahl" },
      erwartet: [String(k)],
    };
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// Jeder Schalter verdoppelt (B)

export interface VerdoppelnSzene {
  /** Spanne für den ersten Satz (mit n0 Schaltern) */
  start: readonly [number, number];
  /** Ohne den Satz „Tippe eine Lücke an …“ */
  auftrag: string;
  /** Bühne zur Aussage; Standard: so viele Lampen aus, wie am Ende im Text vorkommen (höchstens 8) */
  buehne?: (nMax: number) => Anzeige;
}

export interface VerdoppelnRahmen extends RahmenBasis {
  szenen: readonly VerdoppelnSzene[];
}

export function verdoppelnGenerator(rahmen: VerdoppelnRahmen): (seed: number) => AufgabeB {
  const w = rahmen.schalter;
  const [aus, an] = zweiZeichen(rahmen);
  ANZAHL_ARTEN.set(rahmen.id, { art: "verdoppeln", schalter: w });
  return (seed) => {
    const z = zufall(seed);
    const szene = z.pick(rahmen.szenen);
    const n0 = z.int(szene.start[0], szene.start[1]);
    const werte = [1, 2, 3].map((i) => muster(n0 + i));
    // Ablenker aus Fehlvorstellungen: vorherige Zahl plus 2 (statt mal 2), Schalterzahl mal 2
    const kandidaten = z.mischen(werte.flatMap((wert, i) => [wert / 2 + 2, 2 * (n0 + i + 1)]));
    const ablenker: number[] = [];
    for (const k of [...kandidaten, ...werte.map((wert) => wert + 2)]) {
      if (!werte.includes(k) && !ablenker.includes(k) && ablenker.length < 2) ablenker.push(k);
    }
    const ersterSatz = n0 === 1 ? `Mit 1 ${w.eins} gibt es 2 Muster: ${aus} und ${an}. ` : `Mit ${n0} ${mitWort(w, n0)} gibt es ${muster(n0)} Muster. `;
    const nMax = n0 + 3;
    return {
      id: rahmen.id,
      seed,
      format: "B",
      station: rahmen.station,
      kompetenz: rahmen.kompetenz,
      titel: rahmen.titel,
      auftrag: `${szene.auftrag} Tippe eine Lücke an und wähle die Antwort.`,
      tipps: [
        `Nimm die Muster, die es schon gibt. Jetzt kommt ein ${w.eins} dazu. In wie vielen Stellungen kann er bei jedem alten Muster stehen?`,
        `Jedes alte Muster gibt es zweimal: einmal mit dem neuen ${w.eins} ${aus} und einmal mit ihm ${an}.`,
        "Verdopple die Zahl aus dem Satz davor, Schritt für Schritt.",
      ],
      erklaerung: `Jedes alte Muster gibt es jetzt zweimal: mit dem neuen ${w.eins} ${aus} und mit dem neuen ${w.eins} ${an}.`,
      teile: [
        `${ersterSatz}Mit ${n0 + 1} ${mitWort(w, n0 + 1)} gibt es `,
        { luecke: 0 },
        ` Muster. Mit ${n0 + 2} ${mitWort(w, n0 + 2)} gibt es `,
        { luecke: 1 },
        ` Muster. Mit ${nMax} ${mitWort(w, nMax)} gibt es `,
        { luecke: 2 },
        ` Muster. Mit jedem neuen ${w.eins} `,
        { luecke: 3 },
        " sich die Zahl der Muster.",
      ],
      wortliste: z.mischen([...werte.map(String), ...ablenker.map(String), "verdoppelt", "verdreifacht", "halbiert"]),
      loesung: [...werte.map(String), "verdoppelt"],
      buehne: szene.buehne ? szene.buehne(nMax) : aus0(Math.min(nMax, 8)),
    };
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// Die drei Übungen der Schalterreihe (Rahmen Lichterkette und Co.)

const bi4MusterZaehlen = musterZaehlenGenerator({
  id: "bi4-muster-zaehlen",
  titel: "Wie viele Muster?",
  kompetenz: "BI4",
  station: "Schalterreihe",
  schalter: BINAER_SCHALTER,
  szenen: [
    { n: [3, 8], auftrag: (n) => `Nutrotto baut eine Lichterkette mit ${n} Schaltern. Wie viele verschiedene Muster kann sie zeigen? Auch alles aus zählt mit.` },
    { n: [3, 8], auftrag: (n) => `Die Tür von Nutrottos Werkstatt öffnet bei einem Muster aus ${n} Schaltern. Wie viele Muster gibt es? Auch alles aus zählt mit.` },
    { n: [3, 8], auftrag: (n) => `Nutrottos Leuchtturm hat ${n} Signallampen, jede ist an oder aus. Wie viele Signale kann er zeigen? Alles aus zählt mit.` },
    { n: [9, 10], auftrag: (n) => `Nutrottos Tastenfeld hat ${n} Schalter. Wie viele verschiedene Muster gibt es? Auch alles aus zählt mit.` },
  ],
});

const bi4SchalterNoetig = schalterNoetigGenerator({
  id: "bi4-schalter-noetig",
  titel: "Wie viele Schalter brauche ich?",
  kompetenz: "BI4",
  station: "Schalterreihe",
  schalter: BINAER_SCHALTER,
  szenen: [
    {
      k: [3, 6],
      dinge: "Meldungen",
      auftrag: (m) => `Nutrottos Wetterstation kennt ${m} Meldungen. Jede bekommt ein eigenes Muster aus Schaltern. Wie viele Schalter braucht sie mindestens?`,
    },
    {
      k: [3, 5],
      dinge: "Etagen",
      auftrag: (m) => `Nutrottos Hochhaus hat ${m} Etagen. Der Aufzug erkennt jede an einem eigenen Muster aus Schaltern. Wie viele Schalter braucht er mindestens?`,
    },
    {
      k: [2, 4],
      dinge: "Ampelphasen",
      auftrag: (m) => `Nutrottos Ampelsteuerung kennt ${m} Ampelphasen. Jede bekommt ein eigenes Muster aus Schaltern. Wie viele Schalter braucht sie mindestens?`,
    },
    {
      k: [4, 8],
      dinge: "Befehle",
      auftrag: (m) => `Nutrottos Roboter versteht ${m} Befehle. Jeder bekommt ein eigenes Muster aus Schaltern. Wie viele Schalter braucht er mindestens?`,
    },
  ],
});

const bi4VerdoppelnLuecken = verdoppelnGenerator({
  id: "bi4-verdoppeln-luecken",
  titel: "Jeder Schalter verdoppelt",
  kompetenz: "BI4",
  station: "Schalterreihe",
  schalter: BINAER_SCHALTER,
  szenen: [{ start: [1, 4], auftrag: "Nutrottos Lichterkette bekommt immer einen Schalter dazu. Wie viele Muster kann sie dann zeigen?" }],
});

/** Hilfsfunktionen für Rahmen in anderen Unterkapiteln */
export { mindestSchalter, muster };

export const ANZAHL_EINTRAEGE: readonly Katalogeintrag[] = [
  { id: "bi4-verdoppeln-luecken", format: "B", kompetenz: "BI4", station: "Schalterreihe", titel: "Jeder Schalter verdoppelt", generator: bi4VerdoppelnLuecken, reihenfolge: -1 },
  { id: "bi4-muster-zaehlen", format: "T", kompetenz: "BI4", station: "Schalterreihe", titel: "Wie viele Muster?", generator: bi4MusterZaehlen, reihenfolge: 1 },
  { id: "bi4-schalter-noetig", format: "T", kompetenz: "BI4", station: "Schalterreihe", titel: "Wie viele Schalter brauche ich?", generator: bi4SchalterNoetig, reihenfolge: 5 },
];
