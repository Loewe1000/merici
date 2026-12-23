// Extremwert-Werkstatt als Schachtelfabrik (Kl. 11 · Kap. 5), Oberfläche. Logik: ../extremwert-werkstatt.ts.
// Karton mit Eckschnitten, die Schachtel klappt hoch und füllt sich mit Kugeln; Probeschnitte sammeln Punkte im Diagramm,
// der Meisterschnitt kommt aus V′(x) = 0. Kein Ziehen nötig.
import { useEffect, useMemo, useState } from "react";
import { Minus, Plus, Scissors } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { wenigBewegung } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import { RichText } from "../../ui/content/richText";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, leseZahl, useRunden, zahl, zufall, type Runden } from "./runden";
import {
  FEHLER, PROBEN, RUNDEN, V, baueRunden, konkurrenz, optimum, randFall, urteilKarte, urteilRand, urteilStelle, type DRunde, type Stufe,
} from "../extremwert-werkstatt";
import "./extremwert-werkstatt.css";

const cm = (x: number) => zahl(Math.round(x * 100) / 100);
const ganzV = (x: number) => zahl(Math.round(x));

// ---------- Zeichnungen ----------

/** Der Karton von oben: die vier Ecken (Abfall) und die Faltlinien */
function Zuschnitt({ r, x }: { r: DRunde; x: number }) {
  const s = Math.min(220 / r.a, 170 / r.b);
  const w = r.a * s, h = r.b * s, x0 = (260 - w) / 2, y0 = 24 + (170 - h) / 2, q = x * s;
  return (
    <svg viewBox="0 0 260 214" className="dd-svg" role="img" aria-label={`Karton ${r.a} mal ${r.b} Zentimeter mit Eckschnitten der Seite ${cm(x)}`}>
      <rect x={x0} y={y0} width={w} height={h} className="dd-karton" />
      {[[x0, y0], [x0 + w - q, y0], [x0, y0 + h - q], [x0 + w - q, y0 + h - q]].map(([cx, cy], i) => <rect key={i} x={cx} y={cy} width={q} height={q} className="dd-abfall" />)}
      <rect x={x0 + q} y={y0 + q} width={Math.max(0, w - 2 * q)} height={Math.max(0, h - 2 * q)} className="dd-falz" />
      <text x={130} y={y0 - 8} textAnchor="middle" className="dd-mass">{r.a} cm</text>
      <text x={x0 - 6} y={y0 + h / 2} textAnchor="middle" className="dd-mass" transform={`rotate(-90 ${x0 - 6} ${y0 + h / 2})`}>{r.b} cm</text>
      {x > 0 && <text x={x0 + q / 2} y={y0 + h + 16} textAnchor="middle" className="dd-mass">x</text>}
    </svg>
  );
}

/** Klappt von 0 (flach) nach 1 (fertig), sobald sich der Schnitt ändert */
function useFalten(x: number): number {
  const [t, setT] = useState(1);
  useEffect(() => {
    if (x <= 0 || wenigBewegung()) { setT(1); return; }
    let raf = 0;
    const start = performance.now();
    const schritt = (jetzt: number) => {
      const u = Math.min(1, (jetzt - start) / 1100);
      setT(u);
      if (u < 1) raf = requestAnimationFrame(schritt);
    };
    setT(0);
    raf = requestAnimationFrame(schritt);
    return () => cancelAnimationFrame(raf);
  }, [x]);
  return t;
}

