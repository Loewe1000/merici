// Kurvenflug: Publikum unter dem Spielfeld. Vorne ruft der Anführer nach jedem Versuch etwas (Juhu, Zu hoch, Autsch),
// dahinter kommt mit jeder geschafften Runde ein Fan dazu; beim ersten Versuch trägt er eine Krone. Je Spiel andere Tiere:
// Sternenwesen (Laser), Seehunde (Delfin), Krabben (Surfer), Eulen (Feuerwerk).
import type { KurvenSpiel } from "../kurvenflug";
import { Bonusding } from "./KurvenSzene";

export type Stimmung = "ruhe" | "flug" | "volltreffer" | "jubel" | "fast" | "hoch" | "tief" | "autsch" | "oje";
type Gesicht = "normal" | "froh" | "baff" | "aua";

const RUF: Record<Stimmung, string> = {
  ruhe: "Hol dir die Krone!", flug: "Oooh …", volltreffer: "Volltreffer!", jubel: "Juhu!",
  fast: "Fast!", hoch: "Zu hoch!", tief: "Zu tief!", autsch: "Autsch!", oje: "Oje!",
};
const gesichtZu = (s: Stimmung): Gesicht => (s === "volltreffer" || s === "jubel" ? "froh" : s === "autsch" ? "aua" : s === "ruhe" ? "normal" : "baff");

/** Augen und Mund, Mitte zwischen den Augen bei (0|y) */
function Mimik({ art, y, a = 7 }: { art: Gesicht; y: number; a?: number }) {
  const strich = { fill: "none", stroke: "#14213d", strokeWidth: 2.2, strokeLinecap: "round" as const };
  return (
    <g>
      {[-a, a].map((x) => (art === "froh"
        ? <path key={x} d={`M${x - 3.5} ${y + 1}q3.5 -5 7 0`} {...strich} />
        : art === "aua"
          ? <path key={x} d={`M${x - 3} ${y - 3}l6 6m0 -6l-6 6`} {...strich} />
          : <g key={x}><circle cx={x} cy={y} r={art === "baff" ? 4.5 : 3.5} fill="#fff" /><circle cx={x} cy={y} r={art === "baff" ? 1.7 : 2.2} fill="#14213d" /></g>))}
      {art === "froh" ? <path d={`M-5 ${y + 7}q5 9 10 0z`} fill="#8a1c3b" />
        : art === "normal" ? <path d={`M-4 ${y + 8}q4 4 8 0`} {...strich} />
          : <ellipse cx={0} cy={y + 10} rx={3.2} ry={4} fill="#14213d" />}
    </g>
  );
}

/** Figur mit den Füßen bei (0|0), etwa 48 hoch */
function Tier({ spiel, art }: { spiel: KurvenSpiel; art: Gesicht }) {
  const hoch = art === "froh";
  if (spiel === "laser") {
    return (
      <g>
        <path d={hoch ? "M-14 -18L-23 -34M14 -18L23 -34" : "M-14 -18L-23 -8M14 -18L23 -8"} stroke="#5fd38a" strokeWidth="5" strokeLinecap="round" />
        <path d="M0 -40V-48" stroke="#5fd38a" strokeWidth="2.5" /><circle cy={-49} r={3.5} fill="#ffe066" />
        <path d="M-17 0C-19 -28 -12 -41 0 -41S19 -28 17 0Z" fill="#7ee3a4" stroke="#1f6b45" strokeWidth="2" />
        <Mimik art={art} y={-24} />
      </g>
    );
  }
  if (spiel === "parabel") {
    return (
      <g>
        <path d={hoch ? "M-14 -18Q-28 -26 -23 -37Q-15 -30 -10 -26M14 -18Q28 -26 23 -37Q15 -30 10 -26" : "M-14 -15Q-28 -8 -24 -1L-10 -6M14 -15Q28 -8 24 -1L10 -6"} fill="#8b97a8" stroke="#3b4657" strokeWidth="2" strokeLinejoin="round" />
        <path d="M-18 0C-18 -20 -15 -43 0 -43S18 -20 18 0Z" fill="#a9b4c4" stroke="#3b4657" strokeWidth="2" />
        <ellipse cy={-18} rx={9} ry={6.5} fill="#e3e8ef" />
        <Mimik art={art} y={-29} />
      </g>
    );
  }
  if (spiel === "welle") {
    return (
      <g>
        <path d="M-15 -8L-23 0M-9 -5L-13 1M15 -8L23 0M9 -5L13 1" stroke="#a82a1c" strokeWidth="3.5" strokeLinecap="round" />
        {[-1, 1].map((v) => (
          <g key={v} transform={`scale(${v} 1)`}>
            <path d={hoch ? "M15 -22L21 -34" : "M17 -18L24 -22"} stroke="#a82a1c" strokeWidth="3.5" strokeLinecap="round" />
            <path transform={hoch ? "translate(21 -39)" : "translate(25 -25)"} d="M0 7C-9 5 -8 -7 0 -8L0 -1L5 -7C10 -2 8 6 0 7Z" fill="#ff6b4a" stroke="#a82a1c" strokeWidth="1.8" strokeLinejoin="round" />
          </g>
        ))}
        <ellipse cy={-18} rx={20} ry={16} fill="#ff6b4a" stroke="#a82a1c" strokeWidth="2" />
        <Mimik art={art} y={-23} />
      </g>
    );
  }
  return (
    <g>
      <path d={hoch ? "M-14 -24L-27 -40L-13 -34M14 -24L27 -40L13 -34" : "M-15 -28Q-26 -16 -16 -6M15 -28Q26 -16 16 -6"} fill="#8a5a3a" stroke="#f0d2a8" strokeWidth="2" strokeLinejoin="round" />
      <path d="M-17 -13C-18 -32 -16 -40 -15 -47L-6 -40H6L15 -47C16 -40 18 -32 17 -13Q14 0 0 0T-17 -13Z" fill="#b07a4f" stroke="#f0d2a8" strokeWidth="2" />
      <ellipse cy={-11} rx={10} ry={9} fill="#f0d2a8" />
      <Mimik art={art} y={-29} />
    </g>
  );
}

