import type { BinaryOperator, Expression, Program, Value } from "./engine.ts";
import { repeat } from "./courseMaps.ts";
import {
  commandsOf,
  lay,
  opposite,
  product,
  range,
  rep,
  word,
  type Generator,
  type Round,
} from "./gardenRounds.ts";
import { lane, subset, until, when } from "./gardenSensors.ts";

/**
 * Kapitel 8–12: Variablen, Zählschleifen, Funktionen, Ein- und Ausgabe, Listen.
 * Die Werte (Anzahlen, Grenzen, Eingaben, Konstanten) wechseln mit der Welt;
 * die Musterlösung ist dieselbe allgemeine Lösung oder trägt die Zahlen der Welt.
 */
const cmds = commandsOf;

/** Eine Reihe im Hin-und-her-Muster: Hinweg mit Aktion, Rückweg ohne, dann eine Reihe weiter. */
const rowProgram = (w: number, hin: string, first: string, back = w): Program => [
  repeat(w, cmds(hin)),
  ...cmds(first + "F" + first),
  repeat(back, cmds("F")),
  ...cmds(opposite(first) + "F" + opposite(first)),
];
const rowRoute = (w: number, hin: string, first: string, back = w) =>
  rep(hin, w) + first + "F" + first + rep("F", back) + opposite(first) + "F" + opposite(first);
const v = (name: string): Expression => ({ kind: "var", name });
const op = (o: BinaryOperator, left: Expression, right: Expression): Expression => ({
  kind: "binary",
  op: o,
  left,
  right,
});
const fn = (name: string, ...args: Expression[]): Expression =>
  ({ kind: "builtin", name, args }) as Expression;
const set = (name: string, value: Expression): Program[number] => ({
  type: "set",
  name,
  value,
});
const change = (name: string, value: Expression = 1): Program[number] => ({
  type: "change",
  name,
  value,
});
const write = (value: Expression): Program[number] => ({ type: "write", value });
const define = (name: string, params: string[], body: Program): Program[number] => ({
  type: "define",
  name,
  params,
  body,
});
const call = (name: string, ...args: Expression[]): Program[number] => ({
  type: "call",
  name,
  args,
});
const append = (name: string, value: Expression): Program[number] => ({
  type: "append",
  name,
  value,
});
const forEach = (
  name: string,
  start: Expression,
  end: Expression,
  body: Program,
): Program[number] => ({ type: "for", name, start, end, body });
const choose = (
  condition: Expression,
  then: Program,
  otherwise: Program = [],
): Program[number] => ({ type: "if", condition, then, otherwise });
const rep1 = (count: Expression, body: Program): Program[number] => ({
  type: "repeat",
  count,
  body,
});
const sensor = (name: "carrot" | "station" | "goal"): Expression => ({
  kind: "sensor",
  sensor: name,
});

/** Eine Welt ohne Weg: Nutrotto bleibt an der Tafel. */
const board = (
  solution: Program,
  extra: {
    initialVariables?: Record<string, Value>;
    inputs?: Value[];
    output?: Value[];
    variables?: Record<string, Value>;
  } = {},
): Round => ({
  ...lay("", {
    solution,
    expected: {
      position: "start",
      collected: 0,
      ...(extra.output ? { output: extra.output } : {}),
      ...(extra.variables ? { variables: extra.variables } : {}),
    },
  }),
  ...(extra.initialVariables ? { initialVariables: extra.initialVariables } : {}),
  ...(extra.inputs ? { inputs: extra.inputs } : {}),
});

const guarded: Program = [
  choose(sensor("carrot"), cmds("c")),
  ...cmds("F"),
];
const numbers = (from: number, to: number): Value[] => range(from, to);
// ---------------------------------------------------------------- Kapitel 8

const countedHarvest = (): Program => [
  set("anzahl", 0),
  until(
    "goal",
    [
      when("carrot", [...cmds("c"), change("anzahl")]),
      ...cmds("F"),
    ],
    true,
  ),
];

const karottenZaehlen: Generator = (c) => {
  const n = c.sweep(range(3, 10));
  const at = subset(c, n, 1, n - 1);
  return lay(lane(n, at, "c"), {
    solution: countedHarvest(),
    expected: { variables: { anzahl: at.length } },
  });
};

