// „Piratenkarte“ (Kl. 8, Kap. 5): Zwei Hinweise sind Gleichungen, der Schatz liegt auf beiden Linien. Linien zeichnen lassen
// oder rechnen, dann graben (Karte antippen oder x und y eintippen). Regeln: ../piraten.ts.
import { useRef, useState } from "react";
import { Gem } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { RichText } from "../../ui/content/richText";
import { Auftrag, Knopfleiste, Rueckmeldung, RundenKopf, leseZahl, useRunden, zufall } from "./runden";
import { erzeugePiratenRunde, faelle, KARTE, liegtAuf, PIRATEN_SPEZ, stuetzpunkte, type Fall, type Gerade, type PiratenRunde } from "../piraten";
import "./piratenkarte.css";

const E = 48, RAND = 34, W = KARTE * E + 2 * RAND;
const px = (x: number) => RAND + x * E;
const py = (y: number) => RAND + (KARTE - y) * E;
const FARBE = ["pk-f0", "pk-f1"];

function Linie({ g, klasse }: { g: Gerade; klasse: string }) {
  // Gerade a·x + b·y = c, b ≠ 0 (nur y = …) oder senkrecht
  if (g.b === 0) { const x = g.c / g.a; return <line x1={px(x)} x2={px(x)} y1={py(-1)} y2={py(KARTE + 1)} className={`pk-linie ${klasse}`} />; }
  const y = (x: number) => (g.c - g.a * x) / g.b;
  return <line x1={px(-1)} y1={py(y(-1))} x2={px(KARTE + 1)} y2={py(y(KARTE + 1))} className={`pk-linie ${klasse}`} />;
}

