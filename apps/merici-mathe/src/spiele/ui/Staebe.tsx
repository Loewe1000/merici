// „Stäbe-Baukasten“ (Kl. 7, Kap. 4): Zielkarten bauen. Drei Stäbe wählen, vorhersagen („schließt sich“, „liegt flach“,
// „bleibt offen“), dann die beiden kurzen Stäbe mit dem Finger um die Enden des langen zuklappen.
// Regeln und Generator: ../staebe.ts. Alles geht auch ohne Ziehen (antippen), Tippziele ab 48 px.
import { useEffect, useRef, useState } from "react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { funken, wenigBewegung } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { Auftrag, Rueckmeldung, RundenKopf, useRunden, zahl, zufall } from "./runden";
import { Beuteschluss, useBeute } from "./beuteschluss";
import { dreieckEcken, dreiecksArt, erzeugeRunde, passt, punkteFuer, schluessel, sortiert, STAEBE_SPEZ, urteil, type Karte, type StaebeRunde, type Urteil } from "../staebe";
import "./staebe.css";

const B = 700, H = 420, BODEN = 340;
type Seiten = [number, number, number];

/** ein Holzstab von (x, y) um `l` nach rechts (l < 0: nach links), mit Schrauben an den Enden */
function Stab({ x, y, l, farbe, text }: { x: number; y: number; l: number; farbe: 1 | 2 | 3; text: string }) {
  const links = Math.min(x, x + l);
  return (
    <g className={"sb-stab s" + farbe}>
      <rect x={links - 9} y={y - 9} width={Math.abs(l) + 18} height={18} rx={9} />
      <circle cx={x} cy={y} r={4} /><circle cx={x + l} cy={y} r={4} />
      <text x={x + l / 2} y={y - 15} className="sb-zahl">{text}</text>
    </g>
  );
}

function Lineal({ x0, s, cm }: { x0: number; s: number; cm: number }) {
  // Zahlen nur so dicht, dass auch zweistellige Platz haben
  const jede = s >= 28 ? 1 : s * 2 >= 28 ? 2 : 5;
  return (
    <g className="sb-lineal" aria-hidden="true">
      <rect x={x0 - 14} y={BODEN + 30} width={cm * s + 28} height={34} rx={5} />
      {Array.from({ length: cm + 1 }, (_, i) => (
        <g key={i}>
          <path d={`M${x0 + i * s} ${BODEN + 30} v${i % 5 === 0 ? 13 : 8}`} />
          {i % jede === 0 && <text x={x0 + i * s} y={BODEN + 58}>{i}</text>}
        </g>
      ))}
    </g>
  );
}

/** Der Werktisch: vorher liegen die gewählten Stäbe parallel, beim Legen klappen die kurzen um die Enden des langen.
 *  `zug` = wie weit zugeklappt ist (0 bis 1); mit dem Finger nach unten ziehen oder antippen */
