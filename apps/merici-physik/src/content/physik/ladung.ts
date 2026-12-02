// Geladene Körper (Format „ladung“, Klasse 7): Prüfung der Lücke (gap: "ladung"), Leer- und Lösungseingabe, Text für Lehrkraft und Protokoll.
// Physik: Es wandern nur Elektronen (negativ), die positiven Ladungen bleiben im Körper. Wer Elektronen aufnimmt, ist negativ geladen (Überschuss),
// wer sie abgibt, positiv (Mangel). Die Gesamtladung bleibt gleich. Gleichnamige Ladungen stoßen sich ab, ungleichnamige ziehen sich an; ein
// ungeladener Körper wird von einem geladenen angezogen (Ladungsverschiebung, nur qualitativ), zwei ungeladene Körper wirken nicht aufeinander.
// Gerechnet wird nur mit ganzen Elektronen, nie mit Pixeln.
import type { GapInput, GapVerdict, LadungArt, LadungBeobachtung, LadungContent, LadungGap, LadungKoerper } from "../types";

type LadungInput = Extract<GapInput, { kind: "ladung" }>;
export type Zeichen = 1 | 2 | 3;

/** Bezeichnung mit Artikel: g = Geschlecht (m, f, n) oder p (Mehrzahl) */
const ART_NAME: Record<LadungArt, { w: string; g: "m" | "f" | "n" | "p" }> = {
  ballon: { w: "Luftballon", g: "m" },
  kunststoffstab: { w: "Kunststoffstab", g: "m" },
  glasstab: { w: "Glasstab", g: "m" },
  folie: { w: "Folienstreifen", g: "m" },
  wolltuch: { w: "Wolltuch", g: "n" },
  papier: { w: "Papierschnipsel", g: "m" },
  haare: { w: "Haare", g: "p" },
  kamm: { w: "Kamm", g: "m" },
  kugel: { w: "Kugel", g: "f" },
};
const ARTIKEL = { m: "der", f: "die", n: "das", p: "die" } as const;

/** Kurzname eines Körpers ohne Artikel („Luftballon“, „Körper A“) */
export const koerperName = (k: LadungKoerper): string => (k.name ? (k.name.length <= 2 ? `Körper ${k.name}` : k.name) : ART_NAME[k.art].w);
const mitName = (k: LadungKoerper) => !!k.name;
/** Kurzname für Sätze über mehrere Körper: Buchstaben ohne „Körper“ („A“), sonst wie koerperName */
export const kurzName = (k: LadungKoerper): string => (k.name && k.name.length <= 2 ? k.name : koerperName(k));
/** mit Artikel, klein („der Luftballon“) */
export const der = (k: LadungKoerper): string => (mitName(k) ? koerperName(k) : `${ARTIKEL[ART_NAME[k.art].g]} ${ART_NAME[k.art].w}`);
/** mit Artikel, groß am Satzanfang */
export const Der = (k: LadungKoerper): string => { const t = der(k); return t.charAt(0).toUpperCase() + t.slice(1); };
const plural = (k: LadungKoerper) => !mitName(k) && ART_NAME[k.art].g === "p";
const ist = (k: LadungKoerper) => (plural(k) ? "sind" : "ist");
const hat = (k: LadungKoerper) => (plural(k) ? "haben" : "hat");
const gibt = (k: LadungKoerper) => (plural(k) ? "geben" : "gibt");
const nimmt = (k: LadungKoerper) => (plural(k) ? "nehmen" : "nimmt");
/** „vom Luftballon“, „von der Kugel“, „von den Haaren“ und „zum Luftballon“, „zur Kugel“, „zu den Haaren“ */
const dativ = (k: LadungKoerper, m: string, f: string, p: string): string => {
  if (mitName(k)) return `${m} ${koerperName(k)}`;
  const g = ART_NAME[k.art].g;
  return g === "f" ? `${f} ${koerperName(k)}` : g === "p" ? `${p} ${koerperName(k)}n` : `${m} ${koerperName(k)}`;
};
const vonK = (k: LadungKoerper) => dativ(k, "vom", "von der", "von den");
const zuK = (k: LadungKoerper) => dativ(k, "zum", "zur", "zu den");

