// Beschreibung des Polarisationsversuchs: Regler, Messspalten, Auswertungen, Statuszeile und Kennzahlen für die Kurs-Ziele.
import type { Fit } from "@schule/luecken/src/content/fit";
import type { AuswertungDef, ReglerDef, SimDef, SpaltenDef, Zeile } from "../kern/typen";
import {
  START, achseZwei, angeschlossen, anzeigeLux, besteRichtung, cos2, einstellungsKennung, gezaehlt, normalisiere, zaehlung,
} from "./physik";

const BANK = { id: "versuch", in: [0] };
const winkel = (id: string, name: string, kurz: string, wenn: ReglerDef["wenn"]): ReglerDef =>
  ({ id, art: "regler", symbol: "", name, kurz, einheit: "°", min: 0, max: 180, schritt: 1, stellen: 0, gruppe: "haupt", wenn });

export const POL_REGLER: ReglerDef[] = [
  { id: "lampe", art: "wahl", name: "Lichtquelle", gruppe: "haupt", wenn: BANK, optionen: [{ wert: 0, name: "Glühlampe" }, { wert: 1, name: "Laser" }] },
  { id: "f1", art: "schalter", name: "Filter 1", an: "im Strahl", aus: "draußen", gruppe: "haupt", wenn: BANK },
  winkel("a1", "Winkel von Filter 1", "Filter 1", [{ id: "versuch", in: [0, 2] }, { id: "f1", in: [1] }]),
  { id: "f2", art: "schalter", name: "Mittelfilter", an: "im Strahl", aus: "draußen", gruppe: "haupt", wenn: BANK },
  winkel("a2", "Winkel des Mittelfilters", "Mittelfilter", [BANK, { id: "f2", in: [1] }]),
  { id: "theta", art: "regler", symbol: "θ", name: "Einfallswinkel an der Glasplatte", kurz: "Einfallswinkel", einheit: "°", min: 20, max: 80, schritt: 1, stellen: 0, gruppe: "haupt", wenn: { id: "versuch", in: [1] } },
  // Filter 2 heißt im Messauftrag „Filter X“ und bei den Einzelphotonen „Analysator“: je Fall ein eigener Eintrag mit passendem Namen
  { id: "f3", art: "schalter", name: "Filter 2", an: "im Strahl", aus: "draußen", gruppe: "haupt", wenn: [{ id: "versuch", in: [0, 1] }, { id: "x", in: [0] }] },
  { id: "f3", art: "schalter", name: "Filter X", an: "im Strahl", aus: "draußen", gruppe: "haupt", wenn: [BANK, { id: "x", in: [1] }] },
  winkel("a3", "Winkel von Filter 2", "Filter 2", [{ id: "versuch", in: [0, 1] }, { id: "f3", in: [1] }, { id: "x", in: [0] }]),
  winkel("a3", "Skalenstellung von Filter X", "Filter X", [BANK, { id: "f3", in: [1] }, { id: "x", in: [1] }]),
  winkel("a3", "Winkel des Analysators", "Analysator", { id: "versuch", in: [2] }),
  { id: "quelle", art: "wahl", name: "Photonen", gruppe: "haupt", wenn: { id: "versuch", in: [2] }, optionen: [{ wert: 0, name: "durch Filter 1" }, { wert: 1, name: "Gemisch 0° und 90°" }] },
  { id: "n", art: "wahl", name: "Photonen je Messung", kurz: "Photonen", gruppe: "haupt", wenn: { id: "versuch", in: [2] }, optionen: [{ wert: 100, name: "100" }, { wert: 1000, name: "1000" }] },
  // Steuergrößen der Level ohne eigenen Regler
  { id: "versuch", art: "wahl", name: "Aufbau", versteckt: true, optionen: [{ wert: 0, name: "Bank" }, { wert: 1, name: "Glas" }, { wert: 2, name: "Photonen" }] },
  { id: "x", art: "schalter", name: "Filter 2 unbekannt", versteckt: true },
  { id: "messer", art: "schalter", name: "Luxmeter angeschlossen", versteckt: true },
  { id: "nach", art: "regler", name: "Nachmessen", versteckt: true, min: 0, max: 1e12, schritt: 1 },
  { id: "ablesen", art: "wahl", name: "Messwert", versteckt: true, optionen: [{ wert: 0, name: "wird eingetragen" }, { wert: 1, name: "ablesen" }] },
  { id: "zeiger", art: "schalter", name: "Zeigerbild", versteckt: true },
  { id: "lauf", art: "regler", name: "Messung Nummer", versteckt: true, min: 1, max: 90, schritt: 1 },
  { id: "gez", art: "regler", name: "Gezählt", versteckt: true, min: 0, max: 1e12, schritt: 1 },
  { id: "protokoll", art: "regler", name: "Protokoll", versteckt: true, min: 0, max: 3, schritt: 1 },
];

