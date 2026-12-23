import { useEffect, useRef, useState } from "react";
import { codeName } from "../../../course/commandNames";
import { funkInputs, type FunkKind, type RaketeSetup } from "../../../course/universes/rakete";
import { Regie, stimmung } from "../welt";
import Rakete2D from "./Rakete2D";
import { buildFunkraum, type Funkraum, type FunkView } from "./rakete3d";
import { fahrt, haltePlatz } from "./raketeBuehne";
import { FUNK_VIEW } from "./raketeFunk3d";
import { DREHT, SCHEIBE, SCHLUESSEL, waehleForm, type Form } from "./raketeFunkPlan";
import { createStage } from "./stage3d";
import type { UniverseViewProps } from "./UniverseView";
import "./rakete.css";

const FUNK_TITLES: Record<FunkKind, string> = {
  count: "Buchstaben zählen",
  echo: "Funkspruch bestätigen",
  first: "Erstes Zeichen",
  reverse: "Text umkehren",
  position: "Stelle im Alphabet",
  caesar: "Caesar entschlüsseln",
  crack: "Schlüssel finden",
  fence: "Gartenzaun",
  ends: "Erstes und letztes Zeichen",
  vowels: "Vokale zählen",
  second: "Jedes zweite Zeichen",
  find: "Buchstaben suchen",
  palindrome: "Palindrom-Prüfung",
  firstWord: "Erstes Wort",
  shiftLetter: "Buchstabe verschieben",
  encrypt: "Caesar verschlüsseln",
  brute: "Brute Force",
  keyspace: "Schlüsselraum",
  vigenere: "Vigenère verschlüsseln",
  vigenereDecrypt: "Vigenère entschlüsseln",
  known: "Bekannter Klartext",
  crackFull: "Funkspruch knacken",
  rleEncode: "Lauflänge codieren",
  rleDecode: "Lauflänge decodieren",
  parityAppend: "Paritätsbit anhängen",
  parityCheck: "Parität prüfen",
  hammingEncode: "Hamming codieren",
  hammingSyndrome: "Fehlerstelle finden",
  hammingFix: "Bit korrigieren",
  hammingMessage: "Nachricht aus Blöcken",
  huffEncode: "Huffman codieren",
  huffDecode: "Huffman decodieren",
  huffSaved: "Bits sparen",
  huffTree: "Huffman-Baum bauen",
  huffLengths: "Codelängen bestimmen",
  eanCheck: "Prüfziffer prüfen",
};

