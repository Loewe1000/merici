// Prüfung der Lücken: gemeinsam in packages/luecken. Hier nur die Bausteine der Physik (Säulen, Kraftpfeile, Schaltplan, Freitext …).
import { registerFachPruefung } from "@schule/luecken/src/content/fach";
import type { AnyGap } from "@schule/luecken/src/content/check";
import { checkKaestchenGap, checkKontenGap, kaestchenSolution, kontenSolution } from "./physik/kontencheck";
import { checkGroesseGap, groesseSolution } from "./physik/groessecheck";
import { checkUmstellenGap, umstellenSolution } from "./physik/umstellen";
import { checkKraftGap, kraftLeer, kraftSolution } from "./physik/kraft";
import { checkZeigerGap, zeigerLeer, zeigerSolution } from "./physik/zeigercheck";
import { checkFeldGap, feldLeer, feldSolution } from "./physik/feldcheck";
import { checkDreifingerGap, dreifingerLeer, dreifingerSolution } from "./physik/dreifinger";
import { checkMagnetGap, magnetLeer, magnetSolution } from "./physik/magnete";
import { checkSchattenGap, schattenLeer, schattenSolution } from "./physik/schatten";
import { checkMondGap, mondLeer, mondSolution } from "./physik/mond";
import { checkElektronenkreisGap, elektronenkreisLeer, elektronenkreisSolution } from "./physik/elektronenkreis";
import { checkLadungGap, ladungLeer, ladungSolution } from "./physik/ladung";
import { checkSankeyGap, sankeyLeer, sankeySolution } from "./physik/sankey";
import { checkOptikbankGap, optikbankLeer, optikbankSolution } from "./physik/optikbank";
import { checkElektromagnetGap, elektromagnetLeer, elektromagnetSolution } from "./physik/elektromagnet";
import { checkSchaltGap, schaltLeer, schaltSolution } from "./physik/schaltplan";
import { checkStrahlGap, strahlLeer, strahlSolution } from "./physik/strahlen";
import { checkKettenbauGap, kettenLeer, kettenSolution } from "./physik/kettencheck";
import { flowGaps } from "./flow";
import { checkKisatz, kisatzLoesung } from "./physik/kisatz";
import { checkFreitext, checkVerschieden, freitextLoesung } from "./physik/freitext";
import "./types";
export * from "@schule/luecken/src/content/check";

