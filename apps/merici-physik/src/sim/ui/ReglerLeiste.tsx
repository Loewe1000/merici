// Regler-Leiste: Schieberegler mit Feineinstellung (− und +), Wert antippen öffnet ein Zahlfeld; Schalter als große Tasten.
// Alles mindestens 44 px hoch; jeder Regler hat Beschriftung und Wert für Bildschirmleser. Gesperrte Regler zeigen ein Schloss.
import { Fragment, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Lock, Minus, Plus } from "lucide-react";
import { UnitMath } from "@schule/luecken/src/ui/content/unitMath";
import { SymbolMath } from "../../ui/content/symbolMath";
import type { ReglerDef, SimZustand } from "../kern/typen";
import { Aufklapp } from "./Aufklapp";
import "./sim.css";

const de = (v: number, stellen: number) => (Number.isFinite(v) ? v.toFixed(stellen).replace(".", ",").replace("-", "−") : "–");
const parse = (t: string): number => Number(t.trim().replace(/\s/g, "").replace(",", ".").replace("−", "-"));

function Name({ r }: { r: ReglerDef }) {
  return (
    <span className="rg-name" title={r.kurz ? r.name : undefined}>
      {r.symbol && <span className="rg-symbol"><SymbolMath symbol={r.symbol} /></span>}
      {/* Im Laborplatz steht der Kurzname (einzeilig), sonst der volle Name; der Bildschirmleser liest immer den vollen Namen über aria-label am Regler */}
      <span className="rg-text rg-lang">{r.name}</span>
      {r.kurz && <span className="rg-text rg-kurz" aria-hidden="true">{r.kurz}</span>}
    </span>
  );
}

function Zahlfeld({ r, wert, onWert, gesperrt }: { r: ReglerDef; wert: number; onWert: (v: number) => void; gesperrt: boolean }) {
  const [offen, setOffen] = useState(false);
  const [text, setText] = useState("");
  const feld = useRef<HTMLInputElement>(null);
  const stellen = r.stellen ?? 0;
  const faktor = r.faktor ?? 1;
  const anzeige = de(wert * faktor, stellen);
  useEffect(() => { if (offen) feld.current?.select(); }, [offen]);
  const fertig = () => {
    if (!feld.current) return;
    setOffen(false);
    const v = parse(feld.current.value);
    if (Number.isFinite(v)) onWert(v / faktor);
  };
  if (offen) {
    return (
      <input
        ref={feld}
        className="rg-eingabe"
        inputMode="decimal"
        autoComplete="off"
        aria-label={`${r.name} eingeben${r.einheit ? " in " + r.einheit : ""}`}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={fertig}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); fertig(); } else if (e.key === "Escape") setOffen(false); }}
      />
    );
  }
  return (
    <button type="button" className="rg-wert" disabled={gesperrt} aria-label={`${r.name}: ${anzeige}${r.einheit ? " " + r.einheit : ""}. Antippen zum Eintippen`} onClick={() => { setText(anzeige.replace("−", "-")); setOffen(true); }}>
      <span className="rg-zahl">{anzeige}</span>
      {r.einheit && <span className="rg-einheit">{r.einheit === "°" ? "°" : <UnitMath unit={r.einheit} />}</span>}
    </button>
  );
}

/** Plus und Minus: Tippen ändert um einen feinen Schritt, Gedrückthalten wiederholt und wird schneller (nach 1 s fünffach, nach 2 s zwanzigfach) */
function HalteKnopf({ label, disabled, onSchritt, children }: { label: string; disabled: boolean; onSchritt: (faktor: number) => void; children: ReactNode }) {
  const timer = useRef(0);
  const start = useRef(0);
  const gehalten = useRef(false);
  const stop = () => { window.clearTimeout(timer.current); timer.current = 0; };
  useEffect(() => stop, []);
  const weiter = () => {
    const dauer = Date.now() - start.current;
    gehalten.current = true;
    onSchritt(dauer > 2000 ? 20 : dauer > 1000 ? 5 : 1);
    timer.current = window.setTimeout(weiter, 80);
  };
  return (
    <button
      type="button" className="rg-knopf" disabled={disabled} aria-label={label}
      onPointerDown={(e) => { if (e.button !== 0) return; gehalten.current = false; start.current = Date.now(); stop(); timer.current = window.setTimeout(weiter, 400); }}
      onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}
      onClick={() => { if (!gehalten.current) onSchritt(1); gehalten.current = false; }}
    >{children}</button>
  );
}