const restbedarf: Generator = (c) => {
  const bedarf = c.int(1, 12),
    gesammelt = c.int(0, bedarf);
  const rest = bedarf - gesammelt;
  return board(
    [set("rest", op("-", v("bedarf"), v("gesammelt"))), write(v("rest"))],
    {
      initialVariables: { bedarf, gesammelt },
      variables: { bedarf, gesammelt, rest },
      output: [rest],
    },
  );
};

const zielmenge: Generator = (c) => {
  const ziel = c.sweep(range(0, 10)),
    m = Math.max(4, ziel + c.int(0, 3));
  return {
    ...lay(rep("cF", m), {
      solution: [
        set("anzahl", 0),
        {
          type: "while",
          condition: op("<", v("anzahl"), v("ziel")),
          body: [...cmds("cF"), change("anzahl")],
        },
      ] as Program,
      expected: {
        position: false,
        collected: ziel,
        variables: { ziel, anzahl: ziel },
      },
    }),
    initialVariables: { ziel },
  };
};

const schrittbudget: Generator = (c) => {
  const n = c.sweep(range(2, 12)),
    budget = c.int(1, 12);
  const steps = Math.min(n, budget);
  const round = lay(rep("F", n), {
    flagAtStart: true,
    solution: [
      set("schritte", 0),
      {
        type: "while",
        condition: op("and", { kind: "sensor", sensor: "path" }, op("<", v("schritte"), v("budget"))),
        body: [...cmds("F"), change("schritte")],
      },
    ] as Program,
  });
  return {
    ...round,
    initialVariables: { budget },
    expected: {
      position: { x: round.start.x + steps, z: round.start.z },
      collected: 0,
      variables: { budget, schritte: steps },
    },
  };
};

const zweiBedingungen: Generator = (c) => {
  const n = c.int(4, 9);
  const carrots = subset(c, n, 1, n - 1);
  const bedarf = c.int(0, carrots.length + 2);
  const taken = Math.min(bedarf, carrots.length);
  return {
    ...lay(lane(n, carrots, "c"), {
      solution: [
        set("anzahl", 0),
        until(
          "goal",
          [
            choose(op("and", sensor("carrot"), op("<", v("anzahl"), v("bedarf"))), [
              ...cmds("c"),
              change("anzahl"),
            ]),
            ...cmds("F"),
          ],
          true,
        ),
        set("rest", op("-", v("bedarf"), v("anzahl"))),
        write(v("rest")),
      ],
      expected: {
        collected: taken,
        variables: { bedarf, anzahl: taken, rest: bedarf - taken },
        output: [bedarf - taken],
      },
    }),
    initialVariables: { bedarf },
  };
};

const energieKosten: Generator = (c) => {
  const laenge = c.int(1, 6),
    price = c.int(2, 5),
    budget = 30 + 5 * c.int(0, 2);
  const kosten = laenge * price;
  return {
    ...board(
      [
        set("kosten", op("*", v("laenge"), price)),
        write(v("kosten")),
        write(op("-", budget, v("kosten"))),
      ],
      { initialVariables: { laenge }, output: [kosten, budget - kosten] },
    ),
    description: `Nutrotto plant eine Brücke mit laenge Planken. Jede Planke kostet ${price} Energie. Berechne kosten aus laenge und gib kosten sowie die Restenergie von ${budget} aus. Nutrotto bleibt in der Werkstatt.`,
  };
};

const geradePruefen: Generator = (c) => {
  const n = c.int(0, 12);
  return board(
    [
      choose(
        op("==", op("%", v("n"), 2), 0),
        [write("Paare")],
        [write("Einzelpaket")],
      ),
    ],
    {
      initialVariables: { n },
      output: [n % 2 === 0 ? "Paare" : "Einzelpaket"],
    },
  );
};

const lieferkosten: Generator = (c) => {
  const pakete = c.int(0, 8),
    strecke = c.int(0, 9);
  return board(
    [
      choose(
        op("and", op("<=", v("pakete"), 4), op("<=", v("strecke"), 6)),
        [write("passt")],
        [write("zu groß")],
      ),
    ],
    {
      initialVariables: { pakete, strecke },
      output: [pakete <= 4 && strecke <= 6 ? "passt" : "zu groß"],
    },
  );
};