/** Funkraum an Bord (parallele Projektion, Kamera darf nur kippen); die Szene steht in raketeFunk3d.ts. */
export default function RaketeFunkraum({ task, state, speed, onAnimationBusyChange, onReady }: UniverseViewProps) {
  const flaeche = useRef<HTMLDivElement>(null);
  const zeile = useRef<HTMLDivElement>(null);
  const raum = useRef<Funkraum | null>(null);
  const gezeigt = useRef<FunkView | null>(null);
  const tempo = useRef(speed);
  tempo.current = speed;
  const [ersatz, setErsatz] = useState(false);
  const [form, setForm] = useState<Form>("breit");
  const setup = task.universeSetup as RaketeSetup;
  const { kind } = setup.funk!;
  const inputs = setup.inputs ?? funkInputs(setup.funk!);
  const message = String(inputs.at(-1) ?? "");
  // Läuft das Programm, bleibt die Aufteilung des Pults stehen; erst nach dem Zurücksetzen darf sie wieder wechseln.
  const bereit = state.status === "ready";
  const laeuft = useRef(false);
  laeuft.current = !bereit;
  const passt = useRef<() => void>(() => {});
  const view: FunkView = { read: state.inputIndex, output: state.output };
  const viewKey = JSON.stringify([view.read, view.output]);

  // Szene einmal pro Aufgabe aufbauen.
  useEffect(() => {
    const element = flaeche.current;
    if (!element) return;
    const platz = haltePlatz(element, zeile.current);
    const stage = createStage(element, { background: "#6d4527", view: FUNK_VIEW, projection: "orthographic", rotate: "tilt", randlos: true });
    if (!stage) {
      platz();
      setErsatz(true);
      return;
    }
    stage.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    stage.sonne.shadow.mapSize.set(2048, 2048);
    const ab = stimmung(stage, { innen: true });
    const regie = new Regie(stage, { teilchen: 0 });
    let gebaut: Form | null = null;
    /** `frisch`: die Form ohne Rücksicht auf die gebaute wählen (nach dem Zurücksetzen) */
    const passe = (frisch = false) => {
      const { clientWidth: w, clientHeight: h } = element;
      if (!w || !h) return;
      const frei = h - (parseFloat(element.style.getPropertyValue("--w-oben")) || 0);
      const neu = waehleForm(kind, inputs, w, frei, frisch ? null : gebaut, laeuft.current);
      if (gebaut !== neu) {
        // Andere Aufteilung: Pult neu bauen und den gezeigten Stand übernehmen. Eine laufende Bewegung endet am alten Pult.
        raum.current?.dispose();
        const r = buildFunkraum(stage, { kind, inputs, form: neu, fahre: (ms, bild, fertig) => fahrt(regie, "funk", ms, bild, fertig) });
        raum.current = r;
        gebaut = neu;
        setForm(neu);
        if (gezeigt.current) r.show(gezeigt.current);
        stage.fit(r.kasten, FUNK_VIEW, neu === "breit" ? 0.2 : 0.12);
      }
      if (regie.ruhig) stage.render(); // sonst zeichnet die Regie
    };
    // Der Schatten reicht über den eingepassten Kasten hinaus: Auch Wand und Tisch gehören dazu. Die Bühne stellt ihn bei jeder
    // Größenänderung auf den Kasten zurück und zeichnet sofort, deshalb gilt der Bereich unmittelbar vor jedem Bild.
    const schatten = stage.sonne.shadow.camera;
    stage.scene.onBeforeRender = () => {
      if (schatten.right === 36) return;
      Object.assign(schatten, { left: -36, right: 36, top: 36, bottom: -36, near: -60, far: 140 });
      schatten.updateProjectionMatrix();
    };
    gezeigt.current = null;
    passe();
    passt.current = () => passe(true);
    const beiGroesse = () => passe();
    const beobachter = new ResizeObserver(beiGroesse);
    beobachter.observe(element);
    window.addEventListener("weltrand", beiGroesse);
    regie.immer((zeit) => raum.current?.idle(zeit));
    onReady?.(true);
    return () => {
      passt.current = () => {};
      platz();
      beobachter.disconnect();
      window.removeEventListener("weltrand", beiGroesse);
      regie.dispose();
      raum.current?.dispose();
      raum.current = null;
      ab();
      stage.dispose();
      onReady?.(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task]);

  // Zurückgesetzt: Jetzt darf das Pult die beste Form annehmen. Erst zwei Bilder später hat der Rahmen seine Ruhehöhe wieder;
  // vorher gemessen zählte die Höhe für Variablen und Ausgabe doppelt, und das Pult blieb klein.
  useEffect(() => {
    if (!bereit) return;
    let bild = requestAnimationFrame(() => {
      bild = requestAnimationFrame(() => passt.current());
    });
    return () => cancelAnimationFrame(bild);
  }, [bereit]);

  // Vom gezeigten zum neuen Zustand überblenden.
  useEffect(() => {
    const r = raum.current;
    if (!r) return;
    const von = gezeigt.current;
    const nach: FunkView = { read: view.read, output: structuredClone(view.output) };
    if (!von || nach.read < von.read || nach.output.length < von.output.length) {
      r.show(nach);
      gezeigt.current = nach;
      return;
    }
    if (von.read === nach.read && JSON.stringify(von.output) === JSON.stringify(nach.output)) return;
    onAnimationBusyChange(true);
    return r.play(von, nach, tempo.current, () => {
      gezeigt.current = nach;
      if (raum.current !== r) raum.current?.show(nach); // inzwischen neu gebaut
      onAnimationBusyChange(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewKey, task]);

  if (ersatz) return <Rakete2D task={task} state={state} speed={speed} onAnimationBusyChange={onAnimationBusyChange} onReady={onReady} />;
  const incoming = kind === "huffTree" || kind === "huffLengths" ? "4 Häufigkeiten" : `Funkspruch mit ${message.length} Zeichen`;
  const sent = view.output.length;
  const gelesen = view.read >= 1;
  const mitSchluessel = SCHLUESSEL.includes(kind);
  const schmal = form === "schmal";
  const [klar, geheim] = form === "breit" ? ["außen", "innen"] : ["oben", "unten"];
  return (
    <div
      className="rakete-view w-voll"
      role="img"
      aria-label={`Funkraum in 3D, ${FUNK_TITLES[kind]}: ${incoming} ${view.read >= inputs.length ? "gelesen" : `wartet auf ${codeName("read", "javascript")}()`}, ${sent === 0 ? "noch nichts gesendet" : `${sent} ${sent === 1 ? "Antwort" : "Antworten"} gesendet: ${view.output.join(", ")}`}`}
    >
      <div ref={flaeche} className="rakete3d-canvas" />
      <div ref={zeile} className="w-auf-buehne rakete-zeile is-funk" aria-hidden="true">
        {/* Bei Scheibenaufgaben mit drei Hinweisen entfällt der Titel, damit die Zeile einzeilig bleibt. */}
        {!(mitSchluessel || kind === "crack" || (schmal && kind === "crackFull")) && <span className="rakete-schild">{FUNK_TITLES[kind]}</span>}
        {mitSchluessel && gelesen && <span className="rakete-schild is-ziel">Schlüssel: {String(inputs[0])}</span>}
        {kind === "find" && gelesen && <span className="rakete-schild is-ziel">Gesucht: {String(inputs[0])}</span>}
        {(kind === "vigenere" || kind === "vigenereDecrypt") && gelesen && <span className="rakete-schild is-ziel">Schlüsselwort: {String(inputs[0])}</span>}
        {kind === "known" && gelesen && <span className="rakete-schild is-ziel">Klartext: {String(inputs[0])}</span>}
        {(mitSchluessel || kind === "crack") && <span className="rakete-schild">{schmal ? "Klartext oben" : `${klar} Klartext · ${geheim} Geheimtext`}</span>}
        {(kind === "crack" || kind === "crackFull") && <span className="rakete-schild is-ziel">E = häufigster Buchstabe</span>}
        {/* Die Buchstabenleiste zeigt die Stellen selbst. */}
        {SCHEIBE.includes(kind) && (form === "breit" || DREHT.includes(kind)) && <span className="rakete-schild">{schmal ? "A = 0" : "A = Stelle 0"}</span>}
      </div>
    </div>
  );
}
