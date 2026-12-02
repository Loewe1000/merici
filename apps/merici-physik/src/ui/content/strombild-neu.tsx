// Strombilder, zweiter Teil (t: "strombild"): Aufbau wie auf einem Foto, Bildfolge der elektrischen Klingel, Stromkreis aus Bauteilen (auch unvollständig),
// Versuche zur Stromwirkung (Draht, Kompass). Antippen als Hauptbedienung, Ziele mindestens 44 px, Tasten gehen auch; mit reduzierter Bewegung
// springen die Bilder statt zu gleiten. Nichts wird gespeichert oder geprüft. Texte für Vorlesehilfe: content/physik/strombild.ts.
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { strombildText } from "../../content/physik/strombild";
import { Birne, useGleiten, useReduziert } from "./strombild-kit";

const taste = (f: () => void) => (e: ReactKeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); f(); } };

// ---------------------------------------------------------------------------
// Aufbau wie auf einem Foto

function Tisch() {
  return (
    <g aria-hidden="true">
      <rect x="0" y="0" width="360" height="220" fill="#d9bb8c" />
      {[44, 92, 140, 188].map((y) => <path key={y} d={`M0 ${y} H360`} stroke="#c6a370" strokeWidth="1.5" />)}
      {[70, 210, 300].map((x, i) => <path key={x} d={`M${x} ${i % 2 ? 44 : 92} v48`} stroke="#c6a370" strokeWidth="1" />)}
    </g>
  );
}

const KABEL = (d: string, farbe: string) => (
  <g key={d} aria-hidden="true" fill="none" strokeLinecap="round">
    <path d={d} stroke="rgba(0,0,0,.35)" strokeWidth="7" transform="translate(1.5 2.5)" />
    <path d={d} stroke={farbe} strokeWidth="5" />
  </g>
);

function Fassung({ x, motor, an = false }: { x: number; motor: boolean; an?: boolean }) {
  if (motor) {
    return (
      <g aria-hidden="true">
        <rect x={x - 34} y={98} width={70} height={42} rx={9} fill="#9aa1a9" stroke="#4a5058" strokeWidth="2" />
        <rect x={x - 34} y={106} width={70} height={5} fill="rgba(255,255,255,.35)" />
        <rect x={x + 32} y={106} width={10} height={26} rx={3} fill="#6e757d" stroke="#4a5058" strokeWidth="1.5" />
        <rect x={x + 42} y={116} width={30} height={6} rx={2} fill="#d0d4d9" stroke="#4a5058" strokeWidth="1.2" />
        <ellipse cx={x + 70} cy={119} rx={4} ry={16} fill="#cdb98a" stroke="#4a5058" strokeWidth="1.2" />
        <circle cx={x - 16} cy={140} r={5} fill="#c9a23a" stroke="#5a4a14" strokeWidth="1.2" />
        <circle cx={x + 18} cy={140} r={5} fill="#c9a23a" stroke="#5a4a14" strokeWidth="1.2" />
      </g>
    );
  }
  return (
    <g aria-hidden="true">
      <rect x={x - 24} y={138} width={48} height={24} rx={5} fill="#ebe7de" stroke="#7d786c" strokeWidth="2" />
      <rect x={x - 12} y={122} width={24} height={18} rx={3} fill="#b9bec4" stroke="#6e757d" strokeWidth="1.5" />
      {/* geschlossener Schalter: die Lampe leuchtet auch auf dem Foto */}
      {an && <circle cx={x} cy={96} r={40} fill="#ffd84d" fillOpacity=".45" />}
      <circle cx={x} cy={96} r={26} fill={an ? "#fff3b0" : "#f6f3e8"} fillOpacity=".92" stroke="#8a867d" strokeWidth="2" />
      <path d={`M${x - 8} 122 L${x - 8} 106 L${x - 3} 96 L${x + 3} 106 L${x + 8} 96 L${x + 8} 122`} fill="none" stroke="#6f6a63" strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx={x - 16} cy={151} r={4} fill="#c9a23a" stroke="#5a4a14" strokeWidth="1.2" /><circle cx={x + 16} cy={151} r={4} fill="#c9a23a" stroke="#5a4a14" strokeWidth="1.2" />
    </g>
  );
}

