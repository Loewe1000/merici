// Spiel „Kollisionskurs“ (Q Kapitel 5): Zwei Drohnen fliegen wirklich im Raum auf ihren Geraden. Drohne 1 ist mit einem
// Paket ausgerissen, Drohne 2 soll sie fangen. Das Kind entscheidet durch Rechnen, ob und wann sie sich treffen, und
// ändert Start oder Richtung. Regeln: ../kollision.ts, 3D: kollision3d/szene.ts,
// ohne WebGL: kollision3d/Plan2D.tsx.
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { FastForward, Play, RotateCcw } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { wenigBewegung } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import { Buehne3D } from "@schule/luecken/src/ui/spiele3d";
import { RichText } from "../../ui/content/richText";
import { Auftrag, RundenKopf, Rueckmeldung, useRunden, zufall } from "./runden";
import {
  KOLLISION_STUFEN, NAH, abstand, aendertStart, aufloesung, bahnVorher, befund, flugEnde, kollisionsSpiel, ort1, ort2, pruefeFix, pruefeUrteil,
  schritte, schrittPunkte, vecText, zahlT, type Bahn, type KRunde, type Schritt, type Urteil, type Vec,
} from "../kollision";
import type { SzenenDaten } from "./kollision3d/szene";
import { Plan2D } from "./kollision3d/Plan2D";
import { Zahlen, leseFeld, type FeldDef } from "./kollision3d/Zahlen";
import { Flucht, liesRekord, merkeRekord } from "./kollision3d/Flucht";
import "./kollision.css";

const szene = () => import("./kollision3d/szene");
/** echte Millisekunden je Sekunde Spielzeit */
const TEMPO = 850;

const tex = (n: number) => zahlT(n).replace("−", "-").replace(",", "{,}");
const spalte = (v: (number | string)[]) => `\\begin{pmatrix}${v.map((x) => (typeof x === "number" ? tex(x) : x)).join("\\\\")}\\end{pmatrix}`;

const Formeln = memo(function Formeln({ r, schritt }: { r: KRunde; schritt: Schritt }) {
  const t2 = r.stufe === 3 ? "t" : "s";
  const fix = schritt === "fix";
  const lauf2 = r.d ? `(t - ${r.d})` : "t";
  const g1 = `\\vec{x} = ${spalte(r.A)} + t \\cdot ${spalte(r.u)}`;
  const g2 = !fix ? `\\vec{x} = ${spalte(r.B)} + ${t2} \\cdot ${spalte(r.v)}`
    : r.art === "nie" ? `\\vec{x} = ${spalte(r.B)} + s \\cdot ${spalte([r.v[0], r.v[1], "a"])}`
    : aendertStart(r) ? `\\vec{x} = ${spalte(["b_1", "b_2", "b_3"])} + ${lauf2} \\cdot ${spalte(r.v)}`
    : `\\vec{x} = ${spalte(r.B)} + ${lauf2} \\cdot ${spalte(["v_1", "v_2", "v_3"])}`;
  return (
    <div className="kk-formeln" role="group" aria-label="Gleichungen der Drohnen">
      <div className="kk-formel k1"><strong>Drohne 1 (Ausreißer)</strong><RichText text={`$${g1}$`} /></div>
      <div className="kk-formel k2"><strong>Drohne 2 (Fänger)</strong><RichText text={`$${g2}$`} /></div>
    </div>
  );
});

function auftragText(r: KRunde, schritt: Schritt): { satz: string; angaben: string } {
  if (schritt === "urteil") {
    return r.stufe === 1
      ? { satz: `Die Bahnen kreuzen sich in S${vecText(r.S)}. Erwischt Drohne 2 die Ausreißerin dort?`, angaben: "Nach wie vielen Sekunden ist jede Drohne in S? t gehört zu Drohne 1, s zu Drohne 2. Beide starten bei 0." }
      : { satz: "Erwischt Drohne 2 die Ausreißerin?", angaben: "Finde t und s aus x₁ und x₂. Dann die Höhe x₃ jeder Drohne zu ihrer Zeit." };
  }
  if (r.art === "verpasst") {
    return r.T === r.t1
      ? { satz: `Fang sie in S! Von welchem Punkt muss Drohne 2 starten?`, angaben: `Drohne 1 ist nach ${r.t1} s in S. Die Richtung von Drohne 2 bleibt, beide starten bei 0.` }
      : { satz: `Neuer Plan: Fang sie genau nach ${r.T} s! Von wo muss Drohne 2 starten?`, angaben: "Die Richtung von Drohne 2 bleibt, beide starten bei 0." };
  }
  if (r.art === "nie") return { satz: "Die Höhe passt nicht. Welche Steigung a braucht Drohne 2?", angaben: "Nur die dritte Richtungszahl darf sich ändern." };
  if (r.art === "start") return { satz: `Fang die Ausreißerin bei t = ${r.T} s!`, angaben: `Drohne 2 startet erst bei t = ${r.d} s. Von welchem Punkt muss sie starten? Ihre Richtung bleibt.` };
  if (r.art === "richtung") return { satz: `Fang die Ausreißerin bei t = ${r.T} s! Welche Richtung braucht Drohne 2?`, angaben: "Die Richtung ist der Weg in einer Sekunde. Beide starten bei t = 0." };
  return { satz: `Fang die Ausreißerin bei t = ${r.T} s!`, angaben: `Drohne 2 startet erst bei t = ${r.d} s. Welche Richtung braucht sie?` };
}

