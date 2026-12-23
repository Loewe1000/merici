// Beschreibung des Magnetfeld-Labors: Regler, Messspalten, Auswertungen (B gegen I, B gegen N/l), Statuszeile, Kennzahlen für Kurs-Ziele.
import type { Fit } from "@schule/luecken/src/content/fit";
import { anzeigeText } from "../kern/geraete";
import type { AuswertungDef, ReglerDef, SimDef, SpaltenDef, Zeile } from "../kern/typen";
import {
  K, LAENGEN, MU0, START, WINDUNGEN, abgeglichen, anzeige, angeschlossen, feldAmOrt, kompassOrt, langeSpule, nachgemessen, normalisiere, sondeRichtig, windungen,
} from "./physik";

const TISCH = { id: "versuch", in: [0] };
const BANK = { id: "versuch", in: [1] };
const MIT_STROM = [TISCH, { id: "quelle", in: [1, 2] }];
const EIGENE_SPULE = [BANK, { id: "spule", in: [0] }];

export const SPULENFELD_REGLER: ReglerDef[] = [
  { id: "quelle", art: "wahl", name: "Aufbau auf dem Tisch", gruppe: "haupt", wenn: TISCH, optionen: [{ wert: 0, name: "Stabmagnet" }, { wert: 1, name: "gerader Draht" }, { wert: 2, name: "Spule" }] },
  { id: "strom", art: "schalter", name: "Netzgerät", an: "an", aus: "aus", gruppe: "haupt", wenn: MIT_STROM },
  { id: "umgepolt", art: "schalter", name: "Anschlüsse am Netzgerät", kurz: "Anschlüsse", an: "vertauscht", aus: "normal", gruppe: "haupt", wenn: MIT_STROM },
  { id: "kx", art: "regler", symbol: "", name: "Kompass nach links oder rechts", kurz: "Kompass links, rechts", einheit: "cm", faktor: 100, min: -K.tisch.x, max: K.tisch.x, schritt: 0.005, stellen: 1, gruppe: "haupt", wenn: TISCH },
  { id: "kz", art: "regler", symbol: "", name: "Kompass nach hinten oder vorn", kurz: "Kompass hinten, vorn", einheit: "cm", faktor: 100, min: -K.tisch.z, max: K.tisch.z, schritt: 0.005, stellen: 1, gruppe: "haupt", wenn: TISCH },
  { id: "spaene", art: "schalter", name: "Eisenfeilspäne streuen", kurz: "Feilspäne", an: "gestreut", aus: "keine", gruppe: "haupt", wenn: TISCH },
  { id: "N", art: "wahl", name: "Windungszahl N der Spule", kurz: "Windungen N", gruppe: "haupt", wenn: EIGENE_SPULE, optionen: WINDUNGEN.map((n) => ({ wert: n, name: String(n) })) },
  { id: "l", art: "wahl", name: "Länge l der Spule", kurz: "Länge l", gruppe: "haupt", wenn: EIGENE_SPULE, optionen: LAENGEN.map((l) => ({ wert: l, name: `${Math.round(l * 100)} cm` })) },
  { id: "I", art: "regler", symbol: "I", name: "Spulenstrom", einheit: "A", min: 0, max: K.iMax, schritt: 0.05, stellen: 2, gruppe: "haupt", wenn: BANK },
  { id: "x", art: "regler", symbol: "x", name: "Ort der Sonde auf der Schiene (0 = Spulenmitte)", kurz: "Ort der Sonde", einheit: "cm", faktor: 100, min: -K.xMax, max: K.xMax, schritt: 0.005, stellen: 1, gruppe: "haupt", wenn: BANK },
  { id: "winkel", art: "regler", symbol: "α", name: "Winkel zwischen Plättchennormale und Spulenachse", kurz: "Sonde drehen", einheit: "°", min: 0, max: 90, schritt: 1, stellen: 0, gruppe: "haupt", wenn: BANK },
  { id: "kern", art: "schalter", name: "Eisenkern in der Spule", kurz: "Eisenkern", an: "drin", aus: "draußen", gruppe: "haupt", wenn: BANK },
  // Steuergrößen der Level ohne eigenen Regler
  { id: "versuch", art: "wahl", name: "Aufbau", versteckt: true, optionen: [{ wert: 0, name: "Tisch" }, { wert: 1, name: "Messbank" }] },
  { id: "spule", art: "wahl", name: "Spule", versteckt: true, optionen: [{ wert: 0, name: "Versuchsspule" }, { wert: 1, name: "Spule X" }] },
  { id: "tara", art: "regler", name: "Nullabgleich", versteckt: true, min: -2, max: 2, schritt: 0.00001 },
  { id: "tesla", art: "schalter", name: "Teslameter angeschlossen", versteckt: true },
  { id: "nach", art: "regler", name: "Nachmessen", versteckt: true, min: 0, max: 1e8, schritt: 1 },
  { id: "ohneMu0", art: "regler", name: "Gerätedaten", versteckt: true, min: 0, max: 1, schritt: 1 },
  { id: "ablesen", art: "wahl", name: "Messwert", versteckt: true, optionen: [{ wert: 0, name: "wird eingetragen" }, { wert: 1, name: "ablesen" }] },
];

