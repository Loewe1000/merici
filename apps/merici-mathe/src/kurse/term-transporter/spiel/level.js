// Die dreizehn Hallen in vier Kapiteln, jede als Vorlage mit wechselnden Zahlen.
//
// Eine Vorlage hat `zahlen`, die Liste aller erlaubten Zahlensätze, und `baue`, das aus einem
// Zahlensatz die fertige Halle macht. Der erste Zahlensatz ist die Startfassung in LEVEL,
// neueZahlen(level) liefert einen anderen. Die Maschinen stehen immer am selben Platz, darum
// gilt `zuege` für alle Zahlen. Die Prüfung baut jede Halle mit jedem Zahlensatz.
//
// Felder einer Halle:
// maschinen: [Rechnung, Spalte, Reihe]; "+" allein ist ein Zusammenzähler.
// ausgaenge: `ziel` ist die Ladung a·x + b, `zeige` sagt, ob der Auftrag als
// Zahlen, in Worten (dann steht er im Text) oder als Term dasteht.
// dach: Vor dem Tor steht eine fertige Fabrik. `term` ist ihre Rechnung a·x + b.
// wege: So viele wirklich verschiedene Lösungen gibt es; nach der ersten wird gefragt.
// heft: der Satz danach; beim Rückweg die Umformung als [Gleichung, Rechenschritt].
// zuege: eine Lösung als Folge von Zügen, Feld für Feld gezeigt — für die Prüfung.

const von = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
/** Alle Kombinationen, die `passt`; der Startsatz steht vorn. */
function saetze(start, werte, passt = () => true) {
  const alle = Object.entries(werte).reduce((liste, [name, w]) => liste.flatMap((s) => w.map((v) => ({ ...s, [name]: v }))), [{}]);
  const gleich = (s) => Object.keys(start).every((k) => s[k] === start[k]);
  return [start, ...alle.filter((s) => !gleich(s) && passt(s))];
}

const FACH = { 2: "verdoppel", 3: "verdreifach", 4: "vervierfach", 5: "verfünffach" };
const fachen = (m) => `${FACH[m]}n`.replace("chn", "chen");
const gefacht = (m) => `${FACH[m]}t`;
const DAS_FACHE = { 2: "das Doppelte", 3: "das Dreifache", 4: "das Vierfache" };
const ZIFFER = { 3: "Drei", 4: "Vier", 5: "Fünf", 6: "Sechs", 7: "Sieben", 8: "Acht", 9: "Neun" };
const gross = (t) => t[0].toUpperCase() + t.slice(1);
const minus = (n) => (n < 0 ? `−${-n}` : `${n}`);
const klammer = (n) => (n < 0 ? `(${minus(n)})` : `${n}`);
const plus = (n) => (n < 0 ? `− ${-n}` : `+ ${n}`);

const TOR = [0, 3];
const halle = ({ m, b, c }) => ({ tor: TOR, maschinen: [[`+${b}`, 3, 1], [`+${c}`, 3, 5], [`*${m}`, 6, 3]] });
/**
 * Mit zwei Plus-Maschinen und einer Mal-Maschine soll jeder Auftrag nur auf eine Art gehen.
 * Jede Zahl kommt gar nicht, nach dem Mal (einfach) oder davor (m-fach) dazu.
 */
const eindeutig = ({ m, b, c }) => {
  if (b === c) return false;
  const summen = [0, 1, m].flatMap((s) => [0, 1, m].map((t) => s * b + t * c));
  return [b, m * b].every((ziel) => summen.filter((s) => s === ziel).length === 1);
};
const HALLENZAHLEN = saetze({ m: 2, b: 3, c: 4 }, { m: [2, 3, 4], b: von(2, 7), c: von(2, 7) }, eindeutig);
const PROBEN = { proben: [1, 2, 5], letztes: 10 };

