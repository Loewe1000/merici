import type { SqlDatabase, SqlTable, SqlValue } from "../sql/types.ts";

/**
 * Datensatz der Naturstation, deterministisch aus einem Seed. Alle Namen sind
 * erfunden. Garantien, auf die die Aufgaben bauen:
 * - 4–6 Gehege mit Tieren (Pinguin, Otter, Uhu und Pelikan sind immer dabei; Pinguin und Pelikan beginnen beide mit P) plus ein
 *   leeres Gehege ohne Tier (Einfügeanomalie im tierbuch), 17–25 Tiere, 5–7 Pfleger.
 * - Mindestens je ein Gehege mit genau 4, genau 5 und mindestens 6 Tieren (trennt "= 5", "> 5" und ">= 4" von ">= 5").
 * - Genau ein Gehege hat nur 2 Tiere, alle anderen mindestens 3 (Löschanomalie: HAVING COUNT(*) <= 2 trifft genau eines),
 *   und genau eine Art kommt genau zweimal vor (trennt "> 2" von ">= 2").
 * - Flächen: Pinguinfelsen genau 250, Uhuturm über 250, Otterbach (Wasser) höchstens 250 (trennt "> 250" von ">= 250" und OR von AND).
 * - Die Futtermengen je Tag sind alle verschieden (Sortierung nach der Tagessumme ist eindeutig).
 * - Dienste: Ein Pfleger mit mehreren Diensten arbeitet immer am selben Wochentag (Mo bis Fr); ein anderer Pfleger hat im selben Gehege zwei Dienste
 *   an verschiedenen Tagen (das Paar Pfleger/Gehege ist kein Schlüssel).
 * - In einem Gehege (nie Uhu oder Pinguin) lebt ein Gast einer anderen Art: GROUP BY art
 *   ist nicht dasselbe wie GROUP BY gehege_id.
 * - Gewicht und Tagesration sind unter den Tieren eindeutig (sichere Sortierung);
 *   genau ein ab 2020 geborenes Tier (kein Uhu, kein Pinguin) hat genau 600 g;
 *   "Kaspar" und "Jupp" tragen ein p im Namen, beginnen aber nicht mit P;
 *   2–4 Tiere haben kein Gewicht (NULL). Mindestens zwei Tiernamen beginnen mit P.
 * - Jede der sieben Fütterungstage (2025-05-12 bis 2025-05-18) kommt vor.
 * - Für „Jung und hungrig“: ein Nicht-Uhu/Nicht-Pinguin mit Jahrgang 2020 und Ration über 600 g,
 *   ein junger hungriger Pinguin, ein junger und ein alter Uhu (jede falsche Bedingung ändert das Ergebnis).
 * - Der Durchschnitt der Tagesrationen ist nie ganzzahlig (trennt AVG von SUM/COUNT).
 * - Genau eine Fütterung stammt von einem Pfleger ohne Dienst im Gehege des Tiers.
 * - Genau ein Pate hat bei seinen Patenschaften widersprüchliche Adressen.
 * - n:m Pfleger–Gehege (dienste): mindestens ein Gehege hat mehrere Pfleger, mindestens ein Pfleger arbeitet in mehreren Gehegen.
 * - tierbuch ist eine bewusst redundante Kopie (Tier + Gehegedaten je Zeile); in genau einer Zeile weicht die Fläche
 *   vom Gehege ab (Änderungsanomalie). Die Tabelle ist die letzte und wird mit eigenem Zufall erzeugt.
 * - dienstplan (vor tierbuch, ohne Primär- und Fremdschlüssel-Angabe) ist eine bewusst nicht normalisierte Kopie von dienste mit
 *   Schlüssel (pfleger_id, gehege_id, wochentag) und den Namen pfleger_name und gehege_name (2. Normalform verletzt). Ein Pfleger mit
 *   mehreren Zeilen steht mit abweichendem pfleger_name darin (genau ein Pfleger hat zwei oder drei Namen).
 */
function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let v = Math.imul(s ^ (s >>> 15), s | 1);
    v ^= v + Math.imul(v ^ (v >>> 7), v | 61);
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
  };
}

