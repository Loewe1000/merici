// Kommissar Vierfeld (Klasse 10 · Kapitel 1 Vierfeldertafeln): Ein Kriminalfall mit Hinweiskarten. Das Kind füllt die verdeckte
// Vierfeldertafel aus den Hinweisen und findet über den Zeugenhinweis die Gruppe des Täters.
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
  zeuge: string;
  zeugeOk: (g: GruppenNr, t: Tafel) => boolean;
  taeter: GruppenNr;
}

export const RUNDEN_FALL = 4;
/** Stufe 3 hat vier Hinweise und größere Tafeln: nur 3 Fälle */
export const rundenFall = (stufe: Stufe) => (stufe === 3 ? 3 : 4);
export const FEHLER_FALL = 3;

type Rnd = () => number;
const ganz = (rnd: Rnd, von: number, bis: number) => von + Math.floor(rnd() * (bis - von + 1));
const wert = (t: Tafel, g: GruppenNr) => [t.a, t.b, t.c, t.d][g];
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
  const von = (z: number, nn: number, f: (x: Tafel) => number | null, text: (p: number) => string) => {
    const p = pz(z, nn);
    if (p != null && p > 0 && p < 100) relativ.push({ prozent: true, text: text(p), ok: (x) => f(x) === p });
  };
  const quote = (z: (x: Tafel) => number, nn: (x: Tafel) => number) => (x: Tafel) => pz(z(x), nn(x));
  von(t.a, t.a + t.b, quote((x) => x.a, (x) => x.a + x.b), (p) => `Von den Personen mit ${th.a0m} tragen ${zahl(p)} % auch ${th.B}.`);
  von(t.a, t.a + t.c, quote((x) => x.a, (x) => x.a + x.c), (p) => `Von den Personen mit ${th.b0m} tragen ${zahl(p)} % auch ${th.A}.`);
  von(t.c, t.c + t.d, quote((x) => x.c, (x) => x.c + x.d), (p) => `Von den Personen ohne ${th.a0} tragen ${zahl(p)} % ${th.B}.`);
  von(t.b, t.b + t.d, quote((x) => x.b, (x) => x.b + x.d), (p) => `Von den Personen ohne ${th.b0} tragen ${zahl(p)} % ${th.A}.`);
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
    const gruppen: GruppenNr[] = [0, 1, 2, 3];
    // Ränder: Zeile/Spalte mit ihren beiden Gruppen
    const raender = [
      { gr: [0, 1] as GruppenNr[], name: `mit ${thema.a0m}` },
      { gr: [2, 3] as GruppenNr[], name: `ohne ${thema.a0}` },
      { gr: [0, 2] as GruppenNr[], name: `mit ${thema.b0m}` },
      { gr: [1, 3] as GruppenNr[], name: `ohne ${thema.b0}` },
    ];
    let taeter: GruppenNr;
    let zeuge: string;
    let zeugeOk: Fall["zeugeOk"];
    if (stufe === 1) {
      taeter = gruppen.reduce((m, g) => (wert(t, g) < wert(t, m) ? g : m), 0 as GruppenNr);
      zeuge = "Der Zeuge sagt: „Der Täter gehört zur kleinsten Gruppe.“";
      zeugeOk = (g, x) => [0, 1, 2, 3].every((h) => wert(x, g) <= wert(x, h as GruppenNr));
    } else {
      // Prozent einer Teilgruppe: „Von den Personen mit Brille gehören p % zur Gruppe des Täters.“
      const moeglich = raender.flatMap((rd) => rd.gr.map((g) => ({ rd, g }))).filter(({ rd, g }) => {
        const gesamt = rd.gr.reduce<number>((a, h) => a + wert(t, h), 0);
        return (wert(t, g) * 100) % gesamt === 0;
      });
      if (moeglich.length === 0) continue;
      const wahl = moeglich[ganz(rnd, 0, moeglich.length - 1)];
      taeter = wahl.g;
      const rand = wahl.rd;
      const p = (wert(t, taeter) * 100) / rand.gr.reduce<number>((a, h) => a + wert(t, h), 0);
      zeuge = `Der Zeuge sagt: „Von den Personen ${rand.name} gehören genau ${p} % zur Gruppe des Täters.“`;
      zeugeOk = (g, x) => rand.gr.includes(g) && (wert(x, g) * 100) / rand.gr.reduce<number>((a, h) => a + wert(x, h), 0) === p;
    }
    if (gruppen.filter((g) => zeugeOk(g, t)).length !== 1) continue;
    const f = FAELLE[nr % FAELLE.length];
    return {
      stufe, n, thema, titel: f.titel, ort: f.ort, dieb: f.dieb, loesung: t,
      hinweise: auswahl, zeuge, zeugeOk, taeter,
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

export function pruefeTaeter(f: Fall, g: GruppenNr): Urteil {
  if (f.zeugeOk(g, f.loesung)) return { ok: true };
  return {
    ok: false,
    hinweis: f.stufe === 1
      ? `Die Gruppe ${gruppenText(f.thema, g)} ist nicht die kleinste. Vergleiche die vier Zahlen deiner Tafel.`
      : `Die Gruppe ${gruppenText(f.thema, g)} passt nicht zur Aussage des Zeugen. Rechne den Anteil mit den Zahlen deiner Tafel nach.`,
  };
}