const fixFelder = (r: KRunde): { felder: FeldDef[]; vektor?: string } => {
  if (r.art === "nie") return { felder: [{ name: "k", label: "a" }] };
  const n = aendertStart(r) ? "b" : "v";
  return { felder: [1, 2, 3].map((i) => ({ name: `w${i}`, label: `${n}${"₁₂₃"[i - 1]}` })), vektor: aendertStart(r) ? "Start" : "Richtung" };
};

const urteilFelder = (r: KRunde): FeldDef[] => r.stufe === 1
  ? [{ name: "t", label: "t (Drohne 1)" }, { name: "s", label: "s (Drohne 2)" }]
  : [{ name: "t", label: "t" }, { name: "s", label: "s" }, { name: "h1", label: "x₃ Drohne 1" }, { name: "h2", label: "x₃ Drohne 2" }];

interface Stand {
  runde: number;
  /** Index in schritte(r) */
  schritt: number;
  werte: Record<string, string>;
  aktiv: string;
  tau: number;
  fliegt: boolean;
  /** zuletzt geflogene Bahn von Drohne 2 */
  geflogen: Bahn | null;
  /** Bahnen sind aufgedeckt */
  offen: boolean;
}

const neu = (runde: number, r: KRunde): Stand => ({
  runde, schritt: 0, werte: {}, aktiv: schritte(r)[0] === "urteil" ? "t" : fixFelder(r).felder[0].name,
  tau: 0, fliegt: false, geflogen: null, offen: r.stufe === 1,
});

