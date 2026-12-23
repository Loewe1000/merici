// Ansicht der Arbeitsfläche, für alle Welten gleich: Blockgröße, Blockvorrat (offen neben dem Programm oder zu) und die kleinen Knöpfe.
import Blockly from "../../course/blocklyBrowser";
import type * as BlocklyTypes from "blockly/core";

type Ws = BlocklyTypes.WorkspaceSvg;

/** Randabstand links und oben zum ersten Block. */
const LINKS = 12;
const OBEN = 16;
/** Kantenlänge der Knöpfe (Fingergröße). */
const KNOPF = 40;
/** Breite der Spalte am rechten Rand, die nur den Knöpfen gehört: Die Arbeitsfläche endet davor. */
const SPALTE = KNOPF + 6;
/** So viel Breite braucht man neben einem offenen Vorrat mindestens zum Bauen (etwa ein Befehlsblock). */
const BAUPLATZ = 140;

const handy = () => !!window.matchMedia?.("(max-width: 520px)").matches;

/** Startmaßstab nach der Breite des Editors: auf allen Leveln gleich, nicht vom Vorrat abhängig. */
export function grundMass(breite: number): number {
  if (handy()) return 0.65;
  if (breite <= 0) return 0.8;
  return breite < 640 ? 0.8 : breite < 800 ? 0.9 : 1;
}
/** Darunter wird nicht automatisch verkleinert, lieber scrollt man. */
export const mindestMass = () => (handy() ? 0.55 : 0.7);

/** Freier Rand rechts innerhalb der sichtbaren Fläche (`viewWidth`): dort liegt die senkrechte Bildlaufleiste. */
export const randImBild = () => Blockly.Scrollbar.scrollbarThickness + 4;
/** Derselbe Rand vom rechten Rand des ganzen Editors aus, also mit der Knopfspalte. */
export const randRechts = () => SPALTE + randImBild();

/** Umriss aller Blöcke auf dem Bildschirm (Pixel); ohne Blöcke `null`. */
export function programmRahmen(ws: Ws) {
  const rects = ws.getTopBlocks(false).map((block) => block.getSvgRoot().getBoundingClientRect());
  if (!rects.length) return null;
  const left = Math.min(...rects.map((r) => r.left));
  return {
    left,
    top: Math.min(...rects.map((r) => r.top)),
    width: Math.max(...rects.map((r) => r.right)) - left,
  };
}

/** Öffnet die erste Kategorie; davor kann eine Überschrift stehen. */
export function waehleErste(toolbox: BlocklyTypes.Toolbox) {
  toolbox.selectItemByPosition(toolbox.getToolboxItems().findIndex((item) => item.isSelectable()));
}

/**
 * Entscheidet über den Blockvorrat. Er liegt über der Arbeitsfläche, darum gilt für alle Aufgaben: Offen ist er nur, wenn das
 * Programm in voller Breite daneben sichtbar bleibt. `oeffnen` (Level geöffnet, Programm geladen) darf ihn aufklappen, sonst wird
 * er höchstens geschlossen. Ein kleiner Vorrat bleibt dauerhaft offen, wenn daneben außerdem `BAUPLATZ` zum Bauen bleibt.
 * Gemessen und umgestellt wird in einem Zug, es ist also kein Auf- und Zuklappen zu sehen.
 */
export function ordneVorrat(ws: Ws, { oeffnen, klein }: { oeffnen: boolean; klein: boolean }) {
  const toolbox = ws.getToolbox() as BlocklyTypes.Toolbox | null;
  const flyout = ws.getFlyout() as (BlocklyTypes.IFlyout & { autoClose: boolean }) | null;
  if (!toolbox || !flyout || ws.isDragging()) return;
  if (!oeffnen && !flyout.isVisible()) return;
  if (oeffnen) {
    flyout.autoClose = true;
    // Blockly wählt eine schon gewählte Kategorie sonst wieder ab (nach „Programm neu beginnen“ wäre der Vorrat dann zu).
    toolbox.clearSelection();
    waehleErste(toolbox);
  }
  const innen = ws.getInjectionDiv().getBoundingClientRect();
  const vorrat = flyout.getWidth();
  const platz = innen.width - toolbox.getWidth() - vorrat - LINKS - randRechts();
  const programm = programmRahmen(ws)?.width ?? 0;
  const offen = platz >= programm;
  const dauerhaft = offen && klein && platz >= Math.max(programm, BAUPLATZ);
  if (oeffnen || !offen || (!flyout.autoClose && !dauerhaft)) {
    flyout.autoClose = !dauerhaft;
    if (!offen) toolbox.clearSelection();
    Blockly.svgResize(ws);
  }
  if (oeffnen || !offen) zeigeAnfang(ws);
}

/** Schiebt das Programm links oben hin, bei offenem Vorrat rechts daneben. */
export function zeigeAnfang(ws: Ws) {
  const rahmen = programmRahmen(ws);
  if (!rahmen) return;
  const toolbox = ws.getToolbox() as BlocklyTypes.Toolbox | null;
  const flyout = ws.getFlyout();
  const innen = ws.getInjectionDiv().getBoundingClientRect();
  const links = innen.left + (toolbox?.getWidth() ?? 0) + (flyout?.isVisible() ? flyout.getWidth() : 0) + LINKS;
  ws.scroll(ws.scrollX + links - rahmen.left, ws.scrollY + innen.top + OBEN - rahmen.top);
}

