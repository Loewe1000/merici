// Spiel „Folgenfänger“ (Kl. 10, Kap. 7): Grenzwert g eintippen und ein Netz (Band) um die Folge werfen. Logik: ../folgenfaenger.ts.
// Zu sehen sind nur die ersten 10 Glieder. Das Fernglas (n = 20, 101, 1000) öffnet sich erst nach dem Wurf und zeigt nur
// „im Netz“ oder „darüber/darunter“. Gefangene Punkte fliegen ins Sternbild, ein engeres Netz gibt mehr Fangpunkte.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { funken, wenigBewegung } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { RichText } from "../../ui/content/richText";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, leseZahl, useRunden, type Runden } from "./runden";
import {
  ANZAHL, EPS_WAHL, FERN, SICHT, FF_FEHLER, FF_RUNDEN, N0, befund, folgenHinweis, folgenRunden, keinBandUrteil, pruefeBand, pruefeN, zahlText,
  type FolgenRunde,
} from "../folgenfaenger";
import "./folgenfaenger.css";

export function Folgenfaenger({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: FF_RUNDEN, fehler: FF_FEHLER, onFertig, pause: 5200 });
  const runden = useMemo(() => folgenRunden(stufe), [stufe]);
  const runde = runden[Math.min(r.runde, runden.length - 1)];
  /** welche Runden schon einen Stern ins Sternbild gebracht haben */
  const [sterne, setSterne] = useState<number[]>([]);
  const [fang, setFang] = useState(0);
  return (
    <div className="fz">
      <RundenKopf r={r} />
      <RundeAnsicht key={r.runde} runde={runde} r={r} sterne={sterne} fang={fang} onStern={(p) => { setSterne((s) => [...s, r.runde]); setFang((x) => x + p); }} />
    </div>
  );
}

/** Sternbild „Drachen“: je gelöster Runde leuchtet ein Stern, Nachbarn werden verbunden */
const BILD: [number, number][] = [[10, 30], [34, 9], [58, 24], [82, 7], [108, 22]];
function Sternbild({ sterne }: { sterne: number[] }) {
  return (
    <svg viewBox="0 0 120 40" className="fz-bild" role="img" aria-label={`Sternbild: ${sterne.length} von ${FF_RUNDEN} Sternen`}>
      {BILD.slice(1).map(([x, y], i) => (sterne.includes(i) && sterne.includes(i + 1) ? <line key={i} x1={BILD[i][0]} y1={BILD[i][1]} x2={x} y2={y} /> : null))}
      {BILD.map(([x, y], i) => <path key={i} transform={`translate(${x} ${y})`} className={sterne.includes(i) ? "an" : ""} d="M0 -7 L2 -2 7 -2 3 1.5 4.5 7 0 3.8 -4.5 7 -3 1.5 -7 -2 -2 -2 Z" />)}
    </svg>
  );
}

/** Zahl oder Bruch wie 2/3 */
function leseG(text: string): number | null {
  const [a, b, rest] = text.split("/");
  const z = leseZahl(a ?? "");
  if (b === undefined) return z;
  const n = leseZahl(b);
  return rest === undefined && z != null && n ? z / n : null;
}

/** So lange fliegt das Netz, dann kommt das Urteil */
const WURF_MS = 1000;