interface Species {
  art: string;
  gehege: string;
  typ: string;
  kg: [number, number];
  ration: [number, number];
  futter: string[];
}
const SPECIES: Species[] = [
  {
    art: "Pinguin",
    gehege: "Pinguinfelsen",
    typ: "Felsen",
    kg: [3.2, 5.8],
    ration: [500, 900],
    futter: ["Heringe", "Sprotten"],
  },
  {
    art: "Otter",
    gehege: "Otterbach",
    typ: "Wasser",
    kg: [5.5, 11],
    ration: [700, 1200],
    futter: ["Forellen", "Krebse"],
  },
  {
    art: "Uhu",
    gehege: "Uhuturm",
    typ: "Voliere",
    kg: [1.9, 3.2],
    ration: [150, 350],
    futter: ["Mäuse", "Küken"],
  },
  {
    art: "Pelikan",
    gehege: "Pelikanteich",
    typ: "Wasser",
    kg: [4.5, 9],
    ration: [600, 1100],
    futter: ["Fische", "Krill"],
  },
  {
    art: "Storch",
    gehege: "Storchenwiese",
    typ: "Wiese",
    kg: [2.8, 4.4],
    ration: [350, 700],
    futter: ["Frösche", "Fischstücke"],
  },
  {
    art: "Luchs",
    gehege: "Luchswald",
    typ: "Wald",
    kg: [14, 24],
    ration: [800, 1400],
    futter: ["Kaninchen", "Rehfleisch"],
  },
  {
    art: "Esel",
    gehege: "Eselkoppel",
    typ: "Wiese",
    kg: [170, 250],
    ration: [3000, 5000],
    futter: ["Heu", "Möhren"],
  },
  {
    art: "Waschbär",
    gehege: "Waschbärhöhle",
    typ: "Wald",
    kg: [4.5, 9],
    ration: [250, 600],
    futter: ["Obst", "Eier"],
  },
  {
    art: "Fuchs",
    gehege: "Fuchsbau",
    typ: "Wald",
    kg: [4.5, 8],
    ration: [400, 700],
    futter: ["Hühnerfleisch", "Beeren"],
  },
];
const ANIMAL_NAMES = [
  "Pablo",
  "Pia",
  "Paula",
  "Piet",
  "Pepe",
  "Pünktchen",
  "Anton",
  "Berta",
  "Bruno",
  "Emil",
  "Elli",
  "Finn",
  "Frieda",
  "Fridolin",
  "Gustav",
  "Greta",
  "Hanni",
  "Henri",
  "Hugo",
  "Ida",
  "Jakob",
  "Karl",
  "Kira",
  "Knut",
  "Leo",
  "Lilly",
  "Lotte",
  "Max",
  "Mimi",
  "Moritz",
  "Nele",
  "Nora",
  "Olga",
  "Oskar",
  "Otto",
  "Rosa",
  "Rudi",
  "Selma",
  "Sina",
  "Toni",
  "Uschi",
  "Willi",
  "Zora",
];
const KEEPER_NAMES = [
  "Anja",
  "Bernd",
  "Carla",
  "Dirk",
  "Elif",
  "Farid",
  "Heike",
  "Ingo",
  "Jana",
  "Kemal",
  "Lena",
  "Mirko",
  "Nadine",
  "Olaf",
];
const WEEKDAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const DAYS = [
  "2025-05-12",
  "2025-05-13",
  "2025-05-14",
  "2025-05-15",
  "2025-05-16",
  "2025-05-17",
  "2025-05-18",
];
const SPONSORS = [
  "Familie Voss",
  "Herr Brandt",
  "Frau Lindner",
  "Bäckerei Krumme",
  "Klasse 7b",
  "Familie Okoye",
];
const STREETS = [
  "Birkenweg",
  "Lindenallee",
  "Mühlenstraße",
  "Am Anger",
  "Eichenring",
  "Bahnhofstraße",
];
const EMPTY_HOMES = [
  "Krankenstall",
  "Quarantäne",
  "Jungtierstall",
  "Reserveweide",
];
const TOWNS = ["Eichental", "Wiesenau", "Moosfeld", "Seebach"];

