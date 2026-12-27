// Ansicht der Brettart „spiegeln“: Achse über zwei Gitterpunkte legen (antippen oder ziehen), der Buchstabe klappt sofort um, ein blasser Abdruck bleibt.
// Geht ein Zug nicht, zeigt ein gestrichelter Umriss, wo die Karte gelandet wäre. Nach „Prüfen“ läuft der ganze Weg noch einmal ab.
import { useEffect, useRef, useState } from "react";
import { gleicherPunkt, type Punkt } from "../../content/knobel";
import { achsenEnden, achsenText, achseDurch, kartenHindernis, spiegele, spiegelWeg, START_LAGE, type Achse, type Kartenlage, type SpiegelnBrett } from "../../content/knobel/art-spiegeln";
import { Ebene, Gitter } from "./Ebene";
import { FUSS, MitFuss, useHinweis, useZug } from "./EbenenTeile";
import { useAblauf, useLage } from "./lage";
import type { BrettProps } from "./typen";
import "./spiegeln.css";

/** Buchstaben als Linien auf der Karte (Mitte 0 | 0, y nach unten) */
const BUCHSTABEN: Record<SpiegelnBrett["buchstabe"], string> = {
  F: "M-.4 .68V-.68H.46M-.4 -.04H.28", G: "M.46 -.42A.56 .68 0 1 0 .5 .34V.06H.08", J: "M.34 -.68V.26A.38 .42 0 0 1 -.42 .3", L: "M-.36 -.68V.66H.46",
  P: "M-.38 .68V-.68H.1A.36 .38 0 0 1 .1 .1H-.38", R: "M-.4 .68V-.68H.08A.36 .37 0 0 1 .08 .08H-.4M.06 .08L.46 .68",
};
const matrix = ({ bei: [x, y], lage: [a, b, c, d] }: Kartenlage) => `matrix(${a} ${-c} ${-b} ${d} ${x} ${-y})`;
/** Klappen um die Achse: Anteil u von 0 bis 1 */
const klappe = (von: Kartenlage, nach: Kartenlage, t: number): Kartenlage => {
  const u = (1 - Math.cos(Math.PI * t)) / 2, m = (a: number, b: number) => a + (b - a) * u;
  return { bei: [m(von.bei[0], nach.bei[0]), m(von.bei[1], nach.bei[1])], lage: von.lage.map((x, i) => m(x, nach.lage[i])) as Kartenlage["lage"] };
};
const Karte = ({ brett, bei, klasse, strich }: { brett: SpiegelnBrett; bei: Kartenlage; klasse: string; strich: number }) => (
  <g className={`karte ${klasse}`} transform={matrix(bei)}><rect x={-1} y={-1} width={2} height={2} rx={0.12} strokeWidth={strich} /><path d={BUCHSTABEN[brett.buchstabe]} /></g>
);

