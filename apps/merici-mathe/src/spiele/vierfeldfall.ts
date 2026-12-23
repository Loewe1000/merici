// Kommissar Vierfeld (Klasse 10 · Kapitel 1 Vierfeldertafeln): Ein Kriminalfall mit Hinweiskarten. Das Kind füllt die verdeckte
// Vierfeldertafel aus den Hinweisen. Dann nennen zwei Zeugen je einen bedingten Anteil; das Kind belegt ihn mit „x von y“ aus der
// Tafel und entlastet so Schritt für Schritt drei der vier Gruppen.
// Reine Logik ohne React (Oberfläche: ui/VierfeldFall.tsx).
//
// Tafel (a, b, c, d):          mit B   ohne B
//                    mit A      a       b
//                    ohne A     c       d
// Jeder Fall hat genau eine Tafel, die zu allen Hinweisen passt (geprüft durch Durchprobieren aller Tafeln mit Summe N).

export type Stufe = 1 | 2 | 3;
export interface Tafel { a: number; b: number; c: number; d: number }

export interface Thema {
  /** mit Artikel im Akkusativ: „eine Brille“ */
  A: string; nA: string; a0: string; a0m: string;
  B: string; nB: string; b0: string; b0m: string;
}

export const THEMEN: Thema[] = [
  { A: "eine Brille", nA: "keine Brille", a0: "Brille", a0m: "Brille", B: "eine Mütze", nB: "keine Mütze", b0: "Mütze", b0m: "Mütze" },
  { A: "einen Schal", nA: "keinen Schal", a0: "Schal", a0m: "Schal", B: "Handschuhe", nB: "keine Handschuhe", b0: "Handschuhe", b0m: "Handschuhen" },
  { A: "einen Rucksack", nA: "keinen Rucksack", a0: "Rucksack", a0m: "Rucksack", B: "Kopfhörer", nB: "keine Kopfhörer", b0: "Kopfhörer", b0m: "Kopfhörern" },
  { A: "einen Hut", nA: "keinen Hut", a0: "Hut", a0m: "Hut", B: "einen Bart", nB: "keinen Bart", b0: "Bart", b0m: "Bart" },
];

export const FAELLE = [
  { titel: "Die verschwundene Torte", ort: "Auf dem Schulfest", dieb: "Die Torte" },
  { titel: "Das gestohlene Fahrrad", ort: "Vor der Turnhalle", dieb: "Das Fahrrad" },
  { titel: "Der Pausenbrot-Dieb", ort: "In der großen Pause", dieb: "Das Pausenbrot" },
  { titel: "Der verschwundene Pokal", ort: "Beim Sportfest", dieb: "Der Pokal" },
];

export interface Hinweis {
  text: string;
  ok: (t: Tafel) => boolean;
  /** relativer Hinweis (Prozentangabe) */
  prozent: boolean;
  /** Teilgruppe, auf die sich die Prozentzahl bezieht (0 mit A, 1 ohne A, 2 mit B, 3 ohne B) */
  rand?: number;
}

export type GruppenNr = 0 | 1 | 2 | 3; // 0 = A und B, 1 = A ohne B, 2 = nur B, 3 = weder noch

export interface Fall {
  stufe: Stufe;
  n: number;
  thema: Thema;
  titel: string;
  ort: string;
  dieb: string;
  loesung: Tafel;
  hinweise: Hinweis[];
  /** zwei Zeugenaussagen: die erste klärt Merkmal A des Täters, die zweite Merkmal B */
  aussagen: [Aussage, Aussage];
  taeter: GruppenNr;
}

export interface Aussage {
  text: string;
  /** „x von y“ in der Gruppe des Täters und in der anderen Gruppe */
  wahr: { x: number; y: number };
  andere: { x: number; y: number };
  /** gerundete Anteile in Prozent */
  p: number;
  pAndere: number;
  /** die zwei Felder der Tafel, die damit entlastet sind */
  entlastet: [GruppenNr, GruppenNr];
  /** was der Beweis ergibt, z. B. „Der Täter trug Brille.“ */
  ergebnis: string;
}

const prozent = (x: number, y: number) => Math.round((100 * x) / y);