function Tisch({ seiten, art, gelegt, zug = 0, zieht = false, onZug }: { seiten: Seiten; art: Urteil; gelegt: boolean; zug?: number; zieht?: boolean; onZug?: (wert: number, los: boolean) => void }) {
  const [p, q, r] = seiten;
  const zu = zug >= 1;
  const griff = useRef<{ y: number; zug: number; weit: number } | null>(null);
  const s = Math.min(560 / r, 260 / q);
  const x0 = (B - r * s) / 2, x1 = x0 + r * s;
  const e = art === "ja" ? dreieckEcken(p, q, r) : null;
  const grad = (v: number) => (Math.acos(Math.max(-1, Math.min(1, v))) * 180) / Math.PI;
  const wa = e ? grad((q * q + r * r - p * p) / (2 * q * r)) : 0;
  const wb = e ? grad((p * p + r * r - q * q) / (2 * p * r)) : 0;
  const winkelA = 76 + ((e ? wa : 0) - 76) * zug, winkelB = 76 + ((e ? wb : 0) - 76) * zug;
  const flach = e ? 0 : zug;
  const bogen = (cx: number, rad: number, richtung: 1 | -1) => `M${cx + richtung * rad} ${BODEN} A${rad} ${rad} 0 0 ${richtung === 1 ? 0 : 1} ${cx + richtung * rad * Math.cos(1.4)} ${BODEN - rad * Math.sin(1.4)}`;
  return (
    <svg viewBox={`0 0 ${B} ${H}`} className={"sb-bild" + (onZug ? " greifbar" : "") + (zieht ? " zieht" : "")} role="img"
      onPointerDown={onZug ? (ev) => { ev.currentTarget.setPointerCapture(ev.pointerId); griff.current = { y: ev.clientY, zug, weit: 0 }; } : undefined}
      onPointerMove={onZug ? (ev) => { const g = griff.current; if (!g) return; const d = ev.clientY - g.y; g.weit = Math.max(g.weit, Math.abs(d)); if (g.weit > 8) onZug(Math.max(0, Math.min(1, g.zug + d / 180)), false); } : undefined}
      onPointerUp={onZug ? (ev) => { const g = griff.current; griff.current = null; if (!g) return; const d = ev.clientY - g.y; const wert = g.weit <= 8 ? 1 : Math.max(0, Math.min(1, g.zug + d / 180)); onZug(wert > 0.85 ? 1 : wert, true); } : undefined}
      aria-label={gelegt ? `Die Stäbe ${p}, ${q} und ${r} Zentimeter: ${art === "ja" ? "Dreieck" : art === "flach" ? "liegen flach" : "bleiben offen"}` : `Gewählte Stäbe: ${p}, ${q} und ${r} Zentimeter`}>
      <Lineal x0={x0} s={s} cm={r} />
      {!gelegt ? (
        <g>
          <Stab x={x0} y={BODEN - 30} l={r * s} farbe={3} text={`${zahl(r)} cm`} />
          <Stab x={x0} y={BODEN - 100} l={q * s} farbe={2} text={`${zahl(q)} cm`} />
          <Stab x={x0} y={BODEN - 170} l={p * s} farbe={1} text={`${zahl(p)} cm`} />
        </g>
      ) : (
        <g>
          {e && zu && <polygon className="sb-flaeche" points={`${x0},${BODEN} ${x1},${BODEN} ${x0 + e.C[0] * s},${BODEN - e.C[1] * s}`} />}
          <path d={bogen(x0, q * s, 1)} className="sb-bogen b2" /><path d={bogen(x1, p * s, -1)} className="sb-bogen b1" />
          <Stab x={x0} y={BODEN} l={r * s} farbe={3} text="" />
          <text x={(x0 + x1) / 2} y={BODEN + 24} className="sb-zahl">{zahl(r)} cm</text>
          <g className="sb-arm" style={{ transform: `translateY(${-24 * flach}px) rotate(${-winkelA}deg)`, transformOrigin: `${x0}px ${BODEN}px` }}>
            <Stab x={x0} y={BODEN} l={q * s} farbe={2} text={`${zahl(q)} cm`} />
          </g>
          <g className="sb-arm" style={{ transform: `translateY(${-24 * flach}px) rotate(${winkelB}deg)`, transformOrigin: `${x1}px ${BODEN}px` }}>
            <Stab x={x1} y={BODEN} l={-p * s} farbe={1} text={`${zahl(p)} cm`} />
          </g>
          {!zu && onZug && <text x={B / 2} y={30} className="sb-zieh">Zieh nach unten zum Zuklappen ↓</text>}
          {e && zu && <g transform={`translate(${x0 + e.C[0] * s} ${BODEN - e.C[1] * s})`}><g className="sb-klack"><circle r={17} /><circle r={6} className="kern" /></g></g>}
          {art === "nein" && zu && (
            <g className="sb-spaet">
              <path d={`M${x0 + q * s + 9} ${BODEN - 24} H${x1 - p * s - 9}`} className="sb-luecke" />
              <text x={(x0 + q * s + x1 - p * s) / 2} y={BODEN - 70} className="sb-luecke-text">Lücke: {zahl(r - p - q)} cm</text>
              <path d={`M${(x0 + q * s + x1 - p * s) / 2} ${BODEN - 62} V${BODEN - 32}`} className="sb-luecke" />
            </g>
          )}
          {art === "flach" && zu && <text x={(x0 + x1) / 2} y={BODEN - 70} className="sb-luecke-text sb-spaet">{zahl(p)} + {zahl(q)} = {zahl(r)}: nur ein Strich</text>}
        </g>
      )}
    </svg>
  );
}

