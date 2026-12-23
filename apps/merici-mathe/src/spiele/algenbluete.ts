// „Algenblüte“ (Kl. 10, Kap. 3 Exponentielle Zusammenhänge): Planungsspiel. In einem See wachsen die Algen jede Woche um
// denselben Prozentsatz. Das Kind plant für 12 Wochen Maßnahmen und gibt den Plan ab. Ziel: nach 12 Wochen unter der Schwelle
// (Stufe 3: außerdem in keiner Woche über dem Höchstwert), ohne das Budget zu überschreiten.
//   Filter: nimmt einmalig eine feste Menge Algen weg (linear, nützt nur, solange genug Algen da sind).
//   Nährstoffsperre / Sonnensegel: senken die Wachstumsrate ab dieser Woche dauerhaft (prozentual, wirkt jede Woche).
// Rein rechnerisch (ohne React), testbar mit src/spiele/algenbluete.test.ts.

export type Massnahme = "filter" | "sperre" | "segel";
export type AlgenStufe = 1 | 2 | 3;
export type Plan = (Massnahme | null)[];

export const WOCHEN = 12;
export const ALGEN_RUNDEN = 4;
export const ALGEN_FEHLER = 3;
/** Das Sonnensegel wird erst ab dieser Woche geliefert (Wochennummer ab 1) */
export const SEGEL_AB = 4;
/** Der Filter verstopft: höchstens so oft einsetzbar */
export const FILTER_MAX = 2;

export interface AlgenRunde {
  stufe: AlgenStufe;
  start: number;
  /** Wachstumsrate je Woche, z. B. 0,4 für 40 % */
  rate: number;
  /** Filter nimmt so viele Einheiten weg */
  filter: number;
  /** Sperre senkt die Rate um so viele Prozentpunkte (als Dezimalzahl, 0,15 = 15 Prozentpunkte) */
  sperre: number;
  segel: number;
  kosten: Record<Massnahme, number>;
  /** erlaubte Massnahmen in dieser Stufe */
  erlaubt: Massnahme[];
  budget: number;
  /** Stufe 2 und 3: Punkte, die jede Woche neu dazukommen (Sparen erlaubt). Bis Woche w sind höchstens einnahme · w Punkte ausgegeben. */
  einnahme: number | null;
  schwelle: number;
  /** nur Stufe 3: in keiner Woche darüber */
  hoechst: number | null;
  /** Vorschau des Verlaufs beim Planen (nur Stufe 1) */
  vorschau: boolean;
  /** günstigster Plan (für die Rückmeldung nach dem Erfolg) */
  bestKosten: number;
}

export const NAMEN: Record<Massnahme, string> = { filter: "Filter", sperre: "Nährstoffsperre", segel: "Sonnensegel" };

export function plaeneKosten(r: Pick<AlgenRunde, "kosten">, plan: Plan): number {
  let k = 0;
  for (const m of plan) if (m) k += r.kosten[m];
  return k;
}

/** Algenmenge am Ende jeder Woche (Index 0 = Start). Maßnahme der Woche gilt am Wochenanfang, danach wächst alles. */
export function verlauf(r: Pick<AlgenRunde, "start" | "rate" | "filter" | "sperre" | "segel">, plan: Plan): number[] {
  const a = [r.start];
  let rate = r.rate;
  let menge = r.start;
  for (let w = 0; w < WOCHEN; w++) {
    const m = plan[w] ?? null;
    if (m === "filter") menge = Math.max(0, menge - r.filter);
    if (m === "sperre") rate = Math.max(0, rate - r.sperre);
    if (m === "segel") rate = Math.max(0, rate - r.segel);
    menge *= 1 + rate;
    a.push(menge);
  }
  return a;
}

export const leerPlan = (): Plan => Array.from({ length: WOCHEN }, () => null);

/** Regelverstoß beim Planen (Sperre und Segel nur je einmal), sonst null */
export function planFehler(r: Pick<AlgenRunde, "erlaubt">, plan: Plan): string | null {
  const zaehle = (m: Massnahme) => plan.filter((x) => x === m).length;
  if (plan.slice(0, SEGEL_AB - 1).includes("segel")) return `Das Sonnensegel wird erst ab Woche ${SEGEL_AB} geliefert.`;
  if (zaehle("filter") > FILTER_MAX) return `Der Filter verstopft. Du kannst ihn höchstens ${FILTER_MAX}-mal einsetzen.`;
  if (zaehle("sperre") > 1) return "Die Nährstoffsperre kannst du nur einmal bauen. Sie wirkt dann in jeder weiteren Woche.";
  if (zaehle("segel") > 1) return "Das Sonnensegel kannst du nur einmal spannen. Es wirkt dann in jeder weiteren Woche.";
  for (const m of plan) if (m && !r.erlaubt.includes(m)) return `${NAMEN[m]} gibt es in dieser Runde nicht.`;
  return null;
}

