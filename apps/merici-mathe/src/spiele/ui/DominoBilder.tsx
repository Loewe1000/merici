// Gezeichnete Bilder der Domino-Spiele: die große Szene unter dem Tisch, die mit jedem passenden Stein um ein Stück wächst
// und am Ende lebendig wird, die Gegner im Duell und die Vorschau fürs Startbild.

export type DominoThema = "glocke" | "rakete" | "baum";

/** Sammelstücke für drei und mehr Treffer am Stück */
export const SAMMEL: Record<DominoThema, { ein: string; viele: string }> = {
  glocke: { ein: "Taube", viele: "Tauben" },
  rakete: { ein: "Stern", viele: "Sterne" },
  baum: { ein: "Apfel", viele: "Äpfel" },
};

interface SzeneProps { teile: number; fertigeTeile: number; sammel: number; lebt: boolean }

const stueck = (i: number, k: number) => (i < k ? "dm-stueck" : "dm-stueck dm-fehlt");

/** Glockenturm: je Stein eine Steinreihe, die Glocke wandert mit nach oben und läutet am Ende */
function Turm({ teile, fertigeTeile, sammel }: SzeneProps) {
  const h = 92 / teile;
  const oben = 164 - fertigeTeile * h;
  const tauben = [[70, 50], [330, 40], [110, 90], [300, 84], [45, 110], [360, 100], [140, 36], [262, 30], [90, 24], [340, 130]];
  return (
    <>
      <path d="M-400 164H800v16H-400z" fill="#4d7c3a" />
      <rect x="163" y="72" width="74" height="92" fill="none" stroke="#f0dcb4" strokeOpacity=".35" strokeWidth="2" strokeDasharray="6 5" />
      {Array.from({ length: teile }, (_, i) => (
        <g key={i} className={stueck(i, fertigeTeile)}>
          <rect x="163" y={164 - (i + 1) * h} width="74" height={h} fill={i % 2 ? "#d9925a" : "#c87b45"} stroke="#5d3218" strokeWidth="2" />
          <path d={`M${i % 2 ? 188 : 200} ${164 - (i + 1) * h}v${h}${i % 2 ? `M212 ${164 - (i + 1) * h}v${h}` : ""}`} stroke="#5d3218" strokeWidth="2" />
        </g>
      ))}
      <path d="M189 164v-14a11 11 0 0 1 22 0v14z" fill="#3f2a19" className={stueck(0, fertigeTeile)} />
      <g className="dm-fahrt" style={{ transform: `translateY(${oben - 164}px)` }}>
        <path d="M168 164v-58l32-22 32 22v58" fill="none" stroke="#f0dcb4" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" />
        <g className="dm-schwingt">
          <path d="M200 108c-13 0-16 11-16 23 0 9-5 13-8 17h48c-3-4-8-8-8-17 0-12-3-23-16-23z" fill="#f2b705" stroke="#8a5a00" strokeWidth="3" />
          <circle cx="200" cy="151" r="5" fill="#8a5a00" />
        </g>
        <g stroke="#ffd34d" strokeWidth="5" strokeLinecap="round" className="dm-klingt"><path d="M158 118l-18-8M242 118l18-8M154 136h-20M246 136h20M162 100l-13-14M238 100l13-14" /></g>
      </g>
      {tauben.slice(0, sammel).map(([x, y]) => (
        <path key={x} className="dm-neu" d={`M${x - 14} ${y - 4}q8-10 14 2q6-12 14-2q-9 1-14 10q-5-9-14-10z`} fill="#fff" stroke="#9aa4b8" strokeWidth="1.5" />
      ))}
    </>
  );
}

const RUMPF = "M200 8c20 16 30 40 30 66 0 26-4 42-8 56l24 26v8h-30l-4-10h-24l-4 10h-30v-8l24-26c-4-14-8-30-8-56 0-26 10-50 30-66z";

