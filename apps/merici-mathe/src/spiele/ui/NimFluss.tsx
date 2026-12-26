// Brett für Nim auf dem Zahlenstrahl (Mathe): Der Zahlenstrahl ist eine Kette von Seerosen auf einem Fluss, jede mit ihrer
// Zahl. Ein Frosch springt im Bogen weiter (in der Farbe dessen, der gesprungen ist) und platscht auf; jeder Sprung bleibt
// mit seiner Schrittzahl stehen. Unten sitzen die beiden Frösche der Spieler, wer dran ist, hüpft. Am Ende schnappt der
// Frosch auf der Ziel-Seerose mit der Zunge die goldene Fliege. Nach der Partie: Forscherblick, das Kind tippt die Seerosen an, auf denen man landen will.
// Schmale Bildschirme (hochkant) zeigen den Strahl in zwei Stücken, beide von links nach rechts.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Partie } from "@schule/kern/src/ui/spiele/partie";
import { useGefuehl } from "@schule/kern/src/ui/spiele/gefuehl/kontext";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { tippen } from "@schule/kern/src/ui/spiele/tippen";
import { felderVon, richtung, zahlText, zugRechnung, type NimStand, type NimZug } from "@schule/kern/src/spiele/nim";
import { gross, useBreite } from "./zug-buehne";
import { Revanche } from "./revanche";
import "./nim-fluss.css";

const MIN_ABSTAND = 52;
/** Uferstreifen unter dem Fluss, auf dem die beiden Spielerfrösche sitzen */
const BANK = 128;

