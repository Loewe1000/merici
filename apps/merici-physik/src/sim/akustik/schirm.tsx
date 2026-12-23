// Schirm des Oszilloskops (10 × 8 Kästchen mit Teilstrichen auf den Mittellinien) und das Balkenbild der Frequenzanalyse.
// Ohne three.js: Panel und Erklär-Widgets nutzen beides.
import { Kurvenbild, type Reihe } from "../ui/Kurvenbild";

/** Lage im viewBox 420 × 270 des Oszi-Modus von Kurvenbild (Rand 6) */
const sx = (x: number) => 6 + x * 40.8;
const sy = (y: number) => 264 - ((y + 4) / 8) * 258;

export function Schirm({ reihen, titel }: { reihen: readonly Reihe[]; titel: string }) {
  return (
    <Kurvenbild oszi titel={titel} reihen={reihen} x={{ min: 0, max: 10 }} y={{ min: -4, max: 4 }}>
      <g stroke="#7fd6a4" strokeOpacity={0.75} strokeWidth={1}>
        {Array.from({ length: 51 }, (_, i) => <line key={"x" + i} x1={sx(i / 5)} x2={sx(i / 5)} y1={sy(0) - (i % 5 ? 3 : 6)} y2={sy(0) + (i % 5 ? 3 : 6)} />)}
        {Array.from({ length: 41 }, (_, i) => <line key={"y" + i} y1={sy(i / 5 - 4)} y2={sy(i / 5 - 4)} x1={sx(5) - (i % 5 ? 3 : 6)} x2={sx(5) + (i % 5 ? 3 : 6)} />)}
      </g>
    </Kurvenbild>
  );
}

/** Frequenzanalyse: je Anteil ein Balken (Frequenz nach rechts, Stärke nach oben) */
export function SpektrumBild({ linien, max = linien.length <= 8 ? 3 : 6 }: { linien: readonly (readonly [number, number])[]; max?: number }) {
  const oben = Math.max(...linien.map((l) => l[1]), 0.05);
  const reihen: Reihe[] = linien.filter((l) => l[0] <= max * 1000).map(([f, a]) => ({ name: String(f), farbe: "#2563eb", dicke: 6, punkte: [[f / 1000, 0], [f / 1000, a]] }));
  const art = linien.length === 1 ? "ein einzelner Balken" : linien.length <= 8 ? `${linien.length} Balken in gleichen Abständen` : "sehr viele Balken dicht an dicht";
  return <Kurvenbild titel={`Frequenzanalyse: ${art}.`} reihen={reihen} x={{ min: 0, max }} y={{ min: 0, max: Number((oben * 1.1).toPrecision(2)) }} xAchse={{ tex: "f", einheit: "kHz" }} yAchse={{ tex: "U", einheit: "V" }} />;
}
