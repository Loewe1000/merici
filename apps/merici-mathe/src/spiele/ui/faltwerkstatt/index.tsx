// Faltwerkstatt (Oberfläche). Regeln: ../../faltwerkstatt.ts. Erst die Vorhersage, dann zieht das Kind das Netz selbst zu.
// Die 3D-Szene (faltSzene.ts) wird erst geladen, wenn die Bühne sichtbar ist; ohne WebGL zeigt FlachesNetz dasselbe.
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import { registriereSpielUi, type SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { wenigBewegung } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import { FreiBauen } from "./FreiBauen";
import { fliege } from "./flug";
import { Buehne3D, type Treffer } from "@schule/luecken/src/ui/spiele3d";
import {
  FEHLER, frage, gebaut, getroffen, neueAufgabe, plan, RUNDEN, urteil, KOERPER_NAME, wuerfelForm, type Art, type Aufgabe, type Koerper, type Netz, type P2,
} from "../../faltwerkstatt";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, Tipp, useRunden } from "../runden";
import type { Ansichtsdaten } from "./marken";
import { FlachesNetz } from "./FlachesNetz";
import { FaltVorschau } from "./Vorschau";
import { Heft, leseHeft, merkeNetz, Regal } from "./Heft";
import "./faltwerkstatt.css";

const szene = () => import("./faltSzene");
/** ab hier klappt der Körper von selbst ganz zu */
const ZU = 0.95;
/** so lange braucht die Szene für den ganzen Faltweg (bei einem Sprung am Regler) */
const FALT_MS = 1600;

const HILFE: Record<Art, string> = {
  bauen: "Jede Seite des Körpers braucht genau eine Fläche. Klapp in Gedanken alles hoch: Welche Seite ist noch offen?",
  repariere: "Überleg zuerst, welche Seite offen bliebe. Von welcher Kante aus kommt die rote Fläche dorthin?",
  netz: "Stell dir eine Fläche als Boden vor. Klapp die Nachbarflächen hoch. Landen zwei Flächen am selben Platz?",
  flaeche: "Gegenüberliegende Flächen berühren sich nie. Liegen drei Flächen in einer Reihe, sind die erste und die dritte gegenüber.",
  ecke: "Klapp zuerst die Flächen neben dem roten Punkt hoch. Welche Ecke kommt ihm dabei entgegen?",
  frei: "Stell dir ein Quadrat als Boden vor. Am Ende braucht jede der 6 Seiten genau ein Quadrat.",
  kante: "Kanten, die aufeinandertreffen, sind gleich lang. Schau, welche Flächen sich beim Hochklappen begegnen.",
};
const ANTIPPEN: Record<Art, string> = {
  netz: "Sag zuerst voraus, was passiert.",
  frei: "Tippe 6 Kästchen an. Versuche ein Netz, das noch nicht in deinem Heft ist.",
  bauen: "Tippe einen gestrichelten Platz an.",
  repariere: "Tippe einen gestrichelten Platz an.",
  flaeche: "Tippe eine Fläche an.",
  ecke: "Tippe einen weißen Punkt an.",
  kante: "Tippe eine weiße Kante an.",
};

