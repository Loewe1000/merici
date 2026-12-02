// Selbsttest des Energieflussbildes mit Bandbreiten (sankey.ts, blocks/phy7-haus.ts sankeyHaus) und des Typenschilds (typenschild.ts):
// Musterlösung richtig, typische falsche Eingaben mit eigener Rückmeldung und Kennung, Summe der Bänder = Eingang, Anordnung ohne Überlappung,
// Texte ohne Gedankenstriche.
import { checkGap, solutionInput } from "../check";
import { hausAnteile, sankeyHausBild, sankeyHausGap } from "../blocks/phy7-haus";
import { eingangWert, sankeyLayout, sankeyLeer, zahlLesen, zahlText } from "./sankey";
import { leistungAufschrift, leistungInWatt, typenschildText } from "./typenschild";
import type { Content, GapInput, SankeyGap } from "../types";

type Fail = (where: string, message: string) => void;
const lcg = (seed: number) => { let x = seed; return () => { x = (x * 16807) % 2147483647; return x / 2147483647; }; };
const gapVon = (c: Content): SankeyGap => (c as Extract<Content, { t: "sankey" }>).draw!;
type SInput = Extract<GapInput, { kind: "sankey" }>;
const wahl = (...w: number[]): SInput => ({ kind: "sankey", wahl: w, zahl: "" });
const zahl = (z: string): SInput => ({ kind: "sankey", wahl: [], zahl: z });
const dash = /[—–]/;

