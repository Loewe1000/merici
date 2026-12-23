// „Schatzkarten-Rallye“ (Kl. 7, Kap. 5): Zu jedem Hinweis den geometrischen Ort selbst konstruieren (Werkzeug wählen, Orte
// auf der Karte antippen, Radius einstellen), dann am Schnittpunkt graben. Regeln: ../schatzkarte.ts.
import { useRef, useState, type ReactNode } from "react";
import { Minus, Plus, ScrollText, Shovel } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { funken } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { Auftrag, Rueckmeldung, RundenKopf, useRunden, zufall, type Runden } from "./runden";
import {
  abstand, aufOrten, erzeugeSchatzRunde, rundenArten, GITTER, komma, objekt, ortAus, pruefeBau, pruefeGrabung, pruefeZusatz, SCHATZ_SPEZ,
  fahnenMuenzen, fruehTreffer, SCHATZ_MUENZEN, type Bau, type Messung, type Objekt, type ObjektId, type Ort, type Pt, type SchatzRunde, type Werkzeug,
} from "../schatzkarte";
import { Beuteschluss, rang, useBeute } from "./beuteschluss";
import { InselGrund, Kompass, Loch, Muenze, Palme, Schiff, Truhe } from "./insel-kunst";
import "./schatzkarte.css";

const E = 46, RAND = 64, B = GITTER * E, W = B + 2 * RAND;
const px = (x: number) => RAND + x * E;
const py = (y: number) => RAND + (GITTER - y) * E;
const FARBE = ["schatzk-f0", "schatzk-f1", "schatzk-f2"];
const NAME: Record<Werkzeug, string> = { kreis: "Kreis", mittelsenkrechte: "Mittelsenkrechte", winkelhalbierende: "Winkelhalbierende", gerade: "Gerade" };

function WerkzeugBild({ w }: { w: Werkzeug }) {
  return (
    <svg viewBox="0 0 32 24" width={32} height={24} aria-hidden="true" className="schatzk-wz-bild">
      {w === "kreis" && <><circle cx={16} cy={12} r={9} /><circle cx={16} cy={12} r={2} className="punkt" /></>}
      {w === "gerade" && <><path d="M2 17 L30 7" /><circle cx={8} cy={15} r={2.5} className="punkt" /><circle cx={24} cy={9} r={2.5} className="punkt" /></>}
      {w === "mittelsenkrechte" && <><path d="M5 12 H27" className="duenn" /><path d="M16 1 V23" /><circle cx={5} cy={12} r={2.5} className="punkt" /><circle cx={27} cy={12} r={2.5} className="punkt" /></>}
      {w === "winkelhalbierende" && <><path d="M4 12 L27 2 M4 12 L27 22" className="duenn" /><path d="M4 12 H30" /></>}
    </svg>
  );
}

function OrtZeichen({ ort, klasse }: { ort: Ort; klasse: string }) {
  if (ort.typ === "kreis") return <circle cx={px(ort.m[0])} cy={py(ort.m[1])} r={ort.r * E} pathLength={1} className={`schatzk-ort ${klasse}`} />;
  const l = Math.hypot(ort.d[0], ort.d[1]);
  const u: Pt = [ort.d[0] / l, ort.d[1] / l];
  const a: Pt = ort.halb ? ort.p : [ort.p[0] - 18 * u[0], ort.p[1] - 18 * u[1]];
  const b: Pt = [ort.p[0] + 18 * u[0], ort.p[1] + 18 * u[1]];
  return <line x1={px(a[0])} y1={py(a[1])} x2={px(b[0])} y2={py(b[1])} pathLength={1} className={`schatzk-ort ${klasse}`} />;
}