function Faltwerkstatt({ stufe, onFertig }: SoloProps) {
  const [ablauf] = useState(() => plan(stufe, Math.random));
  const [aufgabe, setAufgabe] = useState<Aufgabe>(() => neueAufgabe(ablauf[0], Math.random));
  const [wahl, setWahl] = useState<number | null>(null);
  const [phase, setPhase] = useState<"raten" | "fertig">("raten");
  /** netz: die Vorhersage Ja oder Nein */
  const [janein, setJanein] = useState<boolean | null>(null);
  /** frei: das selbst gelegte Netz */
  const [eigenes, setEigenes] = useState<Netz | null>(null);
  const [falt, setFalt] = useState({ wert: 0, weich: false });
  const [gut, setGut] = useState(false);
  const [heft, setHeft] = useState(leseHeft);
  const [neuImHeft, setNeuImHeft] = useState<string | null>(null);
  const [regal, setRegal] = useState<Koerper[]>([]);
  const [neuesStueck, setNeuesStueck] = useState(0);
  const r = useRunden({ runden: RUNDEN, fehler: FEHLER, onFertig, pause: 350 });
  const uhr = useRef<ReturnType<typeof setTimeout> | null>(null);
  const gewertet = useRef(false);
  const wurzel = useRef<HTMLDivElement>(null);
  useEffect(() => () => { if (uhr.current) clearTimeout(uhr.current); }, []);
  useEffect(() => {
    const von = wurzel.current?.querySelector(".fw-buehne"), ziel = wurzel.current?.querySelector<HTMLElement>(".fw-heft li.neu");
    if (neuesStueck && von && ziel) return fliege(von, ziel);
  }, [neuesStueck]);

  const neu = (nr: number, wieder = false) => {
    const v = ablauf[nr];
    // nach einem Fehler neu würfeln, sonst wäre die Antwort bei „Netz oder nicht“ schon bekannt
    setAufgabe(neueAufgabe(wieder ? { ...v, istNetz: undefined } : v, Math.random));
    setWahl(null); setJanein(null); setEigenes(null); setPhase("raten"); setGut(false); setFalt({ wert: 0, weich: false }); setNeuImHeft(null); setNeuesStueck(0);
    gewertet.current = false;
  };
  const runde = useRef(0);
  useEffect(() => {
    if (runde.current === r.runde) return;
    runde.current = r.runde;
    neu(r.runde);
    r.info("");
  });

  const netz = useMemo(() => eigenes ?? gebaut(aufgabe, wahl), [aufgabe, wahl, eigenes]);
  const daten = useMemo<Ansichtsdaten>(
    () => ({ aufgabe, netz, falt: falt.wert, weich: falt.weich, wahl, gezeigt: phase === "fertig", gut }),
    [aufgabe, netz, falt, wahl, phase, gut],
  );
  const antwort: number | boolean | null = aufgabe.art === "netz" ? janein : aufgabe.art === "frei" ? (eigenes ? true : null) : wahl;
  const bereit = antwort !== null && phase === "raten";

  const werte = () => {
    const u = urteil({ ...aufgabe, netz: aufgabe.art === "frei" ? netz : aufgabe.netz }, antwort!);
    setPhase("fertig");
    setGut(u.gut);
    let text = u.text;
    // ein richtig erkanntes oder selbst gebautes Würfelnetz kommt ins Sammelheft
    if (netz.koerper === "wuerfel") {
      if (u.gut && (aufgabe.plaetze || aufgabe.art === "frei" || (aufgabe.art === "netz" && aufgabe.istNetz))) {
        const stand = merkeNetz(heft, wuerfelForm(netz));
        if (stand !== heft) {
          setHeft(stand);
          setNeuImHeft(stand[stand.length - 1]);
          setNeuesStueck((n) => n + 1);
          text += ` Neu im Sammelheft: ${stand.length} von 11.`;
        } else if (aufgabe.art === "frei") text += " Dieses Netz hattest du schon.";
      }
    } else if (u.gut) {
      setRegal((alt) => [...alt, netz.koerper]);
      setNeuesStueck((n) => n + 1);
    }
    klang(u.gut ? "treffer" : "daneben");
    if (u.gut) r.gut(text); else r.falsch(text);
  };
  /** das Kind zieht am Regler: das Netz folgt; kurz vor dem Ende klappt es zu und wird gewertet */
  const ziehe = (x: number) => {
    if (phase === "fertig") { setFalt({ wert: x, weich: false }); return; }
    if (antwort === null || gewertet.current || r.vorbei || r.wartet) return;
    const ziel = x >= ZU ? 1 : x;
    // ein Tipp weit nach rechts faltet sichtbar, nicht auf einen Schlag
    const sprung = ziel - falt.wert > 0.3;
    setFalt({ wert: ziel, weich: sprung });
    if (Math.floor(ziel * 4) > Math.floor(falt.wert * 4) && ziel < 1) klang("plopp");
    if (ziel < 1) return;
    gewertet.current = true;
    r.info("");
    uhr.current = setTimeout(werte, wenigBewegung() ? 0 : sprung ? FALT_MS * (1 - falt.wert) + 100 : 150);
  };
  const tippe = (p: P2) => {
    if (phase !== "raten" || r.vorbei || falt.wert > 0 || aufgabe.art === "netz" || aufgabe.art === "frei") return;
    const nr = getroffen(aufgabe, p);
    if (nr === null) return;
    setWahl(nr);
    klang("plopp");
  };
  const onTipp = (t: Treffer) => { if (t.boden) tippe([t.boden.x, t.boden.z]); };
  const freiLegen = aufgabe.art === "frei" && !eigenes;
  const netzName = KOERPER_NAME[aufgabe.netz.koerper];
  const label = `Netz auf der Werkbank. ${frage(aufgabe)}`;
  const auftrag = phase === "fertig" ? "Dreh den Körper mit dem Finger oder falte ihn mit dem Regler."
    : bereit && !freiLegen ? "Jetzt falte selbst: Zieh den Regler nach rechts." : ANTIPPEN[aufgabe.art];

  return (
    <div className="fw" ref={wurzel}>
      <RundenKopf r={r} />
      <Auftrag angaben={auftrag}>{frage(aufgabe)}</Auftrag>
      {freiLegen ? (
        <FreiBauen key={r.runde} onFertig={(n) => { setEigenes(n); klang("plopp"); }} />
      ) : (
        <div className="fw-buehne">
          <Buehne3D<Ansichtsdaten> szene={szene} daten={daten} label={label} welt="werkstatt" hoehe="clamp(300px, 46vh, 560px)" onTipp={onTipp}
            ersatz={<FlachesNetz daten={daten} label={label} onPunkt={tippe} />} />
        </div>
      )}
      <Rueckmeldung r={r} />
      {!freiLegen && (
        <Knopfleiste>
          {phase === "raten" && aufgabe.art === "netz" && janein === null && (
            <span className="fw-jn">
              <button type="button" className="button fw-knopf fw-ja" onClick={() => setJanein(true)}>
                <Check size={26} strokeWidth={3.5} aria-hidden="true" /> Ja, {netzName.netz.startsWith("Netz") ? "es ist ein Netz" : `ein ${netzName.netz}`}
              </button>
              <button type="button" className="button fw-knopf fw-nein" onClick={() => setJanein(false)}>
                <X size={26} strokeWidth={3.5} aria-hidden="true" /> Nein, kein Netz
              </button>
            </span>
          )}
          {bereit && (
            <label className="fw-ziehen">
              <input type="range" min={0} max={100} value={Math.round(falt.wert * 100)} aria-label="Netz selbst zufalten"
                onChange={(e) => ziehe(Number(e.target.value) / 100)} />
              <span>zu</span>
            </label>
          )}
          {bereit && aufgabe.art === "netz" && falt.wert === 0 && (
            <button type="button" className="button fw-knopf" onClick={() => setJanein(null)}>Du sagst {janein ? "Ja" : "Nein"}. Ändern</button>
          )}
          {phase === "fertig" && (
            <label className="fw-regler">
              <span>auf</span>
              <input type="range" min={0} max={100} value={Math.round(falt.wert * 100)} aria-label="Netz auf und zu falten"
                onChange={(e) => ziehe(Number(e.target.value) / 100)} />
              <span>zu</span>
            </label>
          )}
          {phase === "fertig" && !r.vorbei && (
            <button type="button" className="button primary fw-knopf" disabled={r.wartet}
              onClick={() => (gut ? r.richtig("Weiter geht es.") : (neu(r.runde, true), r.info("")))}>
              {!gut ? "Neue Aufgabe" : r.runde + 1 >= RUNDEN ? "Fertig" : "Weiter"}
            </button>
          )}
        </Knopfleiste>
      )}
      {phase === "raten" && !bereit && <Tipp key={aufgabe.art}>{HILFE[aufgabe.art]}</Tipp>}
      {stufe === 1 ? <Heft gefunden={heft} neu={neuImHeft} /> : <Regal koerper={regal} />}
    </div>
  );
}

registriereSpielUi("faltwerkstatt", { solo: Faltwerkstatt, vorschau: FaltVorschau, welt: "werkstatt" });