const Krone = () => <path d="M-11 -50L-13 -63L-5 -56L0 -66L5 -56L13 -63L11 -50Z" fill="#ffd23f" stroke="#8a5a00" strokeWidth="1.8" strokeLinejoin="round" />;

const GRUND: Record<KurvenSpiel, { himmel: string; boden: string; leer: string }> = {
  laser: { himmel: "#232659", boden: "#3b3f7a", leer: "#aeb4e8" },
  parabel: { himmel: "#cfe6f5", boden: "#8a6a48", leer: "#2b5574" },
  welle: { himmel: "#cfe6f5", boden: "#eccb85", leer: "#2b5574" },
  potenz: { himmel: "#2a1a52", boden: "#0c0822", leer: "#c3b4ee" },
};

/** je geschaffter Runde: Punkte, ob beim ersten Versuch, ob mit Bonus */
export interface Gewonnen { punkte: number; erster: boolean; bonus: boolean; /** getroffene Ziele */ ziele: number }

export function Publikum({ spiel, runden, gewonnen, stimmung, schuss }: {
  spiel: KurvenSpiel; runden: number; gewonnen: Gewonnen[]; stimmung: Stimmung; schuss: number;
}) {
  const g = GRUND[spiel];
  const art = gesichtZu(stimmung);
  const froh = art === "froh";
  const platz = (i: number) => 308 + i * Math.min(90, 302 / Math.max(1, runden - 1));
  const kronen = gewonnen.filter((g) => g.erster).length;
  return (
    <svg className="kf-publikum" viewBox="0 0 640 84" role="img" aria-label={`Publikum: ${gewonnen.length} von ${runden} Fans, ${kronen} Kronen. ${RUF[stimmung]}`}>
      <rect width={640} height={84} rx={14} fill={g.himmel} />
      <path d="M0 74H640V70Q640 84 626 84H14Q0 84 0 70Z" fill={g.boden} />
      <rect y={74} width={640} height={3} fill={g.boden} />
      <g transform="translate(50 76)">
        <g key={schuss + stimmung} className={froh ? "kf-huepf" : art === "normal" || stimmung === "flug" ? undefined : "kf-wackel"}>
          <g transform="scale(1.1)"><Tier spiel={spiel} art={art} /></g>
        </g>
      </g>
      <path d="M100 20H250Q262 20 262 32V44Q262 56 250 56H100Q88 56 88 44V42L78 40L88 32Q88 20 100 20Z" fill="#fff" stroke="#14213d" strokeWidth="1.5" />
      <text x={175} y={45} textAnchor="middle" className="kf-ruf">{RUF[stimmung]}</text>
      {Array.from({ length: runden }, (_, i) => (
        <g key={i} transform={`translate(${platz(i)} 76)`}>
          {i < gewonnen.length ? (
            <g key={froh ? "h" + schuss : "r"} className={froh ? (i === gewonnen.length - 1 ? "kf-neu" : "kf-huepf") : undefined} style={froh ? { animationDelay: `${i * 0.08}s` } : undefined}>
              <Tier spiel={spiel} art={froh ? "froh" : "normal"} />
              {gewonnen[i].erster && <Krone />}
              {gewonnen[i].bonus && <g transform="translate(27 -14)"><Bonusding spiel={spiel} /></g>}
            </g>
          ) : (
            <g>
              <path d="M-16 0C-17 -26 -11 -40 0 -40S17 -26 16 0Z" fill="none" stroke={g.leer} strokeWidth="2" strokeDasharray="5 5" />
              <text y={-13} textAnchor="middle" fontSize="20" fontWeight="800" fill={g.leer}>?</text>
            </g>
          )}
        </g>
      ))}
    </svg>
  );
}