export const SPULENFELD_SPALTEN: SpaltenDef[] = [
  { id: "x", symbol: "x", name: "Ort der Sonde", einheit: "cm", faktor: 100, stellen: 1 },
  { id: "N", symbol: "N", name: "Windungszahl", einheit: "", faktor: 1, stellen: 0 },
  { id: "l", symbol: "l", name: "Länge der Spule", einheit: "cm", faktor: 100, stellen: 0 },
  { id: "I", symbol: "I", name: "Spulenstrom", einheit: "A", faktor: 1, stellen: 2 },
  { id: "B", symbol: "B", name: "Flussdichte (Teslameter)", einheit: "mT", faktor: 1000, stellen: 2 },
];

const spaltenCache = new Map<string, SpaltenDef[]>();
function spalten(spule: number, ablesen: number): SpaltenDef[] {
  const k = `${spule}:${ablesen}`;
  let s = spaltenCache.get(k);
  if (!s) {
    s = SPULENFELD_SPALTEN.filter((c) => spule === 0 || c.id !== "N").map((c) => (ablesen && c.id === "B" ? { ...c, modus: "ablesen" as const, ablesart: "digital" as const, ableseHinweis: "Trag die Zahl am Teslameter in mT ein, mit allen Ziffern." } : c));
    spaltenCache.set(k, s);
  }
  return s;
}

const mittel = (zs: readonly number[]) => zs.reduce((a, b) => a + b, 0) / zs.length;

/** Zeilen mit falsch eingesetzter Sonde: Dann gibt es keine Gerade, sondern diesen Hinweis (ohne Sollwerte) */
function sondenFehler(zeilen: readonly Zeile[]): { fehler: string } | null {
  const schlecht = zeilen.filter((z) => z.einstellung && !sondeRichtig(normalisiere(z.einstellung))).length;
  return schlecht
    ? { fehler: `${schlecht === 1 ? "Eine Zeile wurde" : `${schlecht} Zeilen wurden`} mit falsch eingesetzter Sonde gemessen. Prüfe Nullabgleich, Ort und Drehung der Sonde. Lösche die alten Zeilen und miss neu.` }
    : null;
}

/** B gegen I: Steigung a = μ0·N/l. Bei der Versuchsspule folgt μ0, bei Spule X (μ0 bekannt) die Windungszahl */
const AUSW_B_I: AuswertungDef = {
  id: "B-I",
  titel: "$B$ gegen $I$",
  hinweis: "Die Steigung $s$ der Ursprungsgeraden sagt, wie viel Flussdichte jedes Ampere bringt. Rechne in Grundeinheiten um: $1\\,\\mathsf{mT} = 0{,}001\\,\\mathsf{T}$.",
  x: { symbol: "I", einheit: "A", faktor: 1 },
  y: { symbol: "B", einheit: "mT", faktor: 1000 },
  steigungEinheit: "mT/A",
  modell: "proportional",
  konstant: ["N", "l", "x", "winkel"],
  punkte: (zeilen) => zeilen.map((z) => [z.werte.I!, z.werte.B!] as [number, number]),
  ergebnis: (fit: Fit, zeilen: readonly Zeile[]) => {
    const sonde = sondenFehler(zeilen);
    if (sonde) return sonde;
    const s = fit.params[0]!;
    if (!(s > 0)) return { fehler: "Die Steigung ist nicht positiv." };
    const l = mittel(zeilen.map((z) => z.werte.l!));
    if (zeilen.some((z) => z.einstellung?.spule === 1 || z.werte.N === undefined)) return { symbol: "N", name: "Windungszahl der Spule X", wert: (s * l) / MU0, einheit: "" };
    return { symbol: "μ_0", name: "magnetische Feldkonstante", wert: (s * l) / mittel(zeilen.map((z) => z.werte.N!)), einheit: "T·m/A" };
  },
};

