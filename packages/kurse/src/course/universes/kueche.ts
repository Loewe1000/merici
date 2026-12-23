import type { Value } from "../engine.ts";
import { gruppe, UniverseError, type Universe } from "./types.ts";

/**
 * Nutrottos Küche: Abläufe planen. Nutrotto und die Geräte (bis zu zwei Herdplatten, ein Ofen) tun höchstens eine
 * Sache zur selben Zeit. Handarbeit (`mache`) beschäftigt Nutrotto so lange, ein Geräteschritt (`starte`) kostet ihn
 * keine Zeit und läuft von allein. Die Uhr zählt ganze Minuten ab 0. Jeder fertige Schritt legt ein Stück in den
 * Vorrat (`ergibt` Stück); wer ihn als Voraussetzung nutzt oder ein Gericht serviert, verbraucht je eines.
 */

export interface KuecheSchritt {
  /** Handarbeit, Herdplatte oder Ofen */
  art: "hand" | "herd" | "ofen";
  /** Dauer in Minuten */
  dauer: number;
  /** Schritte, von denen je ein fertiges Stück gebraucht wird */
  braucht?: string[];
  /** So viele Stücke entstehen (Standard 1) */
  ergibt?: number;
  /** So viele Minuten darf ein fertiges Stück höchstens stehen */
  frisch?: number;
}

/** Wie `vary` die Zielminute einer Zufallsrunde ausrechnet (siehe `fertigstellen`). */
export type KuecheZielArt = "summe" | "kette" | "max" | "schlange" | "toast" | "platten" | "kurz";

export interface KuecheZufall {
  /** Schritte, deren Dauer im Bereich gewürfelt wird */
  dauer?: Record<string, [number, number]>;
  /** Zufälliger Bestellzettel; mit `schluss` wird er einzeln gelesen und endet mit „schluss“ */
  liste?: { aus: string[]; anzahl: [number, number]; schluss?: boolean; mindestens?: string };
  /** Der Teig reicht für so viele Pfannkuchen */
  portionen?: [number, number];
  /** Bratdauer; bestellt sind so viele Brötchen, wie ganz in diese Zeit passen */
  braten?: [number, number];
}

export interface KuecheSetup {
  schritte: Record<string, KuecheSchritt>;
  /** Gericht → Schritte, von denen beim Servieren je ein Stück verbraucht wird */
  gerichte: Record<string, string[]>;
  /** Anzahl der Herdplatten (0 bis 2) */
  platten: number;
  ofen?: boolean;
  /** Bestellte Gerichte (mehrfach möglich) */
  bestellung: string[];
  /** Letzte erlaubte Servierminute */
  ziel?: number;
  /** In der Reihenfolge der Bestellung servieren */
  reihenfolge?: boolean;
  /** Wer das Gericht links bekommt, bestellt danach noch das Gericht rechts (hinten an der Schlange) */
  nachschlag?: Record<string, string>;
  /** Am Ende muss die Liste `schlange` jede Bestellung samt Nachschlag enthalten */
  schlange?: boolean;
  /** Höchste erlaubte Summe aller Servierminuten */
  summe?: number;
  /** `sage_dauer` muss genau die Zielminute nennen */
  ansage?: boolean;
  /** Zwei Ausgaben: mittlere Wartezeit in Zettelreihenfolge und mit den Kurzen zuerst; „zettel“ gibt nur die erste aus */
  ausgaben?: "beide" | "zettel";
  /** Die Rezeptkarte zeigt nicht, wie viele Stücke ein Schritt ergibt */
  mengeUnbekannt?: boolean;
  zielArt?: KuecheZielArt;
  zufall?: KuecheZufall;
  /** Werte für „nächste Eingabe“ */
  inputs?: (string | string[])[];
}

export type KuecheZeile = "nutrotto" | "platte1" | "platte2" | "ofen";

/** Ein Balken im Zeitplan */
export interface KuecheBalken {
  zeile: KuecheZeile;
  schritt: string;
  von: number;
  bis: number;
}

export interface KuecheState {
  uhr: number;
  /** Schritt → Fertig-Minuten der bereitliegenden Stücke */
  vorrat: Record<string, number[]>;
  laeuft: { schritt: string; zeile: KuecheZeile; ende: number }[];
  serviert: { gericht: string; minute: number }[];
  balken: KuecheBalken[];
  ansage: number | null;
  begonnen: boolean;
}

