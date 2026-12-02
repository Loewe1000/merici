/**
 * Jahrgang 10, Kapitel 1 Algorithmen vertiefen (Unterkapitel jg10-1-1 Struktogramme lesen und zeichnen, jg10-1-2
 * Struktogramm und Programm, jg10-1-3 Systematisch testen, jg10-1-4 Abläufe in Teilschritte gliedern). Wer dieses
 * Kapitel füllt, ergänzt nur diese Datei (Hilfen und ein Beispiel: hilfen.ts).
 *
 * Inhalt: je Unterkapitel 6 bis 7 Übungen (Erarbeitung zuerst, dann geführt vor frei). Die Beispielübungen
 * jg10-struktogramm-ausgabe (1-1) und jg10-teilschritte-ordnen (1-4) bleiben unverändert erhalten. Für Struktogramme,
 * Python-Text, Beschreibung und Auswertung gibt es unten eine kleine Maschine (ein Programm als Baum).
 */
import type { Anzeige, AufgabeK, AufgabeO, AufgabeS, AufgabeT, AufgabeZ, Karte, KZelle, StruktoKnoten } from "../aufgaben";
import type { Katalogeintrag } from "../katalog";
import { zufall, type Zufall } from "../zufall";
import { eintrag, kopf } from "./hilfen";

const ORT_STRUKTO = "jg10-1-1";
const ORT_PROGRAMM = "jg10-1-2";
const ORT_TESTEN = "jg10-1-3";
const ORT_TEILSCHRITTE = "jg10-1-4";

// ---------------------------------------------------------------------------
// jg10-1-1 · T: Was gibt das Struktogramm aus?

export const JG10_STRUKTO_ID = "jg10-struktogramm-ausgabe";

const ERKLAER_BAUM: StruktoKnoten = {
  typ: "sequenz",
  schritte: [
    { typ: "anweisung", text: "zahl ← 7" },
    {
      typ: "verzweigung",
      bedingung: "zahl > 5",
      ja: { typ: "anweisung", text: "gib „groß“ aus" },
      nein: { typ: "anweisung", text: "gib „klein“ aus" },
    },
    { typ: "zaehlschleife", kopf: "für i von 1 bis 3", rumpf: { typ: "anweisung", text: "gib i aus" } },
  ],
};

type Bedingung = { text: (g: number) => string; gilt: (i: number, g: number) => boolean };
const BEDINGUNGEN: readonly Bedingung[] = [
  { text: (g) => `i > ${g}`, gilt: (i, g) => i > g },
  { text: (g) => `i < ${g}`, gilt: (i, g) => i < g },
  { text: () => "i ist gerade", gilt: (i) => i % 2 === 0 },
];
type Summand = { text: string; wert: (i: number) => number };
const SUMMANDEN: readonly Summand[] = [
  { text: "i", wert: (i) => i },
  { text: "i * 2", wert: (i) => i * 2 },
  { text: "2", wert: () => 2 },
];

export function jg10StruktogrammAusgabe(seed: number): AufgabeT {
  const z = zufall(seed);
  for (;;) {
    const n = z.int(5, 8);
    const g = z.int(2, 5);
    const bed = z.pick(BEDINGUNGEN);
    const add = z.pick(SUMMANDEN);
    const passt = Array.from({ length: n }, (_, k) => k + 1).filter((i) => bed.gilt(i, g));
    if (passt.length < 2 || passt.length > n - 1) continue;
    const beitraege = passt.map((i) => add.wert(i));
    const summe = beitraege.reduce((a, b) => a + b, 0);
    if (new Set(beitraege).size < 2 && add.text !== "2") continue;
    const baum: StruktoKnoten = {
      typ: "sequenz",
      schritte: [
        { typ: "anweisung", text: "summe ← 0" },
        {
          typ: "zaehlschleife",
          kopf: `für i von 1 bis ${n}`,
          rumpf: {
            typ: "verzweigung",
            bedingung: bed.text(g),
            ja: { typ: "anweisung", text: `summe ← summe + ${add.text}` },
          },
        },
        { typ: "anweisung", text: "gib summe aus" },
      ],
    };
    return {
      id: JG10_STRUKTO_ID,
      seed,
      format: "T",
      ...kopf(ORT_STRUKTO),
      titel: "Was gibt das Struktogramm aus?",
      auftrag: "Lies das Struktogramm von oben nach unten. Welche Zahl gibt es am Ende aus?",
      info: {
        titel: "So liest du ein Struktogramm",
        absaetze: [
          "Ein Struktogramm liest du von oben nach unten. Jeder Kasten ist ein Schritt.",
          "Ein Kasten mit Dreieck ist eine Verzweigung: Links steht, was bei „ja“ geschieht, rechts, was bei „nein“ geschieht. Ein Kasten mit Balken links ist eine Schleife: Alles darin wird wiederholt.",
        ],
        anzeige: { art: "struktogramm", baum: ERKLAER_BAUM },
      },
      tipps: [
        "Gehe das Struktogramm von oben nach unten durch. Starte mit dem ersten Kasten.",
        "Die Schleife läuft für jeden Wert von i. Prüfe bei jedem i, ob die Bedingung stimmt (ja) oder nicht (nein).",
        "Schreibe für jedes i ein Ja oder Nein auf. Nur bei Ja verändert sich summe. Addiere zum Schluss.",
      ],
      erklaerung: `Die Bedingung stimmt für i = ${passt.join(", ")}. Dazu kommt jedes Mal ${add.text}. Die Summe ist:\n${beitraege.join(" + ")} = ${summe}`,
      reiz: [{ art: "struktogramm", baum }],
      eingabe: { label: "Ausgabe", platzhalter: "Zahl", art: "zahl" },
      erwartet: [String(summe)],
      hinweis: "Prüfe bei jedem i die Bedingung im Dreieck. Nur bei „ja“ wird etwas addiert.",
    };
  }
}

// ---------------------------------------------------------------------------
// jg10-1-4 · O: Teilschritte in die richtige Reihenfolge bringen

export const JG10_TEILSCHRITTE_ID = "jg10-teilschritte-ordnen";

interface Ablauf {
  titel: string;
  /** acht Schritte in richtiger Reihenfolge; jede Auswahl von fünf davon in dieser Reihenfolge ergibt einen sinnvollen Ablauf */
  schritte: readonly string[];
}

const ABLAEUFE: readonly Ablauf[] = [
  {
    titel: "einen Fahrradschlauch flicken",
    schritte: [
      "Das Fahrrad umdrehen",
      "Das Rad ausbauen",
      "Den Schlauch aus dem Reifen nehmen",
      "Das Loch im Wasserbad suchen",
      "Die Stelle trocknen und aufrauen",
      "Den Flicken aufkleben",
      "Den Schlauch in den Reifen legen",
      "Das Rad wieder einbauen",
    ],
  },
  {
    titel: "eine Datei per E-Mail verschicken",
    schritte: [
      "Das Mailprogramm öffnen",
      "Eine neue Nachricht beginnen",
      "Die Adresse eintragen",
      "Den Betreff schreiben",
      "Den Text schreiben",
      "Die Datei anhängen",
      "Alles noch einmal lesen",
      "Auf „Senden“ klicken",
    ],
  },
  {
    titel: "eine Pizza backen",
    schritte: [
      "Den Ofen vorheizen",
      "Den Teig ausrollen",
      "Den Teig belegen",
      "Die Pizza auf das Blech legen",
      "Das Blech in den Ofen schieben",
      "Die Zeit stellen",
      "Die Pizza herausnehmen",
      "Die Pizza schneiden",
    ],
  },
  {
    titel: "ein Foto am Computer bearbeiten",
    schritte: [
      "Das Bildprogramm öffnen",
      "Das Foto laden",
      "Den Ausschnitt wählen",
      "Die Helligkeit einstellen",
      "Den Kontrast einstellen",
      "Das Ergebnis ansehen",
      "Die Datei speichern",
      "Das Programm schließen",
    ],
  },
];

/** Fünf von acht Schritten, in der Reihenfolge des Ablaufs, dann gemischt (nie schon richtig) */
export function jg10TeilschritteOrdnen(seed: number): AufgabeO {
  const z = zufall(seed);
  const ablauf = z.pick(ABLAEUFE);
  const gewaehlt = z.auswahl(ablauf.schritte.map((text, index) => ({ text, index })), 5).sort((a, b) => a.index - b.index);
  const richtig = gewaehlt.map((s) => s.text);
  let gemischt = z.mischen(richtig);
  while (gemischt.every((t, i) => t === richtig[i])) gemischt = z.mischen(richtig);
  const karten = gemischt.map((text, i) => ({ id: `k${i}`, anzeige: { art: "text" as const, text } }));
  const idVon = (text: string) => karten.find((k) => k.anzeige.text === text)!.id;
  return {
    id: JG10_TEILSCHRITTE_ID,
    seed,
    format: "O",
    ...kopf(ORT_TEILSCHRITTE),
    titel: "Teilschritte ordnen",
    auftrag: `Nutrotto soll ${ablauf.titel}. Bringe die Teilschritte in die richtige Reihenfolge.`,
    tipps: [
      "Überlege, womit der Ablauf anfängt und womit er enden muss.",
      "Manche Schritte brauchen etwas, das vorher fertig sein muss. Frage bei jeder Karte: Was muss schon erledigt sein?",
      "Der erste Schritt braucht nichts, was vorher fertig sein muss. Nach dem letzten Schritt ist nichts mehr zu tun. Ordne die übrigen Karten dazwischen ein.",
    ],
    erklaerung: `Ein Ablauf lässt sich in Teilschritte gliedern. Jeder Schritt baut auf dem vorigen auf. Hier: ${richtig.join(", dann ")}.`,
    karten,
    loesung: richtig.map(idVon),
    markeAnfang: "zuerst",
    markeEnde: "zuletzt",
  };
}


// ===========================================================================
// Kleine Struktogramm-Maschine: Ein Programm ist ein Baum. Daraus entstehen Struktogramm, Python-Text, Beschreibung
// in Worten und die Auswertung (Ausgabe, Variablenwerte nach jedem Durchlauf). Mutationen liefern Ablenker, die sich
// vom Original nur in einer Stelle unterscheiden und eine andere Ausgabe haben.

type Env = Record<string, number>;
type Rechenzeichen = "+" | "-" | "*";
type Ausdr = { k: "zahl"; n: number } | { k: "var"; v: string } | { k: "op"; op: Rechenzeichen; l: Ausdr; r: Ausdr };
type Vgl = ">" | "<" | ">=" | "<=" | "==";
type Bed = { k: "vgl"; v: string; op: Vgl; n: number } | { k: "gerade"; v: string };
type St =
  | { t: "set"; v: string; a: Ausdr }
  | { t: "out"; a: Ausdr }
  | { t: "text"; s: string }
  | { t: "if"; b: Bed; ja: St; nein?: St }
  | { t: "for"; v: string; von: number; bis: number; rumpf: St }
  | { t: "while"; b: Bed; rumpf: St; hinten?: boolean }
  | { t: "seq"; s: readonly St[] };

const zl = (n: number): Ausdr => ({ k: "zahl", n });
const vr = (v: string): Ausdr => ({ k: "var", v });
const rechne = (op: Rechenzeichen, l: Ausdr, r: Ausdr): Ausdr => ({ k: "op", op, l, r });
const vgl = (v: string, op: Vgl, n: number): Bed => ({ k: "vgl", v, op, n });
const gerade = (v: string): Bed => ({ k: "gerade", v });
const setze = (v: string, a: Ausdr): St => ({ t: "set", v, a });
const ausgabe = (a: Ausdr): St => ({ t: "out", a });
const ausgabeText = (s: string): St => ({ t: "text", s });
const falls = (b: Bed, ja: St, nein?: St): St => (nein ? { t: "if", b, ja, nein } : { t: "if", b, ja });
const fuer = (v: string, von: number, bis: number, rumpf: St): St => ({ t: "for", v, von, bis, rumpf });
const solange = (b: Bed, rumpf: St): St => ({ t: "while", b, rumpf });
const bisBed = (b: Bed, rumpf: St): St => ({ t: "while", b, rumpf, hinten: true });
const folge = (...s: St[]): St => ({ t: "seq", s });

const PREZ: Record<Rechenzeichen, number> = { "+": 1, "-": 1, "*": 2 };
function ausdrText(e: Ausdr): string {
  switch (e.k) {
    case "zahl":
      return String(e.n);
    case "var":
      return e.v;
    case "op": {
      const kl = (c: Ausdr, rechts: boolean) => (c.k === "op" && (PREZ[c.op] < PREZ[e.op] || (rechts && PREZ[c.op] === PREZ[e.op])) ? `(${ausdrText(c)})` : ausdrText(c));
      return `${kl(e.l, false)} ${e.op} ${kl(e.r, true)}`;
    }
  }
}
function ausdrWert(e: Ausdr, env: Env): number {
  switch (e.k) {
    case "zahl":
      return e.n;
    case "var":
      if (!(e.v in env)) throw new Error(`Variable ${e.v} hat noch keinen Wert`);
      return env[e.v];
    case "op": {
      const l = ausdrWert(e.l, env);
      const r = ausdrWert(e.r, env);
      return e.op === "+" ? l + r : e.op === "-" ? l - r : l * r;
    }
  }
}

const VGL_ZEICHEN: Record<Vgl, string> = { ">": ">", "<": "<", ">=": "≥", "<=": "≤", "==": "=" };
const VGL_NEG: Record<Vgl, string> = { ">": "<=", "<": ">=", ">=": "<", "<=": ">", "==": "!=" };
const VGL_WORTE: Record<Vgl, string> = { ">": "größer als", "<": "kleiner als", ">=": "mindestens", "<=": "höchstens", "==": "gleich" };
const bedText = (b: Bed): string => (b.k === "gerade" ? `${b.v} ist gerade` : `${b.v} ${VGL_ZEICHEN[b.op]} ${b.n}`);
const bedPython = (b: Bed): string => (b.k === "gerade" ? `${b.v} % 2 == 0` : `${b.v} ${b.op} ${b.n}`);
const bedPythonNicht = (b: Bed): string => (b.k === "gerade" ? `${b.v} % 2 != 0` : `${b.v} ${VGL_NEG[b.op]} ${b.n}`);
const bedWorte = (b: Bed): string => (b.k === "gerade" ? `${b.v} gerade ist` : `${b.v} ${VGL_WORTE[b.op]} ${b.n} ist`);
function bedWert(b: Bed, env: Env): boolean {
  if (!(b.v in env)) throw new Error(`Variable ${b.v} hat noch keinen Wert`);
  const w = env[b.v];
  if (b.k === "gerade") return w % 2 === 0;
  switch (b.op) {
    case ">":
      return w > b.n;
    case "<":
      return w < b.n;
    case ">=":
      return w >= b.n;
    case "<=":
      return w <= b.n;
    case "==":
      return w === b.n;
  }
}

interface Lauf {
  env: Env;
  out: string[];
  /** Variablenwerte nach jedem Durchlauf einer Schleife auf der obersten Ebene */
  spur: Env[];
  schritte: number;
}

function laufe(st: St, c: Lauf, tiefe: number): void {
  if (++c.schritte > 4000) throw new Error("Programm läuft zu lange");
  switch (st.t) {
    case "set":
      c.env[st.v] = ausdrWert(st.a, c.env);
      return;
    case "out":
      c.out.push(String(ausdrWert(st.a, c.env)));
      return;
    case "text":
      c.out.push(st.s);
      return;
    case "if":
      if (bedWert(st.b, c.env)) laufe(st.ja, c, tiefe);
      else if (st.nein) laufe(st.nein, c, tiefe);
      return;
    case "for":
      for (let i = st.von; i <= st.bis; i++) {
        c.env[st.v] = i;
        laufe(st.rumpf, c, tiefe + 1);
        if (tiefe === 0) c.spur.push({ ...c.env });
      }
      return;
    case "while":
      if (st.hinten) {
        do {
          laufe(st.rumpf, c, tiefe + 1);
          if (tiefe === 0) c.spur.push({ ...c.env });
        } while (!bedWert(st.b, c.env));
      } else {
        while (bedWert(st.b, c.env)) {
          laufe(st.rumpf, c, tiefe + 1);
          if (tiefe === 0) c.spur.push({ ...c.env });
        }
      }
      return;
    case "seq":
      for (const s of st.s) laufe(s, c, tiefe);
  }
}

