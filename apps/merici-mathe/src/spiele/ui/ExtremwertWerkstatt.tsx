// Extremwert-Werkstatt (Kl. 11 · Kap. 5; Spiel-ID „extremwert-werkstatt“), Oberfläche. Logik: ../extremwert-werkstatt.ts.
// Pro Runde drei Schritte: (1) Zielfunktion aus vier Karten wählen, (2) Stelle mit A′ = 0 eintippen, (3) Stufe 3: Randbedingung
// beachten. Danach Graph, Ableitung mit den Zahlen der Aufgabe und ein Regler nur zur Anschauung. Kein Ziehen nötig.
import { useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { RichText } from "../../ui/content/richText";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, leseZahl, useRunden, zahl, zufall, type Runden } from "./runden";
import { A, FEHLER, RUNDEN, baueRunden, optimum, randFall, urteilKarte, urteilRand, urteilStelle, type DRunde, type Stufe } from "../extremwert-werkstatt";
import "./extremwert-werkstatt.css";

// ---------- Zeichnungen ----------

const W = 320, H = 240;

function Skizze({ runde, x, offen }: { runde: DRunde; x: number; offen: boolean }) {
  // offen: erst nach der Kartenwahl stehen die abhängigen Längen da, sonst verrät das Bild die Zielfunktion
  const p = runde.p;
  if (runde.szenario === "gehege" || runde.szenario === "trenn" || runde.szenario === "ecke") {
    const k = runde.c;
    const s = Math.min(270 / p, 180 / (p / k));
    const b = x * s, l = (p - k * x) * s;
    const x0 = (W - l) / 2, y0 = 40;
    const rest = offen ? `${p} − ${k === 1 ? "" : k}x` : "?";
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="dd-svg" role="img" aria-label={`Gehege, Seitenlänge x gleich ${zahl(x, 1)} m`}>
        <rect x={10} y={y0 - 14} width={W - 20} height={14} className="dd-wand" />
        <text x={W / 2} y={y0 - 3} textAnchor="middle" className="dd-wandtext">Hauswand</text>
        {runde.szenario === "ecke" && <rect x={x0 - 14} y={y0 - 14} width={14} height={H - y0} className="dd-wand" />}
        <rect x={x0} y={y0} width={Math.max(l, 1)} height={Math.max(b, 1)} className="dd-koerper" />
        {runde.szenario === "trenn" && <line x1={x0 + l / 2} x2={x0 + l / 2} y1={y0} y2={y0 + b} className="dd-koerper" />}
        {runde.szenario === "ecke"
          ? <text x={x0 + l + 6} y={y0 + b / 2 + 5} className="dd-mass">x</text>
          : <text x={x0 - 6} y={y0 + b / 2 + 5} textAnchor="end" className="dd-mass">x</text>}
        <text x={x0 + l / 2} y={y0 + b + 18} textAnchor="middle" className="dd-mass">{rest}</text>
      </svg>
    );
  }
  if (runde.szenario === "bahn") {
    const s = Math.min(280 / (p / 2), 200 / (p / Math.PI));
    const gerade = Math.max(0, p / 2 - Math.PI * x) * s, rr = x * s;
    const x0 = (W - gerade) / 2, y0 = H / 2 - rr;
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="dd-svg" role="img" aria-label={`Laufbahn mit Spielfeld, Radius ${zahl(x, 1)} m`}>
        <path d={`M${x0} ${y0} h${gerade} a${rr} ${rr} 0 0 1 0 ${2 * rr} h${-gerade} a${rr} ${rr} 0 0 1 0 ${-2 * rr} Z`} className="dd-bahn" />
        <rect x={x0} y={y0} width={Math.max(gerade, 1)} height={Math.max(2 * rr, 1)} className="dd-koerper" />
        <line x1={x0} x2={x0} y1={y0 + rr} y2={y0 + 2 * rr} className="dd-achse" />
        <text x={x0 + 6} y={y0 + 1.5 * rr + 5} className="dd-mass">r</text>
        <text x={W / 2} y={y0 - 6} textAnchor="middle" className="dd-mass">{offen ? "a" : "?"}</text>
      </svg>
    );
  }
  if (runde.szenario === "giebel") {
    const s = Math.min(270 / (p / 3), 190 / (p / 2));
    const h = Math.max(0, (p - 3 * x) / 2) * s, b = x * s;
    const x0 = (W - b) / 2, basis = 222, top = basis - h;
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="dd-svg" role="img" aria-label={`Fenster mit Dreieck, Breite ${zahl(x, 2)} m`}>
        <path d={`M${x0} ${basis} L${x0} ${top} L${W / 2} ${top - (b * Math.sqrt(3)) / 2} L${x0 + b} ${top} L${x0 + b} ${basis} Z`} className="dd-koerper" />
        <text x={W / 2} y={basis + 16} textAnchor="middle" className="dd-mass">x</text>
        <text x={x0 + b + 6} y={(top + basis) / 2 + 5} className="dd-mass">{offen ? "h" : "?"}</text>
      </svg>
    );
  }
  if (runde.szenario === "fenster") {
    const rMax = p / (2 + Math.PI);
    const s = Math.min(270 / (2 * rMax), 190 / (p / 2));
    const h = Math.max(0, (p - 2 * x - Math.PI * x) / 2);
    const cx = W / 2, basis = 222;
    const top = basis - h * s;
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="dd-svg" role="img" aria-label={`Norman-Fenster mit Radius ${zahl(x, 2)} m`}>
        <path d={`M${cx - x * s} ${basis} L${cx - x * s} ${top} A${x * s} ${x * s} 0 0 1 ${cx + x * s} ${top} L${cx + x * s} ${basis} Z`} className="dd-koerper" />
        <text x={cx} y={top + 4} textAnchor="middle" className="dd-mass">r</text>
        <text x={cx + x * s + 6} y={(top + basis) / 2 + 5} className="dd-mass">h</text>
      </svg>
    );
  }
  const sq = Math.sqrt(p);
  const s = Math.min(270 / (2 * sq), 190 / p);
  const cx = W / 2, basis = 222;
  let d = "";
  for (let i = 0; i <= 60; i++) { const u = -sq + (2 * sq * i) / 60; d += (i ? "L" : "M") + (cx + u * s).toFixed(1) + " " + (basis - (p - u * u) * s).toFixed(1); }
  const hoch = (p - x * x) * s;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="dd-svg" role="img" aria-label={`Rechteck unter der Parabel bei x gleich ${zahl(x, 2)}`}>
      <line x1={10} x2={W - 10} y1={basis} y2={basis} className="dd-achse" />
      <rect x={cx - x * s} y={basis - hoch} width={2 * x * s} height={Math.max(hoch, 1)} className="dd-koerper" />
      <path d={d} className="dd-kurve" />
      <text x={cx + x * s + 5} y={basis + 16} className="dd-mass">x</text>
    </svg>
  );
}

