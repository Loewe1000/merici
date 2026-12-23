// Stausee-Manager (Q Kapitel 3): Der Zufluss je Block ist gegeben, das Kind legt den Abfluss je Block fest. Der Pegel ist der
// Bestand: Anfangsbestand plus Summe (Zufluss minus Abfluss) mal Dauer. Er muss immer im Band zwischen Mindest- und
// Höchststand bleiben. Reine Logik ohne React (Oberfläche: ui/Stausee.tsx).

export type SStufe = 1 | 2 | 3;
export type Rnd = () => number;

export const BLOECKE = 8;
export const DAUER = 3; // Stunden je Block
export const SCHRITT = 5; // Abfluss in Schritten von 5 (Tsd. m³ je Stunde)

export interface SeeRunde {
  stufe: SStufe;
  /** Zufluss je Block in Tsd. m³ je Stunde */
  zufluss: number[];
  /** Abfluss je Block mindestens (Restwasser, Turbine) */
  min: number[];
  /** Abfluss höchstens (Kapazität des Ablaufs) */
  max: number;
  /** Anfangsbestand in Tsd. m³ */
  start: number;
  pegelMin: number;
  pegelMax: number;
  /** höchste Änderung des Abflusses von einem Block zum nächsten (nur Stufe 3) */
  sprung: number | null;
  /** Blöcke mit Turbinenbedarf (Stufe 3) */
  turbine: number[];
  /** eine mögliche Lösung (nur für Tests und Vorschau) */
  loesung: number[];
}

export const SEE_STUFEN: Record<SStufe, { runden: number; fehler: number }> = {
  1: { runden: 3, fehler: 2 },
  2: { runden: 3, fehler: 2 },
  3: { runden: 3, fehler: 2 },
};

export interface Tag {
  pegel: number[];
  ok: boolean;
  /** erste Verletzung */
  problem: null | { art: "hoch" | "tief" | "sprung"; block: number; wert: number };
}

const pick = <T,>(rnd: Rnd, xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)];
const ganz = (rnd: Rnd, von: number, bis: number) => von + Math.floor(rnd() * (bis - von + 1));

export const uhr = (block: number) => block * DAUER;

/** Pegel an den Blockenden (9 Werte: 0, 3, 6, … 24 Uhr) */
export function pegelVerlauf(r: Pick<SeeRunde, "zufluss" | "start">, abfluss: number[]): number[] {
  const p = [r.start];
  for (let i = 0; i < BLOECKE; i++) p.push(p[i] + DAUER * (r.zufluss[i] - abfluss[i]));
  return p;
}

export function pruefeTag(r: SeeRunde, abfluss: number[]): Tag {
  const pegel = pegelVerlauf(r, abfluss);
  let problem: Tag["problem"] = null;
  for (let i = 1; i <= BLOECKE && !problem; i++) {
    if (pegel[i] > r.pegelMax) problem = { art: "hoch", block: i - 1, wert: pegel[i] };
    else if (pegel[i] < r.pegelMin) problem = { art: "tief", block: i - 1, wert: pegel[i] };
    else if (r.sprung != null && i < BLOECKE && Math.abs(abfluss[i] - abfluss[i - 1]) > r.sprung) problem = { art: "sprung", block: i, wert: Math.abs(abfluss[i] - abfluss[i - 1]) };
  }
  return { pegel, ok: problem === null, problem };
}

/** Rückmeldung zur ersten Verletzung, ohne die Lösung zu nennen */
export function seeHinweis(r: SeeRunde, t: Tag): string {
  const p = t.problem;
  if (!p) return "";
  const von = uhr(p.block), bis = uhr(p.block + 1);
  if (p.art === "hoch") return `Um ${bis} Uhr steht der Pegel bei ${p.wert} Tsd. m³, erlaubt sind höchstens ${r.pegelMax} Tsd. m³. Von ${von} bis ${bis} Uhr floss mehr zu als ab. Wie viel Wasser kommt in diesen ${DAUER} Stunden zusammen?`;
  if (p.art === "tief") return `Um ${bis} Uhr steht der Pegel nur bei ${p.wert} Tsd. m³, nötig sind mindestens ${r.pegelMin} Tsd. m³. Von ${von} bis ${bis} Uhr floss mehr ab als zu. Lass vorher weniger ab oder spare Wasser.`;
  return `Der Abfluss ändert sich zwischen ${uhr(p.block - 1)} und ${bis} Uhr um ${p.wert} Tsd. m³ je Stunde. Erlaubt sind höchstens ${r.sprung}. Die Anlage braucht sanfte Übergänge.`;
}

/** Eine Lösung per Suche über alle (Pegel, letzter Abfluss) finden; null = unlösbar */
export function sucheLoesung(r: Omit<SeeRunde, "loesung">): number[] | null {
  type Zustand = { p: number; a: number | null };
  const schluessel = (z: Zustand) => `${z.p}|${z.a}`;
  let stufe = new Map<string, { z: Zustand; von: string | null; a: number }>();
  stufe.set(schluessel({ p: r.start, a: null }), { z: { p: r.start, a: null }, von: null, a: 0 });
  const verlauf: Map<string, { z: Zustand; von: string | null; a: number }>[] = [stufe];
  for (let i = 0; i < BLOECKE; i++) {
    const neu = new Map<string, { z: Zustand; von: string | null; a: number }>();
    for (const [key, { z }] of stufe) {
      for (let a = r.min[i]; a <= r.max; a += SCHRITT) {
        if (r.sprung != null && z.a != null && Math.abs(a - z.a) > r.sprung) continue;
        const p = z.p + DAUER * (r.zufluss[i] - a);
        if (p < r.pegelMin || p > r.pegelMax) continue;
        const zn = { p, a };
        const k = schluessel(zn);
        if (!neu.has(k)) neu.set(k, { z: zn, von: key, a });
      }
    }
    if (neu.size === 0) return null;
    verlauf.push(neu);
    stufe = neu;
  }
  const ende = [...stufe.keys()][0];
  const loesung: number[] = [];
  let key: string | null = ende;
  for (let i = BLOECKE; i >= 1 && key; i--) {
    const e: { z: Zustand; von: string | null; a: number } = verlauf[i].get(key)!;
    loesung.unshift(e.a);
    key = e.von;
  }
  return loesung;
}

