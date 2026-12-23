// Bühne des Fairness-Labors: die Schulfestbude mit Glücksrad, Würfeln oder Urne, Kasse und Gästen.
// Die Bühne ist Anschauung: Sie zeigt nur, in welche Richtung das Geld fließt, nie den Erwartungswert.
import type { FRunde } from "../fairness";
import { zahl } from "./runden";
import { Wolke, sanft } from "./q-szene";

export type BudeZustand = "bereit" | "dreht" | "fair" | "pleite" | "geizig";

const FARBEN = ["#e0533f", "#f2b705", "#2f7fd0", "#2e9e5b", "#8c56c9"];
const WUERFEL = [[[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]];

const pol = (cx: number, cy: number, r: number, w: number) => `${(cx + r * Math.sin(w)).toFixed(1)},${(cy - r * Math.cos(w)).toFixed(1)}`;

function Rad({ runde, werte, t }: { runde: FRunde; werte: (number | null)[]; t: number }) {
  const cx = 190, cy = 196, r = 112;
  let a = 0;
  const stuecke = runde.faelle.map((f, i) => {
    const von = a, bis = a + (f.k / runde.nenner) * Math.PI * 2;
    a = bis;
    const slot = runde.frei.indexOf(i);
    const w = slot >= 0 ? werte[slot] : f.wert;
    return { von, bis, farbe: i === 2 ? FARBEN[2] : FARBEN[i], text: w == null ? "?" : (w > 0 ? "+" : "") + zahl(w) + " €" };
  });
  return (
    <g>
      <g transform={`rotate(${sanft(t) * 1470} ${cx} ${cy})`}>
        {stuecke.map((s, i) => <path key={i} d={`M${cx},${cy}L${pol(cx, cy, r, s.von)}A${r},${r} 0 ${s.bis - s.von > Math.PI ? 1 : 0} 1 ${pol(cx, cy, r, s.bis)}Z`} fill={s.farbe} />)}
        {Array.from({ length: runde.nenner }, (_, i) => <path key={i} d={`M${cx},${cy}L${pol(cx, cy, r, (i / runde.nenner) * Math.PI * 2)}`} stroke="#fff" strokeWidth={2} />)}
        {stuecke.map((s, i) => {
          const m = (s.von + s.bis) / 2;
          const [x, y] = pol(cx, cy, r * 0.66, m).split(",").map(Number);
          return <g key={i} transform={`rotate(${-sanft(t) * 1470} ${x} ${y})`}><rect x={x - 27} y={y - 14} width="54" height="27" rx="8" fill="#fff" /><text x={x} y={y + 6} textAnchor="middle" fontSize="17" fontWeight="800" fill="#10233f">{s.text}</text></g>;
        })}
      </g>
      <circle cx={cx} cy={cy} r={r + 5} fill="none" stroke="#7b4a12" strokeWidth={9} />
      <circle cx={cx} cy={cy} r={11} fill="#7b4a12" />
      <path d={`M${cx - 14},${cy - r - 22}h28L${cx},${cy - r + 14}Z`} fill="#10233f" stroke="#fff" strokeWidth={2} />
    </g>
  );
}

function Wuerfel({ x, y, augen, dreh }: { x: number; y: number; augen: number; dreh: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${dreh})`}>
      <rect x="-44" y="-44" width="88" height="88" rx="16" fill="#fff" stroke="#10233f" strokeWidth={3} />
      {WUERFEL[augen - 1].map(([a, b], i) => <circle key={i} cx={a * 23} cy={b * 23} r="9" fill="#10233f" />)}
    </g>
  );
}

function Urne({ runde, t }: { runde: FRunde; t: number }) {
  // Anzahlen aus dem Text der Runde (rote und weiße Kugeln)
  const [rot, weiss] = (runde.geschichte.match(/\d+/g) ?? ["3", "3"]).map(Number);
  const N = rot + weiss;
  const zug = t > 0 && t < 1;
  return (
    <g>
      <path d="M100 120H280L262 148Q300 190 292 250Q282 300 190 300T88 250Q80 190 118 148Z" fill="#dff1ff" stroke="#47698c" strokeWidth={4} />
      {Array.from({ length: N }, (_, i) => {
        const x = 130 + (i % 4) * 40 + (Math.floor(i / 4) % 2) * 20 + (zug ? Math.sin(t * 30 + i * 2) * 14 : 0);
        const y = 270 - Math.floor(i / 4) * 36 - (zug ? Math.abs(Math.sin(t * 22 + i)) * 40 : 0);
        return <circle key={i} cx={x} cy={y} r="18" fill={(i * rot) % N < rot ? "#e0533f" : "#fff"} stroke="#47698c" strokeWidth={2} />;
      })}
      <text x="190" y="325" textAnchor="middle" fontSize="18" fontWeight="800" fill="#10233f">{rot} rot, {weiss} weiß</text>
    </g>
  );
}

export function Bude({ runde, werte, zustand, t }: { runde: FRunde; werte: (number | null)[]; zustand: BudeZustand; t: number }) {
  const dreht = zustand === "dreht";
  const w1 = dreht ? 1 + (Math.floor(t * 14) % 6) : 5, w2 = dreht ? 1 + (Math.floor(t * 17 + 3) % 6) : 2;
  const muenzen = zustand === "pleite" ? 2 : zustand === "geizig" ? 16 : zustand === "fair" ? 9 : 8;
  return (
    <svg viewBox="0 0 600 340" className="qz-buehne fl-bude" role="img" aria-label="Deine Schulfestbude">
      <rect width="600" height="340" fill="#fbe9c8" />
      <rect y="305" width="600" height="35" fill="#c98f52" />
      {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M${i * 50} 0h50v38a25 18 0 0 1 -50 0Z`} fill={i % 2 ? "#fff" : "#d94f43"} />)}
      {runde.stufe === 1 && <Rad runde={runde} werte={werte} t={dreht ? t : 0} />}
      {runde.stufe === 2 && (
        <g>
          <ellipse cx="190" cy="250" rx="150" ry="34" fill="#2e7d4f" />
          <Wuerfel x={132} y={dreht ? 220 - Math.abs(Math.sin(t * 9)) * 90 * (1 - t) : 220} augen={w1} dreh={dreht ? t * 720 : -8} />
          <Wuerfel x={250} y={dreht ? 224 - Math.abs(Math.sin(t * 11 + 1)) * 80 * (1 - t) : 224} augen={w2} dreh={dreht ? -t * 640 : 11} />
          <text x="190" y="110" textAnchor="middle" fontSize="22" fontWeight="800" fill="#10233f">{dreht ? "Die Würfel rollen" : "Zwei Würfel"}</text>
        </g>
      )}
      {runde.stufe === 3 && <Urne runde={runde} t={dreht ? t : 0} />}
      {/* Kasse */}
      <g transform="translate(470 0)">
        <text x="0" y="76" textAnchor="middle" fontSize="20" fontWeight="800" fill="#10233f">Kasse</text>
        <path d="M-52 92h104v14l-8 8v86q0 14 -14 14h-60q-14 0 -14 -14v-86l-8 -8Z" fill="#fff" fillOpacity=".65" stroke="#47698c" strokeWidth={4} />
        {Array.from({ length: muenzen }, (_, i) => <ellipse key={zustand + i} className="qz-pop" style={{ animationDelay: `${i * 35}ms` }} cx={((i % 2) * 2 - 1) * 17} cy={200 - Math.floor(i / 2) * 11} rx="19" ry="7" fill="#f2b705" stroke="#8a6500" strokeWidth={1.5} />)}
      </g>
      {/* Gäste: bei zu kleinen Gewinnen gehen sie weg, bei zu großen tragen sie die Münzen davon */}
      {[0, 1, 2].map((i) => (
        <g key={i} className={"fl-gast " + zustand} style={{ animationDelay: `${i * 120}ms` }}>
          <g transform={`translate(${380 + i * 75} 268)`}>
            <circle cy="-14" r="15" fill="#f0c39a" /><path d="M-20 37q0 -36 20 -36t20 36Z" fill={["#2f7fd0", "#8c56c9", "#2e9e5b"][i]} />
            <circle cx="-5" cy="-16" r="2" fill="#10233f" /><circle cx="5" cy="-16" r="2" fill="#10233f" />
            <path d={zustand === "geizig" ? "M-6 -6q6 -5 12 0" : "M-6 -9q6 6 12 0"} stroke="#10233f" strokeWidth={2} fill="none" />
            {zustand === "pleite" && <circle cx="16" cy="14" r="10" fill="#f2b705" stroke="#8a6500" strokeWidth={2} />}
          </g>
        </g>
      ))}
      {zustand === "fair" && <Wolke x={470} y={130} r={70} />}
      {(zustand === "pleite" || zustand === "geizig" || zustand === "fair") && (
        <g className="qz-pop">
          <rect x="150" y="2" width="300" height="34" rx="17" fill={zustand === "fair" ? "#1f7a45" : "#a8321f"} />
          <text x="300" y="25" textAnchor="middle" fontSize="18" fontWeight="800" fill="#fff">{zustand === "fair" ? "Fair für alle!" : zustand === "pleite" ? "Die Kasse läuft leer!" : "Die Gäste gehen weg!"}</text>
        </g>
      )}
    </svg>
  );
}
