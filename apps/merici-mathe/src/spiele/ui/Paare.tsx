// Spielbaustein „Paare finden“ (Memory). Verdeckte Karten im Raster; das Kind deckt der Reihe nach Karten auf (zwei bei Paaren,
// bis zu vier bei Quartetten). Gehören alle offenen Karten zusammen, bleiben sie offen; sonst nennt die Rückmeldung, warum es
// nicht passt, und die Karten drehen sich nach kurzer Zeit (oder beim nächsten Antippen) wieder um. Kein Zeitdruck.
// Regeln und Karten: ../paare.ts und die Erzeuger paare-*.ts. Wiederverwendung: <Paare aufgabe={…} onFertig={…} />.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { decke, deckeZu, neuerStand, type PaareAufgabe, type Stand } from "../paare";
import { Auftrag, Rueckmeldung, RundenKopf, useRunden } from "./runden";
import { KartenInhalt } from "./PaareKarten";
import "./paare.css";

/** Art der Karte, steht auf der Rückseite: so sucht man gezielt und deckt nicht zwei Karten derselben Art auf */
const ART: Record<string, string> = {
  bild: "Bild", bruch: "Bruch", dezimal: "Dezimalzahl", prozent: "Prozent", text: "Text", tabelle: "Tabelle", graph: "Graph",
  term: "Term", aufgabe: "Aufgabe", waage: "Waage", gleichung: "Gleichung", schritt: "Umformung", loesung: "Lösung",
};

/** Wie lange ein Fehlpaar offen bleibt, bevor es sich umdreht (ms). Ein Tipp auf eine andere Karte beendet es früher. */
const FEHL_ANZEIGE = 2800;

export function Paare({ aufgabe, onFertig, einheit = "Paare" }: { aufgabe: PaareAufgabe; onFertig: (geschafft: boolean) => void; einheit?: string }) {
  const r = useRunden({ runden: 1, fehler: aufgabe.fehlerMax, onFertig });
  const [stand, setStand] = useState<Stand>(neuerStand);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const verloren = r.vorbei && stand.gefunden.length < aufgabe.gruppen;

  const tippen = (index: number) => {
    if (r.vorbei) return;
    let st = stand;
    if (st.sperre) { if (timer.current) clearTimeout(timer.current); st = deckeZu(st); }
    const { stand: neu, folge } = decke(aufgabe, st, index);
    setStand(neu);
    if (folge.art === "auf" && st.offen.length === 0) r.info("");
    if (folge.art === "gruppe") {
      r.gut(aufgabe.gefunden(folge.gruppe) + (folge.fertig ? " Alles gefunden!" : ""));
      if (folge.fertig) r.beenden(true);
    }
    if (folge.art === "fehl") {
      // Konnte das Kind es nicht wissen, ist es Erkunden: Rückmeldung ohne Herzverlust
      const warum = aufgabe.warum(folge.a, folge.b);
      if (!folge.zaehlt) r.daneben(warum + " Das konntest du noch nicht wissen, dein Herz bleibt.");
      else r.falsch(folge.neu ? warum + " Die passende Karte war schon einmal offen." : warum);
      if (neu.fehler <= aufgabe.fehlerMax) timer.current = setTimeout(() => setStand((s) => deckeZu(s)), FEHL_ANZEIGE);
    }
  };

  return (
    <div className="pa">
      <RundenKopf r={r} />
      <Auftrag kennzahl={<>{einheit} gefunden: <strong>{stand.gefunden.length}</strong> von {aufgabe.gruppen}</>}>
        {aufgabe.groesse === 2 ? "Decke zwei Karten auf, die zusammengehören." : `Decke ${aufgabe.groesse} Karten auf, die zusammengehören.`}
      </Auftrag>
      <Rueckmeldung r={r} />
      <div className="pa-karten" style={{ "--pa-min": `${aufgabe.breite}px` } as CSSProperties}>
        {aufgabe.karten.map((k) => {
          const gefunden = stand.gefunden.includes(k.gruppe);
          const offen = stand.offen.includes(k.id);
          const zeigen = verloren && !gefunden && !offen;
          const sichtbar = gefunden || offen || zeigen;
          const klasse = "pa-karte" + (sichtbar ? " offen" : "") + (gefunden ? " gefunden" : "") + (offen && stand.sperre ? " fehl" : "") + (zeigen ? " zeigen" : "");
          return (
            <button key={k.id} type="button" className={klasse} onClick={() => tippen(k.id)} aria-label={sichtbar ? `Karte ${k.id + 1}: ${k.label}` : `Karte ${k.id + 1}, verdeckt, ${ART[k.sorte]}`}>
              <span className="pa-nr" aria-hidden="true">{k.id + 1}</span>
              <span className="pa-rueck" aria-hidden="true">?<span className="pa-art">{ART[k.sorte]}</span></span>
              <span className="pa-vorn"><KartenInhalt inhalt={k.inhalt} /></span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
