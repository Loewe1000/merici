// Startbilder (Vorschau) für die Einzelspiele dieser Gruppe: kleine eigene Zeichnungen, je Spiel eine Szene.
import type { ReactNode } from "react";
import { registriereSpielUi } from "@schule/kern/src/ui/spiele/registry";

const bild = (farbe: string, inhalt: ReactNode) => function Vorschau() {
  return <svg viewBox="0 0 160 100" width="100%" style={{ display: "block", borderRadius: 12, background: farbe }} aria-hidden="true">{inhalt}</svg>;
};

const VORSCHAUEN = {
  funkpeilung: bild("#0d2440", <><path d="M20 78 L86 34 M140 78 L86 34" stroke="#ffe27a" strokeWidth="5" opacity=".55" /><path d="M14 92 l4 -20 h6 l4 20 Z M132 92 l4 -20 h6 l4 20 Z" fill="#fff" /><path d="M72 34 h28 l-6 9 h-16 Z" fill="#e5484d" /><path d="M86 32 V16 l12 12 Z" fill="#fff" /></>),
  schattenwerfer: bild("#1c1830", <><circle cx="20" cy="52" r="9" fill="#ffd34d" /><path d="M24 52 L150 8 V96 Z" fill="#ffd34d" opacity=".25" /><path d="M58 64 l12 -26 12 26 Z" fill="#38bdf8" /><path d="M112 82 l20 -58 20 58 Z" fill="#05030a" /></>),
  algenbluete: bild("#bfe4f7", <><ellipse cx="80" cy="66" rx="72" ry="28" fill="#2f86b8" /><g fill="#4caf50"><circle cx="50" cy="62" r="10" /><circle cx="64" cy="72" r="13" /><circle cx="42" cy="76" r="7" /></g><path d="M100 64 h30 l-6 10 h-20 Z" fill="#f59f00" /><circle cx="136" cy="18" r="10" fill="#ffd34d" /></>),
  "verpackungs-designer": bild("#e9edf2", <><rect x="6" y="76" width="148" height="10" rx="5" fill="#5b626d" /><rect x="28" y="36" width="30" height="40" rx="4" fill="#ff9f43" /><path d="M72 34 v36 a18 6 0 0 0 36 0 v-36" fill="#e5484d" /><ellipse cx="90" cy="34" rx="18" ry="6" fill="#d9a866" /><path d="M122 76 l14 -44 14 44 Z" fill="#38bdf8" /></>),
  "kommissar-vierfeld": bild("#f3ead2", <><path d="M30 8 h100 v84 h-100 Z M80 8 v84 M30 50 h100" fill="none" stroke="#6b5a33" strokeWidth="3" />{[[46, 24], [62, 28], [102, 22], [52, 66], [100, 70], [114, 64]].map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r="5" fill="#f1c59b" /><path d={`M${x - 6} ${y + 16} q0 -10 6 -10 t6 10 Z`} fill={i % 2 ? "#2f78d0" : "#e58a00"} /></g>)}</>),
  "rad-rennen": bild("#cdeafd", <><path d="M0 70 q50 -30 90 -6 q40 -24 70 0 v36 H0 Z" fill="#a5d67f" /><rect y="78" width="160" height="8" fill="#5b626d" /><circle cx="60" cy="62" r="16" fill="#fff" fillOpacity=".5" stroke="#1d2430" strokeWidth="4" /><path d="M60 62 V40" stroke="#2563eb" strokeWidth="6" /><circle cx="62" cy="31" r="8" fill="#f1c59b" /><path d="M128 78 V34" stroke="#111" strokeWidth="3" /><path d="M128 34 h20 v13 h-20 Z" fill="#111" /></>),
  folgenfaenger: bild("#0e1430", <><rect y="42" width="160" height="22" fill="#5eead4" opacity=".25" /><path d="M0 53 H160" stroke="#fff" strokeWidth="2" />{[[14, 12], [30, 86], [46, 26], [62, 74], [78, 40], [94, 62], [110, 48], [126, 57], [142, 52]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4.5" fill="#ffd34d" />)}</>),
  "extremwert-werkstatt": bild("#eef2f6", <><path d="M30 46 l48 -18 52 18 -48 22 Z" fill="#b98447" /><g fill="#2f78d0"><circle cx="62" cy="46" r="7" /><circle cx="80" cy="40" r="7" /><circle cx="90" cy="52" r="7" /></g><path d="M30 46 v24 l52 24 v-26 Z" fill="#e3b675" /><path d="M82 68 v26 l48 -22 v-26 Z" fill="#d09a55" /></>),
  "faktor-falle": bild("#08202c", <><rect x="46" y="8" width="68" height="68" rx="9" fill="#8b95a8" /><circle cx="80" cy="42" r="19" fill="none" stroke="#f5b942" strokeWidth="8" strokeDasharray="9 6" /><circle cx="80" cy="42" r="8" fill="#2b3140" /><path d="M10 88 H150" stroke="#5eead4" strokeWidth="2" /><g fill="#ffd34d"><circle cx="40" cy="88" r="5" /><circle cx="100" cy="88" r="5" /></g></>),
  "kennwert-schmiede": bild("#2a1c17", <><path d="M30 56 H112 q16 0 26 -9 q0 19 -32 22 q-14 3 -11 13 h13 v8 H52 v-8 h13 q3 -10 -11 -13 q-18 -2 -24 -13 Z" fill="#7d8597" /><path d="M96 10 l8 0 0 8 -28 30 -8 -8 Z" fill="#ffc14d" /><g fill="#ff8a2b"><path d="M20 14 l7 8 -7 8 -7 -8 Z" /><path d="M42 14 l7 8 -7 8 -7 -8 Z" /></g></>),
  "tangenten-jagd": bild("#0c1230", <><path d="M10 84 Q70 -20 150 78" fill="none" stroke="#5eead4" strokeWidth="3" /><path d="M6 66 L150 -6" stroke="#ffd34d" strokeWidth="4" /><circle cx="49" cy="44.5" r="7" fill="#ff8a5c" stroke="#fff" strokeWidth="2" /><g fill="#fff"><circle cx="24" cy="16" r="1.5" /><circle cx="132" cy="30" r="1.5" /><circle cx="108" cy="88" r="1.5" /></g></>),
};

for (const [id, vorschau] of Object.entries(VORSCHAUEN)) registriereSpielUi(id, { vorschau });