function FlachBatterie({ x, y, leisteOben }: { x: number; y: number; leisteOben: boolean }) {
  return (
    <g aria-hidden="true">
      <rect x={x} y={y} width={74} height={70} rx={4} fill="#e0b43a" stroke="#7a6320" strokeWidth="2" />
      <rect x={x} y={y} width={74} height={18} rx={4} fill="#b8892a" />
      {leisteOben && <path d={`M${x + 8} ${y + 38} H${x + 66} M${x + 8} ${y + 50} H${x + 50}`} stroke="rgba(90,60,10,.55)" strokeWidth="2.5" strokeLinecap="round" />}
    </g>
  );
}

/** Polklemme mit Vorzeichen: Das Kabelende endet sichtbar auf der Klemme (Mitte cx|cy). */
function Pol({ cx, cy, plus, lx, ly, anker = "middle" }: { cx: number; cy: number; plus: boolean; lx: number; ly: number; anker?: "start" | "middle" | "end" }) {
  return (
    <g aria-hidden="true">
      <circle cx={cx} cy={cy} r={8} fill="#c9a23a" stroke="#5a4a14" strokeWidth="2" />
      <circle cx={cx} cy={cy} r={3} fill="#7a6320" />
      <text x={lx} y={ly} textAnchor={anker} dominantBaseline="central" fontSize="20" fontWeight="800" fill={plus ? "#a52a2a" : "#1f2a44"} stroke="#fff" strokeWidth="4" paintOrder="stroke" strokeLinejoin="round">{plus ? "+" : "−"}</text>
    </g>
  );
}

function KippSchalter({ x, y, offen }: { x: number; y: number; offen: boolean }) {
  // Platte größer und heller als zuvor, damit die Hebelstellung auf dem kleinen Foto sofort zu erkennen ist:
  // geschlossen liegt der Hebel flach auf dem rechten Kontakt, offen steht er steil nach oben und der rechte Kontakt bleibt frei
  const pol = (cx: number) => <g><circle cx={cx} cy={y} r={7} fill="#d8dde2" stroke="#2c3238" strokeWidth="2" /><circle cx={cx} cy={y} r={2.5} fill="#5a6470" /></g>;
  return (
    <g aria-hidden="true">
      <rect x={x - 32} y={y - 15} width={64} height={30} rx={7} fill="#c9cfd6" stroke="#1d2126" strokeWidth="2.5" />
      {pol(x - 20)}{pol(x + 20)}
      {offen
        ? <g><path d={`M${x - 20} ${y} L${x + 2} ${y - 34}`} stroke="#fff" strokeWidth="11" strokeLinecap="round" /><path d={`M${x - 20} ${y} L${x + 2} ${y - 34}`} stroke="#c0392b" strokeWidth="7" strokeLinecap="round" /><circle cx={x + 2} cy={y - 34} r={6.5} fill="#e5584a" stroke="#7a2118" strokeWidth="1.5" /></g>
        : <g><path d={`M${x - 20} ${y} L${x + 20} ${y}`} stroke="#fff" strokeWidth="11" strokeLinecap="round" /><path d={`M${x - 20} ${y} L${x + 20} ${y}`} stroke="#c0392b" strokeWidth="7" strokeLinecap="round" /><circle cx={x + 20} cy={y} r={5.5} fill="#e5584a" stroke="#7a2118" strokeWidth="1.5" /></g>}
    </g>
  );
}