function ausfuehren(st: St): Lauf {
  const c: Lauf = { env: {}, out: [], spur: [], schritte: 0 };
  laufe(st, c, 0);
  return c;
}
const ausgabeVon = (st: St): string => ausfuehren(st).out.join(" | ");

function zuStrukto(st: St): StruktoKnoten {
  switch (st.t) {
    case "set":
      return { typ: "anweisung", text: `${st.v} ← ${ausdrText(st.a)}` };
    case "out":
      return { typ: "anweisung", text: `gib ${ausdrText(st.a)} aus` };
    case "text":
      return { typ: "anweisung", text: `gib „${st.s}“ aus` };
    case "if":
      return { typ: "verzweigung", bedingung: bedText(st.b), ja: zuStrukto(st.ja), ...(st.nein ? { nein: zuStrukto(st.nein) } : {}) };
    case "for":
      return { typ: "zaehlschleife", kopf: `für ${st.v} von ${st.von} bis ${st.bis}`, rumpf: zuStrukto(st.rumpf) };
    case "while":
      return { typ: "schleife", bedingung: bedText(st.b), rumpf: zuStrukto(st.rumpf), pruefung: st.hinten ? "hinten" : "vorn" };
    case "seq":
      return st.s.length === 1 ? zuStrukto(st.s[0]) : { typ: "sequenz", schritte: st.s.map(zuStrukto) };
  }
}

interface PyOpt {
  /** Zählschleife als while-Schleife mit eigenem Zähler schreiben */
  forAlsWhile?: boolean;
  /** Verzweigung mit verneinter Bedingung und vertauschten Zweigen schreiben */
  gedreht?: boolean;
}

function zuPython(st: St, opt: PyOpt = {}, ein = 0): string[] {
  const vor = "    ".repeat(ein);
  switch (st.t) {
    case "set":
      return [`${vor}${st.v} = ${ausdrText(st.a)}`];
    case "out":
      return [`${vor}print(${ausdrText(st.a)})`];
    case "text":
      return [`${vor}print("${st.s}")`];
    case "if":
      if (opt.gedreht && st.nein) return [`${vor}if ${bedPythonNicht(st.b)}:`, ...zuPython(st.nein, opt, ein + 1), `${vor}else:`, ...zuPython(st.ja, opt, ein + 1)];
      return [`${vor}if ${bedPython(st.b)}:`, ...zuPython(st.ja, opt, ein + 1), ...(st.nein ? [`${vor}else:`, ...zuPython(st.nein, opt, ein + 1)] : [])];
    case "for":
      if (opt.forAlsWhile)
        return [`${vor}${st.v} = ${st.von}`, `${vor}while ${st.v} <= ${st.bis}:`, ...zuPython(st.rumpf, opt, ein + 1), `${vor}    ${st.v} = ${st.v} + 1`];
      return [`${vor}for ${st.v} in range(${st.von}, ${st.bis + 1}):`, ...zuPython(st.rumpf, opt, ein + 1)];
    case "while":
      if (st.hinten) throw new Error("Schleife mit Bedingung unten gibt es hier nur im Struktogramm");
      return [`${vor}while ${bedPython(st.b)}:`, ...zuPython(st.rumpf, opt, ein + 1)];
    case "seq":
      return st.s.flatMap((s) => zuPython(s, opt, ein));
  }
}
const pythonText = (st: St, opt?: PyOpt): string => zuPython(st, opt).join("\n");
const codeAnzeige = (st: St, opt?: PyOpt, zeilennummern = true): Anzeige => ({ art: "code", sprache: "python", text: pythonText(st, opt), ...(zeilennummern ? {} : { zeilennummern: false }) });
const struktoAnzeige = (st: St, unterschrift?: string): Anzeige => ({ art: "struktogramm", baum: zuStrukto(st), ...(unterschrift ? { unterschrift } : {}) });

/** Das Programm in Worten, Satz für Satz */
function phrase(st: St): string {
  switch (st.t) {
    case "set":
      return `setze ${st.v} auf ${ausdrText(st.a)}`;
    case "out":
      return `gib ${ausdrText(st.a)} aus`;
    case "text":
      return `gib „${st.s}“ aus`;
    case "if":
      return `wenn ${bedWorte(st.b)}, dann ${phrase(st.ja)}${st.nein ? `, sonst ${phrase(st.nein)}` : ""}`;
    case "for":
      return `wiederhole für ${st.v} von ${st.von} bis ${st.bis}: ${phrase(st.rumpf)}`;
    case "while":
      return `wiederhole ${st.hinten ? "bis" : "solange"} ${bedWorte(st.b)}: ${phrase(st.rumpf)}`;
    case "seq":
      return st.s.map(phrase).join(", danach ");
  }
}
function beschreibung(st: St): string {
  const schritte = st.t === "seq" ? st.s : [st];
  return schritte
    .map((s) => {
      const p = phrase(s);
      return `${p.charAt(0).toUpperCase()}${p.slice(1)}.`;
    })
    .join(" ");
}

// --- Abwandlungen: genau eine Stelle ändern ---------------------------------

type AbwArt = "rechnung" | "operator" | "grenzzahl" | "zweige" | "schleifengrenze" | "reihenfolge";
interface Abw {
  art: AbwArt;
  st: St;
}

const ABW_INFO: Record<AbwArt, { code: string; hinweis: string }> = {
  rechnung: { code: "strukto-rechnung", hinweis: "In einer Rechnung oder einem Startwert weicht diese Antwort ab. Vergleiche jede Zuweisung Zeichen für Zeichen." },
  operator: { code: "strukto-operator", hinweis: "In einer Bedingung steht ein anderes Vergleichszeichen. Prüfe genau, ob „größer“, „kleiner“ und „gleich“ passen." },
  grenzzahl: { code: "strukto-grenzzahl", hinweis: "In einer Bedingung steht eine andere Zahl. Vergleiche die Zahlen genau." },
  zweige: { code: "strukto-zweige", hinweis: "Hier sind „ja“ und „nein“ vertauscht. Prüfe, was bei erfüllter Bedingung geschieht." },
  schleifengrenze: { code: "strukto-schleifengrenze", hinweis: "Die Schleife läuft hier über andere Werte. Zähle nach, bei welchem Wert sie beginnt und bei welchem sie endet." },
  reihenfolge: { code: "strukto-reihenfolge", hinweis: "Zwei Schritte stehen hier in anderer Reihenfolge. Die Reihenfolge ändert, was berechnet wird." },
};

function mutAusdr(e: Ausdr): Ausdr[] {
  if (e.k === "var") return [];
  if (e.k === "zahl") return [zl(e.n + 1)];
  const andere = (["+", "-", "*"] as const).filter((o) => o !== e.op).map((op): Ausdr => ({ ...e, op }));
  return [...andere, ...mutAusdr(e.l).map((l): Ausdr => ({ ...e, l })), ...mutAusdr(e.r).map((r): Ausdr => ({ ...e, r }))];
}

const VGL_NACHBAR: Record<Vgl, readonly Vgl[]> = { ">": [">=", "<"], "<": ["<=", ">"], ">=": [">", "<="], "<=": ["<", ">="], "==": [] };
function mutBed(b: Bed): { art: AbwArt; b: Bed }[] {
  if (b.k === "gerade") return [];
  return [
    ...VGL_NACHBAR[b.op].map((op) => ({ art: "operator" as const, b: { ...b, op } })),
    { art: "grenzzahl" as const, b: { ...b, n: b.n + 1 } },
    { art: "grenzzahl" as const, b: { ...b, n: b.n - 1 } },
  ];
}

function abwandlungen(st: St): Abw[] {
  const r: Abw[] = [];
  switch (st.t) {
    case "set":
      for (const a of mutAusdr(st.a)) r.push({ art: "rechnung", st: { ...st, a } });
      break;
    case "out":
      for (const a of mutAusdr(st.a)) r.push({ art: "rechnung", st: { ...st, a } });
      break;
    case "if":
      for (const m of mutBed(st.b)) r.push({ art: m.art, st: { ...st, b: m.b } });
      if (st.nein) r.push({ art: "zweige", st: { ...st, ja: st.nein, nein: st.ja } });
      for (const x of abwandlungen(st.ja)) r.push({ art: x.art, st: { ...st, ja: x.st } });
      if (st.nein) for (const x of abwandlungen(st.nein)) r.push({ art: x.art, st: { ...st, nein: x.st } });
      break;
    case "for":
      r.push({ art: "schleifengrenze", st: { ...st, bis: st.bis - 1 } }, { art: "schleifengrenze", st: { ...st, bis: st.bis + 1 } }, { art: "schleifengrenze", st: { ...st, von: st.von + 1 } });
      for (const x of abwandlungen(st.rumpf)) r.push({ art: x.art, st: { ...st, rumpf: x.st } });
      break;
    case "while":
      for (const m of mutBed(st.b)) r.push({ art: m.art, st: { ...st, b: m.b } });
      for (const x of abwandlungen(st.rumpf)) r.push({ art: x.art, st: { ...st, rumpf: x.st } });
      break;
    case "seq":
      st.s.forEach((s, i) => {
        for (const x of abwandlungen(s)) r.push({ art: x.art, st: { ...st, s: st.s.map((o, j) => (j === i ? x.st : o)) } });
        if (i + 1 < st.s.length) {
          const getauscht = [...st.s];
          [getauscht[i], getauscht[i + 1]] = [getauscht[i + 1], getauscht[i]];
          r.push({ art: "reihenfolge", st: { ...st, s: getauscht } });
        }
      });
      break;
  }
  return r;
}

/** `anzahl` Abwandlungen mit anderer Ausgabe, möglichst verschiedener Art; null, wenn es zu wenige gibt */
function waehleAbwandlungen(z: Zufall, st: St, anzahl: number): Abw[] | null {
  const soll = ausgabeVon(st);
  const gesehen = new Set<string>([JSON.stringify(st)]);
  const brauchbar: Abw[] = [];
  for (const a of z.mischen(abwandlungen(st))) {
    const key = JSON.stringify(a.st);
    if (gesehen.has(key)) continue;
    gesehen.add(key);
    let aus: string;
    try {
      aus = ausgabeVon(a.st);
    } catch {
      continue;
    }
    if (aus !== soll) brauchbar.push(a);
  }
  const gewaehlt: Abw[] = [];
  for (const a of brauchbar) if (gewaehlt.length < anzahl && !gewaehlt.some((g) => g.art === a.art)) gewaehlt.push(a);
  for (const a of brauchbar) if (gewaehlt.length < anzahl && !gewaehlt.includes(a)) gewaehlt.push(a);
  return gewaehlt.length === anzahl ? gewaehlt : null;
}

// --- Programmfamilien ---------------------------------------------------------

type Familie = "summe" | "zaehler" | "wahl" | "solange" | "summeWenn";

function progSumme(z: Zufall): St {
  const s = z.pick(["summe", "gesamt", "punkte"]);
  const n = z.int(4, 7);
  const term = z.pick<Ausdr>([vr("i"), rechne("*", vr("i"), zl(2)), rechne("+", vr("i"), zl(1)), rechne("*", vr("i"), zl(3))]);
  return folge(setze(s, zl(0)), fuer("i", 1, n, setze(s, rechne("+", vr(s), term))), ausgabe(vr(s)));
}

function progZaehler(z: Zufall): St {
  const a = z.pick(["anzahl", "treffer", "zaehler"]);
  const n = z.int(6, 10);
  const g = z.int(2, n - 3);
  const b = z.pick<Bed>([gerade("i"), vgl("i", ">", g), vgl("i", "<=", g), vgl("i", ">=", g)]);
  return folge(setze(a, zl(0)), fuer("i", 1, n, falls(b, setze(a, rechne("+", vr(a), zl(1))))), ausgabe(vr(a)));
}

const WAHLTEXTE: readonly (readonly [string, string])[] = [
  ["groß", "klein"],
  ["ja", "nein"],
  ["bestanden", "nicht bestanden"],
  ["warm", "kalt"],
  ["Kinderpreis", "Normalpreis"],
];
function progWahl(z: Zufall): St {
  const v = z.pick(["punkte", "alter", "wert", "zahl"]);
  const n = z.int(5, 15);
  const start = n + z.pick([-1, 0, 1]);
  const op = z.pick<Vgl>([">", "<", ">=", "<="]);
  const [ja, nein] = z.pick(WAHLTEXTE);
  return folge(setze(v, zl(start)), falls(vgl(v, op, n), ausgabeText(ja), ausgabeText(nein)));
}

function progSolange(z: Zufall): St {
  const x = z.pick(["x", "wert", "zahl"]);
  const a = z.pick(["anzahl", "schritte", "runden"]);
  const start = z.int(1, 3);
  const mal = z.int(0, 1) === 1;
  const k = mal ? 2 : z.int(2, 4);
  const durchlaeufe = z.int(2, 5);
  let w = start;
  for (let i = 0; i < durchlaeufe; i++) w = mal ? w * k : w + k;
  return folge(
    setze(x, zl(start)),
    setze(a, zl(0)),
    solange(vgl(x, "<", w), folge(setze(x, rechne(mal ? "*" : "+", vr(x), zl(k))), setze(a, rechne("+", vr(a), zl(1))))),
    ausgabe(vr(a)),
  );
}

function progSummeWenn(z: Zufall): St {
  const s = z.pick(["summe", "gesamt", "punkte"]);
  const n = z.int(5, 8);
  const g = z.int(2, n - 2);
  const op = z.pick<Vgl>([">", "<", "<=", ">="]);
  return folge(setze(s, zl(0)), fuer("i", 1, n, falls(vgl("i", op, g), setze(s, rechne("+", vr(s), vr("i"))), setze(s, rechne("+", vr(s), zl(1))))), ausgabe(vr(s)));
}

const FAMILIEN: Record<Familie, (z: Zufall) => St> = { summe: progSumme, zaehler: progZaehler, wahl: progWahl, solange: progSolange, summeWenn: progSummeWenn };
const alleFamilien = Object.keys(FAMILIEN) as Familie[];

/** Ein Programm mit Ausgabe, höchstens 6 Zeichen je Ausgabe nicht nötig; Ablenker brauchbar */
function programmMitAblenkern(z: Zufall, familien: readonly Familie[], anzahl: number): { st: St; abw: Abw[] } {
  for (;;) {
    const st = FAMILIEN[z.pick(familien)](z);
    const abw = waehleAbwandlungen(z, st, anzahl);
    if (abw) return { st, abw };
  }
}

// --- Optionen mischen ---------------------------------------------------------

interface Wahl {
  anzeige: Anzeige;
  text: string;
  hinweis?: string;
  fehlercode?: string;
  richtig?: boolean;
}
function wahlOptionen(z: Zufall, liste: readonly Wahl[], mischen = true) {
  const m = mischen ? z.mischen(liste) : [...liste];
  const optionen = m.map((w, i) => ({
    id: `o${i}`,
    anzeige: w.anzeige,
    text: w.text,
    ...(w.hinweis ? { hinweis: w.hinweis } : {}),
    ...(w.fehlercode ? { fehlercode: w.fehlercode } : {}),
  }));
  const richtige = m.flatMap((w, i) => (w.richtig ? [`o${i}`] : []));
  return { optionen, richtige };
}
const textWahl = (text: string, extra: Omit<Wahl, "anzeige" | "text"> = {}): Wahl => ({ anzeige: { art: "text", text }, text, ...extra });
const kartenAus = (texte: readonly string[], prefix = "k"): Karte[] => texte.map((text, i) => ({ id: `${prefix}${i}`, anzeige: { art: "text" as const, text } }));
const zelleK = (wert: string | number, extra: readonly string[] = []): KZelle => ({ erwartet: [String(wert), ...extra] });

// ---------------------------------------------------------------------------
// jg10-1-1 · S: Welcher Baustein ist das?

