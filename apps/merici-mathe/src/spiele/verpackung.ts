// „Verpackungs-Designer“ (Kl. 10, Kap. 5 Körperberechnungen): Zu einem Auftrag („Dose für 330 ml“) stellt das Kind mit zwei
// Reglern die Maße ein, rechnet Volumen und Oberfläche SELBST aus und tippt beide Werte ein. Die App prüft die Rechnung und
// das Volumen gegenüber dem Auftrag. Schlanke Fassung ohne drehbares 3D (Vorderansicht). Rein rechnerisch, testbar.
// Richtungshinweise zu den Maßen gibt es nicht. Das Optimum (nur Dose und Karton) erscheint erst nach dem Erfolg als Bonus.
export type Form = "zylinder" | "quader" | "eimer" | "kegel" | "pyramide" | "kapsel" | "silo" | "eistuete";
export type VerpackungStufe = 1 | 2 | 3;

export const VP_RUNDEN = 3;
export const VP_FEHLER = 5;
/** Das gebaute Volumen darf um höchstens so viel vom Auftrag abweichen */
export const V_TOLERANZ = 0.05;
/** Die eingetippten Werte dürfen um höchstens so viel von der richtigen Rechnung abweichen */
export const EINGABE_TOLERANZ = 0.02;

export interface Regler { name: string; kurz: string; min: number; max: number; start: number }
export interface FormInfo {
  form: Form;
  titel: string;
  p1: Regler;
  p2: Regler;
  /** Welche Flächen zur Oberfläche zählen (Nudge, ohne Zahlen) */
  flaechen: string;
  /** Hinweis zur Bedeutung der Maße (z. B. s) */
  maße?: string;
}

export const FORMEN: Record<Form, FormInfo> = {
  zylinder: { form: "zylinder", titel: "eine Dose", p1: { name: "Radius", kurz: "r", min: 1, max: 12, start: 6 }, p2: { name: "Höhe", kurz: "h", min: 1, max: 30, start: 10 }, flaechen: "Boden, Deckel und Mantel" },
  quader: { form: "quader", titel: "einen Karton", p1: { name: "Seite des Bodens", kurz: "a", min: 2, max: 20, start: 8 }, p2: { name: "Höhe", kurz: "h", min: 1, max: 40, start: 10 }, flaechen: "Boden, Deckel und vier Seitenflächen" },
  eimer: { form: "eimer", titel: "einen Eimer", p1: { name: "Radius", kurz: "r", min: 2, max: 15, start: 8 }, p2: { name: "Höhe", kurz: "h", min: 2, max: 30, start: 12 }, flaechen: "Boden und Mantel, oben ist er offen" },
  kegel: { form: "kegel", titel: "eine Spitztüte", p1: { name: "Radius", kurz: "r", min: 1, max: 12, start: 4 }, p2: { name: "Höhe", kurz: "h", min: 1, max: 30, start: 6 }, flaechen: "Boden und Mantel", maße: "s ist die Mantellinie, die schräge Seite der Tüte." },
  pyramide: { form: "pyramide", titel: "eine Geschenkpackung", p1: { name: "Seite des Bodens", kurz: "a", min: 2, max: 20, start: 6 }, p2: { name: "Höhe", kurz: "h", min: 1, max: 30, start: 8 }, flaechen: "Boden und vier gleiche Dreiecke", maße: "s ist die Höhe eines Dreiecks der Seitenfläche." },
  kapsel: { form: "kapsel", titel: "eine Trinkflasche", p1: { name: "Radius", kurz: "r", min: 1, max: 10, start: 3 }, p2: { name: "Höhe des Zylinders", kurz: "h", min: 1, max: 25, start: 5 }, flaechen: "Boden, Zylindermantel und die Halbkugel (die Hälfte der Kugeloberfläche)" },
  silo: { form: "silo", titel: "eine Keksdose", p1: { name: "Radius", kurz: "r", min: 1, max: 10, start: 4 }, p2: { name: "Höhe des Zylinders", kurz: "h", min: 1, max: 25, start: 6 }, flaechen: "Boden, Zylindermantel und Kegelmantel (Deckel)", maße: "Der Deckel ist ein Kegel mit der Höhe r. s ist seine Mantellinie." },
  eistuete: { form: "eistuete", titel: "eine Eistüte", p1: { name: "Radius", kurz: "r", min: 1, max: 8, start: 3 }, p2: { name: "Höhe des Kegels", kurz: "h", min: 2, max: 20, start: 8 }, flaechen: "Kegelmantel und die Halbkugel (die Hälfte der Kugeloberfläche)", maße: "s ist die Mantellinie der Waffel." },
};