// ---------------------------------------------------------------- Kapitel 9

const mitlaufenderZaehler: Generator = (c) => {
  const n = c.sweep(range(2, 11));
  return {
    ...lay(rep("F", n), {
      solution: [forEach("i", 0, v("n"), [write(v("i")), ...cmds("F")])],
      expected: { output: numbers(0, n - 1) },
    }),
    initialVariables: { n },
  };
};

const lampenMitNummern: Generator = (c) => {
  const n = c.sweep(range(2, 11));
  return {
    ...lay(rep("bF", n), {
      solution: [
        forEach("i", 1, op("+", v("n"), 1), [
          write(v("i")),
          ...cmds("b"),
          ...cmds("F"),
        ]),
      ],
      expected: { output: numbers(1, n) },
    }),
    initialVariables: { n },
  };
};

const jedeZweiteLaterne: Generator = (c) => {
  const n = c.sweep(range(3, 13));
  const round = lay(rep("bF", n), {
    solution: [
      forEach("i", 1, op("+", v("n"), 1), [
        choose(op("==", op("%", v("i"), 2), 0), cmds("b")),
        ...cmds("F"),
      ]),
    ],
  });
  return {
    ...round,
    initialVariables: { n },
    expected: {
      ...round.expected,
      serviced: range(1, Math.floor(n / 2)).map((i) => `station-${i * 2}`),
    },
  };
};

const gestuftesFeld: Generator = (c) => {
  const [n, first] = c.sweep(product(range(2, 7), ["R", "L"]));
  let route = "";
  for (let i = 1; i <= n; i++) route += rowRoute(i, "cF", first);
  return {
    ...lay(route, {
      solution: [
        forEach("i", 1, op("+", v("n"), 1), [
          rep1(v("i"), cmds("cF")),
          ...cmds(first + "F" + first),
          rep1(v("i"), cmds("F")),
          ...cmds(opposite(first) + "F" + opposite(first)),
        ]),
      ],
    }),
    initialVariables: { n },
  };
};

const wachsendeSpirale: Generator = (c) => {
  const n = c.sweep(range(2, 11));
  let route = "";
  for (let i = 1; i <= n; i++) route += rep("F", i) + "R";
  return {
    ...lay(route, {
      visit: true,
      solution: [
        forEach("i", 1, op("+", v("n"), 1), [rep1(v("i"), cmds("F")), ...cmds("R")]),
      ],
    }),
    initialVariables: { n },
  };
};

// ---------------------------------------------------------------- Kapitel 10

const gartenmodul: Generator = (c) => {
  const [k, w, first] = c.sweep(product(range(2, 5), range(3, 5), ["R", "L"]));
  return lay(rep(rowRoute(w, "cF", first), k), {
    solution: [
      define("beet", [], rowProgram(w, "cF", first)),
      until("goal", [call("beet")], true),
    ],
  });
};

const werkzeugkasten: Generator = (c) => {
  const [beete, w] = c.sweep(product(range(2, 5), range(3, 6)));
  return {
    ...lay(rep(rowRoute(w, "cF", "R"), beete), {
      solution: [
        define("gehe", ["n"], [rep1(v("n"), cmds("F"))]),
        define("ernte", ["n"], [rep1(v("n"), cmds("cF"))]),
        define("beet", ["n"], [
          call("ernte", v("n")),
          ...cmds("RFR"),
          call("gehe", v("n")),
          ...cmds("LFL"),
        ]),
        rep1(v("beete"), [call("beet", w)]),
      ],
    }),
    initialVariables: { beete },
    description: `Ernte alle Beete mit je ${word(w)} Karotten und erreiche die Fahne. Die Startvariable beete nennt ihre Anzahl. Zerlege die Mission in mindestens zwei aufgerufene eigene Befehle; mindestens einer braucht einen wirksamen Parameter. Wähle verständliche Namen.`,
  };
};

// ---------------------------------------------------------------- Kapitel 11