export const JG10_SYMBOL_ID = "jg10-strukto-symbol";

type SymbolArt = "anweisung" | "folge" | "verzweigung" | "schleife";
const SYMBOL_NAMEN: Record<SymbolArt, string> = { anweisung: "Anweisung", folge: "Folge", verzweigung: "Verzweigung", schleife: "Schleife" };
const SYMBOL_HINWEIS: Record<SymbolArt, string> = {
  anweisung: "Eine einzelne Anweisung ist genau ein Kasten, ohne Dreieck und ohne Balken. Zähle die Kästen und achte auf Dreieck und Balken.",
  folge: "Eine Folge sind mehrere einfache Kästen untereinander, ohne Dreieck und ohne Balken. Achte auf Dreieck und Balken.",
  verzweigung: "Eine Verzweigung erkennst du am Dreieck oben mit einer Bedingung und den zwei Spalten „ja“ und „nein“. Prüfe, ob das hier zu sehen ist.",
  schleife: "Eine Schleife erkennst du am Balken links und an der Kopfzeile mit „für“, „solange“ oder „bis“. Prüfe, ob das hier zu sehen ist.",
};
const SYMBOL_ARTEN: readonly SymbolArt[] = ["anweisung", "folge", "verzweigung", "schleife"];

function symbolBaum(z: Zufall, art: SymbolArt): St {
  const v = z.pick(["summe", "punkte", "wert", "anzahl"]);
  const einzel = (): St =>
    z.pick<St>([setze(v, zl(z.int(1, 9))), setze(v, rechne("+", vr(v), zl(z.int(1, 5)))), ausgabe(vr(v)), ausgabeText(z.pick(["Hallo", "fertig", "los"]))]);
  switch (art) {
    case "anweisung":
      return einzel();
    case "folge": {
      const schritte = [setze(v, zl(z.int(1, 9))), setze(v, rechne("+", vr(v), zl(z.int(1, 5)))), ausgabe(vr(v))];
      return folge(...schritte.slice(z.int(0, 1) === 0 ? 0 : 1));
    }
    case "verzweigung": {
      const [ja, nein] = z.pick(WAHLTEXTE);
      const b = vgl(v, z.pick<Vgl>([">", "<", ">=", "<="]), z.int(3, 12));
      return z.int(0, 2) === 0 ? falls(b, ausgabeText(ja)) : falls(b, ausgabeText(ja), ausgabeText(nein));
    }
    case "schleife": {
      const wahl = z.int(0, 2);
      if (wahl === 0) return fuer("i", 1, z.int(3, 8), z.int(0, 1) === 0 ? ausgabe(vr("i")) : setze(v, rechne("+", vr(v), vr("i"))));
      const g = z.int(10, 30);
      const rumpf = setze(v, rechne(z.pick<Rechenzeichen>(["+", "*"]), vr(v), zl(2)));
      return wahl === 1 ? solange(vgl(v, "<", g), rumpf) : bisBed(vgl(v, ">=", g), rumpf);
    }
  }
}

export function jg10StruktoSymbol(seed: number): AufgabeS {
  const z = zufall(seed);
  // Eine einzelne Anweisung wird nie gezeigt (ein Struktogramm braucht mindestens zwei Kästen); sie bleibt als Ablenker.
  const art = z.pick(SYMBOL_ARTEN.filter((a) => a !== "anweisung")) as SymbolArt;
  const baum = symbolBaum(z, art);
  const { optionen, richtige } = wahlOptionen(
    z,
    SYMBOL_ARTEN.map((a) =>
      textWahl(SYMBOL_NAMEN[a], a === art ? { richtig: true } : { hinweis: SYMBOL_HINWEIS[a], fehlercode: `symbol-${a}-gewaehlt` }),
    ),
  );
  return {
    id: JG10_SYMBOL_ID,
    seed,
    format: "S",
    ...kopf(ORT_STRUKTO),
    titel: "Bausteine erkennen",
    auftrag: "Welcher Baustein eines Struktogramms ist das?",
    info: {
      titel: "Die vier Bausteine",
      absaetze: [
        "Anweisung: ein einzelner Kasten, zum Beispiel „x ← 5“ oder „gib x aus“.",
        "Folge: mehrere Kästen untereinander. Sie laufen von oben nach unten.",
        "Verzweigung: ein Dreieck mit einer Bedingung, darunter zwei Spalten für „ja“ und „nein“.",
        "Schleife: ein Rahmen mit Balken links. Die Kästen darin werden wiederholt.",
      ],
    },
    tipps: [
      "Sieh dir die Form an: Ist es ein Kasten, sind es mehrere Kästen, gibt es ein Dreieck oder einen Balken?",
      "Ein Dreieck oben heißt: Es gibt eine Bedingung mit zwei Wegen. Ein Balken links heißt: Etwas wird wiederholt.",
      "Zähle zuerst die Kästen. Suche dann Dreieck und Balken und ordne dem Aussehen den Namen zu.",
    ],
    erklaerung:
      art === "anweisung"
        ? "Hier steht genau ein Kasten ohne Dreieck und ohne Balken. Das ist eine Anweisung."
        : art === "folge"
          ? "Hier stehen mehrere einfache Kästen untereinander, ohne Dreieck und ohne Balken. Das ist eine Folge: Sie laufen von oben nach unten."
          : art === "verzweigung"
            ? "Oben steht ein Dreieck mit einer Bedingung, darunter die Spalten „ja“ und „nein“. Das ist eine Verzweigung."
            : "Links steht ein Balken, daneben eine Kopfzeile. Die Kästen im Rahmen werden wiederholt. Das ist eine Schleife.",
    reiz: struktoAnzeige(baum),
    optionen,
    richtig: richtige[0],
  };
}

// ---------------------------------------------------------------------------
// jg10-1-1 · K: Variablen im Struktogramm nach jedem Durchlauf

export const JG10_STRUKTO_TABELLE_ID = "jg10-strukto-tabelle";

export function jg10StruktoTabelle(seed: number): AufgabeK {
  const z = zufall(seed);
  const mitFor = z.int(0, 1) === 0;
  let st: St;
  let kopfZeile: string[];
  let startZeile: string[];
  if (mitFor) {
    const v1 = z.pick(["summe", "gesamt"]);
    const v2 = z.pick(["anzahl", "treffer"]);
    const n = z.int(4, 5);
    const g = z.int(2, n - 1);
    const b = z.pick<Bed>([gerade("i"), vgl("i", ">", g), vgl("i", "<=", g)]);
    const rumpf = folge(setze(v1, rechne("+", vr(v1), vr("i"))), falls(b, setze(v2, rechne("+", vr(v2), zl(1)))));
    st = folge(setze(v1, zl(0)), setze(v2, zl(0)), fuer("i", 1, n, rumpf), ausgabe(vr(v1)));
    kopfZeile = ["Durchlauf", "i", v1, v2];
    startZeile = ["Start", "noch keiner", "0", "0"];
  } else {
    do st = progSolange(z);
    while (ausfuehren(st).spur.length < 3);
    const teile = st.t === "seq" ? st.s : [];
    const [e1, e2] = [teile[0], teile[1]];
    if (e1?.t !== "set" || e2?.t !== "set") throw new Error("Programm hat nicht die erwartete Form");
    kopfZeile = ["Durchlauf", e1.v, e2.v];
    startZeile = ["Start", ausdrText(e1.a), ausdrText(e2.a)];
  }
  const lauf = ausfuehren(st);
  const spalten = kopfZeile.slice(1);
  const zeilen: (readonly KZelle[])[] = [startZeile];
  lauf.spur.forEach((env, k) => {
    zeilen.push([`nach Durchlauf ${k + 1}`, ...spalten.map((name) => (name === "i" ? String(env[name]) : zelleK(env[name])))]);
  });
  const letzte = lauf.spur[lauf.spur.length - 1];
  return {
    id: JG10_STRUKTO_TABELLE_ID,
    seed,
    format: "K",
    ...kopf(ORT_STRUKTO),
    titel: "Variablen im Struktogramm verfolgen",
    auftrag: "Trage ein, welche Werte die Variablen nach jedem Durchlauf der Schleife haben.",
    tipps: [
      "Die Zeile „Start“ zeigt die Werte vor der Schleife. Von dort rechnest du Durchlauf für Durchlauf weiter.",
      "Nimm je Durchlauf die Kästen in der Schleife von oben nach unten. Nur die Variable, die ein Kasten verändert, bekommt einen neuen Wert.",
      "Bei einer Bedingung prüfst du zuerst, ob sie mit den Werten dieses Durchlaufs stimmt. Nur bei „ja“ wird der Kasten darunter ausgeführt.",
    ],
    erklaerung: `Jeder Durchlauf rechnet mit den Werten des vorigen weiter. Am Ende der Schleife gilt:\n${spalten.filter((s) => s !== "i").map((s) => `${s} = ${letzte[s]}`).join("\n")}`,
    kopf: kopfZeile,
    zeilen,
    reiz: struktoAnzeige(st),
    hinweis: "Rechne die Zeile mit den Werten der Zeile darüber, nicht mit dem Startwert.",
  };
}

// ---------------------------------------------------------------------------
// jg10-1-1 · T: Schleife mit Bedingung vorn oder hinten

export const JG10_STRUKTO_SCHLEIFE_ID = "jg10-strukto-schleife";

export function jg10StruktoSchleife(seed: number): AufgabeT {
  const z = zufall(seed);
  const hinten = z.int(0, 1) === 0;
  const x = z.pick(["x", "wert", "zahl"]);
  const a = z.pick(["anzahl", "runden", "schritte"]);
  const k = z.int(2, 5);
  const rumpf = folge(setze(x, rechne("+", vr(x), zl(k))), setze(a, rechne("+", vr(a), zl(1))));
  let st: St;
  let ergebnis: number;
  let erklaerungsatz: string;
  if (hinten) {
    const sofort = z.int(0, 2) === 0;
    const g = z.int(25, 35);
    const durchlaeufe = sofort ? 1 : z.int(2, 5);
    const r = z.int(1, k);
    const start = sofort ? g + z.int(0, 3) : g - k * (durchlaeufe - 1) - r;
    st = folge(setze(x, zl(start)), setze(a, zl(0)), bisBed(vgl(x, ">=", g), rumpf), ausgabe(vr(a)));
    ergebnis = ausfuehren(st).env[a];
    erklaerungsatz = sofort
      ? `Die Bedingung steht unten. Der Rumpf läuft deshalb zuerst einmal, und erst danach wird geprüft. ${x} ist schon vorher groß genug, aber ein Durchlauf passiert trotzdem.`
      : `Die Bedingung steht unten: Nach jedem Durchlauf wird geprüft, ob ${x} schon mindestens ${g} ist. Erst dann endet die Schleife.`;
  } else {
    st = progSolange(z);
    const lauf = ausfuehren(st);
    ergebnis = Number(lauf.out[0]);
    erklaerungsatz = "Die Bedingung steht oben. Vor jedem Durchlauf wird sie geprüft. Sobald sie nicht mehr stimmt, endet die Schleife.";
  }
  return {
    id: JG10_STRUKTO_SCHLEIFE_ID,
    seed,
    format: "T",
    ...kopf(ORT_STRUKTO),
    titel: "Schleife mit Bedingung",
    auftrag: "Verfolge das Struktogramm. Welche Zahl gibt es am Ende aus?",
    info: {
      titel: "Wo steht die Bedingung der Schleife?",
      absaetze: [
        "Steht die Kopfzeile oben („solange …“), wird zuerst geprüft. Stimmt die Bedingung nicht, läuft der Rumpf gar nicht.",
        "Steht die Kopfzeile unten („bis …“), läuft der Rumpf zuerst und danach wird geprüft. Er läuft also immer mindestens einmal. Die Schleife endet, sobald die Bedingung stimmt.",
      ],
    },
    tipps: [
      "Schaue, ob die Kopfzeile der Schleife oben oder unten steht. Das entscheidet, wann geprüft wird.",
      "Schreibe nach jedem Durchlauf die Werte der Variablen auf. Prüfe dann die Bedingung mit diesen Werten.",
      "Zähle bei jedem Durchlauf mit: Die Ausgabe ist der Zähler am Ende, nicht der Wert der anderen Variablen.",
    ],
    erklaerung: `${erklaerungsatz} Am Ende gibt das Struktogramm ${ergebnis} aus.`,
    reiz: [struktoAnzeige(st)],
    eingabe: { label: "Ausgabe", platzhalter: "Zahl", art: "zahl" },
    erwartet: [String(ergebnis)],
    hinweis: "Gehe Durchlauf für Durchlauf vor und prüfe jedes Mal die Bedingung an der Stelle, an der sie steht.",
  };
}

// ---------------------------------------------------------------------------
// jg10-1-1 · S: Lücke im Struktogramm, Bedingung wählen

export const JG10_STRUKTO_LUECKE_ID = "jg10-strukto-luecke";

interface Regel {
  v: string;
  op: Vgl;
  satz: (n: number) => string;
  ja: string;
  nein: string;
  von: number;
  bis: number;
}
const REGELN: readonly Regel[] = [
  { v: "punkte", op: ">=", satz: (n) => `Wer mindestens ${n} Punkte hat, hat bestanden.`, ja: "bestanden", nein: "nicht bestanden", von: 8, bis: 24 },
  { v: "alter", op: "<", satz: (n) => `Kinder unter ${n} Jahren zahlen den Kinderpreis.`, ja: "Kinderpreis", nein: "Normalpreis", von: 6, bis: 16 },
  { v: "temperatur", op: "<=", satz: (n) => `Bei höchstens ${n} Grad schaltet die Heizung ein.`, ja: "Heizung an", nein: "Heizung aus", von: 5, bis: 20 },
  { v: "stueck", op: ">", satz: (n) => `Mehr als ${n} Stück bekommen Rabatt.`, ja: "Rabatt", nein: "kein Rabatt", von: 5, bis: 30 },
  { v: "geld", op: ">=", satz: (n) => `Ab ${n} Euro Einkaufswert ist der Versand frei.`, ja: "Versand frei", nein: "Versand kostet", von: 20, bis: 60 },
  { v: "geschwindigkeit", op: ">", satz: (n) => `Wer schneller als ${n} fährt, bekommt eine Strafe.`, ja: "Strafe", nein: "keine Strafe", von: 30, bis: 70 },
];

export function jg10StruktoLuecke(seed: number): AufgabeS {
  const z = zufall(seed);
  const r = z.pick(REGELN);
  const n = z.int(r.von, r.bis);
  const baum: StruktoKnoten = {
    typ: "verzweigung",
    bedingung: "???",
    ja: { typ: "anweisung", text: `gib „${r.ja}“ aus` },
    nein: { typ: "anweisung", text: `gib „${r.nein}“ aus` },
  };
  const streng = (op: Vgl) => op === ">" || op === "<";
  const gleicheRichtung = (op: Vgl) => (op === ">" || op === ">=") === (r.op === ">" || r.op === ">=");
  const alle: readonly Vgl[] = [">", ">=", "<", "<="];
  const { optionen, richtige } = wahlOptionen(
    z,
    alle.map((op) => {
      const text = `${r.v} ${VGL_ZEICHEN[op]} ${n}`;
      if (op === r.op) return textWahl(text, { richtig: true });
      if (gleicheRichtung(op) && streng(op) !== streng(r.op))
        return textWahl(text, {
          hinweis: "Die Richtung stimmt. Prüfe den Fall, dass der Wert genau der Zahl entspricht: Was sagt die Regel, und was sagt deine Bedingung?",
          fehlercode: "luecke-grenze",
        });
      return textWahl(text, { hinweis: "Probiere die Bedingung mit einem Wert, für den die Regel gilt. Kommt dann der ja-Zweig dran?", fehlercode: "luecke-richtung" });
    }),
  );
  return {
    id: JG10_STRUKTO_LUECKE_ID,
    seed,
    format: "S",
    ...kopf(ORT_STRUKTO),
    titel: "Bedingung im Dreieck ergänzen",
    auftrag: `Das Struktogramm setzt die Regel um: „${r.satz(n)}“ Welche Bedingung gehört ins Dreieck?`,
    tipps: [
      "Das Dreieck fragt etwas, das mit „ja“ oder „nein“ beantwortet wird. Der ja-Zweig gilt, wenn die Regel erfüllt ist.",
      "Setze für die Variable einen Wert ein, für den die Regel gilt. Auf welchen Zweig muss das Struktogramm dann kommen?",
      "Teste den Wert genau an der Grenze. Entscheidet „größer als“ oder „mindestens“? Lies die Regel auf das Wort genau.",
    ],
    erklaerung: `Die Regel sagt: ${r.satz(n)} Dazu passt die Bedingung ${r.v} ${VGL_ZEICHEN[r.op]} ${n}. Die Wörter „mindestens“ und „höchstens“ schließen die Zahl ein (≥, ≤), „mehr als“, „unter“, „schneller als“ nicht (>, <).`,
    reiz: { art: "struktogramm", baum },
    optionen,
    richtig: richtige[0],
  };
}

