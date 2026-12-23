/** Treibgut: die Auftragskarte über der Welt, die Flusskarte und das Ergebnis eines Laufs. */
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Lightbulb } from "lucide-react";
import { auftraegeVon, auftrag as auftragMit, zielVon } from "../../treibgut/auftraege";
import { ausbau, GUT_NAME } from "../../treibgut/baum";
import { takteVon, type Fehlbetrag } from "../../treibgut/pruefe";
import { BAHNEN, GUETER, hat, type Gut, type Lager } from "../../treibgut/welt";
import { Button, Segmented } from "../course/ds";
import { naechstesZiel } from "./Fenster";
import type { Spiel, Weiter } from "./spiel";
import { AusbauBild, Gueter } from "./Zeichen";

/** Ein Wort für ein Stück, eins für mehrere */
const STUECK: Record<Gut, [string, string]> = { holz: ["Stamm", "Stämme"], flasche: ["Flasche", "Flaschen"], fass: ["Fass", "Fässer"], messing: ["Messing", "Messing"], plan: ["Bauplan", "Baupläne"], baugruppe: ["Schiffsteil", "Schiffsteile"], bernstein: ["Bernstein", "Bernstein"] };
const stueck = (g: Gut, n: number) => `${n} ${STUECK[g][n === 1 ? 0 : 1]}`;
const reihe = (t: string[]) => (t.length < 2 ? (t[0] ?? "") : `${t.slice(0, -1).join(", ")} und ${t.at(-1)}`);

export function Auftragskarte({ spiel, onBaum, onProgramm }: { spiel: Spiel; onBaum: (id?: string) => void; onProgramm: () => void }) {
  const { stand } = spiel;
  const a = spiel.auftrag;
  // Ist die Welt schmal, macht die Karte von selbst Platz. Wer sie öffnet oder schließt, entscheidet bis zum nächsten Wechsel.
  const karte = useRef<HTMLElement>(null);
  const handy = window.innerWidth <= 600;
  const [schmal, setSchmal] = useState(handy);
  const [wunsch, setOffen] = useState<boolean | null>(null);
  useEffect(() => {
    const welt = karte.current?.parentElement;
    if (!welt) return;
    const beobachter = new ResizeObserver(() => setSchmal(welt.clientWidth < 440 || welt.clientHeight < 330));
    beobachter.observe(welt);
    return () => beobachter.disconnect();
  }, []);
  // Auf dem Handy steht der Auftrag da, bis das Programm läuft.
  const lesen = handy && spiel.bucht?.stand === "bereit";
  useEffect(() => setOffen(null), [schmal, lesen]);
  const offen = wunsch ?? (!schmal || lesen);
  const [tipp, setTipp] = useState<{ id: string; n: number }>({ id: a.id, n: 0 });
  const n = tipp.id === a.id ? tipp.n : 0;
  const { ab, lager } = stand.werft;
  const ziel = spiel.flussOffen ? naechstesZiel(spiel) : undefined;
  const alle = auftraegeVon(a.ausbau);
  const s = spiel.bucht && a.strecken[spiel.bucht.nr];
  const soll = a.fluss ?? (s ? zielVon(a, s) : {});
  const hatZiel = Object.keys(soll).length > 0;
  const gewinn = s ? Object.fromEntries(GUETER.map((g) => [g, spiel.werft.lager[g] - (s.lager?.[g] ?? 0)])) as unknown as Lager : (spiel.flussMessung?.gut ?? {});
  return (
    <aside ref={karte} className={"tg-auftrag" + (offen ? "" : " ist-zu")}>
      <button type="button" className="tg-auftrag__kopf" aria-expanded={offen} onClick={() => setOffen(!offen)}>
        <span>{stand.frei ? "Freier Fluss" : offen ? `${ausbau(a.ausbau)!.name}: Auftrag ${alle.indexOf(a) + 1} von ${alle.length}` : a.titel}</span>
      </button>
      {offen && (
        <>
          {spiel.flussOffen && <Segmented label="Wo möchtest du spielen?" value={stand.frei ? "frei" : "auftrag"} onChange={(w) => spiel.setzeFrei(w === "frei")} options={[{ id: "auftrag", label: "Aufträge" }, { id: "frei", label: "Freier Fluss" }]} />}
          {stand.frei ? <p>Hier zählt, was du willst. Was deine Roboter fangen, bezahlt den nächsten Ausbau.</p> : (
            <>
              <h2>{a.titel}{spiel.auftragGeschafft && <span className="tg-haken"><Check size={16} aria-hidden="true" /> geschafft</span>}</h2>
              <p>{a.text}</p>
              {hatZiel && <p className="tg-zeile tg-soll"><span>{a.fluss ? "In 100 Takten:" : a.genau ? "Genau:" : "Ziel:"}</span><Gueter gut={gewinn} soll={soll} size={22} /></p>}
              {s?.fluss && <Flusskarte spiel={spiel} />}
              {a.strecken.length > 1 && (
                <div className="tg-strecken" role="group" aria-label="Bei jedem Start kommt etwas anderes">
                  <span>Jeder Start ist anders:</span>
                  {a.strecken.map((_, i) => <button key={i} type="button" aria-pressed={spiel.bucht?.nr === i} aria-label={`Start ${i + 1} ansehen`} onClick={() => spiel.zeigeStrecke(i)}>{i + 1}</button>)}
                </div>
              )}
              {lesen && <Button variant="primary" className="tg-zumprogramm" onClick={onProgramm}>Zum Programm <ArrowRight size={20} aria-hidden="true" /></Button>}
              {n > 0 && <ol className="tg-tipps">{a.tipps.slice(0, n).map((t) => <li key={t}>{t}</li>)}</ol>}
              {n < a.tipps.length && <button type="button" className="tg-tipp" onClick={() => setTipp({ id: a.id, n: n + 1 })}><Lightbulb size={18} aria-hidden="true" /> {n === 0 ? "Tipp" : "Noch ein Tipp"}</button>}
            </>
          )}
          {ziel && (stand.frei || spiel.auftragGeschafft) && <button type="button" className="tg-ziel" onClick={() => onBaum(ziel.id)}><AusbauBild id={ziel.id} size={22} /><span><strong>{ziel.name}</strong><Gueter gut={lager} soll={ziel.preis} size={18} /></span></button>}
          {stand.frei && !ziel && Object.keys(ab).length > 0 && <p className="muted">Schaffe zuerst die offenen Aufträge, dann geht der Ausbau weiter.</p>}
        </>
      )}
    </aside>
  );
}