/** Zahl und Wort: „1 Elektron“, „3 Elektronen“ */
export const elektronenWort = (n: number) => `${n} ${n === 1 ? "Elektron" : "Elektronen"}`;

export const MAX_PLUS = 8;
/** Zahl der Plus- und Minuszeichen eines neutralen Körpers in der Zeichnung (Papierschnipsel kleiner) */
export const grundZahl = (k: LadungKoerper) => (k.art === "papier" ? 4 : k.art === "folie" || k.art === "kamm" ? 5 : 6);

/** 1 = positiv, 2 = negativ, 3 = neutral */
export const zeichenWert = (e: number): Zeichen => (e < 0 ? 1 : e > 0 ? 2 : 3);
export const ZEICHEN_WORT: Record<Zeichen, string> = { 1: "positiv", 2: "negativ", 3: "neutral" };
export const vorzeichenText = (e: number) => ZEICHEN_WORT[zeichenWert(e)];
/** „negativ geladen“, „positiv geladen“, „ungeladen“ */
export const geladenText = (e: number) => (e === 0 ? "ungeladen" : `${vorzeichenText(e)} geladen`);

// ---------------------------------------------------------------------------
// Geometrie der Zeichen: wie viele Plus- und Minuszeichen sind zu sehen?

/** Anzahl der Pluszeichen (immer gleich), der Elektronen (Minus) und der Plätze, an denen ein Elektron fehlt */
export function zeichenAnzahl(k: LadungKoerper, e: number): { plus: number; minus: number; fehlt: number } {
  const g = grundZahl(k);
  return { plus: g, minus: Math.max(0, g + e), fehlt: Math.max(0, -e) };
}

// ---------------------------------------------------------------------------
// Wirkung zwischen zwei Körpern

/** Wirkung zweier Körper: 1 ziehen sich an, 2 stoßen sich ab, 3 keine Kraft (beide ungeladen) */
export function wirkungWahr(ea: number, eb: number): 1 | 2 | 3 {
  const za = zeichenWert(ea), zb = zeichenWert(eb);
  if (za === 3 && zb === 3) return 3;
  return za === zb ? 2 : 1;
}

/** passt die Beobachtung zu den gewählten Zeichen (1 positiv, 2 negativ, 3 neutral)? */
export const beobachtungPasst = (w: LadungBeobachtung["wirkung"], za: Zeichen, zb: Zeichen) => (w === "abstossen" ? za === zb && za !== 3 : za !== zb);

export const paareVon = (gap: LadungGap): [number, number][] => gap.paare ?? gap.koerper.slice(1).map((_, i) => [i, i + 1] as [number, number]);
/** Gibt es ein Paar mit einem ungeladenen Körper (dann gibt es die Antwort „keine Kraft“)? */
export const mitKeine = (gap: LadungGap) => paareVon(gap).some(([a, b]) => gap.koerper[a]!.e === 0 || gap.koerper[b]!.e === 0);

// ---------------------------------------------------------------------------
// Reiben

export const schrittVon = (gap: LadungGap) => gap.schritt ?? 1;
export const maxStriche = (gap: LadungGap) => gap.max ?? 8;
export const abgeberVon = (gap: LadungGap): 0 | 1 => gap.abgeber ?? 1;
/** Elektronenüberschuss beider Körper nach n Strichen (Körper 0 und 1, die übrigen unverändert) */
export function eNach(gap: LadungGap, striche: number): number[] {
  const ab = abgeberVon(gap), s = striche * schrittVon(gap);
  return gap.koerper.map((k, i) => (i === ab ? k.e - s : i === 1 - ab ? k.e + s : k.e));
}
/** Die richtige Vermutung: 1 = Elektronen wandern vom ersten zum zweiten Körper, 2 = vom zweiten zum ersten */
export const richtungWahr = (gap: LadungGap): 1 | 2 => (abgeberVon(gap) === 0 ? 1 : 2);

