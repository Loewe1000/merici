// Beschreibung der Interferenz-Simulation für den Baukasten: Regler, Messspalten (k, d_k, a, g), Auswertungen (sin(α_k) gegen k, d_k gegen k),
// Statuszeile, Kennzahlen für Kurs-Ziele.
import type { Fit } from "@schule/luecken/src/content/fit";
import type { AuswertungDef, ReglerDef, SimDef, SimZustand, SpaltenDef, Zeile } from "../kern/typen";
import { K, START, abstandAblesen, ableseSoll, ableseToleranz, aufbau, kennzahlen, marken, naechsteMarke, normalisiere, ordnungen, type InterferenzZustand } from "./physik";

export const INTERFERENZ_REGLER: ReglerDef[] = [
  { id: "licht", art: "wahl", name: "Lichtquelle", gruppe: "haupt", optionen: [{ wert: 0, name: "Rot" }, { wert: 1, name: "Grün" }, { wert: 2, name: "Blau" }, { wert: 3, name: "Weißlicht" }, { wert: 4, name: "Laser X" }] },
  {
    id: "blende", art: "wahl", name: "Blendenrad", gruppe: "haupt", wenn: { id: "scheibe", in: [0] },
    optionen: [{ wert: 0, name: "Spalte 0,25 mm" }, { wert: 1, name: "Spalte 0,50 mm" }, { wert: 2, name: "Gitter 80/mm" }, { wert: 3, name: "Gitter 300/mm" }, { wert: 4, name: "Gitter 600/mm" }, { wert: 5, name: "Einzelspalt" }],
  },
  { id: "N", art: "wahl", symbol: "N", name: "Zahl der Spalte", gruppe: "haupt", wenn: [{ id: "blende", in: [0, 1, 2, 3, 4] }, { id: "scheibe", in: [0] }], optionen: K.spaltzahlen.map((n) => ({ wert: n, name: String(n) })) },
  { id: "b", art: "wahl", symbol: "b", name: "Spaltbreite", gruppe: "haupt", wenn: [{ id: "blende", in: [0, 1, 5] }, { id: "scheibe", in: [0] }], optionen: K.breiten.map((b) => ({ wert: b, name: `${Math.round(b * 1e6)} µm` })) },
  // Zweimal „a“, je nach Aufbau nur einer sichtbar: Bei der Silberscheibe gibt es keine Blende. Der erste Eintrag nennt den Regler in Meldungen
  { id: "a", art: "regler", symbol: "a", name: "Abstand Blende bis Schirm", wenn: { id: "scheibe", in: [0] }, kurz: "Schirmabstand", einheit: "m", min: K.aMin, max: K.aMax, schritt: 0.05, stellen: 2, gruppe: "haupt" },
  { id: "a", art: "regler", symbol: "a", name: "Abstand Scheibe bis Schirm", kurz: "Schirmabstand", einheit: "m", min: K.aMin, max: K.aMax, schritt: 0.05, stellen: 2, gruppe: "haupt", wenn: { id: "scheibe", in: [1] } },
  { id: "s", art: "regler", symbol: "s", name: "Messpunkt auf dem Schirm", kurz: "Messpunkt", einheit: "mm", faktor: 1000, min: -K.schirmHalb, max: K.schirmHalb, schritt: 0.0005, stellen: 1, gruppe: "haupt", versteckt: true },
  // Ausschnitt des Schirmbilds: Das Level legt ihn fest, der Knopf „Ausschnitt anpassen“ ändert ihn
  { id: "halb", art: "regler", name: "Halbe Breite des Ausschnitts", einheit: "mm", faktor: 1000, min: 0, max: K.schirmHalb, schritt: 0.001, stellen: 0, gruppe: "zusatz", versteckt: true },
  { id: "kurve", art: "schalter", name: "Intensitätskurve im Schirmbild", kurz: "Intensitätskurve", an: "an", aus: "aus", gruppe: "zusatz" },
  { id: "ablesefehler", art: "schalter", name: "Ablesefehler von 1 mm", kurz: "Ablesefehler", an: "an", aus: "aus", gruppe: "fehler" },
  // Wie k und d_k in die Tabelle kommen: Das Level legt es fest und sperrt es. Der Regler erscheint nur dort, wo das Kind abliest (Wert 1 oder 2).
  {
    id: "ablesen", art: "wahl", name: "Messwerte", gruppe: "zusatz", versteckt: true, wenn: { id: "ablesen", in: [1, 2] },
    optionen: [{ wert: 0, name: "werden eingetragen" }, { wert: 1, name: "ablesen mit Hilfslinie" }, { wert: 2, name: "ablesen" }],
  },
  { id: "freihand", art: "wahl", name: "Messpunkt", gruppe: "zusatz", versteckt: true, wenn: { id: "freihand", in: [1] }, optionen: [{ wert: 0, name: "mit Sprungknöpfen" }, { wert: 1, name: "von Hand" }] },
  // Aufbau: Das Level legt fest, ob das Blendenrad oder die Silberscheibe (Reflexion) im Strahl steht
  { id: "scheibe", art: "wahl", name: "Gitter im Strahl", gruppe: "zusatz", versteckt: true, wenn: { id: "scheibe", in: [1] }, optionen: [{ wert: 0, name: "Blendenrad" }, { wert: 1, name: "Silberscheibe" }] },
];