/** Werkbank, bevor geklappt wird: drei Ablagen für die Stäbe, daneben Werkzeug */
function Ablage({ laengen, max }: { laengen: number[]; max: number }) {
  const s = 500 / max;
  return (
    <svg viewBox={`0 0 ${B} ${H}`} className="sb-bild" role="img" aria-label={laengen.length ? `Auf der Werkbank: ${laengen.join(", ")} Zentimeter` : "Leere Werkbank mit drei Ablagen"}>
      {[0, 1, 2].map((i) => {
        const y = 90 + i * 95, l = laengen[i];
        return l === undefined
          ? <g key={i}><rect x={100} y={y - 16} width={500} height={32} rx={16} className="sb-platz" /><text x={350} y={y + 7} className="sb-platz-text">Stab {i + 1}</text></g>
          : <g key={`${i}-${l}`} className="sb-hingelegt"><Stab x={350 - (l * s) / 2} y={y} l={l * s} farbe={(3 - i) as 1 | 2 | 3} text={`${zahl(l)} cm`} /></g>;
      })}
      <g aria-hidden="true" className="sb-werkzeug">
        <g transform="translate(48 300) rotate(-62)"><rect x={0} y={-9} width={190} height={18} className="sb-stift" /><path d="M190 -9 L222 0 L190 9Z" className="sb-spitze" /><path d="M212 -3 L222 0 L212 3Z" className="sb-mine" /><rect x={-20} y={-9} width={20} height={18} rx={5} className="sb-gummi" /></g>
        <g transform="translate(655 90) rotate(16)"><rect x={-13} y={-34} width={26} height={60} rx={9} className="sb-griff" /><path d="M-9 26 H9 L14 232 L-6 232Z" className="sb-blatt" /><path d="M14 232 L22 224 L13 214 L20 204 L12 194 L19 184 L11 174 L18 164 L11 154 L16 144 L10 134" className="sb-zaehne" /></g>
        {[[40, 44], [662, 392], [60, 388], [610, 36]].map(([x, y]) => <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}><circle r={11} className="sb-schraube" /><path d="M-6 -6 L6 6" className="sb-schlitz" /></g>)}
      </g>
    </svg>
  );
}

function Mini({ seiten }: { seiten: Seiten }) {
  const e = dreieckEcken(...seiten);
  if (!e) {
    const [p, q, r] = seiten, s = 80 / Math.max(r, p + q);
    return (
      <svg viewBox="0 0 96 66" className="sb-mini" aria-hidden="true">
        <path d={`M8 52 h${r * s}`} className="sb-mini-stab" /><path d={`M8 40 h${q * s}`} className="sb-mini-stab" /><path d={`M${8 + r * s - p * s} 28 h${p * s}`} className="sb-mini-stab" />
      </svg>
    );
  }
  const s = Math.min(80 / seiten[2], 52 / e.C[1]);
  const x0 = (96 - seiten[2] * s) / 2, y0 = 60;
  const pts = [e.A, e.B, e.C].map((v) => `${x0 + v[0] * s},${y0 - v[1] * s}`).join(" ");
  return <svg viewBox="0 0 96 66" className="sb-mini" aria-hidden="true"><polygon points={pts} className="sb-mini-form" /></svg>;
}

const TIPPS: { art: Urteil; text: string }[] = [{ art: "ja", text: "Schließt sich" }, { art: "flach", text: "Liegt flach" }, { art: "nein", text: "Bleibt offen" }];