// ---------------------------------------------------------------------------
// jg10-1-1 · O: Struktogramm aus Kästen zusammensetzen

export const JG10_STRUKTO_ORDNEN_ID = "jg10-strukto-ordnen";

export function jg10StruktoOrdnen(seed: number): AufgabeO {
  const z = zufall(seed);
  const art = z.int(0, 2);
  let ziel: string;
  let zeilen: string[];
  let tippEnde: string;
  if (art === 0) {
    const s = z.pick(["summe", "gesamt", "punkte"]);
    const n = z.int(4, 9);
    ziel = `die Summe von 1 bis ${n} ausgibt`;
    zeilen = [`${s} ← 0`, `für i von 1 bis ${n}`, `darin: ${s} ← ${s} + i`, `gib ${s} aus`];
    tippEnde = "Frage dich bei einer Ausgabe: Wann ist das Ergebnis fertig berechnet?";
  } else if (art === 1) {
    const a = z.pick(["anzahl", "treffer"]);
    const n = z.int(6, 12);
    ziel = `die geraden Zahlen von 1 bis ${n} zählt`;
    zeilen = [`${a} ← 0`, `für i von 1 bis ${n}`, `darin: wenn i ist gerade, dann ${a} ← ${a} + 1`, `gib ${a} aus`];
    tippEnde = "Der Zähler muss einen Startwert haben, bevor die Schleife ihn verändert.";
  } else {
    const x = z.pick(["x", "wert"]);
    const g = z.int(40, 90);
    const start = z.int(1, 3);
    ziel = `die Variable ${x} verdoppelt, bis sie mindestens ${g} ist`;
    zeilen = [`${x} ← ${start}`, `solange ${x} < ${g}`, `darin: ${x} ← ${x} * 2`, `gib ${x} aus`];
    tippEnde = "Eine Schleife mit „solange“ prüft oben. Die Variable braucht vorher einen Wert.";
  }
  const karten = kartenAus(z.mischen(zeilen));
  let gemischt = karten;
  while (gemischt.every((k, i) => (k.anzeige as { text: string }).text === zeilen[i])) gemischt = kartenAus(z.mischen(zeilen));
  const idVon = (text: string) => gemischt.find((k) => (k.anzeige as { text: string }).text === text)!.id;
  return {
    id: JG10_STRUKTO_ORDNEN_ID,
    seed,
    format: "O",
    ...kopf(ORT_STRUKTO),
    titel: "Struktogramm zusammensetzen",
    auftrag: `Ordne die Kästen von oben nach unten so, dass das Struktogramm ${ziel}. „darin“ steht im Rumpf der Schleife.`,
    tipps: [
      "Überlege, was zuerst passieren muss, damit die Schleife etwas zum Rechnen hat.",
      "Der Kasten mit „darin“ gehört direkt unter die Kopfzeile der Schleife. Er läuft bei jedem Durchlauf.",
      tippEnde,
    ],
    erklaerung: `So liest du das Struktogramm von oben nach unten: ${zeilen.join("; ")}.`,
    karten: gemischt,
    loesung: zeilen.map(idVon),
    markeAnfang: "oben",
    markeEnde: "unten",
    hinweis: "Frage bei jedem Kasten: Was muss schon passiert sein, bevor er laufen kann?",
  };
}

// ---------------------------------------------------------------------------
// jg10-1-1 · S: Struktogramm zur Beschreibung wählen

export const JG10_STRUKTO_WAEHLEN_ID = "jg10-strukto-waehlen";

export function jg10StruktoWaehlen(seed: number): AufgabeS {
  const z = zufall(seed);
  const { st, abw } = programmMitAblenkern(z, alleFamilien, 2);
  const { optionen, richtige } = wahlOptionen(z, [
    { anzeige: struktoAnzeige(st), text: "dieses Struktogramm", richtig: true },
    ...abw.map((a) => ({ anzeige: struktoAnzeige(a.st), text: "dieses Struktogramm", hinweis: ABW_INFO[a.art].hinweis, fehlercode: ABW_INFO[a.art].code })),
  ]);
  const beschriftet = optionen.map((o, i) => ({ ...o, text: `Struktogramm ${"ABC"[i]}` }));
  return {
    id: JG10_STRUKTO_WAEHLEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_STRUKTO),
    titel: "Struktogramm zur Beschreibung wählen",
    auftrag: "Welches Struktogramm passt zu dieser Beschreibung?",
    tipps: [
      "Lies die Beschreibung Satz für Satz. Jeder Satz wird ein Kasten oder ein Baustein im Struktogramm.",
      "Prüfe bei jedem Struktogramm die Teile einzeln: Startwerte, Bedingung, Anfang und Ende der Schleife, was bei ja und was bei nein passiert.",
      "Die Struktogramme sehen sich ähnlich. Suche die Stelle, an der sie sich unterscheiden, und lies die Beschreibung genau dort noch einmal.",
    ],
    erklaerung: `Die Beschreibung ergibt Kasten für Kasten dieses Struktogramm. Die anderen weichen an einer Stelle ab, zum Beispiel bei einer Zahl, einem Vergleichszeichen oder der Reihenfolge.`,
    reiz: { art: "text", text: beschreibung(st) },
    optionen: beschriftet,
    richtig: richtige[0],
  };
}

// ---------------------------------------------------------------------------
// jg10-1-2 · Z: Kasten und Python-Zeile (Erarbeitung)

export const JG10_KASTEN_ZEILE_ID = "jg10-kasten-zeile";

export function jg10KastenZeile(seed: number): AufgabeZ {
  const z = zufall(seed);
  const v = z.pick(["x", "punkte", "wert", "zahl"]);
  const [ja, nein] = z.pick(WAHLTEXTE);
  const n = z.int(3, 9);
  // Jedes Stück hat mindestens zwei Kästen: Zuweisung und Ausgabe zusammen als Folge
  const gewaehlt: readonly St[] = [
    folge(setze(v, zl(n)), ausgabe(vr(v))),
    falls(vgl(v, z.pick<Vgl>([">", "<", ">=", "<="]), z.int(4, 12)), ausgabeText(ja), ausgabeText(nein)),
    fuer("i", 1, z.int(3, 8), ausgabe(vr("i"))),
    solange(vgl(v, "<", z.int(20, 60)), setze(v, rechne("*", vr(v), zl(2)))),
  ];
  const links = gewaehlt.map((st, i) => ({ id: `l${i}`, anzeige: codeAnzeige(st, undefined, false) }));
  const rechtsMisch = z.mischen(gewaehlt.map((st, i) => ({ id: `r${i}`, anzeige: struktoAnzeige(st), von: `l${i}` })));
  return {
    id: JG10_KASTEN_ZEILE_ID,
    seed,
    format: "Z",
    ...kopf(ORT_PROGRAMM),
    titel: "Python-Zeilen und Struktogramm-Kästen",
    auftrag: "Ordne jedem Python-Programmstück den passenden Teil des Struktogramms zu.",
    info: {
      titel: "Aus Kästen werden Zeilen",
      absaetze: [
        "Jeder Baustein eines Struktogramms hat in Python eine feste Form. Was im Struktogramm im Rahmen steht, steht in Python eingerückt unter der Kopfzeile.",
        "Achtung bei range: „range(1, 6)“ zählt 1, 2, 3, 4, 5 und hört vor der 6 auf. Das Struktogramm sagt „für i von 1 bis 5“.",
      ],
      anzeige: {
        art: "tabelle",
        kopf: ["Struktogramm", "Python"],
        zeilen: [
          ["Kasten „x ← 5“", "x = 5"],
          ["Kasten „gib x aus“", "print(x)"],
          ["Dreieck mit Bedingung, ja und nein", "if … :  und  else:"],
          ["Schleife „für i von 1 bis 5“", "for i in range(1, 6):"],
          ["Schleife „solange x < 20“", "while x < 20:"],
        ],
      },
    },
    tipps: [
      "Suche zuerst das Stück ohne if, for und while. Es besteht nur aus einfachen Kästen untereinander.",
      "Eine Zeile mit if und else gehört zu dem Baustein mit Dreieck. Eine Zeile mit for oder while gehört zu einer Schleife.",
      "Unterscheide die Schleifen: „for … in range“ zählt eine feste Zahl von Werten, „while“ prüft eine Bedingung.",
    ],
    erklaerung: "Jedes Python-Stück ist ein Struktogramm-Baustein in Textform: Zuweisung und Ausgabe sind Kästen untereinander, if/else ist das Dreieck, for und while sind Schleifen.",
    links,
    rechts: rechtsMisch.map(({ id, anzeige }) => ({ id, anzeige })),
    loesung: Object.fromEntries(rechtsMisch.map((r) => [r.von, r.id])),
    hinweis: "Achte auf die Form: Dreieck, Balken oder einfacher Kasten, und auf den Text darin.",
  };
}

// ---------------------------------------------------------------------------
// jg10-1-2 · S: Struktogramm → Python-Programm wählen

export const JG10_STRUKTO_PYTHON_ID = "jg10-strukto-python-waehlen";

export function jg10StruktoPythonWaehlen(seed: number): AufgabeS {
  const z = zufall(seed);
  const { st, abw } = programmMitAblenkern(z, alleFamilien, 2);
  const { optionen, richtige } = wahlOptionen(z, [
    { anzeige: codeAnzeige(st, undefined, false), text: "Programm", richtig: true },
    ...abw.map((a) => ({ anzeige: codeAnzeige(a.st, undefined, false), text: "Programm", hinweis: ABW_INFO[a.art].hinweis, fehlercode: ABW_INFO[a.art].code })),
  ]);
  return {
    id: JG10_STRUKTO_PYTHON_ID,
    seed,
    format: "S",
    ...kopf(ORT_PROGRAMM),
    titel: "Zum Struktogramm das Python-Programm finden",
    auftrag: "Welches Python-Programm setzt dieses Struktogramm um?",
    tipps: [
      "Lies das Struktogramm von oben nach unten und das Programm Zeile für Zeile. Jeder Kasten ist eine Zeile.",
      "Vergleiche Bedingungen, Zahlen und Rechnungen Zeichen für Zeichen. „range(1, n + 1)“ zählt von 1 bis n, weil der Endwert nicht mitzählt.",
      "Die Programme unterscheiden sich an einer Stelle. Suche sie, und prüfe, ob sie zum Struktogramm passt.",
    ],
    erklaerung: "Dieses Programm gibt Zeile für Zeile wieder, was im Struktogramm steht. Die anderen weichen an genau einer Stelle ab.",
    reiz: struktoAnzeige(st),
    optionen: optionen.map((o, i) => ({ ...o, text: `Programm ${"ABC"[i]}` })),
    richtig: richtige[0],
  };
}

// ---------------------------------------------------------------------------
// jg10-1-2 · S: Python-Programm → Struktogramm wählen

export const JG10_PYTHON_STRUKTO_ID = "jg10-python-strukto-waehlen";

export function jg10PythonStruktoWaehlen(seed: number): AufgabeS {
  const z = zufall(seed);
  const { st, abw } = programmMitAblenkern(z, alleFamilien, 2);
  const { optionen, richtige } = wahlOptionen(z, [
    { anzeige: struktoAnzeige(st), text: "Struktogramm", richtig: true },
    ...abw.map((a) => ({ anzeige: struktoAnzeige(a.st), text: "Struktogramm", hinweis: ABW_INFO[a.art].hinweis, fehlercode: ABW_INFO[a.art].code })),
  ]);
  return {
    id: JG10_PYTHON_STRUKTO_ID,
    seed,
    format: "S",
    ...kopf(ORT_PROGRAMM),
    titel: "Zum Programm das Struktogramm finden",
    auftrag: "Welches Struktogramm stellt dieses Python-Programm dar?",
    tipps: [
      "Suche im Programm die Bausteine: einfache Zeilen, if und else, for oder while. Das gibt die Form des Struktogramms vor.",
      "Eingerückte Zeilen stehen im Struktogramm im Rahmen der Schleife oder in einem Zweig. Beim if gehört der else-Teil nach „nein“.",
      "Prüfe die Zahlen: „range(1, 6)“ heißt „von 1 bis 5“. Vergleiche dann Bedingungen und Rechnungen Zeichen für Zeichen.",
    ],
    erklaerung: "Das passende Struktogramm hat dieselben Bausteine in derselben Reihenfolge mit denselben Zahlen. Bei den anderen weicht eine Stelle ab.",
    reiz: codeAnzeige(st),
    optionen: optionen.map((o, i) => ({ ...o, text: `Struktogramm ${"ABC"[i]}` })),
    richtig: richtige[0],
  };
}

// ---------------------------------------------------------------------------
// jg10-1-2 · Z: drei Struktogramme zu drei Programmen

export const JG10_STRUKTO_PYTHON_ZUORDNEN_ID = "jg10-strukto-python-zuordnen";

export function jg10StruktoPythonZuordnen(seed: number): AufgabeZ {
  const z = zufall(seed);
  const familien = z.auswahl(alleFamilien, 3);
  const programme = familien.map((f) => FAMILIEN[f](z));
  const links = programme.map((st, i) => ({ id: `l${i}`, anzeige: struktoAnzeige(st) }));
  const rechtsMisch = z.mischen(programme.map((st, i) => ({ id: `r${i}`, anzeige: codeAnzeige(st, undefined, false), von: `l${i}` })));
  return {
    id: JG10_STRUKTO_PYTHON_ZUORDNEN_ID,
    seed,
    format: "Z",
    ...kopf(ORT_PROGRAMM),
    titel: "Struktogramme und Programme zuordnen",
    auftrag: "Ordne jedem Struktogramm das Python-Programm zu, das dasselbe tut.",
    tipps: [
      "Sieh dir zuerst die Form an: Hat das Struktogramm ein Dreieck, eine Zählschleife oder eine Bedingungsschleife?",
      "Ein Dreieck wird zu if und else, eine Schleife mit „für“ zu for, eine Schleife mit „solange“ zu while.",
      "Wenn zwei Programme dieselbe Form haben, vergleiche die Zahlen und die Namen der Variablen.",
    ],
    erklaerung: "Zu jedem Struktogramm gehört das Programm mit denselben Bausteinen, Zahlen und Variablen.",
    links,
    rechts: rechtsMisch.map(({ id, anzeige }) => ({ id, anzeige })),
    loesung: Object.fromEntries(rechtsMisch.map((r) => [r.von, r.id])),
    hinweis: "Vergleiche die Bausteine und die Zahlen. Die Namen der Variablen helfen auch.",
  };
}

// ---------------------------------------------------------------------------
// jg10-1-2 · T: Ausgabe eines Python-Programms

export const JG10_PROGRAMM_AUSGABE_ID = "jg10-programm-ausgabe";

