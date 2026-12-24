// Bilder und kleine Widgets für die Erklär-Level der Energiemaschine: Aufbau eines Energieflussdiagramms, Höhen- und Bewegungsenergie der Murmel,
// Pfeile in die Umgebung, Speicher und Wandler. Die Diagramme sehen aus wie die im Spiel (Kästchen, Pfeile, Zeichen, Kurznamen der Energiearten). Kein three.js.
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { ErklaerRegler } from "../erklaer/Regler";

type Energie = "bewegung" | "elektrisch" | "strahlung" | "thermisch" | "hoehe" | "chemisch" | "spann";

/** Name und Zeichen wie im Spiel (spiel/energie-icons.js), Farben etwas kräftiger, damit sie auch auf dunklem Grund zu sehen sind */
const ENERGIEN: Record<Energie, { name: string; farbe: string; zeichen: ReactNode }> = {
  elektrisch: { name: "elektrisch", farbe: "#b98a1c", zeichen: <path d="m14 2-9 12h6l-1 8 9-12h-6z" /> },
  thermisch: { name: "thermisch", farbe: "#cf5b49", zeichen: <><path d="M10 14.5V5a3 3 0 0 1 6 0v9.5a5 5 0 1 1-6 0Z" /><path d="M13 8v9" /><circle cx="13" cy="18" r="1.5" /><path d="M5 6h2M5 10h2" /></> },
  bewegung: { name: "Bewegung", farbe: "#2b8cad", zeichen: <path d="M3 12h18m-6-6 6 6-6 6M3 6h5M3 18h5" /> },
  strahlung: { name: "Strahlung", farbe: "#c67f22", zeichen: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" /></> },
  chemisch: { name: "chemisch", farbe: "#69933f", zeichen: <><path d="m8 8 7 2m-7 0 3 7m5-4-2 4" /><circle cx="5" cy="8" r="3" /><circle cx="18" cy="11" r="3" /><circle cx="12" cy="20" r="2" /></> },
  spann: { name: "Spannenergie", farbe: "#8f74bd", zeichen: <path d="M2 12h3l2-7 3 14 3-14 3 14 3-7h3M2 8v8M22 8v8" /> },
  hoehe: { name: "Höhe", farbe: "#6b79bf", zeichen: <><path d="M3 21h18M6 17V4m-3 3 3-3 3 3" /><rect x="13" y="4" width="7" height="7" rx="1" /><path d="M16.5 15v2m0 2v2" /></> },
};

const SCHMAL = "(max-width: 600px)";
const medien = () => (typeof window !== "undefined" && window.matchMedia ? window.matchMedia(SCHMAL) : null);
/** Handy: Das Diagramm läuft von oben nach unten, damit die Schrift groß genug bleibt */
const useSchmal = () => useSyncExternalStore((neu) => { const m = medien(); m?.addEventListener("change", neu); return () => m?.removeEventListener("change", neu); }, () => medien()?.matches ?? false, () => false);

function Text({ x, y, children, mitte = true, fett = false, farbe }: { x: number; y: number; children: ReactNode; mitte?: boolean; fett?: boolean; farbe?: string }) {
  return <text x={x} y={y} textAnchor={mitte ? "middle" : "start"} style={{ fontSize: 16, fontWeight: fett ? 700 : 500, ...(farbe ? { fill: farbe } : {}) }}>{children}</text>;
}
function Zeichen({ e, x, y }: { e: Energie; x: number; y: number }) {
  return <g transform={`translate(${x - 12} ${y - 12})`} fill="none" stroke={ENERGIEN[e].farbe} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">{ENERGIEN[e].zeichen}</g>;
}
/** Pfeil durch die Punkte, Spitze am letzten */
function Pfeil({ punkte, farbe }: { punkte: [number, number][]; farbe: string }) {
  const [x, y] = punkte.at(-1)!, [vx, vy] = punkte.at(-2)!;
  const w = (Math.atan2(y - vy, x - vx) * 180) / Math.PI;
  return <g fill="none" stroke={farbe} strokeWidth={2.6} strokeLinejoin="round"><polyline points={punkte.map((p) => p.join(",")).join(" ")} /><path d="M-11 -6 0 0 -11 6" transform={`translate(${x} ${y}) rotate(${w})`} strokeLinecap="round" /></g>;
}

interface Glied { name: string[]; /** gespeicherte Energieart: doppelter Rahmen */ speichert?: Energie; /** gibt thermische Energie an die Umgebung ab */ warm?: boolean; /** Energieart am Pfeil danach */ gibt?: Energie }

/** Energieflussdiagramm: quer nebeneinander, auf dem Handy untereinander. `rein`: Pfeil vor dem ersten Kästchen; `offen`: Pfeile noch ohne Energieart */
function Fluss({ glieder, titel, rein, pfeile = true, offen = false, rahmen = true, umgebung = false }: { glieder: Glied[]; titel: string; rein?: Energie; pfeile?: boolean; offen?: boolean; rahmen?: boolean; umgebung?: boolean }) {
  const schmal = useSchmal();
  const B = 136, H = 58, L = schmal ? 66 : 98;
  const vor = rein ? L : 0;
  const n = glieder.length;
  const breite = schmal ? 330 : 16 + vor + n * (B + L);
  const hoehe = schmal ? 16 + vor + n * (H + L) : 200;
  const ort = (i: number): [number, number] => (schmal ? [10, 8 + vor + i * (H + L)] : [8 + vor + i * (B + L), 56]);
  const stueck = (x: number, y: number, e: Energie, key: string) => {
    const p: [number, number][] = schmal ? [[x, y + 2], [x, y + L - 3]] : [[x + 2, y], [x + L - 3, y]];
    const mx = schmal ? x + 24 : x + L / 2, my = schmal ? y + L / 2 : y;
    return (
      <g key={key}>
        <Pfeil punkte={p} farbe={offen ? "currentColor" : ENERGIEN[e].farbe} />
        {offen ? <Text x={mx} y={schmal ? my + 6 : my - 14} fett>?</Text>
          : schmal ? <><Zeichen e={e} x={mx + 2} y={my} /><Text x={mx + 22} y={my + 6} mitte={false}>{ENERGIEN[e].name}</Text></>
            : <><Zeichen e={e} x={mx} y={my - 38} /><Text x={mx} y={my - 11}>{ENERGIEN[e].name}</Text></>}
      </g>
    );
  };
  return (
    <svg className="sp-svg erkl-svg" viewBox={`0 0 ${breite} ${hoehe}`} style={{ maxWidth: breite, color: "var(--ink)" }} role="img" aria-label={titel}>
      {rein && (schmal ? stueck(10 + B / 2, 8, rein, "rein") : stueck(8, 56 + H / 2, rein, "rein"))}
      {glieder.map((g, i) => {
        const [x, y] = ort(i);
        const doppelt = rahmen && g.speichert;
        return (
          <g key={i}>
            <rect x={x} y={y} width={B} height={H} fill="none" stroke="currentColor" strokeWidth={1.8} />
            {doppelt && <rect x={x + 4.5} y={y + 4.5} width={B - 9} height={H - 9} fill="none" stroke="currentColor" strokeWidth={1.4} />}
            {g.name.map((t, j) => <Text key={t} x={x + B / 2} y={y + H / 2 + 6 + (j - (g.name.length - 1) / 2) * 19} fett>{t}</Text>)}
            {doppelt && (schmal
              ? <><Text x={x + B + 14} y={y + 22} mitte={false}>speichert</Text><Zeichen e={g.speichert!} x={x + B + 27} y={y + 42} /><Text x={x + B + 45} y={y + 48} mitte={false}>{ENERGIEN[g.speichert!].name}</Text></>
              : <><Text x={x + B / 2} y={y + H + 22}>speichert</Text><Zeichen e={g.speichert!} x={x + B / 2} y={y + H + 42} /><Text x={x + B / 2} y={y + H + 74}>{ENERGIEN[g.speichert!].name}</Text></>)}
            {umgebung && g.warm && (schmal
              ? <><Pfeil punkte={[[x + B + 1, y + 14], [x + B + 16, y + 14], [x + B + 16, y + 42], [x + B + 38, y + 42]]} farbe={ENERGIEN.thermisch.farbe} /><Zeichen e="thermisch" x={x + B + 54} y={y + 30} /><Text x={x + B + 70} y={y + 30} mitte={false}>thermisch</Text><Text x={x + B + 70} y={y + 50} mitte={false}>Umgebung</Text></>
              : <><Pfeil punkte={[[x + 14, y + H + 1], [x + 14, y + H + 32], [x + 34, y + H + 32]]} farbe={ENERGIEN.thermisch.farbe} /><Zeichen e="thermisch" x={x + 48} y={y + H + 32} /><Text x={x + 63} y={y + H + 32} mitte={false}>thermisch</Text><Text x={x + 63} y={y + H + 53} mitte={false}>Umgebung</Text></>)}
            {pfeile && g.gibt && (schmal ? stueck(x + B / 2, y + H, g.gibt, "p") : stueck(x + B, y + H / 2, g.gibt, "p"))}
          </g>
        );
      })}
    </svg>
  );
}

function Wahl({ name, texte, wahl, onWahl }: { name: string; texte: readonly string[]; wahl: number; onWahl: (i: number) => void }) {
  return <div className="sp-knoepfe" role="group" aria-label={name}>{texte.map((t, i) => <button key={t} type="button" className={"sp-knopf" + (i === wahl ? " gewaehlt" : "")} aria-pressed={i === wahl} onClick={() => onWahl(i)}>{t}</button>)}</div>;
}

const LAMPE: Glied[] = [
  { name: ["Mensch an der", "Handkurbel"], speichert: "chemisch", gibt: "bewegung" },
  { name: ["Generator"], warm: true, gibt: "elektrisch" },
  { name: ["Lampe"], warm: true, gibt: "strahlung" },
];

const SCHRITTE = [
  { name: "1 Kästchen", satz: "Jedes Gerät der Maschine bekommt ein Kästchen, in der Reihenfolge der Kette." },
  { name: "2 Pfeile", satz: "Die Pfeile zeigen, wohin die Energie geht: von einem Gerät zum nächsten." },
  { name: "3 Energiearten", satz: "An jedem Pfeil steht die Energieart, die das Gerät davor abgibt. Der Generator nimmt Bewegungsenergie auf und gibt elektrische Energie ab." },
  { name: "4 Speicher", satz: "Ein doppelter Rahmen heißt: Hier ist Energie gespeichert. Im Menschen ist es chemische Energie, sie kommt aus der Nahrung." },
] as const;

export function DiagrammAufbau() {
  const [s, setS] = useState(0);
  return (
    <div className="erkl-widget">
      <Wahl name="Schritte" texte={SCHRITTE.map((x) => x.name)} wahl={s} onWahl={setS} />
      <Fluss glieder={LAMPE} pfeile={s >= 1} offen={s === 1} rahmen={s >= 3} titel={`Energieflussdiagramm Handkurbel, Generator, Lampe. ${SCHRITTE[s]!.satz}`} />
      <p className="erkl-status" role="status" aria-live="polite">{SCHRITTE[s]!.satz}</p>
    </div>
  );
}

/** Bahn: oben ein flaches Stück, dann der Hang, unten wieder flach. h von 1 (oben) bis 0 (unten) */
const hoehe = (u: number) => (u <= 0.12 ? 1 : u >= 0.8 ? 0 : (1 + Math.cos((Math.PI * (u - 0.12)) / 0.68)) / 2);

export function Murmelbahn() {
  const [p, setP] = useState(0);
  const bahn = useSchmal() ? 170 : 330; // Handy: kürzere Bahn, damit die Schrift lesbar bleibt
  const X = (u: number) => 24 + u * bahn, Y = (u: number) => 170 - hoehe(u) * 120;
  const u = 0.06 + (p / 100) * 0.88, h = hoehe(u);
  const pfad = Array.from({ length: 61 }, (_, i) => `${X(i / 60).toFixed(1)},${Y(i / 60).toFixed(1)}`).join(" ");
  // Mittelpunkt senkrecht zur Bahn versetzt, damit die Murmel aufliegt
  const dx = X(u + 0.004) - X(u - 0.004), dy = Y(u + 0.004) - Y(u - 0.004), l = Math.hypot(dx, dy);
  const satz = h > 0.99 ? "Die Murmel liegt oben: Sie hat Höhenenergie, aber noch keine Bewegungsenergie." : h < 0.01 ? "Unten ist die Höhenenergie zu Bewegungsenergie geworden. Jetzt kann die Murmel etwas anstoßen." : "Die Murmel wird tiefer und schneller: Höhenenergie wird zu Bewegungsenergie.";
  const saeule = (x: number, wert: number, e: Energie, name: string) => (
    <g>
      <rect x={x} y={50} width={44} height={120} fill="none" stroke="currentColor" strokeWidth={1.2} opacity={0.45} />
      <rect x={x} y={170 - wert * 120} width={44} height={wert * 120} fill={ENERGIEN[e].farbe} />
      <Zeichen e={e} x={x + 22} y={32} />
      <Text x={x + 22} y={192}>{name}</Text>
    </g>
  );
  return (
    <div className="erkl-widget">
      <svg className="sp-svg erkl-svg" viewBox={`0 0 ${bahn + 230} 204`} style={{ maxWidth: 620, color: "var(--ink)" }} role="img" aria-label={`Murmel auf einer Bahn. ${satz}`}>
        <polyline points={pfad} fill="none" stroke="#d99a1e" strokeWidth={7} strokeLinecap="round" />
        <circle cx={X(u) + (dy / l) * 15} cy={Y(u) - (dx / l) * 15} r={11.5} fill="#2f5fb3" stroke="currentColor" strokeWidth={1.2} />
        {saeule(bahn + 62, h, "hoehe", "Höhe")}
        {saeule(bahn + 152, 1 - h, "bewegung", "Bewegung")}
      </svg>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Murmel rollen lassen:" wert={p} text={h > 0.99 ? "oben" : h < 0.01 ? "unten" : "auf dem Weg"} min={0} max={100} schritt={2} onChange={setP} />
        <p className="erkl-status" role="status" aria-live="polite">{satz}</p>
      </div>
    </div>
  );
}

export function PfeilUmgebung() {
  const [mit, setMit] = useState(0);
  const satz = mit ? "Generator und Lampe werden warm. Diese thermische Energie geht in die Umgebung, deshalb kommt weniger als Strahlung an." : "So kennst du das Diagramm bisher: nur die Kette von der Quelle bis zum Ziel.";
  return (
    <div className="erkl-widget">
      <Wahl name="Ansicht" texte={["Ohne Umgebung", "Mit Umgebung"]} wahl={mit} onWahl={setMit} />
      <Fluss glieder={LAMPE} umgebung={mit === 1} titel={`Energieflussdiagramm Handkurbel, Generator, Lampe. ${satz}`} />
      <p className="erkl-status" role="status" aria-live="polite">{satz}</p>
    </div>
  );
}

const TEILE: { rein: Energie; glied: Glied; satz: string }[] = [
  { rein: "elektrisch", glied: { name: ["Akku"], speichert: "chemisch", gibt: "elektrisch" }, satz: "Speicher: Beim Laden nimmt der Akku elektrische Energie auf und speichert sie als chemische Energie. Später gibt er wieder elektrische Energie ab." },
  { rein: "hoehe", glied: { name: ["Wassertank"], speichert: "hoehe", gibt: "bewegung" }, satz: "Speicher: Das hochgepumpte Wasser hat Höhenenergie. Läuft es später herunter, treibt es ein Schaufelrad an." },
  { rein: "bewegung", glied: { name: ["Startfeder"], speichert: "spann", gibt: "bewegung" }, satz: "Speicher: Die gespannte Feder hält Spannenergie fest, bis sie auslöst." },
  { rein: "bewegung", glied: { name: ["Generator"], gibt: "elektrisch" }, satz: "Wandler: Der Generator gibt die Energie sofort weiter. Steht die Kurbel still, kommt auch nichts mehr heraus." },
];

export function SpeicherOderWandler() {
  const [k, setK] = useState(0);
  const t = TEILE[k]!;
  return (
    <div className="erkl-widget">
      <Wahl name="Gerät" texte={TEILE.map((x) => x.glied.name.join(" "))} wahl={k} onWahl={setK} />
      <Fluss rein={t.rein} glieder={[t.glied]} titel={`${t.glied.name.join(" ")} im Energieflussdiagramm. ${t.satz}`} />
      <p className="erkl-status" role="status" aria-live="polite">{t.satz}</p>
    </div>
  );
}
