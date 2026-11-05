// Alle Block-Generatoren. Neue Themen-Dateien hier eintragen.
import type { BlockDef } from "../types";
import { builtinTemplates } from "@schule/luecken/src/content/workshop/builtin";
import { templateBlockDef, type WorkshopTemplate } from "@schule/luecken/src/content/workshop/template";
import { datenBlocks } from "./k1-daten";
import { zahlenBlocks } from "./k1-zahlen";
import { rundenBlocks } from "./k1-runden";
import { zahlenstrahlBlocks } from "./k1-zahlenstrahl";
import { groessenBlocks } from "./k1-groessen";
import { kommaBlocks } from "./k1-komma";
import { massstabBlocks } from "./k1-massstab";
import { rechnenBlocks } from "./k2a-rechnen";
import { schriftlichBlocks } from "./k2b-schriftlich";
import { geometrieBlocks } from "./k3-geometrie";
import { flaechenBlocks } from "./k4-flaechen";
import { volumenBlocks } from "./k5-volumen";
import { teilbarkeitBlocks } from "./k6-teilbarkeit";
import { bruecheBlocks } from "./k7a-brueche";
import { dezimalBlocks } from "./k7b-dezimal";
// Klasse 6
import { f6BruecheAliasBlocks } from "./f6-k1-brueche";
import { f6MischungBlocks } from "./f6-k1-mischung";
import { f6AddierenBlocks } from "./f6-k2-addieren";
import { f6KreisWinkelBlocks } from "./f6-k3-kreis-winkel";
import { f6BruchMultBlocks } from "./f6-k4a-brueche-mult";
import { f6DezimalMultBlocks } from "./f6-k4b-dezimal-mult";
import { f6SymmetrieBlocks } from "./f6-k5-symmetrie";
import { f6WinkelSymBlocks } from "./f6-k6-winkel-symmetrie";
import { f6DatenBlocks } from "./f6-k7-daten";
// Klasse 7
import { f7ZuordnungenBlocks } from "./f7-k1-zuordnungen";
import { f7ProzentBlocks } from "./f7-k2-prozent";
import { f7RationaleZahlenBlocks } from "./f7-k3a-rationale-zahlen";
import { f7RationalRechnenBlocks } from "./f7-k3b-rational-rechnen";
import { f7KnobelnBlocks } from "./f7-k3-knobeln";
import { f7KongruenzBlocks } from "./f7-k4-kongruenz";
import { f7KonstruktionenBlocks } from "./f7-k5-konstruktionen";
import { f7ZufallBlocks } from "./f7-k6-zufall";
import { f7GleichungenBlocks } from "./f7-k7-gleichungen";
import { completeF7Blocks } from "./util-f7-explain";

// f6/f7: „?? []“, damit eine gerade bearbeitete Datei (Export fehlt kurz) nicht alles lahmlegt
// Klasse 8
import { k8GleichungenBlocks } from "./k8-k1-gleichungen";
import { k8FlaechenBlocks } from "./k8-k2-flaechen";
import { k8TermeBlocks } from "./k8-k3a-terme";
import { k8KlammernBlocks } from "./k8-k3b-klammern";
import { k8LinFktBlocks } from "./k8-k4-linfkt";
import { k8LgsBlocks } from "./k8-k5-lgs";
import { k8ZufallBlocks } from "./k8-k6-zufall";