export const rund = (x: number, st = 10) => Math.round(x * st) / st;
const PI = Math.PI;
/** Mantellinie bzw. Seitenhöhe (für Kegel, Eistüte, Pyramide, Silodach) */
export function mantel(form: Form, p1: number, p2: number): number {
  if (form === "pyramide") return Math.sqrt(p2 * p2 + (p1 * p1) / 4);
  if (form === "silo") return p1 * Math.SQRT2;
  return Math.sqrt(p1 * p1 + p2 * p2);
}

export function volumen(form: Form, a: number, h: number): number {
  switch (form) {
    case "zylinder": case "eimer": return PI * a * a * h;
    case "quader": return a * a * h;
    case "kegel": return (PI * a * a * h) / 3;
    case "pyramide": return (a * a * h) / 3;
    case "kapsel": return PI * a * a * h + (2 * PI * a ** 3) / 3;
    case "silo": return PI * a * a * h + (PI * a ** 3) / 3;
    case "eistuete": return (PI * a * a * h) / 3 + (2 * PI * a ** 3) / 3;
  }
}

/** Teilflächen der Oberfläche (zum Prüfen typischer Fehler: eine Fläche fehlt oder ist zu viel) */
export function teile(form: Form, a: number, h: number): number[] {
  const s = mantel(form, a, h);
  switch (form) {
    case "zylinder": return [PI * a * a, PI * a * a, 2 * PI * a * h];
    case "quader": return [a * a, a * a, 4 * a * h];
    case "eimer": return [PI * a * a, 2 * PI * a * h];
    case "kegel": return [PI * a * a, PI * a * s];
    case "pyramide": return [a * a, 2 * a * s];
    case "kapsel": return [PI * a * a, 2 * PI * a * h, 2 * PI * a * a];
    case "silo": return [PI * a * a, 2 * PI * a * h, PI * a * s];
    case "eistuete": return [PI * a * s, 2 * PI * a * a];
  }
}
export const oberflaeche = (form: Form, a: number, h: number) => teile(form, a, h).reduce((x, y) => x + y, 0);

export interface VerpackungRunde { stufe: VerpackungStufe; form: Form; v: number }

const POOL: Record<VerpackungStufe, { form: Form; v: number[] }[]> = {
  1: [{ form: "zylinder", v: [250, 330, 500, 750, 1000] }, { form: "quader", v: [500, 750, 1000] }, { form: "eimer", v: [2000, 3000, 5000] }],
  2: [{ form: "kegel", v: [200, 300, 500] }, { form: "pyramide", v: [200, 400, 600] }, { form: "zylinder", v: [450, 650, 850] }],
  3: [{ form: "kapsel", v: [400, 800, 1200] }, { form: "silo", v: [600, 1000, 1500] }, { form: "eistuete", v: [120, 180, 250] }],
};

export function verpackungRunden(stufe: VerpackungStufe, rnd: () => number = Math.random): VerpackungRunde[] {
  const wahl = <T,>(xs: readonly T[]) => xs[Math.floor(rnd() * xs.length)];
  return [...POOL[stufe]].sort(() => rnd() - 0.5).map((p) => ({ stufe, form: p.form, v: wahl(p.v) }));
}

export interface VerpackungErgebnis {
  /** richtig gerechnete Werte für die eingestellten Maße */
  v: number;
  o: number;
  vRichtig: boolean;
  oRichtig: boolean;
  /** Volumen des gebauten Körpers liegt im Rahmen des Auftrags */
  imAuftrag: boolean;
  ok: boolean;
}

const nah = (eingabe: number, soll: number, tol = EINGABE_TOLERANZ) => Math.abs(eingabe - soll) <= tol * soll;

export function bewerte(r: VerpackungRunde, a: number, h: number, vEin: number, oEin: number): VerpackungErgebnis {
  const v = volumen(r.form, a, h), o = oberflaeche(r.form, a, h);
  const vRichtig = nah(vEin, v), oRichtig = nah(oEin, o);
  const imAuftrag = Math.abs(v / r.v - 1) <= V_TOLERANZ;
  return { v, o, vRichtig, oRichtig, imAuftrag, ok: vRichtig && oRichtig && imAuftrag };
}

const z0 = (x: number) => String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