function Runde({ runde, stufe, r }: { runde: PiratenRunde; stufe: 1 | 2 | 3; r: ReturnType<typeof useRunden> }) {
  const [gezeichnet, setGezeichnet] = useState<[boolean, boolean]>([false, false]);
  const [entschieden, setEntschieden] = useState(stufe < 3);
  const [gx, setGx] = useState("");
  const [gy, setGy] = useState("");
  const [gefunden, setGefunden] = useState(false);
  const [stuetz] = useState(() => runde.hinweise.map((h) => stuetzpunkte(h.gerade, Math.random)));
  const [tabFehler, setTabFehler] = useState<number[]>([0, 0]);
  const [werte, setWerte] = useState<string[][]>([["", ""], ["", ""]]);
  const [fertigSonder, setFertigSonder] = useState(false);
  const svg = useRef<SVGSVGElement | null>(null);
  /** Startpunkt des Fingers: ein Wisch (Scrollen) ist kein Tipp */
  const druck = useRef<[number, number] | null>(null);
  const sperre = r.wartet || r.vorbei;
  const kannGraben = entschieden && runde.fall === "eindeutig" && !gefunden;

  const entscheide = (wahl: Fall) => {
    if (sperre || entschieden || fertigSonder) return;
    if (!(gezeichnet[0] && gezeichnet[1])) return;
    if (wahl === runde.fall) {
      if (wahl === "eindeutig") { setEntschieden(true); r.gut("Genau, die Linien kreuzen sich in einem Punkt."); return; }
      setFertigSonder(true);
      r.richtig(wahl === "keine"
        ? "Genau. Die Linien sind parallel und treffen sich nie. Es gibt keinen Schatzplatz."
        : "Genau. Beide Hinweise beschreiben dieselbe Linie. Der Schatz kann an jedem Punkt dieser Linie liegen.");
      return;
    }
    r.falsch(runde.fall === "eindeutig"
      ? "Zeichne beide Linien und schau genau hin. Treffen sie sich?"
      : "Vergleiche die beiden Hinweise: Wie liegen die Linien zueinander, und haben sie gemeinsame Punkte?");
  };

  const pruefeTabelle = (i: number) => {
    const ys = werte[i].map((t) => leseZahl(t));
    if (ys.some((v) => v === null)) { r.info("Trage beide y-Werte als Zahlen ein."); return; }
    const falsch = stuetz[i].findIndex((p, k) => ys[k] !== p[1]);
    if (falsch >= 0) {
      const n = tabFehler[i] + 1;
      setTabFehler((t) => t.map((v, k) => (k === i ? n : v)));
      if (n >= 3) { r.falsch(`Bei x = ${stuetz[i][falsch][0]} stimmt y nicht, schon der ${n}. Versuch. Setze x = ${stuetz[i][falsch][0]} in die Gleichung von Hinweis ${i + 1} ein und rechne y sorgfältig aus.`); return; }
      r.info(`Bei x = ${stuetz[i][falsch][0]} stimmt y noch nicht. Rechne y aus.`);
      return;
    }
    setGezeichnet((g) => (i === 0 ? [true, g[1]] : [g[0], true]));
    r.gut(`Linie von Hinweis ${i + 1} gezeichnet.`);
  };

  const graben = (x: number, y: number) => {
    if (sperre || gefunden) return;
    if (!kannGraben) { r.info(entschieden ? "Auf dieser Karte gibt es nichts auszugraben." : "Entscheide zuerst, ob es einen Schatzplatz gibt."); return; }
    if (runde.schatz && x === runde.schatz[0] && y === runde.schatz[1]) {
      setGefunden(true);
      r.richtig(`Schatz gefunden bei (${x}|${y}). Der Punkt erfüllt beide Gleichungen.`);
    } else {
      const e = runde.hinweise.map((h) => liegtAuf(h.gerade, x, y));
      r.falsch(e[0] && !e[1] ? "Dein Punkt erfüllt Hinweis 1, aber nicht Hinweis 2. Der Schatz erfüllt beide."
        : !e[0] && e[1] ? "Dein Punkt erfüllt Hinweis 2, aber nicht Hinweis 1. Der Schatz erfüllt beide."
        : "Dein Punkt erfüllt keinen der beiden Hinweise. Setze x und y in die Gleichungen ein.");
    }
  };

  const tippKarte = (e: React.PointerEvent<SVGSVGElement>) => {
    const d = druck.current;
    druck.current = null;
    if (d && Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 12) return;
    const el = svg.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width * W - RAND) / E);
    const y = Math.round(KARTE - ((e.clientY - rect.top) / rect.height * W - RAND) / E);
    if (x < 0 || y < 0 || x > KARTE || y > KARTE) return;
    setGx(String(x));
    setGy(String(y));
  };

  const nimm = () => {
    const x = leseZahl(gx), y = leseZahl(gy);
    if (x === null || y === null) { r.info("Tippe die Karte an oder schreibe x und y als Zahlen auf."); return; }
    graben(x, y);
  };

  const mx = leseZahl(gx), my = leseZahl(gy);
  const beide = gezeichnet[0] && gezeichnet[1];
  const auftrag = entschieden
    ? beide ? "Finde den Punkt auf beiden Linien. Tippe ihn an oder gib x und y ein." : "Zeichne die Linien über die Wertetabellen oder rechne den Schatzpunkt aus. Dann grabe."
    : beide ? "Gibt es einen Schatzplatz?" : "Zeichne beide Linien über die Wertetabellen.";
  return (
    <div className="pk">
      <Auftrag>{auftrag}</Auftrag>
      <Rueckmeldung r={r} />
      <div className="pk-karte">
        <svg ref={svg} viewBox={`0 0 ${W} ${W}`} className="pk-svg" role="img" aria-label="Piratenkarte mit Koordinatensystem. Tippe auf einen Gitterpunkt, um dort zu graben." onPointerDown={(e) => { druck.current = [e.clientX, e.clientY]; }} onPointerUp={tippKarte}>
          <defs><clipPath id="pk-clip"><rect x={px(0)} y={py(KARTE)} width={KARTE * E} height={KARTE * E} /></clipPath></defs>
          <rect x={px(0)} y={py(KARTE)} width={KARTE * E} height={KARTE * E} className="pk-feld" />
          {Array.from({ length: KARTE + 1 }, (_, i) => (
            <g key={i}>
              <line x1={px(i)} x2={px(i)} y1={py(0)} y2={py(KARTE)} className={i === 0 ? "pk-achse-linie" : "pk-gitter"} />
              <line x1={px(0)} x2={px(KARTE)} y1={py(i)} y2={py(i)} className={i === 0 ? "pk-achse-linie" : "pk-gitter"} />
              <text x={px(i)} y={W - 10} className="pk-achse">{i}</text>
              <text x={14} y={py(i) + 5} className="pk-achse">{i}</text>
            </g>
          ))}
          <g clipPath="url(#pk-clip)">{runde.hinweise.map((h, i) => gezeichnet[i] && <Linie key={i} g={h.gerade} klasse={FARBE[i] + (i === 1 ? " pk-gestrichelt" : "")} />)}</g>
          {mx !== null && my !== null && mx >= 0 && my >= 0 && mx <= KARTE && my <= KARTE && !gefunden && (
            <g aria-hidden="true"><line x1={px(mx) - 9} x2={px(mx) + 9} y1={py(my) - 9} y2={py(my) + 9} className="pk-kreuz" /><line x1={px(mx) - 9} x2={px(mx) + 9} y1={py(my) + 9} y2={py(my) - 9} className="pk-kreuz" /></g>
          )}
          {gefunden && runde.schatz && <g transform={`translate(${px(runde.schatz[0]) - 14} ${py(runde.schatz[1]) - 14})`}><Gem size={28} className="pk-schatz" aria-label="Schatz" /></g>}
        </svg>
      </div>

      <div className="pk-hinweise">
        {runde.hinweise.map((h, i) => (
          <div key={i} className={"pk-hinweis " + FARBE[i]}>
            <p className="pk-text"><strong>Hinweis {i + 1}.</strong> Der Schatz liegt auf der Linie <RichText text={h.text} /></p>
            {!gezeichnet[i] && (
              <div className="pk-tabelle">
                {stuetz[i].map((p, k) => (
                  <label key={k}>x = {p[0]}, y = <input inputMode="decimal" value={werte[i][k]} onChange={(e) => setWerte((w) => w.map((z, zi) => (zi === i ? z.map((t, ti) => (ti === k ? e.target.value : t)) : z)))} aria-label={`y-Wert zu x gleich ${p[0]} bei Hinweis ${i + 1}`} /></label>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {runde.hinweise.some((_, i) => !gezeichnet[i]) && (
        <Knopfleiste>
          {runde.hinweise.map((_, i) => !gezeichnet[i] && <button key={i} type="button" className="button primary" onClick={() => pruefeTabelle(i)} disabled={sperre}>Linie {i + 1} prüfen und zeichnen</button>)}
        </Knopfleiste>
      )}
      {kannGraben && (
        <form className="pk-graben" onSubmit={(e) => { e.preventDefault(); nimm(); }}>
          <label>x = <input inputMode="decimal" value={gx} onChange={(e) => setGx(e.target.value)} aria-label="x-Koordinate" /></label>
          <label>y = <input inputMode="decimal" value={gy} onChange={(e) => setGy(e.target.value)} aria-label="y-Koordinate" /></label>
          <Knopfleiste>
            <button type="submit" className="button primary" disabled={sperre || gx.trim() === "" || gy.trim() === ""}>Graben</button>
          </Knopfleiste>
        </form>
      )}
      {!entschieden && !fertigSonder && (
        <Knopfleiste>
          <button type="button" className="button" onClick={() => entscheide("eindeutig")} disabled={sperre || !(gezeichnet[0] && gezeichnet[1])}>Genau einen</button>
          <button type="button" className="button" onClick={() => entscheide("keine")} disabled={sperre || !(gezeichnet[0] && gezeichnet[1])}>Keinen</button>
          <button type="button" className="button" onClick={() => entscheide("unendlich")} disabled={sperre || !(gezeichnet[0] && gezeichnet[1])}>Unendlich viele</button>
        </Knopfleiste>
      )}
    </div>
  );
}

export function Piratenkarte({ stufe, onFertig }: SoloProps) {
  const spez = PIRATEN_SPEZ[stufe];
  const r = useRunden({ runden: spez.runden, fehler: spez.fehler, onFertig, pause: 2200 });
  const [runden] = useState(() => {
    const rnd = zufall();
    return faelle(stufe, rnd).map((f) => erzeugePiratenRunde(stufe, rnd, f));
  });
  return (
    <div className="pk-spiel">
      <RundenKopf r={r} />
      <Runde key={r.runde} runde={runden[Math.min(r.runde, spez.runden - 1)]} stufe={stufe} r={r} />
    </div>
  );
}