const auftragLesen: Generator = (c) => {
  const k = c.sweep(range(1, 11)),
    m = Math.max(4, k + c.int(0, 2));
  return {
    ...lay(rep("cF", m), {
      solution: [
        set("auftrag", fn("read")),
        set("anzahl", 0),
        {
          type: "while",
          condition: op("<", v("anzahl"), v("auftrag")),
          body: [...cmds("cF"), change("anzahl")],
        },
      ] as Program,
      expected: { position: false, collected: k },
    }),
    inputs: [k],
  };
};

const giessauftragLesen: Generator = (c) => {
  const n = c.sweep(range(1, 11));
  return {
    ...lay(rep("gF", n), {
      solution: [
        set("n", fn("read")),
        rep1(v("n"), cmds("gF")),
        write(v("n")),
      ],
      expected: { output: [n] },
    }),
    inputs: [n],
  };
};

const lieferbudget: Generator = (c) => {
  const pakete = c.int(0, 8),
    budget = c.int(0, 25);
  const kosten = pakete * 3;
  return board(
    [
      set("pakete", fn("read")),
      set("budget", fn("read")),
      choose(
        op(">=", v("budget"), op("*", v("pakete"), 3)),
        [write("ja")],
        [write("nein")],
      ),
    ],
    { inputs: [pakete, budget], output: [budget >= kosten ? "ja" : "nein"] },
  );
};

const NAMES = [
  "Nordsteg",
  "Am alten Ufer",
  "Südbrücke",
  "Bootshaus",
  "Westufer",
  "Insel 2",
  "Rosenbeet",
  "Hinterhof",
  "Quellgarten",
  "Ostwiese",
  "Kräuterecke",
  "Obsthang",
];

const namensschild: Generator = (c) => {
  const name = c.sweep(NAMES),
    n = c.int(1, 8);
  return {
    ...lay(rep("gF", n), {
      solution: [
        set("name", fn("read")),
        set("n", fn("read")),
        rep1(v("n"), cmds("gF")),
        write(v("name")),
        write(v("n")),
      ],
      expected: { output: [name, n] },
    }),
    inputs: [name, n],
  };
};

const ersterBuchstabe: Generator = (c) => {
  const letter = c.chance(0.5) ? "L" : "G";
  const code = `${letter}${c.int(0, 999)}`;
  return board(
    [
      set("code", fn("read")),
      choose(
        op("==", fn("textPart", v("code"), 0, 1), "L"),
        [write("Licht")],
        [write("Garten")],
      ),
    ],
    { inputs: [code], output: [letter === "L" ? "Licht" : "Garten"] },
  );
};

const zweiAngebote: Generator = (c) => {
  const a = c.int(0, 20),
    b = c.int(0, 20);
  return board(
    [
      set("a", fn("read")),
      set("b", fn("read")),
      choose(
        op("<", v("a"), v("b")),
        [write("A")],
        [choose(op("<", v("b"), v("a")), [write("B")], [write("gleich")])],
      ),
    ],
    { inputs: [a, b], output: [a < b ? "A" : b < a ? "B" : "gleich"] },
  );
};

const mehrereAuftraege: Generator = (c) => {
  const n = c.int(3, 8);
  const carrots = subset(c, n, 1, n);
  const bedarf = c.int(0, carrots.length + 2);
  const taken = Math.min(bedarf, carrots.length);
  return {
    ...lay(lane(n, carrots, "c"), {
      solution: [
        set("bedarf", fn("read")),
        set("anzahl", 0),
        until(
          "goal",
          [
            choose(op("and", sensor("carrot"), op("<", v("anzahl"), v("bedarf"))), [
              ...cmds("c"),
              change("anzahl"),
            ]),
            ...cmds("F"),
          ],
          true,
        ),
        write(op("-", v("bedarf"), v("anzahl"))),
      ],
      expected: { collected: taken, output: [bedarf - taken] },
    }),
    inputs: [bedarf],
  };
};