const WINKEL_SPALTE: SpaltenDef = { id: "a", symbol: "α", name: "Winkel von Filter 2", einheit: "°", faktor: 1, stellen: 0 };
export const POL_SPALTEN: SpaltenDef[] = [WINKEL_SPALTE, { id: "I", symbol: "I", name: "Helligkeit (Luxmeter)", einheit: "lx", faktor: 1, stellen: 0 }];
const ABLESE_SPALTEN: SpaltenDef[] = [WINKEL_SPALTE, { ...POL_SPALTEN[1]!, modus: "ablesen", ablesart: "allgemein", ableseHinweis: "Trag die Zahl am Luxmeter ein." }];
const X_SPALTEN: SpaltenDef[] = [{ ...WINKEL_SPALTE, name: "Stellung von Filter X" }, ABLESE_SPALTEN[1]!];
const PHOTON_SPALTEN: SpaltenDef[] = [
  { ...WINKEL_SPALTE, name: "Winkel des Analysators" },
  { id: "N1", symbol: "N_1", tex: "N_{1}", name: "Zählungen Detektor 1", einheit: "", faktor: 1, stellen: 0 },
  { id: "N2", symbol: "N_2", tex: "N_{2}", name: "Zählungen Detektor 2", einheit: "", faktor: 1, stellen: 0 },
  { id: "p", symbol: "h", name: "Anteil in Detektor 1", einheit: "", faktor: 1, stellen: 3 },
];

const punkteWinkel = (zs: readonly Zeile[]) => zs.map((z) => [z.werte.a!, z.werte.I!] as [number, number]);
/** Winkel zwischen Filter 2 und Filter 1 */
const zwischen = (z: Zeile) => z.werte.a! - Number(z.einstellung?.a1 ?? 0);
const KRUMM = "Gegen den Winkel selbst liegen die Punkte auf einer Kurve, nicht auf einer Geraden. Probiere eine andere Achse.";

function gerade(id: string, titel: string, hinweis: string, tex: string, x: (z: Zeile) => number): AuswertungDef {
  return {
    id, titel, hinweis,
    x: { symbol: tex, tex, einheit: "", faktor: 1 },
    y: { symbol: "I", einheit: "lx", faktor: 1 },
    modell: "linear", konstant: ["a1"], steigungEinheit: "lx",
    punkte: (zs) => zs.map((z) => [x(z), z.werte.I!] as [number, number]),
    ergebnis: (fit: Fit) => ({ symbol: "I_0", name: "Steigung", wert: fit.params[0]!, einheit: "lx" }),
  };
}

const AUSW_WINKEL: AuswertungDef = {
  id: "I-a", titel: "$I$ gegen $\\alpha$",
  hinweis: "Hier siehst du, wie sich die Helligkeit mit dem Winkel ändert.",
  x: { symbol: "α", tex: "\\alpha", einheit: "°", faktor: 1 }, y: { symbol: "I", einheit: "lx", faktor: 1 },
  modell: "linear", konstant: ["a1"], punkte: punkteWinkel, ergebnis: () => ({ fehler: KRUMM }),
};
const AUSW_COS = gerade("I-cos", "$I$ gegen $\\cos(\\alpha)$", "Liegen die Punkte auf der Geraden, oder biegen sie sich um sie herum?", "\\cos(\\alpha)", (z) => Math.cos((zwischen(z) * Math.PI) / 180));
const AUSW_COS2 = gerade("I-cos2", "$I$ gegen $(\\cos(\\alpha))^{2}$", "Liegen die Punkte auf der Geraden, oder biegen sie sich um sie herum?", "(\\cos(\\alpha))^{2}", (z) => cos2(zwischen(z)));