export const INTERFERENZ_SPALTEN: SpaltenDef[] = [
  // ablesart gilt nur dort, wo das Level das Ablesen verlangt (modus „ablesen“, siehe mitAblesen); die Prüfung einer Ablesung schlägt die Art in den Grundspalten nach
  { id: "k", symbol: "k", tex: "k", name: "Ordnung des Maximums (beim Einzelspalt des Minimums)", einheit: "", faktor: 1, stellen: 0, ablesart: "zaehler" },
  { id: "d", symbol: "d_k", tex: "d_{k}", name: "Abstand von der Mitte", einheit: "mm", faktor: 1000, stellen: 1, ablesart: "laenge" },
  { id: "a", symbol: "a", tex: "a", name: "Abstand Blende bis Schirm", einheit: "m", faktor: 1, stellen: 2 },
  { id: "g", symbol: "g", tex: "g", name: "Spaltabstand (beim Einzelspalt die Spaltbreite)", einheit: "µm", faktor: 1e6, stellen: 1 },
];

/** Beim Einzelspalt heißt die Größe in der Spalte „g“ Spaltbreite b (die Ids bleiben, nur der Kopf wechselt) */
const SPALTEN_EINZEL: SpaltenDef[] = INTERFERENZ_SPALTEN.map((s) => s.id === "g" ? { ...s, symbol: "b", tex: "b", name: "Spaltbreite" } : s);

/** Spalten, wenn das Level das Ablesen verlangt (Zustand `ablesen` > 0): k zählt das Kind, d_k liest es an der Lupe ab; a und g stellt es ein beziehungsweise stehen auf dem Gerät */
const mitAblesen = (spalten: readonly SpaltenDef[], hinweisK: string): SpaltenDef[] =>
  spalten.map((s) => (s.id === "k" ? { ...s, modus: "ablesen" as const, ablesart: "zaehler" as const, ableseHinweis: hinweisK } : s.id === "d" ? { ...s, modus: "ablesen" as const, ablesart: "laenge" as const } : s));
const SPALTEN_ABLESEN: SpaltenDef[] = mitAblesen(INTERFERENZ_SPALTEN, "Zähle k von der Mitte aus und lies den Abstand an der Lupe ab. Ist eine Lücke doppelt so groß, fehlt dort eine Ordnung: Sie zählt trotzdem mit.");
const SPALTEN_EINZEL_ABLESEN: SpaltenDef[] = mitAblesen(SPALTEN_EINZEL, "Zähle die dunklen Stellen von der Mitte aus und lies den Abstand an der Lupe ab.");