/** Zahl der Striche bis zum Ziel (Fehler, wenn das Ziel nicht erreichbar ist) */
export function zielStriche(gap: LadungGap): number {
  const z = gap.ziel;
  if (!z) return Math.min(3, maxStriche(gap));
  const k = gap.koerper[z.koerper];
  if (!k) throw new Error("Ladung: Zielkörper gibt es nicht");
  const ab = abgeberVon(gap);
  const proStrich = (z.koerper === ab ? -1 : z.koerper === 1 - ab ? 1 : 0) * schrittVon(gap);
  const diff = z.e - k.e;
  if (proStrich === 0 || diff === 0 || diff % proStrich !== 0 || diff / proStrich < 1 || diff / proStrich > maxStriche(gap)) throw new Error("Ladung: Ziel mit den Strichen nicht erreichbar");
  return diff / proStrich;
}

/** Ziel in Worten: „3 Elektronen zu viel“ / „2 Elektronen zu wenig“ */
export const zielWort = (e: number) => (e >= 0 ? `${elektronenWort(e)} zu viel` : `${elektronenWort(-e)} zu wenig`);

export const ladungLeer = (gap: LadungGap): LadungInput => ({
  kind: "ladung",
  striche: 0,
  richtung: 0,
  wirkung: gap.modus === "wirkung" ? paareVon(gap).map(() => 0) : [],
  zeichen: gap.modus === "zeichen" ? gap.koerper.map(() => 0) : [],
});

/** eine Lösung: reiben = nötige Striche und richtige Richtung; wirkung = wahre Wirkungen; zeichen = wahre Zeichen (feste Körper bleiben leer) */
export function ladungSolution(gap: LadungGap): LadungInput {
  const leer = ladungLeer(gap);
  if (gap.modus === "reiben") return { ...leer, striche: zielStriche(gap), richtung: gap.richtungWaehlen ? richtungWahr(gap) : 0 };
  if (gap.modus === "zeichen") return { ...leer, zeichen: gap.koerper.map((k) => (k.fest ? 0 : zeichenWert(k.e))) };
  return { ...leer, wirkung: paareVon(gap).map(([a, b]) => wirkungWahr(gap.koerper[a]!.e, gap.koerper[b]!.e)) };
}

/**
 * Prüft den Aufbau einer Lücke (für Selbsttest und Generatoren): null = in Ordnung, sonst ein Satz, was nicht stimmt.
 * zeichen mit Beobachtungen: genau eine Lösung; die Beobachtungen müssen zur wahren Ladung passen.
 */
export function ladungAufbauFehler(gap: LadungGap): string | null {
  const m = gap.koerper;
  if (m.length < 1 || m.length > 5) return "1 bis 5 Körper";
  if (m.some((k) => !Number.isInteger(k.e) || Math.abs(k.e) > 6)) return "e ganzzahlig, höchstens 6 Elektronen Überschuss oder Mangel";
  if (gap.modus === "reiben") {
    if (m.length < 2) return "Reiben braucht zwei Körper";
    try { zielStriche(gap); } catch (e) { return (e as Error).message; }
    const ende = eNach(gap, zielStriche(gap));
    if (ende.some((e) => Math.abs(e) > 8)) return "zu viele Elektronen für die Zeichnung";
    if (eNach(gap, 0).reduce((s, e) => s + e, 0) !== ende.reduce((s, e) => s + e, 0)) return "Gesamtladung ändert sich";
    return null;
  }
  if (gap.modus === "wirkung") {
    if (paareVon(gap).some(([a, b]) => !m[a] || !m[b] || a === b)) return "Paar mit unbekanntem Körper";
    if (gap.anzeige === "keine") return "Wirkung braucht sichtbare Zeichen";
    return null;
  }
  const bs = gap.beobachtungen ?? [];
  if (bs.some((b) => !m[b.a] || !m[b.b] || b.a === b.b)) return "Beobachtung mit unbekanntem Körper";
  if (bs.length === 0) return gap.anzeige === "keine" ? "zeichen ohne Beobachtungen braucht sichtbare Zeichen" : null;
  if (bs.some((b) => !beobachtungPasst(b.wirkung, zeichenWert(m[b.a]!.e), zeichenWert(m[b.b]!.e)))) return "Beobachtung passt nicht zur Ladung";
  return ladungLoesungen(gap) === 1 ? null : `Beobachtungen führen auf ${ladungLoesungen(gap)} Lösungen statt einer`;
}