export const minuten = (n: number) => `${n} ${n === 1 ? "Minute" : "Minuten"}`;
const zahl = (n: number) => String(Math.round(n * 100) / 100).replace(".", ",");
const fehler = (text: string, code = "kueche"): never => {
  throw new UniverseError(text, code);
};

const schrittVon = (setup: KuecheSetup, name: Value): KuecheSchritt =>
  (typeof name === "string" && Object.hasOwn(setup.schritte, name) ? setup.schritte[name] : undefined) ??
  fehler(`Den Schritt „${name}“ gibt es in diesem Rezept nicht, schau auf die Rezeptkarte.`, "schritt");

const laufend = (state: KuecheState, name: string) =>
  state.laeuft.filter((r) => r.schritt === name).sort((a, b) => a.ende - b.ende);

/** Alle Bestellungen samt Nachschlag in der Reihenfolge der Schlange. */
export function schlangeVon(setup: KuecheSetup): string[] {
  const alle = [...setup.bestellung];
  for (let i = 0; i < alle.length; i++) {
    const dazu = setup.nachschlag?.[alle[i]];
    if (dazu) alle.push(dazu);
  }
  return alle;
}

/** Lässt die Uhr bis `bis` laufen: Geräte werden fertig, zu lange Gestandenes bricht ab. */
function lauf(state: KuecheState, setup: KuecheSetup, bis: number) {
  state.laeuft.sort((a, b) => a.ende - b.ende);
  while (state.laeuft.length && state.laeuft[0].ende <= bis) {
    const r = state.laeuft.shift()!;
    const stueck = (state.vorrat[r.schritt] ??= []);
    for (let i = 0; i < (setup.schritte[r.schritt].ergibt ?? 1); i++) stueck.push(r.ende);
  }
  state.uhr = bis;
  // Das zuerst Verdorbene bricht ab, und die Uhr bleibt in genau dieser Minute stehen.
  let verdorben: { name: string; frisch: number; minute: number } | undefined;
  for (const [name, stueck] of Object.entries(state.vorrat)) {
    const frisch = setup.schritte[name].frisch;
    if (frisch === undefined || !stueck.length) continue;
    const minute = stueck[0] + frisch + 1;
    if (bis >= minute && minute < (verdorben?.minute ?? Infinity)) verdorben = { name, frisch, minute };
  }
  if (verdorben) {
    state.uhr = verdorben.minute;
    fehler(
      `Minute ${verdorben.minute}: „${verdorben.name}“ stand zu lange (höchstens ${minuten(verdorben.frisch)}), starte später.`,
      "frisch",
    );
  }
}

/** Nimmt je ein Stück der gebrauchten Schritte aus dem Vorrat; fehlt eines, wird nichts verbraucht. */
function verbrauche(state: KuecheState, braucht: string[], wofuer: string) {
  for (const b of braucht)
    if (!state.vorrat[b]?.length) {
      const r = laufend(state, b)[0];
      fehler(
        r
          ? `„${b}“ läuft noch ${minuten(r.ende - state.uhr)}, warte erst, dann geht „${wofuer}“.`
          : `Für „${wofuer}“ brauchst du erst „${b}“.`,
        "voraussetzung",
      );
    }
  for (const b of braucht) state.vorrat[b].shift();
}

const freiePlatte = (state: KuecheState, setup: KuecheSetup): KuecheZeile | undefined =>
  (["platte1", "platte2"] as const)
    .slice(0, setup.platten)
    .find((p) => !state.laeuft.some((r) => r.zeile === p));

/** Mittlere Wartezeit, wenn die Gerichte mit diesen Dauern nacheinander gekocht werden. */
export const mittlereWartezeit = (dauern: number[]) => {
  let zeit = 0;
  let summe = 0;
  for (const d of dauern) summe += zeit += d;
  return summe / dauern.length;
};

