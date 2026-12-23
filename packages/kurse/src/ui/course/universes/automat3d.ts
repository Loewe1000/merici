import * as THREE from "three";
import type { AutomatonDef, AutomatonKind, AutomatonRun } from "../../../course/universes/automatTypes";
import { klemme, misch, Regie, stimmung, verlauf } from "../welt";
import { Kunst } from "./automatArt";
import { baueBand } from "./automatBand";
import { baueMaschine } from "./automatMaschinen";
import type { Takt } from "./automatModell";
import { baueRaum, LEISTE } from "./automatRaum";
import { bauplan, baueAusgabe, baueKeller, baueSchild, baueZustandstafel, type SchildArt } from "./automatTafeln";
import { reducedMotion, type Stage } from "./stage3d";
import { WeltFigur } from "./weltFigur";

/**
 * Die Automatenwerkstatt als Szene. Zuordnung Automat → Ding:
 *  - Maschine der Aufgabe in der Mitte (automatMaschinen*.ts): Ihre Haltung folgt Zustand, Zeichen und Ausgabe;
 *  - Eingabeband vorn (automatBand.ts): Karten laufen von rechts nach links durch den Lesekopf bei x = 0;
 *  - Zustandstafel links an der Wand: eine Glühlampe je Zustand, Pfeil = Start, zweiter Ring = Endzustand;
 *  - rechts Ausgabetafel (Mealy) oder Keller als Glaszylinder, sonst Werkzeug; daneben Nutrotto bzw. Nutrina;
 *  - Ergebnis-Schild, das nach jedem Wort an Ketten herunterkommt (automatTafeln.ts).
 */

type Step = AutomatonRun["steps"][number];

export type VerdictState = "ok" | "wrong" | "stuck" | "plain";
export interface Verdict {
  state: VerdictState;
  /** What the machine produced, as text. */
  got: string;
  /** What the task expected, as text ("" if the task gives no expectation). */
  expected: string;
}

export const wordText = (word: string) => (word === "" ? "ε" : word);

/** Compares one run with the expectation of the task. */
export function verdictOf(run: AutomatonRun, kind: AutomatonKind): Verdict {
  const base = rawVerdict(run, kind);
  if (run.extra) return { ...base, state: "plain" };
  // The world decides (a stuck DEA counts as rejection); otherwise compare here.
  if (run.ok === true) return { ...base, state: "ok" };
  if (run.ok === false) return { ...base, state: run.stuck ? "stuck" : "wrong" };
  return base;
}

function rawVerdict(run: AutomatonRun, kind: AutomatonKind): Verdict {
  if (kind === "mealy") {
    const got = run.output ?? "";
    const expected = run.expectedOutput;
    if (run.stuck) return { state: "stuck", got: got || "–", expected: expected === undefined ? "" : wordText(expected) };
    return {
      state: expected === undefined ? "plain" : got === expected ? "ok" : "wrong",
      got: wordText(got),
      expected: expected === undefined ? "" : wordText(expected),
    };
  }
  const expected =
    run.expectedAccepted === undefined ? "" : run.expectedAccepted ? "akzeptiert" : "abgelehnt";
  if (run.stuck || run.accepted === undefined) return { state: "stuck", got: "steckt fest", expected };
  const got = run.accepted ? "akzeptiert" : "abgelehnt";
  return {
    state: run.expectedAccepted === undefined ? "plain" : run.accepted === run.expectedAccepted ? "ok" : "wrong",
    got,
    expected,
  };
}

// ------------------------------------------------------------------ Szene

/** Was die Zustandstafel zeigt (Lage im Graphen zählt nicht: Beim Ziehen bleibt die Tafel stehen). */
const tafelbild = (def: AutomatonDef) => JSON.stringify([def.kind, def.start, def.states.map((s) => [s.id, s.name, !!s.accepting])]);