// Klasse 9 und 10
import { k9WurzelnBlocks } from "./k9-k1-wurzeln";
import { k9PythagorasBlocks } from "./k9-k2-pythagoras";
import { k9ParabelnBlocks } from "./k9-k3a-parabeln";
import { k9QuadGlBlocks } from "./k9-k3b-quadgl";
import { k9AehnlichkeitBlocks } from "./k9-k4-aehnlichkeit";
import { k9TrigBlocks } from "./k9-k5-trigonometrie";
import { k10VierfeldBlocks } from "./k10-k1-vierfeld";
import { k10PotenzenBlocks } from "./k10-k2-potenzen";
import { k10WachstumBlocks } from "./k10-k3a-wachstum";
import { k10ExpFktBlocks } from "./k10-k3b-expfkt";
import { k10KreisBlocks } from "./k10-k4-kreis";
import { k10ZylPyrBlocks } from "./k10-k5a-zylinder-pyramide";
import { k10KegelKugelBlocks } from "./k10-k5b-kegel-kugel";
import { k10PeriodischBlocks } from "./k10-k6-periodisch";
import { k10ZahlbereicheBlocks } from "./k10-k7-zahlbereiche";
import { k11StatistikBlocks } from "./k11-k1a-statistik";
import { k11KlassiertBlocks } from "./k11-k1b-klassiert";
import { k11PotenzFktBlocks } from "./k11-k2a-potenzfkt";
import { k11WurzelParamBlocks } from "./k11-k2b-wurzel-param";
import { k11GanzratBlocks } from "./k11-k3a-ganzrat";
import { k11NullstellenBlocks } from "./k11-k3b-nullstellen";
import { k11AenderungsrateBlocks } from "./k11-k4a-aenderungsrate";
import { k11AbleitungsregelnBlocks } from "./k11-k4b-ableitungsregeln";
import { k11ExtremBlocks } from "./k11-k5a-extrem";
import { k11AnwendungenBlocks } from "./k11-k5b-anwendungen";
import { k12GaussBlocks } from "./k12-k1a-gauss";
import { k12SteckbriefBlocks } from "./k12-k1b-steckbrief";
import { k12AbleitenBlocks } from "./k12-k2a-ableiten";
import { k12ProduktGleichungBlocks } from "./k12-k2b-produkt-gleichung-begrenzt";
import { k12GraphenLogistikBlocks } from "./k12-k2c-graphen-logistik-dgl";
import { k12BestandIntegralBlocks } from "./k12-k3a-bestand-integral";
import { k12StammfunktionenBlocks } from "./k12-k3b-stammfunktionen-flaechen";
import { k12IntegralfunktionBlocks } from "./k12-k3c-integralfunktion-rotation-uneigentlich";
import { k12AbschnittModellBlocks } from "./k12-k4a-abschnitt-modellfunktionen";
import { k12RegressionScharenBlocks } from "./k12-k4b-regression-scharen";
import { k12RaumVektorenBlocks } from "./k12-k5a-raum-vektoren";
import { k12GeradenEbenenBlocks } from "./k12-k5b-geraden-ebenen";
import { k12LageBlocks } from "./k12-k5c-lage";
import { k12SkalarWinkelBlocks } from "./k12-k5d-skalarprodukt-winkel";
import { k12NkVprodSpurBlocks } from "./k12-k6a-nk-vprod-spur";
import { k12UmformenLageBlocks } from "./k12-k6b-umformen-lage";
import { k12GeradeEbenenBlocks } from "./k12-k6c-gerade-ebenen";
import { k12ProjektionMatrixBlocks } from "./k12-k6d-projektion-matrix";
import { k12AbstandEbeneBlocks } from "./k12-k7a-ebene-streifzug";
import { k12AbstandGeradeBlocks } from "./k12-k7b-gerade-windschief";
import { k12SchnittwinkelBlocks } from "./k12-k7c-winkel";
import { k12VerteilungBaumBlocks } from "./k12-k8a-verteilung-baum";
import { k12VarianzBedingtBlocks } from "./k12-k8b-varianz-bedingt";
import { k12UnabhSimulBayesBlocks } from "./k12-k8c-unabh-simul-bayes";
import { k12BernoulliFormelBlocks } from "./k12-k9a-bernoulli-formel";
import { k12KumuliertProblemBlocks } from "./k12-k9b-kumuliert-problemloesen";
import { k12SigmaSimulationBlocks } from "./k12-k9c-sigma-simulation";
import { k12NormalverteilungBlocks } from "./k12-k10a-normalverteilung";
import { k12ModellierenPrognoseBlocks } from "./k12-k10b-modellieren-prognose";
import { k12KonfidenzExpoBlocks } from "./k12-k10c-konfidenz-expo";

