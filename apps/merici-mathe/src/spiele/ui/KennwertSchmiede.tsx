// Kennwert-Schmiede (Kl. 11 · Kap. 1), Oberfläche. Logik: ../kennwert-schmiede.ts. Das Kind wählt einen Punkt (antippen)
// und schiebt ihn mit −5, −1, +1, +5 oder tippt eine Stelle auf dem Strahl an. Rechts zeigen Kennwerte live, was noch fehlt.
// Ist alles erfüllt, ist der Auftrag geschafft. Kein Ziehen nötig, alle Knöpfe mindestens 44 px.
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, RotateCcw } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { funken } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import { RichText } from "../../ui/content/richText";
import { Auftrag as AuftragKarte, Knopfleiste, RundenKopf, Rueckmeldung, Tipp, mischen, useRunden, zahl, zufall, type Runden } from "./runden";
import { GLUT, KENNWERT_TEXT, PRUEFUNGEN, RUNDEN, VORHERSAGE, baueAuftraege, kennwerte, pruefe, richtung, wertText, type Auftrag, type Pruefung, type Stufe } from "../kennwert-schmiede";
import "./kennwert-schmiede.css";

const B = 640;
const RAND = { l: 24, r: 24 };
const SPUR = 40; // Höhe je gestapeltem Punkt
const R = 18;

const buchstabe = (i: number) => String.fromCharCode(65 + i);

const WERKSTUECKE = ["Hufeisen", "Schlüssel", "Schwert"];
const KUNDEN = [
  { auftrag: "Reiterin Ida wartet auf ein Hufeisen.", dank: "Ida beschlägt ihr Pferd und reitet los." },
  { auftrag: "Torwächter Bruno hat seinen Schlüssel verloren.", dank: "Bruno schließt das Stadttor auf." },
  { auftrag: "Ritterin Mara bestellt ein Schwert.", dank: "Mara hebt das Schwert und lacht." },
];
const FORM = [
  "M12 34 V18 a12 12 0 0 1 24 0 V34 h-7 V19 a5 5 0 0 0 -10 0 V34 Z",
  "M15 6 a10 10 0 1 0 .1 0 Z M15 12 a4 4 0 1 1 -.1 0 Z M23 17 L42 36 l-4 4 -4 -4 -3 3 -4 -4 3 -3 -11 -11 Z",
  "M38 4 l6 0 0 6 -22 24 4 4 -4 4 -5 -5 -7 7 -4 -4 7 -7 -5 -5 4 -4 4 4 Z",
];

const FLAMME = "M0 0 q-16 -14 -6 -34 q4 10 10 10 q-6 -20 8 -36 q0 18 12 30 q10 14 0 30 z";
type Stueck = { nr: number; sterne: number };

/** Schmiede: Das Feuer wächst und das Werkstück glüht heller mit jedem erfüllten Kennwert, jeder neue Haken ist ein Hammerschlag.
 *  Fertige Stücke hängen mit ihren Sternen an der Wand. */