export function StaebeBaukasten({ stufe, onFertig }: SoloProps) {
  const spez = STAEBE_SPEZ[stufe];
  const beute = useBeute(onFertig);
  const [punktzahl, setPunktzahl] = useState(0);
  const karten = useRef<(HTMLDivElement | null)[]>([]);
  const [runde] = useState<StaebeRunde>(() => erzeugeRunde(stufe, zufall()));
  const r = useRunden({ runden: runde.karten.length, fehler: spez.fehler, onFertig: beute.fertig, pause: 1700 });
  const [wahl, setWahl] = useState<number[]>([]);
  /** je Karte die Seiten, mit denen sie gebaut wurde */
  const [gebaut, setGebaut] = useState<(Seiten | null)[]>(() => runde.karten.map(() => null));
  const [probiert, setProbiert] = useState<string[]>([]);
  const [lage, setLage] = useState<{ seiten: Seiten; art: Urteil; tipp: Urteil; nr: number } | null>(null);
  const [zug, setZug] = useState(0);
  const [zieht, setZieht] = useState(false);
  const [klappt, setKlappt] = useState(false);
  const uhr = useRef<ReturnType<typeof setTimeout> | null>(null);
  const funkenUhr = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (uhr.current) clearTimeout(uhr.current); if (funkenUhr.current) clearTimeout(funkenUhr.current); }, []);
  const jetzt = useRef(r);
  jetzt.current = r;
  const sperre = r.wartet || r.vorbei || klappt;
  const fertig = gebaut.filter(Boolean).length;

  const tippe = (i: number) => {
    if (sperre) return;
    setLage(null);
    klang("plopp");
    setWahl((w) => (w.includes(i) ? w.filter((x) => x !== i) : w.length >= 3 ? [...w.slice(1), i] : [...w, i]));
  };

  const sage = (tipp: Urteil) => {
    if (sperre || wahl.length !== 3) return;
    const seiten = sortiert(...(wahl.map((i) => runde.staebe[i]) as Seiten));
    setLage((x) => ({ seiten, art: urteil(...seiten), tipp, nr: (x?.nr ?? 0) + 1 }));
    setZug(0);
    setKlappt(true);
  };

  /** zugeklappt: Vorhersage prüfen und passende Karten füllen */
  const werte = () => {
    if (!lage) return;
    const { seiten, art, tipp } = lage;
    const key = schluessel(...seiten);
    const [p, q, l] = seiten;
    setKlappt(false);
    setWahl([]);
    const rr = jetzt.current;
    const warum = art === "ja" ? `${p} + ${q} = ${p + q} ist mehr als ${l}. Die kurzen Stäbe treffen sich.`
      : art === "flach" ? `${p} + ${q} ist genau ${l}. Die kurzen Stäbe liegen flach auf dem langen.`
      : `${p} + ${q} = ${p + q} ist weniger als ${l}. Es bleibt eine Lücke.`;
    if (tipp !== art) { rr.falsch(`Anders als gedacht. ${warum}`); return; }
    // ein Bau kann mehrere Karten auf einmal füllen
    const treffer = runde.karten.map((k, i) => (!gebaut[i] && passt(k, seiten) ? i : -1)).filter((i) => i >= 0);
    if (!treffer.length) {
      const schon = probiert.includes(key);
      setProbiert((x) => [...x, key]);
      rr.info(`Richtig vorhergesagt, aber dafür ist keine Karte mehr offen${schon ? " (das hattest du schon)" : ""}. ${warum}`);
      return;
    }
    const plus = treffer.length * punkteFuer(...seiten, (rr.serie ?? 0) + 1);
    setPunktzahl((v) => v + plus);
    setGebaut((g) => g.map((x, i) => (treffer.includes(i) ? seiten : x)));
    funkenUhr.current = setTimeout(() => { for (const i of treffer) { const el = karten.current[i]; if (el) funken(el, { anzahl: 16, weite: 70, farben: ["#f2c53d", "#ffe28a", "#c9922a"] }); } }, 500);
    const voll = fertig + treffer.length === runde.karten.length;
    const kopf = treffer.length > 1 ? `Doppeltreffer: ${treffer.length} Karten auf einmal, plus ${plus}.` : `Karte gefüllt, plus ${plus}.`;
    const bau = art === "ja" ? ` Ein ${dreiecksArt(...seiten)}es Dreieck.` : "";
    rr.richtig(`${kopf} ${voll ? "Alle Karten voll!" : warum + bau}`);
    // nach Doppeltreffern zählt der Rundenzähler weniger als die Karten
    if (voll && rr.runde + 1 < rr.runden) rr.beenden(true);
  };

  const ziehe = (wert: number, los: boolean) => {
    if (!klappt || uhr.current) return;
    setZieht(!los);
    setZug(wert);
    if (wert < 1 || !los) return;
    klang("plopp");
    uhr.current = setTimeout(() => { uhr.current = null; werteRef.current(); }, wenigBewegung() ? 150 : 1100);
  };
  const werteRef = useRef(werte);
  werteRef.current = werte;

  const max = Math.max(...runde.staebe);
  const gewaehlt = wahl.length === 3 ? sortiert(...(wahl.map((i) => runde.staebe[i]) as Seiten)) : null;
  return (
    <div className="sb">
      <RundenKopf r={{ ...r, runden: 1 }} extra={<><span className="sm-runde" aria-label={`${punktzahl} Punkte`}>{punktzahl} Punkte{(r.serie ?? 0) >= 2 ? " · nächste zählt doppelt" : ""}</span><span className="sm-runde" aria-label={`${fertig} von ${runde.karten.length} Karten gebaut`}>Karten {fertig}/{runde.karten.length}</span></>} />
      <div className="sb-tisch">
        {lage ? <Tisch key={lage.nr} seiten={lage.seiten} art={lage.art} gelegt zug={zug} zieht={zieht} onZug={klappt ? ziehe : undefined} />
          : gewaehlt ? <Tisch key="vor" seiten={gewaehlt} art="nein" gelegt={false} />
          : <Ablage laengen={wahl.map((i) => runde.staebe[i])} max={max} />}
      </div>
      <div className="sb-seite">
        <Auftrag angaben="Fülle alle Karten. Knappe Fälle bringen doppelte Punkte.">
          {fertig === runde.karten.length ? "Alle Karten sind voll!" : klappt ? "Klapp die Stäbe zu!" : gewaehlt ? "Was passiert beim Zusammenklappen?" : "Such dir eine Karte aus und wähle drei Stäbe."}
        </Auftrag>
        <Rueckmeldung r={r} />
        <div className="sb-kasten" role="group" aria-label="Stäbe im Kasten">
          {runde.staebe.map((l, i) => (
            <button key={i} type="button" className={"sb-wahl" + (wahl.includes(i) ? " an" : "")} onClick={() => tippe(i)} disabled={sperre} aria-pressed={wahl.includes(i)} aria-label={`Stab ${zahl(l)} Zentimeter`}>
              <span className="sb-laenge">{zahl(l)} cm</span>
              <span className="sb-bahn"><span className="sb-balken" style={{ width: `${(l / max) * 100}%` }} /></span>
            </button>
          ))}
        </div>
        {klappt
          ? <button type="button" className="button primary big sb-zu" onClick={() => ziehe(1, true)}>Zuklappen</button>
          : (
            <div className="sb-tipps" role="group" aria-label="Deine Vorhersage">
              {TIPPS.map((t) => <button key={t.art} type="button" className="button primary" onClick={() => sage(t.art)} disabled={sperre || wahl.length !== 3}>{t.text}</button>)}
            </div>
          )}
      </div>
      <div className="sb-album" aria-label="Zielkarten">
        {runde.karten.map((k: Karte, i) => {
          const da = gebaut[i];
          return (
            <div key={i} ref={(el) => { karten.current[i] = el; }} className={"sb-karte" + (da ? " da" : "")}>
              <span className="sb-titel">{k.titel}</span>
              {da ? <><Mini seiten={da} /><span className="sb-karte-text">{da.join(" · ")}</span></> : <span className="sb-art">{k.text}</span>}
            </div>
          );
        })}
      </div>
      {beute.ende && <Beuteschluss spiel={`staebe-${stufe}`} wert={punktzahl} einheit="Punkte" titel={beute.ende.geschafft ? "Alle Karten gebaut!" : `${fertig} von ${runde.karten.length} Karten gebaut`} onWeiter={beute.weiter} />}
    </div>
  );
}