/** Silberscheibe: Der Abstand der Rillen ist gesucht, er steht nirgends; dafür gehört die Wellenlänge des Lasers in die Zeile */
const SPALTEN_SCHEIBE: SpaltenDef[] = [
  ...SPALTEN_ABLESEN.filter((s) => s.id !== "g").map((s) => (s.id === "a" ? { ...s, name: "Abstand Scheibe bis Schirm" } : s)),
  { id: "lam", symbol: "λ", tex: "\\lambda", name: "Wellenlänge des Lasers", einheit: "nm", faktor: 1e9, stellen: 0 },
];

const mittel = (zs: readonly number[]) => zs.reduce((s, v) => s + v, 0) / zs.length;
const zahlenAus = (zeilen: readonly Zeile[], id: string) => zeilen.map((z) => z.werte[id]!);

/** λ aus sin(α_k) gegen k: sin(α_k) = k·λ/g, die Steigung ist λ/g (exakter Winkel aus d_k und a) */
const AUSW_SIN_K: AuswertungDef = {
  id: "sin-k",
  titel: "$\\sin(\\alpha_{k})$ gegen $k$",
  hinweis: "Für die Maxima von Doppelspalt, Mehrfachspalt und Gitter gilt $g \\cdot \\sin(\\alpha_{k}) = k \\cdot \\lambda$. Beim Einzelspalt misst du die Minima, dort gilt $b \\cdot \\sin(\\alpha_{k}) = k \\cdot \\lambda$ mit der Spaltbreite $b$ statt $g$. Der Winkel folgt aus $\\tan(\\alpha_{k}) = \\frac{d_{k}}{a}$. Die Steigung der Ursprungsgeraden ist $\\frac{\\lambda}{g}$, beim Einzelspalt $\\frac{\\lambda}{b}$.",
  x: { symbol: "k", einheit: "", faktor: 1 },
  y: { symbol: "sin(α_k)", tex: "\\sin(\\alpha_{k})", einheit: "", faktor: 1 },
  // Wächter: Die Steigung λ/g gilt nur bei einem Spaltabstand (beim Einzelspalt: einer Spaltbreite). Der Schirmabstand darf wechseln, denn jede Zeile bringt ihren eigenen Winkel mit.
  konstant: ["g"],
  modell: "proportional",
  punkte: (zeilen) => zeilen.map((z) => [z.werte.k!, z.werte.d! / Math.hypot(z.werte.d!, z.werte.a!)] as [number, number]),
  ergebnis: (fit: Fit, zeilen) => {
    const gs = zahlenAus(zeilen, "g");
    const steigung = fit.params[0]!;
    if (!(steigung > 0)) return { fehler: "Die Steigung ist nicht positiv." };
    return { symbol: "\\lambda", name: "Wellenlänge", wert: steigung * mittel(gs), einheit: "m", anzeige: { einheit: "nm", faktor: 1e9 } };
  },
};

/** λ aus d_k gegen k in der Kleinwinkelnäherung: d_k ≈ k·λ·a/g, die Steigung ist λ·a/g */
const AUSW_D_K: AuswertungDef = {
  id: "d-k",
  titel: "$d_{k}$ gegen $k$",
  hinweis: "Bei kleinen Winkeln gilt $d_{k} \\approx k \\cdot \\frac{\\lambda \\cdot a}{g}$. Die Steigung der Ursprungsgeraden ist $\\frac{\\lambda \\cdot a}{g}$.",
  x: { symbol: "k", einheit: "", faktor: 1 },
  y: { symbol: "d_k", tex: "d_{k}", einheit: "mm", faktor: 1000 },
  steigungEinheit: "mm",
  // Wächter: d_k ≈ k·λ·a/g hat nur bei festem Spaltabstand und festem Schirmabstand eine gemeinsame Steigung
  konstant: ["g", "a"],
  modell: "proportional",
  punkte: (zeilen) => zeilen.map((z) => [z.werte.k!, z.werte.d!] as [number, number]),
  ergebnis: (fit: Fit, zeilen) => {
    const gs = zahlenAus(zeilen, "g");
    const as = zahlenAus(zeilen, "a");
    const steigung = fit.params[0]!;
    if (!(steigung > 0)) return { fehler: "Die Steigung ist nicht positiv." };
    return { symbol: "\\lambda", name: "Wellenlänge", wert: (steigung * mittel(gs)) / mittel(as), einheit: "m", anzeige: { einheit: "nm", faktor: 1e9 } };
  },
};