export const blockDefs: BlockDef[] = [
  ...datenBlocks,
  ...zahlenBlocks,
  ...rundenBlocks,
  ...zahlenstrahlBlocks,
  ...groessenBlocks,
  ...kommaBlocks,
  ...massstabBlocks,
  ...rechnenBlocks,
  ...schriftlichBlocks,
  ...geometrieBlocks,
  ...flaechenBlocks,
  ...volumenBlocks,
  ...teilbarkeitBlocks,
  ...bruecheBlocks,
  ...dezimalBlocks,
  // Klasse 6
  ...(f6BruecheAliasBlocks ?? []),
  ...(f6MischungBlocks ?? []),
  ...(f6AddierenBlocks ?? []),
  ...(f6KreisWinkelBlocks ?? []),
  ...(f6BruchMultBlocks ?? []),
  ...(f6DezimalMultBlocks ?? []),
  ...(f6SymmetrieBlocks ?? []),
  ...(f6WinkelSymBlocks ?? []),
  ...(f6DatenBlocks ?? []),
  // Klasse 7
  ...completeF7Blocks(f7ZuordnungenBlocks ?? []),
  ...completeF7Blocks(f7ProzentBlocks ?? []),
  ...completeF7Blocks(f7RationaleZahlenBlocks ?? []),
  ...completeF7Blocks(f7RationalRechnenBlocks ?? []),
  ...completeF7Blocks(f7KnobelnBlocks ?? []),
  ...completeF7Blocks(f7KongruenzBlocks ?? []),
  ...completeF7Blocks(f7KonstruktionenBlocks ?? []),
  ...completeF7Blocks(f7ZufallBlocks ?? []),
  ...completeF7Blocks(f7GleichungenBlocks ?? []),
  ...k8GleichungenBlocks,
  ...k8FlaechenBlocks,
  ...k8TermeBlocks,
  ...k8KlammernBlocks,
  ...k8LinFktBlocks,
  ...k8LgsBlocks,
  ...k8ZufallBlocks,
  ...k9WurzelnBlocks,
  ...k9PythagorasBlocks,
  ...k9ParabelnBlocks,
  ...k9QuadGlBlocks,
  ...k9AehnlichkeitBlocks,
  ...k9TrigBlocks,
  ...k10VierfeldBlocks,
  ...k10PotenzenBlocks,
  ...k10WachstumBlocks,
  ...k10ExpFktBlocks,
  ...k10KreisBlocks,
  ...k10ZylPyrBlocks,
  ...k10KegelKugelBlocks,
  ...k10PeriodischBlocks,
  ...k10ZahlbereicheBlocks,
  ...k11StatistikBlocks,
  ...k11KlassiertBlocks,
  ...k11PotenzFktBlocks,
  ...k11WurzelParamBlocks,
  ...k11GanzratBlocks,
  ...k11NullstellenBlocks,
  ...k11AenderungsrateBlocks,
  ...k11AbleitungsregelnBlocks,
  ...k11ExtremBlocks,
  ...k11AnwendungenBlocks,
  ...k12GaussBlocks,
  ...k12SteckbriefBlocks,
  ...k12AbleitenBlocks,
  ...k12ProduktGleichungBlocks,
  ...k12GraphenLogistikBlocks,
  ...k12BestandIntegralBlocks,
  ...k12StammfunktionenBlocks,
  ...k12IntegralfunktionBlocks,
  ...k12AbschnittModellBlocks,
  ...k12RegressionScharenBlocks,
  ...k12RaumVektorenBlocks,
  ...k12GeradenEbenenBlocks,
  ...k12LageBlocks,
  ...k12SkalarWinkelBlocks,
  ...k12NkVprodSpurBlocks,
  ...k12UmformenLageBlocks,
  ...k12GeradeEbenenBlocks,
  ...k12ProjektionMatrixBlocks,
  ...k12AbstandEbeneBlocks,
  ...k12AbstandGeradeBlocks,
  ...k12SchnittwinkelBlocks,
  ...k12VerteilungBaumBlocks,
  ...k12VarianzBedingtBlocks,
  ...k12UnabhSimulBayesBlocks,
  ...k12BernoulliFormelBlocks,
  ...k12KumuliertProblemBlocks,
  ...k12SigmaSimulationBlocks,
  ...k12NormalverteilungBlocks,
  ...k12ModellierenPrognoseBlocks,
  ...k12KonfidenzExpoBlocks,
];

const byId = new Map<string, BlockDef>();
for (const def of blockDefs) {
  if (byId.has(def.id)) throw new Error("Block doppelt definiert: " + def.id);
  byId.set(def.id, def);
}

// Umgestellte eingebaute Übungen (JSON-Vorlagen in src/content/workshop/builtin): ersetzen den TypeScript-Generator gleicher ID.
// Der Generator bleibt für den Vergleich erreichbar (getGeneratorDef, scripts/check-builtin-templates.ts).
const generatorById = new Map<string, BlockDef>();
for (const [id, template] of Object.entries(builtinTemplates)) {
  const generator = byId.get(id);
  if (!generator) throw new Error("Vorlage ohne eingebaute Übung: " + id);
  generatorById.set(id, generator);
  const def = templateBlockDef(id, template);
  byId.set(id, def);
  blockDefs[blockDefs.indexOf(generator)] = def;
}
/** TypeScript-Generator einer umgestellten Übung (nur zum Vergleich mit der Vorlage) */
export function getGeneratorDef(id: string): BlockDef | undefined { return generatorById.get(id); }
/** JSON-Vorlage einer umgestellten eingebauten Übung */
export function getBuiltinTemplate(id: string): WorkshopTemplate | undefined { return builtinTemplates[id]; }

// Werkstatt-Übungen (Vorlagen aus der Datenbank, src/content/workshop): zur Laufzeit registriert, ohne Neubau.
// Eine Werkstatt-Übung mit derselben ID ersetzt den eingebauten Generator (Statistik und Zuweisungen bleiben).
const dynamic = new Map<string, BlockDef>();
export function registerDynamicDef(def: BlockDef) { dynamic.set(def.id, def); }
export function unregisterDynamicDef(id: string) { dynamic.delete(id); }
/** zur Laufzeit registrierte Werkstatt-Übungen (für exerciseDefs in exercise.ts) */
export function dynamicDefs(): BlockDef[] { return [...dynamic.values()]; }
/** eingebauter Generator (ohne Werkstatt-Ersatz) */
export function getBuiltinBlockDef(id: string): BlockDef | undefined {
  return byId.get(id);
}

export function getBlockDef(id: string): BlockDef | undefined {
  return dynamic.get(id) ?? byId.get(id);
}

/** Hängt eine Übung an (für neue Themen-Dateien; in Tests ein Prüfkatalog). */
export function registerBuiltinDef(def: BlockDef) {
  if (byId.has(def.id)) throw new Error(`Übungs-ID doppelt: ${def.id}`);
  blockDefs.push(def);
  byId.set(def.id, def);
}