function Glyphe({ o, an, onTipp }: { o: Objekt; an: boolean; onTipp?: () => void }) {
  const x = px(o.pt[0]), y = py(o.pt[1]);
  return (
    <g className={"schatzk-obj" + (onTipp ? " tippbar" : "") + (an ? " an" : "")} role={onTipp ? "button" : undefined} tabIndex={onTipp ? 0 : undefined} aria-label={o.name} aria-pressed={onTipp ? an : undefined}
      onClick={onTipp} onKeyDown={(e) => { if (onTipp && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); onTipp(); } }}>
      <circle cx={x} cy={y} r={25} className="schatzk-ring" />
      {o.id === "eiche" && <><rect x={x - 3} y={y} width={6} height={13} className="schatzk-stamm" /><circle cx={x - 7} cy={y - 3} r={9} className="schatzk-baum" /><circle cx={x + 7} cy={y - 3} r={9} className="schatzk-baum" /><circle cx={x} cy={y - 10} r={10} className="schatzk-baum" /></>}
      {o.id === "brunnen" && <><ellipse cx={x} cy={y + 4} rx={14} ry={9} className="schatzk-stein" /><ellipse cx={x} cy={y + 1} rx={9} ry={5} className="schatzk-wasser" /><path d={`M${x - 11} ${y + 2} V${y - 11} M${x + 11} ${y + 2} V${y - 11}`} className="schatzk-pfosten" /><path d={`M${x - 16} ${y - 9} L${x} ${y - 19} L${x + 16} ${y - 9}Z`} className="schatzk-dach" /></>}
      {o.id === "huette" && <><rect x={x - 12} y={y - 4} width={24} height={17} className="schatzk-haus" /><rect x={x - 3} y={y + 3} width={7} height={10} className="schatzk-stamm" /><polygon points={`${x - 16},${y - 3} ${x},${y - 18} ${x + 16},${y - 3}`} className="schatzk-dach" /></>}
      <circle cx={x} cy={y} r={3.5} className="schatzk-mitte" />
      <text x={x} y={y + 29} className="schatzk-name">{o.name}</text>
    </g>
  );
}

function Schnur({ m }: { m: Messung }) {
  return (
    <g className="schatzk-schnur" aria-hidden="true">
      {m.zu.map((z, i) => <line key={i} x1={px(m.p[0])} y1={py(m.p[1])} x2={px(z.pt[0])} y2={py(z.pt[1])} />)}
      <circle cx={px(m.p[0])} cy={py(m.p[1])} r={6} />
      {m.zu.map((z, i) => <text key={i} x={px(m.p[0] + (z.pt[0] - m.p[0]) * 0.55)} y={py(m.p[1] + (z.pt[1] - m.p[1]) * 0.55) - 4}>{komma(z.laenge)}</text>)}
    </g>
  );
}

const BEUTE = ["Krone", "Rubin", "Pokal"];
function Beute({ i, da }: { i: number; da: boolean }) {
  return (
    <span className={"schatzk-fach" + (da ? " da" : "")} title={da ? BEUTE[i] : "noch leer"}>
      <svg viewBox="0 0 40 34" width={40} height={34} aria-hidden="true">
        {i === 0 && <path d="M5 28 L3 8 L13 17 L20 4 L27 17 L37 8 L35 28Z" />}
        {i === 1 && <path d="M11 5 H29 L37 14 L20 31 L3 14Z M3 14 H37 M11 5 L20 31 L29 5" />}
        {i === 2 && <path d="M10 4 H30 Q30 20 20 21 Q10 20 10 4Z M10 8 H4 Q5 16 13 15 M30 8 H36 Q35 16 27 15 M20 21 V27 M12 31 H28 L26 27 H14Z" />}
      </svg>
    </span>
  );
}

