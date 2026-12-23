// Die vier Einzelspiele auf Basis des Zielschuss-Bausteins. Jedes Spiel erzeugt beim Start seine fünf Runden
// (Regeln: ../zahlenstrahl-zielschuss.ts, ../bruch-zielschuss.ts, ../winkel-schaetzmeister.ts, ../wurzel-zielschuss.ts)
// und bringt seine eigene Bühne und Vorschau mit.
// Der Rahmen (Stufenwahl, Sterne, „Nochmal“) startet das Spiel mit neuem Schlüssel neu, so entstehen neue Runden.
import { useMemo } from "react";
import { registriereSpielUi, type SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { bruchRunden } from "../bruch-zielschuss";
import { winkelRunden } from "../winkel-schaetzmeister";
import { zufallsfolge } from "../zielschuss";
import { wurzelRunden } from "../wurzel-zielschuss";
import { zahlenstrahlRunden } from "../zahlenstrahl-zielschuss";
import { Zielschuss } from "./Zielschuss";
import { StrahlSzene, type StrahlThema } from "./ZielschussSzene";
import { WinkelSzene } from "./ZielschussWinkel";

export function ZahlenstrahlZielschuss({ stufe, onFertig }: SoloProps) {
  const runden = useMemo(() => zahlenstrahlRunden(stufe), [stufe]);
  return <Zielschuss runden={runden} thema="insel" stufe={stufe} onFertig={onFertig} />;
}

export function BruchZielschuss({ stufe, onFertig }: SoloProps) {
  const runden = useMemo(() => bruchRunden(stufe), [stufe]);
  return <Zielschuss runden={runden} thema="wiese" stufe={stufe} onFertig={onFertig} />;
}

export function WinkelSchaetzmeister({ stufe, onFertig }: SoloProps) {
  const runden = useMemo(() => winkelRunden(stufe), [stufe]);
  return <Zielschuss runden={runden} thema="leuchtturm" stufe={stufe} onFertig={onFertig} />;
}

export function WurzelZielschuss({ stufe, onFertig }: SoloProps) {
  const runden = useMemo(() => wurzelRunden(stufe), [stufe]);
  return <Zielschuss runden={runden} thema="all" stufe={stufe} onFertig={onFertig} />;
}

// ---------- Vorschauen: die Bühne mit einem gezielten Schuss (feste Beispiele) ----------

function StrahlVorschau({ thema, name }: { thema: StrahlThema; name: string }) {
  const r = thema === "insel" ? zahlenstrahlRunden(1, zufallsfolge(1))[0] : thema === "wiese" ? bruchRunden(2, zufallsfolge(1))[0] : wurzelRunden(1, zufallsfolge(1))[0];
  const wert = thema === "insel" ? 620_000 : thema === "wiese" ? 0.7 : 6.4;
  return (
    <svg className="spiel-vorschau zsch-vorschau zsch-svg" viewBox="0 0 900 360" role="img" aria-label={`Vorschau: ${name}`}>
      <StrahlSzene thema={thema} r={r} wert={wert} erg={null} t={0} da={false} sichtVon={r.von} sichtBis={r.bis} gezoomt={false} gold={false} />
    </svg>
  );
}

function WinkelVorschau() {
  const r = winkelRunden(1, zufallsfolge(1))[0];
  return (
    <svg className="spiel-vorschau zsch-vorschau zsch-svg winkel" viewBox="0 40 600 370" role="img" aria-label="Vorschau: Leuchtturm, der einen Winkel anleuchtet">
      <WinkelSzene r={{ ...r, hilfslinien: [] }} wert={55} erg={null} t={0} da={false} gold={false} />
    </svg>
  );
}

registriereSpielUi("zahlenstrahl-zielschuss", { welt: "insel", vorschau: () => <StrahlVorschau thema="insel" name="Kanone zielt auf den Zahlenstrahl" /> });
registriereSpielUi("bruch-zielschuss", { welt: "insel", vorschau: () => <StrahlVorschau thema="wiese" name="Bogen zielt auf einen Bruch" /> });
registriereSpielUi("wurzel-zielschuss", { welt: "weltraum", vorschau: () => <StrahlVorschau thema="all" name="Rakete zielt auf eine Wurzel" /> });
registriereSpielUi("winkel-schaetzmeister", { welt: "meer", vorschau: WinkelVorschau });