export function FotoBild({ aufbau, offen, caption }: { aufbau: "lampe" | "kabel" | "motor"; offen: boolean; caption?: string }) {
  const text = strombildText({ t: "strombild", bild: { art: "foto", aufbau, offen } });
  return (
    <figure className="ct-strom sb-foto">
      <svg className="sb-svg foto" viewBox="0 0 360 220" role="img" aria-label={text}>
        <Tisch />
        {aufbau === "kabel" ? (
          <g>
            {KABEL("M54 152 C 6 210 120 218 140 192 C 160 166 104 160 130 184 C 156 206 205 204 217 158", "#3b6fb5")}
            {KABEL("M86 151 C 140 150 180 134 217 134", "#b83a3a")}
            <Fassung x={70} motor={false} />
            <FlachBatterie x={224} y={110} leisteOben={false} />
            <Pol cx={217} cy={134} plus lx={238} ly={134} anker="start" /><Pol cx={217} cy={158} plus={false} lx={238} ly={158} anker="start" />
          </g>
        ) : (
          <g>
            {KABEL("M54 152 C 20 220 372 222 342 126 C 338 78 298 74 288 98", "#2b2b2f")}
            {KABEL("M240 98 C 228 92 212 106 206 126 C 200 146 192 158 182 164", "#b83a3a")}
            {KABEL(aufbau === "motor" ? "M138 164 C 120 172 110 150 98 142" : "M138 164 C 120 176 100 160 90 153", "#3b6fb5")}
            <Fassung x={aufbau === "motor" ? 66 : 70} motor={aufbau === "motor"} an={!offen && aufbau === "lampe"} />
            <FlachBatterie x={224} y={104} leisteOben />
            <Pol cx={240} cy={98} plus lx={240} ly={80} /><Pol cx={288} cy={98} plus={false} lx={288} ly={80} />
            <KippSchalter x={160} y={164} offen={offen} />
          </g>
        )}
      </svg>
      <figcaption className="pb-caption">{caption ?? ""}</figcaption>
    </figure>
  );
}

// ---------------------------------------------------------------------------
// Klingel als Bildfolge

interface KlBild { a: number; kontakt: boolean; strom: boolean; ton: boolean; feder: boolean; text: string }
const KL_BILDER: KlBild[] = [
  { a: 0, kontakt: true, strom: true, ton: false, feder: false, text: "Bild 1: Der Taster ist gedrückt. Der Anker liegt an der Kontaktschraube. In den Drähten fließt Strom." },
  { a: 0.5, kontakt: true, strom: true, ton: false, feder: false, text: "Bild 2: Der Strom fließt durch die Spule. Der Anker bewegt sich auf den Eisenkern zu." },
  { a: 0.8, kontakt: true, strom: true, ton: true, feder: false, text: "Bild 3: Der Klöppel trifft die Glocke. Sie klingt. Der Kontakt ist noch geschlossen." },
  { a: 1, kontakt: false, strom: false, ton: false, feder: false, text: "Bild 4: Der Anker liegt am Eisenkern. Zwischen Anker und Kontaktschraube ist eine Lücke. In den Drähten fließt kein Strom." },
  { a: 0.12, kontakt: true, strom: true, ton: false, feder: true, text: "Bild 5: Die Feder hat den Anker zurückgezogen. Der Kontakt ist wieder geschlossen, es fließt wieder Strom. Dann geht es mit Bild 2 weiter." },
];
const HX = 200, HY = 205;