/** Rakete auf der Rampe: je Stein ein Bauteil (von unten nach oben), am Ende startet sie */
function Rakete({ teile, fertigeTeile, sammel }: SzeneProps) {
  const h = 156 / teile;
  const sterne = [[60, 40], [330, 56], [110, 96], [290, 26], [40, 120], [362, 110], [130, 28], [260, 90], [80, 72], [318, 140]];
  return (
    <>
      <g fill="#fff" opacity=".6">{[[24, 22], [90, 140], [150, 60], [240, 34], [280, 124], [374, 24], [345, 80], [52, 86]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.5" />)}</g>
      <path d="M-400 166H800v14H-400z" fill="#4a5288" />
      <path d="M262 166V34M262 50h-28M262 100h-30" stroke="#8b95c4" strokeWidth="5" fill="none" />
      <clipPath id="dm-rumpf"><path d={RUMPF} /></clipPath>
      <g className="dm-steigt">
        <g className="dm-flamme"><path d="M180 162q20 46 20 46t20-46z" fill="#ff9f1c" /><path d="M189 162q11 26 11 26t11-26z" fill="#ffe66d" /></g>
        <path d={RUMPF} fill="rgb(255 255 255 / .07)" stroke="#aab4e6" strokeWidth="2" strokeDasharray="5 4" />
        <g clipPath="url(#dm-rumpf)">
          {Array.from({ length: teile }, (_, i) => (
            <g key={i} className={stueck(i, fertigeTeile)}>
              <rect x="150" y={164 - (i + 1) * h} width="100" height={h + 0.5} fill={i === teile - 1 || i === 0 ? "#e25555" : i % 2 ? "#dfe6f5" : "#c3cdea"} />
              <path d={`M150 ${164 - i * h}h100`} stroke="#39406b" strokeWidth="1.5" />
            </g>
          ))}
        </g>
        {fertigeTeile > teile / 2 && <circle className="dm-neu" cx="200" cy="72" r="13" fill="#6fc3ff" stroke="#39406b" strokeWidth="4" />}
      </g>
      {sterne.slice(0, sammel).map(([x, y]) => (
        <path key={x} className="dm-neu" d={`M${x} ${y - 11}l3 8h9l-7 5 3 9-8-5-8 5 3-9-7-5h9z`} fill="#ffd34d" />
      ))}
    </>
  );
}

const KRONE = [[168, 92], [232, 92], [200, 82], [146, 70], [254, 70], [178, 62], [222, 60], [200, 40], [160, 40], [242, 40], [200, 18], [130, 92]];
const AEPFEL = [[172, 88], [228, 84], [150, 66], [250, 72], [200, 46], [184, 68], [222, 50], [164, 38], [240, 38], [200, 20]];

/** Baum: je Stein ein Stück Krone, Äpfel für Serien, am Ende blüht er */
function Baum({ teile, fertigeTeile, sammel, lebt }: SzeneProps) {
  const anteil = fertigeTeile / teile;
  return (
    <>
      <path d="M-400 180v-14L0 160q200-14 400 0l400 6v14z" fill="#5aa84a" />
      <path d="M200 156v8M200 160q-30 2-52 18M200 160q30 2 52 18M200 164q-8 6-12 14" fill="none" stroke="#c28a4f" strokeWidth="5" strokeLinecap="round" />
      <path className="dm-stamm" d="M188 162l7-84h10l7 84z" fill="#a36b39" style={{ transform: `scaleY(${Math.max(0.12, Math.min(1, anteil * 1.6))})` }} />
      <ellipse cx="200" cy="58" rx="86" ry="54" fill="none" stroke="#bdf0ae" strokeOpacity=".35" strokeWidth="2" strokeDasharray="6 5" />
      {KRONE.slice(0, teile).map(([x, y], i) => (
        <circle key={i} className={stueck(i, fertigeTeile)} cx={x} cy={y} r="27" fill={["#35a352", "#43b45e", "#4cbf68"][i % 3]} stroke="#1c6b37" strokeWidth="2" />
      ))}
      {AEPFEL.slice(0, sammel).map(([x, y]) => (
        <g key={`${x}-${y}`} className="dm-neu"><circle cx={x} cy={y} r="8" fill="#e23f3f" stroke="#7d1717" strokeWidth="1.5" /><path d={`M${x} ${y - 8}q1-6 6-7`} fill="none" stroke="#5d3218" strokeWidth="2" /></g>
      ))}
      {lebt && [[146, 48], [190, 30], [236, 56], [210, 94], [160, 104], [258, 92], [214, 14], [130, 74]].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="6" fill="#ffd1dc" stroke="#e5678c" strokeWidth="2.5" className="dm-bluete" />
      ))}
    </>
  );
}

const SZENEN = { glocke: Turm, rakete: Rakete, baum: Baum };
const NAMEN: Record<DominoThema, [string, string]> = {
  glocke: ["Der Glockenturm wird gebaut", "Die Glocke läutet"],
  rakete: ["Die Rakete wird gebaut", "Die Rakete startet"],
  baum: ["Aus der Wurzel wächst ein Baum", "Der Baum blüht"],
};