export function runSankeySelftest(fail: Fail) {
  for (let seed = 1; seed <= 24; seed++) {
    const rng = lcg(seed);
    const a = hausAnteile(rng);
    const wo = `sankey Wurf ${seed}`;
    if (a.heizung + a.warm + a.strom + a.verlust !== 100) fail(wo, "Anteile ergeben nicht 100");
    if (!(a.heizung > a.verlust && a.heizung > a.warm && a.heizung > a.strom)) fail(wo, "Heizung nicht eindeutig das breiteste Band");
    for (const einheit of ["MJ", "%"] as const) {
      const bild = sankeyHausBild(a, { einheit, tag: 300 });
      if (Math.abs(eingangWert(bild) - (einheit === "MJ" ? 300 : 100)) > 1e-9) fail(wo, `Summe der Bänder ist nicht der Eingang (${einheit})`);
      const lage = sankeyLayout(bild);
      lage.baender.forEach((l, i) => {
        if (i > 0 && l.slotY < lage.baender[i - 1]!.slotY + lage.baender[i - 1]!.slotH) fail(wo, "Plätze der Bänder überlappen");
        if (l.y1 < l.slotY || l.y1 + l.h1 > l.slotY + l.slotH) fail(wo, "Band ragt aus seinem Platz");
      });
      const sumH0 = lage.baender.reduce((s, l) => s + l.h0, 0);
      if (Math.abs(sumH0 - lage.eingang.h) > 1e-6) fail(wo, "Bänder füllen den Eingang nicht");
    }
    // Dämmung: gleicher Maßstab, Eingang kürzer
    const vor = sankeyLayout(sankeyHausBild(a, {}));
    const nach = sankeyLayout(sankeyHausBild(a, { daemmung: 10 }));
    if (!(nach.eingang.h < vor.eingang.h)) fail(wo, "Eingang nach der Dämmung nicht kürzer");
    // Dämmung senkt den Heizbedarf (Band 0); das Warmwasser (Band 1) bleibt gleich und zeigt den gemeinsamen Maßstab
    if (Math.abs(nach.baender[1]!.h0 - vor.baender[1]!.h0) > 1e-6) fail(wo, "Maßstab vor und nach der Dämmung verschieden");

    // Band wählen
    const breit = gapVon(sankeyHausGap(a, { modus: "waehlen", ziel: "breitestes" }));
    const schmal = gapVon(sankeyHausGap(a, { modus: "waehlen", ziel: "schmalstes" }));
    const umg = gapVon(sankeyHausGap(a, { modus: "waehlen", ziel: "umgebung" }));
    const nutz = gapVon(sankeyHausGap(a, { modus: "waehlen", ziel: "auswahl", richtig: [1, 2], gesucht: "die Bänder für Warmwasser und Strom" }));
    for (const g of [breit, schmal, umg, nutz]) {
      const sol = solutionInput(g);
      if (checkGap(g, sol).status !== "ok") fail(wo, `Musterlösung nicht richtig (${g.ziel})`);
      if (checkGap(g, sankeyLeer()).status !== "empty") fail(wo, "leere Eingabe nicht leer");
    }
    const code = (g: SankeyGap, i: SInput) => { const v = checkGap(g, i); return v.status === "error" ? v.code : v.status; };
    const kleinste = sankeyHausBild(a).baender.map((b) => b.wert);
    const iMin = kleinste.indexOf(Math.min(...kleinste));
    if (code(breit, wahl(iMin)) !== "sankey.schmalstes-statt-breitestes") fail(wo, "schmalstes statt breitestes nicht erkannt");
    if (code(schmal, wahl(0)) !== "sankey.breitestes-statt-schmalstes") fail(wo, "breitestes statt schmalstes nicht erkannt");
    if (code(breit, wahl(0, 1)) !== "sankey.zu-viele") fail(wo, "mehrere Bänder bei „breitestes“ nicht erkannt");
    if (code(nutz, wahl(1, 3)) !== "sankey.umgebung-gewaehlt") fail(wo, "Umgebungsband nicht erkannt");
    if (code(nutz, wahl(1)) !== "sankey.band-fehlt") fail(wo, "fehlendes Band nicht erkannt");
    if (code(nutz, wahl(0, 1, 2)) !== "sankey.falsches-band") fail(wo, "falsches Band nicht erkannt");
    if (code(umg, wahl(0)) !== "sankey.nuetzlich-gewaehlt") fail(wo, "nützliches Band statt Umgebung nicht erkannt");

    // Zahl ergänzen
    for (const v of [0, 1, 2, 3]) {
      const z = gapVon(sankeyHausGap(a, { modus: "zahl" }, { einheit: "MJ", tag: 300, verdeckt: v }));
      const soll = z.bild.baender[v]!.wert;
      if (checkGap(z, solutionInput(z)).status !== "ok") fail(wo, "Musterlösung (Zahl) nicht richtig");
      if (checkGap(z, zahl(String(soll).replace(".", ","))).status !== "ok") fail(wo, "Komma-Eingabe nicht richtig");
      if (checkGap(z, zahl("")).status !== "empty") fail(wo, "leere Zahl nicht leer");
      const gesamt = eingangWert(z.bild);
      if (code(z, zahl("abc")) !== "sankey.keine-zahl") fail(wo, "Buchstaben nicht erkannt");
      if (code(z, zahl(String(gesamt))) !== "sankey.eingang-genommen") fail(wo, "Zahl vom Eingang nicht erkannt");
      if (gesamt - soll !== soll && code(z, zahl(String(gesamt - soll))) !== "sankey.nur-summe") fail(wo, "Summe der anderen Bänder nicht erkannt");
      if (code(z, zahl(String(gesamt + 7))) !== "sankey.mehr-als-eingang") fail(wo, "mehr als am Eingang nicht erkannt");
      if (checkGap(z, zahl(String(soll + 3))).status !== "error") fail(wo, "falsche Zahl akzeptiert");
    }
  }
  if (zahlLesen("12,5") !== 12.5 || zahlLesen(" 7 ") !== 7 || zahlLesen("1 2") !== 12 || zahlLesen("x") !== null) fail("sankey", "Zahl lesen");
  if (zahlText(12.5) !== "12,5" || zahlText(300) !== "300") fail("sankey", "Zahl schreiben");

  // Typenschild
  const t = { t: "typenschild", geraet: "Wasserkocher", hersteller: "Kalorina", leistung: { wert: 2000, einheit: "W" }, weitere: [["Spannung", "230 V ~ 50 Hz"]], zeichen: ["ce"] } as const;
  const text = typenschildText(t as never);
  if (!text.includes("2000") || !text.includes("230 V") || dash.test(text)) fail("typenschild", `Text: ${text}`);
  if (leistungInWatt({ wert: 1.5, einheit: "kW" }) !== 1500 || leistungAufschrift({ wert: 1.5, einheit: "kW" }) !== "1,5 kW") fail("typenschild", "Leistung");
}