export function KlingelBild({ start, caption }: { start: number; caption?: string }) {
  const [schritt, setSchritt] = useState(Math.max(0, Math.min(KL_BILDER.length - 1, start)));
  const [spielt, setSpielt] = useState(false);
  const reduziert = useReduziert();
  const bild = KL_BILDER[schritt]!;
  const a = useGleiten(bild.a, reduziert, 420);
  useEffect(() => {
    if (!spielt) return;
    const id = window.setInterval(() => setSchritt((s) => (s + 1) % KL_BILDER.length), reduziert ? 2200 : 1500);
    return () => window.clearInterval(id);
  }, [spielt, reduziert]);
  const th = 7 - 14 * a;
  const rad = (th * Math.PI) / 180;
  const sin = Math.sin(rad), cos = Math.cos(rad);
  const fx = HX + 5 * cos + 35 * sin, fy = HY + 5 * sin - 35 * cos;
  const spitze = a <= 0.81 ? 222 : fx + 10;
  const federX = HX + 5 * cos + 105 * sin, federY = HY + 5 * sin - 105 * cos;
  const zick = (() => {
    const n = 7, x1 = 252, dx = (x1 - federX) / n;
    return Array.from({ length: n + 1 }, (_, i) => `${i === 0 ? "M" : "L"}${federX + dx * i} ${federY + (i === 0 || i === n ? 0 : i % 2 ? -4 : 4)}`).join(" ");
  })();
  const draht = "sb-draht" + (bild.strom ? " strom" : "");
  return (
    <div className="ct-strom sb-bild">
      <p className="pb-caption">{caption ?? "Die elektrische Klingel in fünf Bildern. Gehe mit Weiter durch die Bilder oder lass sie ablaufen."}</p>
      <svg className="sb-svg kl" viewBox="0 0 300 246" role="img" aria-label={`Elektrische Klingel. ${bild.text}`}>
        {/* Drähte */}
        <g fill="none" aria-hidden="true">
          <path className={draht} d="M38 206 V226 H78" />
          <path className={draht} d="M122 226 H272 V170 H262" />
          <path className={draht} d={`M${HX} ${HY} H170 V148`} />
          <path className={draht} d="M106 148 V154 H38 V160" />
        </g>
        {/* Batterie */}
        <g aria-hidden="true">
          <rect x="20" y="160" width="36" height="46" rx="5" className="sb-batterie" />
          <text x="38" y="176" className="sb-pol plus">+</text><text x="38" y="198" className="sb-pol">−</text>
        </g>
        {/* Taster, gedrückt */}
        <g aria-hidden="true">
          <rect x="78" y="220" width="44" height="12" rx="3" fill="#4a5568" stroke="var(--ink)" strokeWidth="1.5" />
          <rect x="88" y="212" width="24" height="9" rx="3" className="sb-druck" />
        </g>
        {/* Glocke */}
        <g aria-hidden="true">
          <path d="M160 66 v-9" stroke="var(--ink)" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M138 90 A22 22 0 0 1 182 90 Z" fill="#d9b24a" stroke="var(--ink)" strokeWidth="2" strokeLinejoin="round" />
          {bild.ton && <g fill="none" stroke="#e08a1e" strokeWidth="2.2" strokeLinecap="round"><path d="M126 70 q-8 6 -4 16" /><path d="M118 62 q-14 12 -8 30" /><path d="M160 36 v-8" /><path d="M146 40 l-5 -7" /><path d="M174 40 l5 -7" /></g>}
        </g>
        {/* Spule mit Eisenkern */}
        <g aria-hidden="true">
          <rect x="92" y="121" width="93" height="18" fill="#9aa1a9" stroke="var(--ink)" strokeWidth="1.8" />
          <rect x="100" y="112" width="74" height="36" rx="4" fill="#c8743c" stroke="var(--ink)" strokeWidth="1.8" />
          {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${108 + i * 8} 113 v34`} stroke="rgba(70,35,10,.55)" strokeWidth="2" />)}
          {bild.strom && <rect x="96" y="108" width="82" height="44" rx="8" fill="none" stroke="#ffb02e" strokeWidth="3" opacity=".55" strokeDasharray="5 4" />}
        </g>
        {/* Kontaktschraube */}
        <g aria-hidden="true">
          <rect x="224" y="166" width="38" height="8" rx="2" fill="#b9bec4" stroke="var(--ink)" strokeWidth="1.5" />
          <rect x="246" y="161" width="9" height="18" rx="2" fill="#8d949c" stroke="var(--ink)" strokeWidth="1.2" />
          <circle cx="222" cy="170" r="3.5" fill={bild.kontakt ? "#e0a526" : "#9aa0a8"} stroke="var(--ink)" strokeWidth="1.2" />
        </g>
        {/* Kontaktfeder am Anker */}
        <path d={`M${fx} ${fy} H${spitze}`} stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" aria-hidden="true" />
        {/* Feder (Zugfeder hinter dem Anker) */}
        <g aria-hidden="true">
          <path d={zick} fill="none" stroke={bild.feder ? "#2b8a5a" : "#6b7280"} strokeWidth={bild.feder ? 3 : 2} strokeLinejoin="round" />
          <rect x="252" y="92" width="8" height="16" rx="2" fill="#8d949c" stroke="var(--ink)" strokeWidth="1.2" />
          {bild.feder && <path d="M232 84 L214 84 M222 78 L214 84 L222 90" fill="none" stroke="#2b8a5a" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />}
        </g>
        {/* Anker mit Klöppel */}
        <g aria-hidden="true" transform={`rotate(${th} ${HX} ${HY})`}>
          <rect x="195" y="70" width="10" height="135" rx="3" fill="#8d949c" stroke="var(--ink)" strokeWidth="1.8" />
          <path d="M196 76 L178 65" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" />
          <circle cx="178" cy="65" r="6.5" fill="#6b7280" stroke="var(--ink)" strokeWidth="1.5" />
        </g>
        <circle cx={HX} cy={HY} r="5" fill="#4a5568" stroke="var(--ink)" strokeWidth="1.5" aria-hidden="true" />
        {/* Beschriftungen */}
        <g aria-hidden="true">
          <text x="100" y="244" className="sb-label klein">Taster</text>
          <text x="137" y="168" className="sb-label klein">Spule</text>
          <text x="66" y="116" className="sb-label klein">Eisenkern</text>
          <text x="160" y="46" className="sb-label klein">Glocke</text>
          <text x="236" y="62" className="sb-label klein">Anker</text>
          <text x="262" y="132" className="sb-label klein" style={{ textAnchor: "end" }}>Feder</text>
          <text x="243" y="196" className="sb-label klein">Kontakt</text>
        </g>
      </svg>
      <div className="sb-pillen" role="group" aria-label="Bilder der Klingel">
        {KL_BILDER.map((_, i) => <button key={i} type="button" className={"sb-pille" + (i === schritt ? " an" : "")} aria-pressed={i === schritt} aria-label={`Bild ${i + 1}`} onClick={() => { setSpielt(false); setSchritt(i); }}>{i + 1}</button>)}
      </div>
      <div className="sb-knoepfe">
        <button type="button" className="sb-knopf" disabled={schritt === 0} onClick={() => { setSpielt(false); setSchritt((s) => Math.max(0, s - 1)); }}>Zurück</button>
        <button type="button" className="sb-knopf" disabled={schritt === KL_BILDER.length - 1} onClick={() => { setSpielt(false); setSchritt((s) => Math.min(KL_BILDER.length - 1, s + 1)); }}>Weiter</button>
        <button type="button" className={"sb-knopf" + (spielt ? " an" : "")} aria-pressed={spielt} onClick={() => setSpielt((p) => !p)}>{spielt ? "Anhalten" : "Ablaufen lassen"}</button>
      </div>
      <p className="match-sr sb-status" role="status" aria-live="polite">{bild.text}</p>
      <p className="sb-status" aria-hidden="true">{bild.text}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Stromkreis aus Bauteilen (mit und ohne fehlendes Bauteil)

const BT = [
  { name: "Quelle", farbe: "#d94b4b", text: "Die Quelle liefert die Energie, zum Beispiel eine Batterie." },
  { name: "Verbraucher", farbe: "#e0a526", text: "Der Verbraucher wandelt Energie um, zum Beispiel in Licht." },
  { name: "Schalter", farbe: "#3b82c4", text: "Der Schalter öffnet und schließt den Stromkreis." },
  { name: "Leitung", farbe: "#3aa66b", text: "Die Leitungen verbinden die Bauteile miteinander." },
];

function Geraet({ art, an }: { art: "lampe" | "motor" | "klingel"; an: boolean }) {
  if (art === "lampe") return <Birne x={180} y={44} an={an} r={22} />;
  if (art === "motor") {
    return (
      <g aria-hidden="true">
        <circle cx={180} cy={44} r={22} className="sb-kasten rund" />
        <text x={180} y={51} className="sb-label" style={{ fontSize: 20 }}>M</text>
      </g>
    );
  }
  return (
    <g aria-hidden="true">
      <path d="M156 56 A24 24 0 0 1 204 56 Z" fill="#d9b24a" stroke="var(--ink)" strokeWidth="2" strokeLinejoin="round" />
      <circle cx={180} cy={62} r={4.5} fill="#6b7280" stroke="var(--ink)" strokeWidth="1.5" />
      <path d="M180 28 v-6" stroke="var(--ink)" strokeWidth="2.5" strokeLinecap="round" />
    </g>
  );
}

export function BauteileBild({ geraet, fehlt, caption }: { geraet: "lampe" | "motor" | "klingel"; fehlt?: 0 | 1 | 2 | 3; caption?: string }) {
  const voll = fehlt === undefined;
  // Das Vollbild mit Legende zeigt immer die Lampe; Klingel, Motor nur im Bild mit fehlendem Bauteil, wo der Text das Gerät nennt.
  const geraetZeichen = voll ? "lampe" : geraet;
  const hat = (k: number) => fehlt !== k;
  // Schalter fehlt: Leitung läuft durch, der Verbraucher ist dauernd an. Sonst ist der Kreis nur im vollständigen Bild geschlossen.
  const an = voll || fehlt === 2;
  // Vollbild mit Legende: Zeichnung in den Farben der Legende (Leitung grün, Schalter blau, Quelle rot, Verbraucher gelb)
  const draht = "sb-draht" + (voll ? " leitung" : an ? " strom" : "");
  const ohneDraht = fehlt === 3;
  return (
    <div className="ct-strom sb-bild">
      <p className="pb-caption">{caption ?? (voll ? "Ein Stromkreis aus Quelle, Verbraucher, Schalter und Leitung." : "Ein unvollständiger Stromkreis: Das Bild zeigt nur, was vorhanden ist.")}</p>
      <svg className="sb-svg bauteile" viewBox="0 0 480 200" role="img" aria-label={voll ? "Stromkreis mit Quelle, Verbraucher, Schalter und Leitung." : strombildText({ t: "strombild", bild: { art: "bauteile", geraet, fehlt } })}>
        {/* Leitungen */}
        {!ohneDraht && (
          <g fill="none" aria-hidden="true">
            <path className={draht} d={hat(0) ? "M52 80 V44" : "M52 82 V44"} />
            <path className={draht} d={fehlt === 1 ? "M52 44 H212" : "M52 44 H216"} />
            <path className={draht} d={fehlt === 1 ? "M268 44 H432" : "M264 44 H432"} />
            <path className={draht} d="M432 44 V160" />
            <path className={draht} d={fehlt === 2 ? "M432 160 H52" : "M432 160 H274"} />
            {fehlt !== 2 && <path className={draht} d="M206 160 H52" />}
            <path className={draht} d={hat(0) ? "M52 160 V128" : "M52 160 V132"} />
          </g>
        )}
        {/* Quelle */}
        {hat(0) && (
          <g aria-hidden="true">
            <rect x="30" y="78" width="44" height="52" rx="6" className="sb-batterie" style={voll ? { fill: BT[0]!.farbe } : undefined} />
            <text x="52" y="97" className="sb-pol plus">+</text><text x="52" y="120" className="sb-pol">−</text>
          </g>
        )}
        {!hat(0) && <g aria-hidden="true" fill="var(--surface)" stroke="var(--ink)" strokeWidth="2"><circle cx="52" cy="82" r="3.5" /><circle cx="52" cy="132" r="3.5" /></g>}
        {/* Verbraucher */}
        <g transform="translate(60 0)">
          {hat(1) && <Geraet art={geraetZeichen} an={an} />}
          {!hat(1) && <g aria-hidden="true" fill="var(--surface)" stroke="var(--ink)" strokeWidth="2"><circle cx="152" cy="44" r="3.5" /><circle cx="208" cy="44" r="3.5" /></g>}
        </g>
        {/* Schalter (geschlossen) */}
        <g transform="translate(60 0)">
        {hat(2) && (
          <g aria-hidden="true">
            <circle cx="146" cy="160" r="4.5" className="sb-klemme" style={voll ? { fill: BT[2]!.farbe } : undefined} /><circle cx="214" cy="160" r="4.5" className="sb-klemme" style={voll ? { fill: BT[2]!.farbe } : undefined} />
            <path d="M146 160 H214" className="sb-hebel an" style={{ stroke: voll ? BT[2]!.farbe : ohneDraht ? "var(--ink)" : "#c99700" }} />
          </g>
        )}
        </g>
        {/* Namen im Bild (nur im vollständigen Bild), in der Farbe des Bauteils */}
        {voll && (
          <g aria-hidden="true">
            <text x="92" y="108" className="sb-label klein farbig" style={{ textAnchor: "start", ["--lc" as string]: BT[0]!.farbe }}>Quelle</text>
            <text x="240" y="112" className="sb-label klein farbig" style={{ ["--lc" as string]: BT[1]!.farbe }}>Verbraucher</text>
            <text x="240" y="188" className="sb-label klein farbig" style={{ ["--lc" as string]: BT[2]!.farbe }}>Schalter</text>
            <text x="422" y="106" className="sb-label klein farbig" style={{ textAnchor: "end", ["--lc" as string]: BT[3]!.farbe }}>Leitung</text>
          </g>
        )}
      </svg>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Versuche zur Stromwirkung: Draht und Kompass

function KippHebel({ x, y, an }: { x: number; y: number; an: boolean }) {
  return (
    <g aria-hidden="true">
      <circle cx={x - 28} cy={y} r="4.5" className="sb-klemme" /><circle cx={x + 28} cy={y} r="4.5" className="sb-klemme" />
      {an ? <path d={`M${x - 28} ${y} H${x + 28}`} className="sb-hebel an" /> : <path d={`M${x - 28} ${y} L${x + 22} ${y - 22}`} className="sb-hebel" />}
    </g>
  );
}

function SchalterKnopf({ an, set }: { an: boolean; set: (a: boolean) => void }) {
  return <button type="button" className={"sb-knopf gross" + (an ? " an" : "")} aria-pressed={an} onClick={() => set(!an)}>Schalter: {an ? "an" : "aus"}</button>;
}

function mischen(c1: [number, number, number], c2: [number, number, number], t: number): string {
  return `rgb(${c1.map((v, i) => Math.round(v + (c2[i]! - v) * t)).join(",")})`;
}

function DrahtVersuch({ caption }: { caption?: string }) {
  const [an, setAn] = useState(false);
  const reduziert = useReduziert();
  const [heiss, setHeiss] = useState(0);
  const hRef = useRef(0);
  useEffect(() => {
    if (reduziert) { hRef.current = an ? 1 : 0; setHeiss(hRef.current); return; }
    let id = 0, letzte = 0;
    const tick = (t: number) => {
      if (letzte) {
        const dt = (t - letzte) / 1000;
        hRef.current = Math.max(0, Math.min(1, hRef.current + (an ? 0.42 : -0.9) * dt));
        setHeiss(hRef.current);
      }
      letzte = t;
      if (an ? hRef.current < 1 : hRef.current > 0) id = requestAnimationFrame(tick); else letzte = 0;
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [an, reduziert]);
  const farbe = heiss < 0.5 ? mischen([154, 160, 168], [240, 138, 44], heiss / 0.5) : mischen([240, 138, 44], [255, 77, 42], (heiss - 0.5) / 0.5);
  // nur der Zustand des Schalters; ob und wie die Drähte warm werden, zeigt das Bild und verrät die Statuszeile nicht
  const text = `Schalter: ${an ? "an" : "aus"}.`;
  const strom = an ? " strom" : "";
  return (
    <div className="ct-strom sb-bild">
      <p className="pb-caption">{caption ?? "Schalte den Strom ein und beobachte die beiden Drähte. Beide bestehen aus demselben Metall."}</p>
      <svg className="sb-svg" viewBox="0 0 360 200" role="img" aria-label={`Batterie, Schalter, ein dicker und ein dünner Draht in einem Stromkreis. ${text}`}>
        <g fill="none" aria-hidden="true">
          <path className={"sb-draht" + strom} d="M42 76 V34 H92" />
          <path className={"sb-draht" + strom} d="M276 34 H330 V160 H198" />
          <path className={"sb-draht" + strom} d="M142 160 H42 V122" />
        </g>
        <g aria-hidden="true">
          <rect x="22" y="76" width="40" height="46" rx="6" className="sb-batterie" />
          <text x="42" y="93" className="sb-pol plus">+</text><text x="42" y="113" className="sb-pol">−</text>
        </g>
        <g aria-hidden="true">
          <circle cx="92" cy="34" r="6" className="sb-klemme" /><circle cx="176" cy="34" r="6" className="sb-klemme" /><circle cx="276" cy="34" r="6" className="sb-klemme" />
          <path d="M98 34 H170" stroke={mischen([154, 160, 168], [170, 150, 150], heiss * 0.2)} strokeWidth="10" strokeLinecap="round" />
          {heiss > 0.04 && <path d="M182 34 H270" stroke="#ff8a3a" strokeWidth={8 + heiss * 14} strokeLinecap="round" opacity={heiss * 0.45} />}
          <path d="M182 34 H270" stroke={farbe} strokeWidth="2.6" strokeLinecap="round" />
        </g>
        <text x="134" y="66" className="sb-label" aria-hidden="true">dicker Draht</text>
        <text x="228" y="66" className="sb-label" aria-hidden="true">dünner Draht</text>
        <g role="button" tabIndex={0} aria-pressed={an} aria-label={`Schalter: ${an ? "an" : "aus"}. Antippen ${an ? "schaltet aus" : "schaltet ein"}.`} className="sb-sperre" onClick={() => setAn(!an)} onKeyDown={taste(() => setAn(!an))}>
          <rect x="130" y="124" width="80" height="56" fill="transparent" />
          <KippHebel x={170} y={160} an={an} />
        </g>
      </svg>
      <SchalterKnopf an={an} set={setAn} />
      <p className="match-sr sb-status" role="status" aria-live="polite">{text}</p>
      {/* Statuszeile nur für Vorlesehilfe: der Schalterzustand steht schon im Knopf */}
    </div>
  );
}

function KompassVersuch({ spule, caption }: { spule: boolean; caption?: string }) {
  const [an, setAn] = useState(false);
  const reduziert = useReduziert();
  const winkel = useGleiten(an ? 40 : 0, reduziert, 650);
  const text = `Schalter: ${an ? "an" : "aus"}.`;
  const strom = an ? " strom" : "";
  return (
    <div className="ct-strom sb-bild">
      <p className="pb-caption">{caption ?? `Schalte den Strom ein und aus. Was macht die Kompassnadel?`}</p>
      <svg className="sb-svg" viewBox="0 0 360 220" role="img" aria-label={`Kompass, darüber ${spule ? "eine Spule" : "ein Draht"} in Nord-Süd-Richtung, Batterie und Schalter. ${text}`}>
        {/* Kompass */}
        <g aria-hidden="true">
          <circle cx="220" cy="112" r="62" fill="#f4f1e6" stroke="var(--ink)" strokeWidth="3" />
          <circle cx="220" cy="112" r="54" fill="none" stroke="#b9b3a2" strokeWidth="1" />
          <text x="240" y="70" className="sb-label" style={{ fill: "#1d2430" }}>N</text>
          <text x="240" y="162" className="sb-label" style={{ fill: "#1d2430" }}>S</text>
          <g transform={`rotate(${winkel} 220 112)`}>
            <path d="M220 66 L211 112 L229 112 Z" fill="#d94b4b" stroke="#7a1f1f" strokeWidth="1.3" />
            <path d="M220 158 L211 112 L229 112 Z" fill="#e8e8e8" stroke="#6b6b6b" strokeWidth="1.3" />
            <circle cx="220" cy="112" r="3.5" fill="#444" />
          </g>
        </g>
        {/* Leitungen */}
        <g fill="none" aria-hidden="true">
          <path className={"sb-draht" + strom} d="M44 88 V22 H220" />
          <path className={"sb-draht" + strom} d="M44 138 V204 H84" />
          <path className={"sb-draht" + strom} d="M148 204 H220" />
          <path className={"sb-draht" + strom} d={spule ? "M220 22 V60 M220 164 V204" : "M220 22 V204"} />
          {spule && Array.from({ length: 6 }, (_, i) => <ellipse key={i} cx="220" cy={70 + i * 17} rx="17" ry="6" className={"sb-draht" + strom} />)}
        </g>
        <g aria-hidden="true">
          <rect x="24" y="88" width="40" height="50" rx="6" className="sb-batterie" />
          <text x="44" y="106" className="sb-pol plus">+</text><text x="44" y="128" className="sb-pol">−</text>
        </g>
        <g role="button" tabIndex={0} aria-pressed={an} aria-label={`Schalter: ${an ? "an" : "aus"}. Antippen ${an ? "schaltet aus" : "schaltet ein"}.`} className="sb-sperre" onClick={() => setAn(!an)} onKeyDown={taste(() => setAn(!an))}>
          <rect x="74" y="172" width="84" height="48" fill="transparent" />
          <KippHebel x={116} y={204} an={an} />
        </g>
        <text x="300" y="30" className="sb-label hell" style={{ textAnchor: "middle" }} aria-hidden="true">Kompass</text>
      </svg>
      <SchalterKnopf an={an} set={setAn} />
      <p className="match-sr sb-status" role="status" aria-live="polite">{text}</p>
      {/* Statuszeile nur für Vorlesehilfe: der Schalterzustand steht schon im Knopf */}
    </div>
  );
}

export function WirkungBild({ versuch, spule, caption }: { versuch: "draht" | "kompass"; spule: boolean; caption?: string }) {
  return versuch === "draht" ? <DrahtVersuch caption={caption} /> : <KompassVersuch spule={spule} caption={caption} />;
}