export function Szene({ thema, ...p }: SzeneProps & { thema: DominoThema }) {
  const Bild = SZENEN[thema];
  return (
    <svg viewBox="0 0 400 180" preserveAspectRatio="xMidYMax meet" className={`dm-szene dm-${thema}` + (p.lebt ? " dm-lebt" : "")} role="img"
      aria-label={`${NAMEN[thema][p.lebt ? 1 : 0]}, ${p.fertigeTeile} von ${p.teile} Teilen`}>
      <Bild {...p} />
    </svg>
  );
}

export const GEGNER: Record<DominoThema, { name: string }> = { glocke: { name: "Eule Ella" }, rakete: { name: "Roboter Rio" }, baum: { name: "Papagei Pepe" } };

export function Gegner({ thema }: { thema: DominoThema }) {
  return (
    <svg viewBox="0 0 60 60" className="dm-figur" aria-hidden="true">
      {thema === "glocke" ? (
        <g>
          <path d="M10 10l10 6h20l10-6-2 16q6 8 4 18-4 14-22 14T8 44q-2-10 4-18z" fill="#a9713f" />
          <circle cx="21" cy="28" r="10" fill="#fff" /><circle cx="39" cy="28" r="10" fill="#fff" />
          <circle cx="22" cy="29" r="4.5" fill="#222" /><circle cx="38" cy="29" r="4.5" fill="#222" />
          <path d="M25 37h10l-5 8z" fill="#f2b705" />
        </g>
      ) : thema === "rakete" ? (
        <g>
          <path d="M30 12V4" stroke="#8b95c4" strokeWidth="3" /><circle cx="30" cy="5" r="4" fill="#e25555" />
          <rect x="8" y="12" width="44" height="42" rx="12" fill="#dfe6f5" stroke="#8b95c4" strokeWidth="3" />
          <rect x="14" y="20" width="32" height="18" rx="9" fill="#151a38" />
          <circle cx="23" cy="29" r="4" fill="#6fc3ff" /><circle cx="37" cy="29" r="4" fill="#6fc3ff" />
          <path d="M22 46h16" stroke="#39406b" strokeWidth="4" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <path d="M30 4q6 6 2 10 18 2 20 22 0 20-22 20T8 36Q8 14 28 14q-6-6 2-10z" fill="#e23f3f" />
          <path d="M12 42q4 14 18 14-2-14-18-14z" fill="#2f6fd6" />
          <circle cx="23" cy="28" r="8" fill="#fff" /><circle cx="24" cy="28" r="4" fill="#222" />
          <path d="M33 26q18 2 14 20-4-8-14-8z" fill="#f2b705" stroke="#8a5a00" strokeWidth="1.5" />
        </g>
      )}
    </svg>
  );
}

/** Vorschau: eine Reihe Steine, die letzte kippt */
function Vorschau({ texte, thema }: { texte: [string, string][]; thema: DominoThema }) {
  return (
    <svg className={`spiel-vorschau dm-vorschau dm-thema-${thema}`} viewBox="0 0 330 110" role="img" aria-label="Vorschau: eine Kette aus Dominosteinen">
      <rect x="0" y="0" width="330" height="110" rx="14" fill="var(--dm-filz)" />
      {texte.map(([a, b], i) => (
        <g key={i} transform={`translate(${12 + i * 106} ${i === 1 ? 38 : 30}) rotate(${i === 2 ? 9 : 0})`}>
          <rect y="3" width="98" height="46" rx="8" fill="rgb(0 0 0 / .3)" />
          <rect width="98" height="46" rx="8" fill="#fbf6e8" />
          <line x1="49" x2="49" y1="6" y2="40" stroke="#6b5a3a" strokeWidth="2" />
          <text x="25" y="29" textAnchor="middle" fontSize="13" fontWeight="700" fill="#22201c">{a}</text>
          <text x="74" y="29" textAnchor="middle" fontSize="13" fontWeight="700" fill="#22201c">{b}</text>
        </g>
      ))}
    </svg>
  );
}
export const EinheitenVorschau = () => <Vorschau thema="glocke" texte={[["2 m", "3 kg"], ["3000 g", "1 h"], ["60 min", "5 t"]]} />;
export const TermVorschau = () => <Vorschau thema="rakete" texte={[["2(x+1)", "x·x"], ["x²", "3x+6"], ["3(x+2)", "5x"]]} />;
export const WurzelVorschau = () => <Vorschau thema="baum" texte={[["√49", "√4"], ["2", "√50"], ["5√2", "√9"]]} />;