function Runde({ runde, stufe, r, regal, muenzen }: { runde: SchatzRunde; stufe: number; r: Runden; regal: ReactNode; muenzen: (n: number) => void }) {
  const [bauten, setBauten] = useState<Bau[]>([]);
  const [werkzeug, setWerkzeug] = useState<Werkzeug | null>(null);
  const [wahl, setWahl] = useState<ObjektId | null>(null);
  const [wegWahl, setWegWahl] = useState<number[]>([]);
  const [radius, setRadius] = useState(2);
  const [versuch, setVersuch] = useState<{ ort: Ort; messung?: Messung; n: number } | null>(null);
  const [grab, setGrab] = useState<Pt | null>(null);
  const [loecher, setLoecher] = useState<Pt[]>([]);
  const [messung, setMessung] = useState<Messung | null>(null);
  const [gefunden, setGefunden] = useState<Pt | null>(null);
  const [fahne, setFahne] = useState<Pt | null>(null);
  /** frühes Graben: "an" = der Spaten ist gezückt, "weg" = der eine Versuch ist verbraucht */
  const [frueh, setFrueh] = useState<"frei" | "an" | "weg">("frei");
  const karte = useRef<SVGSVGElement | null>(null);
  const darfRaten = !werkzeug && bauten.length === 0;
  const hin = bauten.length;
  const alle = hin >= runde.hinweise.length;
  const sperre = r.wartet || r.vorbei || gefunden !== null;
  const gelegt = bauten.map((b) => ortAus(runde, b));
  const werkzeuge: Werkzeug[] = stufe >= 2 ? ["kreis", "gerade", "mittelsenkrechte", "winkelhalbierende"] : ["kreis", "gerade", "mittelsenkrechte"];

  const nimmWerkzeug = (w: Werkzeug) => { setWerkzeug(w); setWahl(null); setWegWahl([]); setVersuch(null); if (frueh === "an") { setFrueh("frei"); setGrab(null); } };
  const zueckeSpaten = () => { setFrueh(frueh === "an" ? "frei" : "an"); setWerkzeug(null); setWahl(null); setWegWahl([]); setVersuch(null); setGrab(null); };

  /** Truhe heben: Münzen für den Schatz, die Fahne und frühes Graben */
  const gehoben = (gespart: number) => {
    klang("fanfare");
    setGefunden(runde.schatz); setMessung(null); setGrab(null);
    const d = fahne ? abstand(fahne, runde.schatz) : null;
    const nase = d === null ? 0 : fahnenMuenzen(d);
    const summe = SCHATZ_MUENZEN.schatz + nase + gespart * SCHATZ_MUENZEN.frueh;
    muenzen(summe);
    if (karte.current) funken(karte.current, { anzahl: 18 + gespart * 14 + nase / 3, weite: 170, farben: ["#f2c53d", "#ffe28a", "#c9922a"] });
    const fahnenText = d === null ? "" : d <= 0.7 ? " Deine Fahne stand genau richtig: Spürnase!" : ` Deine Fahne lag ${komma(d)} Kästchen daneben.`;
    r.richtig(`${gespart ? "Frech und richtig, früh gegraben!" : "Die Truhe! Hier schneiden sich alle Orte."}${fahnenText} Plus ${summe} Münzen.`);
  };

  const baue = (b: Bau) => {
    if (sperre || alle) return;
    const p = pruefeBau(runde, hin, b);
    setWahl(null); setWegWahl([]);
    if (p.ok) {
      klang("plopp");
      setBauten([...bauten, b]); setWerkzeug(null); setVersuch(null);
      r.gut(p.text);
    } else {
      setVersuch({ ort: ortAus(runde, b), messung: p.messung, n: (versuch?.n ?? 0) + 1 });
      r.falsch(p.text);
    }
  };

  const tippeObjekt = (id: ObjektId) => {
    if (sperre || !werkzeug || werkzeug === "winkelhalbierende") return;
    setVersuch(null);
    if (werkzeug === "kreis") { setWahl(wahl === id ? null : id); return; }
    if (wahl === null) { setWahl(id); return; }
    if (wahl === id) { setWahl(null); return; }
    baue({ werkzeug, a: wahl, b: id });
  };

  const tippeWeg = (i: number) => {
    if (sperre || werkzeug !== "winkelhalbierende" || wegWahl.includes(i)) return;
    if (wegWahl.length === 0) setWegWahl([i]);
    else baue({ werkzeug: "winkelhalbierende" });
  };

  const tippKarte = (e: React.MouseEvent<SVGSVGElement>) => {
    if (sperre || (!alle && !darfRaten && frueh !== "an")) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (((e.clientX - rect.left) / rect.width) * W - RAND) / E;
    const y = GITTER - (((e.clientY - rect.top) / rect.height) * W - RAND) / E;
    if (x < 0 || x > GITTER || y < 0 || y > GITTER) return;
    if (!alle && frueh !== "an") { setFahne([x, y]); klang("plopp"); return; }
    setGrab([x, y]); setMessung(null);
  };

  const graben = () => {
    if (sperre || !grab) return;
    if (!alle) {
      if (frueh !== "an") return;
      const gespart = runde.hinweise.length - hin;
      setFrueh("weg");
      if (fruehTreffer(runde, grab)) {
        // die fehlenden Linien zur Kontrolle einzeichnen
        setBauten(runde.hinweise.map((h, i) => bauten[i] ?? h.loesung));
        gehoben(gespart);
        return;
      }
      setLoecher([...loecher, grab]);
      setGrab(null);
      r.daneben("Nur Sand. Der schnelle Spaten ist kaputt, das kostet kein Herz. Konstruiere weiter, dann findest du die Stelle.");
      return;
    }
    const ziele = runde.objekte.map((o) => ({ pt: o.pt, laenge: abstand(grab, o.pt) }));
    if (pruefeGrabung(gelegt, grab)) {
      if (!pruefeZusatz(runde, grab)) {
        const z = runde.zusatz!;
        setLoecher([...loecher, grab]);
        setMessung({ p: grab, zu: [ziele[runde.objekte.findIndex((o) => o.id === z.naeher)], ziele[runde.objekte.findIndex((o) => o.id === z.als)]] });
        setGrab(null);
        r.falsch("Hier kreuzen sich die Linien zwar, aber denk an die Flaschenpost. Miss beide Abstände auf der Karte.");
        return;
      }
      gehoben(0);
      return;
    }
    const auf = aufOrten(gelegt, grab);
    const nicht = auf.map((b, i) => (b ? 0 : i + 1)).filter(Boolean);
    if (nicht.length === 0) { r.info("Ganz nah dran. Tippe genauer auf die Kreuzung der Linien."); return; }
    setLoecher([...loecher, grab]);
    setGrab(null);
    r.falsch(nicht.length === auf.length
      ? "Nur Sand. Dein Loch liegt auf keiner deiner Linien."
      : `Nur Sand. Dein Loch liegt nicht auf der Linie zu Hinweis ${nicht.join(" und ")}. Der Schatz liegt auf allen.`);
  };

  const schritt = gefunden ? "Gefunden! Gleich geht die nächste Karte auf."
    : alle ? "Tippe auf die Stelle, wo der Schatz liegt, und grabe."
    : frueh === "an" ? "Ein Versuch: Tippe genau auf die Stelle, wo die übrigen Hinweise sich treffen."
    : !werkzeug ? `Konstruiere den Ort zu Hinweis ${hin + 1}. Wähle zuerst ein Werkzeug.`
    : werkzeug === "kreis" ? (wahl ? "Stelle den Radius ein und zieh den Kreis." : "Tippe auf der Karte den Ort an, der in der Mitte liegt.")
    : werkzeug === "winkelhalbierende" ? `Tippe auf der Karte ${wegWahl.length ? "den zweiten" : "beide"} Weg${wegWahl.length ? "" : "e nacheinander"} an.`
    : wahl ? "Tippe jetzt den zweiten Ort an." : "Tippe auf der Karte zwei Orte nacheinander an.";

  return (
    <div className="ik-layout schatzk">
      <div className="ik-oben">
        <Auftrag angaben={darfRaten && !gefunden && frueh !== "an" ? (fahne ? "Deine Fahne steckt. Jetzt konstruieren!" : "Schätze zuerst: Tippe deine Fahne auf die Karte. Je näher, desto mehr Münzen.") : undefined}>{schritt}</Auftrag>
        <Rueckmeldung r={r} />
      </div>
      <div className="ik-karte">
        <svg ref={karte} viewBox={`0 0 ${W} ${W}`} className="schatzk-svg" role="group" aria-label="Schatzkarte mit Gitter" onClick={tippKarte}>
          <defs><clipPath id="schatzk-clip"><rect x={px(0)} y={py(GITTER)} width={B} height={B} /></clipPath></defs>
          <InselGrund b={B} rand={RAND} />
          {Array.from({ length: GITTER + 1 }, (_, i) => (
            <g key={i}><line x1={px(i)} x2={px(i)} y1={py(0)} y2={py(GITTER)} className="schatzk-gitter" /><line x1={px(0)} x2={px(GITTER)} y1={py(i)} y2={py(i)} className="schatzk-gitter" /></g>
          ))}
          <Palme x={28} y={70} s={0.95} /><Palme x={W - 26} y={W - 22} s={1.1} spiegel /><Palme x={30} y={W - 24} s={0.8} />
          <Kompass x={W - 32} y={40} r={22} /><Schiff x={W / 2 + 90} y={42} />
          <g clipPath="url(#schatzk-clip)">
            {runde.wege && [runde.wege.d1, runde.wege.d2].map((d, i) => {
              const ort: Ort = { typ: "gerade", p: runde.wege!.q, d, halb: true };
              const l = Math.hypot(d[0], d[1]);
              const waehlbar = werkzeug === "winkelhalbierende" && !sperre;
              const x2 = px(runde.wege!.q[0] + (18 * d[0]) / l), y2 = py(runde.wege!.q[1] + (18 * d[1]) / l);
              return (
                <g key={i} className={"schatzk-weggruppe" + (waehlbar ? " tippbar" : "") + (wegWahl.includes(i) ? " an" : "")}>
                  <OrtZeichen ort={ort} klasse="schatzk-weg" />
                  <OrtZeichen ort={ort} klasse="schatzk-wegmitte" />
                  {waehlbar && <line x1={px(runde.wege!.q[0])} y1={py(runde.wege!.q[1])} x2={x2} y2={y2} className="schatzk-weg-treffer" role="button" tabIndex={0} aria-label={`Weg ${i + 1}`} onClick={() => tippeWeg(i)} onKeyDown={(e) => { if (e.key === "Enter") tippeWeg(i); }} />}
                </g>
              );
            })}
            {versuch && <g key={versuch.n}><OrtZeichen ort={versuch.ort} klasse="schatzk-falsch" /></g>}
            {werkzeug === "kreis" && wahl && <OrtZeichen ort={{ typ: "kreis", m: objekt(runde, wahl).pt, r: radius }} klasse="schatzk-vorschau" />}
            {gelegt.map((o, i) => <OrtZeichen key={i} ort={o} klasse={FARBE[i % 3] + " neu"} />)}
          </g>
          {werkzeug === "kreis" && wahl && <line x1={px(objekt(runde, wahl).pt[0])} y1={py(objekt(runde, wahl).pt[1])} x2={px(objekt(runde, wahl).pt[0] + radius)} y2={py(objekt(runde, wahl).pt[1])} className="schatzk-radius" />}
          {runde.wege && [runde.wege.d1, runde.wege.d2].map((d, i) => {
            const l = Math.hypot(d[0], d[1]);
            const t = [3, 2.4, 1.8, 1.2].find((k) => { const x = runde.wege!.q[0] + (k * d[0]) / l, y = runde.wege!.q[1] + (k * d[1]) / l; return x > 0.6 && x < GITTER - 0.6 && y > 0.3 && y < GITTER - 0.3; }) ?? 0.9;
            return <text key={i} x={px(runde.wege!.q[0] + (t * d[0]) / l)} y={py(runde.wege!.q[1] + (t * d[1]) / l) + 5} className="schatzk-weg-text">Weg {i + 1}</text>;
          })}
          {runde.objekte.map((o) => <Glyphe key={o.id} o={o} an={wahl === o.id} onTipp={werkzeug && werkzeug !== "winkelhalbierende" && !sperre ? () => tippeObjekt(o.id) : undefined} />)}
          {gefunden && fahne && abstand(fahne, gefunden) > 0.7 && <line x1={px(fahne[0])} y1={py(fahne[1])} x2={px(gefunden[0])} y2={py(gefunden[1])} className="schatzk-daneben" />}
          {versuch?.messung && <Schnur m={versuch.messung} />}
          {messung && <Schnur m={messung} />}
          {fahne && (
            <g aria-label="Deine Fahne" transform={`translate(${px(fahne[0])} ${py(fahne[1])})`}>
              <g className="schatzk-fahne"><ellipse rx={9} ry={3.5} className="ik-schatten" /><path d="M0 0 V-34" className="ik-mast" /><path d="M1 -34 L22 -28 L1 -20Z" className="ik-flagge" /></g>
            </g>
          )}
          {loecher.map((p, i) => <Loch key={i} x={px(p[0])} y={py(p[1])} fund={i} />)}
          {grab && !gefunden && (
            <g aria-hidden="true" className="schatzk-spaten" transform={`translate(${px(grab[0])} ${py(grab[1])})`}>
              <path d="M-11 -11 L11 11 M-11 11 L11 -11" />
              <circle r={17} />
            </g>
          )}
          {gefunden && <Truhe x={px(gefunden[0])} y={py(gefunden[1])} />}
        </svg>
      </div>
      <div className="ik-seite">
        {runde.hinweise.map((h, i) => i < hin && (
          <details key={i} className={"schatzk-hinweis erledigt " + FARBE[i % 3]}>
            <summary><strong>Hinweis {i + 1}</strong> <span className="schatzk-gebaut"><WerkzeugBild w={bauten[i].werkzeug} /> {NAME[bauten[i].werkzeug]}</span></summary>
            <p>{h.text}</p>
          </details>
        ))}
        {!alle && !gefunden && <div className="schatzk-hinweis aktuell"><p><strong>Hinweis {hin + 1}.</strong> {runde.hinweise[hin].text}</p></div>}
        {runde.zusatz && <div className="schatzk-hinweis schatzk-post"><p><ScrollText size={18} aria-hidden="true" /> <strong>Flaschenpost.</strong> {runde.zusatz.text}</p></div>}
        {!alle && !gefunden && (
          <div className="schatzk-werkzeuge" role="group" aria-label="Werkzeuge">
            {werkzeuge.map((w) => (
              <button key={w} type="button" className={"schatzk-wz" + (w === werkzeug ? " an" : "")} aria-pressed={w === werkzeug} onClick={() => nimmWerkzeug(w)} disabled={sperre}>
                <WerkzeugBild w={w} /><span>{NAME[w]}</span>
              </button>
            ))}
          </div>
        )}
        {werkzeug === "kreis" && wahl && !alle && (
          <div className="schatzk-radiusleiste">
            <span>Radius</span>
            <button type="button" className="button sm-knopf" onClick={() => setRadius((v) => Math.max(1, v - 1))} disabled={radius <= 1} aria-label="Radius kleiner"><Minus size={20} aria-hidden="true" /></button>
            <strong aria-live="polite">{radius}</strong>
            <button type="button" className="button sm-knopf" onClick={() => setRadius((v) => Math.min(12, v + 1))} disabled={radius >= 12} aria-label="Radius größer"><Plus size={20} aria-hidden="true" /></button>
            <button type="button" className="button primary" onClick={() => baue({ werkzeug: "kreis", m: wahl, r: radius })} disabled={sperre}>Kreis ziehen</button>
          </div>
        )}
        {(alle || frueh === "an") && !gefunden && (
          <button type="button" className="button primary big schatzk-graben" onClick={graben} disabled={sperre || !grab}><Shovel size={20} aria-hidden="true" /> Hier graben</button>
        )}
        {!alle && !gefunden && hin > 0 && frueh !== "weg" && (
          <button type="button" className={"button schatzk-frueh" + (frueh === "an" ? " an" : "")} aria-pressed={frueh === "an"} onClick={zueckeSpaten} disabled={sperre}>
            <Shovel size={18} aria-hidden="true" /> {frueh === "an" ? "Lieber weiter konstruieren" : `Jetzt schon graben: plus ${(runde.hinweise.length - hin) * SCHATZ_MUENZEN.frueh} Münzen`}
          </button>
        )}
        {runde.hinweise.map((h, i) => i > hin && !gefunden && <div key={i} className="schatzk-hinweis spaeter"><p><strong>Hinweis {i + 1}.</strong> {h.text}</p></div>)}
        {regal}
      </div>
    </div>
  );
}