/** Die Schachtel schräg von oben: erst klappen die Seiten hoch, dann fallen die Kugeln hinein (mehr Volumen, mehr Kugeln) */
function Schachtel({ r, x, gold }: { r: DRunde; x: number; gold: boolean }) {
  const t = useFalten(x);
  const klapp = Math.min(1, t / 0.6), fuell = Math.max(0, (t - 0.55) / 0.45);
  const L = r.a - 2 * x, B = r.b - 2 * x;
  const s = Math.min(240 / ((r.a + r.b) * 0.866), 170 / ((r.a + r.b) * 0.5));
  const c = Math.cos(Math.PI / 6);
  const P = (u: number, v: number, w: number) => `${(130 + (u - v - (L - B) / 2) * c * s).toFixed(1)},${(120 + (u + v - (L + B) / 2) * 0.5 * s - w * s).toFixed(1)}`;
  const poly = (...p: string[]) => p.join(" ");
  const winkel = klapp * (Math.PI / 2);
  const aus = x * Math.cos(winkel), hoch = x * Math.sin(winkel);
  const hinten = [
    poly(P(0, 0, 0), P(L, 0, 0), P(L, -aus, hoch), P(0, -aus, hoch)),
    poly(P(0, 0, 0), P(0, B, 0), P(-aus, B, hoch), P(-aus, 0, hoch)),
  ];
  const vorn = [
    poly(P(0, B, 0), P(L, B, 0), P(L, B + aus, hoch), P(0, B + aus, hoch)),
    poly(P(L, 0, 0), P(L, B, 0), P(L + aus, B, hoch), P(L + aus, 0, hoch)),
  ];
  // Kugeln im Gitter, Anzahl im Verhältnis zum besten Volumen
  const anzahl = x > 0 ? Math.round((V(r, x) / V(r, r.xStern)) * 48) : 0;
  const sicht = Math.round(anzahl * fuell);
  const nL = Math.max(1, Math.round(Math.sqrt((12 * L) / B))), nB = Math.max(1, Math.round(12 / nL));
  const lagen = Math.ceil(anzahl / (nL * nB));
  const rad = Math.max(2.5, Math.min(L / nL, B / nB) * 0.42 * s);
  return (
    <svg viewBox="0 0 260 214" className="dd-svg" role="img" aria-label={x > 0 ? `Schachtel mit ${ganzV(V(r, x))} Kubikzentimetern` : "Flacher Karton, noch kein Schnitt"}>
      <polygon points={poly(P(0, 0, 0), P(L, 0, 0), P(L, B, 0), P(0, B, 0))} className="dd-boden" />
      {hinten.map((p, i) => <polygon key={i} points={p} className="dd-wand innen" />)}
      {Array.from({ length: sicht }, (_, i) => {
        const lage = Math.floor(i / (nL * nB)), k = i % (nL * nB);
        const u = ((k % nL) + 0.5) * (L / nL), v = (Math.floor(k / nL) + 0.5) * (B / nB);
        const [px, py] = P(u, v, ((lage + 0.5) * x) / Math.max(1, lagen)).split(",");
        return <circle key={i} cx={px} cy={py} r={rad} className={"dd-kugel" + (gold ? " gold" : i % 3 === 0 ? " zwei" : "")} />;
      })}
      {vorn.map((p, i) => <polygon key={i} points={p} className="dd-wand vorn" />)}
    </svg>
  );
}

function Verlauf({ r, proben, meister }: { r: DRunde; proben: number[]; meister: boolean }) {
  const B = 300, H = 214, l = 44, rr = 12, t = 26, b = 30;
  const ymax = V(r, r.xStern) * 1.15;
  const px = (v: number) => l + (v / r.xEnde) * (B - l - rr);
  const py = (v: number) => t + (1 - Math.max(0, v) / ymax) * (H - t - b);
  const d = Array.from({ length: 121 }, (_, i) => (r.xEnde * i) / 120).map((v, i) => (i ? "L" : "M") + px(v).toFixed(1) + " " + py(V(r, v)).toFixed(1)).join(" ");
  const ticks = Array.from({ length: Math.floor(r.xEnde) + 1 }, (_, i) => i).filter((i) => r.xEnde <= 8 || i % 2 === 0);
  const k = konkurrenz(r);
  return (
    <svg viewBox={`0 0 ${B} ${H}`} className="dd-svg" role="img" aria-label="Diagramm: Volumen über der Schnitttiefe x">
      <rect x={l} y={t} width={B - l - rr} height={H - t - b} className="dd-feld" />
      {r.xmax !== null && <rect x={px(r.xmax)} y={t} width={B - rr - px(r.xmax)} height={H - t - b} className="dd-sperre" />}
      {ticks.map((i) => <text key={i} x={px(i)} y={H - 14} textAnchor="middle" className="dd-tick">{i}</text>)}
      <text x={B - rr} y={H - 2} textAnchor="end" className="dd-tick">x in cm</text>
      <text x={4} y={14} className="dd-tick">V in cm³</text>
      <line x1={l} x2={B - rr} y1={py(k)} y2={py(k)} className="dd-gegner" />
      <text x={B - rr - 3} y={py(k) - 4} textAnchor="end" className="dd-tick">Konkurrenz {ganzV(k)}</text>
      {meister && <path d={d} className="dd-kurve" />}
      {proben.map((x, i) => (
        <g key={i} className="dd-probe-punkt">
          <circle cx={px(x)} cy={py(V(r, x))} r={6} />
          <text x={px(x)} y={py(V(r, x)) + 19} textAnchor="middle">{ganzV(V(r, x))}</text>
        </g>
      ))}
      {meister && <g className="dd-medaille" transform={`translate(${px(optimum(r))} ${py(V(r, optimum(r)))})`}><circle r={9} /><text y={4} textAnchor="middle">★</text></g>}
    </svg>
  );
}