/** Zahl der Zeichenverteilungen (positiv, negativ, neutral je nicht festem Körper), die alle Beobachtungen erfüllen */
export function ladungLoesungen(gap: LadungGap): number {
  const m = gap.koerper, bs = gap.beobachtungen ?? [];
  const frei = m.flatMap((k, i) => (k.fest ? [] : [i]));
  let n = 0;
  const z: Zeichen[] = m.map((k) => zeichenWert(k.e));
  const rek = (j: number) => {
    if (j === frei.length) { if (bs.every((b) => beobachtungPasst(b.wirkung, z[b.a]!, z[b.b]!))) n++; return; }
    for (const w of [1, 2, 3] as const) { z[frei[j]!] = w; rek(j + 1); }
  };
  rek(0);
  return n;
}

// ---------------------------------------------------------------------------
// Prüfung

const nrw = (gap: LadungGap, i: number) => kurzName(gap.koerper[i]!);

export function checkLadungGap(gap: LadungGap, input: LadungInput): GapVerdict {
  const m = gap.koerper;
  if (gap.modus === "reiben") return checkReiben(gap, input);
  if (gap.modus === "wirkung") {
    const paare = paareVon(gap);
    const w = paare.map((_, i) => input.wirkung[i] ?? 0);
    if (w.every((x) => x === 0)) return { status: "empty" };
    if (w.some((x) => x === 0)) return { status: "remark", message: "Wähle noch für jedes Paar, was passiert.", code: "ladung.unfertig", tag: "Wahl fehlt" };
    for (let i = 0; i < paare.length; i++) {
      const [a, b] = paare[i]!;
      const ka = m[a]!, kb = m[b]!;
      const wahr = wirkungWahr(ka.e, kb.e);
      if (w[i] === wahr) continue;
      const neutral = ka.e === 0 || kb.e === 0;
      const paar = `${Der(ka)} und ${der(kb)}`;
      if (wahr === 3) return { status: "error", message: `${paar} sind beide ungeladen. Ohne Ladung gibt es keine Kraft zwischen ihnen.`, code: "ladung.beide-neutral", tag: "beide ungeladen" };
      if (wahr === 1 && neutral) {
        const geladen = ka.e === 0 ? kb : ka, ungeladen = ka.e === 0 ? ka : kb;
        return { status: "error", message: `${Der(ungeladen)} ${ist(ungeladen)} ungeladen, ${der(geladen)} aber geladen. Ein geladener Körper zieht einen ungeladenen an: Im ungeladenen Körper verschieben sich Ladungen ein wenig, und die nähere Seite hat dann die entgegengesetzte Ladung. Wie bei Papierschnipseln am geriebenen Luftballon.`, code: "ladung.neutral-angezogen", tag: "ungeladen wird angezogen" };
      }
      if (wahr === 2) {
        const z = vorzeichenText(ka.e);
        return { status: "error", message: `${paar} sind beide ${z} geladen. Gleichnamige Ladungen stoßen sich ab.`, code: "ladung.gleichnamig-abstossen", tag: "gleichnamig" };
      }
      return { status: "error", message: `${Der(ka)} ${ist(ka)} ${vorzeichenText(ka.e)}, ${der(kb)} ${ist(kb)} ${vorzeichenText(kb.e)} geladen. Ungleichnamige Ladungen ziehen sich an.`, code: "ladung.ungleichnamig-anziehen", tag: "ungleichnamig" };
    }
    return { status: "ok" };
  }
  // zeichen
  const gefragt = m.flatMap((k, i) => (k.fest ? [] : [i]));
  const z = gefragt.map((i) => input.zeichen[i] ?? 0);
  if (z.every((x) => x === 0)) return { status: "empty" };
  if (z.some((x) => x === 0)) return { status: "remark", message: "Wähle noch für jeden Körper positiv, negativ oder neutral.", code: "ladung.unfertig", tag: "Wahl fehlt" };
  const gewaehlt = (i: number): Zeichen => (m[i]!.fest ? zeichenWert(m[i]!.e) : (input.zeichen[i] as Zeichen));
  const bs = gap.beobachtungen ?? [];
  // 1. Widerspruch zu einer Beobachtung
  for (const b of bs) {
    const za = gewaehlt(b.a), zb = gewaehlt(b.b);
    if (beobachtungPasst(b.wirkung, za, zb)) continue;
    const paar = `${nrw(gap, b.a)} und ${nrw(gap, b.b)}`;
    if (b.wirkung === "abstossen") {
      if (za === 3 || zb === 3) return { status: "error", message: `${paar} stoßen sich ab. Ein ungeladener Körper wird nie abgestoßen, nur angezogen. Abstoßen können sich nur zwei Körper mit gleichnamiger Ladung.`, code: "ladung.neutral-angezogen", tag: "ungeladen wird angezogen" };
      return { status: "error", message: `${paar} stoßen sich ab. Das geht nur bei gleichnamiger Ladung: beide positiv oder beide negativ. Bei dir haben sie verschiedene Ladungen.`, code: "ladung.gleichnamig-abstossen", tag: "gleichnamig" };
    }
    if (za === 3 && zb === 3) return { status: "error", message: `${paar} ziehen sich an. Zwei ungeladene Körper wirken nicht aufeinander: Mindestens einer von beiden muss geladen sein.`, code: "ladung.beide-neutral", tag: "beide ungeladen" };
    return { status: "error", message: `${paar} ziehen sich an. Bei dir haben sie dieselbe Ladung, und gleichnamige Ladungen stoßen sich ab. Ungleichnamige Ladungen ziehen sich an.`, code: "ladung.ungleichnamig-anziehen", tag: "ungleichnamig" };
  }
  // 2. Elektronenbild: Überschuss = negativ, Mangel = positiv
  for (const i of gefragt) {
    const wahr = zeichenWert(m[i]!.e), wahl = gewaehlt(i);
    if (wahl === wahr) continue;
    const k = m[i]!;
    if (gap.anzeige !== "keine" && bs.length === 0) {
      if (wahr === 2 && wahl === 1) return { status: "error", message: `${Der(k)} ${hat(k)} Elektronen dazubekommen. Elektronen sind negativ, also gibt es mehr Minuszeichen als Pluszeichen: Der Körper ist negativ geladen.`, code: "ladung.positiv-dazu", tag: "positiv = Elektronen dazu" };
      if (wahr === 1 && wahl === 2) return { status: "error", message: `${Der(k)} ${hat(k)} Elektronen abgegeben. Dann gibt es mehr Pluszeichen als Minuszeichen: Der Körper ist positiv geladen.`, code: "ladung.negativ-fehlt", tag: "negativ = Elektronen fehlen" };
      if (wahr === 3) return { status: "error", message: `Bei ${der(k)} gibt es genauso viele Pluszeichen wie Minuszeichen. Dann ist der Körper ungeladen, also neutral.`, code: "ladung.neutral-verwechselt", tag: "neutral verwechselt" };
      return { status: "error", message: `Bei ${der(k)} gibt es nicht gleich viele Plus- und Minuszeichen. Dann ist der Körper nicht neutral. Zähle, welche Zeichen überwiegen.`, code: "ladung.neutral-verwechselt", tag: "neutral verwechselt" };
    }
    return { status: "error", message: `Die Beobachtungen reichen so nicht aus: ${nrw(gap, i)} muss anders geladen sein. Prüfe, was zu jedem Paar passt.`, code: "ladung.zeichen-falsch", tag: "Ladung falsch" };
  }
  return { status: "ok" };
}