export function jg10ProgrammAusgabe(seed: number): AufgabeT {
  const z = zufall(seed);
  const st = FAMILIEN[z.pick<Familie>(["summe", "zaehler", "solange", "summeWenn"])](z);
  const lauf = ausfuehren(st);
  const ergebnis = lauf.out[0];
  return {
    id: JG10_PROGRAMM_AUSGABE_ID,
    seed,
    format: "T",
    ...kopf(ORT_PROGRAMM),
    titel: "Was gibt das Programm aus?",
    auftrag: "Verfolge das Python-Programm. Welche Zahl gibt print am Ende aus?",
    tipps: [
      "Gehe das Programm Zeile für Zeile durch. Schreibe dir auf, welchen Wert jede Variable gerade hat.",
      "Bei for und while: Schreibe für jeden Durchlauf die neuen Werte auf. Bei if prüfst du, ob die Bedingung für diesen Durchlauf stimmt.",
      "range(a, b) beginnt bei a und hört vor b auf. Zähle die Durchläufe sorgfältig.",
    ],
    erklaerung: `Nach jedem Durchlauf haben die Variablen diese Werte:\n${lauf.spur.length > 0 ? lauf.spur.map((e) => Object.entries(e).map(([k, w]) => `${k} = ${w}`).join(", ")).join("\n") : "ohne Schleife"}\nAm Ende gibt es ${ergebnis} aus.`,
    reiz: [codeAnzeige(st)],
    eingabe: { label: "Ausgabe", platzhalter: "Zahl", art: "zahl" },
    erwartet: [ergebnis],
    hinweis: "Gehe die Schleife Durchlauf für Durchlauf durch und schreibe die Werte auf.",
  };
}

// ---------------------------------------------------------------------------
// jg10-1-2 · S (mehrere): Welche Programme tun dasselbe wie das Struktogramm?

export const JG10_STRUKTO_GLEICH_ID = "jg10-strukto-gleich";

export function jg10StruktoGleich(seed: number): AufgabeS {
  const z = zufall(seed);
  for (;;) {
    const st = FAMILIEN[z.pick<Familie>(["summe", "zaehler", "wahl", "summeWenn"])](z);
    const texte = [...new Set([pythonText(st), pythonText(st, { forAlsWhile: true }), pythonText(st, { gedreht: true }), pythonText(st, { forAlsWhile: true, gedreht: true })])];
    if (texte.length < 3) continue;
    const richtigeAnzahl = z.int(2, 3);
    const abw = waehleAbwandlungen(z, st, 5 - richtigeAnzahl);
    if (!abw) continue;
    const richtigeTexte = z.auswahl(texte, richtigeAnzahl);
    const codeVon = (text: string): Anzeige => ({ art: "code", sprache: "python", text, zeilennummern: false });
    const { optionen, richtige } = wahlOptionen(z, [
      ...richtigeTexte.map((t): Wahl => ({ anzeige: codeVon(t), text: "Programm", richtig: true })),
      ...abw.map((a): Wahl => ({ anzeige: codeVon(pythonText(a.st)), text: "Programm", hinweis: ABW_INFO[a.art].hinweis, fehlercode: ABW_INFO[a.art].code })),
    ]);
    return {
      id: JG10_STRUKTO_GLEICH_ID,
      seed,
      format: "S",
      ...kopf(ORT_PROGRAMM),
      titel: "Gleiche Programme erkennen",
      auftrag: "Welche Programme tun dasselbe wie das Struktogramm? Es sind mehrere richtig.",
      tipps: [
        "Dasselbe tun heißt: Bei jeder Eingabe kommt dieselbe Ausgabe heraus. Das Programm darf anders aussehen.",
        "Eine Zählschleife lässt sich auch mit while und einem eigenen Zähler schreiben. Ein if/else geht auch mit der verneinten Bedingung und vertauschten Zweigen.",
        "Prüfe jedes Programm einzeln mit den Werten des Struktogramms. Stimmt am Ende die Ausgabe, und stimmt sie auch zwischendurch?",
      ],
      erklaerung: "Richtig sind die Programme, die bei jedem Durchlauf mit denselben Werten rechnen, auch wenn sie als while statt for oder mit verneinter Bedingung geschrieben sind. Die anderen ändern eine Zahl, ein Zeichen oder eine Reihenfolge.",
      reiz: struktoAnzeige(st),
      optionen: optionen.map((o, i) => ({ ...o, text: `Programm ${"ABCDE"[i]}` })),
      richtig: richtige[0],
      richtigMehrere: richtige,
      hinweis: "Prüfe jedes Programm einzeln: Rechnet es für jeden Durchlauf mit denselben Werten wie das Struktogramm?",
    };
  }
}

// ---------------------------------------------------------------------------
// jg10-1-3 · Testen: Funktionen mit Staffel (zwei Grenzen), Anforderung und fehlerhafte Umsetzung

interface Staffel {
  fn: string;
  param: string;
  /** Spaltenkopf in Tabellen, mit Einheit: „Gewicht (Gramm)“ */
  label: string;
  einheit: string;
  ergebnis: string;
  t1: number;
  t2: number;
  w: readonly [number, number, number];
}

function staffelZufall(z: Zufall): Staffel {
  switch (z.int(0, 3)) {
    case 0: {
      const a = z.int(3, 5);
      return { fn: "eintrittspreis", param: "alter", label: "Alter", einheit: "Jahre", ergebnis: "Preis in Euro", t1: z.int(6, 12), t2: z.int(16, 20), w: [0, a, a + z.int(3, 5)] };
    }
    case 1: {
      const t1 = z.int(5, 12);
      return { fn: "rabatt", param: "stueck", label: "Menge", einheit: "Stück", ergebnis: "Rabatt in Prozent", t1, t2: t1 + z.int(10, 20), w: z.pick<readonly [number, number, number]>([[0, 5, 10], [0, 10, 15], [0, 5, 12]]) };
    }
    case 2:
      return { fn: "porto", param: "gramm", label: "Gewicht", einheit: "Gramm", ergebnis: "Porto in Euro", t1: 10 * z.int(2, 5), t2: 10 * z.int(10, 20), w: z.pick<readonly [number, number, number]>([[1, 2, 4], [1, 3, 5], [2, 3, 6]]) };
    default: {
      const t1 = z.int(10, 20);
      return { fn: "bonus", param: "punkte", label: "Punktzahl", einheit: "Punkte", ergebnis: "Bonus in Punkten", t1, t2: t1 + z.int(10, 20), w: z.pick<readonly [number, number, number]>([[0, 1, 2], [0, 2, 5], [0, 1, 3]]) };
    }
  }
}

type Vergleich = "<" | "<=";
interface Impl {
  ops: readonly [Vergleich, Vergleich];
  ns: readonly [number, number];
}
const korrekteImpl = (s: Staffel): Impl => ({ ops: ["<", "<"], ns: [s.t1, s.t2] });
function staffelWert(s: Staffel, impl: Impl, x: number): number {
  const trifft = (i: 0 | 1) => (impl.ops[i] === "<" ? x < impl.ns[i] : x <= impl.ns[i]);
  return trifft(0) ? s.w[0] : trifft(1) ? s.w[1] : s.w[2];
}
const grenzwerte = (s: Staffel): number[] => [s.t1 - 1, s.t1, s.t2 - 1, s.t2];

interface Fehlerhaft {
  impl: Impl;
  stelle: 0 | 1;
  /** `gleich`: „<=“ statt „<“; `zahl`: eine Zahl um 1 zu klein */
  art: "gleich" | "zahl";
  /** der einzige Wert, bei dem sich Umsetzung und Anforderung unterscheiden */
  wert: number;
  /** die andere Seite derselben Grenze */
  partner: number;
}
function staffelFehler(z: Zufall, s: Staffel): Fehlerhaft {
  const stelle: 0 | 1 = z.int(0, 1) === 0 ? 0 : 1;
  const art = z.int(0, 1) === 0 ? "gleich" : "zahl";
  const ops: [Vergleich, Vergleich] = ["<", "<"];
  const ns: [number, number] = [s.t1, s.t2];
  if (art === "gleich") ops[stelle] = "<=";
  else ns[stelle] -= 1;
  const impl: Impl = { ops, ns };
  const t = stelle === 0 ? s.t1 : s.t2;
  const abweichend: number[] = [];
  for (let x = 0; x <= s.t2 + 10; x++) if (staffelWert(s, impl, x) !== staffelWert(s, korrekteImpl(s), x)) abweichend.push(x);
  if (abweichend.length !== 1) throw new Error("Der Fehler muss genau einen Wert betreffen");
  const wert = abweichend[0];
  return { impl, stelle, art, wert, partner: wert === t ? t - 1 : t };
}

function staffelCode(s: Staffel, impl: Impl): string {
  return [
    `# Soll: 0 bis ${s.t1 - 1} → ${s.w[0]}, ${s.t1} bis ${s.t2 - 1} → ${s.w[1]}, ab ${s.t2} → ${s.w[2]}`,
    `def ${s.fn}(${s.param}):`,
    `    if ${s.param} ${impl.ops[0]} ${impl.ns[0]}:`,
    `        return ${s.w[0]}`,
    `    elif ${s.param} ${impl.ops[1]} ${impl.ns[1]}:`,
    `        return ${s.w[1]}`,
    `    else:`,
    `        return ${s.w[2]}`,
  ].join("\n");
}
const staffelCodeAnzeige = (s: Staffel, impl: Impl): Anzeige => ({ art: "code", sprache: "python", text: staffelCode(s, impl) });

const staffelTabelle = (s: Staffel): Anzeige => ({
  art: "tabelle",
  kopf: [`${s.label} (${s.einheit})`, s.ergebnis],
  zeilen: [
    [`0 bis ${s.t1 - 1}`, String(s.w[0])],
    [`${s.t1} bis ${s.t2 - 1}`, String(s.w[1])],
    [`ab ${s.t2}`, String(s.w[2])],
  ],
});

/** `anzahl` verschiedene Werte, die an keiner Grenze liegen (Normalfälle) */
function normalwerte(z: Zufall, s: Staffel, anzahl: number): number[] {
  const g = new Set(grenzwerte(s));
  const pool: number[] = [];
  for (let x = 1; x <= s.t2 + 15; x++) if (!g.has(x)) pool.push(x);
  return z.auswahl(pool, anzahl);
}

const FALSCHE_SEITE_HINWEIS = "Das ist ein Grenzwert, aber auf der anderen Seite der Grenze. Hier tun Anforderung und Funktion dasselbe. Teste eine Grenze immer von beiden Seiten.";
const ANDERE_GRENZE_HINWEIS = "Das ist ein Grenzwert, aber an einer anderen Stelle. Hier tun Anforderung und Funktion dasselbe.";
const NORMALFALL_HINWEIS = "Dieser Wert liegt mitten in einem Bereich. Dort rechnen Anforderung und Funktion gleich. Fehler stecken meist direkt an einer Grenze.";

// ---------------------------------------------------------------------------
// jg10-1-3 · S (mehrere): Grenzwerte erkennen (Erarbeitung)

export const JG10_TEST_GRENZWERTE_ID = "jg10-test-grenzwerte";

export function jg10TestGrenzwerte(seed: number): AufgabeS {
  const z = zufall(seed);
  const s = staffelZufall(z);
  const k = z.int(0, 1);
  const t = k === 0 ? s.t1 : s.t2;
  const andere = k === 0 ? [s.t2 - 1, s.t2] : [s.t1 - 1, s.t1];
  const normal = normalwerte(z, s, 2);
  const anderer = z.pick(andere);
  const werte: { x: number; w: Wahl }[] = [
    { x: t - 1, w: textWahl(String(t - 1), { richtig: true }) },
    { x: t, w: textWahl(String(t), { richtig: true }) },
    { x: normal[0], w: textWahl(String(normal[0]), { hinweis: NORMALFALL_HINWEIS, fehlercode: "test-normalfall" }) },
    { x: normal[1], w: textWahl(String(normal[1]), { hinweis: NORMALFALL_HINWEIS, fehlercode: "test-normalfall" }) },
    { x: anderer, w: textWahl(String(anderer), { hinweis: "Das ist ein Grenzwert, aber von der anderen Grenze. Gefragt ist die Grenze, die im Auftrag steht.", fehlercode: "test-andere-grenze" }) },
  ];
  const geordnet = [...werte].sort((a, b) => a.x - b.x).map((e) => e.w);
  const { optionen, richtige } = wahlOptionen(z, geordnet, false);
  return {
    id: JG10_TEST_GRENZWERTE_ID,
    seed,
    format: "S",
    ...kopf(ORT_TESTEN),
    titel: "Grenzwerte erkennen",
    auftrag: `Die Funktion ${s.fn} hat Grenzen bei ${s.t1} und ${s.t2}. Welche Werte prüfen die Grenze bei ${t}?`,
    info: {
      titel: "Testfälle wählen",
      absaetze: [
        "Beim Testen wählst du Eingaben und legst vorher fest, was herauskommen soll. Danach vergleichst du das mit dem, was das Programm liefert.",
        "Ein Normalfall liegt mitten in einem Bereich. Ein Grenzwert liegt direkt an einer Grenze, auf beiden Seiten. Dort stecken die meisten Fehler, zum Beispiel „<“ statt „≤“.",
        "Die Tabelle zeigt, was die Funktion tun soll.",
      ],
    },
    tipps: [
      "Eine Grenze trennt zwei Bereiche der Tabelle. Suche die Stelle, an der sich das Ergebnis ändert.",
      "Ein Grenzwert liegt direkt an der Grenze. Zu jeder Grenze gehören zwei Werte, einer auf jeder Seite.",
      `Bei der Grenze ${t} ist ein Wert der erste mit dem neuen Ergebnis. Der andere ist der letzte Wert mit dem alten Ergebnis.`,
    ],
    erklaerung: `Bei ${t} ändert sich das Ergebnis. Ein Test an der Grenze nimmt beide Seiten: ${t - 1}, den letzten Wert vorher, und ${t}, den ersten Wert danach. Werte mitten im Bereich prüfen die Grenze nicht.`,
    reiz: staffelTabelle(s),
    optionen,
    richtig: richtige[0],
    richtigMehrere: richtige,
    hinweis: "Eine Grenze hat zwei Seiten. Prüfe, ob du beide Werte der gefragten Grenze gewählt hast und keinen anderen.",
  };
}

// ---------------------------------------------------------------------------
// jg10-1-3 · K: erwartetes Ergebnis zum Testfall eintragen

export const JG10_TEST_ERWARTET_ID = "jg10-test-erwartet";

export function jg10TestErwartet(seed: number): AufgabeK {
  const z = zufall(seed);
  const s = staffelZufall(z);
  const korrekt = korrekteImpl(s);
  const g = grenzwerte(s);
  const normal = normalwerte(z, s, 1)[0];
  const alle = [...g.map((x) => ({ x, art: "Grenzwert" })), { x: normal, art: "Normalfall" }].sort((a, b) => a.x - b.x);
  return {
    id: JG10_TEST_ERWARTET_ID,
    seed,
    format: "K",
    ...kopf(ORT_TESTEN),
    titel: "Erwartete Ergebnisse festlegen",
    auftrag: `Trage ein, was ${s.fn} laut Tabelle für jeden Testfall zurückgeben soll.`,
    tipps: [
      "Der erwartete Wert kommt aus der Anforderung, nicht aus einem Programm. Lies in der Tabelle, in welchen Bereich der Testwert fällt.",
      `Bei einem Grenzwert zählt genau, wo der Bereich anfängt und aufhört. „0 bis ${s.t1 - 1}“ enthält die ${s.t1 - 1}, „${s.t1} bis ${s.t2 - 1}“ enthält die ${s.t1}.`,
      "Suche für jede Zeile den Bereich, in dem der Wert liegt, und lies das Ergebnis dieses Bereichs ab.",
    ],
    erklaerung: `Zu jedem Testfall gehört das Ergebnis seines Bereichs. ${alle.map((e) => `${e.x} → ${staffelWert(s, korrekt, e.x)}`).join(", ")}.`,
    kopf: [`${s.label} (${s.einheit})`, "Art des Tests", "erwartet"],
    zeilen: alle.map((e) => [String(e.x), e.art, zelleK(staffelWert(s, korrekt, e.x))]),
    reiz: staffelTabelle(s),
    hinweis: "Lies den Bereich genau: Gehört der Wert noch zum oberen Bereich oder schon zum nächsten?",
  };
}

