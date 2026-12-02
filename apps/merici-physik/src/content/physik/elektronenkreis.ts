// Stromkreis im Elektronenmodell (Format „elektronenkreis“, Klasse 7): Aufbau der Zeichnung (Leitungsstücke, Bauteile, Wege der Elektronen und der
// Energiepakete), Prüfung der Lücke (gap: "elektronenkreis"), Leer- und Lösungseingabe, Text für Lehrkraft und Protokoll.
// Physik (Modell Jahrgang 7): In Metallen sind Elektronen frei beweglich. Schließt man den Schalter, setzen sich alle Elektronen gleichzeitig in Bewegung,
// vom Minuspol durch den Kreis zum Pluspol; es entstehen keine neuen und keines verschwindet. Die technische Stromrichtung ist umgekehrt festgelegt.
// Der Energiestrom geht von der Batterie zum Verbraucher: Die Elektronen nehmen in der Batterie Energie auf und geben sie im Verbraucher ab.
// Auf dem Weg hinter dem letzten Verbraucher zurück zur Batterie wird keine Energie mehr übertragen.
// Gerechnet wird nur mit Ids der Leitungsstücke, nie mit Pixeln; die Zeichnung (Zahlen in Pixeln) steht nur in kreisAufbau().
import type { ElektronenkreisContent, ElektronenkreisGap, ElektronenkreisSzene, GapInput, GapVerdict } from "../types";

type EkInput = Extract<GapInput, { kind: "elektronenkreis" }>;
export type Pt = [number, number];
export type Art = ElektronenkreisGap["art"];

export const EK_W = 640;
export const EK_H = 350;
const X0 = 80, TOP = 80, BOT = 270, MID = 175, BP = 125, BM = 225, XR = 490, R = 28;

/** Leitungsstück zwischen zwei Bauteilen. pfad folgt der technischen Stromrichtung (vom Pluspol weg). */
export interface Stueck {
  id: string;
  name: string;
  pfad: Pt[];
  /** Antippstelle: Mitte und Richtung der technischen Stromrichtung dort (Grad, 0 = nach rechts, 90 = nach unten) */
  marker: { x: number; y: number; w: number };
  /** true: hier wird Energie von der Batterie zum Verbraucher übertragen, false: kein Energiestrom, null: das Stück ist ein Verbraucher selbst (offen) */
  e: boolean | null;
  /** liegt in Richtung der Elektronen hinter dem ersten Verbraucher */
  hinter: boolean;
}

export type BauteilTyp = "batterie" | "schalter" | "strommesser" | "lampe" | "motor" | "led";
export interface Bauteil {
  id: string;
  typ: BauteilTyp;
  x: number;
  y: number;
  /** Ausrichtung der Leitung durch das Bauteil: h = waagerecht, v = senkrecht */
  lage: "h" | "v";
  /** Richtung der technischen Stromrichtung im Bauteil (Grad, 0 = rechts, 90 = unten); nur für Verbraucher */
  w: number;
  /** Beschriftung (Mitte oder Anfang des Textes) */
  label?: { text: string; x: number; y: number; anker: "middle" | "start" };
  /** Richtung (Grad), in die die abgegebene Energie weggeht */
  ausen?: number;
}

/** Abschnitt des Weges der Elektronen; f = Geschwindigkeitsfaktor (im unverzweigten Teil eines Parallelkreises doppelt so schnell wie im Zweig) */
export interface Abschnitt { pfad: Pt[]; f: number; batterie?: boolean; /** Id des Leitungsstücks, aus dem der Abschnitt stammt (Verbindungen über Bauteile haben keine) */ id?: string }

export interface Aufbau {
  layout: "einfach" | "reihe" | "parallel";
  stuecke: Stueck[];
  bauteile: Bauteil[];
  /** Drahtstücke ohne eigenes Leitungsstück (Platz des Strommessers, wenn keiner da ist) */
  bruecken: Pt[][];
  /** Weg der Elektronen je Klasse (Parallelkreis: zwei Klassen, abwechselnd) */
  wege: Abschnitt[][];
  /** Wege der Energiepakete von der Batterie zu je einem Verbraucher (Klasse = Index) */
  bahnen: Pt[][];
  /** Punkte (Verzweigungen) */
  knoten: Pt[];
  batterie: { x: number; plus: Pt; minus: Pt };
  /** Id des Leitungsstücks durch den ersten Verbraucher auf dem Weg der Elektronen */
  verbraucherId: string;
  /** die LED sperrt (Pole vertauscht): nichts bewegt sich */
  sperrt: boolean;
  /** Drehsinn des Motors: 1 rechtsherum, −1 linksherum */
  dreh: 1 | -1;
}

