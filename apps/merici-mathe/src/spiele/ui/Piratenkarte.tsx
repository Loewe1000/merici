// „Piratenkarte“ (Kl. 8, Kap. 5): Zwei Hinweise sind Gleichungen, der Schatz liegt auf beiden Linien. Das Kind wählt ein x,
// rechnet y und steckt den Pflock selbst ins Gitter. Zwei richtige Pflöcke spannen das Seil, falsche hängen schief.
// Wetten: ohne Seile direkt graben bringt dreifache Münzen. Nebelkarte: keine Seile, rechnen. Regeln: ../piraten.ts.
import { useRef, useState } from "react";
import { Coins, MapPin, Shovel } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { funken } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { RichText } from "../../ui/content/richText";
import { Auftrag, Knopfleiste, Rueckmeldung, RundenKopf, Tipp, leseZahl, useRunden, zufall, type Runden } from "./runden";
import { einsetzProbe, erzeugePiratenRunde, faelle, KARTE, MUENZEN, nebelKarten, PIRATEN_SPEZ, type Fall, type Gerade, type PiratenRunde } from "../piraten";
import { Beuteschluss, rang, useBeute } from "./beuteschluss";
import { InselGrund, Kompass, Loch, Muenze, Palme, Schiff, Truhe } from "./insel-kunst";
import "./piratenkarte.css";

const E = 48, RAND = 70, B = KARTE * E, W = B + 2 * RAND;
const px = (x: number) => RAND + x * E;
const py = (y: number) => RAND + (KARTE - y) * E;
const FARBE = ["pk-f0", "pk-f1"];
const zahlKurz = (n: number) => String(n).replace(".", ",").replace("-", "−");

function Linie({ g, klasse }: { g: Gerade; klasse: string }) {
  if (g.b === 0) { const x = g.c / g.a; return <line x1={px(x)} x2={px(x)} y1={py(-1)} y2={py(KARTE + 1)} pathLength={100} className={`pk-linie ${klasse}`} />; }
  const y = (x: number) => (g.c - g.a * x) / g.b;
  return <line x1={px(-1)} y1={py(y(-1))} x2={px(KARTE + 1)} y2={py(y(KARTE + 1))} pathLength={100} className={`pk-linie ${klasse}`} />;
}

const Pflock = ({ p, klasse }: { p: [number, number]; klasse: string }) => (
  <g transform={`translate(${px(p[0])} ${py(p[1])})`} aria-hidden="true">
    <g className={"pk-pflock " + klasse}><ellipse cy={16} rx={8} ry={3} className="ik-schatten" /><path d="M-4 0 H4 V12 L0 18 L-4 12Z" className="ik-holz" /><circle r={8} className="pk-pflock-kopf" /><circle r={2} className="pk-pflock-mitte" /></g>
  </g>
);

type P = [number, number];