const VORLAGEN = [
  {
    // Aus der 1 machen beide Maschinen dasselbe, erst die 2 entscheidet.
    zahlen: saetze({ b: 3, art: "+" }, { b: von(2, 8), art: ["+", "*"] }),
    baue: ({ b, art }) => ({
      id: "1", name: "Erste Fahrt", tor: TOR, maschinen: [[`*${b + 1}`, 4, 1], [`+${b}`, 4, 5]],
      ausgaenge: [{ name: "A", ort: [8, 3], ziel: art === "+" ? [1, b] : [b + 1, 0], zeige: "zahlen", schild: art === "+" ? `x + ${b}` : `${b + 1} · x` }],
      text: "Zieh ein Band vom Tor durch die richtige Maschine zum Ausgang.",
      ...PROBEN,
      tipp: `Aus 1 wird ${b + 1}. Aber was macht dieselbe Maschine aus der 2?`,
      heft: art === "+" ? `Für x = 10: x + ${b} = 10 + ${b} = ${10 + b}` : `Für x = 10: ${b + 1} · x = ${b + 1} · 10 = ${10 * (b + 1)}`,
      zuege: [[[0, 3], art === "+" ? [4, 5] : [4, 1], [8, 3]]],
    }),
  },
  {
    zahlen: HALLENZAHLEN,
    baue: ({ m, b, c }) => ({
      id: "2", name: `Erst ${fachen(m)}`, ...halle({ m, b, c }),
      ausgaenge: [{ name: "A", ort: [8, 1], ziel: [m, b], zeige: "worte", schild: `${m} · x + ${b}` }],
      text: `Auftrag: Erst ${fachen(m)}, dann ${b} dazu.`,
      ...PROBEN,
      tipp: "Welche Maschine muss als erste rechnen, auch wenn sie weiter hinten steht?",
      heft: `Für x = 10: ${m} · x + ${b} = ${m} · 10 + ${b} = ${10 * m + b}`,
      zuege: [[[0, 3], [6, 3], [6, 2], [3, 1], [3, 0], [8, 1]]],
    }),
  },
  {
    zahlen: HALLENZAHLEN,
    baue: ({ m, b, c }, start) => ({
      id: "3", name: `Erst ${{ 2: "zwei", 3: "drei", 4: "vier", 5: "fünf", 6: "sechs", 7: "sieben" }[b]} dazu`, ...halle({ m, b, c }),
      ausgaenge: [{ name: "A", ort: [8, 1], ziel: [m, m * b], zeige: "worte", schild: `${m} · (x + ${b})` }],
      text: `${start ? "Neuer Auftrag, dieselbe Halle:" : "Auftrag:"} Erst ${b} dazu, dann alles ${fachen(m)}.`,
      ...PROBEN,
      tipp: `Was passiert mit der ${b}, wenn sie schon vor dem ${gross(fachen(m))} dabei ist?`,
      heft: `${m} · (x + ${b}) liefert immer ${(m - 1) * b} mehr als ${m} · x + ${b}, weil die ${b} mit${gefacht(m)} wird.`,
      zuege: [[[0, 3], [3, 1], [6, 3], [8, 1]]],
    }),
  },
  {
    zahlen: HALLENZAHLEN,
    baue: ({ m, b, c }) => ({
      id: "4", name: "Noch einmal dieselbe Zahl", ...halle({ m, b, c }), kopierer: true,
      ausgaenge: [
        { name: "A", ort: [8, 1], ziel: [1, b], zeige: "term", schild: `x + ${b}` },
        { name: "B", ort: [8, 4], ziel: [m, m * b], zeige: "term", schild: `${m} · (x + ${b})` },
      ],
      text: "Zwei Ausgänge! Neu: Zieh aus einem Band ein zweites heraus. Dort sitzt dann ein Kopierer.",
      ...PROBEN, frage: "B",
      tipp: `Beide Ausgänge brauchen die + ${b}, es gibt aber nur eine. Wo muss kopiert werden?`,
      heft: `x + ${b} steckt in ${m} · (x + ${b}).`,
      zuege: [[[0, 3], [3, 1], [8, 1]], [[5, 1], [6, 3], [8, 4]]],
    }),
  },
  {
    // art: 3 · x, 4 · x oder 3 · x + d
    zahlen: saetze({ art: 3, d: 2 }, { art: [3, 4, "d"], d: von(2, 6) }),
    baue: ({ art, d }) => ({
      id: "5", name: "Kein Mal in der Halle", kopierer: true, tor: TOR, maschinen: [[`+${d}`, 3, 1], ["+", 4, 4], ["+", 6, 3]],
      ausgaenge: [{ name: "A", ort: [8, 3], ziel: { 3: [3, 0], 4: [4, 0], d: [3, d] }[art], zeige: "zahlen", schild: { 3: "x + x + x", 4: "x + x + x + x", d: `x + x + x + ${d}` }[art] }],
      text: "Neu: der Zusammenzähler. Zwei Zahlen hinein, die Summe heraus.",
      ...PROBEN,
      tipp: {
        3: "Aus 5 wird 15. Wie oft steckt die 5 darin?",
        4: "Aus 5 wird 20. Wie oft steckt die 5 darin? Auch eine Summe darfst du kopieren.",
        d: `Aus 5 wird ${15 + d}. Wie oft steckt die 5 darin, und was bleibt übrig?`,
      }[art],
      heft: { 3: "x + x + x = 3 · x", 4: "x + x + x + x = 4 · x", d: `x + x + x + ${d} = 3 · x + ${d}` }[art],
      zuege: [
        [[0, 3], [3, 3], [4, 4], [6, 3], [8, 3]], [[1, 3], [1, 4], [2, 5], [4, 5], [4, 4]],
        { 3: [[2, 3], [2, 2], [6, 2], [6, 3]], 4: [[5, 4], [5, 5], [7, 5], [7, 4], [6, 4], [6, 3]], d: [[2, 3], [2, 1], [3, 1], [6, 1], [6, 3]] }[art],
      ],
    }),
  },
  {
    zahlen: saetze({ e: 4, f: 3, bus: 50 }, { e: von(3, 7), f: von(2, 5), bus: [40, 50, 60, 80, 90] }, ({ e, f }) => e > f),
    baue: ({ e, f, bus }) => ({
      id: "6", name: "Klassenfahrt", kopierer: true, tor: TOR, maschinen: [[`*${e}`, 3, 1], [`*${f}`, 3, 3], [`*${e + f}`, 3, 5], ["+", 5, 2], [`+${bus}`, 6, 4]],
      ausgaenge: [{ name: "A", ort: [8, 3], ziel: [e + f, bus], zeige: "worte", schild: `${e + f} · x + ${bus}` }],
      text: `x Kinder fahren mit. Jedes zahlt ${e} € Eintritt und ${f} € für Essen. Der Bus kostet einmal ${bus} €. Was kostet alles zusammen?`,
      proben: [1, 10, 20], letztes: 30, wege: 2,
      tipp: "Was hängt an der Zahl der Kinder, was zahlt man nur einmal?",
      heft: `${e} · x + ${f} · x + ${bus} = ${e + f} · x + ${bus}`,
      zuege: [[[0, 3], [3, 5], [6, 4], [8, 3]]],
    }),
  },
  {
    zahlen: saetze({ m: 2, b: 5 }, { m: [2, 3, 4], b: von(3, 9) }),
    baue: ({ m, b }) => ({
      id: "7", name: `Nur eine ${ZIFFER[b]}`, kopierer: true, tor: TOR, maschinen: [[`*${m}`, 3, 4], [`+${b}`, 3, 1], ["+", 6, 3]],
      ausgaenge: [
        { name: "A", ort: [8, 1], ziel: [1, b], zeige: "term", schild: `x + ${b}` },
        { name: "B", ort: [8, 4], ziel: [m + 1, b], zeige: "term", schild: `${m + 1} · x + ${b}` },
      ],
      text: `Beide Ausgänge brauchen eine ${b}, aber es gibt nur eine Maschine + ${b}.`,
      ...PROBEN, frage: "B",
      tipp: `x + ${b} steckt in ${m + 1} · x + ${b}. Was fehlt dann noch?`,
      heft: `${m + 1} · x + ${b} = ${m} · x + (x + ${b})`,
      zuege: [[[0, 3], [3, 1], [8, 1]], [[1, 3], [1, 4], [3, 4], [6, 3], [8, 4]], [[5, 1], [5, 2], [6, 3]]],
    }),
  },

  // --- Kapitel 3: anders gebaut, gleich geliefert
  {
    zahlen: saetze({ b: 3 }, { b: von(2, 9) }),
    baue: ({ b }) => ({
      id: "8", name: "Ohne Mal", kopierer: true, tor: TOR, maschinen: [[`+${b}`, 3, 1], [`+${2 * b}`, 3, 5], ["+", 5, 3]],
      ausgaenge: [{ name: "A", ort: [8, 3], ziel: [2, 2 * b], zeige: "beides", schild: `2 · (x + ${b})` }],
      text: "Die Mal-Maschine ist kaputt. Bau etwas, das trotzdem dasselbe liefert.",
      ...PROBEN, wege: 2,
      tipp: `Verdoppeln heißt: zweimal dasselbe zusammenzählen. Was wird hier verdoppelt, nur x oder auch die ${b}?`,
      heft: `Alle drei liefern dasselbe, kurz 2 · x + ${2 * b}: Verdoppelt wird die ganze Klammer, auch die ${b}.`,
      zuege: [[[0, 3], [3, 1], [5, 1], [5, 3], [8, 3]], [[4, 1], [4, 3], [5, 3]]],
    }),
  },
  {
    // Die beiden Plus-Maschinen ergeben zusammen m · b.
    zahlen: saetze({ m: 2, b: 3, p: 3 }, { m: [2, 3, 4], b: von(2, 6), p: von(1, 12) }, ({ m, b, p }) => 2 * p <= m * b && m * b <= 18),
    baue: ({ m, b, p }) => ({
      id: "9", name: "Ein Mal für zwei", kopierer: true, tor: TOR, maschinen: [[`*${m}`, 3, 4], [`+${p}`, 4, 1], [`+${m * b - p}`, 6, 2]],
      ausgaenge: [
        { name: "A", ort: [8, 1], ziel: [m, m * b], zeige: "term", schild: `${m} · (x + ${b})` },
        { name: "B", ort: [8, 4], ziel: [m, 0], zeige: "term", schild: `${m} · x` },
      ],
      text: `Beide Ausgänge brauchen ${DAS_FACHE[m]}, aber es gibt nur eine Maschine · ${m}.`,
      ...PROBEN, frage: "A",
      tipp: `Für B muss zuerst ${gefacht(m)} werden. Wie viel fehlt danach noch bis A?`,
      heft: `Also ist ${m} · (x + ${b}) = ${m} · x + ${m * b}. Die ${b} wird mit${gefacht(m)}.`,
      zuege: [[[0, 3], [0, 4], [3, 4], [8, 4]], [[5, 4], [5, 3], [4, 3], [4, 1], [6, 1], [6, 2], [8, 2], [8, 1]]],
    }),
  },
  {
    zahlen: saetze({ m: 4, b: 5 }, { m: von(2, 5), b: von(2, 9) }),
    baue: ({ m, b }) => ({
      id: "10", name: `Einmal ${fachen(m)}`, kopierer: true, tor: TOR, maschinen: [[`+${b}`, 2, 1], [`*${m}`, 6, 3], ["+", 4, 3]],
      ausgaenge: [{ name: "A", ort: [8, 3], ziel: [2 * m, m * b], zeige: "beides", schild: `${m} · x + ${m} · (x + ${b})` }],
      text: `Hier wird zweimal ${gefacht(m)}, es gibt aber nur eine Maschine · ${m}. Schaffst du es trotzdem?`,
      ...PROBEN,
      tipp: `Kann die Maschine · ${m} beides auf einmal erledigen? Was muss dann vorher schon beisammen sein?`,
      heft: `${m} · x + ${m} · (x + ${b}) = ${m} · (2 · x + ${b}) = ${2 * m} · x + ${m * b}`,
      zuege: [[[0, 3], [2, 3], [4, 3], [6, 3], [8, 3]], [[1, 3], [1, 1], [2, 1], [4, 1], [4, 3]]],
    }),
  },

  // --- Kapitel 4: Rückweg
  {
    // Die falsche Minus-Maschine nimmt so viel weg, wie malgenommen wurde.
    zahlen: saetze({ m: 2, b: 3, x: 7 }, { m: von(2, 5), b: von(2, 9), x: [3, 4, 6, 7, 8, 9] }, ({ m, b }) => [0, 1, m].flatMap((s) => [0, 1, m].map((t) => s * b + t * m)).filter((s) => s === b).length === 1),
    baue: ({ m, b, x }) => ({
      id: "11", name: "Hin und zurück", kopierer: true, tor: [1, 3], dach: { term: [m, b], schild: `${m} · x + ${b}` },
      maschinen: [[`:${m}`, 3, 2], [`-${m}`, 3, 5], [`-${b}`, 6, 3]],
      ausgaenge: [{ name: "A", ort: [8, 1], ziel: [1, 0], zeige: "term", schild: "x" }],
      text: `Unter dem Dach wird ${m} · x + ${b} gerechnet. Bau den Rückweg: Am Ausgang soll wieder x ankommen.`,
      proben: [1, 2, 5], letztes: x,
      tipp: `Unter dem Dach kam die ${b} zuletzt dazu. Was muss also zuerst wieder weg?`,
      ...umformung(m, b, x),
      zuege: [[[1, 3], [6, 3], [6, 2], [3, 2], [3, 1], [8, 1]]],
    }),
  },
  {
    zahlen: saetze({ m: 4, b: 6, x: -5 }, { m: von(2, 5), b: von(3, 9), x: von(-9, -2) }),
    baue: ({ m, b, x }) => ({
      id: "12", name: "Unter null", kopierer: true, tor: [1, 3], dach: { term: [m, -b], schild: `${m} · x − ${b}` },
      maschinen: [[`:${m}`, 3, 2], [`-${b}`, 3, 5], [`+${b}`, 6, 3]],
      ausgaenge: [{ name: "A", ort: [8, 1], ziel: [1, 0], zeige: "term", schild: "x" }],
      text: "Jetzt kommen auch Zahlen unter null heraus. Bau wieder den Rückweg zu x.",
      proben: [1, 2, 5], letztes: x,
      tipp: `Unter dem Dach wurden zuletzt ${b} weggenommen. Wie macht man das rückgängig?`,
      ...umformung(m, -b, x),
      zuege: [[[1, 3], [6, 3], [6, 2], [3, 2], [3, 1], [8, 1]]],
    }),
  },
  {
    // Unter dem Dach: p · q · (x + c). Bei B ist erst durch p geteilt.
    zahlen: saetze({ p: 2, q: 2, c: 2, x: 9 }, { p: [2, 3], q: [2, 3], c: von(1, 4), x: [3, 4, 6, 7, 8, 9] }),
    baue: ({ p, q, c, x }) => {
      const [a, b, d] = [p * q, p * q * c, q * c];
      const [ganz, halb, rest] = [a * x + b, q * x + d, q * x];
      return {
        id: "13", name: "Halt auf halbem Weg", kopierer: true, tor: [1, 3], dach: { term: [a, b], schild: `${a - 1} · x + x + ${b}` },
        maschinen: [[`:${p}`, 3, 3], [`-${b}`, 3, 5], [`-${d}`, 4, 1], [`:${q}`, 6, 1]],
        ausgaenge: [
          { name: "A", ort: [8, 1], ziel: [1, 0], zeige: "term", schild: "x" },
          { name: "B", ort: [8, 4], ziel: [q, d], zeige: "term", schild: `${q} · x + ${d}` },
        ],
        text: `Bei A soll x ankommen, bei B unterwegs ${q} · x + ${d}.`,
        proben: [1, 2, 5], letztes: x, frage: "A",
        tipp: `${a - 1} · x + x sind ${a} · x. Und ${q} · x + ${d} ist ${{ 2: "die Hälfte", 3: "ein Drittel" }[p]} von ${a} · x + ${b}.`,
        heft: [[`${a} · x + ${b} = ${ganz}`, `: ${p}`], [`${q} · x + ${d} = ${halb}`, `− ${d}`], [`${q} · x = ${rest}`, `: ${q}`], [`x = ${x}`]],
        probe: `Probe: ${a - 1} · ${x} + ${x} + ${b} = ${ganz}`,
        zuege: [[[1, 3], [3, 3], [5, 3], [5, 4], [8, 4]], [[4, 3], [4, 1], [6, 1], [8, 1]]],
      };
    },
  },
];