/** Unbekanntes Filter: Die Richtung α_X folgt aus allen Messpunkten; im Diagramm liegen sie dann auf einer Geraden */
const AUSW_RICHTUNG: AuswertungDef = {
  id: "richtung", titel: "Richtung von Filter X",
  hinweis: "Das Diagramm trägt $I$ gegen $(\\cos(\\alpha - \\alpha_{X}))^{2}$ auf, mit der Richtung $\\alpha_{X}$, die am besten zu deinen Punkten passt. Liegen sie auf einer Geraden, gilt das Gesetz. Den Wert von $\\alpha_{X}$ liest du selbst aus deiner Tabelle: Suche die dunkelste Stelle, zum Beispiel als Mitte zweier Winkel mit gleicher Helligkeit. $\\alpha_{X}$ liegt $90^{\\circ}$ daneben.",
  x: { symbol: "cos²", tex: "(\\cos(\\alpha - \\alpha_{X}))^{2}", einheit: "", faktor: 1 }, y: { symbol: "I", einheit: "lx", faktor: 1 },
  modell: "linear", konstant: ["a1"], steigungEinheit: "lx",
  punkte: (zs) => {
    const a0 = besteRichtung(punkteWinkel(zs));
    // Gleich helle Stellungen links und rechts von α_X sind zwei Messungen: eine winzige, im Bild unsichtbare Verschiebung hält ihre x-Werte auseinander
    // (der Rahmen zählt Messwerte nach verschiedenen x-Werten)
    const links = (a: number) => (((a - a0!) % 180) + 270) % 180 < 90;
    return a0 === null ? punkteWinkel(zs).map(([a, i]) => [a / 1e4, i] as [number, number]) : zs.map((z) => [cos2(z.werte.a! - a0) - (links(z.werte.a!) ? 0.004 : 0), z.werte.I!] as [number, number]);
  },
  ergebnis: (_fit: Fit, zs: readonly Zeile[]) => {
    const a0 = besteRichtung(punkteWinkel(zs));
    return a0 === null ? { fehler: "Die Winkel liegen zu nah beieinander. Miss über einen größeren Bereich." } : { symbol: "α_X", name: "Richtung von Filter X", wert: a0, einheit: "°" };
  },
};

const AUSW_P: AuswertungDef = {
  id: "p-cos2", titel: "$h$ gegen $(\\cos(\\alpha))^{2}$",
  hinweis: "$h$ ist der Anteil der Photonen in Detektor 1, $\\alpha$ der Winkel zwischen Analysator und Filter 1.",
  x: { symbol: "cos²", tex: "(\\cos(\\alpha))^{2}", einheit: "", faktor: 1 }, y: { symbol: "h", einheit: "", faktor: 1 },
  modell: "linear", konstant: ["a1", "quelle"], steigungEinheit: "",
  punkte: (zs) => zs.map((z) => [cos2(zwischen(z)), z.werte.p!] as [number, number]),
  ergebnis: (fit: Fit) => ({ symbol: "s", name: "Steigung", wert: fit.params[0]!, einheit: "" }),
};

export const POL_AUSWERTUNGEN = [AUSW_WINKEL, AUSW_COS, AUSW_COS2, AUSW_RICHTUNG, AUSW_P];