function Runde({ runde, nebel, stufe, r, muenzen }: { runde: PiratenRunde; nebel: boolean; stufe: 1 | 2 | 3; r: Runden; muenzen: (n: number) => void }) {
  const [pfloecke, setPfloecke] = useState<[P[], P[]]>([[], []]);
  const [aktiv, setAktiv] = useState(0);
  const [schief, setSchief] = useState<{ p: P; i: number; n: number } | null>(null);
  const [wette, setWette] = useState(false);
  const [entschieden, setEntschieden] = useState(stufe < 3 || nebel);
  const [gx, setGx] = useState("");
  const [gy, setGy] = useState("");
  const [gefunden, setGefunden] = useState(false);
  const [loecher, setLoecher] = useState<P[]>([]);
  const [fertigSonder, setFertigSonder] = useState<Fall | null>(null);
  const fehlpfloecke = useRef(0);
  const svg = useRef<SVGSVGElement | null>(null);
  const sperre = r.wartet || r.vorbei;
  const spielt = entschieden && runde.fall === "eindeutig" && !gefunden;
  const gespannt = pfloecke.map((p) => p.length >= 2);
  const beide = gespannt[0] && gespannt[1];
  const darfStecken = spielt && !nebel && !wette && !beide;
  const unberuehrt = pfloecke[0].length + pfloecke[1].length === 0;

  const entscheide = (wahl: Fall) => {
    if (sperre || entschieden || fertigSonder) return;
    if (wahl === runde.fall) {
      if (wahl === "eindeutig") { setEntschieden(true); r.gut("Genau, die Steigungen sind verschieden. Die Linien kreuzen sich in einem Punkt."); return; }
      setFertigSonder(wahl);
      muenzen(MUENZEN.sonder);
      r.richtig(wahl === "keine"
        ? "Genau erkannt: gleiche Steigung, anderer Abschnitt. Die Seile zeigen es, die Linien sind parallel."
        : "Genau erkannt: Beide Gleichungen beschreiben dieselbe Linie. Der Schatz kann überall auf ihr liegen.");
      return;
    }
    r.falsch("Stelle beide Gleichungen nach y um. Vergleiche dann die Zahl vor x und die Zahl ohne x.");
  };

  /** Punkt aus den Feldern, falls er auf der Karte liegt */
  const m = ((): P | null => {
    const x = leseZahl(gx), y = leseZahl(gy);
    return x !== null && y !== null && x >= 0 && y >= 0 && x <= KARTE && y <= KARTE ? [x, y] : null;
  })();
  const leere = () => { setGx(""); setGy(""); };

  const stecken = () => {
    if (sperre || !darfStecken) return;
    if (!m) { r.info("Tippe auf einen Gitterpunkt der Karte oder schreibe x und y auf."); return; }
    const i = gespannt[aktiv] ? 1 - aktiv : aktiv;
    const probe = einsetzProbe(runde.hinweise[i].form, m[0], m[1]);
    leere();
    if (!probe.stimmt) {
      fehlpfloecke.current += 1;
      setSchief({ p: m, i, n: fehlpfloecke.current });
      klang("daneben");
      const text = `Der Pflock bei (${zahlKurz(m[0])}|${zahlKurz(m[1])}) hängt schief: Er liegt nicht auf Linie ${i + 1}. ${probe.rechnung}`;
      // der erste schiefe Pflock je Karte ist frei, danach kostet jeder ein Herz
      if (fehlpfloecke.current === 1) r.daneben(text);
      else r.falsch(text);
      return;
    }
    if (pfloecke[i].some((p) => p[0] === m[0] && p[1] === m[1])) { r.info("Da steckt schon ein Pflock. Nimm ein anderes x."); return; }
    setSchief(null);
    klang("plopp");
    const neu: [P[], P[]] = [pfloecke[0], pfloecke[1]];
    neu[i] = [...pfloecke[i], m];
    setPfloecke(neu);
    if (neu[i].length >= 2) {
      if (neu[1 - i].length < 2) setAktiv(1 - i);
      r.gut(`Das Seil zu Hinweis ${i + 1} ist gespannt.`);
    } else r.info(`Pflock ${neu[i].length} von 2 zu Hinweis ${i + 1} steckt fest.`);
  };

  const graben = () => {
    if (sperre || !spielt) return;
    if (!m) { r.info("Tippe auf einen Gitterpunkt der Karte oder schreibe x und y auf."); return; }
    const [x, y] = m;
    if (runde.schatz && x === runde.schatz[0] && y === runde.schatz[1]) {
      setGefunden(true);
      muenzen(wette ? MUENZEN.wette : nebel ? MUENZEN.nebel : MUENZEN.karte);
      klang("fanfare");
      if (svg.current) funken(svg.current, { anzahl: wette ? 40 : 22, weite: 170, farben: ["#f2c53d", "#ffe28a", "#c9922a"] });
      r.richtig(wette ? `Wette gewonnen! Schatz bei (${x}|${y}), ganz ohne Seile. Dreifache Münzen!`
        : nebel ? `Der Nebel reißt auf: Schatz bei (${x}|${y}). Deine Rechnung trifft beide Linien.`
        : `Schatz gefunden bei (${x}|${y}). Der Punkt erfüllt beide Gleichungen.`);
      return;
    }
    const e = runde.hinweise.map((h) => einsetzProbe(h.form, x, y));
    setLoecher((l) => [...l, m]);
    leere();
    const i = e[0].stimmt ? 1 : 0;
    let extra = "";
    if (wette) { setWette(false); muenzen(-MUENZEN.strafe); extra = ` Wette verloren, ${MUENZEN.strafe} Münzen weg.`; }
    r.falsch(`${e[0].stimmt || e[1].stimmt ? `Hinweis ${i === 0 ? 2 : 1} passt, aber Hinweis ${i + 1} nicht.` : `Hinweis ${i + 1} passt nicht.`} ${e[i].rechnung}${extra}`);
  };

  const tippKarte = (ev: React.MouseEvent<SVGSVGElement>) => {
    if (!spielt || sperre) return;
    const rect = ev.currentTarget.getBoundingClientRect();
    const x = Math.round((((ev.clientX - rect.left) / rect.width) * W - RAND) / E);
    const y = Math.round(KARTE - (((ev.clientY - rect.top) / rect.height) * W - RAND) / E);
    if (x < 0 || y < 0 || x > KARTE || y > KARTE) return;
    setGx(String(x));
    setGy(String(y));
    klang("plopp");
  };

  const auftrag = fertigSonder ? "Diese Karte ist gelöst."
    : gefunden ? "Gefunden! Gleich kommt die nächste Insel."
    : nebel ? "Nebelkarte! Hier halten keine Pflöcke. Rechne den Schnittpunkt aus und grabe."
    : !entschieden ? "Schau nur auf die Gleichungen: Wie viele Schatzplätze gibt es?"
    : wette ? "Die Wette läuft: Rechne den Schnittpunkt aus und grabe."
    : beide ? "Grabe, wo sich die Seile kreuzen."
    : "Wähle ein x, rechne y und stecke den Pflock auf die Karte.";
  const linie = (i: number) => gespannt[i] || fertigSonder !== null || (gefunden && !nebel);
  return (
    <div className="ik-layout pk">
      <div className="ik-oben">
        <Auftrag>{auftrag}</Auftrag>
        <Rueckmeldung r={r} />
      </div>
      <div className="ik-karte">
        <svg ref={svg} viewBox={`0 0 ${W} ${W}`} className="pk-svg" role="img" aria-label="Piratenkarte mit Koordinatensystem. Tippe auf einen Gitterpunkt, dann stecke dort einen Pflock oder grabe." onClick={tippKarte}>
          <defs><clipPath id="pk-clip"><rect x={px(0)} y={py(KARTE)} width={B} height={B} /></clipPath></defs>
          <InselGrund b={B} rand={RAND} />
          <Palme x={W - 28} y={72} s={1} spiegel /><Palme x={W - 20} y={W * 0.55} s={1} spiegel /><Palme x={26} y={W - 10} s={0.8} />
          <Kompass x={32} y={40} r={22} /><Schiff x={W / 2} y={44} />
          {Array.from({ length: KARTE + 1 }, (_, i) => (
            <g key={i}>
              <line x1={px(i)} x2={px(i)} y1={py(0)} y2={py(KARTE)} className={i === 0 ? "pk-achse-linie" : "pk-gitter"} />
              <line x1={px(0)} x2={px(KARTE)} y1={py(i)} y2={py(i)} className={i === 0 ? "pk-achse-linie" : "pk-gitter"} />
              <text x={px(i)} y={py(0) + 22} className="pk-achse">{i}</text>
              {i > 0 && <text x={px(0) - 14} y={py(i) + 6} className="pk-achse">{i}</text>}
            </g>
          ))}
          <text x={px(KARTE) + 16} y={py(0) + 6} className="pk-achse name">x</text><text x={px(0)} y={py(KARTE) - 12} className="pk-achse name">y</text>
          <g clipPath="url(#pk-clip)">
            {runde.hinweise.map((h, i) => linie(i) && <Linie key={i} g={h.gerade} klasse={FARBE[i] + (i === 1 ? " pk-gestrichelt" : "")} />)}
          </g>
          {pfloecke.map((ps, i) => ps.map((p, k) => <Pflock key={`${i}-${k}`} p={p} klasse={FARBE[i]} />))}
          {schief && <Pflock key={`schief-${schief.n}`} p={schief.p} klasse={FARBE[schief.i] + " pk-schief"} />}
          {nebel && (
            <g className={"pk-nebel" + (gefunden ? " weg" : "")} aria-hidden="true" clipPath="url(#pk-clip)">
              {[[2, 8, 110], [7, 7, 130], [4, 4.5, 120], [8.5, 2.5, 105], [2, 1.5, 100], [6, 1, 90], [9, 9, 80], [1, 5, 80]].map(([x, y, rr], i) => <ellipse key={i} cx={px(x)} cy={py(y)} rx={rr} ry={rr * 0.55} />)}
            </g>
          )}
          {loecher.map((p, i) => <Loch key={i} x={px(p[0])} y={py(p[1])} fund={i} />)}
          {spielt && m && (
            <g aria-hidden="true" className="pk-kreuz" transform={`translate(${px(m[0])} ${py(m[1])})`}>
              <path d="M-11 -11 L11 11 M-11 11 L11 -11" /><circle r={17} />
              <text y={-24} x={m[0] > KARTE - 1 ? -20 : m[0] < 1 ? 20 : 0}>({zahlKurz(m[0])}|{zahlKurz(m[1])})</text>
            </g>
          )}
          {gefunden && runde.schatz && <Truhe x={px(runde.schatz[0])} y={py(runde.schatz[1])} />}
        </svg>
      </div>

      <div className="ik-seite">
        <div className="pk-hinweise">
          {runde.hinweise.map((h, i) => {
            const waehlbar = darfStecken && !gespannt[i];
            const an = waehlbar && (aktiv === i || gespannt[1 - i]);
            return (
              <button key={i} type="button" className={"pk-hinweis " + FARBE[i] + (an ? " an" : "")} aria-pressed={an} disabled={!waehlbar} onClick={() => setAktiv(i)}>
                <span className="pk-text"><strong>Hinweis {i + 1}.</strong> <RichText text={h.text} /></span>
                {!nebel && entschieden && !fertigSonder && !wette && (
                  <span className="pk-punkte">
                    {gespannt[i] ? "Seil gespannt: " : an ? "Pflöcke dafür: " : "Pflöcke: "}
                    {pfloecke[i].length ? pfloecke[i].map((p) => `(${p[0]}|${p[1]})`).join(" ") : "0 von 2"}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {spielt && (
          <form className="pk-graben" onSubmit={(e) => { e.preventDefault(); if (darfStecken) stecken(); else graben(); }}>
            <label>x = <input inputMode="decimal" value={gx} onChange={(e) => setGx(e.target.value)} aria-label="x-Koordinate" /></label>
            <label>y = <input inputMode="decimal" value={gy} onChange={(e) => setGy(e.target.value)} aria-label="y-Koordinate" /></label>
            <span className="pk-knoepfe">
              {darfStecken && <button type="submit" className="button primary big" disabled={sperre || !m}><MapPin size={20} aria-hidden="true" /> Pflock</button>}
              <button type="button" className={"button big" + (darfStecken ? "" : " primary")} onClick={graben} disabled={sperre || !m}><Shovel size={20} aria-hidden="true" /> Graben</button>
            </span>
          </form>
        )}
        {spielt && !nebel && unberuehrt && (
          <button type="button" className={"button pk-wette" + (wette ? " an" : "")} aria-pressed={wette} disabled={sperre} onClick={() => setWette((w) => !w)}>
            <Coins size={20} aria-hidden="true" /> {wette ? `Wette läuft: ${MUENZEN.wette} Münzen. Doch lieber Seile?` : `Wetten: ohne Seile graben, ${MUENZEN.wette} statt ${MUENZEN.karte} Münzen`}
          </button>
        )}
        {!entschieden && !fertigSonder && (
          <Knopfleiste>
            <span className="pk-frage">Schatzplätze:</span>
            <button type="button" className="button" onClick={() => entscheide("eindeutig")} disabled={sperre}>Genau einen</button>
            <button type="button" className="button" onClick={() => entscheide("keine")} disabled={sperre}>Keinen</button>
            <button type="button" className="button" onClick={() => entscheide("unendlich")} disabled={sperre}>Unendlich viele</button>
          </Knopfleiste>
        )}
        {nebel && !gefunden && (
          <Tipp>{runde.hinweise[1].form.art === "steigung"
            ? "Am Schatz haben beide Hinweise dasselbe y. Setze die rechten Seiten gleich und löse nach x auf. Dann x in einen Hinweis einsetzen."
            : "Setze das y aus Hinweis 1 in Hinweis 2 ein. Dann bleibt nur noch x. Danach y ausrechnen."}</Tipp>
        )}
      </div>
    </div>
  );
}

export function Piratenkarte({ stufe, onFertig }: SoloProps) {
  const spez = PIRATEN_SPEZ[stufe];
  const beute = useBeute(onFertig);
  const r = useRunden({ runden: spez.runden, fehler: spez.fehler, onFertig: beute.fertig, pause: 3200 });
  const [beutel, setBeutel] = useState(0);
  const [runden] = useState(() => {
    const rnd = zufall();
    const f = faelle(stufe, rnd);
    const nebel = nebelKarten(f);
    return f.map((fall, i) => ({ runde: erzeugePiratenRunde(stufe, rnd, fall), nebel: nebel[i] }));
  });
  const k = runden[Math.min(r.runde, spez.runden - 1)];
  const hoechst = runden.reduce((s, x) => s + (x.runde.fall !== "eindeutig" ? MUENZEN.sonder : x.nebel ? MUENZEN.nebel : MUENZEN.wette), 0);
  return (
    <div className="pk-spiel">
      <RundenKopf r={r} extra={<span className="sm-runde pk-beutel" aria-label={`${beutel} Münzen`}><Muenze /> <b key={beutel}>{beutel}</b></span>} />
      <Runde key={r.runde} runde={k.runde} nebel={k.nebel} stufe={stufe} r={r} muenzen={(n) => setBeutel((v) => Math.max(0, v + n))} />
      {beute.ende && (
        <Beuteschluss spiel={`piraten-${stufe}`} wert={beutel} einheit="Münzen" titel={beute.ende.geschafft ? "Deine Schatzbeute" : "Das hast du gerettet"} onWeiter={beute.weiter}>
          <p>Dein Rang: <strong>{rang(beutel, hoechst, ["Schiffsjunge", "Steuermann", "Piratenkapitän"])}</strong> (höchstens {hoechst} Münzen)</p>
        </Beuteschluss>
      )}
    </div>
  );
}