/** B gegen I, gesucht ist die Steigung selbst (Flussdichte je Ampere): Die Tabelle verbirgt Steigungszeile und Ergebnis */
const AUSW_B_I_S: AuswertungDef = {
  ...AUSW_B_I,
  id: "B-I-s",
  hinweis: "Die Punkte liegen auf einer Ursprungsgeraden. Ihre Steigung $s$ sagt, wie viel Flussdichte jedes Ampere bringt.",
  ergebnis: (fit: Fit, zeilen: readonly Zeile[]) => {
    const sonde = sondenFehler(zeilen);
    if (sonde) return sonde;
    const s = fit.params[0]!;
    if (!(s > 0)) return { fehler: "Die Steigung ist nicht positiv." };
    return { symbol: "s", name: "Flussdichte je Ampere", wert: s, einheit: "T/A" };
  },
};

/** B gegen n = N/l bei festem Strom: Steigung a = μ0·I */
const AUSW_B_N: AuswertungDef = {
  id: "B-n",
  titel: "$B$ gegen $\\frac{N}{l}$",
  hinweis: "Bei festem Strom gilt $B = \\mu_{0} \\cdot I \\cdot \\frac{N}{l}$. Die Steigung $s$ der Ursprungsgeraden ist $\\mu_{0} \\cdot I$. Rechne in Grundeinheiten um: $1\\,\\mathsf{mT} = 0{,}001\\,\\mathsf{T}$.",
  x: { symbol: "N/l", tex: "\\frac{N}{l}", einheit: "1/m", faktor: 1 },
  y: { symbol: "B", einheit: "mT", faktor: 1000 },
  steigungEinheit: "mT·m",
  modell: "proportional",
  konstant: ["I", "x", "winkel"],
  punkte: (zeilen) => zeilen.map((z) => [(z.werte.N ?? NaN) / z.werte.l!, z.werte.B!] as [number, number]),
  ergebnis: (fit: Fit, zeilen: readonly Zeile[]) => {
    const sonde = sondenFehler(zeilen);
    if (sonde) return sonde;
    const s = fit.params[0]!, I = mittel(zeilen.map((z) => z.werte.I!));
    if (!(s > 0) || !(I > 0)) return { fehler: "Die Steigung ist nicht positiv." };
    return { symbol: "μ_0", name: "magnetische Feldkonstante", wert: s / I, einheit: "T·m/A" };
  },
};

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",").replace("-", "−");