function Schieber({ r, wert, onWert, gesperrt, ohneZahl = false }: { r: ReglerDef; wert: number; onWert: (v: number) => void; gesperrt: boolean; /** Zahl verborgen (Ablesen) */ ohneZahl?: boolean }) {
  const id = useId();
  const schritt = r.schritt ?? 1;
  const faktor = r.faktor ?? 1;
  const stellen = r.stellen ?? 0;
  // aktueller Wert auch während des Gedrückthaltens (die Wiederholung läuft über mehrere Bilder)
  const wertRef = useRef(wert);
  wertRef.current = wert;
  const setze = (v: number) => { const neu = Math.min(r.max!, Math.max(r.min!, Number(v.toPrecision(12)))); wertRef.current = neu; onWert(neu); };
  return (
    <div className={"rg-zeile" + (gesperrt ? " gesperrt" : "")} role="group" aria-labelledby={`${id}-n`}>
      <div className="rg-kopfzeile">
        <label id={`${id}-n`} htmlFor={`${id}-s`} className="rg-kopf">
          <Name r={r} />
          {gesperrt && <Lock size={16} className="rg-schloss" aria-label="gesperrt" />}
        </label>
        {/* Schild liegt absolut auf dem oberen Rand der Karte: kein Platz im Fluss, kein Layoutsprung */}
        <span className={"rg-grenze" + (!gesperrt && (wert >= r.max! || wert <= r.min!) ? " da" : "")} role="status" title={!gesperrt && (wert >= r.max! || wert <= r.min!) ? "Grenze des Reglers erreicht" : undefined}>
          {!gesperrt && !ohneZahl && (wert >= r.max! || wert <= r.min!) ? (wert >= r.max! ? "Größter Wert" : "Kleinster Wert") + `: ${de(wert * faktor, stellen)}${r.einheit ? "\u202f" + r.einheit : ""}` : ""}
        </span>
      </div>
      <div className="rg-bedienung">
        <HalteKnopf label={`${r.name} kleiner`} disabled={gesperrt || wert <= r.min!} onSchritt={(f) => setze(wertRef.current - f * schritt)}><Minus size={20} /></HalteKnopf>
        <input
          id={`${id}-s`}
          type="range"
          className="rg-schieber"
          min={r.min}
          max={r.max}
          step={schritt}
          value={wert}
          disabled={gesperrt}
          aria-label={r.name}
          aria-valuetext={ohneZahl ? "Zahl verborgen" : `${de(wert * faktor, stellen)}${r.einheit ? " " + r.einheit : ""}`}
          onChange={(e) => onWert(Number(e.target.value))}
        />
        <HalteKnopf label={`${r.name} größer`} disabled={gesperrt || wert >= r.max!} onSchritt={(f) => setze(wertRef.current + f * schritt)}><Plus size={20} /></HalteKnopf>
        {ohneZahl ? <span className="rg-wert rg-ohne-zahl" aria-label={`${r.name}: Zahl verborgen`}>?</span> : <Zahlfeld r={r} wert={wert} onWert={(v) => setze(v)} gesperrt={gesperrt} />}
      </div>
    </div>
  );
}

function Schalter({ r, wert, onWert, gesperrt }: { r: ReglerDef; wert: boolean; onWert: (v: boolean) => void; gesperrt: boolean }) {
  const id = useId();
  return (
    <div className={"rg-zeile schalter" + (gesperrt ? " gesperrt" : "")}>
      <span id={`${id}-n`} className="rg-kopf"><Name r={r} />{gesperrt && <Lock size={16} className="rg-schloss" aria-label="gesperrt" />}</span>
      <button type="button" role="switch" aria-checked={wert} aria-labelledby={`${id}-n`} className={"rg-schalter" + (wert ? " an" : "")} disabled={gesperrt} onClick={() => onWert(!wert)}>
        <span className="rg-stellung" aria-hidden="true" />
        <span className="rg-schalttext">{wert ? r.an ?? "an" : r.aus ?? "aus"}</span>
      </button>
    </div>
  );
}

function Wahl({ r, wert, onWert, gesperrt }: { r: ReglerDef; wert: number; onWert: (v: number) => void; gesperrt: boolean }) {
  const id = useId();
  return (
    <div className={"rg-zeile wahl" + (gesperrt ? " gesperrt" : "")} role="radiogroup" aria-labelledby={`${id}-n`}>
      <span id={`${id}-n`} className="rg-kopf"><Name r={r} />{gesperrt && <Lock size={16} className="rg-schloss" aria-label="gesperrt" />}</span>
      <div className="rg-optionen">
        {(r.optionen ?? []).map((o) => (
          <button key={o.wert} type="button" role="radio" aria-checked={o.wert === wert} className={"rg-option" + (o.wert === wert ? " gewaehlt" : "")} disabled={gesperrt} onClick={() => onWert(o.wert)}>{o.name}</button>
        ))}
      </div>
    </div>
  );
}