export function NimFluss({ partie, revanche }: { partie: Partie<NimStand, NimZug>; revanche?: boolean }) {
  const { stand, sitz, amZug, sieger, gegner } = partie;
  const { melde } = useGefuehl();
  const [meldung, setMeldung] = useState<string | null>(null);
  const [sendet, setSendet] = useState(false);
  const [marken, setMarken] = useState<Set<number>>(new Set());
  const [daneben, setDaneben] = useState<number | null>(null);
  const [ref, breite] = useBreite<HTMLDivElement>();
  const d = richtung(stand);
  const unten = Math.min(stand.start, stand.ziel);
  const anzahl = Math.abs(stand.ziel - stand.start) + 1;
  const b = Math.max(320, breite || 960);
  const reihen = Math.max(1, Math.ceil((anzahl * MIN_ABSTAND) / b));
  const jeReihe = Math.ceil(anzahl / reihen);
  // Platz am Rand, damit der Frosch auch auf der ersten und letzten Seerose ganz zu sehen ist
  const rand = reihen === 1 ? 24 : 0;
  const abstand = (b - 2 * rand) / jeReihe;
  const reiheH = reihen === 1 ? 330 : reihen === 2 ? 245 : 200;
  const hoehe = reiheH * reihen + BANK;
  const rx = Math.min(52, abstand * 0.5), ry = rx * (abstand > 56 ? 0.66 : 0.5);
  const skala = Math.min(2.1, Math.max(0.95, abstand / 34));
  const ort = (v: number) => {
    const i = v - unten, r = Math.floor(i / jeReihe);
    return { x: rand + abstand * (i - r * jeReihe + 0.5), y: r * reiheH + reiheH * 0.7, r };
  };
  const ichDran = amZug === sitz && !sendet && sieger === null;
  const gewinn = [...felderVon(stand)].filter((v) => v !== stand.ziel && v !== stand.start).sort((a, c) => (a - c) * d);
  const gefunden = gewinn.filter((g) => marken.has(g)).length;
  const fertigGeforscht = gefunden === gewinn.length;
  // wer dran ist, kommt mit einem Sprung zur Fliege: sie wird nervös
  const nervoes = sieger === null && Math.abs(stand.ziel - stand.pos) <= Math.max(...stand.schritte);
  // in der Revanche meldet das Brett den Sieg selbst (der Rahmen kennt nur das erste Spiel)
  useEffect(() => { if (revanche && sieger === sitz) melde("sieg"); }, [revanche, sieger, sitz, melde]);

  // Plopp bei jedem Sprung (eigener und der des Gegners)
  const zuege = useRef(stand.verlauf.length);
  useEffect(() => { if (stand.verlauf.length > zuege.current) klang("plopp"); zuege.current = stand.verlauf.length; }, [stand.verlauf.length]);

  const antippen = async (v: number) => {
    if (sieger !== null) {
      if (revanche) return;
      // Forscherblick: Auf welchen Seerosen will man landen?
      if (v === stand.start || v === stand.ziel || marken.has(v)) return;
      if (gewinn.includes(v)) { setMarken(new Set([...marken, v])); setDaneben(null); melde(gefunden + 1 === gewinn.length ? "sieg" : "teil"); }
      else { setDaneben(v); melde("daneben"); }
      return;
    }
    if (!ichDran) return;
    setSendet(true);
    const fehler = await partie.zug({ nach: v });
    setSendet(false);
    setMeldung(fehler);
    if (fehler) melde("daneben");
  };

  const schritte = stand.schritte.map((s) => (d > 0 ? String(s) : zahlText(-s)));
  const oder = schritte.join(", ").replace(/, ([^,]+)$/, " oder $1");
  const status: { art: string; text: string } = sieger !== null
    ? (sieger === sitz ? { art: "gut", text: "Gewonnen! Du hast die goldene Fliege erwischt." } : { art: "info", text: `${gross(gegner)} hat die Fliege erwischt.` })
    : meldung ? { art: "falsch", text: meldung }
      : amZug === sitz ? { art: "dran", text: d > 0 ? `Du bist dran. Springe um ${oder} weiter.` : `Du bist dran. Addiere ${oder}.` }
        : { art: "info", text: `${gross(gegner)} ist dran …` };

  const letzte = stand.verlauf.slice(-3);
  const frosch = ort(stand.pos);
  const vorher = stand.verlauf[stand.verlauf.length - 1];
  const farbe = (vorher ? vorher.sitz : amZug) === sitz ? "ich" : "andere";
  const zielOrt = ort(stand.ziel);
  const fliegeY = zielOrt.y - 30 - 46 * skala;
  const mundY = zielOrt.y - 6 - 12 * skala;
  const amEnde = sieger !== null;

  return (
    <div className="nf">
      <p className={"spiel-status " + status.art} role="status" aria-live="polite">{status.text}</p>
      <div className="nf-teich" ref={ref}>
        <svg viewBox={`0 0 ${b} ${hoehe}`} height={hoehe} width="100%" role="group" aria-label={`Seerosen von ${zahlText(stand.start)} bis ${zahlText(stand.ziel)}, der Frosch sitzt bei ${zahlText(stand.pos)}`}>
          {Array.from({ length: reihen }, (_, r) => <Ufer key={r} y={r * reiheH} h={reiheH} b={b} />)}
          <Bank y={reiheH * reihen} b={b} dran={sieger !== null ? null : amZug === sitz ? "ich" : "andere"} sieger={sieger === null ? null : sieger === sitz ? "ich" : "andere"} name={gross(gegner)} />
          {stand.verlauf.map((z, i) => {
            const a = ort(z.von), c = ort(z.nach);
            const alt = i < stand.verlauf.length - 4;
            const spitze = Math.min(a.y, c.y) - Math.min(reiheH * 0.5, 40 + 36 * skala + Math.abs(z.nach - z.von) * 12);
            const mx = (a.x + c.x) / 2;
            return (
              <g key={i} className={"nf-bogen " + (z.sitz === sitz ? "ich" : "andere") + (alt ? " alt" : "")}>
                {/* Sprung in die nächste Flussreihe: kein Bogen quer durchs Bild, nur Absprung und Landung */}
                <path d={a.y === c.y ? `M ${a.x} ${a.y - 14} Q ${mx} ${spitze - 14} ${c.x} ${c.y - 14}` : `M ${a.x} ${a.y - 14} q ${22 * Math.sign(z.nach - z.von)} -30 ${44 * Math.sign(z.nach - z.von)} -18 M ${c.x - 44 * Math.sign(z.nach - z.von)} ${c.y - 32} q ${22 * Math.sign(z.nach - z.von)} -12 ${44 * Math.sign(z.nach - z.von)} 18`} pathLength={1} />
                {!alt && (
                  <g transform={a.y === c.y ? `translate(${mx} ${(spitze + a.y) / 2 - 20})` : `translate(${c.x} ${c.y - 58})`}>
                    <rect x={-19} y={-14} width={38} height={24} rx={12} />
                    <text y={4} textAnchor="middle">{z.nach > z.von ? "+" : ""}{zahlText(z.nach - z.von)}</text>
                  </g>
                )}
              </g>
            );
          })}
          {Array.from({ length: anzahl }, (_, i) => unten + i).map((v) => {
            const o = ort(v);
            const hier = v === stand.pos;
            // was hinter dem Frosch liegt, zieht der Fisch unter Wasser: zurück geht es nicht
            const weg = sieger === null && (v - stand.pos) * d < 0;
            const klasse = "nf-rose" + (weg ? " weg" : "") + (ichDran && (v - stand.pos) * d > 0 ? " frei" : "") + (v === stand.ziel ? " ziel" : "") + (hier ? " hier" : "") + (marken.has(v) ? " gefunden" : "") + (daneben === v ? " daneben" : "");
            return (
              <g key={v} className={klasse} {...tippen(() => void antippen(v))} role="button" tabIndex={ichDran || sieger !== null ? 0 : -1}
                aria-label={`Seerose ${zahlText(v)}`}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); void antippen(v); } }}>
                <rect x={o.x - abstand / 2} y={o.y - 70} width={abstand} height={128} className="treffer" />
                <g transform={`translate(${o.x} ${o.y})`}>
                  <g className="nf-blatt">
                    <ellipse rx={rx} ry={ry} className="schatten" cy={5} />
                    <path d={`M 0 0 L ${rx * 0.95} ${-ry * 0.38} A ${rx} ${ry} 0 1 1 ${rx * 0.6} ${-ry * 0.78} Z`} className="blatt" />
                  </g>
                  {hier && <rect x={-Math.min(25, abstand * 0.48)} y={ry + 8} width={Math.min(50, abstand * 0.96)} height={30} rx={10} className="nf-schild" />}
                  <text y={ry + 30} textAnchor="middle" className="nf-zahl">{zahlText(v)}</text>
                  {marken.has(v) && <path d="M0 -40l5 10 11 1.500-8 8 2 11-10-5.5-10 5.5 2-11-8-8 11-1.500z" className="nf-stern" />}
                </g>
              </g>
            );
          })}
          {vorher && (
            <g key={"platsch" + stand.verlauf.length} transform={`translate(${frosch.x} ${frosch.y})`} className="nf-platsch" aria-hidden="true">
              <ellipse rx={rx} ry={ry} /><ellipse rx={rx} ry={ry} className="zwei" />
              {[-1.15, -0.75, 0.75, 1.15].map((f) => <circle key={f} cx={f * rx} cy={-6} r={4} style={{ "--dx": `${f * 16}px` } as CSSProperties} />)}
            </g>
          )}
          {vorher && sieger === null && (
            <g key={"fisch" + stand.verlauf.length} transform={`translate(${ort(vorher.von).x} ${ort(vorher.von).y})`} aria-hidden="true">
              <g className="nf-fisch">
                <g transform={`scale(${d > 0 ? skala : -skala} ${skala})`}>
                  <path d="M-16 0 Q -2 -17 18 -3 L 9 0 L 18 5 Q -2 17 -16 0 L -28 11 L -25 0 L -28 -11 Z" className="koerper" />
                  <circle cx="5" cy="-5" r="3" className="auge" /><circle cx="5.500" cy="-5" r="1.400" className="pupille" />
                </g>
              </g>
              <text y={-64} textAnchor="middle" className="nf-haps">Haps!</text>
            </g>
          )}
          {/* goldene Fliege über der Zielrose; beim Sieg holt sie die Zunge */}
          <g transform={`translate(${zielOrt.x} ${fliegeY})`} aria-hidden="true">
            <g key={stand.verlauf.length} className={amEnde ? "nf-beute" : nervoes ? "nf-fliege nervoes" : "nf-fliege"} style={{ "--runter": `${mundY - fliegeY}px` } as CSSProperties}>
              <ellipse cx={-9} cy={-7} rx={11} ry={6} className="fluegel" /><ellipse cx={9} cy={-7} rx={11} ry={6} className="fluegel" />
              <ellipse rx={8} ry={10} className="leib" />
            </g>
            {!amEnde && <text y={-22} textAnchor={d > 0 ? "end" : "start"} x={d > 0 ? 24 : -24} className={"nf-ziel" + (nervoes ? " nervoes" : "")}>{nervoes ? "Bzzz!" : "Ziel"}</text>}
          </g>
          <g className={"nf-frosch " + farbe} style={{ transform: `translate(${frosch.x}px, ${frosch.y - 6}px)` }} aria-hidden="true">
            <g key={stand.verlauf.length} className={vorher ? "huepft" : ""}>
              <g transform={`scale(${d > 0 ? skala : -skala} ${skala})`}>
                <Frosch froh={amEnde} />
              </g>
            </g>
          </g>
          {amEnde && (
            <g aria-hidden="true">
              <path d={`M ${zielOrt.x} ${mundY} L ${zielOrt.x} ${fliegeY}`} pathLength={1} className="nf-zunge" />
              <text x={Math.min(b - 70, Math.max(70, zielOrt.x - 70 * d))} y={fliegeY} textAnchor="middle" className="nf-schnapp">Schnapp!</text>
            </g>
          )}
        </svg>
      </div>
      {sieger === null && letzte.length > 0 && (
        <ol className="nf-rechnungen" aria-label="Die letzten Sprünge">
          {letzte.map((z, i) => (
            <li key={stand.verlauf.length - letzte.length + i} className={z.sitz === sitz ? "ich" : "andere"}><span>{z.sitz === sitz ? "Du" : gross(gegner)}</span> {zugRechnung(z.von, z.nach)}</li>
          ))}
        </ol>
      )}
      {sieger !== null && !revanche && (
        <section className="nf-forscher" aria-label="Forscherblick">
          <h3>Forscherblick</h3>
          {fertigGeforscht ? (
            <>
              <p>Alle gefunden: {gewinn.map(zahlText).join("; ")}.</p>
              <p>Von Stern zu Stern sind es immer {Math.abs(stand.ziel - gewinn[gewinn.length - 1])} Schritte, vom letzten Stern zum Ziel auch. Wer auf einem Stern landet und klug antwortet, gewinnt.</p>
            </>
          ) : (
            <>
              <p>Auf welchen Seerosen willst du landen, um sicher zu gewinnen? Tippe sie auf dem Fluss an. Fang beim Ziel an und denke rückwärts.</p>
              <p><strong>{gefunden} von {gewinn.length}</strong> gefunden{daneben !== null ? ". Landest du auf der roten Seerose, kann der andere dich noch schlagen." : "."}</p>
            </>
          )}
          {!fertigGeforscht && gegner === "die App" && <p>Findest du alle Sterne, darfst du die alte Kröte herausfordern.</p>}
        </section>
      )}
      {sieger !== null && !revanche && gegner === "die App" && fertigGeforscht && (
        <Revanche<NimStand, NimZug> spiel="nim-zahlenstrahl" variante={stand.variante} gegner="die alte Kröte" titel="Schlag die alte Kröte"
          text="Sie kennt die Sterne auch. Nutze deine Entdeckung und überlege gut, wer anfängt."
          brett={(p) => <NimFluss partie={p} revanche />} />
      )}
    </div>
  );
}