export type Urteil = { ok: true } | { ok: false; grund: "budget" | "wochen" | "ende" | "hoechst"; woche?: number; wert?: number };

export function urteil(r: AlgenRunde, plan: Plan): Urteil {
  if (plaeneKosten(r, plan) > r.budget) return { ok: false, grund: "budget" };
  if (r.einnahme != null) {
    let summe = 0;
    for (let w = 1; w <= WOCHEN; w++) {
      const m = plan[w - 1];
      if (m) summe += r.kosten[m];
      if (summe > r.einnahme * w) return { ok: false, grund: "wochen", woche: w, wert: summe };
    }
  }
  const v = verlauf(r, plan);
  if (r.hoechst != null) {
    for (let w = 1; w <= WOCHEN; w++) if (v[w] > r.hoechst) return { ok: false, grund: "hoechst", woche: w, wert: v[w] };
  }
  if (v[WOCHEN] > r.schwelle) return { ok: false, grund: "ende", woche: WOCHEN, wert: v[WOCHEN] };
  return { ok: true };
}

/** Günstigster Plan, der die Bedingungen erfüllt (Durchprobieren; Sperre und Segel je höchstens einmal, Filter bis zu zweimal). */
export function besterPlan(r: Omit<AlgenRunde, "bestKosten">, maxKosten = 16): { plan: Plan; kosten: number } | null {
  let best = null as { plan: Plan; kosten: number } | null;
  const pruefe = (plan: Plan, kosten: number) => {
    if (best && kosten >= best.kosten) return;
    if (urteil({ ...r, budget: 1e9, bestKosten: 0 }, plan).ok) best = { plan: [...plan], kosten };
  };
  const woche = (erlaubt: boolean): (number | null)[] => (erlaubt ? [null, ...Array.from({ length: WOCHEN }, (_, i) => i)] : [null]);
  const kombis = (n: number, von: number, bis: number): number[][] => {
    if (n === 0) return [[]];
    const out: number[][] = [];
    for (let i = von; i < bis; i++) for (const rest of kombis(n - 1, i + 1, bis)) out.push([i, ...rest]);
    return out;
  };
  for (const ws of woche(r.erlaubt.includes("sperre"))) {
    for (const wg of woche(r.erlaubt.includes("segel")).filter((x) => x === null || x >= SEGEL_AB - 1)) {
      if (ws !== null && ws === wg) continue;
      const grund = (ws !== null ? r.kosten.sperre : 0) + (wg !== null ? r.kosten.segel : 0);
      if (grund > maxKosten) continue;
      const kMax = r.erlaubt.includes("filter") ? Math.min(FILTER_MAX, Math.floor((maxKosten - grund) / r.kosten.filter)) : 0;
      for (let k = 0; k <= kMax; k++) {
        const kosten = grund + k * r.kosten.filter;
        if (best && kosten >= best.kosten) break;
        for (const fw of kombis(k, 0, WOCHEN)) {
          if (fw.includes(ws ?? -1) || fw.includes(wg ?? -1)) continue;
          const plan = leerPlan();
          if (ws !== null) plan[ws] = "sperre";
          if (wg !== null) plan[wg] = "segel";
          for (const w of fw) plan[w] = "filter";
          pruefe(plan, kosten);
        }
      }
    }
  }
  return best as { plan: Plan; kosten: number } | null;
}

const wahl = <T,>(rnd: () => number, xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)];