registerFachPruefung({
  luecken(node) {
    const luecken: AnyGap[] = [];
    switch (node.t) {
      case "konten": node.stellen.forEach((stelle) => { if (stelle.draw) luecken.push(stelle.draw); }); break;
      case "kaestchen": if (node.draw) luecken.push(node.draw); break;
      case "kettenbau": luecken.push(node.draw); break;
      case "groesse": luecken.push(node.draw); break;
      case "umstellen": luecken.push(node.draw); break;
      case "kraftpfeile": case "zeiger": case "feldlinien": if (node.draw) luecken.push(node.draw); break;
      case "dreifinger": luecken.push(node.draw); break;
      case "magnete": case "schatten": case "mond": case "elektronenkreis": case "ladung": case "sankey": case "optikbank": case "elektromagnet": if (node.draw) luecken.push(node.draw); break;
      case "schaltplan": case "strahlengang": if (node.draw) luecken.push(node.draw); break;
      case "freitext": case "kisatz": luecken.push(node.draw); break;
      case "flow": luecken.push(...flowGaps(node)); break;
      default: break; // reine Anzeige (Szene, Skala, Simulation, Bild …)
    }
    return luecken;
  },
  leer(gap) {
    switch (gap.gap) {
      case "konten": return { kind: "konten", values: gap.accounts.map(() => null) };
      case "kaestchen": return { kind: "kaestchen", cells: Array.from({ length: gap.n }, () => 0) };
      case "freitext": return { kind: "freitext", text: "" };
      case "kisatz": return { kind: "kisatz", text: "" };
      case "kettenbau": return { kind: "kettenbau", ...kettenLeer(gap) };
      case "groesse": return { kind: "groesse", value: "", unit: "" };
      case "umstellen": return { kind: "umstellen", text: "" };
      case "kraftpfeile": return kraftLeer(gap);
      case "zeiger": return zeigerLeer(gap);
      case "feldlinien": return feldLeer(gap);
      case "dreifinger": return dreifingerLeer(gap);
      case "magnete": return magnetLeer(gap);
      case "schatten": return schattenLeer();
      case "mond": return mondLeer();
      case "elektronenkreis": return elektronenkreisLeer(gap);
      case "ladung": return ladungLeer(gap);
      case "sankey": return sankeyLeer();
      case "optikbank": return optikbankLeer();
      case "elektromagnet": return elektromagnetLeer();
      case "schaltplan": return schaltLeer(gap);
      case "strahlengang": return strahlLeer(gap);
    }
  },
  loesung(gap) {
    switch (gap.gap) {
      case "konten": return { kind: "konten", values: kontenSolution(gap) };
      case "kaestchen": return { kind: "kaestchen", cells: kaestchenSolution(gap) };
      case "freitext": return freitextLoesung(gap);
      case "kisatz": return kisatzLoesung(gap);
      case "kettenbau": return { kind: "kettenbau", ...kettenSolution(gap) };
      case "groesse": return groesseSolution(gap);
      case "umstellen": return umstellenSolution(gap);
      case "kraftpfeile": return kraftSolution(gap);
      case "zeiger": return zeigerSolution(gap);
      case "feldlinien": return feldSolution(gap);
      case "dreifinger": return dreifingerSolution(gap);
      case "magnete": return magnetSolution(gap);
      case "schatten": return schattenSolution(gap);
      case "mond": return mondSolution(gap);
      case "elektronenkreis": return elektronenkreisSolution(gap);
      case "ladung": return ladungSolution(gap);
      case "sankey": return sankeySolution(gap);
      case "optikbank": return optikbankSolution(gap);
      case "elektromagnet": return elektromagnetSolution(gap);
      case "schaltplan": return schaltSolution(gap);
      case "strahlengang": return strahlSolution(gap);
    }
  },
  pruefe(gap, input) {
    switch (gap.gap) {
      case "konten": return input.kind === "konten" ? checkKontenGap(gap, input.values) : { status: "error" };
      case "kaestchen": return input.kind === "kaestchen" ? checkKaestchenGap(gap, input.cells) : { status: "error" };
      case "freitext": return checkFreitext(gap, input);
      case "kisatz": return checkKisatz(gap, input);
      case "kettenbau": return input.kind === "kettenbau" ? checkKettenbauGap(gap, input.slots, input.arrows) : { status: "error" };
      case "groesse": return input.kind === "groesse" ? checkGroesseGap(gap, input.value, input.unit) : { status: "error" };
      case "umstellen": return input.kind === "umstellen" ? checkUmstellenGap(gap, input.text) : { status: "error" };
      case "kraftpfeile": return input.kind === "kraftpfeile" ? checkKraftGap(gap, input) : { status: "error" };
      case "zeiger": return input.kind === "zeiger" ? checkZeigerGap(gap, input) : { status: "error" };
      case "feldlinien": return input.kind === "feldlinien" ? checkFeldGap(gap, input) : { status: "error" };
      case "dreifinger": return input.kind === "dreifinger" ? checkDreifingerGap(gap, input) : { status: "error" };
      case "magnete": return input.kind === "magnete" ? checkMagnetGap(gap, input) : { status: "error" };
      case "schatten": return input.kind === "schatten" ? checkSchattenGap(gap, input) : { status: "error" };
      case "mond": return input.kind === "mond" ? checkMondGap(gap, input) : { status: "error" };
      case "elektronenkreis": return input.kind === "elektronenkreis" ? checkElektronenkreisGap(gap, input) : { status: "error" };
      case "ladung": return input.kind === "ladung" ? checkLadungGap(gap, input) : { status: "error" };
      case "sankey": return input.kind === "sankey" ? checkSankeyGap(gap, input) : { status: "error" };
      case "optikbank": return input.kind === "optikbank" ? checkOptikbankGap(gap, input) : { status: "error" };
      case "elektromagnet": return input.kind === "elektromagnet" ? checkElektromagnetGap(gap, input) : { status: "error" };
      case "schaltplan": return input.kind === "schaltplan" ? checkSchaltGap(gap, input) : { status: "error" };
      case "strahlengang": return input.kind === "strahlengang" ? checkStrahlGap(gap, input) : { status: "error" };
    }
  },
  // Freitext mit verschieden: nicht dasselbe Gerät wie das frühere Feld
  danach: checkVerschieden,
});