export function Kollisionskurs({ stufe, onFertig }: SoloProps) {
  const cfg = KOLLISION_STUFEN[stufe];
  const spiel = useMemo(() => kollisionsSpiel(stufe, zufall()), [stufe]);
  const lauf = useRunden({ runden: cfg.runden, fehler: cfg.fehler, onFertig, pause: 3800 });
  const index = Math.min(lauf.runde, spiel.length - 1);
  const r = spiel[index];
  const [alt, setStand] = useState<Stand>(() => neu(0, spiel[0]));
  const stand = alt.runde === index ? alt : neu(index, r);
  if (alt !== stand) setStand(stand);
  const schritt = schritte(r)[stand.schritt];
  const aendere = (teil: Partial<Stand>) => setStand((s) => ({ ...s, ...teil }));

  const raf = useRef<number | null>(null);
  const tempo = useRef(1);
  const [zeitlupe, setZeitlupe] = useState(false);
  // Punkte: zählt je gelöstem Schritt, im ersten Versuch mehr
  const [konto, setKonto] = useState({ punkte: 0, serie: 0, plus: 0 });
  const [rekord, setRekord] = useState(() => liesRekord(stufe));
  const [neuerRekord, setNeuerRekord] = useState(false);
  const patzer = useRef(false);
  useEffect(() => {
    if (!lauf.vorbei || konto.punkte <= rekord) return;
    merkeRekord(stufe, konto.punkte);
    setRekord(konto.punkte);
    setNeuerRekord(true);
  }, [lauf.vorbei, konto.punkte, rekord, stufe]);
  const zaehle = () => {
    const erster = !patzer.current;
    patzer.current = false;
    setKonto((k) => {
      const serie = erster ? k.serie + 1 : 0;
      const plus = schrittPunkte(erster, serie);
      return { punkte: k.punkte + plus, serie, plus };
    });
  };
  const stopp = () => { if (raf.current != null) cancelAnimationFrame(raf.current); raf.current = null; };
  useEffect(() => stopp, [index]);

  // nach dem Aufdecken ändert sich nichts mehr an der Rechnung, bis der Flug zu Ende ist
  const gesperrt = stand.fliegt || lauf.wartet || lauf.vorbei;

  /** leise: nur noch einmal ansehen, die Rückmeldung bleibt stehen */
  const fliege = (bahn: Bahn, danach: () => void, teil: Partial<Stand> = {}, leise = false) => {
    stopp();
    tempo.current = 1;
    const ende = flugEnde(r, bahn);
    const b = befund(r, bahn, ende);
    aendere({ ...teil, geflogen: bahn, tau: 0, fliegt: true, offen: true });
    if (!leise) lauf.info("Die Drohnen fliegen …");
    const ruhig = wenigBewegung();
    let vor = 0, tau = 0, gewarnt = false, gekracht = false;
    const tick = (jetzt: number) => {
      const dt = vor ? Math.min(100, jetzt - vor) : 0;
      vor = jetzt;
      // Zeitlupe kurz vor und beim Fang (nicht, wenn jemand „Schneller“ getippt hat)
      const langsam = !ruhig && tempo.current === 1 && b.treff !== null && tau > b.treff - 0.6 && tau < b.treff + 0.25;
      setZeitlupe(langsam);
      tau = ruhig ? ende : Math.min(ende, tau + (dt / TEMPO) * tempo.current * (langsam ? 0.35 : 1));
      if (b.treff !== null && tau >= b.treff && !gekracht) { gekracht = true; klang("fanfare"); }
      if (b.treff === null && !gewarnt && abstand(ort1(r, tau), ort2(bahn, tau)) < NAH) { gewarnt = true; klang("daneben"); }
      setStand((s) => ({ ...s, tau }));
      if (tau < ende) raf.current = requestAnimationFrame(tick);
      else { raf.current = null; setZeitlupe(false); aendere({ fliegt: false }); danach(); }
    };
    // ein Bild Zeit, damit die Drohnen erst am Start stehen
    raf.current = requestAnimationFrame(tick);
  };
  const schneller = () => { tempo.current = 4; };

  /** falsche Antwort; ohne weitere Versuche mit Auflösung */
  const falsch = (text: string) => {
    patzer.current = true;
    setKonto((k) => ({ ...k, serie: 0, plus: 0 }));
    lauf.falsch(lauf.fehler + 1 > lauf.fehlerMax ? `${text} ${aufloesung(r, schritt)}` : text);
  };

  const entscheide = (wahl: Urteil) => {
    if (gesperrt) return;
    const lies = (name: string) => leseFeld(stand.werte[name]);
    if (urteilFelder(r).some((f) => lies(f.name) === null)) { lauf.info("Erst rechnen: Füll alle Felder aus, dann entscheide."); return; }
    const p = pruefeUrteil(r, wahl, { t: lies("t"), s: lies("s"), h1: lies("h1"), h2: lies("h2") });
    if (!p.ok) { falsch(p.text); return; }
    const weiter = schritte(r).length > 1;
    fliege(bahnVorher(r)!, () => {
      zaehle();
      if (!weiter) { lauf.richtig(p.text); return; }
      lauf.gut(`${p.text} Jetzt änderst du Drohne 2.`);
      aendere({ schritt: 1, werte: {}, aktiv: fixFelder(r).felder[0].name });
    });
  };

  const fix = schritt === "fix" ? fixFelder(r) : null;
  const fixWerte = fix ? fix.felder.map((f) => leseFeld(stand.werte[f.name])) : [];
  const voll = fix !== null && fixWerte.every((w) => w !== null);

  const starte = () => {
    if (gesperrt || !fix) return;
    if (!voll) { lauf.info("Füll zuerst alle Felder aus."); return; }
    const werte = fixWerte as number[];
    const p = pruefeFix(r, werte);
    const luft = [p.bahn.B, ort2(p.bahn, flugEnde(r, p.bahn))];
    if (luft.some((q) => q[2] < 0 || q.some((c) => c < -8 || c > 25))) { falsch(`Damit verlässt Drohne 2 den Luftraum. ${p.text}`); return; }
    fliege(p.bahn, () => {
      if (!p.ok) { falsch(p.text); return; }
      zaehle();
      lauf.richtig(p.text);
    });
  };

  // Start von Drohne 2, wie eingestellt (nur der Startpunkt, nie die Bahn: sonst wäre Probieren billiger als Rechnen)
  let start2: Vec = r.B;
  if (schritt === "fix" && aendertStart(r)) start2 = [0, 1, 2].map((i) => Math.max(-2, Math.min(14, fixWerte[i] ?? r.B[i]))) as Vec;
  if (start2[2] < 0) start2 = [start2[0], start2[1], 0];

  const bahn = stand.geflogen ?? (bahnVorher(r) ? { ...bahnVorher(r)!, B: start2 } : null);
  const zeigeStart = stand.geflogen ? stand.geflogen.B : start2;
  const linie1 = stand.offen || r.stufe === 3;
  const linie2 = stand.geflogen !== null || r.stufe === 1 && schritt === "urteil";
  const zeigeS = r.stufe === 1;
  const schluessel = JSON.stringify([zeigeStart, bahn, linie1, linie2, zeigeS]);
  const entwischt = lauf.vorbei && lauf.fehler > lauf.fehlerMax;
  const daten: SzenenDaten = useMemo(
    () => ({ nr: index, runde: r, start2: zeigeStart, bahn, linie1, linie2, zeigeS, tau: stand.tau, entwischt }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [index, r, schluessel, stand.tau, entwischt],
  );

  const ende = flugEnde(r, stand.geflogen);
  const treff = stand.geflogen ? befund(r, stand.geflogen, ende).treff : null;
  const kracht = treff !== null && stand.tau >= treff - 1e-6;
  const dist = stand.geflogen && stand.tau > 0.05 ? abstand(ort1(r, stand.tau), ort2(stand.geflogen, stand.tau)) : Infinity;
  const nah = !kracht && dist < NAH;

  const setze = (name: string, wert: string) => {
    if (gesperrt) return;
    stopp();
    // neue Eingabe: Drohnen zurück an den Start
    setStand((s) => ({ ...s, werte: { ...s.werte, [name]: wert }, ...(schritt === "fix" ? { geflogen: null, tau: 0 } : {}) }));
  };
  const auftrag = auftragText(r, schritt);
  const pakete = lauf.punkte?.length ?? 0;

  return (
    <div className="kk">
      <RundenKopf r={lauf} />
      <Auftrag angaben={auftrag.angaben}>{auftrag.satz}</Auftrag>
      <div className="kk-spalten">
        <div className="kk-bild">
          <Flucht fehler={lauf.fehler} erlaubt={lauf.fehlerMax} pakete={pakete} runden={cfg.runden} gefangen={kracht}
            punkte={konto.punkte} plus={konto.plus} serie={konto.serie} rekord={rekord} neu={neuerRekord} />
          <div className={"kk-raum" + (nah ? " nah" : "") + (kracht ? " krach" : "")}>
            <Buehne3D<SzenenDaten> szene={szene} daten={daten} welt="weltraum" hoehe="var(--kk-hoehe)" rand={0.01} onTipp={schneller}
              label={`Luftraum: Drohne 1 startet bei ${vecText(r.A)}, Drohne 2 bei ${vecText(zeigeStart)}`} ersatz={<Plan2D d={daten} />} />
            <div className="kk-uhr" aria-hidden="true">t = {zahlT(Math.round(stand.tau * 10) / 10)} s</div>
            <div className="kk-warnung" role="status">
              {kracht ? <span className="krach">Gefangen!</span> : nah ? <span>Beinahe! Abstand {zahlT(Math.round(dist * 10) / 10)}</span> : null}
            </div>
            {zeitlupe && <div className="kk-zeitlupe" aria-hidden="true">Zeitlupe</div>}
            {stand.fliegt && (
              <button type="button" className="kk-schneller" onClick={schneller}><FastForward size={20} aria-hidden="true" /> Schneller</button>
            )}
            {stand.geflogen && !stand.fliegt && (
              <div className="kk-zeit">
                <button type="button" className="kk-nochmal" disabled={lauf.wartet && !lauf.vorbei} aria-label="Flug noch einmal ansehen"
                  onClick={() => fliege(stand.geflogen!, () => undefined, {}, true)}><RotateCcw size={20} aria-hidden="true" /></button>
                <input type="range" min={0} max={ende} step={0.1} value={stand.tau} aria-label="Zeit verschieben"
                  onChange={(e) => aendere({ tau: Number(e.target.value) })} />
              </div>
            )}
          </div>
        </div>
        <div className="kk-pult">
          <Formeln r={r} schritt={schritt} />
          <Rueckmeldung r={lauf} />
          {schritt === "urteil" ? (
            <>
              <Zahlen felder={urteilFelder(r)}
                werte={stand.werte} aktiv={stand.aktiv} gesperrt={gesperrt} setze={setze} waehle={(aktiv) => aendere({ aktiv })} />
              <div className="kk-wahl">
                <button type="button" className="button kk-urteil" disabled={gesperrt} onClick={() => entscheide("treffen")}>Sie treffen sich</button>
                <button type="button" className="button kk-urteil" disabled={gesperrt} onClick={() => entscheide("verpasst")}>{r.stufe === 1 ? "Sie verpassen sich" : "Nur die Bahnen kreuzen sich"}</button>
                {r.stufe === 2 && <button type="button" className="button kk-urteil" disabled={gesperrt} onClick={() => entscheide("nie")}>Die Bahnen treffen sich nie</button>}
              </div>
            </>
          ) : (
            <>
              <Zahlen felder={fix!.felder} vektor={fix!.vektor} werte={stand.werte} aktiv={stand.aktiv} gesperrt={gesperrt}
                setze={setze} waehle={(aktiv) => aendere({ aktiv })} enter={starte} />
              <button type="button" className="button primary big kk-los" disabled={gesperrt || !voll} onClick={starte}><Play size={20} aria-hidden="true" /> Flug starten</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