/** m · x + b = … Schritt für Schritt aufgelöst, mit Probe. */
function umformung(m, b, x) {
  const e = m * x + b;
  return {
    heft: [[`${m} · x ${plus(b)} = ${minus(e)}`, plus(-b)], [`${m} · x = ${minus(m * x)}`, `: ${m}`], [`x = ${minus(x)}`]],
    probe: `Probe: ${m} · ${klammer(x)} ${plus(b)} = ${minus(e)}`,
  };
}

const fassung = (v, satz) => v.baue(v.zahlen[satz], satz === 0);
/** Welcher Zahlensatz in einer Halle steckt; die Startfassung ist 0. */
const satzVon = new WeakMap();
function merke(level, satz) { satzVon.set(level, satz); return level; }

/** Die Startfassungen: mit ihnen beginnt jedes Gerät, damit alle über dieselbe Aufgabe reden können. */
export const LEVEL = VORLAGEN.map((v) => merke(fassung(v, 0), 0));

/** Jede Halle mit jedem Zahlensatz, für die Prüfung. */
export const ALLE_FASSUNGEN = VORLAGEN.map((v) => v.zahlen.map((_, i) => fassung(v, i)));

/** Dieselbe Halle mit anderen Zahlen als jetzt. */
export function neueZahlen(level, zufall = Math.random) {
  const i = LEVEL.findIndex((l) => l.id === level.id);
  const v = VORLAGEN[i];
  const jetzt = satzVon.get(level) ?? 0;
  const satz = (jetzt + 1 + Math.floor(zufall() * (v.zahlen.length - 1))) % v.zahlen.length;
  return merke(fassung(v, satz), satz);
}

export const KAPITEL = [
  { name: "Ein Band", ziel: "Der Weg ist der Term", ab: 0 },
  { name: "Kopierer", ziel: "Was wird mehrmals gebraucht?", ab: 3 },
  { name: "Anders gebaut, gleich geliefert", ziel: "Gleichwertige Terme", ab: 7 },
  { name: "Rückweg", ziel: "Gleichungen lösen", ab: 10 },
].map((k, i, alle) => ({ ...k, hallen: LEVEL.slice(k.ab, alle[i + 1]?.ab) }));