export function archivDatabase(seed: number): SqlDatabase {
  const random = rng(seed);
  const int = (lo: number, hi: number) =>
    lo + Math.floor(random() * (hi - lo + 1));
  const pick = <T>(list: T[]): T => list[Math.floor(random() * list.length)];
  const shuffle = <T>(list: T[]): T[] => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  // ---- Gehege
  const nGehege = int(4, 6);
  const others = shuffle(SPECIES.slice(4));
  const species = shuffle([
    ...SPECIES.slice(0, 4),
    ...others.slice(0, nGehege - 4),
  ]);
  const gehege: SqlValue[][] = species.map((s, i) => [
    i + 1,
    s.gehege,
    s.typ,
    int(8, 60) * 10,
  ]);
  // Flächen an der Grenze 250 (ohne weiteren Zufall): Felsen genau 250, Voliere darüber, der Otterbach (Wasser) darunter.
  for (const row of gehege) {
    const area = Number(row[3]);
    if (row[1] === "Pinguinfelsen") row[3] = 250;
    else if (row[1] === "Uhuturm" && area <= 250)
      row[3] = 260 + ((area / 10) % 5) * 10;
    else if (row[1] === "Otterbach" && area > 250)
      row[3] = (((area / 10) % 20) + 3) * 10;
  }

  // ---- Verteilung der Tiere auf die Gehege
  // Gehegegrößen: je eines mit 6, 5 und 4 Tieren (trennt "= 5", "> 5", ">= 4" von ">= 5"), der Rest wird aufgefüllt.
  // Ein Gehege hat nur 2 Tiere (Index 3), die übrigen mindestens 3.
  const sizes = [6, 5, 4, 2, ...Array(nGehege - 4).fill(3)];
  const base = sizes.reduce((a, b) => a + b, 0);
  const total = int(base, nGehege === 4 ? base + 1 : 25);
  for (let extra = total - base; extra > 0;) {
    const pool = [...sizes.keys()].filter((k) => k > 3 || k === 0);
    const g = pool[Math.floor(random() * pool.length)];
    if (sizes[g] < 7) {
      sizes[g]++;
      extra--;
    }
  }
  const counts = shuffle(sizes);

  // ---- Tiere
  const names = shuffle(ANIMAL_NAMES.slice(6)).slice(0, total);
  const pNames = shuffle(ANIMAL_NAMES.slice(0, 6));
  const tiere: SqlValue[][] = [];
  const usedWeights = new Set<number>();
  const usedRations = new Set<number>();
  species.forEach((s, g) => {
    for (let k = 0; k < counts[g]; k++) {
      let weight =
        Math.round((s.kg[0] + random() * (s.kg[1] - s.kg[0])) * 10) / 10;
      while (usedWeights.has(weight))
        weight = Math.round((weight + 0.1) * 10) / 10;
      usedWeights.add(weight);
      let ration =
        Math.round(
          (s.ration[0] + random() * (s.ration[1] - s.ration[0])) / 10,
        ) * 10;
      while (usedRations.has(ration)) ration += 10;
      usedRations.add(ration);
      tiere.push([0, "", s.art, g + 1, int(2006, 2024), weight, ration]);
    }
  });
  // Ein Gehege beherbergt zwei Arten: GROUP BY art zählt dann nicht dasselbe wie GROUP BY gehege_id.
  const guestHomes = species
    .map((_x, g) => g)
    .filter((g) => !["Uhu", "Pinguin"].includes(species[g].art));
  // am liebsten im vollen Gehege: dann fehlt es bei GROUP BY art auch in der HAVING-Aufgabe
  const guestHome = shuffle(
    guestHomes.filter(
      (g) => counts[g] === Math.max(...guestHomes.map((h) => counts[h])),
    ),
  )[0];
  const guest = tiere.find((row) => row[3] === guestHome + 1);
  // Die Art des kleinsten Geheges (2 Tiere) kommt nie als Gast vor: sie bleibt die einzige Art mit genau zwei Tieren.
  const smallArt = species[counts.indexOf(2)].art;
  if (guest)
    guest[2] = pick(
      SPECIES.filter(
        (x) =>
          !["Uhu", "Pinguin", species[guestHome].art, smallArt].includes(x.art),
      ),
    ).art;
  const order = shuffle(tiere.map((_, i) => i)); // Tier-IDs sind nicht nach Gehege sortiert
  const sorted = order.map((i) => tiere[i]);
  sorted.forEach((row, i) => {
    row[0] = i + 1;
    row[1] = names[i];
  });
  let pCount = sorted.filter((r) => String(r[1]).startsWith("P")).length;
  for (let i = 0; pCount < 2; i++) {
    if (!String(sorted[i][1]).startsWith("P")) {
      sorted[i][1] = pNames[pCount];
      pCount++;
    }
  }
  for (const i of shuffle(sorted.map((_, k) => k)).slice(0, int(2, 4)))
    sorted[i][5] = null;
  // Namen mit innerem p ("Kaspar", "Jupp") trennen LIKE 'P%' von LIKE '%P%'.
  const inner = shuffle(
    sorted
      .map((_, k) => k)
      .filter((k) => !String(sorted[k][1]).startsWith("P")),
  );
  sorted[inner[0]][1] = "Kaspar";
  sorted[inner[1]][1] = "Jupp";
  // Ein junges Tier, das weder Uhu noch Pinguin ist, mit genau 600 g Tagesration (trennt > von >=).
  const edge = shuffle(
    sorted
      .map((_, k) => k)
      .filter((k) => sorted[k][2] !== "Uhu" && sorted[k][2] !== "Pinguin"),
  )[0];
  for (const row of sorted)
    if (row !== sorted[edge] && row[6] === 600) {
      let r = 610;
      while (sorted.some((x) => x[6] === r)) r += 10;
      row[6] = r;
    }
  sorted[edge][4] = int(2020, 2024);
  sorted[edge][6] = 600;
  // Randfälle für „Jung und hungrig“ (db-und-oder): jedes falsche Zusammensetzen der Bedingung ändert das Ergebnis.
  const freeRation = (from: number) => {
    let r = from;
    while (sorted.some((x) => x[6] === r)) r += 10;
    return r;
  };
  const taken = new Set<SqlValue[]>([sorted[edge]]);
  const take = (match: (r: SqlValue[]) => boolean) => {
    const row = shuffle(sorted.filter((r) => match(r) && !taken.has(r)))[0];
    if (row) taken.add(row);
    return row;
  };
  const hungryOther = take((r) => r[2] !== "Uhu" && r[2] !== "Pinguin"); // genau 2020, mehr als 600 g
  if (hungryOther) {
    hungryOther[4] = 2020;
    hungryOther[6] = freeRation(Math.max(620, Number(hungryOther[6])));
  }
  const youngPenguin = take((r) => r[2] === "Pinguin"); // jung und hungrig, aber Pinguin (NOT)
  if (youngPenguin) {
    youngPenguin[4] = int(2020, 2024);
    youngPenguin[6] = freeRation(Math.max(620, Number(youngPenguin[6])));
  }
  const youngOwl = take((r) => r[2] === "Uhu"); // jung, Ration unter 600 (OR Uhu)
  if (youngOwl) youngOwl[4] = int(2020, 2024);
  const oldOwl = take((r) => r[2] === "Uhu"); // alt: fällt bei „AND geburtsjahr“ heraus
  if (oldOwl) oldOwl[4] = int(2008, 2018);
  // Der Durchschnitt der Tagesrationen ist keine ganze Zahl (trennt SUM/COUNT von AVG).
  // Verschiedene Zeilen der Reihe nach verschieben, bis die Summe nicht mehr durch die Zahl der Tiere teilbar ist.
  const movable = sorted.filter((r) => !taken.has(r));
  for (
    let i = 0;
    i < 200 &&
    sorted.reduce((a, r) => a + Number(r[6]), 0) % sorted.length === 0;
    i++
  ) {
    const row = movable[i % movable.length];
    row[6] = freeRation(Number(row[6]) + 10);
  }

  // ---- Pfleger und Dienste
  const nKeepers = int(5, 7);
  const pfleger: SqlValue[][] = shuffle(KEEPER_NAMES)
    .slice(0, nKeepers)
    .map((name, i) => [i + 1, name, int(2008, 2024)]);
  const duty = species.map(() => new Set<number>());
  duty.forEach((set) => {
    for (const k of shuffle(pfleger.map((p) => p[0] as number)).slice(
      0,
      int(1, 3),
    ))
      set.add(k);
  });
  for (const p of pfleger) {
    const id = p[0] as number;
    if (!duty.some((set) => set.has(id))) {
      // In keinem Gehege dürfen alle Pfleger Dienst haben (sonst gäbe es keinen „falschen“ Pfleger).
      const open = duty.filter((set) => set.size < nKeepers - 1);
      open[Math.floor(random() * open.length)].add(id);
    }
  }
  // n:m erlebbar machen, ohne Zufall zu verbrauchen: ein Gehege mit mehreren Pflegern, ein Pfleger mit mehreren Gehegen.
  const added = new Set<string>();
  const give = (g: number, id: number) => {
    duty[g].add(id);
    added.add(`${g}:${id}`);
  };
  const ids = pfleger.map((p) => p[0] as number);
  if (!duty.some((set) => set.size >= 2))
    give(0, ids.find((id) => !duty[0].has(id)) as number);
  const shifts = (id: number) => duty.filter((set) => set.has(id)).length;
  if (!ids.some((id) => shifts(id) >= 2)) {
    const g = duty.findIndex(
      (set) => !set.has(ids[0]) && set.size < nKeepers - 1,
    );
    if (g >= 0) give(g, ids[0]);
  }
  const dienste: SqlValue[][] = [];
  duty.forEach((set, g) =>
    [...set]
      .sort((a, b) => a - b)
      .forEach((p) =>
        dienste.push([
          dienste.length + 1,
          p,
          g + 1,
          added.has(`${g}:${p}`) ? WEEKDAYS[(g + p) % 7] : pick(WEEKDAYS),
        ]),
      ),
  );

  // Ein Pfleger mit mehreren Diensten arbeitet stets am selben Wochentag (trennt COUNT(*) von COUNT(DISTINCT wochentag)).
  const many = ids.find((id) => dienste.filter((r) => r[1] === id).length >= 2);
  if (many !== undefined) {
    const mine = dienste.filter((r) => r[1] === many);
    // Unter der Woche: so hat die Aufgabe „Dienste von Mo bis Fr“ immer ein Ergebnis.
    const day = WEEKDAYS[WEEKDAYS.indexOf(String(mine[0][3])) % 5];
    for (const row of mine) row[3] = day;
  }
  // Ein anderer Pfleger hat im selben Gehege zwei Dienste an verschiedenen Tagen: (Pfleger, Gehege) ist kein Schlüssel.
  const rowsOf = (id: number) => dienste.filter((r) => r[1] === id);
  const twin =
    dienste.find(
      (r) =>
        r[1] !== many &&
        rowsOf(r[1] as number).length === 1 &&
        duty[(r[2] as number) - 1].size < nKeepers - 1,
    ) ??
    dienste.find(
      (r) => r[1] !== many && duty[(r[2] as number) - 1].size < nKeepers - 1,
    );
  if (twin)
    dienste.push([
      dienste.length + 1,
      twin[1],
      twin[2],
      WEEKDAYS[(WEEKDAYS.indexOf(String(twin[3])) + 3) % 7],
    ]);

  // ---- Fütterungen
  const feedings: {
    tier: number;
    keeper: number;
    day: string;
    food: string;
    amount: SqlValue;
  }[] = [];
  for (const t of sorted) {
    const s = species[(t[3] as number) - 1];
    const keepers = [...duty[(t[3] as number) - 1]];
    for (let k = int(1, 3); k > 0; k--)
      feedings.push({
        tier: t[0] as number,
        keeper: pick(keepers),
        day: "",
        food: pick(s.futter),
        amount:
          random() < 0.08
            ? null
            : Math.round(((t[6] as number) * (0.3 + random() * 0.3)) / 10) * 10,
      });
  }
  const shuffled = shuffle(feedings);
  shuffled.forEach((f, i) => (f.day = i < 7 ? DAYS[i] : pick(DAYS)));
  if (!shuffled.some((f) => f.amount === null))
    shuffled[shuffled.length - 1].amount = null;
  // Eine falsche Fütterung: ein Pfleger ohne Dienst im Gehege, dazu Futter einer anderen Art.
  const culprit = shuffled[Math.floor(random() * shuffled.length)];
  const cg = (sorted[culprit.tier - 1][3] as number) - 1;
  culprit.keeper = pick(
    pfleger.map((p) => p[0] as number).filter((id) => !duty[cg].has(id)),
  );
  culprit.food = pick(
    pick(SPECIES.filter((s) => s.art !== species[cg].art)).futter,
  );
  // Die Tagessummen sind alle verschieden (und nicht NULL), damit eine Sortierung danach eindeutig ist.
  const daySum = (day: string) =>
    shuffled
      .filter((f) => f.day === day)
      .reduce((a, f) => a + Number(f.amount ?? 0), 0);
  for (let round = 0; round < 200; round++) {
    const seen = new Set<number>();
    const clash = DAYS.find((day) => {
      const sum = daySum(day);
      if (sum > 0 && !seen.has(sum)) {
        seen.add(sum);
        return false;
      }
      return true;
    });
    if (!clash) break;
    const row = shuffled.find((f) => f.day === clash && f.amount !== null);
    if (row) row.amount = Number(row.amount) + 10;
    else {
      const open = shuffled.find((f) => f.day === clash);
      if (open) open.amount = 10 * (1 + round);
    }
  }
  shuffled.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
  const fuetterungen: SqlValue[][] = shuffled.map((f, i) => [
    i + 1,
    f.tier,
    f.keeper,
    f.day,
    f.food,
    f.amount,
  ]);

  // ---- Patenschaften (absichtlich nicht normalisiert: die Adresse steht in jeder Zeile)
  const sponsors = shuffle(SPONSORS).slice(0, 4);
  const address = sponsors.map(
    () => `${pick(STREETS)} ${int(1, 40)}, ${pick(TOWNS)}`,
  );
  const animals = shuffle(sorted.map((t) => t[0] as number));
  const patenschaften: SqlValue[][] = [];
  let next = 0;
  sponsors.forEach((pate, i) => {
    for (let k = i === 0 ? int(2, 3) : int(1, 3); k > 0; k--) {
      patenschaften.push([
        patenschaften.length + 1,
        pate,
        address[i],
        animals[next++],
        int(1, 6) * 5,
      ]);
    }
  });
  const rowsOfFirst = patenschaften.filter((r) => r[1] === sponsors[0]);
  const moved = rowsOfFirst[rowsOfFirst.length - 1];
  moved[2] = String(moved[2]).replace(/\d+/, (n) => String(Number(n) + 10));

  // Ein Gehege ohne Tier (eigener Zufall): im alten tierbuch kann es nicht vorkommen (Einfügeanomalie).
  const extraRng = rng((seed ^ 0x51ed270b) >>> 0);
  const emptyName = EMPTY_HOMES[Math.floor(extraRng() * EMPTY_HOMES.length)];
  gehege.push([
    gehege.length + 1,
    emptyName,
    // Derselbe Typ wie ein belegtes Gehege: ein Verbund über gehege_typ findet das leere Gehege sonst zufällig nicht.
    gehege.some((g) => g[2] === "Wiese") ? "Wiese" : "Stall",
    (3 + Math.floor(extraRng() * 10)) * 10,
  ]);

  const table = (
    name: string,
    columns: string[],
    rows: SqlValue[][],
    extra: Pick<SqlTable, "primaryKey" | "foreignKeys"> = { primaryKey: "id" },
  ): SqlTable => ({ name, columns, rows, ...extra });
  // ---- tierbuch: redundante Kopie mit eigenem Zufall (die übrigen Tabellen bleiben unberührt)
  const side = rng((seed ^ 0x9e3779b9) >>> 0);
  const tierbuch: SqlValue[][] = [...sorted]
    .sort((a, b) => (a[0] as number) - (b[0] as number))
    .map((t, i) => {
      const g = gehege[(t[3] as number) - 1];
      return [i + 1, t[1], g[1], g[2], g[3]];
    });
  const stale = tierbuch[Math.floor(side() * tierbuch.length)];
  stale[4] = Number(stale[4]) + 10 * (1 + Math.floor(side() * 5));

  // ---- dienstplan: nicht normalisierte Kopie von dienste (eigener Zufall, die übrigen Tabellen bleiben unberührt)
  const plan = rng((seed ^ 0x2f6e2b1d) >>> 0);
  const dienstplan: SqlValue[][] = dienste.map((d) => [
    d[1],
    d[2],
    d[3],
    pfleger[(d[1] as number) - 1][1],
    gehege[(d[2] as number) - 1][1],
  ]);
  const atLeast = (n: number) =>
    pfleger
      .map((p) => p[0] as number)
      .filter((id) => dienstplan.filter((r) => r[0] === id).length >= n);
  const choose = <T>(list: T[]) =>
    list.splice(Math.floor(plan() * list.length), 1)[0];
  if (atLeast(2).length > 0) {
    // 2 oder 3 Namen je Runde, ohne festes Muster: eine Abfrage kann die Antwort nicht an der Schreibweise ablesen.
    const names = atLeast(3).length > 0 && plan() < 0.5 ? 3 : 2;
    const id = choose(atLeast(names));
    const rows = dienstplan.filter((r) => r[0] === id);
    const name = String(rows[0][3]);
    const typos = [
      `${name} ${choose([..."BKMRSW"])}.`,
      name + name.slice(-1),
      name.slice(0, -1),
      name.slice(0, -2) + name.slice(-1) + name.slice(-2, -1),
      `${name}h`,
      `${name[0]}.`,
    ];
    for (let i = 1; i < names; i++) choose(rows)[3] = choose(typos);
  }

  return {
    tables: [
      table("gehege", ["id", "name", "typ", "flaeche"], gehege),
      table(
        "tiere",
        [
          "id",
          "name",
          "art",
          "gehege_id",
          "geburtsjahr",
          "gewicht",
          "tagesration",
        ],
        sorted,
        {
          primaryKey: "id",
          foreignKeys: [
            {
              column: "gehege_id",
              references: { table: "gehege", column: "id" },
            },
          ],
        },
      ),
      table("pfleger", ["id", "name", "seit"], pfleger),
      table(
        "dienste",
        ["id", "pfleger_id", "gehege_id", "wochentag"],
        dienste,
        {
          primaryKey: "id",
          foreignKeys: [
            {
              column: "pfleger_id",
              references: { table: "pfleger", column: "id" },
            },
            {
              column: "gehege_id",
              references: { table: "gehege", column: "id" },
            },
          ],
        },
      ),
      table(
        "fuetterungen",
        ["id", "tier_id", "pfleger_id", "datum", "futter", "menge_g"],
        fuetterungen,
        {
          primaryKey: "id",
          foreignKeys: [
            { column: "tier_id", references: { table: "tiere", column: "id" } },
            {
              column: "pfleger_id",
              references: { table: "pfleger", column: "id" },
            },
          ],
        },
      ),
      table(
        "patenschaften",
        ["id", "pate", "adresse", "tier_id", "betrag"],
        patenschaften,
        {
          primaryKey: "id",
          foreignKeys: [
            { column: "tier_id", references: { table: "tiere", column: "id" } },
          ],
        },
      ),
      table(
        "dienstplan",
        ["pfleger_id", "gehege_id", "wochentag", "pfleger_name", "gehege_name"],
        dienstplan,
        {},
      ),
      table(
        "tierbuch",
        ["id", "tier", "gehege_name", "gehege_typ", "flaeche"],
        tierbuch,
      ),
    ],
  };
}