export const SPULENFELD: SimDef = {
  id: "spulenfeld",
  titel: "Magnetfeld-Labor",
  kuerzel: "S27",
  regler: SPULENFELD_REGLER,
  spalten: SPULENFELD_SPALTEN,
  spaltenFuer(zs) { const z = normalisiere(zs); return spalten(z.spule, z.ablesen); },
  ansichten: [{ id: "schraeg", name: "Schräg" }, { id: "oben", name: "Von oben" }],
  ansichtenFuer(zs) {
    return normalisiere(zs).versuch === 0 ? this.ansichten : [{ id: "bank", name: "Messbank" }, { id: "seite", name: "Von der Seite" }];
  },
  messbar: (zs) => normalisiere(zs).versuch === 1,
  auswertungen: [AUSW_B_N, AUSW_B_I, AUSW_B_I_S],
  // „B-I-s“ gehört nur zum Messen mit Ablesen an der Versuchsspule, sonst stünde dieselbe Auswertung zweimal zur Wahl
  auswertungGilt(id, zs) {
    const z = normalisiere(zs);
    if (id === "B-n") return z.spule === 0;
    return id !== "B-I-s" || (z.spule === 0 && z.ablesen === 1);
  },
  start: START,
  normalisiere: (z) => normalisiere(z),
  messen(zs) {
    const z = normalisiere(zs);
    if (z.versuch !== 1) return { ok: false, grund: "Auf dem Tisch gibt es nichts zu messen." };
    if (!angeschlossen(z)) return { ok: false, grund: "Das Teslameter ist noch nicht angeschlossen." };
    const a = anzeige(z);
    if (!a) return { ok: false, grund: "Der Messbereich ist überschritten." };
    return {
      ok: true,
      werte: { x: z.x, ...(z.spule === 0 ? { N: z.N } : {}), l: z.l, I: z.I, B: a.wert },
      ablesen: { B: { soll: a.wert, tol: 0.6 * a.aufloesung } },
    };
  },
  doppelt(zs, tab) {
    const z = normalisiere(zs);
    const gleich = (a: number | boolean | undefined, b: number | boolean) => a === b || (typeof a === "number" && typeof b === "number" && Math.abs(a - b) < 1e-9);
    return tab.zeilen.some((r) => (["I", "N", "l", "x", "winkel", "kern", "tara"] as const).every((id) => gleich(r.einstellung?.[id], z[id] as number | boolean)))
      ? "Diese Einstellung steht schon in der Tabelle. Ändere etwas, dann ist es eine neue Messung."
      : null;
  },
  kennzahlen(zs) {
    const z = normalisiere(zs);
    const ideal = langeSpule(windungen(z), z.l, z.I);
    return {
      strom: z.strom, umgepolt: z.umgepolt, kompassOrt: kompassOrt(z),
      I: z.I, N: windungen(z), l: z.l, x: z.x, winkel: z.winkel, kern: z.kern,
      abgeglichen: abgeglichen(z),
      ausgerichtet: z.winkel <= 5,
      mitte: Math.abs(z.x) <= 0.02,
      // Flussdichte der langen Spule nach der Näherungsformel (Ziel „genau so stark“)
      bFormel: ideal,
      nichtZuStark: ideal <= 0.003045,
      B: feldAmOrt(z),
      nachgemessen: nachgemessen(z),
    };
  },
  // Nur die Teile des Aufbaus: Der Kasten steht in jedem Level offen und darf nichts vorwegnehmen.
  erklaerung: {
    titel: "Die Geräte im Magnetfeld-Labor",
    absaetze: [
      "Die Kompassnadel ist ein kleiner drehbarer Magnet. Ihre rote Spitze ist ihr Nordpol. Ohne andere Magnete zeigt sie auf dem Tisch nach Norden.",
      "Die Hallsonde ist ein Plättchen in einem schwenkbaren Kopf an einer langen Stange. Das Teslameter zeigt an, was sie misst. Die Schiene gibt den Ort $x$ an, bei $x = 0$ sitzt das Plättchen in der Spulenmitte.",
    ],
  },
  datenFuer(zs) {
    const z = normalisiere(zs);
    return z.versuch === 0
      ? { titel: "Gerätedaten", absaetze: ["Stabmagnet mit $10\\,\\mathsf{cm}$ Länge. Draht und Spule hängen an einem kräftigen Netzgerät."] }
      : {
          titel: "Gerätedaten",
          absaetze: [
            z.spule === 1 ? "Spule X: Länge $l = 40\\,\\mathsf{cm}$, Durchmesser $4\\,\\mathsf{cm}$, Windungszahl unbekannt." : "Versuchsspulen: Durchmesser $4\\,\\mathsf{cm}$, Windungszahl und Länge wählbar.",
            z.ohneMu0 ? "Netzgerät bis $5\\,\\mathsf{A}$." : "Netzgerät bis $5\\,\\mathsf{A}$. Magnetische Feldkonstante: $\\mu_{0} = 4\\pi \\cdot 10^{-7}\\,\\mathsf{\\frac{T \\cdot m}{A}}$.",
          ],
        };
  },
  status(zs) {
    const z = normalisiere(zs);
    if (z.versuch === 0) {
      const was = ["ein Stabmagnet (Nordpol rechts)", "ein gerader Draht, senkrecht durch den Tisch", "eine Spule"][z.quelle]!;
      return `Auf dem Tisch: ${was} und eine Kompassnadel.${z.quelle === 0 ? "" : z.strom ? " Das Netzgerät ist an." : " Das Netzgerät ist aus."}`;
    }
    return `Die Sonde sitzt bei x = ${de(z.x * 100, 1)} cm, der Spulenstrom ist ${anzeigeText(z.I, 0.01)} A.`;
  },
};