/** Schließt einen Vorrat, der sich schließen darf (nach einem Lauf, beim Zeigen der Fehlerstelle). */
export function schliesseVorrat(ws: Ws) {
  const flyout = ws.getFlyout() as (BlocklyTypes.IFlyout & { autoClose: boolean }) | null;
  if (flyout?.autoClose && flyout.isVisible()) ws.getToolbox()?.clearSelection();
}

/** Der Vorrat zeigt seine Blöcke nie kleiner als die Arbeitsfläche beim Start, auch wenn ein langes Programm herausgezoomt wird. */
export function festerVorratMassstab(ws: Ws, grund: number) {
  const flyout = ws.getFlyout() as unknown as { getFlyoutScale: () => number } | null;
  if (flyout) flyout.getFlyoutScale = () => Math.min(1.2, Math.max(grund, ws.scale));
}

type Ecke = { left: number; top: number };
type Teil = Ecke & {
  svgGroup: SVGElement | null;
  initialized?: boolean;
  position: () => void;
};
type Zoom = Teil & { zoomInGroup: SVGElement | null; zoomOutGroup: SVGElement | null; zoomResetGroup: SVGElement | null };
type Muell = Teil & { flyout?: { position(): void } | null };

/**
 * Zoom, Zentrieren und Papierkorb in einer eigenen Spalte am rechten Rand (Blockly hält 20 px Abstand und zeichnet sie weit
 * auseinander). Die Spalte deckt, und Blockly rechnet die sichtbare Fläche ohne sie: Bildlaufleisten enden davor, und was
 * darunter liegt, lässt sich hervorschieben. So liegt kein Knopf auf einem Block. In einem niedrigen Editor fallen zuerst die
 * Zoomknöpfe weg; Zoomen geht dort mit zwei Fingern oder dem Mausrad.
 */
export function kompakteKnoepfe(ws: Ws) {
  const zoom = (ws as unknown as { zoomControls_: Zoom | null }).zoomControls_;
  const muell = ws.trashcan as unknown as Muell | null;
  if (!zoom || !muell) return;
  const metrik = ws.getMetricsManager();
  const sichtbar = metrik.getViewMetrics.bind(metrik);
  metrik.getViewMetrics = (inFlaechenmass?: boolean) => {
    const sicht = sichtbar(inFlaechenmass);
    return { ...sicht, width: sicht.width - SPALTE / (inFlaechenmass ? ws.scale : 1) };
  };
  // Über den Blöcken, unter den Knöpfen; ein gezogener Block liegt auf Blocklys eigener Ebene noch darüber.
  const spalte = document.createElementNS("http://www.w3.org/2000/svg", "rect");
  spalte.setAttribute("class", "nut-knopfspalte");
  spalte.setAttribute("width", String(SPALTE));
  ws.getBubbleCanvas().after(spalte);
  if (muell.svgGroup) spalte.after(muell.svgGroup);
  const flaeche = () => {
    const rect = ws.getParentSvg().getBoundingClientRect();
    spalte.setAttribute("x", String(rect.width - SPALTE));
    spalte.setAttribute("height", String(rect.height));
    return { rechts: rect.width - 3, unten: rect.height - 3, hoehe: rect.height };
  };
  // Der Deckel des Papierkorbs gehört zum Bild: 47 × 60, hier auf gut 40 px Breite verkleinert.
  const MUELL = 0.86;
  const muellHoehe = Math.ceil(60 * MUELL);
  muell.position = () => {
    const { rechts, unten } = flaeche();
    muell.left = rechts - KNOPF;
    muell.top = unten - muellHoehe;
    muell.svgGroup?.setAttribute("transform", `translate(${muell.left},${muell.top}) scale(${MUELL})`);
    muell.flyout?.position();
  };
  zoom.position = () => {
    const { rechts, unten, hoehe } = flaeche();
    const zeige = hoehe >= 360 ? [zoom.zoomInGroup, zoom.zoomOutGroup, zoom.zoomResetGroup] : hoehe >= 130 ? [zoom.zoomResetGroup] : [];
    const schritt = KNOPF + 2;
    zoom.left = rechts - KNOPF;
    zoom.top = unten - muellHoehe - 4 - zeige.length * schritt;
    zoom.svgGroup?.setAttribute("transform", `translate(${zoom.left},${zoom.top})`);
    for (const knopf of [zoom.zoomInGroup, zoom.zoomOutGroup, zoom.zoomResetGroup]) {
      if (!knopf) continue;
      const platz = zeige.indexOf(knopf);
      knopf.setAttribute("display", platz < 0 ? "none" : "inline");
      knopf.setAttribute("transform", `translate(0,${Math.max(0, platz) * schritt}) scale(${KNOPF / 32})`);
    }
  };
  ws.resize();
}