function checkReiben(gap: LadungGap, input: LadungInput): GapVerdict {
  const m = gap.koerper;
  const ab = abgeberVon(gap);
  const geber = m[ab]!, nehmer = m[1 - ab]!;
  if (gap.richtungWaehlen) {
    if (input.richtung === 0) return input.striche === 0 ? { status: "empty" } : { status: "remark", message: "Sag erst vorher, wohin die Elektronen wandern. Danach siehst du beim Reiben, ob du recht hattest.", code: "ladung.unfertig", tag: "Vermutung fehlt" };
    if (input.richtung !== richtungWahr(gap)) {
      return { status: "error", message: `Die Elektronen wandern andersherum: ${Der(geber)} ${gibt(geber)} Elektronen ab, ${der(nehmer)} ${nimmt(nehmer)} sie auf. Nur Elektronen können wandern, die positiven Ladungen bleiben im Körper. Wer Elektronen bekommt, wird negativ.`, code: "ladung.richtung-vertauscht", tag: "Richtung vertauscht" };
    }
    if (input.striche === 0) return { status: "remark", message: "Reibe jetzt und beobachte, wohin die Elektronen wandern.", code: "ladung.unfertig", tag: "noch nicht gerieben" };
  }
  if (input.striche === 0) return { status: "empty" };
  if (!gap.ziel) return { status: "ok" };
  const noetig = zielStriche(gap);
  if (input.striche === noetig) return { status: "ok" };
  const jetzt = eNach(gap, input.striche)[gap.ziel.koerper]!;
  const z = m[gap.ziel.koerper]!;
  const jetztText = jetzt === 0 ? `${Der(z)} ${ist(z)} ungeladen` : `${Der(z)} ${hat(z)} ${zielWort(jetzt)}`;
  return input.striche < noetig
    ? { status: "error", message: `Noch nicht genug gerieben: ${jetztText}. Mit jedem Reiben wandert ${schrittVon(gap) === 1 ? "ein Elektron" : elektronenWort(schrittVon(gap))} weiter.`, code: "ladung.zu-wenig-gerieben", tag: "zu wenig gerieben" }
    : { status: "error", message: `Zu weit gerieben: ${jetztText}. Beginne von vorn und zähle die wandernden Elektronen mit.`, code: "ladung.zu-viel-gerieben", tag: "zu weit gerieben" };
}