function Esse({ nr, gluehen, fertig, regal, glut }: { nr: number; gluehen: boolean[]; fertig: boolean; regal: (Stueck | undefined)[]; glut: number }) {
  const an = gluehen.filter(Boolean).length;
  const hitze = fertig ? 1 : an / gluehen.length;
  /** Feuer: wird mit jedem Zug (oder jeder Prüfung) kleiner */
  const feuer = fertig ? 1 : glut;
  // Hammerschlag immer dann, wenn ein Kennwert neu dazukommt
  const [schlag, setSchlag] = useState(0);
  const vorher = useRef(an);
  useEffect(() => {
    if (an > vorher.current) { setSchlag((s) => s + 1); klang("plopp"); }
    vorher.current = an;
  }, [an]);
  return (
    <svg viewBox="0 0 440 200" className={"ks-esse" + (fertig ? " fertig" : "")} role="img" aria-label={fertig ? `${WERKSTUECKE[nr]} geschmiedet` : `${an} von ${gluehen.length} Kennwerten erfüllt`}>
      <rect width={440} height={200} className="wand" />
      {[0, 1, 2, 3, 4, 5].map((z) => <path key={z} d={`M0 ${z * 30 + 20} H440 ` + Array.from({ length: 8 }, (_, k) => `M${k * 60 + (z % 2) * 30} ${z * 30 - 10} v30`).join(" ")} className="fuge" />)}
      {/* Wandbretter: ein Platz je Auftrag */}
      {regal.map((st, k) => (
        <g key={k} transform={`translate(${236 + k * 66} 8)`}>
          <rect width={60} height={66} rx={7} className={"brett" + (st ? " voll" : "")} />
          {st ? <><g transform="translate(6 4)"><path d={FORM[st.nr]} fillRule="evenodd" className="fertiges" /></g><text x={30} y={59} textAnchor="middle" className="sterne">{"★".repeat(st.sterne)}</text></> : <text x={30} y={40} textAnchor="middle" className="leer">?</text>}
        </g>
      ))}
      {/* Feuerstelle */}
      <path d="M14 192 V112 q0 -30 30 -30 h50 q30 0 30 30 V192 Z" className="ofen" />
      <path d="M30 176 V120 q0 -18 20 -18 h38 q20 0 20 18 V176 Z" className="loch" />
      <g transform="translate(69 174)" style={{ opacity: feuer > 0 ? 0.55 + feuer * 0.45 : 0.2 }}>
        <g style={{ transform: `scale(${0.35 + feuer * 1.1})` }} className="glutwuchs">
          <path d={FLAMME} className="flamme rot" />
          <path d={FLAMME} transform="scale(.62)" className="flamme gelb" />
        </g>
      </g>
      <rect x={26} y={172} width={86} height={12} rx={3} className="kohle" />
      {/* Glutanzeige: so viel Wärme ist noch da */}
      <rect x={130} y={70} width={14} height={106} rx={7} className="glutrohr" />
      <rect x={133} y={73 + (1 - feuer) * 100} width={8} height={feuer * 100} rx={4} className={"glutstand" + (feuer <= 0.3 ? " knapp" : "")} />
      <text x={137} y={63} textAnchor="middle" className="gluttext">Glut</text>
      {/* Amboss mit Werkstück */}
      <path d="M168 134 H318 q22 0 40 -12 q-2 28 -48 30 q-22 4 -16 16 h18 v24 H198 v-24 h18 q6 -12 -16 -16 q-24 -2 -32 -18 Z" className="eisen" />
      <g transform="translate(220 74) scale(1.35)">
        <path d={FORM[nr]} fillRule="evenodd" className="stueck" style={hitze > 0 ? { fill: `hsl(${12 + hitze * 30} 95% ${28 + hitze * 34}%)`, strokeDasharray: "none" } : undefined} />
      </g>
      {gluehen.map((g, i) => <path key={i} d={`M${244 - (gluehen.length - 1) * 13 + i * 26} 173 l9 9 -9 9 -9 -9 Z`} className={"rune" + (g ? " an" : "")} />)}
      {schlag > 0 && (
        <g key={schlag}>
          <g className="hammer"><rect x={286} y={72} width={72} height={10} rx={4} className="stiel" /><rect x={262} y={60} width={30} height={36} rx={5} className="kopf" /></g>
          <g className="schlagfunken" transform="translate(262 112)">{[0, 1, 2, 3, 4, 5, 6, 7].map((k) => <line key={k} x1={0} y1={-14} x2={0} y2={-34} transform={`rotate(${k * 45 + 20})`} />)}</g>
        </g>
      )}
    </svg>
  );
}