/** Blick von vorn, leicht von oben: Tafeln und Karten bleiben unverzerrt lesbar. */
export const WORKSHOP_VIEW = new THREE.Vector3(0, 0.3, 1);
/** Alles, was zur Aufgabe gehört: Tafel, Maschine, Schild, Band, rechts Ausgabe oder Keller. */
export const WORKSHOP_BOX = new THREE.Box3(new THREE.Vector3(-4.05, LEISTE, -1.8), new THREE.Vector3(4.05, 4.42, 1.8));

export interface WorkshopOptions {
  machine: unknown;
  kind: AutomatonKind;
  alphabet: string[];
  outputs: string[];
  stackAlphabet: string[];
  startStack: string;
  labels: Record<string, string>;
}

export interface Workshop {
  readonly regie: Regie;
  /** Legt ein Wort auf das Band und stellt alles auf den ersten Schritt. */
  loadWord(run: AutomatonRun, def: AutomatonDef | undefined): void;
  /** Fährt in Schritt `index` des geladenen Laufs (`ms` = Dauer, 0 = sofort). */
  step(index: number, ms: number): Promise<void>;
  /** Ergebnis-Schild; `under` ist die kleine zweite Zeile. */
  verdict(state: SchildArt, text: string, under: string, ms: number): Promise<void>;
  /** Alles richtig: Konfetti, die Figur jubelt. */
  celebrate(): void;
  /** Leeres Band, Startzustand leuchtet. */
  reset(def: AutomatonDef | undefined, startName?: string): void;
  /** Das Wort wartet auf dem Band; `progress` Karten sind am Lesekopf angekommen. */
  showTape(word: string, progress: number): void;
  /**
   * Programm-Aufgaben: Der Lesekopf steht auf Zeichen `head` (das nächste, das gelesen wird), `answer` ist das Urteil,
   * `emitted` sind alle bisherigen Ausgaben.
   */
  program(tape: string, head: number, answer: "accept" | "reject" | undefined, emitted: string[], ms: number): Promise<void>;
  dispose(): void;
}