// ---------------------------------------------------------------------------
// Text

const kurz = (k: LadungKoerper) => `${koerperName(k)} (${e0Text(k.e)})`;
const e0Text = (e: number) => (e === 0 ? "ungeladen" : e > 0 ? `negativ, ${zielWort(e)}` : `positiv, ${zielWort(e)}`);
const wirkungsWort = (w: number) => (w === 1 ? "ziehen sich an" : w === 2 ? "stoßen sich ab" : "keine Kraft");

/** Text der Aufgabe (Lehrkraft, KI, Protokoll); mark umschließt eine Antwort */
export function ladungText(c: Pick<LadungContent, "draw" | "koerper" | "anzeige">, mark: (answer: string) => string): string {
  const gap = c.draw;
  if (!gap) { const ks = c.koerper ?? []; return `${ks.some((k) => k.e === 0) ? "Körper" : "Geladene Körper"}: ${ks.map(kurz).join("; ")}`; }
  const m = gap.koerper;
  if (gap.modus === "reiben") {
    const ab = abgeberVon(gap);
    const basis = `Reiben: ${koerperName(m[0]!)} und ${koerperName(m[1]!)} werden aneinander gerieben, Elektronen wandern ${vonK(m[ab]!)} ${zuK(m[1 - ab]!)} (${schrittVon(gap) === 1 ? "ein Elektron" : elektronenWort(schrittVon(gap))} je Strich)`;
    const vor = gap.richtungWaehlen ? `; Vermutung ${mark(`Elektronen wandern ${vonK(m[ab]!)} ${zuK(m[1 - ab]!)}`)}` : "";
    const ziel = gap.ziel ? `; Ziel: ${koerperName(m[gap.ziel.koerper]!)} ${gap.ziel.e === 0 ? `${ist(m[gap.ziel.koerper]!)} ungeladen` : `${hat(m[gap.ziel.koerper]!)} ${zielWort(gap.ziel.e)}`}; ${mark(`${zielStriche(gap)} Striche`)}` : "; Versuch ohne Ziel (Papierschnipsel zeigen die Wirkung)";
    return `${basis}${vor}${ziel}`;
  }
  if (gap.modus === "wirkung") {
    // gleiche Körperarten unterscheidbar machen („Kugel A“, „Kugel B“)
    const mn = m.map((k, i) => (!k.name && m.filter((x) => x.art === k.art && !x.name).length > 1 ? { ...k, name: `${koerperName(k)} ${"ABCD"[i]}` } : k));
    return `Körper hängen nebeneinander: ${mn.map(kurz).join("; ")}; Wirkung je Paar: ${paareVon(gap).map(([a, b]) => `${koerperName(mn[a]!)} und ${koerperName(mn[b]!)} ${mark(wirkungsWort(wirkungWahr(m[a]!.e, m[b]!.e)))}`).join(", ")}`;
  }
  const bs = (gap.beobachtungen ?? []).map((b) => `${nrw(gap, b.a)} und ${nrw(gap, b.b)} ${b.wirkung === "anziehen" ? "ziehen sich an" : "stoßen sich ab"}`);
  const sicht = gap.anzeige === "keine" ? "Körper" : gap.anzeige === "gesamt" ? "Körper mit Gesamtzeichen" : "Körper mit Plus- und Minuszeichen";
  return `${sicht}: ${m.map((k) => (k.fest ? `${koerperName(k)} (${vorzeichenText(k.e)}, vorgegeben)` : gap.anzeige === "keine" ? koerperName(k) : kurz(k))).join("; ")}${bs.length ? `; Beobachtungen: ${bs.join("; ")}` : ""}; Ladung: ${m.flatMap((k) => (k.fest ? [] : [`${koerperName(k)} ${mark(vorzeichenText(k.e))}`])).join(", ")}`;
}