export const POLARISATION: SimDef = {
  id: "polarisation",
  titel: "Polarisationsbank",
  kuerzel: "S29",
  regler: POL_REGLER,
  spalten: POL_SPALTEN,
  spaltenFuer(zs) { const z = normalisiere(zs); return z.versuch === 2 ? PHOTON_SPALTEN : z.ablesen ? (z.x ? X_SPALTEN : ABLESE_SPALTEN) : POL_SPALTEN; },
  ansichten: [{ id: "schraeg", name: "Schräg" }, { id: "lampe", name: "Von der Quelle aus" }, { id: "seite", name: "Von der Seite" }],
  ansichtenFuer(zs) {
    return normalisiere(zs).versuch === 1 ? [{ id: "seite", name: "Von der Seite" }, { id: "schraeg", name: "Schräg" }] : this.ansichten;
  },
  messbar: (zs) => normalisiere(zs).versuch !== 1,
  auswertungen: POL_AUSWERTUNGEN,
  auswertungGilt: (id, zs) => (id === "p-cos2") === (normalisiere(zs).versuch === 2),
  sortiereNach: "a",
  start: { ...START },
  normalisiere: (z) => normalisiere(z),
  messen(zs) {
    const z = normalisiere(zs);
    if (z.versuch === 2) {
      if (!gezaehlt(z)) return { ok: false, grund: "Starte zuerst die Zählung mit dieser Einstellung." };
      const { n1, n2 } = zaehlung(z);
      const werte: Record<string, number> = { a: z.a3, N1: n1, N2: n2, p: n1 / z.n };
      return { ok: true, werte };
    }
    if (z.versuch === 1) return { ok: false, grund: "An der Glasplatte führst du keine Messtabelle." };
    if (!z.f3) return { ok: false, grund: "Filter 2 ist nicht im Strahl." };
    if (!angeschlossen(z)) return { ok: false, grund: "Das Luxmeter ist noch nicht angeschlossen." };
    const i = anzeigeLux(z);
    return { ok: true, werte: { a: z.a3, I: i }, ablesen: { I: { soll: i, tol: 0.6 } } };
  },
  doppelt(zs, tab) {
    const z = normalisiere(zs);
    return tab.zeilen.some((r) => (["a1", "a2", "a3", "f1", "f2", "lampe", "quelle", "n"] as const).every((id) => r.einstellung?.[id] === z[id]) && (z.versuch !== 2 || r.einstellung?.lauf === z.lauf))
      ? "Diese Einstellung steht schon in der Tabelle. Ändere den Winkel, dann ist es eine neue Messung."
      : null;
  },
  kennzahlen(zs) {
    const z = normalisiere(zs);
    const mitte = (cos2(z.a2 - z.a1) * cos2(achseZwei(z) - z.a2)) / 0.25;
    return {
      a1: z.a1, a2: z.a2, a3: z.a3, f1: z.f1, f2: z.f2, f3: z.f3, theta: z.theta,
      // zwei Filter: cos² des Winkels dazwischen
      anteil: cos2(z.a3 - z.a1),
      // Ziele in zwei Richtungen, damit die Rückmeldung „zu dunkel“ oder „zu hell“ sagen kann
      genugLicht: cos2(z.a3 - z.a1) >= 0.088,
      nichtZuHell: cos2(z.a3 - z.a1) <= 0.112,
      mitteGenugLicht: z.f2 && mitte >= 0.46,
      mitteNichtZuHell: z.f2 && mitte <= 0.54,
      // drei Filter: Helligkeit verglichen mit dem Mittelfilter bei 45° zwischen gekreuzten Filtern
      anteilMitte: z.f2 ? mitte : 0,
      // Laser und ein Filter: dunkelste Stellung getroffen
      dunkel: z.lampe === 1 && !z.f1 && z.f3 && cos2(achseZwei(z) - 60) < 0.004,
      nachgemessen: z.nach === einstellungsKennung(z),
      gezaehlt: gezaehlt(z),
      sup45: (z.protokoll & 1) !== 0,
      mix45: (z.protokoll & 2) !== 0,
    };
  },
  // Nur die Teile des Aufbaus: Der Kasten steht in jedem Level offen und darf nichts vorwegnehmen.
  erklaerung: {
    titel: "Die Geräte an der Polarisationsbank",
    absaetze: [
      "Jedes Filter ist eine dünne, durchsichtige Folie in einem Drehring. Der Zeiger am Ring zeigt auf der Skala den Winkel. Bei $0^{\\circ}$ steht er oben.",
      "Das Luxmeter misst die Helligkeit am Sensor in Lux ($\\mathsf{lx}$). Der Raum ist abgedunkelt, ein wenig Restlicht bleibt.",
    ],
  },
  datenFuer(zs) {
    const z = normalisiere(zs);
    if (z.versuch === 2) return { titel: "Gerätedaten", absaetze: ["Die Quelle schickt die Photonen einzeln. Ein Polwürfel lenkt jedes Photon zu Detektor 1 oder Detektor 2. Sein Ring stellt die Analysatorrichtung $\\alpha$ ein."] };
    if (z.versuch === 1) return { titel: "Gerätedaten", absaetze: ["Glasplatte mit Brechzahl $1{,}5$. Sensor und Filter sitzen auf einem Schwenkarm, der mit dem Einfallswinkel mitgeht."] };
    return { titel: "Gerätedaten", absaetze: ["Glühlampe mit Linse oder Laser, Filter im Drehring, Fotosensor mit Luxmeter (Auflösung $1\\,\\mathsf{lx}$)."] };
  },
  status(zs) {
    const z = normalisiere(zs);
    if (z.versuch === 2) return `${z.quelle === 0 ? `Filter 1 steht bei ${z.a1}°` : "Photonen aus dem Gemisch"}, Analysator bei ${z.a3}°, ${z.n} Photonen je Messung.`;
    if (z.versuch === 1) return `Licht fällt unter ${z.theta}° auf die Glasplatte.${z.f3 ? ` Filter 2 steht bei ${z.a3}°.` : " Kein Filter im Strahl."}`;
    const teile = [z.f1 ? `Filter 1 bei ${z.a1}°` : "", z.f2 ? `Mittelfilter bei ${z.a2}°` : "", z.f3 ? `${z.x ? "Filter X" : "Filter 2"} bei ${z.a3}°` : ""].filter(Boolean);
    return `${z.lampe === 1 ? "Laser" : "Glühlampe"}${teile.length ? `, ${teile.join(", ")}` : ", kein Filter im Strahl"}.`;
  },
};
