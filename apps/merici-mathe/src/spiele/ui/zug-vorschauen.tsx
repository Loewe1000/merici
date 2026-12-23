// Startbilder (kleine feste SVG) für Nim, Mal-Tausend, Zwischen-Duell und Potenz-Duell.
import type { ReactNode } from "react";
export function NimVorschau() {
  const felder = [-6, -5, -4, -3, -2, -1, 0];
  return (
    <svg className="spiel-vorschau nf-vorschau" viewBox="0 0 330 120" role="img" aria-label="Vorschau: ein Frosch springt auf Seerosen von links zur Null">
      <rect width="330" height="50" fill="#cdeefa" /><rect y="50" width="330" height="70" fill="#3d8fb5" />
      {felder.map((v, i) => (
        <g key={v} transform={`translate(${24 + i * 47} 82)`}>
          <ellipse rx="20" ry="9" fill={v === 0 ? "#f2c14e" : "#4ea65b"} stroke={v === 0 ? "#a66f0a" : "#2f7a41"} strokeWidth="2" />
          <text y="28" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="800">{v < 0 ? "−" + -v : v}</text>
        </g>
      ))}
      <path d="M 71 68 Q 118 0 165 68" fill="none" stroke="#146b4f" strokeWidth="3.5" />
      <text x="118" y="28" textAnchor="middle" fill="#146b4f" fontSize="14" fontWeight="800">+2</text>
      <g transform="translate(165 72)"><ellipse cy="-6" rx="13" ry="11" fill="#7ed957" stroke="#2c6b1e" strokeWidth="2" /><circle cx="-6" cy="-18" r="5.5" fill="#fff" stroke="#2c6b1e" /><circle cx="6" cy="-18" r="5.5" fill="#fff" stroke="#2c6b1e" /><circle cx="-5.5" cy="-18" r="2" /><circle cx="6.5" cy="-18" r="2" /></g>
      <ellipse cx="306" cy="52" rx="5" ry="7" fill="#f0a400" />
    </svg>
  );
}

export function MalVorschau() {
  return (
    <svg className="spiel-vorschau" viewBox="0 0 330 120" role="img" aria-label="Vorschau: eine Rakete fliegt auf der Höhenleiter 1, 10, 100, 1000 zum Mond">
      <rect width="330" height="120" rx="10" fill="#14173a" />
      {[["1", 108], ["10", 79], ["100", 50], ["1000", 21]].map(([t, y]) => <g key={t}><line x1="56" x2="300" y1={y} y2={y} stroke="#4b5194" strokeDasharray="4 5" /><text x="48" y={Number(y) + 4} textAnchor="end" fill="#dfe2ff" fontSize="12" fontWeight="700">{t}</text></g>)}
      <circle cx="270" cy="22" r="17" fill="#e8e6cf" /><circle cx="264" cy="18" r="4" fill="#c9c6a8" /><circle cx="276" cy="28" r="3" fill="#c9c6a8" />
      <rect x="110" y="79" width="26" height="29" fill="#2fa06a" /><rect x="110" y="56" width="26" height="23" fill="#e8674a" />
      <g transform="translate(123 40)"><path d="M0 -20 q11 9 8 27 h-16 q-3 -18 8 -27z" fill="#fff" stroke="#8a90c8" /><circle cy="-4" r="4" fill="#4aa8ff" /><path d="M-6 8 q6 14 12 0z" fill="#ffb020" /></g>
      <text x="180" y="96" fill="#dfe2ff" fontSize="15" fontWeight="800">· 5 · 7 · 9</text>
    </svg>
  );
}

export function ZwischenVorschau() {
  return (
    <svg className="spiel-vorschau" viewBox="0 0 330 120" role="img" aria-label="Vorschau: zwei Felswände, dazwischen eine Lücke von 1 Drittel bis 1 Halb">
      <rect width="330" height="120" rx="10" fill="#f4d9a6" />
      <path d="M0 0 h88 l-10 30 14 28 -12 32 8 30 H0z M330 0 h-92 l12 34 -16 26 14 34 -8 26 H330z" fill="#8a5230" />
      <rect x="92" y="74" width="146" height="10" rx="5" fill="#fff6" stroke="#5a3218" strokeWidth="2" />
      <circle cx="165" cy="79" r="11" fill="#2fa06a" stroke="#fff" strokeWidth="3" />
      {[["1", "3", 112], ["2", "5", 165], ["1", "2", 218]].map(([p, q, x]) => <g key={String(x)} fill="#3a1f0d" fontSize="17" fontWeight="800" textAnchor="middle"><text x={x} y="34">{p}</text><line x1={Number(x) - 9} x2={Number(x) + 9} y1="40" y2="40" stroke="#3a1f0d" strokeWidth="2.5" /><text x={x} y="57">{q}</text></g>)}
    </svg>
  );
}

export function PotenzKartenVorschau() {
  const karte = (x: number, winkel: number, inhalt: ReactNode, ruecken = false) => (
    <g transform={`translate(${x} 62) rotate(${winkel})`}>
      <rect x="-32" y="-46" width="64" height="92" rx="9" fill={ruecken ? "#7a2e5a" : "#fffdf6"} stroke={ruecken ? "#f2c14e" : "#555"} strokeWidth={ruecken ? 3 : 1.5} />
      {inhalt}
    </g>
  );
  const potenz = (b: string, h: string) => <text textAnchor="middle" y="8" fontSize="26" fontWeight="800" fill="#1d2333">{b}<tspan dy="-11" fontSize="16">{h}</tspan></text>;
  return (
    <svg className="spiel-vorschau" viewBox="0 0 330 120" role="img" aria-label="Vorschau: Spielkarten mit Potenzen auf grünem Tisch">
      <rect width="330" height="120" rx="10" fill="#1f6b49" />
      {karte(62, -10, potenz("2", "5"))}{karte(118, 4, potenz("6", "2"))}
      <text x="165" y="68" textAnchor="middle" fill="#ffe28a" fontSize="22" fontWeight="900">VS</text>
      {karte(216, -4, <circle r="14" fill="none" stroke="#f2c14e" strokeWidth="3" />, true)}{karte(272, 9, potenz("3", "4"))}
    </svg>
  );
}