const textauftrag: Generator = (c) => {
  const n = c.int(0, 12);
  return {
    ...lay(rep("cF", 12), {
      solution: [
        set("auftrag", fn("read")),
        set(
          "bedarf",
          fn("number", fn("textPart", v("auftrag"), 7, fn("length", v("auftrag")))),
        ),
        set("anzahl", 0),
        {
          type: "while",
          condition: op("<", v("anzahl"), v("bedarf")),
          body: [...cmds("cF"), change("anzahl")],
        },
        write(v("anzahl")),
      ] as Program,
      expected: { position: false, collected: n, output: [n] },
    }),
    inputs: [`Ernte: ${n}`],
  };
};

// ---------------------------------------------------------------- Kapitel 12

const messreihe: Generator = (c) => {
  const [k, w] = c.sweep(product(range(2, 5), range(3, 5)));
  const counts: number[] = [];
  let route = "";
  for (let row = 0; row < k; row++) {
    const at = subset(c, w, 0, w);
    counts.push(at.length);
    route += lane(w, at, "c") + "RFR" + rep("F", w) + "LFL";
  }
  return lay(route, {
    solution: [
      set("messwerte", []),
      repeat(k, [
        set("vorher", fn("collected")),
        repeat(w, guarded),
        append("messwerte", op("-", fn("collected"), v("vorher"))),
        ...cmds("RFR"),
        repeat(w, cmds("F")),
        ...cmds("LFL"),
      ]),
    ],
    expected: { variables: { messwerte: counts } },
  });
};

const auftragsliste: Generator = (c) => {
  const k = c.int(2, 5),
    w = c.int(4, 6);
  const list: number[] = Array.from({ length: k }, () => c.int(0, w));
  if (list.reduce((a, n) => a + n, 0) === 0) list[0] = c.int(1, w);
  const round = lay(rep(rowRoute(w, "cF", "R"), k), {
    solution: [
      set("auftraege", fn("read")),
      define("ernte", ["menge"], [rep1(v("menge"), cmds("cF"))]),
      forEach("i", 0, fn("length", v("auftraege")), [
        set("auftrag", fn("item", v("auftraege"), v("i"))),
        call("ernte", v("auftrag")),
        write(v("auftrag")),
        rep1(op("-", w, v("auftrag")), cmds("F")),
        ...cmds("RFR"),
        repeat(w, cmds("F")),
        ...cmds("LFL"),
      ]),
    ],
  });
  const collectedPoints = round.carrots.filter((p) => {
    const row = (p.z - round.start.z) / 2;
    return Number.isInteger(row) && p.x - round.start.x <= (list[row] ?? 0);
  });
  return {
    ...round,
    inputs: [list],
    expected: {
      ...round.expected,
      collected: list.reduce((a, n) => a + n, 0),
      collectedPoints,
      output: list,
    },
    description: `Lies die Auftragsliste: Ein Eintrag gehört zu jedem Beet der ${word(w)}er-Reihen, in Reihenfolge. Sammle am Reihenanfang genau die angegebene Menge, gehe anschließend bis zum Reihenende und über den Rückweg zum nächsten Start. Gib pro Beet die Erntezahl aus und erreiche die Fahne. Nutze eine parametrisierte Erntefunktion.`,
  };
};

export const dataGenerators: Record<string, Generator> = {
  "karotten-zaehlen": karottenZaehlen,
  restbedarf,
  zielmenge,
  schrittbudget,
  "zwei-bedingungen": zweiBedingungen,
  "energie-kosten": energieKosten,
  "pakete-gerade-pruefen": geradePruefen,
  "lieferkosten-vergleichen": lieferkosten,
  "mitlaufender-zaehler": mitlaufenderZaehler,
  "lampen-mit-nummern": lampenMitNummern,
  "jede-zweite-laterne": jedeZweiteLaterne,
  "gestuftes-feld": gestuftesFeld,
  "wachsende-spirale": wachsendeSpirale,
  gartenmodul,
  werkzeugkasten,
  "auftrag-lesen": auftragLesen,
  "giessauftrag-lesen": giessauftragLesen,
  "lieferbudget-eingabe": lieferbudget,
  "namensschild-lesen": namensschild,
  "auftrag-erster-buchstabe": ersterBuchstabe,
  "zwei-angebote-vergleichen": zweiAngebote,
  "mehrere-auftraege": mehrereAuftraege,
  textauftrag,
  messreihe,
  auftragsliste,
};