/** Neue Runde: Werte würfeln, bis es einen Plan gibt, der gerade so ins Budget passt (Budget = günstigster Plan + Spielraum). */
export function algenRunde(stufe: AlgenStufe, rnd: () => number = Math.random): AlgenRunde {
  const spielraum = stufe === 1 ? 1 : stufe === 2 ? 2 : 0;
  const art = stufe === 1 ? wahl(rnd, ["fs", "ffs"]) : null;
  for (let versuch = 0; versuch < 1500; versuch++) {
    const rate = stufe === 1 ? wahl(rnd, [0.3, 0.4, 0.5]) : stufe === 2 ? wahl(rnd, [0.25, 0.3, 0.4, 0.5, 0.6]) : wahl(rnd, [0.4, 0.5, 0.6, 0.7]);
    const start = stufe === 3 ? wahl(rnd, [50, 100, 200]) : 100;
    // höchstens 40 % der Startmenge: zwei frühe Filter räumen den See nie leer, das Wachstum spielt immer eine Rolle
    const filter = Math.round(start * wahl(rnd, stufe === 1 ? [0.2, 0.25, 0.3, 0.35, 0.4] : [0.2, 0.3, 0.4]));
    const sperre = wahl(rnd, stufe === 1 ? [0.1, 0.15, 0.2, 0.25, 0.3] : [0.1, 0.15, 0.2]);
    const segel = wahl(rnd, [0.05, 0.05, 0.1]);
    const kosten: Record<Massnahme, number> = { filter: wahl(rnd, [2, 3]), sperre: wahl(rnd, [4, 5, 6]), segel: wahl(rnd, [2, 3]) };
    const erlaubt: Massnahme[] = stufe === 1 ? ["filter", "sperre"] : ["filter", "sperre", "segel"];
    const ohne = verlauf({ start, rate, filter, sperre, segel }, leerPlan())[WOCHEN];
    const schwelle = wahl(rnd, [500, 800, 1000, 1500, 2000]);
    if (ohne < schwelle * 3) continue; // ohne Maßnahmen muss es deutlich zu viel sein
    const hoechst = stufe === 3 ? wahl(rnd, [schwelle * 2, schwelle * 3]) : null;
    const einnahme = stufe === 1 ? null : 3;
    const grundlage = { stufe, start, rate, filter, sperre, segel, kosten, erlaubt, budget: 0, einnahme, schwelle, hoechst, vorschau: stufe === 1 };
    const best = besterPlan(grundlage, stufe === 1 ? 18 : 16);
    if (!best || best.kosten < 4 || best.kosten > 14) continue;
    // Stufe 1: „zweimal filtern, gleich zu Beginn“ darf nie ohne Rechnen gewinnen
    if (stufe === 1 && urteil({ ...grundlage, budget: best.kosten + spielraum, bestKosten: 0 }, ["filter", "filter", ...leerPlan().slice(2)]).ok) continue;
    // der günstigste Plan darf nicht ein Plan sein, den man ohne Rechnen findet: mindestens zwei Maßnahmen
    if (best.plan.filter(Boolean).length < 2) continue;
    const budget = best.kosten + spielraum;
    // Stufe 1: mal gewinnen zwei Filter, mal Sperre und Filter, mal alle drei. Sonst reicht immer derselbe Handgriff.
    if (art && art !== best.plan.filter(Boolean).map((m) => m![0]).sort().join("")) continue;
    return { ...grundlage, budget, bestKosten: best.kosten };
  }
  throw new Error("Keine passende Algen-Runde gefunden");
}

/** Auf zwei gültige Stellen runden („etwa 1 800“), damit die Rückmeldung keine genaue Messung ist */
const grob = (n: number) => { const e = Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.max(n, 1))) - 1)); return Math.round(n / e) * e; };

/** Hinweis nach einem gescheiterten Plan: Denkanstoß mit den Zahlen der Aufgabe, ohne den Plan zu verraten */
export function algenHinweis(r: AlgenRunde, plan: Plan, u: Exclude<Urteil, { ok: true }>, fmt: (n: number) => string): string {
  const v = verlauf(r, plan);
  if (u.grund === "budget") return `Dein Plan kostet ${plaeneKosten(r, plan)} Punkte, das Budget sind ${r.budget}. Welche Maßnahme bringt dir für ihren Preis am meisten?`;
  if (u.grund === "wochen") return `Bis Woche ${u.woche} sind erst ${(r.einnahme ?? 0) * (u.woche ?? 1)} Punkte da, dein Plan gibt schon ${u.wert} aus. Die Punkte kommen jede Woche nur nach und nach dazu.`;
  if (u.grund === "hoechst") return `In Woche ${u.woche} sind es etwa ${fmt(grob(u.wert ?? 0))} Algen, erlaubt sind höchstens ${fmt(r.hoechst ?? 0)}. Die Algen sind schon vorher zu stark gewachsen.`;
  const nutzt = plan.filter((m) => m === "filter").length;
  const raten = plan.filter((m) => m === "sperre" || m === "segel").length;
  let zusatz = "";
  if (nutzt > 0 && raten === 0) zusatz = ` Ein Filter nimmt nur ${fmt(r.filter)} weg, dann wächst der Rest wieder.`;
  else if (raten > 0 && nutzt === 0) zusatz = " Prüfe, ob die Algen zu Beginn nicht schon zu viele sind, bevor die Rate sinkt.";
  else if (nutzt === 0 && raten === 0) zusatz = ` Ohne Maßnahmen wächst die Menge jede Woche mit dem Faktor ${(1 + r.rate).toString().replace(".", ",")}.`;
  else zusatz = " Wann nützt dir welche Maßnahme am meisten, früh oder spät?";
  const ziel = v[WOCHEN] > r.schwelle * 4 ? "mehr als das Vierfache der erlaubten Menge" : v[WOCHEN] > r.schwelle * 2 ? "mehr als das Doppelte der erlaubten Menge" : `etwa ${fmt(grob(v[WOCHEN]))} Algen, erlaubt sind ${fmt(r.schwelle)}`;
  return `Nach Woche ${WOCHEN} sind es ${ziel}.${zusatz}`;
}
