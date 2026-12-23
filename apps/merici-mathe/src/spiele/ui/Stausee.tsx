// Spiel „Stausee-Manager“ (Q Kapitel 3): Abfluss je Block festlegen, den Pegel um 24 Uhr vorausberechnen, dann läuft der Tag:
// Regen, Turbinenstrahl, steigender und fallender See, bei Fehlern Überschwemmung im Dorf oder ein Boot auf Grund.
// Der Pegel ist der Bestand (Integral aus Zufluss minus Abfluss). Logik: ../stausee.ts.
import { useMemo, useState } from "react";
import { Play } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, leseZahl, useRunden, zahl, zufall, type Runden } from "./runden";
import { BLOECKE, DAUER, SCHRITT, SEE_STUFEN, pegelVerlauf, pruefeTag, ruheSterne, seeHinweis, seeRunde, uhr, wechsel, type SeeRunde } from "../stausee";
import { Sterne, klemme, useLauf } from "./q-szene";
import "./stausee.css";

/** Bühne: Berge, Stausee mit Staumauer, darunter das Dorf. h = Stunde (0 bis 24), pegel = Wasserstand jetzt */
export function SeeBild({ runde, abfluss, h, pegel, laeuft, ende }: { runde: SeeRunde; abfluss: number[]; h: number; pegel: number; laeuft: boolean; ende: null | "ok" | "hoch" | "tief" | "sprung" }) {
  const i = klemme(Math.floor(h / DAUER), 0, BLOECKE - 1);
  const spanne = runde.pegelMax - runde.pegelMin;
  const y = (p: number) => klemme(245 - ((p - runde.pegelMin) / spanne) * 120, 98, 318);
  const wy = y(pegel);
  const regen = laeuft ? Math.round(runde.zufluss[i] / 2) : 0;
  const strahl = 2 + (abfluss[i] / runde.max) * 16;
  const nacht = klemme((h - 17) / 5);
  const flut = pegel > runde.pegelMax;
  const flach = pegel < runde.pegelMin;
  const licht = ende === "ok" || (ende === null && h >= 20);
  const sonne = 40 + (h / 24) * 500;
  return (
    <svg viewBox="0 0 600 340" className="qz-buehne se-bild" role="img" aria-label={`Stausee um ${Math.round(h)} Uhr, Pegel ${Math.round(pegel)}`}>
      <rect width="600" height="340" fill="#bfe3f7" />
      <rect width="600" height="340" fill="#14214a" opacity={nacht * 0.85} />
      {nacht > 0.5 && Array.from({ length: 18 }, (_, k) => <circle key={k} cx={(k * 97) % 600} cy={8 + ((k * 37) % 80)} r={1.6} fill="#fff" />)}
      <circle cx={sonne} cy={52 - Math.sin((h / 24) * Math.PI) * 22} r={17} fill={nacht > 0.5 ? "#eef1ff" : "#ffd23f"} />
      <path d="M0 190L70 88L140 170L215 72L300 180L390 110L470 190L540 120L600 170V340H0Z" fill="#7fae86" />
      <path d="M215 72l-22 30l14-6l9 9l10-8l14 8Z M70 88l-16 24l12-4l8 7l12-6Z" fill="#fff" opacity=".85" />
      <path d="M0 215Q100 160 200 215T430 215H600V340H0Z" fill="#4f8a5b" />
      {/* Becken */}
      <clipPath id="se-becken"><path d="M0 100V150L60 300Q80 322 120 322H398V100Z" /></clipPath>
      <g clipPath="url(#se-becken)">
        <rect x="0" y={wy} width="398" height={340 - wy} fill="#2f8fd0" />
        <path className={laeuft ? "se-welle laeuft" : "se-welle"} d={`M-60 ${wy}q15 -7 30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0V${wy + 9}H-60Z`} fill="#6cc0ee" />
      </g>
      <path d="M0 150L60 300Q80 322 120 322H398V340H0Z" fill="#8a7458" />
      {/* Boot */}
      <g transform={`translate(190 ${Math.min(wy, 300)})${flach ? " rotate(-24)" : ""}`}>
        <path d="M-30 -6H30L18 9H-18Z" fill="#c0392b" /><path d="M0 -6V-40L22 -12H0" fill="#fff" stroke="#555" strokeWidth={1.5} />
      </g>
      {/* erlaubtes Band */}
      {([[runde.pegelMax, "Höchststand"], [runde.pegelMin, "Mindeststand"]] as const).map(([p, name]) => (
        <g key={name}>
          <line x1="0" x2="398" y1={y(p)} y2={y(p)} stroke="#fff" strokeWidth={5} /><line x1="0" x2="398" y1={y(p)} y2={y(p)} stroke="#c0392b" strokeWidth={2.5} strokeDasharray="9 6" />
          <rect x="262" y={y(p) - 22} width="132" height="21" rx="5" fill="#fff" /><text x="328" y={y(p) - 6} textAnchor="middle" fontSize="15" fontWeight="800" fill="#7d1f16">{name} {p}</text>
        </g>
      ))}
      {/* Staumauer mit Turbine */}
      <path d="M398 105H424L452 322H398Z" fill="#b9bdc4" stroke="#666c77" strokeWidth={2} />
      <path d="M398 130h28M398 160h32M398 190h36M398 220h39M398 250h43M398 280h47" stroke="#8d929c" strokeWidth={1.5} />
      <circle cx="420" cy="296" r="11" fill="#4a5160" />
      <g className={laeuft ? "qz-drehen" : ""}><path d="M420 287V305M411 296H429" stroke="#ffd23f" strokeWidth={3} /></g>
      {abfluss[i] > 0 && (laeuft || h > 0) && <path d={`M450 296Q478 298 486 326`} fill="none" stroke="#6cc0ee" strokeWidth={strahl} strokeLinecap="round" className="se-strahl" />}
      {/* Dorf und Fluss */}
      <path d="M440 322H600V340H440Z" fill="#2f8fd0" />
      {[[478, 292], [522, 298], [560, 290]].map(([x, yy], k) => (
        <g key={k} transform={`translate(${x} ${yy})`}>
          <path d="M-17 0V26H17V0Z" fill="#f3e3c3" /><path d="M-22 2L0 -18L22 2Z" fill="#b5473a" />
          <rect x="-10" y="6" width="8" height="8" fill={licht && !flut ? "#ffd23f" : "#5a6b85"} /><rect x="3" y="6" width="8" height="8" fill={licht && !flut ? "#ffd23f" : "#5a6b85"} />
        </g>
      ))}
      {flut && (
        <g>
          <path d="M398 105Q444 104 450 200T470 318" fill="none" stroke="#6cc0ee" strokeWidth={14} strokeLinecap="round" className="se-strahl" />
          <path d={`M440 ${klemme(322 - (pegel - runde.pegelMax) / 3, 292, 318)}q20 -8 40 0t40 0t40 0t40 0V340H440Z`} fill="#2f8fd0" opacity=".85" />
        </g>
      )}
      {/* Regen */}
      {Array.from({ length: regen }, (_, k) => <line key={k} x1={(k * 61) % 390} x2={((k * 61) % 390) - 5} y1={10 + ((k * 43 + h * 260) % 110)} y2={24 + ((k * 43 + h * 260) % 110)} stroke="#2a6fae" strokeWidth={2} strokeLinecap="round" />)}
      {laeuft && runde.zufluss[i] >= 35 && <g fill="#6f7b91"><ellipse cx="110" cy="30" rx="62" ry="20" /><ellipse cx="150" cy="22" rx="42" ry="20" /><ellipse cx="300" cy="34" rx="55" ry="18" /><ellipse cx="270" cy="24" rx="34" ry="18" /></g>}
      <g><rect x="10" y="10" width="190" height="40" rx="10" fill="#fff" opacity=".93" />
        <text x="22" y="37" fontSize="21" fontWeight="800" fill="#10233f">{String(Math.floor(h)).padStart(2, "0")} Uhr</text>
        <text x="190" y="37" textAnchor="end" fontSize="21" fontWeight="800" fill={flut || flach ? "#b02a1c" : "#10233f"}>{h === 0 ? runde.start : laeuft || ende ? Math.round(pegel) : "?"}</text></g>
    </svg>
  );
}

