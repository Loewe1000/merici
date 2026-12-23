// Brett für die „Dreiecks-Landnahme“ (Kl. 8, Kap. 2): Drei Gitterpunkte antippen, den Flächeninhalt eintippen, Land nehmen.
// Regeln und App-Gegner: ../landnahme.ts. Bedienung ohne Ziehen, Tippziele groß genug für das iPad.
import { useEffect, useRef, useState } from "react";
import { useGefuehl } from "@schule/kern/src/ui/spiele/gefuehl/kontext";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { wenigBewegung } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import type { Partie } from "@schule/kern/src/ui/spiele/partie";
import { SCHATZ_WERT, flaecheVon, genommen, regelverstoss, schliesstEin, ueberlappt, wertung, type LandSchritt, type LandStand, type LandZug, type Pt, type Tri } from "../landnahme";
import { tippen } from "@schule/kern/src/ui/spiele/tippen";
import { Knopfleiste, Tipp, leseZahl, zahl } from "./runden";
import { Rennen, Tastenfeld, gross } from "./zug-buehne";
import "./landnahme.css";

const ABSTAND = 66;
const RAND = 56;

/** Wie sich die Fläche rechnen lässt: Zeilen mit Worten und Zahlen und die Rechnung zum Ergebnis.
 *  `offen`: nur der Ansatz, jedes Ergebnis bleibt ein Fragezeichen (das Dreieck kann noch genommen werden). */
export function flaechenWeg(t: Tri, offen = false): { teile: string[]; rechnung: string } {
  const f = flaecheVon(t);
  const erg = (x: number) => (offen ? "?" : zahl(x));
  for (const waag of [true, false]) {
    for (let i = 0; i < 3; i++) {
      const a = t[i], b = t[(i + 1) % 3], c = t[(i + 2) % 3];
      const k = waag ? 1 : 0;
      if (a[k] === b[k]) {
        const g = Math.abs(a[1 - k] - b[1 - k]), h = Math.abs(c[k] - a[k]);
        return { teile: [`Grundseite ${g}, Höhe ${h}`], rechnung: `${g} · ${h} : 2 = ${erg(f)}` };
      }
    }
  }
  const xs = t.map((p) => p[0]), ys = t.map((p) => p[1]);
  const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
  // jede schiefe Seite schneidet außen ein rechtwinkliges Dreieck ab; liegt eine Ecke innen, bleibt noch ein Rechteck
  const ecken = t.map((p, i) => { const q = t[(i + 1) % 3]; return [Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1])]; });
  const flaechen = ecken.map(([a, b]) => (a * b) / 2);
  const rest = w * h - f - flaechen.reduce((x, y) => x + y, 0);
  if (rest > 0) flaechen.push(rest);
  // solange offen, stehen nur die Ansätze da: mit Zwischenergebnissen wäre die letzte Zeile schon halb gerechnet
  return {
    teile: [
      "Zeichne ein Rechteck um das Dreieck.",
      `${w} · ${h} = ${erg(w * h)}`,
      "Außen liegen rechtwinklige Dreiecke.",
      ...ecken.map(([a, b]) => `${a} · ${b} : 2 = ${erg((a * b) / 2)}`),
      ...(rest > 0 ? [offen ? "Außen bleibt noch ein Rechteck. Zähle seine Kästchen." : `Außen bleibt noch ein Rechteck mit ${zahl(rest)} Kästchen.`] : []),
    ],
    rechnung: offen ? "Zieh alle Stücke außen vom großen Rechteck ab." : `${w * h} − ${flaechen.map((x) => zahl(x)).join(" − ")} = ${zahl(f)}`,
  };
}

/** zählt sichtbar in halben Kästchen bis zum neuen Stand hoch */
function useHochzaehlen(ziel: number) {
  const [wert, setWert] = useState(ziel);
  useEffect(() => {
    if (wert === ziel) return;
    if (wenigBewegung() || ziel < wert) { setWert(ziel); return; }
    const t = setTimeout(() => setWert(Math.min(ziel, wert + 0.5)), 110);
    return () => clearTimeout(t);
  }, [wert, ziel]);
  return wert;
}

