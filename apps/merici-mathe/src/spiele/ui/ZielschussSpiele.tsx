// Die vier Einzelspiele auf Basis des Zielschuss-Bausteins. Jedes Spiel erzeugt beim Start seine fünf Runden
// (Regeln: ../zahlenstrahl-zielschuss.ts, ../bruch-zielschuss.ts, ../winkel-schaetzmeister.ts, ../wurzel-zielschuss.ts).
// Der Rahmen (Stufenwahl, Sterne, „Nochmal“) startet das Spiel mit neuem Schlüssel neu, so entstehen neue Runden.
import { useMemo } from "react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { bruchRunden } from "../bruch-zielschuss";
import { winkelRunden } from "../winkel-schaetzmeister";
import { wurzelRunden } from "../wurzel-zielschuss";
import { zahlenstrahlRunden } from "../zahlenstrahl-zielschuss";
import { Zielschuss } from "./Zielschuss";

export function ZahlenstrahlZielschuss({ stufe, onFertig }: SoloProps) {
  const runden = useMemo(() => zahlenstrahlRunden(stufe), [stufe]);
  return <Zielschuss runden={runden} onFertig={onFertig} />;
}

export function BruchZielschuss({ stufe, onFertig }: SoloProps) {
  const runden = useMemo(() => bruchRunden(stufe), [stufe]);
  return <Zielschuss runden={runden} onFertig={onFertig} />;
}

export function WinkelSchaetzmeister({ stufe, onFertig }: SoloProps) {
  const runden = useMemo(() => winkelRunden(stufe), [stufe]);
  return <Zielschuss runden={runden} onFertig={onFertig} />;
}

export function WurzelZielschuss({ stufe, onFertig }: SoloProps) {
  const runden = useMemo(() => wurzelRunden(stufe), [stufe]);
  return <Zielschuss runden={runden} onFertig={onFertig} />;
}