/** Eingabetext (Lehrkraft-Auswertung) */
export function ladungEingabeText(gap: LadungGap, input: LadungInput): string | null {
  const m = gap.koerper;
  if (gap.modus === "reiben") {
    const teile: string[] = [];
    if (gap.richtungWaehlen && input.richtung !== 0) {
      const ab = input.richtung === 1 ? 0 : 1;
      teile.push(`Vermutung: Elektronen wandern ${vonK(m[ab]!)} ${zuK(m[1 - ab]!)}`);
    }
    if (input.striche > 0) teile.push(`${input.striche} ${input.striche === 1 ? "Strich" : "Striche"} gerieben`);
    return teile.length ? teile.join("; ") : null;
  }
  if (gap.modus === "wirkung") {
    const t = paareVon(gap).flatMap(([a, b], i) => (input.wirkung[i] ? [`${koerperName(m[a]!)} und ${koerperName(m[b]!)}: ${wirkungsWort(input.wirkung[i]!)}`] : []));
    return t.length ? t.join("; ") : null;
  }
  const t = m.flatMap((k, i) => (!k.fest && input.zeichen[i] ? [`${koerperName(k)}: ${ZEICHEN_WORT[input.zeichen[i] as Zeichen]}`] : []));
  return t.length ? t.join("; ") : null;
}