export function buildWorkshop(stage: Stage, options: WorkshopOptions): Workshop {
  const { kind } = options;
  const wurzel = new THREE.Group();
  stage.scene.add(wurzel);
  stage.sonne.shadow.mapSize.set(2048, 2048);
  const kunst = new Kunst(() => stage.render());
  const regie = new Regie(stage, { teilchen: 60 });
  const raum = baueRaum(kunst, wurzel, kind !== "dea");
  const band = baueBand(kunst, wurzel);
  const tafel = baueZustandstafel(kunst, wurzel);
  const keller = kind === "keller" ? baueKeller(kunst, wurzel, options.stackAlphabet, options.startStack) : null;
  const ausgabe = kind === "mealy" ? baueAusgabe(kunst, wurzel, options.outputs) : null;
  const schild = baueSchild(kunst, wurzel);
  const maschine = baueMaschine(options.machine, { kunst, alphabet: options.alphabet, bedeutung: options.labels }, kind === "mealy");
  maschine.gruppe.position.set(0.1, 0, -0.5);
  maschine.gruppe.scale.setScalar(1.12);
  wurzel.add(maschine.gruppe);
  const figur = new WeltFigur({ render: () => void regie.fahre(1, () => {}, { name: "figur" }) });
  figur.group.position.set(keller ? 3.98 : 3.25, 0, keller ? 0.4 : 0.15);
  figur.group.scale.setScalar(1.42);
  figur.group.rotation.y = Math.PI - 0.42;
  figur.setBase({ headYaw: -0.12 });
  // Schatten werfen nur die großen Teile der Figur: Das spart über 40 Zeichenaufrufe.
  figur.group.traverse((o) => {
    const netz = o as THREE.Mesh;
    if (!netz.isMesh) return;
    netz.geometry.computeBoundingSphere();
    netz.castShadow = (netz.geometry.boundingSphere?.radius ?? 0) * Math.max(...netz.scale.toArray()) > 0.17;
  });
  wurzel.add(figur.group);
  const abmelden = stimmung(stage, { innen: true, bei: (abend) => raum.abend(abend) });

  let plan: THREE.Object3D | null = null;
  let run: AutomatonRun | null = null;
  let def: AutomatonDef | undefined;
  /** Gelesene Zeichen nach jedem Schritt; ε-Schritte und Ableitungen bewegen das Band nicht. */
  let gelesen: number[] = [];
  let bandWort = "";
  let kopf = 0;
  let urteil: "accept" | "reject" | undefined;

  const stelleBand = (weit: number) => {
    band.stelle(weit);
    raum.dreh(band.strecke);
  };
  const setzeDef = (neu: AutomatonDef | undefined) => {
    if (neu === def) return;
    const gleich = !!neu && !!def && tafelbild(neu) === tafelbild(def);
    def = neu;
    if (!gleich) tafel.baue(neu);
  };
  const takt = (s: Step, weit: number, wort: string, anfang: boolean): Takt => {
    const nummer = def?.states.findIndex((z) => z.id === s.state) ?? -1;
    const zustand = def?.states[nummer];
    const zeichen = anfang || s.symbol === "⇒" ? "" : s.symbol;
    return {
      zeichen,
      imKopf: zeichen,
      ausgabe: s.output ?? "",
      name: zustand?.name ?? s.state,
      nummer: Math.max(0, nummer),
      endzustand: !!zustand?.accepting && kind !== "mealy",
      gelesen: wort.slice(0, weit),
      anfang,
    };
  };
  /** Programm-Aufgaben: `neu` = das Zeichen liegt gerade erst im Lesekopf, sonst kommt nur eine Ausgabe oder ein Urteil dazu. */
  const programmTakt = (wort: string, stelle: number, neu: boolean, ausgabe: string, antwort?: "accept" | "reject"): Takt => {
    const imKopf = wort[stelle] ?? "";
    return { zeichen: neu ? imKopf : "", imKopf, ausgabe, name: "", nummer: 0, endzustand: antwort === "accept", gelesen: wort.slice(0, stelle + 1), anfang: false };
  };
  /** Die Maschine darf länger schwingen, als das Band läuft: Der nächste Schritt übernimmt dann mitten in der Bewegung. */
  const bewege = (t: Takt, ms: number) => {
    maschine.takt(t);
    if (ms <= 0 || t.anfang) maschine.bild(1);
    else void regie.fahre(klemme(ms * 1.5, 260, 760), (u) => maschine.bild(u), { name: "maschine", kurve: verlauf.gleich });
  };
  const raeumeAuf = () => {
    ausgabe?.leere();
    schild.weg();
    figur.clear();
    band.drueck(0);
  };
  const zeigeAusgabe = (text: string, ms: number) => {
    const bild = ausgabe?.haenge(text);
    if (!bild || !ausgabe) return;
    if (ms <= 0) bild(1);
    else {
      bild(0);
      void regie.fahre(klemme(ms, 160, 380), bild, { name: `zettel${ausgabe.zahl}`, kurve: verlauf.gleich });
    }
  };

  const werkstatt: Workshop = {
    regie,
    loadWord(neuerLauf, neueDef) {
      regie.halt();
      setzeDef(neueDef);
      if (plan) plan.visible = !def;
      run = neuerLauf;
      let n = 0;
      gelesen = run.steps.map((s) => (s.symbol && s.symbol !== "⇒" ? ++n : n));
      raeumeAuf();
      band.lege(run.word);
      stelleBand(0);
      bandWort = run.word;
      const erster = run.steps[0];
      tafel.zeige(erster?.state ?? def?.start);
      if (erster) bewege(takt(erster, 0, run.word, true), 0);
      keller?.setze(erster?.stack ?? "");
    },
    async step(index, ms) {
      const s = run?.steps[index];
      if (!run || !s) return;
      const [von, nach] = [gelesen[index - 1] ?? 0, gelesen[index] ?? 0];
      const wort = run.word;
      const vorher = run.steps[index - 1]?.stack ?? "";
      let da = false;
      const betrete = () => {
        da = true;
        tafel.zeige(s.state);
        bewege(takt(s, nach, wort, false), ms);
        if (s.output) zeigeAusgabe(s.output, ms);
        if (keller && s.stack !== undefined && (s.stack !== vorher || ms <= 0)) {
          if (ms <= 0) keller.setze(s.stack);
          else void regie.fahre(klemme(ms * 1.3, 240, 620), keller.wechsle(s.stack), { name: "keller", kurve: verlauf.gleich });
        }
      };
      if (ms <= 0) {
        stelleBand(nach);
        betrete();
        return;
      }
      await regie.fahre(ms, (u) => {
        stelleBand(misch(von, nach, verlauf.weich(klemme(u / 0.7))));
        band.drueck(Math.sin(Math.PI * klemme((u - 0.45) / 0.5)));
        if (u >= 0.5 && !da) betrete();
      }, { name: "schritt", kurve: verlauf.gleich });
    },
    async verdict(state, text, under, ms) {
      if (state === "stuck") tafel.zeige(run?.steps[run.steps.length - 1]?.state, true);
      const bild = schild.zeige(state, text, under);
      if (ms <= 0) {
        bild(1);
        return;
      }
      bild(0);
      if (ms > 250) {
        if (state === "ok") figur.play("nicken");
        else if (state !== "plain") figur.play("schief");
      }
      await regie.fahre(ms, bild, { name: "schild", kurve: verlauf.gleich });
    },
    celebrate() {
      if (reducedMotion()) return;
      figur.play("jubel");
      // Über der Maschine und hinter dem Schild: Die Tafeln links und rechts bleiben lesbar.
      for (const x of [-0.5, 0.7]) regie.teilchen.wirf("konfetti", [x, 3.2, -0.6], { zahl: 26, mass: 1.1 });
    },
    reset(neueDef, startName) {
      regie.halt();
      run = null;
      bandWort = "";
      kopf = 0;
      urteil = undefined;
      setzeDef(neueDef);
      if (!def && !plan) wurzel.add((plan = bauplan(kunst)));
      if (plan) plan.visible = !def;
      raeumeAuf();
      band.lege("");
      stelleBand(0);
      tafel.zeige(def?.start);
      const start = def?.states.find((s) => s.id === def?.start);
      bewege({ zeichen: "", imKopf: "", ausgabe: "", name: start?.name ?? startName ?? "", nummer: 0, endzustand: !!start?.accepting && kind !== "mealy", gelesen: "", anfang: true }, 0);
      keller?.setze(options.startStack);
    },
    showTape(word, progress) {
      band.lege(word);
      bandWort = word;
      kopf = Math.max(0, progress - 1);
      stelleBand(progress);
      if (progress > 0) bewege(programmTakt(word, kopf, true, ""), 0);
    },
    async program(tape, head, answer, emitted, ms) {
      if (tape !== bandWort) werkstatt.showTape(tape, 1);
      const von = kopf;
      kopf = head;
      if (ausgabe && emitted.length < ausgabe.zahl) ausgabe.leere();
      const neu = ausgabe ? emitted.slice(ausgabe.zahl) : [];
      neu.forEach((text) => zeigeAusgabe(text, ms));
      const geurteilt = answer !== urteil;
      urteil = answer;
      if (head !== von || neu.length || geurteilt) bewege(programmTakt(tape, head, head !== von, neu[neu.length - 1] ?? "", answer), ms);
      // Blau, nicht grün oder rot: Das Schild meldet das Urteil des Programms. Ob es stimmt, sagt die Rückmeldung.
      if (!answer) schild.weg();
      else if (geurteilt) void werkstatt.verdict("plain", answer === "accept" ? "akzeptiert" : "abgelehnt", "", ms);
      if (ms <= 0) {
        stelleBand(head + 1);
        return;
      }
      await regie.fahre(ms, (u) => {
        stelleBand(misch(von, head, verlauf.weich(u)) + 1);
        band.drueck(head > von ? Math.sin(Math.PI * u) : 0);
      }, { name: "schritt", kurve: verlauf.gleich });
    },
    dispose() {
      abmelden();
      figur.dispose();
      regie.dispose();
      kunst.dispose();
    },
  };
  return werkstatt;
}