export default function SpiegelnAnsicht({ brett, stand, onStand }: BrettProps<SpiegelnBrett>) {
  const g = brett.groesse, flaeche = { xMin: 0, xMax: g, yMin: 0, yMax: g, rand: 0.16 }, achsen = stand.achsen, stelle = JSON.stringify(achsen), weg = spiegelWeg(brett, achsen);
  const zahl = useRef(achsen.length), neu = achsen.length > zahl.current;
  useEffect(() => { zahl.current = achsen.length; });
  const zug = useZug(stelle, 0.55, neu), t = useAblauf(), { ablauf, tipps = 0 } = useLage(), [hinweis, sag] = useHinweis(stelle), noch = brett.hoechstens - achsen.length;
  const [anfang, setAnfang] = useState<{ p: Punkt; zu: string } | null>(null), [strich, setStrich] = useState<Achse | null>(null), [abgelehnt, setAbgelehnt] = useState<{ a: Achse; n: number } | null>(null);
  const a = anfang?.zu === stelle ? anfang.p : null, fertig = ablauf?.status === "ok" && t === 1;

  const lege = (von: Punkt, nach: Punkt) => {
    const achse = achseDurch(von, nach, !!brett.schraeg);
    setAnfang(null);
    if (!achse) return;
    if (noch <= 0) { sag(`Alle ${brett.hoechstens} Achsen liegen schon. „Zurück“ nimmt die letzte weg.`); return; }
    const grund = kartenHindernis(brett, spiegele(achse, weg.at(-1)!.bei));
    if (grund) { sag(grund === "rand" ? "Der Buchstabe würde aus dem Feld fallen." : "Der Buchstabe würde im Teich landen."); setAbgelehnt({ a: achse, n: (abgelehnt?.n ?? 0) + 1 }); return; }
    onStand?.({ art: "spiegeln", achsen: [...achsen, achse] });
  };
  const tippe = (p: Punkt) => {
    if (a) { lege(a, p); return; }
    if (noch <= 0) { sag(`Alle ${brett.hoechstens} Achsen liegen schon. „Zurück“ nimmt die letzte weg.`); return; }
    setAbgelehnt(null);
    setAnfang({ p, zu: stelle });
  };
  // wo der Buchstabe gerade ist: im Ablauf auf dem Weg, sonst am Ende (oder beim Umklappen)
  const n = achsen.length, laeuft = t !== null && t < 1, s = laeuft ? Math.min(n - 1, Math.floor(t * n)) : n - 1, u = laeuft ? Math.max(0, Math.min(1, (t * n - s) * 1.25 - 0.12)) : zug;
  const jetzt = n ? klappe(weg[s], weg[s + 1], u) : weg[0], letzte = weg.at(-1)!;
  const Linie = ({ achse, klasse, px, muster }: { achse: Achse; klasse: string; px: number; muster?: string }) => { const [[x, y], [v, w]] = achsenEnden(achse, g); return <line className={`achse ${klasse}`} x1={x} y1={-y} x2={v} y2={-w} strokeWidth={3 / px} strokeDasharray={muster} />; };
  return (
    <MitFuss
      klasse="knb-spiegeln" spielt={!!onStand} hinweis={hinweis} noch={noch} von={brett.hoechstens} wort={["Achse", "Achsen"]}
      mehr={a ? <p className="knb-noch">Durch welchen Punkt geht die Achse noch?</p> : undefined}
      feld={
        <Ebene
          klasse="knb-spiegelfeld" flaeche={flaeche} erlaubt={{ gitter: 1 }} spielt={!!onStand} fuss={FUSS}
          name={`Feld ${g} mal ${g}. Buchstabe ${brett.buchstabe}, Mitte jetzt bei ${letzte.bei.join(" | ")}, Umriss bei ${brett.ziel.join(" | ")}. ${achsen.map((x, i) => `Achse ${i + 1}: ${achsenText(x)}.`).join(" ")}`}
          onTipp={tippe} onAufziehen={(von, nach, ende) => { setAnfang(null); setAbgelehnt(null); if (ende) { setStrich(null); lege(von, nach); } else setStrich(achseDurch(von, nach, !!brett.schraeg)); }}
        >
          {({ px, ring }) => {
            const vor = strich ?? (a && ring && !gleicherPunkt(a, ring) ? achseDurch(a, ring, !!brett.schraeg) : null), weggefallen = hinweis && abgelehnt ? abgelehnt.a : null;
            return (
              <>
                <rect className="wiese" x={0} y={-g} width={g} height={g} rx={0.1} />
                {brett.teich?.map(([x, y]) => <g key={`${x}|${y}`} className="teich" transform={`translate(${x} ${-y - 1})`}><rect width={1} height={1} /><path d="M.14 .36Q.32 .22 .5 .36T.86 .36M.14 .68Q.32 .54 .5 .68T.86 .68" strokeWidth={0.06} /></g>)}
                <Gitter flaeche={flaeche} />
                <Karte brett={brett} bei={{ bei: brett.ziel, lage: brett.lage }} klasse={"umriss" + (fertig ? " da" : "")} strich={2.5 / px} />
                {(laeuft ? weg.slice(0, s + 1) : weg.slice(0, -1)).map((l, i) => <Karte key={i} brett={brett} bei={l} klasse="abdruck" strich={1.5 / px} />)}
                {achsen.map((x, i) => (!laeuft || i <= s) && <Linie key={i} achse={x} klasse={laeuft && i === s ? "an" : ""} px={px} />)}
                {tipps >= 3 && brett.tipp && <Linie achse={brett.tipp} klasse="tipp" px={px} muster={`${8 / px} ${6 / px}`} />}
                <Karte brett={brett} bei={jetzt} klasse={"jetzt" + (fertig ? " da" : "")} strich={2 / px} />
                {weggefallen && <><Linie achse={weggefallen} klasse="nein" px={px} muster={`${5 / px} ${5 / px}`} /><Karte brett={brett} bei={{ bei: spiegele(weggefallen, letzte.bei), lage: START_LAGE }} klasse="nein" strich={2.5 / px} /></>}
                {vor && <Linie achse={vor} klasse="vor" px={px} muster={`${9 / px} ${6 / px}`} />}
                {a && <circle className="anfang" cx={a[0]} cy={-a[1]} r={7 / px} />}
              </>
            );
          }}
        </Ebene>
      }
    />
  );
}