// ---------------------------------------------------------------------------
// jg10-1-3 · S: Mit welchem Wert zeigt ein Test den Fehler?

export const JG10_TEST_FEHLER_ID = "jg10-test-fehler-finden";

/** Vier Testwerte zu einer fehlerhaften Umsetzung: der entscheidende, die andere Seite, eine andere Grenze, ein Normalfall */
function vierTestwerte(z: Zufall, s: Staffel, f: Fehlerhaft): { x: number; art: "fehler" | "seite" | "grenze" | "normal" }[] {
  const t = f.stelle === 0 ? s.t1 : s.t2;
  const andere = (f.stelle === 0 ? [s.t2 - 1, s.t2] : [s.t1 - 1, s.t1]).filter((x) => x !== t && x !== t - 1);
  const normal = normalwerte(z, s, 1)[0];
  return [
    { x: f.wert, art: "fehler" as const },
    { x: f.partner, art: "seite" as const },
    { x: z.pick(andere), art: "grenze" as const },
    { x: normal, art: "normal" as const },
  ].sort((a, b) => a.x - b.x);
}

export function jg10TestFehlerFinden(seed: number): AufgabeS {
  const z = zufall(seed);
  const s = staffelZufall(z);
  const f = staffelFehler(z, s);
  const werte = vierTestwerte(z, s, f);
  const { optionen, richtige } = wahlOptionen(
    z,
    werte.map(({ x, art }) =>
      art === "fehler"
        ? textWahl(String(x), { richtig: true })
        : art === "seite"
          ? textWahl(String(x), { hinweis: FALSCHE_SEITE_HINWEIS, fehlercode: "test-falsche-seite" })
          : art === "grenze"
            ? textWahl(String(x), { hinweis: ANDERE_GRENZE_HINWEIS, fehlercode: "test-andere-grenze" })
            : textWahl(String(x), { hinweis: NORMALFALL_HINWEIS, fehlercode: "test-normalfall" }),
    ),
    false,
  );
  const korrekt = korrekteImpl(s);
  return {
    id: JG10_TEST_FEHLER_ID,
    seed,
    format: "S",
    ...kopf(ORT_TESTEN),
    titel: "Den Fehler durch einen Test finden",
    auftrag: `Die Funktion ${s.fn} soll dem Kommentar folgen, hat aber einen Fehler. Mit welchem Wert zeigt ein Test das?`,
    tipps: [
      "Ein Test deckt den Fehler nur auf, wenn Funktion und Anforderung bei diesem Wert verschiedene Ergebnisse liefern. Prüfe einen Wert nach dem anderen.",
      "Fehler in Bedingungen sitzen meist an den Grenzen. Vergleiche die Zahlen und Vergleichszeichen im Code mit den Bereichen im Kommentar.",
      "Rechne für jede Option beides aus: Was verlangt der Kommentar, und was liefert der Code? Der gesuchte Wert ist der, bei dem beide nicht übereinstimmen.",
    ],
    erklaerung: `Bei ${f.wert} verlangt die Anforderung ${staffelWert(s, korrekt, f.wert)}, die Funktion liefert aber ${staffelWert(s, f.impl, f.wert)}. ${f.art === "gleich" ? "In der Bedingung steht „<=“ statt „<“." : "In der Bedingung steht eine Zahl, die um 1 zu klein ist."} Den Fehler zeigt nur ein Test an der Grenze.`,
    reiz: staffelCodeAnzeige(s, f.impl),
    optionen,
    richtig: richtige[0],
  };
}

// ---------------------------------------------------------------------------
// jg10-1-3 · S (mehrere): Welche Werte braucht der Test mindestens?

export const JG10_TEST_MINDESTENS_ID = "jg10-test-mindestens";

export function jg10TestMindestens(seed: number): AufgabeS {
  const z = zufall(seed);
  const s = staffelZufall(z);
  const g = grenzwerte(s);
  const normal = normalwerte(z, s, 3);
  const alle = [...g.map((x) => ({ x, richtig: true })), ...normal.map((x) => ({ x, richtig: false }))].sort((a, b) => a.x - b.x);
  const { optionen, richtige } = wahlOptionen(
    z,
    alle.map((e) => (e.richtig ? textWahl(String(e.x), { richtig: true }) : textWahl(String(e.x), { hinweis: NORMALFALL_HINWEIS, fehlercode: "test-normalfall" }))),
    false,
  );
  return {
    id: JG10_TEST_MINDESTENS_ID,
    seed,
    format: "S",
    ...kopf(ORT_TESTEN),
    titel: "Welche Testfälle braucht man?",
    auftrag: `Du testest ${s.fn} nach der Tabelle. Wähle alle Werte, die eine Grenze prüfen. Mit ihnen findest du Fehler an den Grenzen.`,
    tipps: [
      "Die Tabelle hat zwei Grenzen. Finde die Stellen, an denen sich das Ergebnis ändert.",
      "Zu jeder Grenze gehören zwei Testwerte: der letzte Wert vor der Änderung und der erste danach.",
      "Werte mitten in einem Bereich zeigen nur, dass der Normalfall läuft. Sie prüfen keine Grenze.",
    ],
    erklaerung: `Die Grenzen liegen bei ${s.t1} und ${s.t2}. Jede wird von beiden Seiten getestet: ${g.join(", ")}. Zusätzliche Werte mitten im Bereich sind nicht nötig, um die Grenzen zu prüfen.`,
    reiz: staffelTabelle(s),
    optionen,
    richtig: richtige[0],
    richtigMehrere: richtige,
    hinweis: "Jede Grenze hat zwei Seiten. Prüfe, ob du für beide Grenzen beide Seiten gewählt hast und keinen Wert mitten im Bereich.",
  };
}

// ---------------------------------------------------------------------------
// jg10-1-3 · K: Testprotokoll ausfüllen

export const JG10_TEST_PROTOKOLL_ID = "jg10-test-protokoll";

export function jg10TestProtokoll(seed: number): AufgabeK {
  const z = zufall(seed);
  const s = staffelZufall(z);
  const f = staffelFehler(z, s);
  const korrekt = korrekteImpl(s);
  const werte = vierTestwerte(z, s, f);
  const zeilen = werte.map(({ x }) => {
    const soll = staffelWert(s, korrekt, x);
    const ist = staffelWert(s, f.impl, x);
    return [String(x), String(soll), zelleK(ist), zelleK(ist === soll ? "ja" : "nein")] as const;
  });
  const durchgefallen = werte.filter(({ x }) => staffelWert(s, f.impl, x) !== staffelWert(s, korrekt, x)).map((w) => w.x);
  return {
    id: JG10_TEST_PROTOKOLL_ID,
    seed,
    format: "K",
    ...kopf(ORT_TESTEN),
    titel: "Testprotokoll ausfüllen",
    auftrag: `Führe die vier Tests mit ${s.fn} durch. Trage ein, was die Funktion liefert und ob der Test bestanden ist.`,
    tipps: [
      "Gehe jeden Testwert durch den Code: Welche Bedingung trifft zuerst zu, und welches return wird erreicht?",
      "Rechne mit dem Code, nicht mit dem Kommentar. Die Spalte „Soll“ kommt aus der Anforderung.",
      "Ein Test ist bestanden, wenn die Funktion genau das liefert, was in „Soll“ steht. Sonst hat der Test einen Fehler aufgedeckt.",
    ],
    erklaerung: `Nur bei ${durchgefallen.join(", ")} liefert die Funktion etwas anderes als die Anforderung. Dieser Test deckt den Fehler auf. Bei den anderen Werten stimmen beide überein.`,
    kopf: [`${s.label} (${s.einheit})`, "Soll", `${s.fn} liefert`, "bestanden?"],
    zeilen,
    reiz: staffelCodeAnzeige(s, f.impl),
    hinweis: "Prüfe die Bedingungen von oben nach unten. Die erste, die zutrifft, bestimmt das Ergebnis.",
  };
}

// ---------------------------------------------------------------------------
// jg10-1-3 · S: Die fehlerhafte Zeile finden

export const JG10_TEST_ZEILE_ID = "jg10-test-fehlerzeile";

export function jg10TestFehlerzeile(seed: number): AufgabeS {
  const z = zufall(seed);
  const s = staffelZufall(z);
  const f = staffelFehler(z, s);
  const korrekt = korrekteImpl(s);
  const code = staffelCode(s, f.impl).split("\n");
  const fehlerZeile = f.stelle === 0 ? 3 : 5;
  const zeile = (n: number) => `Zeile ${n}: ${code[n - 1].trim()}`;
  const { optionen, richtige } = wahlOptionen(
    z,
    [3, 4, 5, 6].map((n) =>
      n === fehlerZeile
        ? textWahl(zeile(n), { richtig: true })
        : n === 4 || n === 6
          ? textWahl(zeile(n), { hinweis: "Diese Zeile gibt genau den Wert zurück, der laut Anforderung zu ihrem Bereich gehört. Der Fehler steckt in einer Bedingung.", fehlercode: "zeile-return" })
          : textWahl(zeile(n), { hinweis: "Diese Bedingung stimmt mit der Anforderung überein. Der Fehler liegt woanders.", fehlercode: "zeile-andere-bedingung" }),
    ),
    false,
  );
  const ist = staffelWert(s, f.impl, f.wert);
  const soll = staffelWert(s, korrekt, f.wert);
  return {
    id: JG10_TEST_ZEILE_ID,
    seed,
    format: "S",
    ...kopf(ORT_TESTEN),
    titel: "Die fehlerhafte Zeile finden",
    auftrag: `Der Test ${s.fn}(${f.wert}) soll ${soll} liefern, liefert aber ${ist}. In welcher Zeile steckt der Fehler?`,
    tipps: [
      "Gehe den Test durch den Code. Welche Bedingung trifft zu, und welches return wird deshalb erreicht?",
      "Der Test bekam ein anderes Ergebnis, weil eine Bedingung für diesen Wert anders entscheidet als die Anforderung. Suche die Bedingung, die dafür verantwortlich ist.",
      "Vergleiche die Bedingungen mit den Bereichen im Kommentar: Stimmen Zahl und Vergleichszeichen genau?",
    ],
    erklaerung: `${f.art === "gleich" ? "Hier steht „<=“ statt „<“." : "Hier steht eine Zahl, die um 1 zu klein ist."} Dadurch kommt ${f.wert} in den falschen Bereich. Die return-Zeilen sind in Ordnung, sie geben die Werte der Anforderung zurück.`,
    reiz: staffelCodeAnzeige(s, f.impl),
    optionen,
    richtig: richtige[0],
  };
}

// ---------------------------------------------------------------------------
// jg10-1-3 · T: Was liefert die fehlerhafte Schleife wirklich?

export const JG10_TEST_SCHLEIFE_ID = "jg10-test-schleife";

interface SchleifenFall {
  fn: string;
  soll: (n: string) => string;
  term: (s: string) => string;
  bedingung?: (i: string) => string;
  wert: (i: number) => number;
  /** Zahlen für n; die Bedingung braucht ein n, das selbst ein Treffer ist */
  ns: readonly number[];
  arten: readonly ("ende" | "start")[];
}
const SCHLEIFEN_FAELLE: readonly SchleifenFall[] = [
  { fn: "summe_bis", soll: (n) => `die Summe aller Zahlen von 1 bis ${n}`, term: (s) => `${s} = ${s} + i`, wert: (i) => i, ns: [4, 5, 6, 7, 8, 9, 10, 11, 12], arten: ["ende", "start"] },
  { fn: "quadrate", soll: (n) => `die Summe der Quadrate von 1 bis ${n}`, term: (s) => `${s} = ${s} + i * i`, wert: (i) => i * i, ns: [4, 5, 6, 7, 8, 9, 10], arten: ["ende", "start"] },
  { fn: "vielfache", soll: (n) => `die Anzahl der Vielfachen von 3 von 1 bis ${n}`, term: (s) => `${s} = ${s} + 1`, bedingung: (i) => `${i} % 3 == 0`, wert: (i) => (i % 3 === 0 ? 1 : 0), ns: [9, 12, 15, 18, 21, 24], arten: ["ende"] },
  { fn: "gerade_summe", soll: (n) => `die Summe aller geraden Zahlen von 1 bis ${n}`, term: (s) => `${s} = ${s} + i`, bedingung: (i) => `${i} % 2 == 0`, wert: (i) => (i % 2 === 0 ? i : 0), ns: [6, 8, 10, 12, 14, 16], arten: ["ende"] },
  { fn: "kubik", soll: (n) => `die Summe der Kubikzahlen von 1 bis ${n}`, term: (s) => `${s} = ${s} + i * i * i`, wert: (i) => i * i * i, ns: [3, 4, 5, 6, 7], arten: ["ende", "start"] },
];

export function jg10TestSchleife(seed: number): AufgabeT {
  const z = zufall(seed);
  const fall = z.pick(SCHLEIFEN_FAELLE);
  const art = z.pick(fall.arten);
  const n = z.pick(fall.ns);
  const nName = z.pick(["n", "zahl", "ende"]);
  const sName = z.pick(["s", "summe", "gesamt"]);
  const von = art === "start" ? 2 : 1;
  const bis = art === "ende" ? n - 1 : n;
  const summiere = (a: number, b: number) => {
    let s = 0;
    for (let i = a; i <= b; i++) s += fall.wert(i);
    return s;
  };
  const liefert = summiere(von, bis);
  const richtig = summiere(1, n);
  const rumpf = fall.bedingung ? [`        if ${fall.bedingung("i")}:`, `            ${fall.term(sName)}`] : [`        ${fall.term(sName)}`];
  const zeilen = [
    `# Soll: ${fall.soll(nName)}`,
    `def ${fall.fn}(${nName}):`,
    `    ${sName} = 0`,
    `    for i in range(${von}, ${art === "ende" ? nName : `${nName} + 1`}):`,
    ...rumpf,
    `    return ${sName}`,
  ];
  return {
    id: JG10_TEST_SCHLEIFE_ID,
    seed,
    format: "T",
    ...kopf(ORT_TESTEN),
    titel: "Eine Schleife testen",
    auftrag: `Das Programm soll ${fall.soll(nName)} liefern. Was liefert ${fall.fn}(${n}) wirklich? Rechne mit dem Code.`,
    tipps: [
      "Rechne nicht aus, was das Programm soll, sondern was es tut. Gehe den Code Zeile für Zeile durch.",
      "Schreibe auf, für welche Werte von i die Schleife läuft. range(a, b) beginnt bei a und hört vor b auf.",
      "Rechne für genau diese Werte von i den Schleifenrumpf aus und addiere die Beiträge.",
    ],
    erklaerung: `Laut Anforderung wäre das Ergebnis ${richtig}. Das Programm liefert aber ${liefert}, weil ${art === "ende" ? `range(1, ${nName}) vor ${nName} aufhört und der letzte Wert fehlt` : `range(2, ${nName} + 1) erst bei 2 beginnt und der erste Wert fehlt`}. Ein Test mit erwartetem Ergebnis ${richtig} hätte den Fehler gefunden.`,
    reiz: [{ art: "code", sprache: "python", text: zeilen.join("\n") }],
    eingabe: { label: "Ergebnis", platzhalter: "Zahl", art: "zahl" },
    erwartet: [String(liefert)],
    hinweis: "Gehe die Schleife durch und notiere, für welche Werte von i sie läuft. Beachte, wo range anfängt und aufhört.",
  };
}


// ---------------------------------------------------------------------------
// jg10-1-4 · Abläufe in Teilprobleme gliedern: Probleme mit vier Teilproblemen

interface Teil {
  /** Name des Blocks (der Funktion) */
  block: string;
  titel: string;
  /** was der Block tut, nach „Der Block“ gelesen */
  beschr: string;
  schritte: readonly [string, string, string];
}
interface Problem {
  titel: string;
  /** in der Reihenfolge, in der das Hauptprogramm sie aufruft */
  teile: readonly [Teil, Teil, Teil, Teil];
}