export function Schatzkarte({ stufe, onFertig }: SoloProps) {
  const spez = SCHATZ_SPEZ[stufe];
  const ende = useBeute(onFertig);
  const r = useRunden({ runden: spez.runden, fehler: spez.fehler, onFertig: ende.fertig, pause: 3400 });
  const [runden] = useState(() => { const rnd = zufall(); return rundenArten(stufe, rnd).map((m) => erzeugeSchatzRunde(stufe, rnd, m)); });
  const [muenzen, setMuenzen] = useState(0);
  const beute = r.punkte?.length ?? 0;
  const hoechst = spez.muster.reduce((s, m) => s + SCHATZ_MUENZEN.schatz + fahnenMuenzen(0) + (m.length - 1) * SCHATZ_MUENZEN.frueh, 0);
  return (
    <div className="schatzk-spiel">
      <RundenKopf r={r} extra={<span className="sm-runde" aria-label={`${muenzen} Münzen`}><Muenze /> {muenzen}</span>} />
      <Runde key={r.runde} runde={runden[Math.min(r.runde, spez.runden - 1)]} stufe={stufe} r={r} muenzen={(n) => setMuenzen((v) => v + n)}
        regal={<div className="schatzk-regal" role="img" aria-label={`Schatzregal: ${beute} von ${spez.runden} Schätzen`}>{BEUTE.map((_, i) => <Beute key={i} i={i} da={i < beute} />)}</div>} />
      {ende.ende && (
        <Beuteschluss spiel={`schatzkarte-${stufe}`} wert={muenzen} einheit="Münzen" titel={ende.ende.geschafft ? "Deine Schatzbeute" : "Das hast du gerettet"} onWeiter={ende.weiter}>
          <p>Dein Rang: <strong>{rang(muenzen, hoechst, ["Schiffsjunge", "Kartenzeichner", "Schatzmeister"])}</strong> (höchstens {hoechst} Münzen)</p>
        </Beuteschluss>
      )}
    </div>
  );
}