function Verlauf({ runde, x }: { runde: DRunde; x: number }) {
  const B = 360, Ho = 200, l = 46, rr = 14, t = 14, b = 32;
  const n = 160;
  const xs = Array.from({ length: n + 1 }, (_, i) => (runde.xEnde * i) / n);
  const ymax = Math.max(...xs.map((v) => A(runde, v))) * 1.12;
  const px = (v: number) => l + (v / runde.xEnde) * (B - l - rr);
  const py = (v: number) => t + (1 - Math.max(0, v) / ymax) * (Ho - t - b);
  const d = xs.map((v, i) => (i ? "L" : "M") + px(v).toFixed(1) + " " + py(A(runde, v)).toFixed(1)).join(" ");
  const opt = optimum(runde);
  return (
    <svg viewBox={`0 0 ${B} ${Ho}`} className="dd-verlauf" role="img" aria-label="Graph der Zielfunktion">
      <rect x={l} y={t} width={B - l - rr} height={Ho - t - b} className="dd-feld" />
      {runde.xmax !== null && <rect x={px(runde.xmax)} y={t} width={B - rr - px(runde.xmax)} height={Ho - t - b} className="dd-sperre" />}
      <path d={d} className="dd-kurve" />
      <line x1={px(opt)} x2={px(opt)} y1={t} y2={Ho - b} className="dd-min-linie" />
      <circle cx={px(opt)} cy={py(A(runde, opt))} r={6} className="dd-min" />
      <circle cx={px(x)} cy={py(A(runde, x))} r={5} className="dd-dein" />
      <text x={px(opt)} y={Ho - 16} textAnchor="middle" className="dd-tick">{zahl(Math.round(opt * 100) / 100)}</text>
      <text x={l - 6} y={py(A(runde, opt)) + 4} textAnchor="end" className="dd-tick">{zahl(Math.round(A(runde, opt) * 10) / 10)}</text>
      <text x={(l + B - rr) / 2} y={Ho - 2} textAnchor="middle" className="dd-tick">{runde.v}</text>
    </svg>
  );
}