const FARBE: Record<string, string> = { H: "#a8693c", F: "#2f9c66", E: "#f2b632" };
const Z = 20;
/**
 * Der Fluss als Karte, so herum wie in der Welt: Rechts steht der Greifer, alles treibt auf ihn zu. Unten steht, in wie vielen
 * Takten ein Feld am Greifer ist. Beim Lauf wandert die Marke mit und zeichnet den Weg des Greifers.
 */
export function Flusskarte({ spiel }: { spiel: Spiel }) {
  const b = spiel.bucht!;
  const s = spiel.auftrag.strecken[b.nr];
  const roller = useRef<HTMLDivElement>(null);
  const lang = Math.max(...Object.values(s.fluss!).map((x) => x.length));
  const n = Math.max(11, Math.min(lang + 1, takteVon(spiel.auftrag, s)));
  const rand = hat(spiel.werft, "schienen") ? 14 : 0;
  const w = n * Z + 8 + rand, h = BAHNEN * Z + 20;
  const x = (t: number) => w - rand - 4 - (t + 0.5) * Z;
  const y = (bahn: number) => (bahn + 0.5) * Z;
  const jetzt = b.stand === "bereit" ? 0 : Math.min(n - 1, b.spur.length ? b.spur.length - 1 : 0);
  const bahnen = Object.entries(s.fluss!).map(([k, v]) => [Number(k), v] as const);
  useEffect(() => { const r = roller.current; if (r) r.scrollLeft = r.scrollWidth * (1 - (jetzt + 3) / n) - r.clientWidth / 2; }, [jetzt, n]);
  const start = s.bahn ?? 2;
  const weg = [start, ...b.spur.slice(1)].slice(0, n);
  const liste = reihe(bahnen.sort((p, q) => p[0] - q[0]).map(([k, v]) => `Bahn ${k}: ${[...v].flatMap((c, t) => (c === "." ? [] : [`${{ H: "Holz", F: "Flasche", E: "Ente" }[c]} in ${t}`])).join(", ")}`));
  return (
    <figure className="tg-karte">
      <figcaption>Flusskarte ({rand > 0 && "rechts Bahn, "}unten Takt)</figcaption>
      <div ref={roller} className="tg-karte__roller">
        <svg style={{ minWidth: Math.round((w / Z) * 17) }} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`Flusskarte. ${liste} Takten.`}>
          {Array.from({ length: n }, (_, t) => <rect key={t} x={x(t) - Z / 2} y={0} width={Z} height={BAHNEN * Z} fill={t % 2 ? "#a9dde2" : "#c4eaec"} />)}
          {Array.from({ length: BAHNEN - 1 }, (_, i) => <path key={i} d={`M4 ${(i + 1) * Z}H${w - rand - 4}`} stroke="#fff" strokeWidth="1" opacity=".8" />)}
          <rect className="tg-karte__jetzt" x={x(jetzt) - Z / 2 + 1} y={1} width={Z - 2} height={BAHNEN * Z - 2} rx="3" />
          <path d={weg.map((k, t) => `${t ? "L" : "M"}${x(t)} ${y(k)}`).join("")} className="tg-karte__weg" />
          {bahnen.flatMap(([k, v]) => [...v].map((c, t) => {
            if (c === "." || t >= n) return null;
            const da = b.marken.some((m) => m.ok && m.t === t && m.b === k);
            return c === "H" ? <rect key={`${k}${t}`} x={x(t) - 7.5} y={y(k) - 4.5} width={15} height={9} rx={4} fill={FARBE.H} opacity={da ? 0.3 : 1} />
              : c === "F" ? <path key={`${k}${t}`} d={`M${x(t) - 7} ${y(k) - 4}h8q2 0 3 2h3v4h-3q-1 2 -3 2h-8z`} fill={FARBE.F} opacity={da ? 0.3 : 1} />
              : <circle key={`${k}${t}`} cx={x(t)} cy={y(k)} r={5.5} fill={FARBE.E} stroke="#b06f10" />;
          }))}
          {b.marken.filter((m) => m.t < n).map((m, i) => (m.ok
            ? <path key={i} d={`M${x(m.t) - 5} ${y(m.b)}l3.5 4 6.5 -8`} className="tg-karte__gut" />
            : <path key={i} d={`M${x(m.t) - 5} ${y(m.b) - 5}l10 10m0 -10l-10 10`} className="tg-karte__schlecht" />))}
          <circle cx={x(jetzt)} cy={y(weg[Math.min(jetzt, weg.length - 1)] ?? start)} r="7.5" className="tg-karte__greifer" />
          {rand > 0 && Array.from({ length: BAHNEN }, (_, i) => <text key={`b${i}`} className="tg-karte__bahn" x={w - 7} y={y(i) + 4} textAnchor="middle">{i}</text>)}
          {Array.from({ length: n }, (_, t) => (n <= 18 || t % 5 === 0) && <text key={t} x={x(t)} y={BAHNEN * Z + 15} textAnchor="middle">{t}</text>)}
        </svg>
      </div>
    </figure>
  );
}

