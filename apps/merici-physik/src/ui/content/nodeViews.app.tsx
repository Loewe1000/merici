// Darstellungen für Inhaltsknoten, die nur dieses Fach kennt (ContentView.tsx fragt hier nach, bevor es „unbekannte Darstellung“ zeigt):
// Physik: Energieflussdiagramm (flow), Energiekonten (konten), Kästchen (kaestchen), Bewegungsszenen (bewegung), Energiekette bauen (kettenbau), Freitext (freitext), Größe mit Einheit (groesse), Formel umstellen (umstellen), Messgeräte zum Ablesen (skala), Kraftpfeile (kraftpfeile), Zeigerdarstellung (zeiger), Feldlinien (feldlinien), Schaltplan (schaltplan), Strahlengang (strahlengang), Dreifinger-Regel (dreifinger), Simulation der Oberstufe (sim, lädt three.js erst bei Bedarf).
// Eigene Datei neben ContentView statt registerLuecken, weil ContentView auch außerhalb des Players läuft (Skript svg-export, Galerien).
import type { ComponentType } from "react";
import { BewegungView } from "./bewegung/BewegungView";
import { FlowView } from "./flow";
import { FreitextView } from "./freitext";
import { KisatzView } from "./kisatz";
import { KettenbauView } from "./kettenbau";
import { GroesseView } from "./groesse";
import { UmstellenView } from "./umstellen";
import { SkalaView } from "./skala";
import { KraftpfeileView } from "./kraftpfeile";
import { ZeigerView } from "./zeiger";
import { FeldlinienView } from "./feldlinien";
import { DreifingerView } from "./dreifinger";
import { MagneteView } from "./magnete";
import { SchattenView } from "./schatten";
import { MondView } from "./mond";
import { ElektronenkreisView } from "./elektronenkreis";
import { LadungView } from "./ladung";
import { SankeyView } from "./sankey";
import { TypenschildView } from "./typenschild";
import { OptikbankView } from "./optikbank";
import { ElektromagnetView } from "./elektromagnet";
import { LampenView } from "./lampen";
import { StromBildView } from "./strombild";
import { OptikbildView } from "./optikbild";
import { MagnetszeneView } from "./magnetszene";
import { SchaltplanView } from "./schaltplan";
import { StrahlengangView } from "./strahlengang";
import { SimView } from "./sim";
import { KaestchenView, KontenView } from "./konten";

export const NODE_VIEWS = new Map<string, ComponentType<{ node: never }>>([
  ["flow", FlowView],
  ["konten", KontenView],
  ["kaestchen", KaestchenView],
  ["bewegung", BewegungView],
  ["freitext", FreitextView],
  ["kisatz", KisatzView],
  ["kettenbau", KettenbauView],
  ["groesse", GroesseView],
  ["umstellen", UmstellenView],
  ["skala", SkalaView],
  ["kraftpfeile", KraftpfeileView],
  ["zeiger", ZeigerView],
  ["feldlinien", FeldlinienView],
  ["dreifinger", DreifingerView],
  ["magnete", MagneteView],
  ["schatten", SchattenView],
  ["mond", MondView],
  ["elektronenkreis", ElektronenkreisView],
  ["ladung", LadungView],
  ["sankey", SankeyView],
  ["typenschild", TypenschildView],
  ["optikbank", OptikbankView],
  ["elektromagnet", ElektromagnetView],
  ["lampen", LampenView],
  ["strombild", StromBildView],
  ["optikbild", OptikbildView],
  ["magnetszene", MagnetszeneView],
  ["schaltplan", SchaltplanView],
  ["strahlengang", StrahlengangView],
  ["sim", SimView],
]);