/** Fest eingestellte Größen als Liste (Menü „Mehr“, beim Auswerten); verborgene Zahlen bleiben verborgen */
export function FestListe({ regler, zustand }: { regler: readonly ReglerDef[]; zustand: SimZustand }) {
  const text = (r: ReglerDef) => {
    const w = zustand[r.id];
    if (r.art === "schalter") return w ? r.an ?? "an" : r.aus ?? "aus";
    if (r.art === "wahl") return r.optionen?.find((o) => o.wert === w)?.name ?? "";
    return <>{de((typeof w === "number" ? w : r.min ?? 0) * (r.faktor ?? 1), r.stellen ?? 0)}{r.einheit === "°" ? "°" : r.einheit && <> <UnitMath unit={r.einheit} /></>}</>;
  };
  return <dl className="kr-fest">{regler.filter((r) => !r.zahlVerbergen?.(zustand)).map((r) => <Fragment key={r.id}><dt>{r.symbol && <><SymbolMath symbol={r.symbol} /> </>}{r.name}</dt><dd>{text(r)}</dd></Fragment>)}</dl>;
}

export function ReglerLeiste({ regler, zustand, gesperrt, fehlerquellen, onAendern, nur = false }: {
  regler: readonly ReglerDef[];
  zustand: SimZustand;
  gesperrt: readonly string[];
  /** Gruppe „Fehlerquellen“ anzeigen */
  fehlerquellen: boolean;
  onAendern: (id: string, wert: number | boolean) => void;
  /** nur die übergebenen Regler als schlichte Liste, ohne Gruppen (Leiste unter dem Bild) */
  nur?: boolean;
}) {
  const zeile = (r: ReglerDef) => {
    const g = gesperrt.includes(r.id);
    // Nie „NaN“ anzeigen: fehlt der Wert im Zustand oder ist er keine Zahl, steht der Regler auf seinem kleinsten Wert
    const w = zustand[r.id];
    const zahl = typeof w === "number" && Number.isFinite(w) ? w : r.min ?? 0;
    if (r.art === "wahl") return <Wahl key={r.id} r={r} wert={zahl} gesperrt={g} onWert={(v) => onAendern(r.id, v)} />;
    return r.art === "regler"
      ? <Schieber key={r.id} r={r} wert={zahl} gesperrt={g} ohneZahl={r.zahlVerbergen?.(zustand) ?? false} onWert={(v) => onAendern(r.id, v)} />
      : <Schalter key={r.id} r={r} wert={w === true} gesperrt={g} onWert={(v) => onAendern(r.id, v)} />;
  };
  // Schalter als Bedingung zählen als 0 (aus) und 1 (an)
  const zahlVon = (id: string) => { const v = zustand[id]; return typeof v === "boolean" ? (v ? 1 : 0) : (v as number); };
  regler = regler.filter((r) => !r.versteckt).filter((r) => !r.wenn || [r.wenn].flat().every((w) => w.in.includes(zahlVon(w.id))));
  if (nur) return <div className="sim-regler">{regler.map(zeile)}</div>;
  const haupt = regler.filter((r) => (r.gruppe ?? "haupt") === "haupt");
  const fehler = regler.filter((r) => r.gruppe === "fehler");
  const zusatz = regler.filter((r) => r.gruppe === "zusatz");
  return (
    <div className="sim-regler">
      {/* bedienbare Regler zuerst; gesperrte darunter als kompakte Zeilen unter „Fest eingestellt“ */}
      {haupt.filter((r) => !gesperrt.includes(r.id)).map(zeile)}
      {haupt.some((r) => gesperrt.includes(r.id)) && (
        <div className="rg-fest-gruppe">
          <p className="rg-fest-titel">Fest eingestellt</p>
          {haupt.filter((r) => gesperrt.includes(r.id)).map(zeile)}
        </div>
      )}
      {zusatz.length > 0 && (
        <Aufklapp klasse="rg-fehler" titel={<>Weitere Einstellungen<span className="rg-weitere-namen">: {zusatz.map((r) => r.name).join(", ")}</span></>}>
          {zusatz.map(zeile)}
        </Aufklapp>
      )}
      {fehlerquellen && fehler.length > 0 && (
        <Aufklapp klasse="rg-fehler" titel="Fehlerquellen zuschalten">
          {fehler.map(zeile)}
        </Aufklapp>
      )}
    </div>
  );
}
