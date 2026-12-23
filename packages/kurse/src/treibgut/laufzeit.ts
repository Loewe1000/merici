/**
 * Laufzeit für Programme im freien Spiel. Sie liest dasselbe Programmformat wie die Kurs-Engine (aus Blöcken, Python oder
 * JavaScript), darf aber endlos laufen: Der Generator hält bei jedem Befehl an, der Zeit kostet, und merkt sich nichts über
 * den Lauf. Meldungen und Rechenregeln sind die der Engine; der Vergleichstest (course-treibgut.test.ts) hält beide gleich.
 */
import { CALL_DEPTH_LIMIT, WORLD_CALL_DEPTH_LIMIT, VALUE_SIZE_LIMIT, type BinaryOperator, type Condition, type Expression, type Instruction, type Program, type Value } from "../course/engine.ts";

export class ProgrammFehler extends Error {
  readonly nodeId?: string;
  constructor(message: string, nodeId?: string) {
    super(message);
    this.nodeId = nodeId;
  }
}
export interface Befehl { name: string; args: Value[]; nodeId?: string }
export interface Umwelt {
  frage(name: string, args: Value[]): Value;
  /** Befehle, die keine Zeit kosten; true = erledigt */
  sofort(name: string, args: Value[]): boolean;
  ausgabe(wert: Value): void;
}
/** So viele Rechenschritte darf ein Programm machen, ohne dass Zeit vergeht. */
export const SCHRITTE_JE_TAKT = 60_000;
const TIEFE = Math.max(CALL_DEPTH_LIMIT, WORLD_CALL_DEPTH_LIMIT);

type Definition = Extract<Instruction, { type: "define" }>;
type Bereich = Map<string, Value>;
class Zurueck { constructor(readonly wert: Value | undefined) {} }

const kopie = (v: Value): Value => (Array.isArray(v) ? v.map(kopie) : v);
const gleich = (a: Value, b: Value): boolean =>
  Array.isArray(a) && Array.isArray(b) ? a.length === b.length && a.every((x, i) => gleich(x, b[i])) : a === b;
const kurz = (t: string) => (t.length > 20 ? t.slice(0, 20) + "…" : t);

const mitAufruf = new WeakMap<object, boolean>();
/** Kommt im Ausdruck eine eigene Funktion vor? Dann kann beim Rechnen Zeit vergehen. */
function ruftAuf(e: Expression | Condition): boolean {
  if (typeof e !== "object") return false;
  const bekannt = mitAufruf.get(e);
  if (bekannt !== undefined) return bekannt;
  const r = Array.isArray(e) ? e.some(ruftAuf)
    : e.kind === "call" ? true
    : e.kind === "binary" ? ruftAuf(e.left) || ruftAuf(e.right)
    : e.kind === "not" ? ruftAuf(e.value)
    : e.kind === "builtin" || e.kind === "query" ? e.args.some(ruftAuf)
    : false;
  mitAufruf.set(e, r);
  return r;
}