/** Der naheliegende Fehlversuch: Abfluss gleich Zufluss, soweit die Grenzen es erlauben */
export function einfachWie(r: SeeRunde): number[] {
  return r.zufluss.map((z, i) => Math.max(r.min[i], Math.min(r.max, z)));
}

export function seeRunde(stufe: SStufe, rnd: Rnd): SeeRunde {
  for (let versuch = 0; versuch < 2000; versuch++) {
    const basis = pick(rnd, [15, 20, 25]);
    const zufluss = Array.from({ length: BLOECKE }, () => basis + pick(rnd, [-5, 0, 0, 5]));
    const max = stufe === 1 ? 40 : 45;
    let min = Array(BLOECKE).fill(0);
    let turbine: number[] = [];
    let sprung: number | null = null;
    // Regenspitze
    const s = ganz(rnd, 1, 5);
    zufluss[s] = max + pick(rnd, [25, 30]);
    zufluss[s + 1] = max + pick(rnd, stufe === 1 ? [10, 15] : [15, 20]);
    if (stufe >= 2) {
      // Trockenperiode am Ende, Restwasser muss weiterfließen
      const rest = pick(rnd, [15, 20]);
      min = Array(BLOECKE).fill(rest);
      const t0 = s + 2 + ganz(rnd, 0, Math.max(0, BLOECKE - 3 - (s + 2)));
      for (let i = t0; i < Math.min(BLOECKE, t0 + 3); i++) zufluss[i] = pick(rnd, [5, 10]);
    }
    if (stufe === 3) {
      sprung = pick(rnd, [10, 15]);
      const b = ganz(rnd, 0, BLOECKE - 2);
      const bedarf = pick(rnd, [30, 35]);
      turbine = [b, b + 1];
      for (const i of turbine) min[i] = Math.max(min[i], bedarf);
    }
    const start = pick(rnd, [300, 360, 420, 450, 480]);
    const w = stufe === 1 ? [60, 75, 90] : stufe === 2 ? [45, 60, 75] : [45, 60];
    const pegelMin = start - pick(rnd, w);
    const pegelMax = start + pick(rnd, w);
    const r0: Omit<SeeRunde, "loesung"> = { stufe, zufluss, min, max, start, pegelMin, pegelMax, sprung, turbine };
    const loesung = sucheLoesung(r0);
    if (!loesung) continue;
    const r: SeeRunde = { ...r0, loesung };
    if (pruefeTag(r, einfachWie(r)).ok) continue;
    // auch „immer die Mitte“ darf nicht gehen
    const mittel = Math.round(zufluss.reduce((a, b) => a + b, 0) / BLOECKE / SCHRITT) * SCHRITT;
    if (pruefeTag(r, r.min.map((m) => Math.max(m, Math.min(max, mittel)))).ok) continue;
    return r;
  }
  throw new Error("See-Runde nicht erzeugt");
}

/** Wie oft ändert sich der Abfluss von Block zu Block? (Maß für ruhigen Betrieb) */
export const wechsel = (abfluss: number[]) => abfluss.reduce((n, a, i) => n + (i > 0 && a !== abfluss[i - 1] ? 1 : 0), 0);

/** kleinste Zahl von Änderungen, mit der der Tag überhaupt gelingt */
export function minWechsel(r: SeeRunde): number {
  let stufe = new Map<string, { p: number; a: number; w: number }>();
  for (let i = 0; i < BLOECKE; i++) {
    const neu = new Map<string, { p: number; a: number; w: number }>();
    const von = i === 0 ? [{ p: r.start, a: -1, w: 0 }] : [...stufe.values()];
    for (const z of von) {
      for (let a = r.min[i]; a <= r.max; a += SCHRITT) {
        if (r.sprung != null && z.a >= 0 && Math.abs(a - z.a) > r.sprung) continue;
        const p = z.p + DAUER * (r.zufluss[i] - a);
        if (p < r.pegelMin || p > r.pegelMax) continue;
        const w = z.w + (z.a >= 0 && z.a !== a ? 1 : 0), k = `${p}|${a}`;
        const alt = neu.get(k);
        if (!alt || alt.w > w) neu.set(k, { p, a, w });
      }
    }
    stufe = neu;
  }
  return Math.min(...[...stufe.values()].map((z) => z.w));
}

/** Sterne für ruhigen Betrieb (nur für einen gelungenen Tag) */
export function ruheSterne(r: SeeRunde, abfluss: number[]): number {
  const mehr = wechsel(abfluss) - minWechsel(r);
  return mehr <= 0 ? 3 : mehr <= 2 ? 2 : 1;
}