const PROBLEME: readonly Problem[] = [
  {
    titel: "Notenspiegel",
    teile: [
      { block: "noten_einlesen", titel: "Noten einlesen", beschr: "holt alle Noten der Klasse in das Programm", schritte: ["Eine Note eintippen", "Prüfen, ob die Note zwischen 1 und 6 liegt", "Die Note in der Liste speichern"] },
      { block: "durchschnitt_berechnen", titel: "Durchschnitt berechnen", beschr: "bildet aus allen Noten den Durchschnitt", schritte: ["Alle Noten addieren", "Die Anzahl der Noten zählen", "Die Summe durch die Anzahl teilen"] },
      { block: "ergebnis_bewerten", titel: "Ergebnis bewerten", beschr: "ordnet den Durchschnitt einer Stufe zu", schritte: ["Den Durchschnitt mit der Grenze vergleichen", "Die Stufe „gut“ oder „ausbaufähig“ wählen", "Die Stufe zum Ergebnis dazuschreiben"] },
      { block: "ergebnis_ausgeben", titel: "Ergebnis ausgeben", beschr: "zeigt das Ergebnis auf dem Bildschirm", schritte: ["Den Durchschnitt auf eine Stelle runden", "Den Satz mit Durchschnitt und Stufe zusammensetzen", "Den Satz anzeigen"] },
    ],
  },
  {
    titel: "Online-Pizza",
    teile: [
      { block: "pizza_waehlen", titel: "Pizza auswählen", beschr: "stellt die Bestellung zusammen", schritte: ["Die Größe aussuchen", "Den Belag aussuchen", "Die Auswahl im Warenkorb anzeigen"] },
      { block: "bezahlen", titel: "Bezahlen", beschr: "kassiert das Geld für die Bestellung", schritte: ["Die Zahlart wählen", "Die Kartendaten prüfen", "Die Zahlung bestätigen"] },
      { block: "pizza_zubereiten", titel: "Pizza zubereiten", beschr: "stellt die Pizza in der Küche her", schritte: ["Den Teig belegen", "Die Pizza im Ofen backen", "Die Pizza schneiden und verpacken"] },
      { block: "pizza_ausliefern", titel: "Pizza ausliefern", beschr: "bringt die Pizza zum Kunden", schritte: ["Einen Fahrer losschicken", "Die Adresse ins Navi eingeben", "Die Pizza übergeben"] },
    ],
  },
  {
    titel: "Geldautomat",
    teile: [
      { block: "karte_pruefen", titel: "Karte prüfen", beschr: "prüft, ob die Karte gültig ist", schritte: ["Die Karte einlesen", "Das Ablaufdatum prüfen", "Prüfen, ob die Karte gesperrt ist"] },
      { block: "pin_pruefen", titel: "PIN prüfen", beschr: "lässt nur den Besitzer der Karte weiter", schritte: ["Die PIN eintippen lassen", "Die PIN mit der gespeicherten vergleichen", "Nach drei Fehlversuchen die Karte sperren"] },
      { block: "betrag_waehlen", titel: "Betrag wählen", beschr: "legt fest, wie viel Geld ausgezahlt wird", schritte: ["Beträge zur Auswahl anzeigen", "Den gewählten Betrag lesen", "Prüfen, ob genug Guthaben da ist"] },
      { block: "geld_ausgeben", titel: "Geld ausgeben", beschr: "zahlt das Geld aus", schritte: ["Die Scheine zählen", "Das Ausgabefach öffnen", "Das Konto um den Betrag belasten"] },
    ],
  },
  {
    titel: "Vokabeltrainer",
    teile: [
      { block: "vokabel_abfragen", titel: "Vokabel abfragen", beschr: "stellt eine Frage", schritte: ["Ein Wort zufällig auswählen", "Das Wort anzeigen", "Auf die Eingabe warten"] },
      { block: "antwort_pruefen", titel: "Antwort prüfen", beschr: "vergleicht die Eingabe mit der Lösung", schritte: ["Die Eingabe in Kleinbuchstaben umwandeln", "Die Eingabe mit der Lösung vergleichen", "Richtig oder falsch merken"] },
      { block: "punkte_zaehlen", titel: "Punkte zählen", beschr: "führt Buch über den Erfolg", schritte: ["Bei richtiger Antwort die Punkte erhöhen", "Die Zahl der Versuche erhöhen", "Die Quote ausrechnen"] },
      { block: "ergebnis_zeigen", titel: "Ergebnis zeigen", beschr: "zeigt am Ende das Ergebnis", schritte: ["Die Punkte anzeigen", "Ein Lob oder einen Tipp auswählen", "Den Bildschirm für die nächste Runde leeren"] },
    ],
  },
  {
    titel: "Wetterstation",
    teile: [
      { block: "messen", titel: "Messen", beschr: "liest den Sensor aus", schritte: ["Den Sensor ansprechen", "Den Rohwert lesen", "Den Wert zwischenspeichern"] },
      { block: "umrechnen", titel: "Umrechnen", beschr: "macht aus dem Rohwert eine Temperatur", schritte: ["Den Rohwert mit dem Faktor malnehmen", "Den Nullpunkt abziehen", "Auf eine Stelle runden"] },
      { block: "grenze_pruefen", titel: "Grenze prüfen", beschr: "prüft, ob es zu heiß ist", schritte: ["Die Temperatur mit der Grenze vergleichen", "Die Differenz zur Grenze berechnen", "„zu heiß“ oder „in Ordnung“ merken"] },
      { block: "warnen", titel: "Warnen", beschr: "gibt bei Gefahr Alarm", schritte: ["Die Warnlampe einschalten", "Einen Warnton abspielen", "Die Warnung im Display zeigen"] },
    ],
  },
  {
    titel: "Quiz-App",
    teile: [
      { block: "frage_waehlen", titel: "Frage wählen", beschr: "sucht die nächste Frage aus", schritte: ["Eine Frage zufällig ziehen", "Prüfen, ob die Frage schon dran war", "Die gezogene Frage auf dem Bildschirm zeigen"] },
      { block: "antwort_lesen", titel: "Antwort lesen", beschr: "nimmt die Antwort des Spielers entgegen", schritte: ["Auf das Antippen einer Antwort warten", "Die gewählte Antwort merken", "Die Eingabe sperren"] },
      { block: "richtig_pruefen", titel: "Antwort prüfen", beschr: "stellt fest, ob die Antwort stimmt", schritte: ["Die Antwort mit der richtigen vergleichen", "Richtig oder falsch festhalten", "Die Antwort grün oder rot färben"] },
      { block: "punkte_vergeben", titel: "Punkte vergeben", beschr: "belohnt richtige Antworten", schritte: ["Bei richtiger Antwort die Punkte erhöhen", "Eine Serie von Treffern mitzählen", "Den Punktestand anzeigen"] },
    ],
  },
  {
    titel: "Bücherei",
    teile: [
      { block: "buch_suchen", titel: "Buch suchen", beschr: "findet das gewünschte Buch", schritte: ["Den Titel eintippen", "Im Katalog nachschlagen", "Das Regal anzeigen"] },
      { block: "ausweis_pruefen", titel: "Ausweis prüfen", beschr: "stellt fest, wer ausleihen darf", schritte: ["Den Ausweis einscannen", "Prüfen, ob der Ausweis noch gilt", "Offene Mahnungen suchen"] },
      { block: "ausleihe_buchen", titel: "Ausleihe buchen", beschr: "trägt die Ausleihe ein", schritte: ["Das Buch als verliehen markieren", "Das Rückgabedatum berechnen", "Die Ausleihe im Konto speichern"] },
      { block: "beleg_geben", titel: "Beleg geben", beschr: "bestätigt die Ausleihe", schritte: ["Den Beleg drucken", "Das Rückgabedatum auf den Beleg schreiben", "Den Beleg aushändigen"] },
    ],
  },
  {
    titel: "Fußgängerampel",
    teile: [
      { block: "taster_lesen", titel: "Taster lesen", beschr: "merkt sich, dass jemand queren will", schritte: ["Den Taster abfragen", "Den Wunsch speichern", "Den Taster zurücksetzen"] },
      { block: "autos_stoppen", titel: "Autos stoppen", beschr: "bringt den Verkehr zum Stehen", schritte: ["Die Autoampel auf Gelb schalten", "Kurz warten", "Die Autoampel auf Rot schalten"] },
      { block: "fussgaenger_frei", titel: "Fußgänger freigeben", beschr: "lässt die Fußgänger gehen", schritte: ["Die Fußgängerampel auf Grün schalten", "Ein Tonsignal geben", "Die Zeit zum Queren abwarten"] },
      { block: "autos_freigeben", titel: "Autos freigeben", beschr: "lässt den Verkehr wieder fahren", schritte: ["Die Fußgängerampel auf Rot schalten", "Die Autoampel auf Gelb-Rot schalten", "Die Autoampel auf Grün schalten"] },
    ],
  },
];

const gross = (s: string): string => `${s.charAt(0).toUpperCase()}${s.slice(1)}`;
const ANDERES_TEILPROBLEM_HINWEIS = "Dieser Schritt gehört zu einem anderen Teilproblem. Frage dich: Wozu dient der Schritt, und welches Teilproblem braucht ihn?";
const ANDERE_OPTION_HINWEIS = "Dieses Teilproblem hat ein anderes Ziel als der Schritt. Frage dich: Wozu dient der Schritt, und welches der vier Teilprobleme braucht ihn?";

// ---------------------------------------------------------------------------
// jg10-1-4 · S: Zu welchem Teilproblem gehört der Schritt? (Erarbeitung)

export const JG10_TEIL_ERARBEITUNG_ID = "jg10-teil-erarbeitung";

export function jg10TeilErarbeitung(seed: number): AufgabeS {
  const z = zufall(seed);
  const p = z.pick(PROBLEME);
  const ti = z.int(0, 3);
  const t = p.teile[ti];
  const schritt = z.pick(t.schritte);
  const { optionen, richtige } = wahlOptionen(
    z,
    p.teile.map((o, i) => textWahl(o.titel, i === ti ? { richtig: true } : { hinweis: ANDERE_OPTION_HINWEIS, fehlercode: "teil-anderes-teilproblem" })),
  );
  return {
    id: JG10_TEIL_ERARBEITUNG_ID,
    seed,
    format: "S",
    ...kopf(ORT_TEILSCHRITTE),
    titel: "Schritte einem Teilproblem zuordnen",
    auftrag: `„${p.titel}“ hat vier Teilprobleme. Zu welchem gehört der Schritt „${schritt}“?`,
    info: {
      titel: "Ein großes Problem gliedern",
      absaetze: [
        "Ein großes Problem lässt sich in Teilprobleme gliedern. Jedes Teilproblem löst eine Aufgabe für sich und besteht aus einigen Einzelschritten.",
        "Im Programm bekommt jedes Teilproblem einen eigenen Block, eine Funktion. Ihr Name sagt, was sie tut. Das Hauptprogramm ruft die Blöcke nacheinander auf.",
      ],
      anzeige: {
        art: "tabelle",
        kopf: ["Teilproblem", "Einzelschritte"],
        zeilen: [
          ["Einladen", "Gästeliste schreiben, Karten verschicken, Zusagen sammeln"],
          ["Essen planen", "Speisen auswählen, Einkaufszettel schreiben, einkaufen"],
          ["Raum vorbereiten", "Möbel verschieben, Dekoration aufhängen, Musik testen"],
        ],
        unterschrift: "Beispiel: Eine Geburtstagsparty planen",
      },
    },
    tipps: [
      "Frage bei dem Schritt: Wozu dient er? Was soll danach erreicht sein?",
      "Jedes Teilproblem hat ein eigenes Ziel. Der Schritt gehört dorthin, wo er dem Ziel dient.",
      "Prüfe zwei Teilprobleme, die möglich scheinen, und frage: Würde das Teilproblem ohne diesen Schritt sein Ziel erreichen?",
    ],
    erklaerung: `„${schritt}“ dient dem Ziel „${t.titel}“. Das Teilproblem „${t.titel}“ ${t.beschr}.`,
    reiz: { art: "text", text: `Schritt: ${schritt}` },
    optionen,
    richtig: richtige[0],
  };
}

// ---------------------------------------------------------------------------
// jg10-1-4 · S (mehrere): Welche Schritte gehören zum Teilproblem?

export const JG10_TEIL_SCHRITTE_ID = "jg10-teil-einzelschritte";

export function jg10TeilEinzelschritte(seed: number): AufgabeS {
  const z = zufall(seed);
  const p = z.pick(PROBLEME);
  const ti = z.int(0, 3);
  const t = p.teile[ti];
  const eigene = z.int(2, 3);
  const eigeneSchritte = z.auswahl(t.schritte, eigene);
  const fremde = z.auswahl(p.teile.flatMap((o, i) => (i === ti ? [] : [...o.schritte])), 5 - eigene);
  const { optionen, richtige } = wahlOptionen(z, [
    ...eigeneSchritte.map((s) => textWahl(s, { richtig: true })),
    ...fremde.map((s) => textWahl(s, { hinweis: ANDERES_TEILPROBLEM_HINWEIS, fehlercode: "teil-fremder-schritt" })),
  ]);
  return {
    id: JG10_TEIL_SCHRITTE_ID,
    seed,
    format: "S",
    ...kopf(ORT_TEILSCHRITTE),
    titel: "Einzelschritte eines Teilproblems",
    auftrag: `Welche Schritte gehören zum Teilproblem „${t.titel}“ im Programm „${p.titel}“? Es sind mehrere.`,
    tipps: [
      `Das Teilproblem „${t.titel}“ ${t.beschr}. Alle Schritte dienen diesem einen Ziel.`,
      "Gehe die Schritte einzeln durch. Frage bei jedem: Hilft er direkt bei diesem Ziel, oder gehört er zu etwas, das davor oder danach kommt?",
      "Schritte, die zu den anderen Teilproblemen passen, lassen sich dort einsortieren. Wähle sie nicht aus.",
    ],
    erklaerung: `Zu „${t.titel}“ gehören: ${eigeneSchritte.join("; ")}. Die anderen Schritte gehören zu anderen Teilproblemen des Programms.`,
    reiz: { art: "text", text: `Teilproblem: ${t.titel}` },
    optionen,
    richtig: richtige[0],
    richtigMehrere: richtige,
    hinweis: "Prüfe jeden Schritt einzeln: Dient er dem Ziel des Teilproblems?",
  };
}

// ---------------------------------------------------------------------------
// jg10-1-4 · Z: Block und Aufgabe

export const JG10_TEIL_BLOECKE_ID = "jg10-teil-bloecke";

export function jg10TeilBloecke(seed: number): AufgabeZ {
  const z = zufall(seed);
  const p = z.pick(PROBLEME);
  const fehlt = z.int(0, 3);
  const gewaehlt = p.teile.filter((_, i) => i !== fehlt);
  const links = z.mischen(gewaehlt).map((t, i) => ({ id: `l${i}`, t, anzeige: { art: "code" as const, sprache: "python" as const, text: `${t.block}()`, zeilennummern: false } }));
  const rechts = z.mischen(links.map((l, i) => ({ id: `r${i}`, von: l.id, anzeige: { art: "text" as const, text: gross(l.t.beschr) } })));
  return {
    id: JG10_TEIL_BLOECKE_ID,
    seed,
    format: "Z",
    ...kopf(ORT_TEILSCHRITTE),
    titel: "Blöcke und ihre Aufgaben",
    auftrag: `Das Programm „${p.titel}“ hat vier Blöcke, ${p.teile[fehlt].block}() ist hier nicht dabei. Ordne den drei anderen ihre Aufgabe zu.`,
    tipps: [
      "Der Name eines Blocks sagt, was er tut. Lies ihn wie einen kurzen Satz.",
      "Suche zuerst die Aufgabe, die du am sichersten einem Namen zuordnen kannst. Streiche sie weg.",
      "Bei ähnlichen Namen hilft die Frage, was das Programm vorher haben muss und was es danach hat.",
    ],
    erklaerung: `Jeder Block löst ein Teilproblem. Sein Name nennt das Ziel: ${gewaehlt.map((t) => `${t.block}() ${t.beschr}`).join("; ")}.`,
    links: links.map(({ id, anzeige }) => ({ id, anzeige })),
    rechts: rechts.map(({ id, anzeige }) => ({ id, anzeige })),
    loesung: Object.fromEntries(rechts.map((r) => [r.von, r.id])),
    hinweis: "Lies den Namen des Blocks als kurzen Satz. Was tut er?",
  };
}

