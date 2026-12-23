// Spiel „Verpackungs-Designer“ (Kl. 10, Kap. 5): Maße einstellen, Volumen und Material selbst rechnen, abgeben.
// Schlanke Fassung ohne drehbares 3D: Vorderansicht mit Perspektive. Logik: ../verpackung.ts.
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactElement } from "react";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { funken, wenigBewegung } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import { Minus, Plus } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, leseZahl, useRunden, zahl, type Runden } from "./runden";
import {
  FORMEN, V_TOLERANZ, VP_FEHLER, VP_RUNDEN, bewerte, materialSterne, oberflaeche, rund, sparsamste, teile, verpackungHinweis, verpackungRunden,
  type Form, type FormInfo, type VerpackungRunde,
} from "../verpackung";
import { Netz, TEILNAMEN } from "./VerpackungNetz";
import "./verpackung.css";

/** Was in welche Verpackung gefüllt wird (Farbe des Inhalts) */
const INHALT: Record<Form, { was: string; farbe: string }> = {
  zylinder: { was: "Saft", farbe: "#f59a23" }, quader: { was: "Milch", farbe: "#8fc3f0" }, eimer: { was: "Farbe", farbe: "#3f7fd6" },
  kegel: { was: "Popcorn", farbe: "#f2cf52" }, pyramide: { was: "Bonbons", farbe: "#e0578a" }, kapsel: { was: "Wasser", farbe: "#38b7d6" },
  silo: { was: "Kekse", farbe: "#c58a46" }, eistuete: { was: "Eis", farbe: "#e87ca8" },
};
interface Paket { form: Form; sterne: number; o: number }
/** So viel mehr als beim sparsamsten Bauen liegt für alle drei Pakete im Lager */
const PUFFER = 1.3;

export function Verpackung({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: VP_RUNDEN, fehler: VP_FEHLER, onFertig, pause: 3600 });
  const runden = useMemo(() => verpackungRunden(stufe), [stufe]);
  const runde = runden[Math.min(r.runde, runden.length - 1)];
  const [regal, setRegal] = useState<Paket[]>([]);
  // Pappvorrat für alle Aufträge; für die späteren bleibt immer das Nötigste reserviert, sonst ginge es nicht weiter
  const noetig = useMemo(() => runden.map((x) => sparsamste(x.form, x.v * (1 - V_TOLERANZ * 0.8))), [runden]);
  const vorrat = useMemo(() => Math.ceil(runden.reduce((s, x) => s + sparsamste(x.form, x.v), 0) * PUFFER / 50) * 50, [runden]);
  const rest = vorrat - regal.reduce((s, p) => s + p.o, 0);
  const reserve = noetig.slice(r.runde + 1).reduce((s, x) => s + x * 1.02, 0);
  return (
    <div className="vp">
      <RundenKopf r={r} />
      <RundeAnsicht key={r.runde} runde={runde} r={r} regal={regal} vorrat={vorrat} rest={rest} reserve={reserve} onLiefern={(p) => setRegal((a) => [...a, p])} />
    </div>
  );
}