/** g aus sin(α_k) gegen k bei bekanntem Laser: die Steigung ist λ/g */
const AUSW_SCHEIBE: AuswertungDef = {
  id: "scheibe-g",
  titel: "$\\sin(\\alpha_{k})$ gegen $k$",
  hinweis: "An der Scheibe gilt $g \\cdot \\sin(\\alpha_{k}) = k \\cdot \\lambda$ mit dem gesuchten Rillenabstand $g$. Der Winkel folgt aus $\\tan(\\alpha_{k}) = \\frac{d_{k}}{a}$. Die Steigung der Ursprungsgeraden ist $\\frac{\\lambda}{g}$.",
  x: { symbol: "k", einheit: "", faktor: 1 },
  y: { symbol: "sin(α_k)", tex: "\\sin(\\alpha_{k})", einheit: "", faktor: 1 },
  konstant: ["lam"],
  modell: "proportional",
  punkte: (zeilen) => AUSW_SIN_K.punkte(zeilen),
  ergebnis: (fit: Fit, zeilen) => {
    const steigung = fit.params[0]!;
    if (!(steigung > 0)) return { fehler: "Die Steigung ist nicht positiv." };
    return { symbol: "g", name: "Rillenabstand", wert: mittel(zahlenAus(zeilen, "lam")) / steigung, einheit: "m", anzeige: { einheit: "µm", faktor: 1e6 } };
  },
};

/** „Die 2., 4. und 6. Ordnung“ (höchstens drei genannt) */
function ordnungsListe(ks: readonly number[]): string {
  const zeig = ks.slice(0, 3).map((k) => `${k}.`);
  const text = ks.length > 3 ? `${zeig.join(", ")} …` : zeig.length > 1 ? `${zeig.slice(0, -1).join(", ")} und ${zeig[zeig.length - 1]}` : zeig[0]!;
  return `Die ${text} Ordnung`;
}

/** „1 bis 4 und 6“ aus aufsteigenden Ordnungen (Läufe ab drei Zahlen als „von bis“) */
function laeufe(ks: readonly number[]): string {
  const teile: string[] = [];
  for (let i = 0; i < ks.length;) {
    let j = i;
    while (j + 1 < ks.length && ks[j + 1] === ks[j]! + 1) j++;
    if (j - i >= 2) teile.push(`${ks[i]} bis ${ks[j]}`);
    else for (let q = i; q <= j; q++) teile.push(String(ks[q]));
    i = j + 1;
  }
  return teile.length > 1 ? `${teile.slice(0, -1).join(", ")} und ${teile[teile.length - 1]}` : teile[0] ?? "";
}