/** Rückmeldung nach dem Abgeben (ohne Lösung und ohne Richtung für die Maße) */
export function verpackungHinweis(r: VerpackungRunde, e: VerpackungErgebnis, a: number, h: number, vEin: number, oEin: number): string {
  const f = FORMEN[r.form];
  if (!e.vRichtig) {
    const q = vEin / e.v;
    if (Math.abs(q - 1000) < 100 || Math.abs(q - 0.001) < 0.0001) return "Achte auf die Einheit. 1 ml sind 1 cm³, 1 Liter sind 1 000 cm³.";
    if (r.form !== "quader" && (Math.abs(q - 4) < 0.2 || Math.abs(q - 0.25) < 0.02)) return "Dein Volumen ist etwa viermal so groß oder so klein wie gerechnet. Hast du den Durchmesser statt des Radius eingesetzt oder umgekehrt?";
    if ((r.form === "kegel" || r.form === "pyramide") && Math.abs(q - 3) < 0.15) return "Spitze Körper fassen nur einen Teil des Zylinders oder Quaders mit gleicher Grundfläche und Höhe. Fehlt in deiner Formel ein Faktor?";
    if (r.stufe === 3) return "Dein Volumen stimmt noch nicht. Rechne die beiden Teilkörper getrennt aus und addiere dann.";
    return `Dein Volumen passt nicht zu den Maßen. Du hast ${f.p1.kurz} = ${rz(a)} cm und ${f.p2.kurz} = ${rz(h)} cm. Prüfe die Formel und rechne noch einmal.`;
  }
  if (!e.oRichtig) {
    const t = teile(r.form, a, h);
    for (let i = 0; i < t.length; i++) {
      if (nah(oEin, e.o - t[i])) return "Dir fehlt eine Fläche. Gehe den Körper Fläche für Fläche durch: " + f.flaechen + ".";
      if (nah(oEin, e.o + t[i])) return "Du zählst eine Fläche zu viel oder doppelt. Gehe den Körper Fläche für Fläche durch: " + f.flaechen + ".";
    }
    if (r.form === "kegel" || r.form === "eistuete" || r.form === "silo" || r.form === "pyramide") {
      return `Deine Oberfläche stimmt noch nicht. Im Mantel steckt die schräge Länge s, nicht die Höhe. Berechne s mit dem Satz des Pythagoras. Dann die Flächen: ${f.flaechen}.`;
    }
    return "Deine Oberfläche stimmt noch nicht. Zähle diese Flächen: " + f.flaechen + ". Rechne jede einzeln und addiere.";
  }
  // Rechnung stimmt, aber der Körper passt nicht zum Auftrag
  return `Deine Rechnung stimmt. Aber dein Körper fasst ${z0(vEin)} ml. Der Auftrag sind ${z0(r.v)} ml, erlaubt sind ${Math.round(V_TOLERANZ * 100)} % Abweichung. Ändere die Maße. Das kostet kein Herz.`;
}
const rz = (x: number) => String(Math.round(x * 10) / 10).replace(".", ",");

/** Bonus nach dem Erfolg: Vergleich mit der materialsparendsten Form (nur Dose und Karton) */
export function verpackungBonus(r: VerpackungRunde, e: VerpackungErgebnis): string {
  let opt: number | null = null, was = "";
  if (r.form === "zylinder") { const rr = Math.cbrt(e.v / (2 * PI)); opt = 6 * PI * rr * rr; was = "eine Dose mit h = 2 · r"; }
  if (r.form === "quader") { const a = Math.cbrt(e.v); opt = 6 * a * a; was = "ein Würfel"; }
  if (opt == null) return `Deine Oberfläche: ${z0(e.o)} cm².`;
  if (e.o <= opt * 1.01) return `Bonus: Besser geht es kaum. ${was[0].toUpperCase()}${was.slice(1)} hätte ${z0(opt)} cm², du hast ${z0(e.o)} cm².`;
  return `Bonus: Mit gleichem Volumen hätte ${was} nur ${z0(opt)} cm² Oberfläche. Du hast ${z0(e.o)} cm². Geht es noch sparsamer?`;
}

export function verpackungLob(r: VerpackungRunde, e: VerpackungErgebnis): string {
  return `Auftrag erfüllt. Volumen ${z0(e.v)} ml, Oberfläche ${z0(e.o)} cm². ${verpackungBonus(r, e)}`;
}

/** Kleinste Oberfläche, mit der sich das Volumen v in dieser Form (mit den Reglergrenzen) bauen lässt. */
export function sparsamste(form: Form, v: number): number {
  const f = FORMEN[form];
  let best = Infinity;
  for (let a = f.p1.min; a <= f.p1.max + 1e-9; a += 0.05) {
    // das Volumen wächst linear mit der Höhe
    const v0 = volumen(form, a, 0);
    const h = (v - v0) / (volumen(form, a, 1) - v0);
    if (h < f.p2.min - 1e-9 || h > f.p2.max + 1e-9) continue;
    best = Math.min(best, oberflaeche(form, a, h));
  }
  return best;
}

/** Sterne für den Materialverbrauch: 3 = fast nicht mehr zu sparen (höchstens 5 % über dem Bestwert), 2 = höchstens 20 % darüber */
export function materialSterne(o: number, best: number): 1 | 2 | 3 {
  if (!Number.isFinite(best) || o <= best * 1.05) return 3;
  return o <= best * 1.2 ? 2 : 1;
}