function RundeAnsicht({ runde, r, regal, vorrat, rest, reserve, onLiefern }: { runde: VerpackungRunde; r: Runden; regal: Paket[]; vorrat: number; rest: number; reserve: number; onLiefern: (p: Paket) => void }) {
  const f = FORMEN[runde.form];
  const inhalt = INHALT[runde.form];
  const [p1, setP1] = useState(f.p1.start);
  const [p2, setP2] = useState(f.p2.start);
  const [vText, setVText] = useState("");
  const [oText, setOText] = useState("");
  /** Volumen der Füllprobe: erst wenn der Körper zum Auftrag passt, wird die Oberfläche gerechnet (null = noch nicht) */
  const [vGefuellt, setVGefuellt] = useState<number | null>(null);
  /** Füllstand im Bild (Anteil am Auftrag), null = leer */
  const [stand, setStand] = useState<number | null>(null);
  /** fertig gerechnet: Material und Sterne; `beste` ist der sparsamste Entwurf bisher */
  const [fertig, setFertig] = useState<{ o: number; sterne: number; best: number } | null>(null);
  const [beste, setBeste] = useState<{ o: number; sterne: number } | null>(null);
  const karte = useRef<HTMLDivElement>(null);
  const gesperrt = r.wartet || r.vorbei;
  /** Tüftelmodus: nach einer richtigen Rechnung rechnet die Maschine mit, man sucht nur noch die sparsamste Form */
  const [tueftel, setTueftel] = useState(false);
  const [unterwegs, setUnterwegs] = useState(false);
  const reglerAus = gesperrt || (!tueftel && vGefuellt != null);
  /** nach der richtigen Oberfläche faltet sich das Netz, danach wird noch einmal eingegossen */
  const [gefaltet, setGefaltet] = useState(false);
  const faltUhr = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (faltUhr.current) clearTimeout(faltUhr.current); }, []);
  const passtInsLager = (o: number) => o <= rest - reserve + 0.5;
  const live = tueftel ? bewerte(runde, p1, p2, 0, 0) : null;
  const liveBest = tueftel && live?.imAuftrag && beste ? sparsamste(runde.form, live.v) : null;
  const liveSterne = live && liveBest != null ? materialSterne(live.o, liveBest) : null;
  const aendere = (setze: (w: number) => void) => (w: number) => { setStand(null); setze(w); };

  const fuellen = () => {
    if (gesperrt) return;
    const vEin = leseZahl(vText);
    if (vEin == null || vEin <= 0) { r.info("Tippe zuerst dein Volumen ein."); return; }
    const e = bewerte(runde, p1, p2, vEin, oberflaeche(runde.form, p1, p2));
    // die Probe gießt genau den Auftrag ein: nur sinnvoll, wenn die eigene Rechnung stimmt
    if (e.vRichtig) { setStand(e.v / runde.v); klang("plopp"); }
    if (e.ok) { setVGefuellt(vEin); r.gut("Die Füllprobe passt. Rechne jetzt die Oberfläche aus."); }
    else if (e.vRichtig) r.info(verpackungHinweis(runde, e, p1, p2, vEin, e.o));
    else r.falsch(verpackungHinweis(runde, e, p1, p2, vEin, e.o));
  };

  const abgeben = () => {
    if (gesperrt || fertig) return;
    const vEin = vGefuellt, oEin = leseZahl(oText);
    if (vEin == null || oEin == null || oEin <= 0) { r.info("Tippe die Oberfläche ein."); return; }
    const e = bewerte(runde, p1, p2, vEin, oEin);
    if (!e.ok) { r.falsch(verpackungHinweis(runde, e, p1, p2, vEin, oEin)); return; }
    const best = sparsamste(runde.form, e.v);
    const sterne = materialSterne(e.o, best);
    setFertig({ o: e.o, sterne, best });
    setBeste({ o: e.o, sterne });
    setGefaltet(false);
    faltUhr.current = setTimeout(() => {
      setGefaltet(true); klang(sterne === 3 ? "fanfare" : "plopp");
      if (karte.current && sterne === 3) funken(karte.current, { anzahl: 24, weite: 150 });
    }, wenigBewegung() ? 0 : 2900);
    r.gut(sterne === 3 ? "Richtig gerechnet, und sparsamer geht es kaum!" : `Richtig gerechnet. Mit ${inhalt.was} dieser Menge geht es auch mit weniger Pappe.`);
  };

  /** liefert den gerade gebauten Entwurf (Tüftelmodus) oder den geprüften */
  const liefern = () => {
    if (gesperrt || !beste) return;
    const paket = tueftel && live?.imAuftrag && liveSterne ? { o: live.o, sterne: liveSterne } : beste;
    if (!passtInsLager(paket.o)) {
      r.info(`Dafür reicht die Pappe nicht. Im Lager sind ${zahl(Math.floor(rest))} cm², und ${zahl(Math.ceil(reserve))} cm² brauchst du noch für die nächsten Pakete. Baue sparsamer.`);
      return;
    }
    setUnterwegs(true);
    onLiefern({ form: runde.form, sterne: paket.sterne, o: paket.o });
    klang("treffer");
    if (karte.current) funken(karte.current, { anzahl: 22, weite: 130 });
    const uebrig = Math.max(0, Math.floor(rest - paket.o));
    r.richtig(`Geliefert! ${"★".repeat(paket.sterne)} Noch ${zahl(uebrig)} cm² Pappe im Lager.${regal.length + 1 >= VP_RUNDEN ? " Alle Kunden sind versorgt." : ""}`);
  };

  const tuefteln = () => {
    setTueftel(true); setFertig(null); setVGefuellt(null); setStand(null);
    r.info("Du hast richtig gerechnet, jetzt rechnet die Maschine mit. Finde Maße, die weniger Pappe brauchen.");
  };

  return (
    <>
      <Auftrag angaben={f.maße} kennzahl={<Vorrat vorrat={vorrat} rest={rest} plan={fertig?.o ?? (live?.imAuftrag ? live.o : 0)} zuViel={!passtInsLager(fertig?.o ?? (live?.imAuftrag ? live.o : 0))} />}>
        {tueftel
          ? <>Weniger Pappe! {f.titel[0].toUpperCase() + f.titel.slice(1)} für <strong>{zahl(runde.v)} ml {inhalt.was}</strong> (höchstens {Math.round(V_TOLERANZ * 100)} % daneben).</>
          : fertig
            ? <>Richtig gerechnet. Liefere das Paket aus{fertig.sterne < 3 ? " oder baue sparsamer" : ""}.</>
          : vGefuellt == null
            ? <>Die Fabrik braucht {f.titel} für <strong>{zahl(runde.v)} ml {inhalt.was}</strong>. Stelle die Maße ein, rechne das Volumen aus und fülle ab.</>
            : <>Der Körper passt (Abweichung höchstens {Math.round(V_TOLERANZ * 100)} %). Wie viel Pappe braucht er? Rechne die Oberfläche aus.</>}
      </Auftrag>
      <Rueckmeldung r={r} />
      <div className="vp-bereich">
        <div className="vp-halle">
          <div className="vp-band" style={{ "--inhalt": inhalt.farbe } as CSSProperties} ref={karte}>
            <Ansicht form={f} p1={p1} p2={p2} stand={tueftel && live ? live.v / runde.v : stand} weg={unterwegs} guss={gefaltet ? 1 : 0} />
            {fertig && !gefaltet && <Netz key={fertig.o} form={runde.form} p1={p1} p2={p2} />}
            {fertig && gefaltet && <span className={"vp-stempel s" + fertig.sterne} key={fertig.o}>{"★".repeat(fertig.sterne)}<br />geprüft</span>}
          </div>
          <div className="vp-lager" role="img" aria-label={`Lager: ${regal.length} von ${VP_RUNDEN} Paketen geliefert`} style={{ "--inhalt": inhalt.farbe } as CSSProperties}>
            {Array.from({ length: VP_RUNDEN }, (_, i) => (
              <span key={i} className={"vp-fach" + (regal[i] ? " da" : "")}>
                {regal[i] ? <><Kiste form={regal[i].form} /><b>{"★".repeat(regal[i].sterne)}</b></> : "frei"}
              </span>
            ))}
          </div>
        </div>
        <div className="vp-regler">
          <Regler def={f.p1} wert={p1} onWert={aendere(setP1)} aus={reglerAus} />
          <Regler def={f.p2} wert={p2} onWert={aendere(setP2)} aus={reglerAus} />
          {!fertig && !tueftel && (
            <div className="sm-eingabe vp-felder">
              <label>Volumen in ml <input inputMode="decimal" value={vText} disabled={reglerAus} onChange={(e) => setVText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") fuellen(); }} aria-label="Volumen in Milliliter" /></label>
              {vGefuellt != null && <label>Oberfläche in cm² <input inputMode="decimal" value={oText} disabled={gesperrt} onChange={(e) => setOText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") abgeben(); }} aria-label="Oberfläche in Quadratzentimeter" /></label>}
            </div>
          )}
          {fertig && <p className="vp-summe">{teile(runde.form, p1, p2).map((x, i) => `${TEILNAMEN[runde.form][i]} ${zahl(Math.round(x))}`).join(" + ")} ≈ {zahl(Math.round(fertig.o))} cm²</p>}
          {fertig && <Stapel o={fertig.o} best={fertig.best} />}
          {tueftel && live && (
            <>
              <p className={"vp-anzeige" + (live.imAuftrag ? " ok" : "")} aria-live="polite">Fasst <strong>{zahl(Math.round(live.v))} ml</strong>{live.imAuftrag ? " · passt " + "★".repeat(liveSterne ?? 1) : live.v < runde.v ? " · zu klein" : " · zu groß"}</p>
              <Stapel o={live.o} best={liveBest} />
            </>
          )}
        </div>
      </div>
      <Knopfleiste>
        {tueftel ? (
          <button type="button" className="button primary" disabled={gesperrt} onClick={liefern}>{live?.imAuftrag ? "Diesen Entwurf liefern" : "Ersten Entwurf liefern"}</button>
        ) : fertig ? (
          <>
            {(fertig.sterne < 3 || !passtInsLager(fertig.o)) && <button type="button" className="button" disabled={gesperrt} onClick={tuefteln}>Sparsamer bauen</button>}
            <button type="button" className="button primary" disabled={gesperrt} onClick={liefern}>Liefern</button>
          </>
        ) : vGefuellt == null ? (
          <button type="button" className="button primary" disabled={gesperrt} onClick={fuellen}>Füllprobe</button>
        ) : (
          <>
            <button type="button" className="button" disabled={gesperrt} onClick={() => { setVGefuellt(null); setStand(null); setOText(""); }}>Maße ändern</button>
            <button type="button" className="button primary" disabled={gesperrt} onClick={abgeben}>Oberfläche prüfen</button>
          </>
        )}
      </Knopfleiste>
    </>
  );
}

/** Pappvorrat für alle drei Aufträge: die Rolle wird mit jedem Paket kleiner, der geplante Verbrauch ist schraffiert */
function Vorrat({ vorrat, rest, plan, zuViel }: { vorrat: number; rest: number; plan: number; zuViel: boolean }) {
  const anteil = (x: number) => `${Math.max(0, Math.min(100, (100 * x) / vorrat))}%`;
  return (
    <span className="vp-vorrat">
      <span>Pappe im Lager: <strong>{zahl(Math.floor(rest))} cm²</strong></span>
      <span className="vp-rolle" aria-hidden="true"><i style={{ width: anteil(rest) }} />{plan > 0 && <b className={zuViel ? "zuviel" : ""} style={{ left: anteil(rest - plan), width: anteil(Math.min(plan, rest)) }} />}</span>
    </span>
  );
}

/** Pappverbrauch als Stapel: je Blatt ein Achtel des Bestwerts, die Linie zeigt den Bestwert */
function Stapel({ o, best }: { o: number; best: number | null }) {
  const blatt = best ? best / 8 : null;
  const n = blatt ? Math.min(20, Math.max(1, Math.round(o / blatt))) : null;
  return (
    <div className="vp-stapel">
      {n != null && (
        <svg viewBox="0 0 90 108" aria-hidden="true">
          {Array.from({ length: n }, (_, i) => <path key={i} className={i < 8 ? "blatt" : "blatt zuviel"} d={`M8 ${100 - i * 5} l14 -5 h60 l-14 5 z M8 ${100 - i * 5} v3 h60 v-3 M68 ${103 - i * 5} l14 -5 v-3`} />)}
          <line x1={2} x2={88} y1={63} y2={63} className="ziel" />
        </svg>
      )}
      <p>Deine Pappe: <strong>{zahl(Math.round(o))} cm²</strong>{best != null && <><br />Bestwert dieser Form: <strong>{zahl(Math.round(best))} cm²</strong><br /><span>★★★ bis 5 % darüber, ★★ bis 20 %.</span></>}</p>
    </div>
  );
}

/** Kleines Bild des gelieferten Pakets fürs Lager */
function Kiste({ form }: { form: Form }) {
  const d: Record<Form, string> = {
    zylinder: "M10 8 q14 -8 28 0 v24 q-14 8 -28 0 z M10 8 q14 8 28 0", quader: "M8 12 h24 v24 h-24 z M8 12 l8 -8 h24 l-8 8 M40 4 v24 l-8 8",
    eimer: "M8 8 h32 l-5 28 h-22 z M8 8 q16 -12 32 0", kegel: "M24 3 L40 32 q-16 9 -32 0 z", pyramide: "M24 3 L6 32 h26 z M24 3 L42 26 32 32",
    kapsel: "M12 18 q0 -18 12 -15 q12 -3 12 15 v16 q-12 6 -24 0 z M12 18 q12 6 24 0", silo: "M10 17 L24 3 38 17 v17 q-14 8 -28 0 z M10 17 q14 8 28 0",
    eistuete: "M11 17 q0 -16 13 -14 q13 -2 13 14 L24 38 z M11 17 q13 8 26 0",
  };
  return <svg viewBox="0 0 48 40" className="vp-kiste" aria-hidden="true"><path d={d[form]} /></svg>;
}

function Regler({ def, wert, onWert, aus }: { def: FormInfo["p1"]; wert: number; onWert: (w: number) => void; aus: boolean }) {
  const setze = (w: number) => onWert(Math.min(def.max, Math.max(def.min, rund(w))));
  return (
    <div className="vp-zeile">
      <div className="vp-beschr"><span>{def.name} {def.kurz}</span><strong>{zahl(wert, 1)} cm</strong></div>
      <div className="vp-steuerung">
        <button type="button" className="button secondary vp-pm" disabled={aus} aria-label={`${def.name} kleiner`} onClick={() => setze(wert - 0.1)}><Minus size={20} aria-hidden="true" /></button>
        <input type="range" min={def.min} max={def.max} step={0.1} value={wert} disabled={aus} aria-label={`${def.name} ${def.kurz} in cm`} onChange={(e) => setze(Number(e.target.value))} />
        <button type="button" className="button secondary vp-pm" disabled={aus} aria-label={`${def.name} größer`} onClick={() => setze(wert + 0.1)}><Plus size={20} aria-hidden="true" /></button>
      </div>
    </div>
  );
}

const BW = 340, BH = 320;

function Ansicht({ form, p1, p2, stand, weg, guss }: { form: FormInfo; p1: number; p2: number; stand: number | null; weg: boolean; guss: number }) {
  const art = form.form;
  const rund3 = art !== "quader" && art !== "pyramide";
  const breite = rund3 ? 2 * p1 : p1 * 1.45;
  const ellipse = rund3 ? p1 * 0.32 : p1 * 0.3;
  const extra = art === "kapsel" ? p1 : art === "silo" ? p1 : art === "eistuete" ? p1 : 0;
  const gesamtH = p2 + extra + ellipse * 1.6;
  const s = Math.min((BW - 80) / breite, (BH - 108) / gesamtH);
  const cx = BW / 2, grund = BH - 38 - ellipse * s;
  const hp = p2 * s, rp = p1 * s, ry = ellipse * s;
  const marke = nett(60 / s);
  const links = cx - rp, rechts = cx + rp;
  const T = (x: number, y: number, t: string, an: "start" | "middle" | "end" = "start") => <text x={x} y={y} textAnchor={an} className="vp-mt">{t}</text>;

  let koerper: ReactElement;
  if (art === "zylinder" || art === "eimer") {
    const y1 = grund - hp;
    koerper = (
      <g className={"vp-koerper " + art}>
        <path d={`M${links} ${y1} L${links} ${grund} A${rp} ${ry} 0 0 0 ${rechts} ${grund} L${rechts} ${y1}`} className="mantel" />
        <ellipse cx={cx} cy={y1} rx={rp} ry={ry} className={art === "eimer" ? "deckel offen" : "deckel"} />
        <line x1={cx} x2={rechts} y1={y1} y2={y1} className="mass" />{T(cx + rp / 2, y1 - 6, form.p1.kurz, "middle")}
        <line x1={rechts + 12} x2={rechts + 12} y1={y1} y2={grund} className="mass" />{T(rechts + 22, (y1 + grund) / 2 + 5, form.p2.kurz)}
      </g>
    );
  } else if (art === "kegel") {
    const y1 = grund - hp;
    koerper = (
      <g className="vp-koerper kegel">
        <path d={`M${links} ${grund} L${cx} ${y1} L${rechts} ${grund} A${rp} ${ry} 0 0 1 ${links} ${grund}`} className="mantel" />
        <ellipse cx={cx} cy={grund} rx={rp} ry={ry} className="deckel" />
        <line x1={cx} x2={cx} y1={y1} y2={grund} className="mass" />{T(cx + 8, (y1 + grund) / 2, form.p2.kurz)}
        <line x1={cx} x2={rechts} y1={grund} y2={grund} className="mass" />{T(cx + rp / 2, grund + 16, form.p1.kurz, "middle")}
        {T((cx + rechts) / 2 + 8, (y1 + grund) / 2 - 4, "s")}
      </g>
    );
  } else if (art === "kapsel" || art === "silo") {
    const dach = p1 * s;
    const y1 = grund - hp;
    koerper = (
      <g className={"vp-koerper " + art}>
        <path d={`M${links} ${y1} L${links} ${grund} A${rp} ${ry} 0 0 0 ${rechts} ${grund} L${rechts} ${y1}`} className="mantel" />
        {art === "kapsel"
          ? <path d={`M${links} ${y1} A${rp} ${dach} 0 0 1 ${rechts} ${y1} A${rp} ${ry} 0 0 1 ${links} ${y1}`} className="seite" />
          : <path d={`M${links} ${y1} L${cx} ${y1 - dach} L${rechts} ${y1} A${rp} ${ry} 0 0 1 ${links} ${y1}`} className="seite" />}
        <line x1={cx} x2={rechts} y1={y1} y2={y1} className="mass" />{T(cx + rp / 2, y1 + 16, form.p1.kurz, "middle")}
        <line x1={rechts + 12} x2={rechts + 12} y1={y1} y2={grund} className="mass" />{T(rechts + 22, (y1 + grund) / 2 + 5, form.p2.kurz)}
        {art === "silo" && T((cx + rechts) / 2 + 6, y1 - dach / 2 - 4, "s")}
      </g>
    );
  } else if (art === "eistuete") {
    const spitze = grund;
    const yb = grund - hp; // Unterkante der Halbkugel (Kegelrand)
    koerper = (
      <g className="vp-koerper eistuete">
        <path d={`M${links} ${yb} L${cx} ${spitze} L${rechts} ${yb} Z`} className="mantel" />
        <path d={`M${links} ${yb} A${rp} ${rp} 0 0 1 ${rechts} ${yb} A${rp} ${ry} 0 0 1 ${links} ${yb}`} className="seite" />
        <line x1={cx} x2={cx} y1={yb} y2={spitze} className="mass" />{T(cx + 8, (yb + spitze) / 2 + 4, form.p2.kurz)}
        <line x1={cx} x2={rechts} y1={yb} y2={yb} className="mass" />{T(cx + rp / 2, yb + 16, form.p1.kurz, "middle")}
        {T(rechts - rp / 4 + 6, (yb + spitze) / 2 - 2, "s")}
      </g>
    );
  } else {
    const tx = rp * 0.45, ty = ry * 1.1;
    const x0 = cx - (rp + tx) / 2, y0 = grund - hp;
    if (art === "pyramide") {
      const yb = grund; // Boden als flaches Parallelogramm
      const spitzeX = x0 + (rp + tx) / 2, spitzeY = yb - hp - ty / 2;
      koerper = (
        <g className="vp-koerper pyramide">
          <path d={`M${x0} ${yb} L${x0 + rp} ${yb} L${spitzeX} ${spitzeY} Z`} className="mantel" />
          <path d={`M${x0 + rp} ${yb} L${x0 + rp + tx} ${yb - ty} L${spitzeX} ${spitzeY} Z`} className="seite" />
          <path d={`M${x0} ${yb} L${x0 + tx} ${yb - ty} L${x0 + rp + tx} ${yb - ty} L${x0 + rp} ${yb}`} className="deckel offen" />
          <line x1={spitzeX} x2={spitzeX} y1={spitzeY} y2={yb - ty / 2} className="mass" />{T(spitzeX + 8, (spitzeY + yb) / 2, form.p2.kurz)}
          <line x1={x0} x2={x0 + rp} y1={yb + 12} y2={yb + 12} className="mass" />{T(x0 + rp / 2, yb + 28, form.p1.kurz, "middle")}
          {T(x0 + rp / 4, (spitzeY + yb) / 2 + 4, "s", "end")}
        </g>
      );
    } else {
      const offen = false;
      koerper = (
        <g className={"vp-koerper " + art}>
          <rect x={x0} y={y0} width={rp} height={hp} className="mantel" />
          <path d={`M${x0 + rp} ${y0} L${x0 + rp + tx} ${y0 - ty} L${x0 + rp + tx} ${y0 - ty + hp} L${x0 + rp} ${y0 + hp} Z`} className="seite" />
          <path d={`M${x0} ${y0} L${x0 + tx} ${y0 - ty} L${x0 + rp + tx} ${y0 - ty} L${x0 + rp} ${y0} Z`} className={offen ? "deckel offen" : "deckel"} />
          <line x1={x0} x2={x0 + rp} y1={grund + 12} y2={grund + 12} className="mass" />{T(x0 + rp / 2, grund + 28, form.p1.kurz, "middle")}
          <line x1={x0 - 12} x2={x0 - 12} y1={y0} y2={grund} className="mass" />{T(x0 - 22, (y0 + grund) / 2 + 5, form.p2.kurz, "end")}
        </g>
      );
    }
  }
  // Umriss für den Inhalt: die Füllhöhe zeigt, wie viel vom Auftrag hineinpasst
  const dach = art === "kapsel" || art === "silo" || art === "eistuete" ? rp : art === "quader" ? ry * 1.1 : art === "pyramide" ? (ry * 1.1) / 2 : 0;
  const oben = grund - hp - dach - 4, unten = grund + (art === "zylinder" || art === "eimer" || art === "kegel" || art === "kapsel" || art === "silo" ? ry : 0);
  const fx = art === "quader" || art === "pyramide" ? cx - (rp + rp * 0.45) / 2 : links;
  const fw = art === "quader" || art === "pyramide" ? rp * 1.45 : 2 * rp;
  // zu klein: der Auftrag läuft über; zu groß: oben bleibt Luft
  const voll = stand == null ? 0 : Math.min(1, 1 / stand);
  const zuVoll = stand != null && stand < 1 - V_TOLERANZ;
  return (
    <svg viewBox={`0 0 ${BW} ${BH}`} className={"vp-svg" + (stand != null ? " gefuellt" : "")} role="img" aria-label={`${form.titel}: ${form.p1.name} ${zahl(p1, 1)} cm, ${form.p2.name} ${zahl(p2, 1)} cm`}>
      {/* Werkhalle: Fenster, Zahnrad und Tank hinter dem Band */}
      <g className="vp-halle-bild" aria-hidden="true">
        <path d={[40, 80, 120, 160, 200, 240].map((y) => `M0 ${y} H${BW}`).join(" ") + [34, 102, 170, 238, 306].map((x) => ` M${x} 0 V${BH - 36}`).join("")} className="kachel" />
        <g transform={`translate(${BW - 34} 112)`}><g className="zahnrad"><circle r={17} /><circle r={23} className="zaehne" /><circle r={6} className="nabe" /></g></g>
        <rect x={BW - 58} y={6} width={52} height={50} rx={12} className="tank" /><rect x={BW - 50} y={22} width={36} height={26} rx={5} className="tankfenster" />
        <path d={`M0 ${BH - 36} H${BW}`} className="boden" />
      </g>
      <g className="vp-fliess">
        <rect x={6} y={BH - 36} width={BW - 12} height={14} rx={7} />
        {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={20 + i * 27.3} cy={BH - 29} r={4} />)}
      </g>
      <g className="vp-rohr"><path d={`M${BW - 56} 16 H${cx + 10} V30`} /><rect x={cx + 2} y={28} width={16} height={7} rx={2} /></g>
      {stand != null && <rect key={"strahl" + stand + "-" + guss} className="vp-strahl" x={cx + 6} y={35} width={8} height={Math.max(8, oben - 30)} />}
      <g className={"vp-paketbild" + (weg ? " faehrt" : "")}>
      {koerper}
      <clipPath id="vp-umriss"><rect x={fx - 1} y={oben} width={fw + 2} height={unten - oben} /></clipPath>
      <clipPath id="vp-form">
        {art === "kegel" ? <path d={`M${links} ${grund} L${cx} ${grund - hp} L${rechts} ${grund} A${rp} ${ry} 0 0 1 ${links} ${grund}`} />
          : art === "eistuete" ? <path d={`M${links} ${grund - hp} A${rp} ${rp} 0 0 1 ${rechts} ${grund - hp} L${cx} ${grund} Z`} />
            : art === "pyramide" ? <path d={`M${fx} ${grund} L${fx + rp} ${grund} L${fx + rp * 1.45} ${grund - ry * 1.1} L${fx + fw / 2} ${grund - hp - ry * 0.55} Z`} />
              : art === "quader" ? <path d={`M${fx} ${grund - hp} L${fx + rp * 0.45} ${grund - hp - ry * 1.1} H${fx + fw} V${grund - ry * 1.1} L${fx + rp} ${grund} H${fx} Z`} />
                : <path d={`M${links} ${grund - hp}${art === "kapsel" ? ` A${rp} ${rp} 0 0 1 ${rechts} ${grund - hp}` : art === "silo" ? ` L${cx} ${grund - hp - rp} L${rechts} ${grund - hp}` : ` A${rp} ${ry} 0 0 1 ${rechts} ${grund - hp}`} L${rechts} ${grund} A${rp} ${ry} 0 0 1 ${links} ${grund} Z`} />}
      </clipPath>
      <g clipPath="url(#vp-form)">
        <rect className="vp-fuell" x={fx - 2} y={oben} width={fw + 4} height={unten - oben} style={{ transform: `scaleY(${voll})`, transformOrigin: `0 ${unten}px` }} />
      </g>
      </g>
      {zuVoll && !weg && (
        <g className="vp-ueber" aria-hidden="true">
          {[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={cx + (i % 2 ? 1 : -1) * (8 + i * 5)} cy={Math.max(40, grund - hp - dach)} r={4 + (i % 3)} style={{ animationDelay: `${0.6 + i * 0.12}s`, "--dx": `${(i % 2 ? 1 : -1) * (rp * 0.6)}px`, "--dy": `${hp + dach}px` } as CSSProperties} />)}
        </g>
      )}
      <g className="vp-massstab">
        <line x1={14} x2={14 + marke * s} y1={BH - 6} y2={BH - 6} />
        <line x1={14} x2={14} y1={BH - 11} y2={BH - 1} /><line x1={14 + marke * s} x2={14 + marke * s} y1={BH - 11} y2={BH - 1} />
        <text x={20 + marke * s} y={BH - 2}>{marke} cm</text>
      </g>
      {stand != null && <text className="vp-stand" x={8} y={20}>{zuVoll ? "läuft über!" : stand > 1 + V_TOLERANZ ? "zu viel Luft" : "passt!"}</text>}
    </svg>
  );
}

/** Maßstabsstrecke auf eine glatte Länge runden (1, 2, 5, 10 …) */
function nett(x: number): number {
  const e = Math.pow(10, Math.floor(Math.log10(Math.max(x, 0.1))));
  const m = x / e;
  return (m >= 5 ? 5 : m >= 2 ? 2 : 1) * e;
}