export function aussagen(t: Tafel, th: Thema, taeter: GruppenNr): [Aussage, Aussage] | null {
  const mitA = taeter < 2, mitB = taeter % 2 === 0;
  const bau = (wahr: { x: number; y: number }, andere: { x: number; y: number }, text: (p: number) => string, entlastet: [GruppenNr, GruppenNr], ergebnis: string): Aussage | null => {
    const p = prozent(wahr.x, wahr.y), pAndere = prozent(andere.x, andere.y);
    // die beiden Gruppen müssen sich deutlich unterscheiden
    return Math.abs(p - pAndere) < 8 ? null : { text: text(p), wahr, andere, p, pAndere, entlastet, ergebnis };
  };
  const zA = [{ x: t.a, y: t.a + t.b }, { x: t.c, y: t.c + t.d }];
  const zB = [{ x: t.a, y: t.a + t.c }, { x: t.b, y: t.b + t.d }];
  const rund = (x: { x: number; y: number }) => ((100 * x.x) % x.y === 0 ? "" : "rund ");
  const eins = bau(zA[mitA ? 0 : 1], zA[mitA ? 1 : 0],
    (p) => `Ob der Täter ${th.A} trug, weiß ich nicht. Aber in seiner Gruppe (mit ${th.a0m} oder ohne ${th.a0}) tragen ${rund(zA[mitA ? 0 : 1])}${p} % ${th.B}.`,
    mitA ? [2, 3] : [0, 1], `Der Täter trug ${mitA ? th.A : th.nA}.`);
  const zwei = bau(zB[mitB ? 0 : 1], zB[mitB ? 1 : 0],
    (p) => `Und in seiner Gruppe (mit ${th.b0m} oder ohne ${th.b0}) tragen ${rund(zB[mitB ? 0 : 1])}${p} % ${th.A}.`,
    mitB ? [1, 3] : [0, 2], `Der Täter trug ${mitB ? th.B : th.nB}.`);
  return eins && zwei ? [eins, zwei] : null;
}

/** Sagen zwei Hinweise genau dasselbe (dieselben passenden Tafeln)? */
export function doppelteHinweise(n: number, hinweise: Hinweis[]): boolean {
  const paare: [number, number][] = [];
  for (let i = 0; i < hinweise.length; i++) for (let j = i + 1; j < hinweise.length; j++) paare.push([i, j]);
  let offen = paare;
  for (let a = 0; a <= n && offen.length; a++) for (let b = 0; a + b <= n && offen.length; b++) for (let c = 0; a + b + c <= n && offen.length; c++) {
    const t = { a, b, c, d: n - a - b - c };
    const w = hinweise.map((h) => h.ok(t));
    offen = offen.filter(([i, j]) => w[i] === w[j]);
  }
  return offen.length > 0;
}

export const RUNDEN_FALL = 4;
/** Stufe 3 hat vier Hinweise und größere Tafeln: nur 3 Fälle */
export const rundenFall = (stufe: Stufe) => (stufe === 3 ? 3 : 4);
export const FEHLER_FALL = 3;

type Rnd = () => number;
const ganz = (rnd: Rnd, von: number, bis: number) => von + Math.floor(rnd() * (bis - von + 1));
export const summe = (t: Tafel) => t.a + t.b + t.c + t.d;

export function gruppenText(th: Thema, g: GruppenNr): string {
  return [`mit ${th.a0m} und ${th.b0m}`, `mit ${th.a0m}, ohne ${th.b0}`, `ohne ${th.a0}, mit ${th.b0m}`, `ohne ${th.a0} und ohne ${th.b0}`][g];
}

const zahl = (n: number) => String(n);