// ---------------------------------------------------------------------------
// jg10-1-4 · O: Hauptprogramm aus Aufrufen

export const JG10_TEIL_HAUPT_ID = "jg10-teil-hauptprogramm";

export function jg10TeilHauptprogramm(seed: number): AufgabeO {
  const z = zufall(seed);
  const p = z.pick(PROBLEME);
  const fehlt = z.int(0, 3);
  const gewaehlt = p.teile.filter((_, i) => i !== fehlt);
  const texte = gewaehlt.map((t) => `${t.block}()`);
  let gemischt = z.mischen(texte);
  while (gemischt.every((t, i) => t === texte[i])) gemischt = z.mischen(texte);
  const karten = gemischt.map((text, i) => ({ id: `k${i}`, anzeige: { art: "code" as const, sprache: "python" as const, text, zeilennummern: false } }));
  const idVon = (text: string) => karten.find((k) => k.anzeige.text === text)!.id;
  return {
    id: JG10_TEIL_HAUPT_ID,
    seed,
    format: "O",
    ...kopf(ORT_TEILSCHRITTE),
    titel: "Das Hauptprogramm schreiben",
    auftrag: `Vom Programm „${p.titel}“ siehst du drei der vier Blöcke, ${p.teile[fehlt].block}() fehlt. Bringe die Aufrufe des Hauptprogramms in die richtige Reihenfolge.`,
    tipps: [
      "Das Hauptprogramm führt die Blöcke nacheinander aus. Jeder Block braucht, was vorher hergestellt wurde.",
      "Überlege bei jedem Block: Was muss schon da sein, damit er arbeiten kann?",
      "Ein Block, der ein Ergebnis zeigt oder weitergibt, steht nach dem Block, der es herstellt.",
    ],
    erklaerung: `Die Blöcke bauen aufeinander auf: ${gewaehlt.map((t) => `${t.block}() ${t.beschr}`).join(", dann ")}.`,
    karten,
    loesung: texte.map(idVon),
    markeAnfang: "zuerst",
    markeEnde: "zuletzt",
    hinweis: "Frage bei jedem Aufruf: Was muss vorher geschehen sein?",
  };
}

// ---------------------------------------------------------------------------
// jg10-1-4 · S: Struktogramm mit Unterprogramm-Aufrufen

export const JG10_TEIL_STRUKTO_ID = "jg10-teil-struktogramm";

export function jg10TeilStruktogramm(seed: number): AufgabeS {
  const z = zufall(seed);
  const pi = z.int(0, PROBLEME.length - 1);
  const p = PROBLEME[pi];
  const fremdProblem = PROBLEME[(pi + z.int(1, PROBLEME.length - 1)) % PROBLEME.length];
  const aufrufe = (bloecke: readonly string[]): StruktoKnoten => ({ typ: "sequenz", schritte: bloecke.map((b) => ({ typ: "anweisung", text: `${b}()`, aufruf: true })) });
  const richtig = p.teile.map((t) => t.block);
  const tausch = z.int(0, 2);
  const getauscht = [...richtig];
  [getauscht[tausch], getauscht[tausch + 1]] = [getauscht[tausch + 1], getauscht[tausch]];
  const fehlt = z.int(0, 3);
  const luecke = richtig.filter((_, i) => i !== fehlt);
  const fremd = [...richtig];
  fremd[z.int(0, 3)] = z.pick(fremdProblem.teile).block;
  const { optionen, richtige } = wahlOptionen(z, [
    { anzeige: { art: "struktogramm", baum: aufrufe(richtig) }, text: "Struktogramm", richtig: true },
    { anzeige: { art: "struktogramm", baum: aufrufe(getauscht) }, text: "Struktogramm", hinweis: "Hier stehen die Aufrufe in einer Reihenfolge, in der ein Block etwas braucht, das erst später entsteht.", fehlercode: "teil-reihenfolge" },
    { anzeige: { art: "struktogramm", baum: aufrufe(luecke) }, text: "Struktogramm", hinweis: "Hier fehlt ein Teilproblem. Prüfe, ob alle Blöcke aus der Tabelle vorkommen.", fehlercode: "teil-luecke" },
    { anzeige: { art: "struktogramm", baum: aufrufe(fremd) }, text: "Struktogramm", hinweis: "Hier steht ein Block, der in der Tabelle nicht vorkommt. Prüfe die Namen.", fehlercode: "teil-fremd" },
  ]);
  const tabelle: Anzeige = {
    art: "tabelle",
    kopf: ["Block", "Aufgabe"],
    zeilen: z.mischen(p.teile).map((t) => [`${t.block}()`, gross(t.beschr)]),
  };
  return {
    id: JG10_TEIL_STRUKTO_ID,
    seed,
    format: "S",
    ...kopf(ORT_TEILSCHRITTE),
    titel: "Ablauf in Unterprogrammen",
    auftrag: `Welches Struktogramm gliedert „${p.titel}“ richtig? Kästen mit Doppelstrichen rufen einen Block auf.`,
    tipps: [
      "Ein Kasten mit Doppelstrichen steht für einen ganzen Block. Das Struktogramm zeigt nur, in welcher Reihenfolge die Blöcke laufen.",
      "Prüfe zuerst, ob alle Blöcke aus der Tabelle vorkommen und keiner fremd ist.",
      "Prüfe dann die Reihenfolge: Welcher Block braucht, was ein anderer vorher hergestellt hat?",
    ],
    erklaerung: `Richtig ist die Reihenfolge ${richtig.map((b) => `${b}()`).join(", dann ")}. Die anderen Struktogramme vertauschen zwei Blöcke, lassen einen aus oder rufen einen fremden Block auf.`,
    reiz: tabelle,
    optionen: optionen.map((o, i) => ({ ...o, text: `Struktogramm ${"ABCD"[i]}` })),
    richtig: richtige[0],
  };
}

// ---------------------------------------------------------------------------
// jg10-1-4 · K: Hauptprogramm mit Funktionsaufrufen verfolgen

export const JG10_TEIL_AUFRUFE_ID = "jg10-teil-aufrufe";

interface Funktion {
  name: string;
  params: readonly string[];
  ausdr: Ausdr;
}
const FUNKTIONEN: readonly Funktion[] = [
  { name: "verdoppeln", params: ["x"], ausdr: rechne("*", vr("x"), zl(2)) },
  { name: "dreimal", params: ["x"], ausdr: rechne("*", vr("x"), zl(3)) },
  { name: "quadrat", params: ["x"], ausdr: rechne("*", vr("x"), vr("x")) },
  { name: "minus_eins", params: ["x"], ausdr: rechne("-", vr("x"), zl(1)) },
  { name: "plus", params: ["x", "y"], ausdr: rechne("+", vr("x"), vr("y")) },
  { name: "summe_plus_eins", params: ["x", "y"], ausdr: rechne("+", rechne("+", vr("x"), vr("y")), zl(1)) },
];

export function jg10TeilAufrufe(seed: number): AufgabeK {
  const z = zufall(seed);
  for (;;) {
    const einstellig = z.pick(FUNKTIONEN.filter((f) => f.params.length === 1));
    const zweistellig = z.pick(FUNKTIONEN.filter((f) => f.params.length === 2));
    const benutzt = [einstellig, zweistellig];
    const namen = ["a", "b", "c", "d", "e"];
    const werte: Record<string, number> = { a: z.int(2, 6) };
    const aufrufe: { zeile: string; var: string; wert: number }[] = [];
    let ok = true;
    for (let i = 1; i < namen.length; i++) {
      const f = i === 1 ? einstellig : i === 2 ? zweistellig : z.pick(benutzt);
      const vorhanden = namen.slice(0, i);
      const args = f.params.map((_, k) => (k === 0 ? vorhanden[i - 1] : z.pick(vorhanden)));
      const env: Env = {};
      f.params.forEach((pn, k) => (env[pn] = werte[args[k]]));
      const wert = ausdrWert(f.ausdr, env);
      if (wert < 1 || wert > 400) {
        ok = false;
        break;
      }
      werte[namen[i]] = wert;
      aufrufe.push({ zeile: `${namen[i]} = ${f.name}(${args.join(", ")})`, var: namen[i], wert });
    }
    if (!ok) continue;
    const kopfZeilen = benutzt.flatMap((f) => [`def ${f.name}(${f.params.join(", ")}):`, `    return ${ausdrText(f.ausdr)}`]);
    const text = [...kopfZeilen, `a = ${werte.a}`, ...aufrufe.map((x) => x.zeile)].join("\n");
    const ersteMainZeile = kopfZeilen.length + 2;
    return {
      id: JG10_TEIL_AUFRUFE_ID,
      seed,
      format: "K",
      ...kopf(ORT_TEILSCHRITTE),
      titel: "Aufrufe im Hauptprogramm verfolgen",
      auftrag: "Verfolge das Hauptprogramm. Trage ein, welchen Wert die Variable links vom Gleichheitszeichen in jeder Zeile bekommt.",
      tipps: [
        "Die def-Zeilen legen nur Blöcke fest, sie rechnen noch nichts. Gerechnet wird, wenn das Hauptprogramm einen Block aufruft.",
        "Beim Aufruf bekommen die Parameter die Werte der Variablen in den Klammern. Rechne den Ausdruck hinter return mit diesen Werten aus.",
        "Der Wert, den der Block zurückgibt, landet in der Variablen links vom Gleichheitszeichen. Spätere Zeilen rechnen mit diesem Wert weiter.",
      ],
      erklaerung: `Zeile für Zeile bekommen die Variablen diese Werte:\na = ${werte.a}\n${aufrufe.map((x) => `${x.var} = ${x.wert}`).join("\n")}`,
      kopf: ["Zeile", "Aufruf", "Wert"],
      zeilen: aufrufe.map((x, i) => [`Zeile ${ersteMainZeile + i}`, x.zeile, zelleK(x.wert)]),
      reiz: { art: "code", sprache: "python", text },
      hinweis: "Setze beim Aufruf die Werte der Variablen für die Parameter ein und rechne dann hinter return.",
    };
  }
}

// ---------------------------------------------------------------------------

export const JG10_1_EINTRAEGE: readonly Katalogeintrag[] = [
  // jg10-1-1 Struktogramme lesen und zeichnen
  eintrag(ORT_STRUKTO, { id: JG10_STRUKTO_ID, format: "T", titel: "Was gibt das Struktogramm aus?", generator: jg10StruktogrammAusgabe }),
  eintrag(ORT_STRUKTO, { id: JG10_SYMBOL_ID, format: "S", titel: "Bausteine erkennen", generator: jg10StruktoSymbol }),
  eintrag(ORT_STRUKTO, { id: JG10_STRUKTO_TABELLE_ID, format: "K", titel: "Variablen im Struktogramm verfolgen", generator: jg10StruktoTabelle }),
  eintrag(ORT_STRUKTO, { id: JG10_STRUKTO_SCHLEIFE_ID, format: "T", titel: "Schleife mit Bedingung", generator: jg10StruktoSchleife }),
  eintrag(ORT_STRUKTO, { id: JG10_STRUKTO_LUECKE_ID, format: "S", titel: "Bedingung im Dreieck ergänzen", generator: jg10StruktoLuecke }),
  eintrag(ORT_STRUKTO, { id: JG10_STRUKTO_ORDNEN_ID, format: "O", titel: "Struktogramm zusammensetzen", generator: jg10StruktoOrdnen }),
  eintrag(ORT_STRUKTO, { id: JG10_STRUKTO_WAEHLEN_ID, format: "S", titel: "Struktogramm zur Beschreibung wählen", generator: jg10StruktoWaehlen }),
  // jg10-1-2 Struktogramm und Programm
  eintrag(ORT_PROGRAMM, { id: JG10_KASTEN_ZEILE_ID, format: "Z", titel: "Python-Zeilen und Struktogramm-Kästen", generator: jg10KastenZeile }),
  eintrag(ORT_PROGRAMM, { id: JG10_STRUKTO_PYTHON_ID, format: "S", titel: "Zum Struktogramm das Python-Programm finden", generator: jg10StruktoPythonWaehlen }),
  eintrag(ORT_PROGRAMM, { id: JG10_PYTHON_STRUKTO_ID, format: "S", titel: "Zum Programm das Struktogramm finden", generator: jg10PythonStruktoWaehlen }),
  eintrag(ORT_PROGRAMM, { id: JG10_STRUKTO_PYTHON_ZUORDNEN_ID, format: "Z", titel: "Struktogramme und Programme zuordnen", generator: jg10StruktoPythonZuordnen }),
  eintrag(ORT_PROGRAMM, { id: JG10_PROGRAMM_AUSGABE_ID, format: "T", titel: "Was gibt das Programm aus?", generator: jg10ProgrammAusgabe }),
  eintrag(ORT_PROGRAMM, { id: JG10_STRUKTO_GLEICH_ID, format: "S", titel: "Gleiche Programme erkennen", generator: jg10StruktoGleich }),
  // jg10-1-3 Systematisch testen
  eintrag(ORT_TESTEN, { id: JG10_TEST_GRENZWERTE_ID, format: "S", titel: "Grenzwerte erkennen", generator: jg10TestGrenzwerte }),
  eintrag(ORT_TESTEN, { id: JG10_TEST_ERWARTET_ID, format: "K", titel: "Erwartete Ergebnisse festlegen", generator: jg10TestErwartet }),
  eintrag(ORT_TESTEN, { id: JG10_TEST_FEHLER_ID, format: "S", titel: "Den Fehler durch einen Test finden", generator: jg10TestFehlerFinden }),
  eintrag(ORT_TESTEN, { id: JG10_TEST_MINDESTENS_ID, format: "S", titel: "Welche Testfälle braucht man?", generator: jg10TestMindestens }),
  eintrag(ORT_TESTEN, { id: JG10_TEST_PROTOKOLL_ID, format: "K", titel: "Testprotokoll ausfüllen", generator: jg10TestProtokoll }),
  eintrag(ORT_TESTEN, { id: JG10_TEST_ZEILE_ID, format: "S", titel: "Die fehlerhafte Zeile finden", generator: jg10TestFehlerzeile }),
  eintrag(ORT_TESTEN, { id: JG10_TEST_SCHLEIFE_ID, format: "T", titel: "Eine Schleife testen", generator: jg10TestSchleife }),
  // jg10-1-4 Abläufe in Teilschritte gliedern
  eintrag(ORT_TEILSCHRITTE, { id: JG10_TEIL_ERARBEITUNG_ID, format: "S", titel: "Schritte einem Teilproblem zuordnen", generator: jg10TeilErarbeitung }),
  eintrag(ORT_TEILSCHRITTE, { id: JG10_TEILSCHRITTE_ID, format: "O", titel: "Teilschritte ordnen", generator: jg10TeilschritteOrdnen }),
  eintrag(ORT_TEILSCHRITTE, { id: JG10_TEIL_SCHRITTE_ID, format: "S", titel: "Einzelschritte eines Teilproblems", generator: jg10TeilEinzelschritte }),
  eintrag(ORT_TEILSCHRITTE, { id: JG10_TEIL_BLOECKE_ID, format: "Z", titel: "Blöcke und ihre Aufgaben", generator: jg10TeilBloecke }),
  eintrag(ORT_TEILSCHRITTE, { id: JG10_TEIL_HAUPT_ID, format: "O", titel: "Das Hauptprogramm schreiben", generator: jg10TeilHauptprogramm }),
  eintrag(ORT_TEILSCHRITTE, { id: JG10_TEIL_STRUKTO_ID, format: "S", titel: "Ablauf in Unterprogrammen", generator: jg10TeilStruktogramm }),
  eintrag(ORT_TEILSCHRITTE, { id: JG10_TEIL_AUFRUFE_ID, format: "K", titel: "Aufrufe im Hauptprogramm verfolgen", generator: jg10TeilAufrufe }),
];