const spiegelPt = (p: Pt, m: boolean): Pt => (m ? [p[0], EK_H - p[1]] : p);
const rev = (p: Pt[]) => [...p].reverse();

/** Versatz einer Linie um d nach rechts (in Laufrichtung, Bildschirmkoordinaten), Ecken mit Gehrung */
export function versatz(pfad: Pt[], d: number): Pt[] {
  const n = (a: Pt, b: Pt): Pt => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; };
  return pfad.map((p, i) => {
    const n1 = i > 0 ? n(pfad[i - 1]!, p) : null, n2 = i < pfad.length - 1 ? n(p, pfad[i + 1]!) : null;
    if (n1 && n2) { const k = d / (1 + n1[0] * n2[0] + n1[1] * n2[1]); return [p[0] + (n1[0] + n2[0]) * k, p[1] + (n1[1] + n2[1]) * k] as Pt; }
    const m = (n1 ?? n2)!;
    return [p[0] + m[0] * d, p[1] + m[1] * d] as Pt;
  });
}

export const laenge = (pfad: Pt[]) => pfad.reduce((s, p, i) => (i === 0 ? 0 : s + Math.hypot(p[0] - pfad[i - 1]![0], p[1] - pfad[i - 1]![1])), 0);

/** Punkt auf dem Pfad nach der Strecke d (am Ende festgehalten) */
export function punktAufPfad(pfad: Pt[], d: number): Pt {
  let rest = Math.max(0, d);
  for (let i = 1; i < pfad.length; i++) {
    const a = pfad[i - 1]!, b = pfad[i]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (rest <= l || i === pfad.length - 1) { const t = l === 0 ? 0 : Math.min(1, rest / l); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
    rest -= l;
  }
  return pfad[0]!;
}

/** Dauer des Umlaufs (in Pixeln bei Faktor 1) und Anfangsstrecken der Abschnitte */
export function umlauf(weg: Abschnitt[]): { T: number; start: number[]; dauer: number[] } {
  const dauer = weg.map((a) => laenge(a.pfad) / a.f);
  const start: number[] = [];
  let sum = 0;
  for (const d of dauer) { start.push(sum); sum += d; }
  return { T: sum, start, dauer };
}

/** Ort eines Elektrons zur Umlaufzeit u (0 bis T) und Index des Abschnitts */
export function elektronOrt(weg: Abschnitt[], info: ReturnType<typeof umlauf>, u: number): { p: Pt; i: number } {
  const x = ((u % info.T) + info.T) % info.T;
  let i = weg.length - 1;
  for (let k = 0; k < weg.length; k++) if (x < info.start[k]! + info.dauer[k]!) { i = k; break; }
  return { p: punktAufPfad(weg[i]!.pfad, (x - info.start[i]!) * weg[i]!.f), i };
}

/** Zahl der Elektronen im Bild (gerade, etwa alle 30 Pixel eines) */
export function elektronenZahl(weg: Abschnitt[]): number {
  const L = weg.reduce((s, a) => s + laenge(a.pfad), 0);
  return Math.max(8, 2 * Math.round(L / 60));
}

/** Zeichnung des Kreises: Leitungsstücke, Bauteile, Wege. Alle Zahlen in Pixeln der Zeichenfläche EK_W x EK_H. */
export function kreisAufbau(szene: ElektronenkreisSzene = {}): Aufbau {
  const layout = szene.zweite ?? "einfach";
  const last = szene.last ?? "lampe";
  const spiegel = szene.polung === "vertauscht";
  const mitA = !!szene.strommesser;
  const lastName = last === "motor" ? "Motor" : last === "led" ? "LED" : "Lampe";
  const pt = (x: number, y: number): Pt => [x, y];
  const stuecke: Stueck[] = [];
  const bauteile: Bauteil[] = [];
  const bruecken: Pt[][] = [];
  const knoten: Pt[] = [];
  const wege: Abschnitt[][] = [];
  const routen: string[][] = [];
  const bahnen: Pt[][] = [];
  const stueck = (id: string, name: string, pfad: Pt[], mx: number, my: number, w: number, e: boolean | null, hinter: boolean) => stuecke.push({ id, name, pfad, marker: { x: mx, y: my, w }, e, hinter });
  const byId = (id: string) => stuecke.find((s) => s.id === id)!;
  const verbraucher = (id: string, x: number, y: number, lage: "h" | "v", w: number, ausen: number, label?: Bauteil["label"]) => bauteile.push({ id, typ: last, x, y, lage, w, ausen, ...(label ? { label } : {}) });
  const schalter = (x: number) => bauteile.push({ id: "schalter", typ: "schalter", x, y: TOP, lage: "h", w: 0, label: { text: "Schalter", x, y: TOP - 38, anker: "middle" } });
  const messer = (x: number, labelY = BOT - 38) => { if (mitA) bauteile.push({ id: "strommesser", typ: "strommesser", x, y: BOT, lage: "h", w: 180, label: { text: "Strommesser", x, y: labelY, anker: "middle" } }); };

  if (layout === "einfach") {
    stueck("o1", "die Leitung zwischen Pluspol und Schalter", [pt(X0, BP), pt(X0, TOP), pt(200, TOP)], 125, TOP, 0, false, true);
    stueck("o2", "die Leitung zwischen Schalter und Verbraucher", [pt(260, TOP), pt(XR, TOP), pt(XR, MID - R)], 375, TOP, 0, false, true);
    stueck("l1", "der Weg durch den Verbraucher", [pt(XR, MID - R), pt(XR, MID + R)], XR - 56, MID, 90, null, false);
    stueck("u1", mitA ? "die Leitung unten rechts bis zum Strommesser" : "die Leitung unten rechts", [pt(XR, MID + R), pt(XR, BOT), pt(300, BOT)], 395, BOT, 180, true, false);
    stueck("u2", mitA ? "die Leitung zwischen Strommesser und Minuspol" : "die Leitung unten links bis zum Minuspol", [pt(240, BOT), pt(X0, BOT), pt(X0, BM)], 160, BOT, 180, true, false);
    schalter(230);
    messer(270);
    if (!mitA) bruecken.push([pt(300, BOT), pt(240, BOT)]);
    verbraucher("v1", XR, MID, "v", 90, 0, { text: lastName, x: XR - 50, y: MID + 56, anker: "middle" });
    const route = ["u2", "u1", "l1", "o2", "o1"];
    routen.push(route);
    wege.push(route.map((id) => ({ pfad: rev(byId(id).pfad), f: 1, id })));
  } else if (layout === "reihe") {
    stueck("o1", "die Leitung zwischen Pluspol und Schalter", [pt(X0, BP), pt(X0, TOP), pt(170, TOP)], 125, TOP, 0, false, true);
    stueck("o2", "die Leitung zwischen Schalter und erstem Verbraucher", [pt(230, TOP), pt(342, TOP)], 286, TOP, 0, false, true);
    stueck("l2", "der Weg durch den oberen Verbraucher", [pt(342, TOP), pt(398, TOP)], 370, TOP - 52, 0, null, true);
    stueck("o3", "die Leitung zwischen den beiden Verbrauchern", [pt(398, TOP), pt(XR, TOP), pt(XR, MID - R)], 444, TOP, 0, true, true);
    stueck("l1", "der Weg durch den rechten Verbraucher", [pt(XR, MID - R), pt(XR, MID + R)], XR - 56, MID, 90, null, false);
    stueck("u1", mitA ? "die Leitung unten rechts bis zum Strommesser" : "die Leitung unten rechts", [pt(XR, MID + R), pt(XR, BOT), pt(300, BOT)], 395, BOT, 180, true, false);
    stueck("u2", mitA ? "die Leitung zwischen Strommesser und Minuspol" : "die Leitung unten links bis zum Minuspol", [pt(240, BOT), pt(X0, BOT), pt(X0, BM)], 160, BOT, 180, true, false);
    schalter(200);
    messer(270);
    if (!mitA) bruecken.push([pt(300, BOT), pt(240, BOT)]);
    verbraucher("v1", XR, MID, "v", 90, 0, { text: `${lastName} 2`, x: XR - 50, y: MID + 56, anker: "middle" });
    verbraucher("v2", 370, TOP, "h", 0, 90, { text: `${lastName} 1`, x: 370, y: TOP + 58, anker: "middle" });
    const route = ["u2", "u1", "l1", "o3", "l2", "o2", "o1"];
    routen.push(route);
    wege.push(route.map((id) => ({ pfad: rev(byId(id).pfad), f: 1, id })));
  } else {
    stueck("o1", "die Leitung zwischen Pluspol und Schalter", [pt(X0, BP), pt(X0, TOP), pt(170, TOP)], 125, TOP, 0, false, true);
    stueck("o2", "die Leitung zwischen Schalter und Verzweigung", [pt(230, TOP), pt(360, TOP), pt(360, 120)], 268, TOP, 0, false, true);
    stueck("ta", "die Leitung oben zum linken Verbraucher", [pt(360, 120), pt(250, 120), pt(250, MID - R)], 305, 120, 180, false, true);
    stueck("la", "der Weg durch den linken Verbraucher", [pt(250, MID - R), pt(250, MID + R)], 194, MID, 90, null, false);
    stueck("ba", "die Leitung unter dem linken Verbraucher", [pt(250, MID + R), pt(250, 230), pt(360, 230)], 305, 230, 0, true, false);
    stueck("tb", "die Leitung oben zum rechten Verbraucher", [pt(360, 120), pt(470, 120), pt(470, MID - R)], 415, 120, 0, false, true);
    stueck("lb", "der Weg durch den rechten Verbraucher", [pt(470, MID - R), pt(470, MID + R)], 526, MID, 90, null, false);
    stueck("bb", "die Leitung unter dem rechten Verbraucher", [pt(470, MID + R), pt(470, 230), pt(360, 230)], 415, 230, 180, true, false);
    stueck("u1", mitA ? "die Leitung zwischen Verzweigung und Strommesser" : "die Leitung unten, wo sich die Zweige wieder treffen", [pt(360, 230), pt(360, BOT), pt(200, BOT)], 330, BOT, 180, true, false);
    stueck("u2", mitA ? "die Leitung zwischen Strommesser und Minuspol" : "die Leitung unten links bis zum Minuspol", [pt(140, BOT), pt(X0, BOT), pt(X0, BM)], 110, BOT, 180, true, false);
    schalter(200);
    messer(170, BOT + 52);
    if (!mitA) bruecken.push([pt(200, BOT), pt(140, BOT)]);
    knoten.push(pt(360, 120), pt(360, 230));
    verbraucher("v1", 250, MID, "v", 90, 180, { text: `${lastName} 1`, x: 195, y: MID + 56, anker: "middle" });
    verbraucher("v2", 470, MID, "v", 90, 0, { text: `${lastName} 2`, x: 525, y: MID + 56, anker: "middle" });
    const ast = (ear: "a" | "b") => ["u2", "u1", `b${ear}`, `l${ear}`, `t${ear}`, "o2", "o1"];
    for (const ear of ["a", "b"] as const) routen.push(ast(ear));
    for (const ear of ["a", "b"] as const) wege.push(ast(ear).map((id) => ({ pfad: rev(byId(id).pfad), f: id === "u2" || id === "u1" || id === "o2" || id === "o1" ? 2 : 1, id })));
  }

  // Wege der Elektronen: Abschnitte zu einem geschlossenen Umlauf (Verbindungen über Schalter und Strommesser, dann durch die Batterie vom Plus- zum Minuspol)
  const faktorBatt = layout === "parallel" ? 2 : 1;
  const geschlossen = wege.map((weg) => {
    const out: Abschnitt[] = [];
    weg.forEach((a, i) => {
      if (i > 0) { const von = weg[i - 1]!.pfad.at(-1)!, nach = a.pfad[0]!; if (Math.hypot(von[0] - nach[0], von[1] - nach[1]) > 0.5) out.push({ pfad: [von, nach], f: a.f }); }
      out.push(a);
    });
    out.push({ pfad: [out.at(-1)!.pfad.at(-1)!, pt(X0, BM)], f: faktorBatt, batterie: true });
    return out;
  });

  // Bahnen der Energiepakete: Weg der Elektronen von der Batterie bis zum Eingang je eines Verbrauchers, nach außen versetzt
  const bahn = (klasse: number, verb: string, d: number): Pt[] => {
    const ids = routen[klasse]!;
    const alle: Pt[] = [];
    for (const id of ids.slice(0, ids.indexOf(verb))) alle.push(...rev(byId(id).pfad));
    alle.push(byId(verb).pfad.at(-1)!);
    return versatz(alle.filter((p, i) => i === 0 || Math.hypot(p[0] - alle[i - 1]![0], p[1] - alle[i - 1]![1]) > 0.5), d);
  };
  if (layout === "einfach") bahnen.push(bahn(0, "l1", 14));
  else if (layout === "reihe") { bahnen.push(bahn(0, "l1", 14)); bahnen.push(bahn(0, "l2", 38)); }
  else { bahnen.push(bahn(0, "la", 14)); bahnen.push(bahn(1, "lb", 14)); }

  const m = spiegel;
  const sp = (p: Pt) => spiegelPt(p, m);
  const spw = (w: number) => (m ? (360 - w) % 360 : w);
  return {
    layout,
    stuecke: stuecke.map((s) => ({ ...s, pfad: s.pfad.map(sp), marker: { x: s.marker.x, y: m ? EK_H - s.marker.y : s.marker.y, w: spw(s.marker.w) } })),
    bauteile: bauteile.map((b) => ({ ...b, y: m ? EK_H - b.y : b.y, w: b.typ === "led" && m ? (spw(b.w) + 180) % 360 : spw(b.w), ...(b.ausen !== undefined ? { ausen: spw(b.ausen) } : {}), ...(b.label ? { label: { ...b.label, y: m ? EK_H - b.label.y : b.label.y } } : {}) })),
    bruecken: bruecken.map((p) => p.map(sp)),
    wege: geschlossen.map((w) => w.map((a) => ({ ...a, pfad: a.pfad.map(sp) }))),
    bahnen: bahnen.map((p) => p.map(sp)),
    knoten: knoten.map(sp),
    batterie: { x: X0, plus: sp(pt(X0, BP)), minus: sp(pt(X0, BM)) },
    verbraucherId: routen[0]!.find((id) => byId(id).e === null)!,
    sperrt: last === "led" && m,
    dreh: m ? -1 : 1,
  };
}

/** Ids aller Leitungsstücke eines Aufbaus (ohne die Wege durch Verbraucher), Standard für die markierten Stellen */
export const standardStellen = (szene?: ElektronenkreisSzene): string[] => kreisAufbau(szene).stuecke.filter((s) => s.e !== null).map((s) => s.id);
export const stellenVon = (gap: ElektronenkreisGap): string[] => gap.stellen ?? standardStellen(gap.szene);

/** Gewünschter Pfeil an einem Stück: 0 keiner, 1 in technischer Stromrichtung, 2 entgegen (Elektronen, Energie) */
export function wunschFuer(art: Art, s: Stueck): 0 | 1 | 2 {
  if (art === "technisch") return 1;
  if (art === "elektronen") return 2;
  return s.e ? 2 : 0;
}

/** Fehler im Aufbau einer Lücke (null = in Ordnung), für Selbsttests und Werkstatt */
export function elektronenkreisAufbauFehler(gap: ElektronenkreisGap): string | null {
  const szene = gap.szene ?? {};
  const aufbau = kreisAufbau(szene);
  if (aufbau.sperrt && szene.zweite === "parallel") return "LED mit vertauschten Polen im Parallelkreis wird nicht unterstützt";
  const ids = stellenVon(gap);
  if (ids.length < 2 || ids.length > 12) return "zu wenige oder zu viele markierte Stellen";
  if (new Set(ids).size !== ids.length) return "Stelle doppelt markiert";
  for (const id of ids) {
    const s = aufbau.stuecke.find((x) => x.id === id);
    if (!s) return `Stelle „${id}“ gibt es in diesem Aufbau nicht`;
    if (gap.art === "energie" && s.e === null) return `Stelle „${id}“ liegt im Verbraucher und passt nicht zum Energiestrom`;
  }
  if (gap.art === "energie" && !ids.some((id) => aufbau.stuecke.find((x) => x.id === id)!.e)) return "keine Stelle mit Energiestrom markiert";
  if (gap.art === "energie" && !ids.some((id) => !aufbau.stuecke.find((x) => x.id === id)!.e)) return "keine Stelle ohne Energiestrom markiert";
  return null;
}

export const elektronenkreisLeer = (gap: ElektronenkreisGap): EkInput => ({ kind: "elektronenkreis", pfeile: stellenVon(gap).map(() => 0) });

/** eine Lösung: an jeder Stelle der gewünschte Pfeil */
export function elektronenkreisSolution(gap: ElektronenkreisGap): EkInput {
  const aufbau = kreisAufbau(gap.szene);
  return { kind: "elektronenkreis", pfeile: stellenVon(gap).map((id) => wunschFuer(gap.art, aufbau.stuecke.find((s) => s.id === id)!)) };
}

const fehler = (message: string, d: { code: string; tag: string }): GapVerdict => ({ status: "error", message, ...d });

export function checkElektronenkreisGap(gap: ElektronenkreisGap, input: EkInput): GapVerdict {
  const aufbau = kreisAufbau(gap.szene);
  const ids = stellenVon(gap);
  const st = ids.map((id) => aufbau.stuecke.find((s) => s.id === id)!);
  const want = st.map((s) => wunschFuer(gap.art, s));
  const got = ids.map((_, i) => input.pfeile[i] ?? 0);
  if (got.every((g) => g === 0)) return { status: "empty" };
  const idx = (f: (i: number) => boolean) => ids.map((_, i) => i).filter(f);

  if (gap.art === "energie") {
    if (idx((i) => want[i] === 0 && got[i] !== 0).length) {
      return fehler("Die Energie kreist nicht zurück zur Batterie. Sie wird von der Batterie zum Verbraucher übertragen und dort an die Umgebung abgegeben. Hinter dem Verbraucher tragen die Elektronen keine Energie mehr, deshalb gibt es an diesem Leitungsstück keinen Energiepfeil.", { code: "elektronenkreis.energie-zurueck", tag: "Energie kreist zurück" });
    }
    if (idx((i) => want[i] === 2 && got[i] === 1).length) {
      return fehler("Die Energie wird von der Batterie zum Verbraucher übertragen, nicht vom Verbraucher zur Batterie. Dreh den Pfeil um.", { code: "elektronenkreis.energie-umgekehrt", tag: "Energie läuft rückwärts" });
    }
    if (idx((i) => want[i] === 2 && got[i] === 0).length) {
      return { status: "remark", message: "Zwischen der Batterie und dem Verbraucher wird Energie übertragen. An mindestens einer Stelle auf diesem Weg fehlt noch ein Energiepfeil.", code: "elektronenkreis.unfertig", tag: "Pfeil fehlt" };
    }
    return { status: "ok" };
  }

  const gesetzt = idx((i) => got[i] !== 0);
  const falsch = gesetzt.filter((i) => got[i] !== want[i]);
  const elektronen = gap.art === "elektronen";
  if (falsch.length) {
    if (falsch.length === gesetzt.length) {
      return elektronen
        ? fehler("Du hast die technische Stromrichtung eingezeichnet. Die Elektronen sind negativ und bewegen sich vom Minuspol durch den Kreis zum Pluspol. Die technische Stromrichtung zeigt genau umgekehrt.", { code: "elektronenkreis.richtung-verwechselt", tag: "Richtungen verwechselt" })
        : fehler("Das ist die Richtung der Elektronen. Die technische Stromrichtung ist umgekehrt festgelegt: vom Pluspol durch den Kreis zum Minuspol.", { code: "elektronenkreis.richtung-verwechselt", tag: "Richtungen verwechselt" });
    }
    return fehler(elektronen
      ? "Im geschlossenen Kreis bewegen sich alle Elektronen in dieselbe Richtung herum. Die Pfeile müssen überall im Kreis in dieselbe Richtung herumzeigen, nicht mal so und mal so."
      : "Die technische Stromrichtung zeigt überall im Kreis in dieselbe Richtung herum, vom Pluspol durch die Bauteile zum Minuspol. Die Pfeile dürfen nicht mal so und mal so zeigen.", { code: "elektronenkreis.uneinheitlich", tag: "Pfeile uneinheitlich" });
  }
  const fehlt = idx((i) => got[i] === 0);
  if (fehlt.length) {
    const nurHinter = fehlt.every((i) => st[i]!.hinter) && gesetzt.some((i) => !st[i]!.hinter);
    if (elektronen && nurHinter) {
      return fehler("Hinter dem Verbraucher fehlt ein Pfeil. Die Elektronen bleiben im Verbraucher nicht hängen. Sie wandern weiter durch den Kreis bis zurück zur Batterie, es verschwindet kein Elektron.", { code: "elektronenkreis.verbraucht", tag: "Pfeil hinter dem Verbraucher fehlt" });
    }
    return { status: "remark", message: "An mindestens einer markierten Stelle fehlt noch ein Pfeil. Im geschlossenen Kreis gibt es überall eine Richtung.", code: "elektronenkreis.unfertig", tag: "Pfeil fehlt" };
  }
  return { status: "ok" };
}

// ---------------------------------------------------------------------------
// Text

const EIN = { lampe: "eine Lampe", motor: "ein Motor", led: "eine LED" } as const;
const ZWEI = { lampe: "zwei Lampen", motor: "zwei Motoren", led: "zwei LEDs" } as const;
const ART_WORT: Record<Art, string> = { elektronen: "Richtung der Elektronen", technisch: "technische Stromrichtung", energie: "Energiestrom" };

/** Beschreibung der Szene in Worten */
export function szeneText(szene: ElektronenkreisSzene = {}): string {
  const l = szene.last ?? "lampe";
  const teile = ["Batterie", "Schalter", szene.zweite === "reihe" ? `${ZWEI[l]} in Reihe` : szene.zweite === "parallel" ? `${ZWEI[l]} parallel` : EIN[l]];
  if (szene.strommesser) teile.push("Strommesser");
  return `Stromkreis (${teile.join(", ")})${szene.polung === "vertauscht" ? ", Batterie mit Pluspol unten" : ""}`;
}

const pfeilWort = (art: Art, s: Stueck): string => (art === "technisch" ? "Pfeil in technischer Stromrichtung (vom Pluspol weg)" : art === "elektronen" ? "Pfeil in Richtung der Elektronen (zum Pluspol hin)" : s.e ? "Energiepfeil von der Batterie zum Verbraucher" : "kein Energiepfeil");

/** Text der Aufgabe (Lehrkraft, KI, Protokoll); mark umschließt eine Antwort */
export function elektronenkreisText(c: Pick<ElektronenkreisContent, "draw" | "szene" | "zeigen" | "an" | "richtungen" | "verteilung">, mark: (answer: string) => string): string {
  const gap = c.draw;
  if (!gap) {
    const was = c.zeigen === "energie" ? "Energiepakete" : c.zeigen === "beides" ? "Elektronen als Punkte und Energiepakete" : "Elektronen als Punkte";
    const zu = c.an ? (kreisAufbau(c.szene).sperrt ? "Schalter geschlossen, aber die LED sperrt: kein Elektron bewegt sich" : "Schalter geschlossen, alles in Bewegung") : "Schalter offen, antippen zum Schließen";
    const verteilung = c.verteilung && c.verteilung !== "gleichmaessig"
      ? `; Elektronen ${c.verteilung === "haelfte" ? "nur in einer Hälfte des Kreises" : c.verteilung === "hinterLampeWeniger" ? "hinter dem Verbraucher weniger als davor" : "nur in der Batterie"} (Fehlbild)`
      : "";
    return `${szeneText(c.szene)} mit ${was}, ${zu}${verteilung}${c.richtungen?.length ? `; Pfeile: ${c.richtungen.map((r) => ART_WORT[r]).join(", ")}` : ""}`;
  }
  const aufbau = kreisAufbau(gap.szene);
  const ids = stellenVon(gap);
  const ant = ids.map((id) => { const s = aufbau.stuecke.find((x) => x.id === id)!; return `${s.name}: ${mark(pfeilWort(gap.art, s))}`; });
  return `${szeneText(gap.szene)}, Elektronen als Punkte: Pfeile setzen für ${ART_WORT[gap.art]} an markierten Leitungsstücken (je Antippen kein Pfeil, Pfeil hin, Pfeil zurück); ${ant.join("; ")}`;
}

/** Eingabetext (Lehrkraft-Auswertung) */
export function elektronenkreisEingabeText(gap: ElektronenkreisGap, input: EkInput): string | null {
  const aufbau = kreisAufbau(gap.szene);
  const ids = stellenVon(gap);
  const t = ids.map((id, i) => {
    const s = aufbau.stuecke.find((x) => x.id === id)!;
    const g = input.pfeile[i] ?? 0;
    const wort = g === 0 ? "kein Pfeil" : gap.art === "energie" ? (g === 2 ? "Energiepfeil von der Batterie zum Verbraucher" : "Energiepfeil zur Batterie hin") : g === 1 ? "Pfeil in technischer Stromrichtung" : "Pfeil in Richtung der Elektronen";
    return `${s.name}: ${wort}`;
  });
  return input.pfeile.every((g) => g === 0) ? null : t.join("; ");
}