// ---------- Eine Runde ----------

type Schritt = "karte" | "probe" | "stelle" | "rand" | "fertig";

function Werkbank({ runde, r, medaillen, onMedaille }: { runde: DRunde; r: Runden; medaillen: number; onMedaille: () => void }) {
  const [schritt, setSchritt] = useState<Schritt>("karte");
  // Stufe 3: Probeschnitte bleiben unter dem Stanzenlimit, sonst wäre die Frage am Rand schon beantwortet
  const grenze = runde.xmax !== null ? runde.xmax - 0.5 : runde.xEnde - 0.5;
  const [probe, setProbe] = useState(() => Math.min(1, Math.max(0.5, Math.floor(grenze * 2) / 2)));
  const [proben, setProben] = useState<number[]>([]);
  const [fehlStelle, setFehlStelle] = useState(0);
  const [text, setText] = useState("");
  const aus = r.wartet || r.vorbei;
  const opt = optimum(runde);
  const schrittweite = 0.5;
  const maxProbe = Math.max(schrittweite, Math.floor(grenze / schrittweite) * schrittweite);
  // während der Frage nach dem größten Volumen bleiben die Probevolumen verdeckt
  const verdeckt = schritt === "rand";
  const gezeigt = schritt === "fertig" ? opt : proben.length && !verdeckt ? proben[proben.length - 1] : 0;
  const bester = proben.length ? Math.max(...proben.map((x) => V(runde, x))) : 0;

  const wahl = (i: number) => {
    if (aus || schritt !== "karte") return;
    const u = urteilKarte(runde.karten[i]);
    if (u.ok) { setSchritt("probe"); r.gut(`Richtig. Mache bis zu ${PROBEN} Probeschnitte, dann berechne den Meisterschnitt.`); }
    else r.falsch(u.text);
  };
  const schneiden = () => {
    if (aus || proben.length >= PROBEN) return;
    if (proben.includes(probe)) { r.info("Diesen Schnitt hast du schon probiert."); return; }
    klang("plopp");
    const neu = [...proben, probe];
    setProben(neu);
    r.info(`$x = ${cm(probe).replace(",", "{,}")}$ cm fasst ${ganzV(V(runde, probe))} cm³.${V(runde, probe) > konkurrenz(runde) ? " Schon mehr als die Konkurrenz. Aber das Beste ist es vielleicht noch nicht." : ""}`);
  };
  const abgeben = () => {
    if (aus) return;
    const x = leseZahl(text);
    if (x === null) { r.info("Tippe eine Zahl ein, zum Beispiel 4 oder 2,5."); return; }
    const fertig = () => {
      setSchritt("fertig");
      onMedaille();
      klang("fanfare");
    };
    if (schritt === "stelle") {
      const u = urteilStelle(runde, x, fehlStelle);
      if (!u.ok) { setFehlStelle((n) => n + 1); r.falsch(u.text); return; }
      setText("");
      if (runde.xmax !== null) { setSchritt("rand"); r.gut("Richtig, hier ist $V'$ null. Aber denke an die Stanze."); }
      else { fertig(); r.gut(`Meisterschnitt! ${ganzV(V(runde, opt))} cm³. Die Konkurrenz schafft nur ${ganzV(konkurrenz(runde))} cm³.`); }
    } else if (schritt === "rand") {
      const u = urteilRand(runde, x);
      if (!u.ok) { r.falsch(u.text); return; }
      fertig();
      r.gut(randFall(runde)
        ? `Richtig! Bis zum tiefsten Schnitt wächst $V$, deshalb liegt das Beste am Rand: ${ganzV(V(runde, opt))} cm³.`
        : `Richtig! Die Stelle liegt im erlaubten Bereich, dort passt am meisten hinein: ${ganzV(V(runde, opt))} cm³.`);
    }
  };

  const satz = schritt === "karte" ? "Wähle die Zielfunktion für das Volumen."
    : schritt === "probe" ? `Probiere Schnitte aus. Verpacke mehr als die Konkurrenz!`
      : schritt === "stelle" ? "Meisterschnitt: Für welches $x$ ist $V'(x) = 0$?"
        : schritt === "rand" ? `Die Stanze schneidet höchstens ${cm(runde.xmax ?? 0)} cm tief. Wie groß ist das größte Volumen, das sie schafft?`
          : "Goldmarke! So sieht die beste Schachtel aus.";

  return (
    <div className="dd">
      <RundenKopf r={r} />
      <Auftrag
        angaben={<>Aus einem Karton, {runde.a} cm mal {runde.b} cm, wird an jeder Ecke ein Quadrat mit Seite x ausgeschnitten.</>}
        kennzahl={<>Goldmarken <strong>{"★".repeat(medaillen) || "0"}</strong></>}
      ><RichText text={satz} /></Auftrag>
      <Rueckmeldung r={r} />
      <div className="dd-bank">
        <figure><Zuschnitt r={runde} x={schritt === "probe" ? probe : gezeigt || runde.b * 0.18} /><figcaption>Zuschnitt</figcaption></figure>
        <figure><Schachtel key={schritt === "fertig" ? "g" : "p"} r={runde} x={gezeigt} gold={schritt === "fertig"} /><figcaption>{gezeigt > 0 ? `Schachtel bei x = ${cm(gezeigt)}: ${ganzV(V(runde, gezeigt))} cm³` : verdeckt ? "Jetzt rechnest du" : "Noch nicht geschnitten"}</figcaption></figure>
        <figure><Verlauf r={runde} proben={verdeckt ? [] : proben} meister={schritt === "fertig"} /><figcaption>{verdeckt ? "Probevolumen verdeckt" : proben.length ? `Bester Probeschnitt: ${ganzV(bester)} cm³` : "Deine Probeschnitte"}</figcaption></figure>
      </div>

      {schritt === "karte" && (
        <div className="dd-karten" role="group" aria-label="Zielfunktion wählen">
          {runde.karten.map((k, i) => (
            <button key={i} type="button" className="button dd-karte" disabled={aus} onClick={() => wahl(i)}><RichText text={`$${k.tex}$`} /></button>
          ))}
        </div>
      )}
      {schritt !== "karte" && <div className="dd-ziel"><RichText text={`$${runde.zielTex}$`} />{schritt === "fertig" && <RichText text={`$${runde.ableitungTex}$`} />}</div>}

      {schritt === "probe" && (
        <Knopfleiste>
          <span className="dd-stepper">
            <button type="button" className="button dd-pm" disabled={aus || probe <= schrittweite} aria-label="Schnitt kleiner" onClick={() => setProbe(probe - schrittweite)}><Minus size={22} aria-hidden="true" /></button>
            <output>x = {cm(probe)} cm</output>
            <button type="button" className="button dd-pm" disabled={aus || probe >= maxProbe} aria-label="Schnitt größer" onClick={() => setProbe(probe + schrittweite)}><Plus size={22} aria-hidden="true" /></button>
          </span>
          <button type="button" className="button" disabled={aus || proben.length >= PROBEN} onClick={schneiden}><Scissors size={18} aria-hidden="true" /> Probeschnitt ({PROBEN - proben.length})</button>
          <button type="button" className="button primary" disabled={aus} onClick={() => { setSchritt("stelle"); r.info("Jetzt wird gerechnet: Ableiten, null setzen, lösen. Gib bei Bedarf zwei Nachkommastellen an."); }}>Zum Meisterschnitt</button>
        </Knopfleiste>
      )}
      {(schritt === "stelle" || schritt === "rand") && (
        <Knopfleiste>
          <label className="dd-eingabe">
            <RichText text={schritt === "rand" ? "$V =$" : "$x =$"} />
            <input id="dd-x" type="text" inputMode="decimal" autoComplete="off" value={text} disabled={aus} aria-label={schritt === "rand" ? "größtes Volumen" : "Schnitt x"}
              onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") abgeben(); }} />
            <span>{schritt === "rand" ? "cm³" : "cm"}</span>
          </label>
          <button type="button" className="button primary" disabled={aus} onClick={abgeben}>Schneiden</button>
        </Knopfleiste>
      )}
      {schritt === "fertig" && (
        <Knopfleiste>
          <button type="button" className="button primary" disabled={aus} onClick={() => r.richtig("Ausgeliefert!")}>Nächster Auftrag</button>
        </Knopfleiste>
      )}
    </div>
  );
}

export function ExtremwertWerkstatt({ stufe, onFertig }: SoloProps) {
  const runden = useMemo(() => baueRunden(stufe as Stufe, RUNDEN, zufall()), [stufe]);
  const r = useRunden({ runden: RUNDEN, fehler: FEHLER[stufe as Stufe], onFertig, pause: 700 });
  const [medaillen, setMedaillen] = useState(0);
  return <Werkbank key={r.runde} runde={runden[Math.min(r.runde, RUNDEN - 1)]} r={r} medaillen={medaillen} onMedaille={() => setMedaillen((n) => n + 1)} />;
}