/** Berechnet Zielminute (und bei „kurz“ die Summe) einer Runde aus Dauern und Bestellung. */
export function fertigstellen(setup: KuecheSetup): KuecheSetup {
  const d = (name: string) => setup.schritte[name].dauer;
  const liste = setup.bestellung;
  const addiere = (werte: number[]) => werte.reduce((a, b) => a + b, 0);
  switch (setup.zielArt) {
    case "summe":
      setup.ziel = addiere(Object.keys(setup.schritte).map(d));
      break;
    case "kette":
      setup.ziel = Math.max(d("wasser") + d("knödel"), d("braten"));
      break;
    case "max":
      setup.ziel = Math.max(...Object.keys(setup.schritte).map(d));
      break;
    case "toast":
      // Belege brauchen „rösten“, alles andere ist nur Handarbeit.
      setup.ziel = addiere(liste.map((k) => d(k) + (setup.schritte[k].braucht ?? []).reduce((a, b) => a + d(b), 0)));
      break;
    case "schlange":
      setup.ziel = addiere(
        schlangeVon(setup).map((k) => d(k) + (setup.schritte[k].braucht ?? []).reduce((a, b) => a + d(b), 0)),
      );
      break;
    case "platten": {
      const platten = [0, 0];
      for (const k of liste) platten[platten[0] <= platten[1] ? 0 : 1] += d(k);
      setup.ziel = Math.max(...platten);
      break;
    }
    case "kurz": {
      const dauern = liste.map(d).sort((a, b) => a - b);
      setup.summe = Math.round(mittlereWartezeit(dauern) * dauern.length);
      setup.ziel = addiere(dauern);
      break;
    }
  }
  return setup;
}