function RundeAnsicht({ runde, r, sterne, fang, onStern }: { runde: FolgenRunde; r: Runden; sterne: number[]; fang: number; onStern: (punkte: number) => void }) {
  const werte = useMemo(() => Array.from({ length: ANZAHL }, (_, i) => runde.folge.f(i + 1)), [runde]);
  const lo = Math.min(...werte), hi = Math.max(...werte);
  const [gText, setGText] = useState("");
  const [eps, setEps] = useState<number | null>(runde.epsFest);
  const [nText, setNText] = useState("");
  /** das zuletzt geworfene Netz */
  const [wurf, setWurf] = useState<{ g: number; eps: number; nr: number } | null>(null);
  const [fliegt, setFliegt] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const gesperrt = r.wartet || r.vorbei || fliegt;
  /** nach dem Fang: die App macht das Netz enger */
  const [angriff, setAngriff] = useState(false);
  const fehlversuche = useRef(0);
  const bild = useRef<HTMLSpanElement>(null);
  /** Fangpunkte: 100 auf Anhieb, sonst 50, je Stufe engeres Netz 25 dazu */
  const fangen = (text: string, weite?: number) => {
    const enger = weite == null ? 0 : Math.max(0, EPS_WAHL.indexOf(weite) - EPS_WAHL.indexOf(runde.epsMax));
    const punkte = (fehlversuche.current ? 50 : 100) + 25 * enger;
    klang("treffer"); setAngriff(true); onStern(punkte);
    if (bild.current) funken(bild.current, { anzahl: 16, weite: 70 });
    r.richtig(`${text} +${punkte} Fangpunkte${enger ? " (engeres Netz)" : ""}.`);
  };
  /** Kein Netz passt: das Fernglas zeigt, warum */
  const [offen, setOffen] = useState(false);
  const b = useMemo(() => (wurf ? befund(runde.folge, wurf.g, wurf.eps) : null), [runde, wurf]);
  const gMin = Math.floor(lo - 1), gMax = Math.ceil(hi + 1);

  const werfen = () => {
    if (gesperrt) return;
    const g = leseG(gText);
    if (g == null) { r.info("Tippe zuerst den Grenzwert g ein, zum Beispiel 1,5 oder −2."); return; }
    if (g < gMin - 5 || g > gMax + 5) { r.info("So weit weg fliegt kein Punkt. Schau dir die Höhen links am Bild an."); return; }
    if (runde.stufe === 2 && leseZahl(nText) == null) { r.info("Tippe auch dein n ein."); return; }
    if (eps == null) { r.info("Wähle zuerst, wie breit dein Netz ist."); return; }
    // zu breit ist ein Versehen und kostet kein Herz
    if (eps > runde.epsMax + 1e-9) { r.info(folgenHinweis(runde, g, eps, { ok: false, grund: "breit" })); return; }
    klang("plopp");
    setWurf({ g, eps, nr: (wurf?.nr ?? 0) + 1 });
    setFliegt(true);
    timer.current = setTimeout(() => {
      setFliegt(false);
      if (runde.stufe === 2) {
        const u = pruefeN(runde, g, leseZahl(nText));
        if (u.ok) fangen(u.text); else if (u.gewertet === false) r.info(u.text); else { fehlversuche.current++; r.falsch(u.text); }
        return;
      }
      const u = pruefeBand(runde, g, eps);
      if (u.ok) fangen(`Gefangen! Alle Glieder ab n = ${N0} sind im Netz.`, eps);
      else { fehlversuche.current++; r.falsch(folgenHinweis(runde, g, eps, u)); }
    }, wenigBewegung() ? 100 : WURF_MS);
  };
  const keinBand = () => {
    if (gesperrt) return;
    const u = keinBandUrteil(runde);
    if (u.ok) { klang("treffer"); setOffen(true); onStern(fehlversuche.current ? 50 : 100); r.richtig(u.text); } else { fehlversuche.current++; r.falsch(u.text); }
  };
  const vorzeichen = () => setGText((t) => (/^[-−]/.test(t.trim()) ? t.trim().slice(1) : "−" + t.trim()));

  const satz = runde.stufe === 1
    ? `Wohin laufen die Glieder? Tippe g ein und wirf das Netz: Es soll ab n = ${N0} alle fangen.`
    : runde.stufe === 2
      ? `Tippe den Grenzwert g ein: Ab welchem n liegen alle Glieder im Netz?`
      : `Fange alle Glieder ab n = ${N0} mit einem Netz von höchstens ±${zahlText(runde.epsMax)}.`;
  // Das Netz wird dreimal enger: es findet sich immer ein n, ab dem alle drin sind
  const engere = angriff && runde.folge.grenz != null && wurf
    ? [wurf.eps, wurf.eps / 5, wurf.eps / 25].map((e) => ({ e, ab: befund(runde.folge, runde.folge.grenz as number, e).ab }))
    : null;

  return (
    <>
      <Auftrag
        angaben={<>Folge <RichText text={`$a_n = ${runde.folge.tex}$`} />{runde.stufe !== 3 && <> · Netz ±{zahlText(runde.epsFest ?? 0)}</>}</>}
        kennzahl={<span className="fz-stand" ref={bild}><Sternbild sterne={sterne} /><span><strong>{fang}</strong> Fangpunkte</span></span>}
      >{satz}</Auftrag>
      <Rueckmeldung r={r} />
      <div className="fz-himmel">
        {/* Stufe 2: gefärbt und geprüft wird erst, wenn n stimmt, sonst könnte man abzählen */}
        <Diagramm werte={werte} f={runde.folge.f} netz={wurf} drin={runde.stufe === 2 && !angriff ? null : b?.drin ?? null} fern={offen || (wurf != null && !fliegt && (runde.stufe !== 2 || angriff))} fliegt={fliegt} onG={gesperrt ? undefined : (g) => setGText(zahlText(g, 2))} gefangen={angriff} />
      </div>
      {engere && (
        <div className="fz-angriff">
          <b>Noch enger? Kein Problem:</b>
          {engere.map((x, i) => <span key={i} style={{ animationDelay: `${0.5 + i * 0.8}s` }}>Netz ±{zahlText(Math.round(x.e * 10000) / 10000, 4)}: {x.ab == null ? "" : `alle ab n = ${x.ab}`}</span>)}
        </div>
      )}
      {runde.stufe === 3 && (
        <div className="fz-e">
          <span className="fz-name">Netz ±ε</span>
          <div className="fz-knoepfe" role="radiogroup" aria-label="Breite des Netzes">
            {EPS_WAHL.map((e) => (
              <button key={e} type="button" role="radio" aria-checked={eps === e} className={"button sm-knopf " + (eps === e ? "primary" : "secondary")} disabled={gesperrt} onClick={() => setEps(e)}>{zahlText(e)}</button>
            ))}
          </div>
        </div>
      )}
      <Knopfleiste>
        <label className="fz-feld">g = <input inputMode="decimal" autoComplete="off" value={gText} disabled={gesperrt} onChange={(e) => setGText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") werfen(); }} aria-label="Grenzwert g" /></label>
        <button type="button" className="button fz-vz" disabled={gesperrt} aria-label="Vorzeichen von g wechseln" onClick={vorzeichen}>±</button>
        {runde.stufe === 2 && <label className="fz-feld">ab n = <input inputMode="numeric" autoComplete="off" value={nText} disabled={gesperrt} onChange={(e) => setNText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") werfen(); }} aria-label="Kleinstes n, ab dem alle Glieder im Netz liegen" /></label>}
        {runde.stufe === 3 && <button type="button" className="button" disabled={gesperrt} onClick={keinBand}>Kein schmales Netz passt</button>}
        <button type="button" className="button primary" disabled={gesperrt} onClick={werfen}>Netz werfen</button>
      </Knopfleiste>
    </>
  );
}

const B = 640, H = 300, RL = 50, RO = 30, RU = 30;
/** rechtes Ende der sichtbaren Folge, danach beginnt das Fernglas */
const XE = 420, FX = 452, FB = 178;
const RR = B - XE;

function Diagramm({ werte, f, netz, drin, fern, fliegt, onG, gefangen }: { werte: number[]; f: (n: number) => number; netz: { g: number; eps: number; nr: number } | null; drin: boolean[] | null; fern: boolean; fliegt: boolean; onG?: (g: number) => void; gefangen: boolean }) {
  // der Ausschnitt hängt nur an den sichtbaren Gliedern und an einem Netz, das in der Nähe liegt
  const sicht = werte.slice(0, SICHT);
  const wLo = Math.min(...sicht), wHi = Math.max(...sicht);
  const spanne = wHi - wLo || 1;
  const lo = netz ? Math.min(wLo, Math.max(wLo - spanne, netz.g - netz.eps)) : wLo;
  const hi = netz ? Math.max(wHi, Math.min(wHi + spanne, netz.g + netz.eps)) : wHi;
  const pad = (hi - lo) * 0.12 || 0.5;
  const y0 = lo - pad, y1 = hi + pad;
  const px = (n: number) => RL + 14 + ((n - 1) / (SICHT - 1)) * (XE - RL - 28);
  const py = (y: number) => RO + (1 - (y - y0) / (y1 - y0)) * (H - RO - RU);
  const span = y1 - y0;
  const stufe = span > 12 ? 2 : span > 5 ? 1 : span > 2.5 ? 0.5 : span > 1 ? 0.25 : 0.1;
  const ticks: number[] = [];
  for (let y = Math.ceil(y0 / stufe) * stufe; y <= y1; y += stufe) ticks.push(Math.round(y * 100) / 100);
  const druck = useRef<[number, number] | null>(null);
  const g = netz?.g ?? 0;
  const bandOben = netz ? Math.max(RO, py(g + netz.eps)) : 0, bandUnten = netz ? Math.min(H - RU, py(g - netz.eps)) : 0;
  const hoeheBand = Math.max(3, bandUnten - bandOben);
  const linse = FERN.map((n, k) => {
    const w = f(n), x = FX + 30 + k * ((FB - 60) / 2);
    const innen = netz != null && Math.abs(w - netz.g) <= netz.eps + 1e-9;
    const y = Math.min(H - RU - 9, Math.max(RO + 9, py(w)));
    // ohne passendes Netz („Kein Netz passt“) zeigt das Fernglas nur die Höhe
    const art = netz == null ? (w > y1 ? "hoch" : w < y0 ? "tief" : "frei") : innen ? "drin" : w > netz.g ? "hoch" : "tief";
    return { n, x, y, art };
  });
  const flug = gefangen ? [...sicht.map((w, i) => ({ x: px(i + 1), y: py(w), ok: !!drin?.[i] })), ...linse.map((l) => ({ x: l.x, y: l.y, ok: l.art === "drin" }))].filter((q) => q.ok) : [];
  return (
    <svg viewBox={`0 0 ${B} ${H}`} className={"fz-svg" + (gefangen ? " gefangen" : "")} role="img" onPointerDown={(e) => { druck.current = [e.clientX, e.clientY]; }} onPointerUp={onG ? (e) => {
      const d = druck.current; druck.current = null;
      if (!d || Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 12) return;
      const box = e.currentTarget.getBoundingClientRect();
      const y = ((e.clientY - box.top) / box.height) * H;
      onG(Math.round((y1 - ((y - RO) / (H - RO - RU)) * (y1 - y0)) * 20) / 20);
    } : undefined} aria-label={`Die ersten ${SICHT} Glieder der Folge${netz ? ` mit Netz von ${zahlText(g - netz.eps)} bis ${zahlText(g + netz.eps)}` : ""}. Fernglas ${fern ? linse.map((l) => `n = ${l.n}: ${l.art === "drin" ? "im Netz" : l.art === "hoch" ? "darüber" : l.art === "tief" ? "darunter" : "zu sehen"}`).join(", ") : "noch geschlossen"}`}>
      <defs>
        <pattern id="fz-netz" width={14} height={14} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H14 M0 0V14" className="masche" /></pattern>
      </defs>
      <rect x={RL} y={RO} width={B - RL - RR} height={H - RO - RU} className="feld" />
      <rect x={FX} y={RO} width={FB} height={H - RO - RU} rx={22} className="linse" />
      <g className="sterne" aria-hidden="true">{[[90, 40], [170, 70], [260, 44], [390, 90], [330, 36], [380, 240], [120, 200], [330, 230], [220, 160]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={1.3} style={{ animationDelay: `${i * 0.3}s` }} />)}</g>
      {ticks.map((y) => (<g key={y}><line x1={RL} x2={XE} y1={py(y)} y2={py(y)} className="gitter" /><text x={RL - 7} y={py(y) + 5} textAnchor="end" className="tick">{zahlText(y, 2)}</text></g>))}
      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => <text key={n} x={px(n)} y={H - 10} textAnchor="middle" className="tick">{n}</text>)}
      <text x={(XE + FX) / 2} y={H / 2} textAnchor="middle" className="beschr">…</text>
      <text x={FX + FB / 2} y={RO - 10} textAnchor="middle" className="beschr">Fernglas: weit rechts</text>
      {linse.map((l) => <text key={l.n} x={l.x} y={H - 10} textAnchor="middle" className="tick">{l.n}</text>)}
      {netz && bandUnten > bandOben - 3 && (
        <g key={netz.nr} className="wurf">
          {[[RL, XE - RL], [FX, FB]].map(([x, w]) => (
            <g key={x}>
              <rect x={x} y={bandOben} width={w} height={hoeheBand} className="band" />
              <rect x={x} y={bandOben} width={w} height={hoeheBand} fill="url(#fz-netz)" />
              {py(g) >= RO && py(g) <= H - RU && <line x1={x} x2={x + w} y1={py(g)} y2={py(g)} className="grenze" />}
            </g>
          ))}
        </g>
      )}
      {netz && (py(g) < RO || py(g) > H - RU) && <text x={(RL + XE) / 2} y={py(g) < RO ? RO + 16 : H - RU - 8} textAnchor="middle" className="beschr">Das Netz liegt weit {py(g) < RO ? "darüber" : "darunter"}.</text>}
      {/* die Glieder fliegen nacheinander als Sternschnuppen herein */}
      {sicht.map((w, i) => (
        <g key={i} className="flug" style={{ animationDelay: `${i * 0.08}s` }}>
          <g transform={`translate(${px(i + 1)} ${py(w)})`}>
            {drin?.[i] && <circle r={12} className="schein" />}
            <circle className={"punkt " + (drin == null ? "frei" : drin[i] ? "drin" : "vorher")} r={7} />
          </g>
        </g>
      ))}
      {linse.map((l, k) => (
        fern ? (
          <g key={`${l.n}-${netz?.nr ?? 0}`} className="fz-blick" style={{ animationDelay: `${k * 0.3}s` }}>
            {l.art === "drin" || l.art === "frei" ? (
              <g transform={`translate(${l.x} ${l.y})`}>
                {l.art === "drin" && <circle r={12} className="schein" />}
                <circle r={7} className={"punkt " + (l.art === "drin" ? "drin" : "frei")} />
              </g>
            ) : (
              <path className="fz-weg" transform={`translate(${l.x} ${l.art === "hoch" ? RO + 20 : H - RU - 20}) ${l.art === "tief" ? "rotate(180)" : ""}`} d="M0 -13 L11 2 H4 V13 H-4 V2 H-11 Z" />
            )}
          </g>
        ) : <text key={l.n} x={l.x} y={H / 2 + 8} textAnchor="middle" className="fz-frage">?</text>
      ))}
      {flug.map((q, i) => <circle key={i} cx={q.x} cy={q.y} r={6} className="fz-sammeln" style={{ "--dx": `${B - 20 - q.x}px`, "--dy": `${-q.y}px`, animationDelay: `${0.6 + i * 0.07}s` } as CSSProperties} />)}
      {fliegt && netz && <line className="fz-kescher" x1={RL} x2={RL} y1={bandOben - 12} y2={bandOben + hoeheBand + 12} />}
    </svg>
  );
}