/** Alle wahren Hinweise zu einer Tafel (relative nur, wenn die Prozentzahl ganz ist) */
function hinweisPool(t: Tafel, n: number, th: Thema): { absolut: Hinweis[]; relativ: Hinweis[]; teil: Hinweis[] } {
  const absolut: Hinweis[] = [
    { prozent: false, text: `Genau ${t.a + t.b} Personen tragen ${th.A}.`, ok: (x) => x.a + x.b === t.a + t.b },
    { prozent: false, text: `Insgesamt tragen ${t.a + t.c} von ${n} Personen ${th.B}.`, ok: (x) => x.a + x.c === t.a + t.c },
    { prozent: false, text: `${t.a} Personen tragen ${th.A} und ${th.B}.`, ok: (x) => x.a === t.a },
    { prozent: false, text: `${t.b} Personen tragen ${th.A}, aber ${th.nB}.`, ok: (x) => x.b === t.b },
    { prozent: false, text: `${t.c} Personen tragen ${th.B}, aber ${th.nA}.`, ok: (x) => x.c === t.c },
    { prozent: false, text: `${t.d} Personen tragen weder ${th.a0} noch ${th.b0}.`, ok: (x) => x.d === t.d },
  ];
  const relativ: Hinweis[] = [];
  let teilAnzahl = 0;
  const pz = (zaehler: number, nenner: number) => (nenner > 0 && (zaehler * 100) % nenner === 0 ? (zaehler * 100) / nenner : null);
  const von = (z: number, nn: number, f: (x: Tafel) => number | null, text: (p: number) => string, rand?: number) => {
    const p = pz(z, nn);
    if (p != null && p > 0 && p < 100) relativ.push({ prozent: true, rand, text: text(p), ok: (x) => f(x) === p });
  };
  const quote = (z: (x: Tafel) => number, nn: (x: Tafel) => number) => (x: Tafel) => pz(z(x), nn(x));
  von(t.a, t.a + t.b, quote((x) => x.a, (x) => x.a + x.b), (p) => `Von den Personen mit ${th.a0m} tragen ${zahl(p)} % auch ${th.B}.`, 0);
  von(t.a, t.a + t.c, quote((x) => x.a, (x) => x.a + x.c), (p) => `Von den Personen mit ${th.b0m} tragen ${zahl(p)} % auch ${th.A}.`, 2);
  von(t.c, t.c + t.d, quote((x) => x.c, (x) => x.c + x.d), (p) => `Von den Personen ohne ${th.a0} tragen ${zahl(p)} % ${th.B}.`, 1);
  von(t.b, t.b + t.d, quote((x) => x.b, (x) => x.b + x.d), (p) => `Von den Personen ohne ${th.b0} tragen ${zahl(p)} % ${th.A}.`, 3);
  teilAnzahl = relativ.length;
  von(t.a, n, quote((x) => x.a, () => n), (p) => `${zahl(p)} % aller Personen tragen ${th.A} und ${th.B}.`);
  von(t.a + t.b, n, quote((x) => x.a + x.b, () => n), (p) => `${zahl(p)} % aller Personen tragen ${th.A}.`);
  von(t.a + t.c, n, quote((x) => x.a + x.c, () => n), (p) => `${zahl(p)} % aller Personen tragen ${th.B}.`);
  return { absolut, relativ, teil: relativ.slice(0, teilAnzahl) };
}

/** Wie viele Tafeln mit Summe n passen zu allen Hinweisen? (Durchprobieren) */
export function zaehleLoesungen(n: number, hinweise: Hinweis[], hoechstens = 2): number {
  let z = 0;
  for (let a = 0; a <= n; a++) for (let b = 0; a + b <= n; b++) for (let c = 0; a + b + c <= n; c++) {
    const t = { a, b, c, d: n - a - b - c };
    if (hinweise.every((h) => h.ok(t))) { z++; if (z >= hoechstens) return z; }
  }
  return z;
}