// ---------- Eine Runde ----------

type Schritt = "karte" | "stelle" | "rand" | "fertig";

function Werkstatt({ runde, r }: { runde: DRunde; r: Runden }) {
  const [schritt, setSchritt] = useState<Schritt>("karte");
  const [gewaehlt, setGewaehlt] = useState<number | null>(null);
  const [fehlStelle, setFehlStelle] = useState(0);
  const [text, setText] = useState("");
  const [probe, setProbe] = useState(runde.xStern);
  const aus = r.wartet || r.vorbei;
  const v = runde.v;
  const opt = optimum(runde);

  const wahl = (i: number) => {
    if (aus || schritt !== "karte") return;
    const u = urteilKarte(runde.karten[i]);
    if (u.ok) { setGewaehlt(i); setSchritt("stelle"); r.gut(u.text); }
    else r.falsch(u.text);
  };
  const abgeben = () => {
    if (aus) return;
    const x = leseZahl(text);
    if (x === null) { r.info("Tippe eine Zahl ein, zum Beispiel 4 oder 2,5."); return; }
    if (schritt === "stelle") {
      const u = urteilStelle(runde, x, fehlStelle);
      if (!u.ok) { setFehlStelle((n) => n + 1); r.falsch(u.text); return; }
      setText("");
      if (runde.xmax !== null) { setSchritt("rand"); r.gut("Richtig, hier ist $A'$ null. Aber die Aufgabe hat eine Randbedingung."); }
      else { setSchritt("fertig"); setProbe(runde.xStern); r.gut("Richtig."); }
    } else if (schritt === "rand") {
      const u = urteilRand(runde, x);
      if (!u.ok) { r.falsch(u.text); return; }
      setSchritt("fertig"); setProbe(opt); r.gut("Richtig.");
    }
  };
  const weiter = () => {
    const a = Math.round(A(runde, opt) * 100) / 100;
    r.richtig(`Geschafft. Die größte Fläche ist $${zahl(a, 2).replace(",", "{,}")}$.`);
  };

  const gross = Math.round(A(runde, opt) * 100) / 100;
  return (
    <div className="dd">
      <RundenKopf r={r} />
      <Auftrag
        angaben={<><RichText text={runde.aufgabe} />{(runde.stufe === 2 && schritt === "stelle") || schritt === "rand" ? " Runde bei Bedarf auf zwei Nachkommastellen." : ""}</>}
        kennzahl={<>Schritt <strong>{schritt === "karte" ? 1 : schritt === "stelle" ? 2 : schritt === "rand" ? 3 : (runde.xmax !== null ? 3 : 2)}</strong> von {runde.xmax !== null ? 3 : 2}</>}
      >
        {schritt === "karte" ? "Wähle die Zielfunktion der Fläche."
          : schritt === "fertig" ? "So sieht die Lösung aus."
            : <RichText text={schritt === "stelle"
              ? `Für welches $${v}$ ist $A'(${v}) = 0$?`
              : `Wie groß ist die größte Fläche? Erlaubt ist $0 < ${v} \\le ${zahl(runde.xmax ?? 0).replace(",", "{,}")}$.`} />}
      </Auftrag>
      <Rueckmeldung r={r} />
      <div className="dd-bereich">
        <div className="dd-bild"><Skizze runde={runde} offen={schritt !== "karte"} x={schritt === "fertig" ? probe : runde.xStern * 0.6} /></div>
        <div className="dd-steuer">
          {schritt === "karte" && (
            <div className="dd-karten" role="group" aria-label="Zielfunktion wählen">
              {runde.karten.map((k, i) => (
                <button key={i} type="button" className="button dd-karte" disabled={aus} onClick={() => wahl(i)}><RichText text={`$${k.tex}$`} /></button>
              ))}
            </div>
          )}
          {gewaehlt !== null && <div className="dd-ziel"><RichText text={`$${runde.zielTex}$`} /></div>}

          {(schritt === "stelle" || schritt === "rand") && (
            <div className="sm-eingabe">
              <RichText text={schritt === "rand" ? "$A =$" : `$${v} =$`} />
              <input id="dd-x" type="text" inputMode="decimal" autoComplete="off" value={text} disabled={aus} aria-label={schritt === "rand" ? "größte Fläche" : `Wert für ${v}`}
                onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") abgeben(); }} />
            </div>
          )}
        </div>
      </div>

      {schritt === "fertig" && (
        <div className="dd-aufdeckung">
          <Verlauf runde={runde} x={probe} />
          <div className="dd-text">
            <RichText text={`$${runde.ableitungTex}$`} />
            <p><RichText text={`Aus $A'(${v}) = 0$ folgt $${runde.sternTex}$${runde.szenario === "parabel" ? " (nur die positive Lösung)" : ""}.`} /></p>
            {randFall(runde) && <p><RichText text={`Diese Stelle liegt außerhalb von $0 < x \\le ${zahl(runde.xmax ?? 0).replace(",", "{,}")}$. Auf dem erlaubten Stück steigt $A$ bis zum Rand, die größte Fläche ist $A(${zahl(runde.xmax ?? 0).replace(",", "{,}")}) = ${zahl(gross, 2).replace(",", "{,}")}$.`} /></p>}
            {!randFall(runde) && runde.xmax !== null && <p><RichText text="Die Stelle liegt im erlaubten Bereich. Dort ist $A$ am größten, der Rand ist kleiner." /></p>}
            <label className="dd-probe">
              <span>{v} verschieben (nur zur Anschauung)</span>
              <input type="range" className="dd-regler" min={0} max={runde.xEnde} step={runde.xEnde / 200} value={probe} aria-label={`${v} verschieben`} onChange={(e) => setProbe(Number(e.target.value))} />
            </label>
            <p className="dd-flaeche">Fläche bei {v} = {zahl(Math.round(probe * 100) / 100)}: <b>{zahl(Math.round(A(runde, probe) * 100) / 100)}</b></p>
          </div>
        </div>
      )}
      {schritt !== "karte" && (
        <Knopfleiste>
          {schritt === "fertig"
            ? <button type="button" className="button primary" disabled={aus} onClick={weiter}>Weiter <ArrowRight size={20} aria-hidden="true" /></button>
            : <button type="button" className="button primary" disabled={aus} onClick={abgeben}>Prüfen</button>}
        </Knopfleiste>
      )}
    </div>
  );
}

export function ExtremwertWerkstatt({ stufe, onFertig }: SoloProps) {
  const runden = useMemo(() => baueRunden(stufe as Stufe, RUNDEN, zufall()), [stufe]);
  const r = useRunden({ runden: RUNDEN, fehler: FEHLER[stufe as Stufe], onFertig, pause: 2200 });
  return <Werkstatt key={r.runde} runde={runden[Math.min(r.runde, RUNDEN - 1)]} r={r} />;
}