export function LandnahmeBrett({ partie }: { partie: Partie<LandStand, LandZug> }) {
  const { stand, sitz, amZug, sieger, gegner } = partie;
  const n = stand.n;
  const breite = 2 * RAND + n * ABSTAND;
  const px = (x: number) => RAND + x * ABSTAND;
  const py = (y: number) => RAND + (n - y) * ABSTAND;
  const [wahl, setWahl] = useState<Pt[]>([]);
  const [eingabe, setEingabe] = useState("");
  const [meldung, setMeldung] = useState<string | null>(null);
  const [sendet, setSendet] = useState(false);
  const { melde } = useGefuehl();
  const ichDran = amZug === sitz && sieger === null && !sendet;
  const andererSitz = sitz === 0 ? 1 : 0;
  const letzter: LandSchritt | undefined = stand.verlauf[stand.verlauf.length - 1];

  // der eigene verfallene Zug bleibt stehen (Dreieck und Rechnung), bis man selbst wieder zieht
  const meiner = [...stand.verlauf].reverse().find((z) => z.sitz === sitz);
  const fehlzug = meiner && !meiner.richtig ? meiner : null;
  const meine = genommen(stand, sitz).sort((a, b) => a - b);

  const gewaehlt = (x: number, y: number) => wahl.findIndex((p) => p[0] === x && p[1] === y);
  const tippe = (x: number, y: number) => {
    if (sieger !== null || sendet) return;
    if (amZug !== sitz) return;
    setMeldung(null);
    const i = gewaehlt(x, y);
    if (i >= 0) { setWahl(wahl.filter((_, k) => k !== i)); return; }
    setWahl(wahl.length >= 3 ? [[x, y]] : [...wahl, [x, y]]);
  };

  const preview: Tri | null = wahl.length === 3 ? (wahl as Tri) : null;
  const verstoss = preview ? regelverstoss(stand, preview) : null;
  const imBlick = preview && !verstoss ? stand.schaetze.filter((s) => s.sitz === null && schliesstEin(preview, s.x, s.y)).length : 0;
  // die Beute des letzten richtigen Zugs steht groß über der Insel
  const fund = letzter?.richtig ? letzter : null;

  const nehmen = async () => {
    if (!preview || !ichDran) return;
    if (verstoss) { setMeldung(verstoss); return; }
    const f = leseZahl(eingabe);
    if (f === null) { setMeldung("Tippe den Flächeninhalt als Zahl ein, zum Beispiel 7,5."); return; }
    const stimmt = Math.abs(f - flaecheVon(preview)) < 1e-9;
    setSendet(true);
    const fehler = await partie.zug({ punkte: wahl, flaeche: f });
    setSendet(false);
    setMeldung(fehler);
    if (!fehler) { setWahl([]); setEingabe(""); melde(stimmt ? "richtig" : "falsch"); }
    else melde("daneben");
  };
  // Flagge in den Boden: Ton bei jedem neuen Stück Land
  const stuecke = useRef(stand.dreiecke.length);
  const [neuAb] = useState(stand.dreiecke.length);
  useEffect(() => {
    if (stand.dreiecke.length <= stuecke.current) { stuecke.current = stand.dreiecke.length; return; }
    stuecke.current = stand.dreiecke.length;
    klang("plopp");
    const t = setTimeout(() => klang("treffer"), 700);
    return () => clearTimeout(t);
  }, [stand.dreiecke.length]);
  const punkteIch = useHochzaehlen(wertung(stand, sitz));
  const punkteAndere = useHochzaehlen(wertung(stand, andererSitz));
  // das eigene verfallene Dreieck kann noch genommen werden: dann bleibt das Ergebnis offen
  const nochFrei = !!fehlzug && sieger === null && !regelverstoss(stand, fehlzug.tri) && !genommen(stand, sitz).includes(fehlzug.flaeche);

  const verfallen = (z: LandSchritt | undefined) => !z || z.richtig ? ""
    : `${z.sitz === sitz ? "Dein Zug" : gegner === "die App" ? "Der Zug der App" : `Der Zug von ${gegner}`} verfällt, ${zahl(z.eingabe)} war ${z.eingabe > z.flaeche ? "zu groß" : "zu klein"}. `;
  // Die letzten beiden Züge: Der eigene verfallene Zug bleibt auch nach dem Zug des Gegners stehen
  const letzterText = stand.verlauf.slice(-2).map(verfallen).join("");
  const gleichstand = wertung(stand, 0) === wertung(stand, 1) ? " Bei Gleichstand gewinnt, wer nicht angefangen hat." : "";
  const gegnerSetztAus = letzter?.sitz === sitz && amZug === sitz && sieger === null ? `${gross(gegner)} hat kein passendes Dreieck mehr und setzt aus. ` : "";
  const status: { art: string; text: string } = sieger !== null
    ? (sieger === sitz ? { art: "gut", text: `Gewonnen! ${zahl(wertung(stand, sitz))} zu ${zahl(wertung(stand, andererSitz))} Punkte.${gleichstand}` } : { art: "info", text: `${gross(gegner)} hat gewonnen. ${zahl(wertung(stand, andererSitz))} zu ${zahl(wertung(stand, sitz))} Punkte.${gleichstand}` })
    : amZug !== sitz ? { art: "info", text: `${letzter?.sitz === sitz ? verfallen(letzter) : ""}${gross(gegner)} ist dran …` }
      : meldung ? { art: "falsch", text: meldung }
        : verstoss ? { art: "falsch", text: verstoss }
          : preview ? { art: "dran", text: `${imBlick ? "Da liegt ein Schatz drin! " : ""}Tippe die Fläche des Dreiecks in Kästchen ein.` }
            : { art: "dran", text: `${letzterText}${gegnerSetztAus}Du bist dran. Tippe drei Gitterpunkte an.` };

  return (
    <div className="ln">
      <p className={"spiel-status " + status.art} role="status" aria-live="polite">{status.text}</p>
      <div className="ln-punkte">
        <Rennen ich={punkteIch} andere={punkteAndere} ziel={stand.ziel} zeige={(x) => zahl(x)} nameAndere={gross(gegner)} />
        <p className="ln-ziel">Wer zuerst {stand.ziel} Punkte hat, gewinnt. Kästchen zählen 1, Schätze {SCHATZ_WERT}.{stand.serie[sitz] > 0 && sieger === null ? ` Deine Serie: ${stand.serie[sitz]}.` : ""}{stand.bonus[sitz] > 0 ? ` Du startest mit ${zahl(stand.bonus[sitz])}.` : ""}{stand.bonus[andererSitz] > 0 ? ` ${gross(gegner)} startet mit ${zahl(stand.bonus[andererSitz])}.` : ""}</p>
      </div>
      <div className="ln-gitter">
        <svg viewBox={`0 0 ${breite} ${breite}`} role="group" aria-label={`Insel mit ${n} mal ${n} Kästchen`}>
          <Insel b={breite} />
          <rect x={px(0)} y={py(n)} width={n * ABSTAND} height={n * ABSTAND} className="wiese" />
          {Array.from({ length: n + 1 }, (_, i) => (
            <g key={i}>
              <line x1={px(0)} x2={px(n)} y1={py(i)} y2={py(i)} className="linie" />
              <line x1={px(i)} x2={px(i)} y1={py(0)} y2={py(n)} className="linie" />
              <text x={px(i)} y={py(0) + 34} className="achse">{i}</text>
              <text x={px(0) - 30} y={py(i) + 5} className="achse">{i}</text>
            </g>
          ))}
          {stand.dreiecke.map((d, i) => {
            const mx = (d.tri[0][0] + d.tri[1][0] + d.tri[2][0]) / 3, my = (d.tri[0][1] + d.tri[1][1] + d.tri[2][1]) / 3;
            const art = d.sitz === sitz ? "ich" : "andere";
            return (
              <g key={i} className={"ln-stueck" + (i === stand.dreiecke.length - 1 ? " neu" : "")}>
                <polygon points={d.tri.map((p) => `${px(p[0])},${py(p[1])}`).join(" ")} className={"land " + art} />
                {i >= neuAb && i === stand.dreiecke.length - 1 && <Fuellung key={i} tri={d.tri} art={art} px={px} py={py} />}
                <g transform={`translate(${px(mx)} ${py(my)})`} className={"ln-fahne " + art}>
                  <g>
                    <line x1={-9} y1={6} x2={-9} y2={-30} />
                    <path d={d.sitz === sitz ? "M-9 -30 L12 -23 L-9 -15Z" : "M-9 -30 H11 L5 -22.500 L11 -15 H-9Z"} />
                  </g>
                </g>
                <text x={px(mx) + 3} y={py(my) + 17} className="flaeche">{zahl(d.flaeche)}</text>
              </g>
            );
          })}
          {stand.schaetze.map((s) => {
            const im = !!preview && !verstoss && s.sitz === null && schliesstEin(preview, s.x, s.y);
            return (
              <g key={`${s.x}-${s.y}`} transform={`translate(${px(s.x + 0.5)} ${py(s.y + 0.5)})`} className={"ln-schatz" + (s.sitz !== null ? " weg " + (s.sitz === sitz ? "ich" : "andere") : im ? " im" : "")}>
                <g>
                  <circle r={25} className="glanz" />
                  <path d={s.sitz !== null ? "M-17 -6 L-14 -21 H14 L17 -6Z" : "M-17 -2 q0 -16 17 -16 t17 16z"} className="deckel" />
                  <rect x={-17} y={-3} width={34} height={20} rx={3} className="kiste" />
                  <rect x={-3.5} y={-5} width={7} height={10} rx={2} className="schloss" />
                  <text y={s.sitz !== null ? -1 : 31} className="wert">+{SCHATZ_WERT}</text>
                </g>
              </g>
            );
          })}
          {!preview && fehlzug && sieger === null && <g className="ln-fehl"><polygon points={fehlzug.tri.map((p) => `${px(p[0])},${py(p[1])}`).join(" ")} className="vorschau falsch" /><Hilfslinien tri={fehlzug.tri} px={px} py={py} /></g>}
          {preview && <polygon points={preview.map((p) => `${px(p[0])},${py(p[1])}`).join(" ")} className={"vorschau" + (verstoss ? " falsch" : "")} />}
          {Array.from({ length: (n + 1) * (n + 1) }, (_, k) => {
            const x = k % (n + 1), y = Math.floor(k / (n + 1));
            const i = gewaehlt(x, y);
            return (
              <g key={k} className={"stelle" + (ichDran ? " frei" : "")} {...tippen(() => tippe(x, y))} role="button" tabIndex={ichDran ? 0 : -1}
                aria-label={`Punkt (${x}|${y})${i >= 0 ? ", gewählt" : ""}`}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tippe(x, y); } }}>
                <circle cx={px(x)} cy={py(y)} r={ABSTAND * 0.46} className="treffer" />
                <circle cx={px(x)} cy={py(y)} r={i >= 0 ? 11 : 5} className={i >= 0 ? "gewaehlt" : "leer"} />
              </g>
            );
          })}
        </svg>
        {fund && stand.dreiecke.length > neuAb && (
          <div key={stand.dreiecke.length} className={"ln-beute " + (fund.sitz === sitz ? "ich" : "andere")} aria-hidden="true">
            <b>{fund.sitz === sitz ? "Du" : gross(gegner)}: +{zahl(fund.flaeche)}</b>
            {!!fund.schatz && <b className="schatz">Schatz +{fund.schatz * SCHATZ_WERT}</b>}
            {!!fund.serie && <b className="serie">Serie +{fund.serie}</b>}
          </div>
        )}
      </div>
      <form className="ln-eingabe" onSubmit={(e) => { e.preventDefault(); void nehmen(); }}>
        <Tastenfeld komma wert={eingabe} setze={setEingabe} aus={!ichDran || !preview || !!verstoss} beschriftung="Fläche in Kästchen" platzhalter="Fläche, z. B. 7,5" onEnter={() => void nehmen()} />
        <Knopfleiste>
          <button type="button" className="button" onClick={() => { setWahl([]); setEingabe(""); setMeldung(null); }} disabled={!ichDran || wahl.length === 0}>Punkte löschen</button>
          <button type="submit" className="button primary" disabled={!ichDran || !preview || !!verstoss || eingabe.trim() === ""}>Land nehmen</button>
        </Knopfleiste>
      </form>
      {meine.length > 0 && <p className="ln-groessen">Deine Größen: {meine.map((x) => zahl(x)).join("; ")}. Jede geht nur einmal.</p>}
      {fehlzug && (
        <div className="ln-letzter">
          <p className="gross">Dein verfallenes Dreieck</p>
          {flaechenWeg(fehlzug.tri, nochFrei).teile.map((z, i) => <p key={i}>{z}</p>)}
          <p className="gross">{flaechenWeg(fehlzug.tri, nochFrei).rechnung}</p>
          {nochFrei && <p>Rechne es aus. Dieses Dreieck kannst du noch nehmen.</p>}
        </div>
      )}
      {letzter && letzter !== fehlzug && letzter.richtig && (
        <Tipp titel="Rechenweg des letzten Zugs">
          {flaechenWeg(letzter.tri).teile.map((z, i) => <p key={i}>{z}</p>)}
          <p>{flaechenWeg(letzter.tri).rechnung}</p>
        </Tipp>
      )}
    </div>
  );
}