export const kueche: Universe<KuecheState, KuecheSetup> = {
  id: "kueche",
  title: "Nutrottos Küche",
  tagline: "Während der Topf kocht, geht noch etwas anderes: Plane Abläufe in der Küche.",
  colour: "#a85b2a",
  gruppen: [
    gruppe("Kochen", "action", "cook", "turnOn", "serve"),
    gruppe("Warten", "wait", "waitMinutes", "waitUntil"),
    gruppe("Ansagen", "extra", "sayMinute"),
  ],
  commands: [
    {
      name: "cook",
      block: "mache %1",
      params: [{ label: "Schritt", type: "string", default: "", namenAus: "schritte" }],
      tooltip: "Handarbeit: Nutrotto macht den Schritt selbst und ist so lange beschäftigt.",
    },
    {
      name: "turnOn",
      block: "starte %1",
      params: [{ label: "Schritt", type: "string", default: "", namenAus: "schritte" }],
      tooltip: "Gerät: Stellt den Schritt auf Herd oder Ofen an. Das kostet keine Zeit, das Gerät läuft allein.",
    },
    {
      name: "waitMinutes",
      block: "warte %1 Minuten",
      params: [{ label: "Minuten", type: "number", default: 1 }],
      tooltip: "Die Uhr läuft weiter, die Geräte arbeiten.",
    },
    {
      name: "waitUntil",
      block: "warte bis %1 fertig",
      params: [{ label: "Schritt", type: "string", default: "", namenAus: "schritte" }],
      tooltip: "Wartet genau so lange, bis der Schritt auf dem Gerät fertig ist.",
    },
    {
      name: "serve",
      block: "serviere %1",
      params: [{ label: "Gericht", type: "string", default: "", namenAus: "gerichte" }],
      tooltip: "Bringt ein fertiges Gericht an den Tisch.",
    },
    {
      name: "sayMinute",
      block: "Ansage: fertig in Minute %1",
      params: [{ label: "Minute", type: "number", default: 0 }],
      tooltip: "Sagt den Gästen ganz am Anfang, in welcher Minute das Essen kommt.",
    },
  ],
  queries: [
    { name: "clockMinute", block: "Minute jetzt", returns: "number", tooltip: "Wie viele Minuten schon vergangen sind." },
    {
      name: "isReady",
      block: "%1 liegt bereit",
      params: [{ label: "Schritt", type: "string", default: "", namenAus: "schritte" }],
      returns: "boolean",
      tooltip: "Wahr, wenn mindestens ein Stück dieses Schritts bereitliegt.",
    },
    {
      name: "minutesLeft",
      block: "Restminuten von %1",
      params: [{ label: "Schritt", type: "string", default: "", namenAus: "schritte" }],
      returns: "number",
      tooltip: "Wie lange der Schritt auf dem Gerät noch braucht. 0, wenn er bereitliegt.",
    },
    { name: "hobFree", block: "eine Platte ist frei", returns: "boolean", tooltip: "Wahr, wenn eine Herdplatte frei ist." },
    {
      name: "durationOf",
      block: "Dauer von %1",
      params: [{ label: "Schritt", type: "string", default: "", namenAus: "schritte" }],
      returns: "number",
      tooltip: "Die Minuten, die auf der Rezeptkarte stehen.",
    },
  ],
  create() {
    return { uhr: 0, vorrat: {}, laeuft: [], serviert: [], balken: [], ansage: null, begonnen: false };
  },
  run(state, name, args, setup) {
    const x = args[0];
    switch (name) {
      case "cook":
      case "turnOn": {
        const schritt = schrittVon(setup, x);
        const id = x as string;
        const hand = name === "cook";
        if (hand && schritt.art !== "hand") fehler(`„${id}“ läuft von allein, nimm starte().`, "geraet");
        if (!hand && schritt.art === "hand") fehler(`„${id}“ macht Nutrotto selbst, nimm mache().`, "hand");
        // Erst die Voraussetzung prüfen, dann das Gerät; verbraucht wird nur, wenn beides passt.
        const probe: KuecheState = { ...state, vorrat: structuredClone(state.vorrat) };
        verbrauche(probe, schritt.braucht ?? [], id);
        let zeile: KuecheZeile = "nutrotto";
        if (schritt.art === "herd")
          zeile = freiePlatte(state, setup) ?? fehler(`Für „${id}“ ist keine Platte frei, warte erst, bis ein Topf fertig ist.`, "platte");
        if (schritt.art === "ofen") {
          if (state.laeuft.some((r) => r.zeile === "ofen"))
            fehler("Der Ofen ist belegt, warte, bis er fertig ist.", "ofen");
          zeile = "ofen";
        }
        state.vorrat = probe.vorrat;
        state.begonnen = true;
        const ende = state.uhr + schritt.dauer;
        state.balken.push({ zeile, schritt: id, von: state.uhr, bis: ende });
        state.laeuft.push({ schritt: id, zeile, ende });
        lauf(state, setup, hand ? ende : state.uhr);
        return hand ? `Minute ${state.uhr}: „${id}“ ist fertig.` : `„${id}“ läuft bis Minute ${ende}.`;
      }
      case "waitMinutes": {
        if (typeof x !== "number" || !Number.isInteger(x) || x < 0 || x > 120)
          fehler("warte() braucht ganze Minuten von 0 bis 120.", "warte");
        state.begonnen = true;
        lauf(state, setup, state.uhr + (x as number));
        return `Es ist Minute ${state.uhr}.`;
      }
      case "waitUntil": {
        schrittVon(setup, x);
        const id = x as string;
        // Läuft gerade ein neues Stück, wird darauf gewartet, auch wenn noch eines bereitliegt.
        const r = laufend(state, id)[0];
        if (r) lauf(state, setup, r.ende);
        else if (!state.vorrat[id]?.length) fehler(`„${id}“ läuft gar nicht, starte es zuerst.`, "start");
        return `Minute ${state.uhr}: „${id}“ ist fertig.`;
      }
      case "serve": {
        const braucht =
          (typeof x === "string" && Object.hasOwn(setup.gerichte, x) ? setup.gerichte[x] : undefined) ??
          fehler(`Das Gericht „${x}“ gibt es nicht.`, "gericht");
        const id = x as string;
        const bestellt =
          setup.bestellung.filter((g) => g === id).length +
          state.serviert.filter((s) => setup.nachschlag?.[s.gericht] === id).length;
        if (state.serviert.filter((s) => s.gericht === id).length >= bestellt)
          fehler(`„${id}“ hat niemand (mehr) bestellt.`, "bestellt");
        verbrauche(state, braucht, id);
        state.serviert.push({ gericht: id, minute: state.uhr });
        return `Minute ${state.uhr}: „${id}“ ist serviert.`;
      }
      case "sayMinute": {
        if (state.begonnen || state.ansage !== null) fehler("Die Ansage kommt einmal, ganz am Anfang.", "ansage");
        if (typeof x !== "number" || !Number.isFinite(x)) fehler("Die Ansage braucht eine Zahl.", "ansage");
        state.ansage = x as number;
        return `Angesagt: fertig in Minute ${zahl(x as number)}.`;
      }
    }
    return fehler(`Den Befehl „${name}“ gibt es in dieser Welt nicht.`);
  },
  ask(state, name, args, setup): Value {
    if (name === "clockMinute") return state.uhr;
    if (name === "hobFree") return !!freiePlatte(state, setup);
    const schritt = schrittVon(setup, args[0]);
    const id = args[0] as string;
    if (name === "durationOf") return schritt.dauer;
    if (name === "isReady") return !!state.vorrat[id]?.length;
    if (name === "minutesLeft") {
      if (state.vorrat[id]?.length) return 0;
      const r = laufend(state, id)[0] ?? fehler(`„${id}“ läuft gar nicht, starte es zuerst.`, "start");
      return r.ende - state.uhr;
    }
    return fehler(`Den Sensor „${name}“ gibt es in dieser Welt nicht.`);
  },
  goal(state, setup, run) {
    const meldungen: string[] = [];
    const soll = schlangeVon(setup);
    const ist = state.serviert.map((s) => s.gericht);
    const offen = soll.length - ist.length;
    if (offen > 0)
      meldungen.push(offen === 1 ? "Es fehlt noch 1 Gericht." : `Es fehlen noch ${offen} Gerichte.`);
    else if (setup.reihenfolge) {
      const i = soll.findIndex((g, k) => ist[k] !== g);
      if (i >= 0) meldungen.push(`Die Reihenfolge stimmt nicht: An Stelle ${i + 1} hätte „${soll[i]}“ kommen müssen.`);
    }
    const zuletzt = Math.max(0, ...state.serviert.map((s) => s.minute));
    if (setup.ziel !== undefined && zuletzt > setup.ziel)
      meldungen.push(`Zu spät: Minute ${zuletzt}, erlaubt ist Minute ${setup.ziel}.`);
    if (!meldungen.length && setup.summe !== undefined) {
      const summe = state.serviert.reduce((a, s) => a + s.minute, 0);
      if (summe > setup.summe)
        meldungen.push(
          `Die Gäste warten im Durchschnitt ${zahl(summe / soll.length)} Minuten. Es geht mit ${zahl(setup.summe / soll.length)}.`,
        );
    }
    if (setup.ansage && state.ansage !== setup.ziel)
      meldungen.push(
        state.ansage === null
          ? "Die Ansage fehlt, nenne die Minute ganz am Anfang mit sage_dauer()."
          : `Du hast Minute ${zahl(state.ansage)} angesagt, richtig ist Minute ${setup.ziel}.`,
      );
    if (setup.ausgaben) {
      const dauern = setup.bestellung.map((g) => setup.schritte[g].dauer);
      const werte = [mittlereWartezeit(dauern)];
      if (setup.ausgaben === "beide") werte.push(mittlereWartezeit([...dauern].sort((a, b) => a - b)));
      const passt =
        run.output.length === werte.length &&
        werte.every((w, i) => typeof run.output[i] === "number" && Math.abs((run.output[i] as number) - w) <= 0.05);
      if (!passt) {
        const ausgegeben = run.output.length ? run.output.map((v) => (typeof v === "number" ? zahl(v) : String(v))).join(" und ") : "nichts";
        meldungen.push(
          `Ausgegeben hast du ${ausgegeben}, richtig ist ${werte.map(zahl).join(" und ")}. Gib nur ${werte.length === 1 ? "die Zahl" : "die zwei Zahlen"} aus.`,
        );
      }
    }
    if (setup.schlange) {
      const liste = run.variables.schlange;
      if (!Array.isArray(liste) || liste.length !== soll.length || soll.some((g, i) => liste[i] !== g))
        meldungen.push(
          "Am Ende soll in der Liste schlange jede Bestellung stehen, auch jeder Saft. Hänge ihn mit schlange.append(\"saft\") hinten an.",
        );
    }
    return meldungen;
  },
  vary(setup, random) {
    const z = setup.zufall;
    if (!z) return setup;
    const neu = structuredClone(setup);
    const ganz = ([von, bis]: [number, number]) => von + Math.floor(random() * (bis - von + 1));
    for (const [name, bereich] of Object.entries(z.dauer ?? {})) neu.schritte[name].dauer = ganz(bereich);
    if (z.liste) {
      const { aus, anzahl, schluss, mindestens } = z.liste;
      const liste = Array.from({ length: ganz(anzahl) }, () => aus[ganz([0, aus.length - 1])]);
      if (mindestens && !liste.includes(mindestens)) liste[ganz([0, liste.length - 1])] = mindestens;
      neu.bestellung = liste;
      neu.inputs = schluss ? [...liste, "schluss"] : [liste];
    }
    if (z.portionen) {
      const k = ganz(z.portionen);
      neu.schritte.teig.ergibt = k;
      neu.bestellung = Array(k).fill("pfannkuchen");
      neu.ziel = neu.schritte.teig.dauer + k * neu.schritte.backen.dauer;
    }
    if (z.braten) {
      const k = ganz(z.braten);
      neu.schritte.braten.dauer = k;
      neu.bestellung = [...Array(Math.floor(k / neu.schritte.schmieren.dauer)).fill("brötchen"), "teller"];
      neu.ziel = k;
    }
    return fertigstellen(neu);
  },
  stats(state, setup) {
    return [
      { label: "Minute", value: String(state.uhr) },
      { label: "Serviert", value: `${state.serviert.length} von ${schlangeVon(setup).length}` },
    ];
  },
};