function Strahl({ a, punkte, sel, onWahl, onStelle, onZug, ruhe, marken, mittelJetzt }: {
  a: Auftrag; punkte: number[]; sel: number; onWahl: (i: number) => void; onStelle: (i: number, v: number) => void; onZug: (i: number) => void; ruhe: boolean; marken: boolean; mittelJetzt: number | null;
}) {
  const n = punkte.length;
  const hoehe = 24 + Math.min(n, 5) * SPUR * 0.75 + 70;
  const basis = hoehe - 58;
  const sx = (B - RAND.l - RAND.r) / (a.max - a.min);
  const px = (v: number) => RAND.l + (v - a.min) * sx;
  const teil = a.max - a.min <= 20 ? 2 : a.max - a.min <= 40 ? 5 : 10;
  const ticks: number[] = [];
  for (let v = a.min; v <= a.max; v += teil) ticks.push(v);
  // auch nahe Punkte stapeln, sonst verdeckt einer den anderen: je Punkt die unterste freie Lage
  const stapel: number[] = [];
  punkte.forEach((p, i) => {
    let lage = 0;
    while (punkte.slice(0, i).some((q, j) => stapel[j] === lage && Math.abs(px(q) - px(p)) < 2 * R)) lage++;
    stapel.push(lage);
  });
  const k = kennwerte(punkte);
  const zeigeMittel = marken && a.ziele.some((z) => z.kennwert === "mittel");
  // Wippe: das Lager steht beim Ziel-Mittelwert, der Balken kippt zur Seite, auf der der Mittelwert liegt
  const zielMittel = a.ziele.find((z) => z.kennwert === "mittel")?.wert;
  const kippe = zielMittel == null || mittelJetzt == null ? 0 : Math.max(-4, Math.min(4, (mittelJetzt - zielMittel) * 1.5));
  const zeigeMedian = marken && a.ziele.some((z) => z.kennwert === "median");
  const hoeheStapel = SPUR * 0.75;

  const druck = useRef<[number, number] | null>(null);
  /** gezogener Punkt */
  const zug = useRef<number | null>(null);
  const stelle = (e: React.PointerEvent<SVGElement>) => {
    const svg = e.currentTarget.closest("svg");
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * B;
    return Math.min(a.max, Math.max(a.min, Math.round(a.min + (x - RAND.l) / sx)));
  };
  const tippe = (e: React.PointerEvent<SVGRectElement>) => {
    const d = druck.current;
    druck.current = null;
    if (ruhe || !d || Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 12) return;
    const v = stelle(e);
    if (v != null && v !== punkte[sel]) { onZug(sel); onStelle(sel, v); }
  };

  return (
    <svg viewBox={`0 0 ${B} ${hoehe}`} className={"ks-svg" + (ruhe ? "" : " ziehbar")} role="img" aria-label="Zahlenstrahl mit den Punkten">
      <rect x={0} y={0} width={B} height={hoehe} className="ks-flaeche" onPointerDown={(e) => { druck.current = [e.clientX, e.clientY]; }} onPointerUp={tippe} />
      {zielMittel != null && <path d={`M${px(zielMittel)} ${basis + 28} l16 26 h-32 Z`} className={"ks-lager" + (mittelJetzt != null && Math.abs(mittelJetzt - zielMittel) < 1e-6 ? " waage" : "")}><title>Lager beim Ziel-Mittelwert</title></path>}
      <g className="ks-balken" style={{ transform: `rotate(${kippe}deg)`, transformOrigin: `${px(zielMittel ?? a.min)}px ${basis + 28}px` }}>
      {ticks.map((v) => (
        <g key={v}>
          <line x1={px(v)} x2={px(v)} y1={basis - 5} y2={basis + 6} className="ks-tick" />
          <text x={px(v)} y={basis + 24} textAnchor="middle" className="ks-ticktext">{v}</text>
        </g>
      ))}
      <line x1={RAND.l - 6} x2={B - RAND.r + 6} y1={basis} y2={basis} className="ks-achse" />
      {zeigeMedian && <polygon points={`${px(k.median)},${basis + 6} ${px(k.median) + 8},${basis + 14} ${px(k.median)},${basis + 22} ${px(k.median) - 8},${basis + 14}`} className="ks-median"><title>Median</title></polygon>}
      {zeigeMittel && <polygon points={`${px(k.mittel)},${basis + 4} ${px(k.mittel) + 9},${basis + 20} ${px(k.mittel) - 9},${basis + 20}`} className="ks-mittel"><title>Mittelwert</title></polygon>}
      {punkte.map((p, i) => {
        const cy = basis - R - 4 - stapel[i] * hoeheStapel;
        const geaendert = p !== a.start[i];
        return (
          <g key={i} className={"ks-punkt" + (i === sel ? " gewaehlt" : "") + (geaendert && a.verschieben !== null ? " geaendert" : "")} onClick={(e) => { e.stopPropagation(); onWahl(i); }}
            onPointerDown={(e) => { onWahl(i); if (ruhe) return; zug.current = i; e.currentTarget.setPointerCapture(e.pointerId); }}
            onPointerMove={(e) => { if (ruhe || zug.current !== i) return; const v = stelle(e); if (v != null && v !== punkte[i]) { onZug(i); onStelle(i, v); } }}
            onPointerUp={() => { zug.current = null; }} onPointerCancel={() => { zug.current = null; }}>
            <circle cx={px(p)} cy={cy} r={R + 6} className="ks-treff" />
            <circle cx={px(p)} cy={cy} r={R} className="ks-kreis" />
            <text x={px(p)} y={cy + 5} textAnchor="middle" className="ks-buchstabe">{buchstabe(i)}</text>
          </g>
        );
      })}
      </g>
    </svg>
  );
}