const weiterText = (w: Weiter): string => (w.art === "auftrag" ? `Weiter: ${auftragMit(w.id)!.titel}` : w.art === "ausbau" ? `${ausbau(w.id)!.name} holen` : w.art === "baum" ? "Zum Ausbau" : "Zum freien Fluss");

/** Nach einem Lauf in der Bucht oder einer Messung im Fluss: geschafft oder was noch fehlt */
export function Ergebniskarte({ spiel, onWeiter }: { spiel: Spiel; onWeiter: (w: Weiter) => void }) {
  const a = spiel.auftrag;
  const b = spiel.bucht;
  const e = b?.stand === "ende" ? b.ergebnis : undefined;
  const fluss = !b && a.fluss && !spiel.stand.frei ? spiel.flussMessung : null;
  const [zu, setZu] = useState<unknown>(null);
  const was = e ?? fluss;
  if (!was || zu === was) return null;
  if (e ? e.geschafft : !fluss!.fehlt.length) {
    const w = spiel.weiter();
    return (
      <div className="tg-schluss ist-gut" role="status">
        <strong><Check size={22} aria-hidden="true" /> Geschafft!</strong>
        <Button variant="primary" onClick={() => { setZu(was); onWeiter(w); }}>{weiterText(w)} <ArrowRight size={20} aria-hidden="true" /></Button>
      </div>
    );
  }
  // Ein Fehler im Programm steht schon beim Programm.
  if (e?.fehler) return null;
  return (
    <div className="tg-schluss" role="status">
      <div>
        <strong>Noch nicht ganz.</strong>
        <ul>
          {b?.panne && <li>Takt {b.panne.takt}: {b.panne.text}</li>}
          {was.fehlt.length > 0 && <li>{fehltText(was.fehlt, !!fluss)}</li>}
          {e?.sagt && <li>{e.sagt.ist === undefined ? "Dein Programm hat noch nichts ausgegeben." : `Dein Programm hat ${String(e.sagt.ist)} ausgegeben. Das stimmt hier nicht.`}</li>}
          {e?.zeitUm && <li>Die Zeit ist um.</li>}
        </ul>
      </div>
      <Button variant="secondary" onClick={() => { setZu(was); if (b) spiel.vonVorn(); }}>{b ? "Noch einmal ansehen" : "Alles klar"}</Button>
    </div>
  );
}
function fehltText(fehlt: Fehlbetrag[], fluss: boolean): string {
  if (fluss) return `In 100 Takten: ${reihe(fehlt.map((f) => `${f.ist} von ${f.soll} ${GUT_NAME[f.gut]}`))}.`;
  const zuWenig = fehlt.filter((f) => f.ist < f.soll).map((f) => stueck(f.gut, f.soll - f.ist));
  const zuViel = fehlt.filter((f) => f.ist > f.soll).map((f) => stueck(f.gut, f.ist - f.soll));
  return [zuWenig.length && `Es fehlt noch: ${reihe(zuWenig)}.`, zuViel.length && `Zu viel gefangen: ${reihe(zuViel)}.`].filter(Boolean).join(" ");
}