function Saeulen({ runde, abfluss, aus, jetzt, onAendern }: { runde: SeeRunde; abfluss: number[]; aus: boolean; jetzt: number; onAendern: (i: number, d: 1 | -1) => void }) {
  const ymax = Math.ceil((Math.max(...runde.zufluss, runde.max) + 5) / 10) * 10;
  const pct = (v: number) => `${(v / ymax) * 100}%`;
  return (
    <div className="se-saeulen" role="group" aria-label="Zufluss und Abfluss je Block">
      {Array.from({ length: BLOECKE }, (_, i) => (
        <div key={i} className={"se-spalte" + (jetzt === i ? " jetzt" : "")}>
          <div className="se-balken" aria-label={`${uhr(i)} bis ${uhr(i + 1)} Uhr: Zufluss ${runde.zufluss[i]}, Abfluss ${abfluss[i]}`}>
            <div className="se-grenze" style={{ bottom: pct(runde.max) }} />
            {runde.min[i] > 0 && <div className={"se-minmarke" + (runde.turbine.includes(i) ? " turbine" : "")} style={{ bottom: pct(runde.min[i]) }} />}
            <div className="se-zu" style={{ height: pct(runde.zufluss[i]) }}><span>{runde.zufluss[i]}</span></div>
            <div className="se-ab" style={{ height: pct(abfluss[i]) }}><span>{abfluss[i]}</span></div>
          </div>
          <div className="se-stell">
            <button type="button" className="button se-knopf" disabled={aus || abfluss[i] + SCHRITT > runde.max} aria-label={`Abfluss ${uhr(i)} bis ${uhr(i + 1)} Uhr größer`} onClick={() => onAendern(i, 1)}>+</button>
            <button type="button" className="button se-knopf" disabled={aus || abfluss[i] - SCHRITT < runde.min[i]} aria-label={`Abfluss ${uhr(i)} bis ${uhr(i + 1)} Uhr kleiner`} onClick={() => onAendern(i, -1)}>−</button>
          </div>
          <div className="se-zeit">{uhr(i)}–{uhr(i + 1)}</div>
        </div>
      ))}
    </div>
  );
}