/** Eroberung: die Kästchen des neuen Stücks leuchten nacheinander auf, von unten links her */
function Fuellung({ tri, art, px, py }: { tri: Tri; art: "ich" | "andere"; px: (x: number) => number; py: (y: number) => number }) {
  const id = `ln-clip-${tri.flat().join("-")}`;
  const xs = tri.map((p) => p[0]), ys = tri.map((p) => p[1]);
  const felder: [number, number][] = [];
  for (let y = Math.min(...ys); y < Math.max(...ys); y++) for (let x = Math.min(...xs); x < Math.max(...xs); x++) if (ueberlappt(tri, [[x, y], [x + 1, y], [x, y + 1]]) || ueberlappt(tri, [[x + 1, y + 1], [x + 1, y], [x, y + 1]])) felder.push([x, y]);
  felder.sort((a, b) => a[0] + a[1] - b[0] - b[1]);
  return (
    <g className={"ln-fuellung " + art} aria-hidden="true">
      <clipPath id={id}><polygon points={tri.map((p) => `${px(p[0])},${py(p[1])}`).join(" ")} /></clipPath>
      <g clipPath={`url(#${id})`}>
        {felder.map(([x, y], i) => <rect key={`${x}-${y}`} x={px(x) + 2} y={py(y + 1) + 2} width={ABSTAND - 4} height={ABSTAND - 4} rx={8} style={{ animationDelay: `${0.25 + i * Math.min(0.13, 1.2 / felder.length)}s` }} />)}
      </g>
    </g>
  );
}

