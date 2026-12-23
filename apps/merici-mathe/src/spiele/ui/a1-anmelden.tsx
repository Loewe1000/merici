// Spiele Rechenpfad, Eckenjäger, Zaunbauer, Bruch-Labyrinth, Kennwert-Jäger, Mandala-Maler, Winkel-Detektiv und
// Zahlenmaschine: Welt und kleines Bild fürs Startbild.
import { registriereSpielUi } from "@schule/kern/src/ui/spiele/registry";
import { Rechenpfad } from "./Rechenpfad";
import { Eckenjaeger } from "./Eckenjaeger";
import { Zaunbauer } from "./Zaunbauer";
import { BruchLabyrinth } from "./BruchLabyrinth";
import { KennwertJaeger } from "./KennwertJaeger";
import { MandalaMaler } from "./Mandala";
import { WinkelDetektiv } from "./WinkelDetektiv";
import { Zahlenmaschine } from "./Zahlenmaschine";

const T = { fontWeight: 800, textAnchor: "middle" as const };
const bild = (name: string, kinder: React.ReactNode, grund: string) => () => (
  <svg className="spiel-vorschau" viewBox="0 0 280 150" role="img" aria-label={"Vorschau: " + name}>
    <rect width="280" height="150" rx="14" fill={grund} />
    {kinder}
  </svg>
);

const PfadBild = bild("Trittsteine im Meer mit Rechnungen", <>
  {["+ 4", "· 3", "− 2", "+ 7", "· 2", "− 5"].map((t, i) => {
    const x = 20 + (i % 3) * 82, y = 26 + Math.floor(i / 3) * 56, an = i === 0 || i === 1 || i === 4;
    return <g key={i}><rect x={x} y={y} width="70" height="42" rx="18" fill={an ? "#ffd479" : "#eee6d6"} /><text x={x + 35} y={y + 27} fontSize="18" fill="#23201a" {...T}>{t}</text></g>;
  })}
  <rect x="224" y="124" width="34" height="18" rx="3" fill="#9a5a2a" stroke="#e8b923" strokeWidth="3" />
</>, "#2b93c4");