function mische<T>(rnd: Rnd, xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function neuerFall(stufe: Stufe, rnd: Rnd, nr = 0): Fall {
  const ns = [20, 24, 30, 40, 50, 60];
  for (let versuch = 0; versuch < 3000; versuch++) {
    const n = ns[ganz(rnd, 0, ns.length - 1)];
    const a = ganz(rnd, 2, Math.floor(n / 2)), b = ganz(rnd, 2, Math.floor(n / 2)), c = ganz(rnd, 2, Math.floor(n / 2));
    const d = n - a - b - c;
    if (d < 2) continue;
    const t = { a, b, c, d };
    if (new Set([a, b, c, d]).size < 4) continue;
    const thema = THEMEN[(nr + ganz(rnd, 0, THEMEN.length - 1)) % THEMEN.length];
    const { absolut, relativ, teil } = hinweisPool(t, n, thema);
    const anzahl = stufe === 3 ? 4 : 3;
    let auswahl: Hinweis[];
    if (stufe === 1) auswahl = mische(rnd, absolut).slice(0, 3);
    else if (stufe === 2) {
      if (teil.length < 1) continue;
      auswahl = [teil[ganz(rnd, 0, teil.length - 1)], ...mische(rnd, absolut).slice(0, 2)];
    } else {
      if (relativ.length < 2) continue;
      const rel = mische(rnd, relativ).slice(0, 3);
      auswahl = [...rel, ...mische(rnd, absolut).slice(0, anzahl - rel.length)];
    }
    if (zaehleLoesungen(n, auswahl) !== 1) continue;
    if (doppelteHinweise(n, auswahl)) continue;
    const taeter = ganz(rnd, 0, 3) as GruppenNr;
    const zeugen = aussagen(t, thema, taeter);
    if (!zeugen) continue;
    const f = FAELLE[nr % FAELLE.length];
    return {
      stufe, n, thema, titel: f.titel, ort: f.ort, dieb: f.dieb, loesung: t,
      hinweise: auswahl, aussagen: zeugen, taeter,
    };
  }
  throw new Error("Kein Fall gefunden");
}

export type Urteil = { ok: true } | { ok: false; hinweis: string; /** Bedienfehler ohne Herz */ soft?: boolean };

/** Die vom Kind eingetragene Tafel prüfen (Felder a, b, c, d; null = leer) */
export function pruefeTafel(f: Fall, eintrag: { a: number | null; b: number | null; c: number | null; d: number | null }): Urteil {
  if ([eintrag.a, eintrag.b, eintrag.c, eintrag.d].some((v) => v == null)) return { ok: false, hinweis: "Fülle erst alle vier Felder aus." };
  const t = eintrag as Tafel;
  if ([t.a, t.b, t.c, t.d].some((v) => !Number.isInteger(v) || v < 0)) return { ok: false, hinweis: "In die Felder gehören ganze Zahlen ab 0." };
  if (summe(t) !== f.n) return { ok: false, soft: true, hinweis: `Deine vier Felder ergeben zusammen ${summe(t)}. Es sind ${f.n} Personen.` };
  const falsch = f.hinweise.findIndex((h) => !h.ok(t));
  if (falsch >= 0) return { ok: false, hinweis: `Deine Tafel passt nicht zu Hinweis ${falsch + 1}. Rechne diesen Hinweis noch einmal nach.` };
  return { ok: true };
}

/** Beweis zu Aussage nr: „x von y“ aus der eigenen (richtigen) Tafel */
export function pruefeBeweis(f: Fall, nr: 0 | 1, x: number | null, y: number | null): Urteil {
  const z = f.aussagen[nr];
  const merkmal = nr === 0 ? f.thema.a0m : f.thema.b0m;
  if (x == null || y == null) return { ok: false, soft: true, hinweis: "Fülle beide Felder des Beweises aus." };
  if (x === z.wahr.x && y === z.wahr.y) return { ok: true };
  if (x > y) return { ok: false, soft: true, hinweis: "Die erste Zahl ist ein Teil der zweiten. Sie kann nicht größer sein." };
  if (x === z.andere.x && y === z.andere.y) return { ok: false, hinweis: `${x} von ${y} sind rund ${z.pAndere} %. Der Zeuge sagt ${z.p} %. Prüfe die andere Gruppe.` };
  if (y === f.n) return { ok: false, hinweis: `Du teilst durch alle ${f.n} Personen. Der Zeuge spricht nur über eine Gruppe: mit ${merkmal} oder ohne.` };
  const teile = [z.wahr.y, z.andere.y];
  if (!teile.includes(y)) return { ok: false, hinweis: `Die zweite Zahl ist die ganze Gruppe, über die der Zeuge spricht: alle mit ${merkmal} oder alle ohne.` };
  return { ok: false, hinweis: `Die Gruppe mit ${y} Personen stimmt als Nenner nur, wenn die erste Zahl aus derselben Spalte oder Zeile kommt. Zähle in dieser Gruppe, wer das zweite Merkmal hat.` };
}