/** Mindestabfluss und Turbinenbedarf in Worten */
function restText(runde: SeeRunde): string {
  const ohne = runde.min.filter((m, i) => m > 0 && !runde.turbine.includes(i));
  let t = ohne.length ? ` Es müssen immer mindestens ${Math.min(...ohne)} abfließen.` : "";
  const [a] = runde.turbine;
  if (a != null) t += ` Von ${uhr(a)} bis ${uhr(a + runde.turbine.length)} Uhr braucht die Turbine mindestens ${runde.min[a]}.`;
  return t;
}

function Tag({ runde, r }: { runde: SeeRunde; r: Runden }) {
  const [prog, setProg] = useState("");
  const [abfluss, setAbfluss] = useState<number[]>(() => runde.min.map((m) => Math.max(m, Math.min(runde.max, 20))));
  /** bis zu dieser Stunde läuft der Tag (bei einem Fehler nur bis dahin) */
  const [bis, setBis] = useState(0);
  const [ende, setEnde] = useState<null | "ok" | "hoch" | "tief" | "sprung">(null);
  const [sterne, setSterne] = useState<number | null>(null);
  const lauf = useLauf();
  const aus = r.wartet || r.vorbei || lauf.laeuft || ende === "ok";
  const pegel = useMemo(() => pegelVerlauf(runde, abfluss), [runde, abfluss]);
  const h = bis * lauf.t;
  const i = klemme(Math.floor(h / DAUER), 0, BLOECKE - 1);
  const jetztPegel = pegel[i] + (pegel[i + 1] - pegel[i]) * klemme(h / DAUER - i);
  // nach einer Änderung passt der alte Lauf nicht mehr zu den Balken
  const aendern = (k: number, d: 1 | -1) => {
    lauf.stopp(); setBis(0); setEnde(null);
    setAbfluss((a) => a.map((v, j) => (j === k ? Math.max(runde.min[k], Math.min(runde.max, v + d * SCHRITT)) : v)));
  };
  const starten = () => {
    if (aus) return;
    const z = leseZahl(prog);
    if (z == null) { r.info("Rechne zuerst: Wie hoch steht der Pegel um 24 Uhr? Trage die Zahl in Tsd. m³ ein."); return; }
    if (z !== pegel[BLOECKE]) { r.daneben(`Dein Pegel für 24 Uhr stimmt nicht. Rechne nach: Anfangsbestand ${runde.start}, dazu in jedem Block ${DAUER} mal (Zufluss minus Abfluss).`); return; }
    const t = pruefeTag(runde, abfluss);
    const stunde = t.problem ? (t.problem.art === "sprung" ? uhr(t.problem.block) + 1 : uhr(t.problem.block + 1)) : 24;
    setBis(stunde);
    setEnde(null);
    r.info("Der Tag läuft.");
    klang("plopp");
    lauf.start(1000 + stunde * 190, () => {
      setEnde(t.problem ? t.problem.art : "ok");
      if (t.ok) {
        const s = ruheSterne(runde, abfluss);
        setSterne(s);
        r.richtig(`Der See bleibt den ganzen Tag im Band. ${wechsel(abfluss)} Änderungen am Abfluss: ${s === 3 ? "ruhiger geht es nicht." : "Es geht noch ruhiger."}`);
      } else r.falsch(seeHinweis(runde, t));
    });
  };
  const punkte = pegel.map((p, k) => ({ k, p })).filter(({ k }) => k * DAUER <= h + 0.01);
  return (
    <>
      <Auftrag angaben={`Pegel zwischen ${runde.pegelMin} und ${runde.pegelMax} Tsd. m³, Start bei ${runde.start}. Zufluss und Abfluss in Tsd. m³ je Stunde, jeder Block dauert ${DAUER} Stunden.${runde.sprung != null ? ` Der Abfluss ändert sich je Block um höchstens ${runde.sprung}.` : ""}${restText(runde)}`}
        kennzahl={sterne != null ? <Sterne n={sterne} /> : undefined}>
        Lege den Abfluss fest, rechne den Pegel um 24 Uhr und starte den Tag.
      </Auftrag>
      <Rueckmeldung r={r} />
      <div className="qz-zwei">
        <div className="qz-seite">
          <SeeBild runde={runde} abfluss={abfluss} h={h} pegel={jetztPegel} laeuft={lauf.laeuft} ende={ende} />
          <p className="se-protokoll" aria-live="polite">{h === 0 ? "Die Pegelwerte erscheinen, während der Tag läuft." : punkte.map(({ k, p }) => <span key={k} className={p < runde.pegelMin || p > runde.pegelMax ? "raus" : ""}><small>{uhr(k)} Uhr</small>{zahl(p)}</span>)}</p>
        </div>
        <div className="qz-seite">
          <div className="se-legende">
            <span className="se-zu-l">Zufluss</span>
            <span className="se-ab-l">Abfluss (deine Wahl)</span>
            <span className="se-max-l">Grenze {runde.max}</span>
            {runde.min.some((m) => m > 0) && <span>Gepunktet: mindestens{runde.turbine.length > 0 ? " (andere Farbe: Turbine)" : ""}</span>}
          </div>
          <Saeulen runde={runde} abfluss={abfluss} aus={r.wartet || r.vorbei || lauf.laeuft || ende === "ok"} jetzt={lauf.laeuft ? i : -1} onAendern={aendern} />
          <label className="se-prog">Pegel um 24 Uhr: <input inputMode="numeric" value={prog} disabled={aus} onChange={(e) => setProg(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") starten(); }} aria-label="Berechneter Pegel um 24 Uhr" /> Tsd. m³</label>
        </div>
      </div>
      <Knopfleiste>
        <button type="button" className="button primary" disabled={aus} onClick={starten}><Play size={18} aria-hidden="true" /> Tag starten</button>
      </Knopfleiste>
    </>
  );
}

export function StauseeManager({ stufe, onFertig }: SoloProps) {
  const cfg = SEE_STUFEN[stufe];
  const runden = useMemo(() => {
    const rnd = zufall();
    return Array.from({ length: cfg.runden }, () => seeRunde(stufe, rnd));
  }, [stufe, cfg.runden]);
  const r = useRunden({ runden: cfg.runden, fehler: cfg.fehler, onFertig, pause: 3200 });
  const runde = runden[Math.min(r.runde, runden.length - 1)];
  return (
    <div className="qz see">
      <RundenKopf r={r} />
      <Tag key={r.runde} runde={runde} r={r} />
    </div>
  );
}