const EckenBild = bild("drei Sterne und ein gesuchter vierter", <>
  {[[30, 30], [250, 50], [200, 20], [60, 100], [140, 135], [262, 125], [110, 22]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.6" fill="#fff" />)}
  <path d="M70 110 L100 40 L200 40" fill="none" stroke="#9fc3ff" strokeWidth="3" />
  <path d="M200 40 L170 110 L70 110" fill="none" stroke="#9fc3ff" strokeWidth="3" strokeDasharray="7 7" />
  {[[70, 110], [100, 40], [200, 40]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="8" fill="#ffd84a" />)}
  <circle cx="170" cy="110" r="11" fill="none" stroke="#ffd84a" strokeWidth="3" /><text x="170" y="116" fontSize="16" fill="#fff" {...T}>?</text>
</>, "#141a3c");

const ZaunBild = bild("eine Weide mit Zaun und Schafen", <>
  <rect x="50" y="30" width="180" height="90" fill="#7cc05a" />
  <rect x="50" y="30" width="180" height="90" fill="none" stroke="#8a5a2b" strokeWidth="5" />
  {[50, 80, 110, 140, 170, 200, 230].map((x) => <g key={x}><rect x={x - 3} y="20" width="6" height="18" rx="2" fill="#a86f38" /><rect x={x - 3} y="110" width="6" height="18" rx="2" fill="#a86f38" /></g>)}
  {[[100, 66], [160, 56], [185, 92], [125, 98]].map(([x, y]) => <g key={x}><ellipse cx={x} cy={y} rx="16" ry="11" fill="#fff" /><circle cx={x + 15} cy={y - 5} r="6" fill="#2d2a28" /></g>)}
</>, "#a9d98a");

const LabBild = bild("Verlies mit Kammern und Tor", <>
  {[0, 1, 2].map((i) => [0, 1].map((j) => <rect key={`${i}${j}`} x={20 + i * 62} y={16 + j * 62} width="56" height="56" rx="8" fill={j === 0 || i === 2 ? "#ffd98a" : "#d9cfbd"} />))}
  <text x="48" y="50" fontSize="18" fill="#241d12" {...T}>24</text><text x="110" y="50" fontSize="18" fill="#241d12" {...T}>· ½</text><text x="172" y="50" fontSize="18" fill="#241d12" {...T}>: 0,1</text>
  <path d="M212 136 V84 a26 26 0 0 1 52 0 V136 Z" fill="#3b2a1c" stroke="#e0b64a" strokeWidth="4" />
</>, "#2c2633");

const KennBild = bild("leuchtende Säulen auf einer Bühne", <>
  {[4, 7, 5, 9, 6].map((h, i) => Array.from({ length: h }, (_, k) => <rect key={`${i}${k}`} x={40 + i * 42} y={128 - k * 12} width="30" height="10" rx="2" fill={["#38d5c8", "#8b7bff", "#ff7ab8", "#ffd84a", "#6ee06a"][i]} />))}
  <path d="M20 58 H260" stroke="#fff" strokeWidth="2" strokeDasharray="7 6" />
</>, "#1b1836");

const MandBild = bild("ein buntes Glasfenster", <>
  <circle cx="140" cy="75" r="66" fill="#33303c" />
  {Array.from({ length: 8 }, (_, i) => <path key={i} d="M140 75 L122 18 Q140 8 158 18 Z" transform={`rotate(${i * 45} 140 75)`} fill={i % 2 ? "#ffb13d" : "#2fb6c9"} />)}
  {Array.from({ length: 8 }, (_, i) => <circle key={i} cx="140" cy="38" r="8" transform={`rotate(${i * 45 + 22.5} 140 75)`} fill="#e0457b" />)}
  <circle cx="140" cy="75" r="13" fill="#ffe066" />
</>, "#d8c3a5");

const WinkelBild = bild("Lupe über einem Winkel", <>
  <path d="M30 120 H230 M60 120 L180 25" stroke="#7fe7ff" strokeWidth="4" fill="none" />
  <path d="M60 120 H100 A40 40 0 0 0 91 95 Z" fill="#ffd84a" />
  <text x="120" y="106" fontSize="24" fill="#fff" {...T}>α</text>
  <circle cx="200" cy="70" r="30" fill="none" stroke="#e6e9f2" strokeWidth="7" /><path d="M222 92 L250 122" stroke="#c98b3c" strokeWidth="11" strokeLinecap="round" />
</>, "#1d2233");

const MaschBild = bild("Förderband mit Kiste und Station", <>
  <rect x="16" y="104" width="248" height="18" rx="9" fill="#3a3f4a" />
  {[30, 66, 102, 138, 174, 210, 246].map((x) => <circle key={x} cx={x} cy="113" r="6" fill="#8a919e" />)}
  <rect x="26" y="66" width="56" height="38" rx="6" fill="#d9a441" /><text x="54" y="92" fontSize="20" fill="#2a1a00" {...T}>4,5</text>
  <path d="M112 104 V42 H180 V104 H166 V66 H126 V104 Z" fill="#4c7fb8" /><text x="146" y="59" fontSize="17" fill="#fff" {...T}>· 10</text>
  <rect x="204" y="62" width="56" height="42" rx="6" fill="#bfe8c8" stroke="#2e8b4f" strokeWidth="3" /><text x="232" y="90" fontSize="20" fill="#12391f" {...T}>45</text>
</>, "#e9dfcd");

registriereSpielUi("rechenpfad", { solo: Rechenpfad, vorschau: PfadBild, welt: "insel" });
registriereSpielUi("eckenjaeger", { solo: Eckenjaeger, vorschau: EckenBild, welt: "weltraum" });
registriereSpielUi("zaunbauer", { solo: Zaunbauer, vorschau: ZaunBild, welt: "insel" });
registriereSpielUi("bruch-labyrinth", { solo: BruchLabyrinth, vorschau: LabBild, welt: "insel" });
registriereSpielUi("kennwert-jaeger", { solo: KennwertJaeger, vorschau: KennBild, welt: "weltraum" });
registriereSpielUi("mandala-maler", { solo: MandalaMaler, vorschau: MandBild, welt: "werkstatt" });
registriereSpielUi("winkel-detektiv", { solo: WinkelDetektiv, vorschau: WinkelBild, welt: "labor" });
registriereSpielUi("zahlenmaschine", { solo: Zahlenmaschine, vorschau: MaschBild, welt: "werkstatt" });