export function* fuehreProgramm(program: Program, umwelt: Umwelt): Generator<Befehl, void, void> {
  const global: Bereich = new Map();
  let lokal: Bereich = global;
  const definitionen = new Map<string, Definition>();
  let tiefe = 0;
  let schritte = 0;
  let aktiv: string | undefined;

  const fehler = (text: string, id = aktiv): never => { throw new ProgrammFehler(text, id); };
  const zaehle = () => {
    if (++schritte > SCHRITTE_JE_TAKT)
      fehler("Dein Programm rechnet und rechnet, aber es vergeht keine Zeit. In jeder Runde einer Schleife braucht der Roboter einen Befehl, zum Beispiel „einen Takt warten“.");
  };
  const zahl = (v: Value, was = "Dieser Ausdruck"): number => {
    if (Array.isArray(v)) return fehler(`${was} braucht eine Zahl, bekommt aber eine Liste.`);
    if (typeof v === "string") return fehler(`${was} braucht eine Zahl, bekommt aber den Text „${kurz(v)}“.`);
    if (typeof v !== "number" || !Number.isFinite(v)) return fehler(`${was} braucht eine Zahl.`);
    return v;
  };
  const ganze = (v: Value, was: string): number => {
    const n = zahl(v, was);
    return Number.isInteger(n) ? n : fehler(`${was} braucht eine ganze Zahl.`);
  };
  const wahr = (v: Value): boolean => (typeof v === "boolean" ? v : fehler("Eine Bedingung muss wahr oder falsch ergeben. Vergleiche einen Wert, statt ihn als Bedingung zu benutzen."));
  const liste = (v: Value): Value[] => (Array.isArray(v) ? v : fehler("Dieser Befehl braucht eine Liste."));
  const geprueft = (v: Value): Value => {
    if (typeof v === "number" && !Number.isFinite(v)) fehler("Die Rechnung ergibt keine endliche Zahl.");
    if ((typeof v === "string" || Array.isArray(v)) && v.length > VALUE_SIZE_LIMIT) fehler("Ein Text oder eine Liste darf höchstens 1000 Elemente haben.");
    return v;
  };
  const stelle = (v: Value, laenge: number): number => {
    const i = ganze(v, "Ein Listenindex");
    if (i < 0 || i >= laenge) fehler(laenge ? `Der Index ${i} liegt außerhalb. Erlaubt sind 0 bis ${laenge - 1}.` : `Der Index ${i} liegt außerhalb: Hier ist nichts drin.`);
    return i;
  };
  /** Ohne Kopie: nur zum Lesen */
  const lies = (name: string): Value => {
    const v = lokal.get(name) ?? global.get(name);
    if (v === undefined) return fehler(`Die Variable „${name}“ hat noch keinen Wert. Weise ihr vor dem Lesen einen Wert zu.`);
    return v;
  };
  const rechne = (op: BinaryOperator, a: Value, b: Value): Value => {
    if (op === "==") return gleich(a, b);
    if (op === "!=") return !gleich(a, b);
    if (op === "<" || op === "<=" || op === ">" || op === ">=") {
      const x = zahl(a, "Der Vergleich");
      const y = zahl(b, "Der Vergleich");
      return op === "<" ? x < y : op === "<=" ? x <= y : op === ">" ? x > y : x >= y;
    }
    if (op === "+" && typeof a === "string" && typeof b === "string") return geprueft(a + b);
    const x = zahl(a, "Die Rechnung");
    const y = zahl(b, "Die Rechnung");
    if ((op === "/" || op === "%") && y === 0) fehler("Durch 0 kann nicht geteilt werden.");
    return geprueft(op === "+" ? x + y : op === "-" ? x - y : op === "*" ? x * y : op === "/" ? x / y : ((x % y) + y) % y);
  };
  const eingebaut = (name: string, args: Value[]): Value => {
    switch (name) {
      case "length":
        if (typeof args[0] !== "string" && !Array.isArray(args[0])) return fehler("„Länge von …“ braucht eine Liste oder einen Text.");
        return args[0].length;
      case "item": {
        // Ein Text darf wie eine Liste aus Zeichen gelesen werden (wie in Python).
        const von = args[0];
        if (typeof von === "string") return von[stelle(args[1], von.length)];
        const l = liste(von);
        return kopie(l[stelle(args[1], l.length)]);
      }
      case "number":
        if (typeof args[0] === "number") return args[0];
        if (typeof args[0] !== "string" || !/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(args[0].trim())) return fehler("„Zahl aus …“ kann diesen Text nicht in eine Zahl umwandeln.");
        return Number(args[0]);
      case "textPart": {
        if (typeof args[0] !== "string") return fehler("„in … von … bis vor …“ braucht einen Text.");
        const von = ganze(args[1], "Der Anfang");
        const bis = ganze(args[2], "Das Ende");
        if (von < 0) return fehler(`Die Stelle ${von} liegt vor dem Anfang des Textes; gezählt wird ab 0.`);
        if (bis > args[0].length) return fehler(`Die Stelle ${bis - 1} liegt hinter dem Ende des Textes (Länge ${args[0].length}).`);
        if (bis < von) return fehler("Das Ende des Textbereichs liegt vor dem Anfang; das Ende wird nicht mitgenommen.");
        return args[0].slice(von, bis);
      }
    }
    return fehler("Diesen Baustein gibt es am Fluss nicht.");
  };
  const frage = (name: string, args: Value[]): Value => {
    try { return umwelt.frage(name, args); } catch (e) { return fehler((e as Error).message); }
  };

  /** Ausdruck ohne eigene Funktionen: schnell und ohne Generator */
  const rein = (e: Expression): Value => {
    zaehle();
    if (typeof e !== "object") return e;
    if (Array.isArray(e)) return e.map((x) => kopie(rein(x)));
    switch (e.kind) {
      case "var": return lies(e.name);
      case "not": return !wahr(rein(e.value));
      case "binary": {
        const a = rein(e.left);
        if (e.op === "and") return wahr(a) && wahr(rein(e.right));
        if (e.op === "or") return wahr(a) || wahr(rein(e.right));
        return rechne(e.op, a, rein(e.right));
      }
      case "query": return frage(e.name, e.args.map(rein));
      case "builtin": return eingebaut(e.name, e.args.map(rein));
      default: return fehler("Diesen Baustein gibt es am Fluss nicht.");
    }
  };
  function* wert(e: Expression): Generator<Befehl, Value, void> {
    if (!ruftAuf(e)) return rein(e);
    zaehle();
    if (typeof e !== "object") return e;
    if (Array.isArray(e)) {
      const l: Value[] = [];
      for (const x of e) l.push(kopie(yield* wert(x)));
      return l;
    }
    if (e.kind === "not") return !wahr(yield* wert(e.value));
    if (e.kind === "binary") {
      const a = yield* wert(e.left);
      if (e.op === "and") return wahr(a) && wahr(yield* wert(e.right));
      if (e.op === "or") return wahr(a) || wahr(yield* wert(e.right));
      return rechne(e.op, a, yield* wert(e.right));
    }
    if (e.kind === "call" || e.kind === "query" || e.kind === "builtin") {
      const args: Value[] = [];
      for (const x of e.args) args.push(yield* wert(x));
      if (e.kind === "query") return frage(e.name, args);
      if (e.kind === "builtin") return eingebaut(e.name, args);
      const r = yield* rufe(e.name, args);
      if (r === undefined) return fehler(`„${e.name}“ hat kein Ergebnis zurückgegeben. Prüfe, ob jeder Weg durch die Funktion bei „gib zurück“ ankommt.`);
      return r;
    }
    return rein(e);
  }
  function* bedingung(e: Condition | Expression): Generator<Befehl, boolean, void> {
    return wahr(yield* wert(e as Expression));
  }
  function* rufe(name: string, args: Value[]): Generator<Befehl, Value | undefined, void> {
    const d = definitionen.get(name);
    if (!d) return fehler(`Die Funktion „${name}“ ist noch nicht definiert. Definiere sie vor dem Aufruf.`);
    if (args.length !== d.params.length) return fehler(`Die Funktion „${name}“ braucht ${d.params.length === 1 ? "1 Wert" : `${d.params.length} Werte`}.`);
    if (++tiefe > TIEFE) return fehler(`Mehr als ${TIEFE} Funktionsaufrufe sind gleichzeitig offen. Prüfe, ob deine Funktion irgendwann aufhört, sich selbst aufzurufen.`);
    const vorher = lokal;
    const id = aktiv;
    lokal = new Map(d.params.map((p, i) => [p, kopie(args[i])]));
    try {
      yield* folge(d.body);
      return undefined;
    } catch (signal) {
      if (signal instanceof Zurueck) return signal.wert;
      throw signal;
    } finally {
      lokal = vorher;
      aktiv = id;
      tiefe--;
    }
  }
  function* folge(programm: Program): Generator<Befehl, void, void> {
    for (const k of programm) {
      zaehle();
      aktiv = k.id;
      switch (k.type) {
        case "do": {
          const args: Value[] = [];
          for (const x of k.args) args.push(kopie(yield* wert(x)));
          aktiv = k.id;
          let erledigt = false;
          try { erledigt = umwelt.sofort(k.name, args); } catch (e) { fehler((e as Error).message); }
          if (!erledigt) {
            yield { name: k.name, args, nodeId: k.id };
            schritte = 0;
          }
          break;
        }
        case "repeat": {
          const n = ganze(yield* wert(k.count), "Eine Wiederholung");
          if (n < 0) fehler("Eine Wiederholung braucht eine Zahl ab 0.");
          for (let i = 0; i < n; i++) { zaehle(); yield* folge(k.body); }
          break;
        }
        case "while":
          while ((yield* bedingung(k.condition)) !== (k.negate === true)) {
            zaehle();
            yield* folge(k.body);
            aktiv = k.id;
          }
          break;
        case "if":
          yield* folge((yield* bedingung(k.condition)) ? k.then : k.otherwise);
          break;
        case "for": {
          const von = ganze(yield* wert(k.start), "Der Schleifenanfang");
          const bis = ganze(yield* wert(k.end), "Das Schleifenende");
          const schritt = ganze(yield* wert(k.step ?? 1), "Die Schrittweite");
          if (schritt === 0) fehler("Die Schrittweite muss eine ganze Zahl ungleich 0 sein.");
          for (let i = von; schritt > 0 ? i < bis : i > bis; i += schritt) {
            zaehle();
            lokal.set(k.name, i);
            yield* folge(k.body);
          }
          break;
        }
        case "define":
          if (definitionen.has(k.name)) fehler(`Die Funktion „${k.name}“ wurde schon definiert.`);
          definitionen.set(k.name, k);
          break;
        case "call": {
          const args: Value[] = [];
          for (const x of k.args) args.push(yield* wert(x));
          yield* rufe(k.name, args);
          break;
        }
        case "set": lokal.set(k.name, kopie(geprueft(yield* wert(k.value)))); break;
        case "change": {
          const plus = zahl(yield* wert(k.value), "Die Änderung");
          lokal.set(k.name, geprueft(zahl(lies(k.name), "Die Variable") + plus));
          break;
        }
        case "append": {
          const neu = kopie(yield* wert(k.value));
          lokal.set(k.name, geprueft([...liste(lies(k.name)), neu]));
          break;
        }
        case "setItem": {
          const i = yield* wert(k.index);
          const neu = kopie(yield* wert(k.value));
          const l = [...liste(lies(k.name))];
          l[stelle(i, l.length)] = neu;
          lokal.set(k.name, geprueft(l));
          break;
        }
        case "write": umwelt.ausgabe(kopie(yield* wert(k.value))); break;
        case "return": throw new Zurueck(k.value === undefined ? undefined : kopie(yield* wert(k.value)));
        default: fehler("Diesen Befehl gibt es am Fluss nicht.");
      }
    }
  }
  yield* folge(program);
}