function Ufer({ y, h, b }: { y: number; h: number; b: number }) {
  const wasser = y + h * 0.42;
  return (
    <g aria-hidden="true">
      <rect x={0} y={y} width={b} height={h * 0.42 + 2} className="nf-himmel" />
      <path d={`M0 ${wasser - 26} q ${b * 0.12} -26 ${b * 0.26} -4 t ${b * 0.3} -2 t ${b * 0.44} -8 V ${wasser + 2} H 0 Z`} className="nf-huegel" />
      <rect x={0} y={wasser} width={b} height={h * 0.58} className="nf-wasser" />
      {[0.14, 0.38, 0.63, 0.86].map((f, i) => <path key={i} d={`M ${b * f - 22} ${wasser + 16 + (i % 2) * 14} q 11 -6 22 0 t 22 0`} className="nf-welle" />)}
      {[0.02, 0.05, 0.955, 0.985].map((f, i) => (
        <g key={i} transform={`translate(${b * f} ${wasser + 4})`}><path d="M0 0 q -4 -22 -2 -34" className="nf-schilf" /><ellipse cx={-2} cy={-38} rx={3.5} ry={9} className="nf-kolben" /></g>
      ))}
    </g>
  );
}

/** Uferstreifen: die Frösche der beiden Spieler; wer dran ist, hüpft, der Sieger jubelt */
function Bank({ y, b, dran, sieger, name }: { y: number; b: number; dran: "ich" | "andere" | null; sieger: "ich" | "andere" | null; name: string }) {
  return (
    <g aria-hidden="true">
      <rect x={0} y={y} width={b} height={BANK} className="nf-wasser" />
      {[0.34, 0.5, 0.66].map((f, i) => <path key={i} d={`M ${b * f - 22} ${y + 40 + (i % 2) * 34} q 11 -6 22 0 t 22 0`} className="nf-welle" />)}
      {(["ich", "andere"] as const).map((wer) => (
        <g key={wer} transform={`translate(${wer === "ich" ? Math.max(90, b * 0.16) : b - Math.max(90, b * 0.16)} ${y + 78})`} className={"nf-zuschauer " + wer + (dran === wer || sieger === wer ? " dran" : "")}>
          <ellipse cy={6} rx={62} ry={17} className="stein" />
          <g className="figur">
            <g transform={`scale(${wer === "ich" ? 1.6 : -1.6} 1.6)`}><Frosch froh={sieger === wer} /></g>
          </g>
          <text y={42} textAnchor="middle">{wer === "ich" ? "Du" : name}</text>
        </g>
      ))}
    </g>
  );
}

function Frosch({ froh }: { froh: boolean }) {
  return (
    <g>
      <path d="M-20 4 q-10 -2 -8 -12 q10 -4 14 4z M20 4 q10 -2 8 -12 q-10 -4 -14 4z" className="bein" />
      <ellipse cx={0} cy={-10} rx={19} ry={16} className="leib" />
      <ellipse cx={0} cy={-5} rx={12} ry={9} className="bauch" />
      <circle cx={-9} cy={-27} r={8} className="leib" /><circle cx={9} cy={-27} r={8} className="leib" />
      <circle cx={-9} cy={-28} r={4.5} className="auge" /><circle cx={9} cy={-28} r={4.5} className="auge" />
      <circle cx={-8} cy={-28} r={2.2} className="pupille" /><circle cx={10} cy={-28} r={2.2} className="pupille" />
      <path d={froh ? "M-9 -14 q9 11 18 0z" : "M-8 -13 q8 6 16 0"} className="mund" />
    </g>
  );
}