/** Satz zur Lage für die Statuszeile (nennt nie die Wellenlänge und nie einen Abstand: Messen bleibt Aufgabe des Kindes) */
export function statusText(zs: InterferenzZustand): string {
  const A = aufbau(zs);
  const { marken: m, fehlend, schwach } = ordnungen(zs);
  const orden = m.length;
  if (zs.scheibe === 1) {
    if (A.weiss) return "Weißlicht an der Scheibe: In der Mitte läuft das Licht durch das Loch zurück, daneben liegen farbige Spektren.";
    return orden === 0 ? "Außer dem Licht, das durch das Loch zurückläuft, trifft kein Maximum den Schirm. Schiebe die Scheibe näher an den Schirm."
      : `Die Rillen der Scheibe wirken als Gitter in Reflexion. Neben dem Loch siehst du ${orden === 1 ? "1 Ordnung" : `${orden} Ordnungen`} je Seite.`;
  }
  if (A.blende.art === "einzel") {
    return A.weiss
      ? "Einzelspalt im Weißlicht: Das Maximum in der Mitte ist weiß, die Ränder der Nebenmaxima sind farbig."
      : `Einzelspalt: In der Mitte liegt ein breites helles Maximum, daneben dunkle Minima und schwächere Nebenmaxima. Je schmaler der Spalt, desto breiter das Muster. Auf dem Schirm siehst du ${orden} Minima je Seite.`;
  }
  if (A.weiss) {
    return A.blende.art === "gitter"
      ? "Weißlicht am Gitter: In der Mitte ist das Maximum 0. Ordnung weiß, daneben liegen farbige Spektren. Rotes Licht wird stärker abgelenkt als blaues."
      : "Weißlicht am Mehrfachspalt: In der Mitte ist das Maximum weiß, daneben werden die Farben getrennt.";
  }
  const gitter = A.blende.art === "gitter";
  // „sichtbar“ ist hier eine Schwelle der Darstellung: heller als 0,2 % der Mitte
  const luecke = m.some((e, i) => i > 0 && e.k !== m[i - 1]!.k + 1);
  const weiterAussen = orden === 0 && marken({ ...zs, halb: K.schirmHalb }).length > 0;
  const sicht = weiterAussen ? "Im gezeigten Ausschnitt ist außer der Mitte kein Maximum zu sehen. Weiter außen liegen welche."
    : orden === 0 ? "Außer der Mitte ist auf dem Schirm kein Maximum zu sehen. Stelle den Schirm näher an die Blende oder wechsle das Gitter."
    : luecke ? `Hell sichtbar sind die Ordnungen ${laeufe(m.map((e) => e.k))} je Seite (heller als 0,2 % der Mitte).`
    : `Deutlich sichtbar ${orden === 1 ? "ist 1 Ordnung" : `sind ${orden} Ordnungen`} je Seite (heller als 0,2 % der Mitte).`;
  const grund = gitter ? "weil die Spalte ein Viertel so breit sind wie ihr Abstand" : "weil dort aus jedem einzelnen Spalt kein Licht in diese Richtung geht";
  const fehlt = fehlend.length > 0 ? ` ${ordnungsListe(fehlend)} ${fehlend.length > 1 ? "fehlen" : "fehlt"}, ${grund}${schwach.length > 0 ? ". Weitere Ordnungen sind zu schwach für die Darstellung" : ""}. Beim Zählen ${fehlend.length > 1 ? "zählen sie" : "zählt sie"} trotzdem mit.` : "";
  const zuschwach = fehlend.length === 0 && schwach.length > 0 ? " Weitere Ordnungen sind zu schwach für die Darstellung." : fehlend.length === 0 && gitter ? " Jede vierte Ordnung fehlt bei diesem Gitter, weil die Spalte ein Viertel so breit sind wie ihr Abstand." : "";
  const huelle = zs.kurve ? " Die gestrichelte Kurve zeigt diese Hülle." : "";
  const name = gitter ? "Gitter" : "Mehrfachspalt";
  if (A.struktur.N === 2) {
    return gitter
      ? `Gitter mit nur 2 beleuchteten Spalten: Es wirkt wie ein Doppelspalt mit breiten Maxima. ${sicht}${fehlt}${zuschwach}`
      : `Doppelspalt: Die Maxima werden zum Rand schwächer, weil jeder Spalt selbst beugt (Hülle des Einzelspalts).${huelle} ${sicht}${fehlt}${zuschwach}`;
  }
  if (A.struktur.N === 100) return `${name} mit 100 Spalten: Die Hauptmaxima sind sehr schmal und scharf, dazwischen ist es dunkel.${gitter ? "" : " Zum Rand werden sie schwächer, weil jeder Spalt selbst beugt."} ${sicht}${fehlt}${zuschwach}`;
  return `${name} mit ${A.struktur.N} Spalten: Zwischen zwei Hauptmaxima liegen ${A.struktur.N - 2} schwache Nebenmaxima, die Hauptmaxima werden schärfer.${gitter ? "" : " Zum Rand werden sie schwächer, weil jeder Spalt selbst beugt."} ${sicht}${fehlt}${zuschwach}`;
}