/** Insel im Meer mit Palmen, die das Gitter umgibt (reine Kulisse) */
function Insel({ b }: { b: number }) {
  return (
    <g aria-hidden="true">
      <rect width={b} height={b} rx={24} className="meer" />
      <path d={`M ${b * 0.5} 8 C ${b * 0.86} 2 ${b - 4} ${b * 0.14} ${b - 8} ${b * 0.5} C ${b - 2} ${b * 0.88} ${b * 0.82} ${b - 6} ${b * 0.5} ${b - 9} C ${b * 0.12} ${b - 2} 6 ${b * 0.84} 9 ${b * 0.5} C 2 ${b * 0.12} ${b * 0.16} 10 ${b * 0.5} 8Z`} className="strand" />
      <Palme x={22} y={34} /><Palme x={b - 24} y={b - 22} />
    </g>
  );
}

function Palme({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} className="palme">
      <path d="M2 14 Q -3 0 0 -12" className="stamm" />
      {[-150, -100, -45, 5, 180].map((w) => <path key={w} transform={`translate(0 -12) rotate(${w})`} d="M0 0 Q 11 -8 22 0 Q 11 -1 0 0Z" className="blatt" />)}
    </g>
  );
}

/** Beim verfallenen Zug: Grundseite und Höhe bzw. das umgebende Rechteck direkt auf der Karte */
function Hilfslinien({ tri, px, py }: { tri: Tri; px: (x: number) => number; py: (y: number) => number }) {
  for (let i = 0; i < 3; i++) {
    const a = tri[i], b = tri[(i + 1) % 3], c = tri[(i + 2) % 3];
    for (const k of [1, 0] as const) {
      if (a[k] !== b[k]) continue;
      const fuss: Pt = k === 1 ? [c[0], a[1]] : [a[0], c[1]];
      const g = Math.abs(a[1 - k] - b[1 - k]), h = Math.abs(c[k] - a[k]);
      const mitte = (p: Pt, q: Pt) => [(px(p[0]) + px(q[0])) / 2, (py(p[1]) + py(q[1])) / 2];
      const [gx, gy] = mitte(a, b), [hx, hy] = mitte(c, fuss);
      return (
        <g className="ln-hilfe">
          <line x1={px(a[0])} y1={py(a[1])} x2={px(b[0])} y2={py(b[1])} className="grund" />
          <line x1={px(a[0])} y1={py(a[1])} x2={px(fuss[0])} y2={py(fuss[1])} className="hoehe" />
          <line x1={px(c[0])} y1={py(c[1])} x2={px(fuss[0])} y2={py(fuss[1])} className="hoehe" />
          <text x={gx} y={gy + (k === 1 ? 22 : 0)}>g = {g}</text>
          <text x={hx + (k === 1 ? 24 : 0)} y={hy + (k === 1 ? 0 : -8)}>h = {h}</text>
        </g>
      );
    }
  }
  const xs = tri.map((p) => p[0]), ys = tri.map((p) => p[1]);
  return (
    <g className="ln-hilfe">
      <rect x={px(Math.min(...xs))} y={py(Math.max(...ys))} width={px(Math.max(...xs)) - px(Math.min(...xs))} height={py(Math.min(...ys)) - py(Math.max(...ys))} className="hoehe" />
    </g>
  );
}