/**
 * Einstiegstabelle für die ersten Aufgaben: nur `tiere` mit den Spalten id, name, art, geburtsjahr und acht Zeilen
 * (immer zwei Pinguine, dazu Otter, Uhu, Pelikan und zwei weitere Tiere), nach id geordnet und von 1 an neu nummeriert. Sie ist ein Auszug der
 * Datenbank des Seeds, also ändern sich Namen und Jahrgänge je Runde.
 */
export function archivEinstieg(seed: number): SqlDatabase {
  const full = archivDatabase(seed).tables.find((t) => t.name === "tiere")!;
  const ix = (column: string) => full.columns.indexOf(column);
  const art = ix("art");
  const chosen = new Set<number>();
  const take = (wanted: string, count: number) => {
    full.rows.forEach((row, i) => {
      if (
        row[art] === wanted &&
        count > 0 &&
        !chosen.has(i)
      ) {
        chosen.add(i);
        count--;
      }
    });
  };
  take("Pinguin", 2);
  for (const wanted of ["Otter", "Uhu", "Pelikan"]) take(wanted, 1);
  full.rows.forEach((row, i) => {
    if (chosen.size < 8 && !chosen.has(i) && row[art] !== "Pinguin")
      chosen.add(i);
  });
  const columns = ["id", "name", "art", "geburtsjahr"];
  const rows = [...chosen]
    .sort((a, b) => a - b)
    .map((i, n) => columns.map((c) => (c === "id" ? n + 1 : full.rows[i][ix(c)])));
  return { tables: [{ name: "tiere", columns, rows, primaryKey: "id" }] };
}