function Schmiede({ auftrag, r, regal, onFertigesStueck }: { auftrag: Auftrag; r: Runden; regal: Stueck[]; onFertigesStueck: (s: Stueck) => void }) {
  const budget = PRUEFUNGEN[auftrag.stufe];
  const live = budget === null;
  const [punkte, setPunkte] = useState<number[]>(auftrag.start);
  const [sel, setSel] = useState(0);
  const [gepruft, setGepruft] = useState<Pruefung | null>(null);
  const [anzahl, setAnzahl] = useState(0);
  const [frei, setFrei] = useState(auftrag.stufe !== 3 || r.runde > 0); // die Vorhersagefrage kommt nur im ersten Auftrag
  const optionen = useMemo(() => mischen(zufall(auftrag.beispiel.reduce((a, b) => a * 31 + b, 7)), VORHERSAGE.optionen.map((o, i) => ({ ...o, i }))), [auftrag]);
  const [geprueftMittel, setGeprueftMittel] = useState<number | null>(null);
  const esse = useRef<HTMLDivElement>(null);
  const [geschmiedet, setGeschmiedet] = useState(false);
  const nr = r.runde % 3;
  /** Züge: wie oft ein (anderer) Punkt angefasst wurde. Feinschieben desselben Punktes zählt nicht neu. Nur für die Sterne der Stufe 1 */
  const [zuege, setZuege] = useState(0);
  const zuletztBewegt = useRef<number | null>(null);
  /** so oft wurde in diesem Auftrag neu geheizt */
  const [geheizt, setGeheizt] = useState(0);
  const zaehl = (i: number) => { if (zuletztBewegt.current === i) return; zuletztBewegt.current = i; setZuege((z) => z + 1); };
  const schmiede = (sterne: number) => { setGeschmiedet(true); onFertigesStueck({ nr, sterne }); klang("treffer"); if (esse.current) funken(esse.current, { anzahl: 24, weite: 120 }); };
  const fertig = useRef(false);
  const zuletzt = useRef<string | null>(null);
  const aktuell = useMemo(() => pruefe(auftrag, punkte), [auftrag, punkte]);
  const p = live ? aktuell : gepruft;
  const ruhe = r.wartet || r.vorbei;
  const gesperrt = ruhe || !frei;

  const setze = (i: number, v: number) => setPunkte((ps) => ps.map((q, j) => (j === i ? Math.min(auftrag.max, Math.max(auftrag.min, v)) : q)));
  const schiebe = (d: number) => { if (!gesperrt) { zaehl(sel); setze(sel, punkte[sel] + d); } };

  // Meldungen zu den Regeln (nur wenn die Kennwerte schon stimmen)
  const regelMeldung = (q: Pruefung): boolean => {
    if (q.kennwerteOk && !q.verschiedenOk) { r.info("Zwei Punkte haben denselben Wert. In diesem Auftrag darf jeder Wert nur einmal vorkommen."); return true; }
    if (q.kennwerteOk && !q.veraendertOk) { r.info(`Die Kennwerte stimmen, aber du hast ${q.veraendert} Punkte bewegt. Erlaubt sind höchstens ${auftrag.verschieben}.`); return true; }
    return false;
  };

  useEffect(() => {
    if (!live || fertig.current) return;
    if (aktuell.ok) {
      fertig.current = true;
      const sterne = Math.max(1, (zuege <= 4 ? 3 : 2) - geheizt);
      schmiede(sterne);
      r.richtig(`Alle Kennwerte stimmen. ${KUNDEN[nr].dank} ${"★".repeat(sterne)}`);
    }
    else if (zuege > GLUT) {
      // Glut aus: nachheizen und von vorn (ein Stern weniger, kein Spielende)
      setPunkte(auftrag.start); setZuege(0); zuletztBewegt.current = null; setGeheizt((g) => g + 1); klang("schade");
      r.info("Die Glut ist aus. Neu geheizt, die Punkte liegen wieder am Start. Überlege erst, welche zwei Punkte du brauchst.");
    } else regelMeldung(aktuell);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, punkte]);

  const pruefen = () => {
    if (ruhe || live || budget === null) return;
    const stand = punkte.join(",");
    if (zuletzt.current === stand) { r.info("Du hast nichts geändert. Verschiebe erst einen Punkt."); return; }
    zuletzt.current = stand;
    const q = aktuell;
    const n = anzahl + 1;
    setAnzahl(n);
    setGepruft(q);
    setGeprueftMittel(kennwerte(punkte).mittel);
    if (q.ok) {
      fertig.current = true;
      const sterne = n === 1 ? 3 : n <= (auftrag.stufe === 2 ? 3 : 2) ? 2 : 1;
      schmiede(sterne);
      r.richtig(`${KUNDEN[nr].dank} ${n} ${n === 1 ? "Prüfung" : "Prüfungen"}: ${"★".repeat(sterne)}`);
      return;
    }
    if (n >= budget) {
      r.info(`Alle Prüfungen sind verbraucht. Eine Lösung wäre gewesen: ${auftrag.beispiel.map((v, i) => `${buchstabe(i)} = ${v}`).join(", ")}.`);
      r.beenden(false);
      return;
    }
    if (!regelMeldung(q)) r.info("Noch nicht. Rechne nach und verschiebe gezielt.");
  };

  const regeln: string[] = [];
  if (auftrag.verschieden) regeln.push("Jeder Wert nur einmal.");
  if (auftrag.stufe === 1) regeln.push("Höchstens zwei Punkte bewegen.");
  const aufgabe = auftrag.stufe === 3
    ? "Bewege höchstens zwei Punkte, sodass alle Kennwerte die Zielwerte haben."
    : live ? "Verschiebe die Punkte, bis alle Kennwerte die Zielwerte haben." : "Verschiebe die Punkte auf die Zielwerte. Die Kennwerte siehst du erst nach dem Prüfen, rechne vorher.";
  const hatQuartil = auftrag.ziele.some((z) => z.kennwert === "q1" || z.kennwert === "q3");

  return (
    <div className="ks">
      <RundenKopf r={r} />
      <AuftragKarte
        angaben={frei ? [KUNDEN[nr].auftrag, ...regeln].join(" ") : undefined}
        kennzahl={!live && budget !== null ? <span>Prüfungen übrig: <strong>{budget - anzahl}</strong></span> : live ? <span>Züge: <strong>{zuege}</strong> von {GLUT}</span> : undefined}
      ><RichText text={frei ? aufgabe : VORHERSAGE.frage} /></AuftragKarte>
      <Rueckmeldung r={r} />
      {!frei && (
        <div className="ks-frage" role="group" aria-label="Vorhersage">
          {optionen.map((o) => (
            <button key={o.i} type="button" className="button ks-option" disabled={ruhe} onClick={() => { if (o.richtig) { setFrei(true); r.gut("Richtig. Nutze das für den Auftrag."); } else r.info(o.warum); }}>{o.text}</button>
          ))}
        </div>
      )}
      <div className="ks-bereich">
        <div className="ks-links">
          <div className="sm-brett ks-brett">
            <Strahl a={auftrag} punkte={punkte} sel={sel} onWahl={setSel} onStelle={setze} onZug={zaehl} ruhe={gesperrt} marken={live} mittelJetzt={live ? kennwerte(punkte).mittel : geprueftMittel} />
          </div>
          {frei && <div className="ks-chips" role="group" aria-label="Punkt wählen">
            {punkte.map((v, i) => (
              <button key={i} type="button" className={"button ks-chip" + (i === sel ? " gewaehlt" : "")} aria-pressed={i === sel} disabled={gesperrt} onClick={() => setSel(i)}>
                <b>{buchstabe(i)}</b> {zahl(v)}
              </button>
            ))}
          </div>}
          {frei && <div className="ks-schieben" role="group" aria-label={`Punkt ${buchstabe(sel)} verschieben`}>
            {[-5, -1, 1, 5].map((d) => (
              <button key={d} type="button" className="button ks-knopf" disabled={gesperrt || (d > 0 ? punkte[sel] >= auftrag.max : punkte[sel] <= auftrag.min)} onClick={() => schiebe(d)}>
                {d > 0 ? "+" + d : "−" + Math.abs(d)}
              </button>
            ))}
          </div>}
        </div>
        <div className="ks-rechts">
        <div ref={esse}><Esse nr={nr} gluehen={auftrag.ziele.map((_, k) => !!p?.zeilen[k]?.ok)} fertig={geschmiedet} glut={budget === null ? Math.max(0, 1 - zuege / (GLUT + 1)) : 1 - anzahl / (budget + 1)} regal={Array.from({ length: RUNDEN }, (_, k) => regal[k])} /></div>
        <div className="ks-tafel" role="table" aria-label="Kennwerte">
          <div className="ks-zeile ks-kopf" role="row"><span role="columnheader">Kennwert</span><span role="columnheader">{live ? "jetzt" : "geprüft"}</span><span role="columnheader">Ziel</span><span role="columnheader" className="ks-st"> </span></div>
          {auftrag.ziele.map((zl, k) => {
            const z = p?.zeilen[k];
            return (
              <div key={zl.kennwert} className={"ks-zeile" + (z?.ok ? " ok" : "")} role="row">
                <span role="cell">{KENNWERT_TEXT[zl.kennwert]}</span>
                <span role="cell" className="ks-zahl">{z ? wertText(z.ist) : "?"}</span>
                <span role="cell" className="ks-zahl">{wertText(zl.wert)}</span>
                <span role="cell" className="ks-st">{!z ? "" : z.ok ? <Check size={20} aria-label="passt" /> : <span className="ks-rich">{richtung(z)}</span>}</span>
              </div>
            );
          })}
          {auftrag.verschieben !== null && (
            <div className={"ks-zeile" + (aktuell.veraendertOk ? " ok" : " schlecht")} role="row">
              <span role="cell">bewegte Punkte</span>
              <span role="cell" className="ks-zahl">{aktuell.veraendert}</span>
              <span role="cell" className="ks-zahl">≤ {auftrag.verschieben}</span>
              <span role="cell" className="ks-st">{aktuell.veraendertOk ? <Check size={20} aria-label="passt" /> : <span className="ks-rich">zu viele</span>}</span>
            </div>
          )}
        </div>
        </div>
      </div>
      {frei && <Knopfleiste>
        <button type="button" className="button" disabled={gesperrt} onClick={() => { setPunkte(auftrag.start); setGepruft(null); setGeprueftMittel(null); zuletztBewegt.current = null; }}>
          <RotateCcw size={18} aria-hidden="true" /> Zum Start
        </button>
        {!live && <button type="button" className="button primary" disabled={gesperrt} onClick={pruefen}><Check size={20} aria-hidden="true" /> Prüfen</button>}
      </Knopfleiste>}
      {frei && (hatQuartil || live) && (
        <Tipp>
          {hatQuartil && <p className="ks-legende">Quartile: Median der unteren und der oberen Hälfte, bei ungerader Anzahl ohne den Median.</p>}
          {live && <p className="ks-legende"><span className="ks-sym mittel" aria-hidden="true" /> Mittelwert <span className="ks-sym median" aria-hidden="true" /> Median</p>}
        </Tipp>
      )}
    </div>
  );
}

export function KennwertSchmiede({ stufe, onFertig }: SoloProps) {
  const auftraege = useMemo(() => baueAuftraege(stufe as Stufe, RUNDEN, zufall()), [stufe]);
  const r = useRunden({ runden: RUNDEN, fehler: 0, onFertig, pause: 2200 });
  const [regal, setRegal] = useState<Stueck[]>([]);
  return <Schmiede key={r.runde} auftrag={auftraege[Math.min(r.runde, RUNDEN - 1)]} r={r} regal={regal} onFertigesStueck={(s) => setRegal((a) => [...a, s])} />;
}