export const INTERFERENZ: SimDef = {
  id: "interferenz",
  titel: "Interferenz am Spalt und am Gitter",
  kuerzel: "S3",
  regler: INTERFERENZ_REGLER,
  spalten: INTERFERENZ_SPALTEN,
  ansichten: [{ id: "aufbau", name: "Aufbau" }, { id: "messblick", name: "Schirm" }, { id: "schema", name: "Draufsicht" }],
  auswertungen: [AUSW_SIN_K, AUSW_D_K, AUSW_SCHEIBE],
  auswertungGilt: (id, z) => (id === "scheibe-g") === (normalisiere(z).scheibe === 1),
  start: START,
  daten: {
    titel: "Gerätedaten anzeigen",
    absaetze: [
      "Blendenrad: Mehrfachspalte mit dem Spaltabstand $g = 0{,}25\\,\\mathsf{mm}$ und $g = 0{,}50\\,\\mathsf{mm}$ (Spaltbreite $b$ zur Wahl), Gitter mit 80, 300 und 600 Linien je Millimeter (Spaltbreite $b = \\frac{g}{4}$) und ein Einzelspalt. Das Gitter hat $g = \\frac{1\\,\\mathsf{mm}}{\\text{Linien je mm}}$.",
      "Der Schirm ist $1{,}0\\,\\mathsf{m}$ breit. Die Schiene im 3D-Bild ist nicht maßstäblich gezeichnet, die Zahlen stimmen.",
      "Hauptmaxima am Gitter und am Mehrfachspalt:",
      "$g \\cdot \\sin(\\alpha_{k}) = k \\cdot \\lambda$",
      "Beim Einzelspalt liegen die Minima bei:",
      "$b \\cdot \\sin(\\alpha_{k}) = k \\cdot \\lambda$",
      "Der Winkel folgt aus $\\tan(\\alpha_{k}) = \\frac{d_{k}}{a}$. Die Intensität ist das Produkt aus der Spaltfunktion des Einzelspalts (die gestrichelte Hülle im Schirmbild) und der Gitterfunktion. Beim Gitter ist die Spaltbreite fest: $b = \\frac{g}{4}$, deshalb fehlt dort jede vierte Ordnung.",
      "Silberscheibe: Sie ersetzt in einer Aufgabe das Blendenrad. Der Schirm steht dann auf der Seite des Lasers und hat ein Loch für den Strahl, $a$ ist der Abstand zwischen Schirm und Scheibe.",
    ],
  },
  normalisiere: (z) => normalisiere(z) as SimZustand,
  /** Blende und Lichtquelle sind keine Messgröße: Zeilen mit anderer Blende oder Lichtquelle gehören zu einem anderen Aufbau */
  aufbau(zs) {
    const z = normalisiere(zs);
    return `${z.scheibe ? "s" : z.blende}|${z.licht}${z.licht === 4 ? "|" + z.lambdaX : ""}`;
  },
  spaltenFuer(zs) {
    const z = normalisiere(zs);
    const einzel = aufbau(z).blende.art === "einzel";
    if (z.scheibe === 1) return SPALTEN_SCHEIBE;
    return z.ablesen > 0 ? (einzel ? SPALTEN_EINZEL_ABLESEN : SPALTEN_ABLESEN) : einzel ? SPALTEN_EINZEL : INTERFERENZ_SPALTEN;
  },
  messen(zs) {
    const z = normalisiere(zs);
    const A = aufbau(z);
    if (A.weiss) return { ok: false, grund: "Weißlicht besteht aus vielen Wellenlängen. Wähle einen Laser." };
    const k = naechsteMarke(z);
    if (k < 1) return { ok: false, grund: A.blende.art === "einzel" ? "Der Messpunkt steht auf keinem Minimum. Verschiebe ihn auf ein dunkles Minimum neben der Mitte." : "Der Messpunkt steht auf keinem Maximum. Verschiebe ihn auf ein helles Maximum neben der Mitte." };
    // Ablesen: k und d_k kommen vom Kind. Der Sollwert ist die wahre Lage des Maximums (ohne Rundung), k wird genau gezählt (Toleranz 0).
    // Die Zeile bleibt offen, bis das Kind abliest; deshalb muss der Messpunkt schon recht genau auf der Mitte stehen (sonst entstünde eine Zeile ohne Sinn). Die Meldung nennt keinen Abstand.
    if (z.ablesen > 0) {
      if (naechsteMarke(z, z.s, 10) < 1) return { ok: false, grund: `Der Messpunkt steht noch nicht genau auf der Mitte ${A.blende.art === "einzel" ? "eines dunklen Minimums" : "eines hellen Streifens"}. Ziehe ihn im Schirmbild dorthin oder rücke ihn mit den Knöpfen darunter, und übernimm dann den Messwert.` };
      const soll = ableseSoll(z);
      if (soll === null) return { ok: false, grund: "Der Messpunkt steht auf keinem Maximum." };
      return { ok: true, werte: { k: soll.k, d: soll.d, a: z.a, ...(z.scheibe === 1 ? { lam: A.lam1 } : { g: A.gMass }) } as Record<string, number>, ablesen: { k: { soll: soll.k, tol: 0 }, d: { soll: soll.d, tol: ableseToleranz(z) } } };
    }
    return { ok: true, werte: { k, d: abstandAblesen(z), a: z.a, g: A.gMass } };
  },
  /** Gleiche Ordnung, gleicher Schirmabstand und gleiche Strukturgröße im selben Aufbau: keine zweite Zeile */
  doppelt(zs, tab, m) {
    const z = normalisiere(zs);
    // Erst die offene Zeile ausfüllen: Die Lupe zeigt nur die aktuelle Stelle. (Offene Zeilen kommen hier mit dem genauen Sollwert an, eine Ablesung trifft ihn nie auf alle Stellen.)
    if (z.ablesen > 0 && tab.zeilen.some((r) => r.ablesen?.d && r.werte.d === r.ablesen.d.soll)) return "Deine letzte Zeile ist noch leer. Lies zuerst k und den Abstand ab oder lösche die Zeile.";
    const k = naechsteMarke(z);
    // Zeigt der Schirm je Seite nur eine Ordnung, ist die andere Seite die einzige weitere Messung (gleiche Zahlen): dann nichts abweisen
    if (k < 1 || ordnungen(z).marken.length < 2) return null;
    // Nur die unmittelbar vorige Zeile dieses Aufbaus zählt (versehentlich zweimal übernommen); die andere Schirmseite ist eine neue Messung
    const r = tab.zeilen[tab.zeilen.length - 1]?.werte;
    // Beim Ablesen steht in der Zeile, was das Kind abgelesen hat (bis zur Toleranz neben der wahren Lage): gleiche Ordnung und d_k bis auf 3 mm
    const gleich = r !== undefined && m !== undefined && (z.ablesen > 0
      ? ["k", "a", z.scheibe === 1 ? "lam" : "g"].every((id) => r[id] === m[id]) && Math.abs(r.d! - m.d!) <= 0.003
      : ["k", "d", "a", "g"].every((id) => r[id] === m[id]));
    return gleich ? `Die ${k}. Ordnung hast du gerade schon gemessen. Verschiebe den Messpunkt auf eine andere Ordnung oder ändere den Abstand a.` : null;
  },
  kennzahlen: (zs) => kennzahlen(normalisiere(zs)),
  status: (zs) => statusText(normalisiere(zs)),
};
