/**
 * Jahrgang 10, Kapitel 2 Netzwerke und Internet (Unterkapitel jg10-2-1 Komponenten eines Netzwerks, jg10-2-2 Dezentraler
 * Aufbau, jg10-2-3 Kommunikationswege, jg10-2-4 Lokales Netz entwerfen, jg10-2-5 Lokal oder verteilt, jg10-2-6 Information
 * und Daten). Hilfen und ein Beispiel: hilfen.ts.
 *
 * Aufbau jedes Unterkapitels: zuerst eine Erarbeitung (Info-Kasten und eine leichte Frage), danach geführt vor frei.
 * Netzskizzen sind die Anzeige „graph“ (Rechteck-Knoten für Geräte). Was sich berechnen lässt (Erreichbarkeit bei Ausfall,
 * Wege, Netzadressen, Zahl der Switche), berechnen die Generatoren selbst; nichts davon steht fest im Text.
 * Webseiten kommen aus der Schule (schulztube.de und ähnliche), Personennamen gibt es hier nicht.
 */
import type { Anzeige, AufgabeB, AufgabeK, AufgabeO, AufgabeS, AufgabeT, AufgabeZ, GraphKante, GraphKnoten, KZelle } from "../aufgaben";
import type { Katalogeintrag } from "../katalog";
import { zufall, type Zufall } from "../zufall";
import { eintrag, kopf } from "./hilfen";

const ORT_KOMPONENTEN = "jg10-2-1";
const ORT_DEZENTRAL = "jg10-2-2";
const ORT_WEGE = "jg10-2-3";
const ORT_LAN = "jg10-2-4";
const ORT_VERTEILT = "jg10-2-5";
const ORT_INFO = "jg10-2-6";

// ---------------------------------------------------------------------------------------------------------------------
// Gemeinsame Hilfen

const text = (t: string): Anzeige => ({ art: "text", text: t });
const geraet = (id: string, t: string, x: number, y: number, hervor = false): GraphKnoten => ({ id, x, y, text: t, form: "rechteck", ...(hervor ? { hervor: true } : {}) });
const linie = (von: string, nach: string): GraphKante => ({ von, nach });

const SEITEN = ["schulztube.de", "schulzchat.de", "schulzgram.de", "schulznet.de", "schulzwiki.de", "schulzcloud.de", "schulzmusik.de", "schulzplan.de"] as const;
const ENDGERAETE = ["Laptop", "Schul-PC", "Tablet", "Smartphone", "Konsole", "Smart-TV", "Notebook"] as const;

type Opt = { text: string; richtig: true } | { text: string; richtig?: false; hinweis: string; fehlercode: string };
const ok = (t: string): Opt => ({ text: t, richtig: true });
const nein = (t: string, hinweis: string, fehlercode: string): Opt => ({ text: t, hinweis, fehlercode });

/** Optionen mischen, ids vergeben; mehrere richtige Optionen ergeben eine Mehrfachauswahl */
function waehlen(z: Zufall, liste: readonly Opt[]): Pick<AufgabeS, "optionen" | "richtig" | "richtigMehrere"> {
  const gemischt = z.mischen(liste);
  const optionen = gemischt.map((o, i) => ({ id: `o${i}`, anzeige: text(o.text), text: o.text, ...(o.richtig ? {} : { hinweis: o.hinweis, fehlercode: o.fehlercode }) }));
  const ids = optionen.filter((_, i) => gemischt[i].richtig).map((o) => o.id);
  return { optionen, richtig: ids[0], ...(ids.length > 1 ? { richtigMehrere: ids } : {}) };
}

/** Wie `z.auswahl`, aber die Elemente behalten die Reihenfolge der Liste (gleiche Wahl gibt gleichen Inhalt) */
const teilmenge = <T,>(z: Zufall, liste: readonly T[], anzahl: number): T[] => {
  const gewaehlt = z.auswahl(liste, anzahl);
  return liste.filter((x) => gewaehlt.includes(x));
};

const zahlEingabe = { label: "Anzahl", platzhalter: "Zahl", art: "zahl" } as const;

/** Elemente gemischt, nie schon in der Ausgangsreihenfolge */
function nichtSortiert<T>(z: Zufall, liste: readonly T[]): T[] {
  let m = z.mischen(liste);
  while (liste.length > 1 && m.every((x, i) => x === liste[i])) m = z.mischen(liste);
  return m;
}

// ---------------------------------------------------------------------------------------------------------------------
// Graphen: Erreichbarkeit und Wege

type Kante2 = readonly [string, string];

function nachbarn(kanten: readonly Kante2[]): Map<string, string[]> {
  const m = new Map<string, string[]>();
  for (const [a, b] of kanten) {
    m.set(a, [...(m.get(a) ?? []), b]);
    m.set(b, [...(m.get(b) ?? []), a]);
  }
  return m;
}

/** Alle Knoten, die von `start` aus erreichbar sind; `aus` ist ausgefallen und lässt nichts durch */
function erreichbar(start: string, kanten: readonly Kante2[], aus?: string): Set<string> {
  const nb = nachbarn(kanten);
  const gesehen = new Set([start]);
  const stapel = [start];
  while (stapel.length > 0) {
    const k = stapel.pop()!;
    for (const n of nb.get(k) ?? []) {
      if (n !== aus && !gesehen.has(n)) {
        gesehen.add(n);
        stapel.push(n);
      }
    }
  }
  return gesehen;
}

/** Alle Wege von `von` nach `nach`, in denen kein Gerät zweimal vorkommt */
function wege(von: string, nach: string, kanten: readonly Kante2[]): string[][] {
  const nb = nachbarn(kanten);
  const alle: string[][] = [];
  const geh = (pfad: string[]) => {
    const k = pfad[pfad.length - 1];
    if (k === nach) {
      alle.push(pfad);
      return;
    }
    for (const n of nb.get(k) ?? []) if (!pfad.includes(n)) geh([...pfad, n]);
  };
  geh([von]);
  return alle;
}

const alsKanten = (kanten: readonly Kante2[]): GraphKante[] => kanten.map(([a, b]) => linie(a, b));

type Lage2 = Readonly<Record<string, readonly [number, number]>>;

/** Kreuzen sich zwei Strecken? (Strecken mit gemeinsamem Endpunkt zählen nicht, sie berühren sich nur) */
function strecken(p1: readonly [number, number], p2: readonly [number, number], p3: readonly [number, number], p4: readonly [number, number]): boolean {
  const seite = (a: readonly [number, number], b: readonly [number, number], c: readonly [number, number]) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  return seite(p1, p2, p3) * seite(p1, p2, p4) < 0 && seite(p3, p4, p1) * seite(p3, p4, p2) < 0;
}

/** Zeichnet die Skizze keine sich kreuzenden Leitungen? */
function kreuzungsfrei(kanten: readonly Kante2[], lage: Lage2): boolean {
  for (let i = 0; i < kanten.length; i++)
    for (let j = i + 1; j < kanten.length; j++) {
      const [a, b] = kanten[i];
      const [c, d] = kanten[j];
      if (a === c || a === d || b === c || b === d) continue;
      if (strecken(lage[a], lage[b], lage[c], lage[d])) return false;
    }
  return true;
}

// Vier Router im Quadrat, Endgeräte links, rechts und unten
const ROUTER = ["R1", "R2", "R3", "R4"] as const;
const R_LAGE: Record<string, readonly [number, number]> = { R1: [230, 70], R2: [230, 210], R3: [450, 70], R4: [450, 210] };
const R_PAARE: readonly Kante2[] = [
  ["R1", "R2"],
  ["R3", "R4"],
  ["R1", "R3"],
  ["R2", "R4"],
  ["R1", "R4"],
  ["R2", "R3"],
];
const END_LAGE: Record<string, readonly [number, number]> = { A: [70, 140], B: [630, 140], C: [340, 295] };
const END_AN: Record<string, readonly string[]> = { A: ["R1", "R2"], B: ["R3", "R4"], C: ["R2", "R4"] };

/** Ein zusammenhängendes Netz aus den Routern R1 bis R4 */
function routerNetz(z: Zufall, min = 3, max = 6): Kante2[] {
  for (;;) {
    const gewaehlt = z.auswahl(R_PAARE, z.int(min, max));
    const kanten = R_PAARE.filter((p) => gewaehlt.includes(p));
    if (erreichbar("R1", kanten).size === ROUTER.length && kreuzungsfrei(kanten, R_LAGE)) return [...kanten];
  }
}

/** Beschriftungen der Router: andere Nummern bei jeder Aufgabe, damit nicht jede Skizze R1 bis R4 zeigt */
function routerNamen(z: Zufall, ids: readonly string[]): Record<string, string> {
  const nummern = z.auswahl([1, 2, 3, 4, 5, 6, 7, 8, 9], ids.length);
  return Object.fromEntries(ids.map((id, i) => [id, `R${nummern[i]}`]));
}

/** `aus`: der ausgefallene Router (durchgestrichen, seine Leitungen gestrichelt) */
function routerSkizze(kanten: readonly Kante2[], enden: Readonly<Record<string, string>>, aus?: string, namen?: Readonly<Record<string, string>>): Anzeige {
  return {
    art: "graph",
    knoten: [
      ...ROUTER.map((r) => ({ ...geraet(r, namen?.[r] ?? r, R_LAGE[r][0], R_LAGE[r][1]), ...(r === aus ? { aus: true } : {}) })),
      ...Object.entries(enden).map(([id, t]) => geraet(id, t, END_LAGE[id][0], END_LAGE[id][1])),
    ],
    kanten: alsKanten(kanten),
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// Schulnetz: Clients am Switch, der Switch am Router, der Router am Internet

/** Netzwerkskizze: Clients am Switch, der Switch am Router, der Router am Internet, optional ein Gerät direkt am Router */
function netzSkizze(
  clients: readonly string[],
  switchText: string,
  routerText: string,
  extra: string | undefined,
): { knoten: GraphKnoten[]; kanten: GraphKante[] } {
  const mitte = 40 + ((clients.length - 1) * 64) / 2;
  const knoten: GraphKnoten[] = [
    ...clients.map((c, i) => geraet(`c${i}`, c, 80, 40 + i * 64)),
    geraet("switch", switchText, 290, mitte),
    geraet("router", routerText, 470, mitte),
    geraet("inet", "Internet", 650, mitte),
    ...(extra ? [geraet("extra", extra, 470, mitte - 90)] : []),
  ];
  const kanten: GraphKante[] = [
    ...clients.map((_, i) => linie(`c${i}`, "switch")),
    linie("switch", "router"),
    linie("router", "inet"),
    ...(extra ? [linie("router", "extra")] : []),
  ];
  return { knoten, kanten };
}

const CLIENTS = ["Laptop", "PC", "Tablet", "Drucker", "Smartphone", "Konsole"] as const;
const EXTRA = ["Server", "Webcam", "Fernseher"] as const;
const netz = (clients: readonly string[], extra: string | undefined) => netzSkizze(clients, "Switch", "Router", extra);

// =====================================================================================================================
// jg10-2-1 · Komponenten eines Netzwerks

export const JG10_NETZ_SWITCH_ID = "jg10-netz-am-switch";
export const JG10_NETZ_ROLLEN_ID = "jg10-netz-rollen";
export const JG10_NETZ_CLIENTS_ID = "jg10-netz-clients";
export const JG10_NETZ_ROUTER_FINDEN_ID = "jg10-netz-router-finden";
export const JG10_NETZ_BEGRIFFE_ID = "jg10-netz-begriffe";
export const JG10_NETZ_WEG_ID = "jg10-netz-geraete-auf-weg";

const ERKLAER_NETZ: Anzeige = {
  art: "graph",
  knoten: [geraet("c", "Client", 70, 40), geraet("s", "Switch", 240, 40), geraet("r", "Router", 410, 40), geraet("i", "Internet", 590, 40)],
  kanten: [linie("c", "s"), linie("s", "r"), linie("r", "i")],
};

/** Wie viele Leitungen enden am Switch? (Die zum Router zählt mit.) */
export function jg10NetzAmSwitch(seed: number): AufgabeT {
  const z = zufall(seed);
  const n = z.int(2, 5);
  const clients = z.auswahl(CLIENTS, n);
  const extra = z.next() < 0.5 ? z.pick(EXTRA) : undefined;
  const { knoten, kanten } = netz(clients, extra);
  const antwort = n + 1;
  return {
    id: JG10_NETZ_SWITCH_ID,
    seed,
    format: "T",
    ...kopf(ORT_KOMPONENTEN),
    titel: "Leitungen am Switch",
    auftrag: "Die Skizze zeigt ein Netzwerk. Wie viele Leitungen enden am Switch?",
    info: {
      titel: "Komponenten eines Netzwerks",
      absaetze: [
        "Ein Client ist ein Gerät, das Dienste nutzt, zum Beispiel ein Laptop. Ein Server stellt Dienste bereit, zum Beispiel Webseiten.",
        "Ein Switch verbindet die Geräte in einem Netz miteinander. Der Router verbindet dieses Netz mit anderen Netzen, zum Beispiel mit dem Internet.",
      ],
      anzeige: ERKLAER_NETZ,
    },
    tipps: [
      "Suche den Switch in der Skizze. Eine Linie zeigt eine direkte Verbindung.",
      "Zähle alle Linien, die am Switch enden. Jede Linie führt zu genau einem Gerät.",
      "Auch der Router ist über eine Linie mit dem Switch verbunden. Linien, die nicht am Switch enden, zählen nicht mit.",
    ],
    erklaerung: `Am Switch enden ${n} Linien zu Geräten und eine zum Router. Das sind zusammen:\n${n} + 1 = ${antwort}\nDas Internet hängt nur am Router, nicht am Switch.`,
    reiz: [{ art: "graph", knoten, kanten }],
    eingabe: { label: "Anzahl", platzhalter: "Zahl", art: "zahl" },
    erwartet: [String(antwort)],
    hinweis: "Zähle jede Linie, die am Switch endet, egal wohin sie führt.",
  };
}

// --- Z: Rollen zuordnen

const ROLLEN: readonly { name: string; texte: readonly string[] }[] = [
  {
    name: "Client",
    texte: ["Fragt Dienste an, zum Beispiel eine Webseite.", "Nutzt Angebote anderer Geräte, etwa mit einem Browser.", "Schickt eine Anfrage und wartet auf die Antwort."],
  },
  {
    name: "Server",
    texte: ["Stellt Dienste und Daten für andere Geräte bereit.", "Beantwortet Anfragen, etwa mit einer Webseite.", "Wird von vielen Clients gleichzeitig genutzt."],
  },
  {
    name: "Switch",
    texte: ["Verbindet die Geräte eines lokalen Netzes miteinander.", "Alle Computer eines lokalen Netzes werden mit ihm verkabelt.", "Leitet Daten innerhalb des Netzes an das richtige Gerät weiter."],
  },
  {
    name: "Router",
    texte: ["Verbindet das lokale Netz mit dem Internet.", "Gibt Pakete an andere Netze weiter.", "Ist das Tor des Schulnetzes zu allen anderen Netzen."],
  },
  {
    name: "DNS-Server",
    texte: ["Übersetzt Namen wie schulzquiz.de in IP-Adressen.", "Kennt die IP-Adresse, die zu einem Webseiten-Namen gehört.", "Wird gefragt, bevor der Browser die Seite anfordert."],
  },
];

/** Vier Begriffe ihrer Aufgabe zuordnen */
export function jg10NetzRollen(seed: number): AufgabeZ {
  const z = zufall(seed);
  const gewaehlt = z.auswahl(ROLLEN, 4).map((r, i) => ({ name: r.name, text: z.pick(r.texte), nr: i }));
  const rechts = nichtSortiert(z, gewaehlt.map((g) => ({ id: `r${g.nr}`, anzeige: text(g.text) })));
  const links = gewaehlt.map((g) => ({ id: `l${g.nr}`, anzeige: text(g.name) }));
  return {
    id: JG10_NETZ_ROLLEN_ID,
    seed,
    format: "Z",
    ...kopf(ORT_KOMPONENTEN),
    titel: "Wer macht was im Netz?",
    auftrag: "Ordne jedem Gerät seine Aufgabe im Netz zu.",
    tipps: [
      "Lies zuerst alle Aufgaben rechts. Welche Wörter verraten, was das Gerät jeweils tut?",
      "Ein Client fragt an, ein Server antwortet. Der Switch verbindet Geräte innerhalb eines Netzes, der Router verbindet Netze miteinander.",
      "Der DNS-Server ist ein besonderer Server: Er kennt Namen und die zugehörigen IP-Adressen.",
    ],
    erklaerung: gewaehlt.map((g) => `${g.name}: ${g.text}`).join("\n"),
    links,
    rechts,
    loesung: Object.fromEntries(gewaehlt.map((g) => [`l${g.nr}`, `r${g.nr}`])),
    hinweis: "Welches Verb beschreibt, was das Gerät tut?",
  };
}

// --- S (mehrere richtig): Wer ist Client?

export function jg10NetzClients(seed: number): AufgabeS {
  const z = zufall(seed);
  const seite = z.pick(SEITEN);
  const clients = z.auswahl(ENDGERAETE, z.int(2, 3));
  const { knoten, kanten } = netz(clients, undefined);
  knoten.push(geraet("web", "Webserver", 650, 190));
  kanten.push(linie("inet", "web"));
  const liste: Opt[] = [
    ...clients.map((c) => ok(c)),
    nein("Webserver", `Der Webserver stellt ${seite} bereit und antwortet nur. Wer eine Seite anfordert, ist der Client.`, "net-server-als-client"),
    nein("Router", "Ein Router leitet Pakete weiter. Er ruft selbst keine Seite auf und ist deshalb kein Client.", "net-verbinder-als-client"),
    nein("Switch", "Ein Switch verbindet Geräte miteinander. Er ruft selbst keine Seite auf und ist deshalb kein Client.", "net-verbinder-als-client"),
  ];
  const namen = clients.length === 2 ? `${clients[0]} und ${clients[1]}` : `${clients[0]}, ${clients[1]} und ${clients[2]}`;
  return {
    id: JG10_NETZ_CLIENTS_ID,
    seed,
    format: "S",
    ...kopf(ORT_KOMPONENTEN),
    titel: "Wer ist hier Client?",
    auftrag: `Die Skizze zeigt ein Schulnetz mit dem Webserver von ${seite}. Welche Geräte sind Clients? Wähle alle aus.`,
    tipps: [
      "Ein Client ist ein Gerät, das etwas anfordert.",
      "Frage bei jedem Gerät: Fordert es die Seite an, stellt es sie bereit, oder leitet es sie nur weiter?",
      "Ein Gerät, das nur Pakete weiterleitet, ist weder Client noch Server.",
    ],
    erklaerung: `Clients sind ${namen}: Sie fordern Seiten wie ${seite} an. Der Webserver stellt die Seite bereit. Switch und Router leiten die Daten nur weiter.`,
    reiz: { art: "graph", knoten, kanten },
    ...waehlen(z, liste),
  };
}

// --- S: Welcher Buchstabe ist der Router oder der Switch?

const BUCHSTABEN = ["A", "B", "C", "D", "E", "F", "G", "H"] as const;

export function jg10NetzRouterFinden(seed: number): AufgabeS {
  const z = zufall(seed);
  const k = z.int(2, 4);
  const mitServer = z.next() < 0.4;
  const fragt: "Router" | "Switch" = z.next() < 0.5 ? "Router" : "Switch";
  const rollen = [...Array.from({ length: k }, () => "Client"), "Switch", "Router", ...(mitServer ? ["Server"] : [])];
  const texte = z.auswahl(BUCHSTABEN, rollen.length);
  const { knoten, kanten } = netzSkizze(texte.slice(0, k), texte[k], texte[k + 1], mitServer ? texte[k + 2] : undefined);
  const gesucht = rollen.indexOf(fragt);
  const andere = z.mischen(rollen.map((_, i) => i).filter((i) => i !== gesucht)).slice(0, 3);
  const falsch = (i: number): Opt => {
    const rolle = rollen[i];
    if (rolle === "Client" || rolle === "Server")
      return nein(texte[i], "Dieses Gerät hängt mit nur einer Linie am Rand. Es ist ein Endgerät und verbindet nichts miteinander.", "net-endgeraet-gewaehlt");
    if (rolle === "Switch") return nein(texte[i], "An diesem Gerät hängen mehrere Endgeräte, aber es führt keine Linie zum Internet. Das ist der Switch.", "net-router-switch");
    return nein(texte[i], "Dieses Gerät führt zum Internet. Das ist der Router.", "net-router-switch");
  };
  return {
    id: JG10_NETZ_ROUTER_FINDEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_KOMPONENTEN),
    titel: fragt === "Router" ? "Welches Gerät ist der Router?" : "Welches Gerät ist der Switch?",
    auftrag: `Die Skizze zeigt ein Schulnetz. Welcher Buchstabe ist der ${fragt}?`,
    tipps:
      fragt === "Router"
        ? [
            "Der Router verbindet das lokale Netz mit dem Internet.",
            "Suche in der Skizze das Internet und folge seiner Linie.",
            "Der gesuchte Buchstabe steht am anderen Ende dieser Linie.",
          ]
        : [
            "Ein Switch verbindet mehrere Endgeräte untereinander. Der Router ist das Gerät, das zum Internet führt.",
            "Suche das Gerät, an dem mehrere Endgeräte hängen und das selbst nicht am Internet hängt.",
            "Der Switch sitzt zwischen den Endgeräten und dem Router.",
          ],
    erklaerung:
      fragt === "Router"
        ? `${texte[gesucht]} ist der Router: Er ist das einzige Gerät, das mit dem Internet verbunden ist und das lokale Netz damit verbindet.`
        : `${texte[gesucht]} ist der Switch: Er verbindet die Endgeräte untereinander und ist selbst mit dem Router verbunden, nicht mit dem Internet.`,
    reiz: { art: "graph", knoten, kanten },
    ...waehlen(z, [ok(texte[gesucht]), ...andere.map(falsch)]),
  };
}

// --- B: Lückentext mit den vier Begriffen

type Begriff = "Client" | "Server" | "Switch" | "Router";
const SAETZE: Readonly<Record<Begriff, readonly string[]>> = {
  Client: ["Ein {} fragt Dienste an, zum Beispiel eine Webseite.", "Der {} schickt die Anfrage und wartet auf die Antwort."],
  Server: ["Ein {} stellt Dienste für andere Geräte bereit.", "Der {} beantwortet die Anfragen der Clients."],
  Switch: ["Der {} verbindet die Geräte eines lokalen Netzes.", "Alle Computer des Netzes hängen am {}."],
  Router: ["Der {} verbindet das lokale Netz mit dem Internet.", "Über den {} verlassen Pakete das Schulnetz."],
};
const BEGRIFF_ABLENKER = ["Protokoll", "Bildschirm", "Datei", "Passwort", "Bild"] as const;

export function jg10NetzBegriffe(seed: number): AufgabeB {
  const z = zufall(seed);
  const begriffe: Begriff[] = ["Client", "Server", "Switch", "Router"];
  const mitLuecke = new Set(z.auswahl(begriffe, 3));
  const teile: (string | { luecke: number })[] = [];
  const loesung: string[] = [];
  begriffe.forEach((b, i) => {
    const [vor, nach] = z.pick(SAETZE[b]).split("{}");
    const pause = i === 0 ? "" : " ";
    if (mitLuecke.has(b)) {
      teile.push(pause + vor, { luecke: loesung.length }, nach);
      loesung.push(b);
    } else teile.push(`${pause}${vor}${b}${nach}`);
  });
  const { knoten, kanten } = netzSkizze(["Client"], "Switch", "Router", "Server");
  return {
    id: JG10_NETZ_BEGRIFFE_ID,
    seed,
    format: "B",
    ...kopf(ORT_KOMPONENTEN),
    titel: "Die Begriffe im Satz",
    auftrag: "Setze die Fachbegriffe in die Lücken. Tippe eine Lücke an und wähle das Wort.",
    tipps: [
      "Lies jeden Satz ganz. Er beschreibt eine Aufgabe im Netz.",
      "Die Wörter Client und Server gehören zusammen: Der eine fragt, der andere antwortet.",
      "Switch und Router verbinden etwas: Der eine Geräte in einem Netz, der andere das Netz mit dem Internet.",
    ],
    erklaerung: "Client und Server arbeiten zusammen: Der Client fragt an, der Server antwortet. Der Switch verbindet die Geräte im selben Netz, der Router verbindet das Netz mit dem Internet.",
    teile,
    wortliste: z.mischen([...loesung, ...z.auswahl(BEGRIFF_ABLENKER, 2)]),
    loesung,
    buehne: { art: "graph", knoten, kanten },
  };
}

// --- T: Geräte auf dem Weg

export function jg10NetzGeraeteAufWeg(seed: number): AufgabeT {
  const z = zufall(seed);
  const clients = z.auswahl(ENDGERAETE, 4);
  const mitHaupt = z.next() < 0.6;
  const mitServer = z.next() < 0.5;
  const rx = mitHaupt ? 520 : 380;
  const knoten: GraphKnoten[] = [
    geraet("c0", clients[0], 60, 30),
    geraet("c1", clients[1], 60, 110),
    geraet("c2", clients[2], 60, 190),
    geraet("c3", clients[3], 60, 270),
    geraet("s1", "Switch 1", 230, 70),
    geraet("s2", "Switch 2", 230, 230),
    ...(mitHaupt ? [geraet("hs", "Hauptswitch", 380, 150)] : []),
    geraet("router", "Router", rx, 150),
    geraet("inet", "Internet", rx + 140, 150),
    ...(mitServer ? [geraet("server", "Server", mitHaupt ? 380 : rx, 290)] : []),
  ];
  const kanten: Kante2[] = [
    ["c0", "s1"],
    ["c1", "s1"],
    ["c2", "s2"],
    ["c3", "s2"],
    ...(mitHaupt ? ([["s1", "hs"], ["s2", "hs"], ["hs", "router"]] as Kante2[]) : ([["s1", "router"], ["s2", "router"]] as Kante2[])),
    ["router", "inet"],
    ...(mitServer ? ([[mitHaupt ? "hs" : "router", "server"]] as Kante2[]) : []),
  ];
  const name = (id: string) => knoten.find((k) => k.id === id)!.text;
  const enden = z.auswahl(["c0", "c1", "c2", "c3", "inet", ...(mitServer ? ["server"] : [])], 2);
  const weg = wege(enden[0], enden[1], kanten)[0];
  const dazwischen = weg.slice(1, -1);
  return {
    id: JG10_NETZ_WEG_ID,
    seed,
    format: "T",
    ...kopf(ORT_KOMPONENTEN),
    titel: "Geräte auf dem Weg",
    auftrag: `Wie viele Geräte liegen auf dem Weg von ${name(enden[0])} nach ${name(enden[1])}? Zähle nur die Geräte dazwischen.`,
    tipps: [
      "Folge den Linien von einem Ende der Skizze zum anderen.",
      "Schreibe die Geräte auf, die du auf dem Weg berührst. Start und Ziel zählen nicht mit.",
      "Das Internet zählt nicht mit, wenn es Start oder Ziel ist.",
    ],
    erklaerung: `Der Weg führt über ${weg.map(name).join(", dann ")}. Dazwischen liegen ${dazwischen.length} Geräte.`,
    reiz: [{ art: "graph", knoten, kanten: alsKanten(kanten) }],
    eingabe: zahlEingabe,
    erwartet: [String(dazwischen.length)],
    hinweis: "Zähle nur Geräte, die zwischen Start und Ziel auf dem Weg liegen.",
  };
}

// =====================================================================================================================
// jg10-2-2 · Dezentraler Aufbau

export const JG10_DEZ_ZENTRAL_ID = "jg10-dezentral-zentral-oder";
export const JG10_DEZ_AUSFALL_ID = "jg10-dezentral-ausfall";
export const JG10_DEZ_SCHWACH_ID = "jg10-dezentral-schwachstelle";
export const JG10_DEZ_TABELLE_ID = "jg10-dezentral-tabelle";
export const JG10_DEZ_WEGE_ID = "jg10-dezentral-wege";
export const JG10_DEZ_WARUM_ID = "jg10-dezentral-warum";

// Fünf Router auf einem Kreis
const F_IDS = ["R1", "R2", "R3", "R4", "R5"] as const;
const F_LAGE: Record<string, readonly [number, number]> = { R1: [350, 40], R2: [470, 125], R3: [425, 255], R4: [275, 255], R5: [230, 125] };
const F_PAARE: readonly Kante2[] = F_IDS.flatMap((a, i) => F_IDS.slice(i + 1).map((b) => [a, b] as Kante2));

function fuenferSkizze(kanten: readonly Kante2[], namen?: Readonly<Record<string, string>>): Anzeige {
  return { art: "graph", knoten: F_IDS.map((r) => geraet(r, namen?.[r] ?? r, F_LAGE[r][0], F_LAGE[r][1])), kanten: alsKanten(kanten) };
}

/** Erarbeitung: Ist das Netz zentral oder dezentral? */
export function jg10DezentralZentralOder(seed: number): AufgabeS {
  const z = zufall(seed);
  const zentral = z.next() < 0.5;
  let skizze: Anzeige;
  let kanten: Kante2[];
  if (zentral) {
    const n = z.int(4, 6);
    const mitteName = `R${z.int(1, 9)}`;
    const enden = z.auswahl(ENDGERAETE, n);
    const knoten = [
      geraet("mitte", mitteName, 350, 150),
      ...enden.map((t, i) => {
        const w = (i / n) * 2 * Math.PI - Math.PI / 2;
        return geraet(`e${i}`, t, Math.round(350 + 250 * Math.cos(w)), Math.round(150 + 120 * Math.sin(w)));
      }),
    ];
    kanten = Array.from({ length: n }, (_, i) => ["mitte", `e${i}`] as Kante2);
    skizze = { art: "graph", knoten, kanten: alsKanten(kanten) };
  } else {
    for (;;) {
      const gewaehlt = z.auswahl(F_PAARE, z.int(6, 7));
      kanten = F_PAARE.filter((p) => gewaehlt.includes(p));
      if (erreichbar("R1", kanten).size === 5 && kreuzungsfrei(kanten, F_LAGE)) break;
    }
    skizze = fuenferSkizze(kanten, routerNamen(z, F_IDS));
  }
  // Ein Netz ist zentral, wenn ein Gerät an jeder Verbindung beteiligt ist
  const alleKnoten = [...new Set(kanten.flat())];
  const istZentral = alleKnoten.some((k) => kanten.every(([a, b]) => a === k || b === k));
  const zentralRichtig = "Zentral: Alles läuft über ein einziges Gerät in der Mitte.";
  const dezentralRichtig = "Dezentral: Es gibt keinen Mittelpunkt, an dem alle Verbindungen zusammenlaufen.";
  const liste: Opt[] = [
    istZentral ? ok(zentralRichtig) : ok(dezentralRichtig),
    istZentral
      ? nein(dezentralRichtig, "Diese Beschreibung passt zu einem anderen Netz. Hier führt jede Verbindung zu einem Gerät in der Mitte.", "net-zentral-dezentral")
      : nein(zentralRichtig, "Diese Beschreibung passt zu einem anderen Netz. Hier gibt es kein Gerät, an dem jede Verbindung hängt.", "net-zentral-dezentral"),
    nein("Zentral: Das Netz hat viele Verbindungen.", "Viele Verbindungen machen ein Netz nicht zentral. Entscheidend ist, ob alles über ein einziges Gerät läuft.", "net-verbindungen-gezaehlt"),
    nein("Dezentral: Es gibt genau ein Gerät in der Mitte.", "Ein Gerät in der Mitte, über das alles läuft, macht ein Netz zentral.", "net-mitte-gedeutet"),
  ];
  return {
    id: JG10_DEZ_ZENTRAL_ID,
    seed,
    format: "S",
    ...kopf(ORT_DEZENTRAL),
    titel: "Zentral oder dezentral?",
    auftrag: "Die Skizze zeigt ein Netz. Welche Beschreibung passt?",
    info: {
      titel: "Zentral und dezentral",
      absaetze: [
        "In einem zentralen Netz läuft jede Verbindung über ein Gerät in der Mitte. Fällt es aus, steht das ganze Netz still.",
        "In einem dezentralen Netz sind viele Geräte untereinander verbunden. Es gibt meist mehrere Wege, und kein einzelnes Gerät ist unverzichtbar. So ist das Internet gebaut.",
      ],
      anzeige: fuenferSkizze([["R1", "R2"], ["R2", "R3"], ["R3", "R4"], ["R4", "R5"], ["R5", "R1"], ["R2", "R5"]]),
    },
    tipps: [
      "Sieh dir an, wie die Linien verlaufen. Laufen alle Linien in einem Punkt zusammen?",
      "Frage dich: Gibt es ein Gerät, ohne das keine Verbindung mehr möglich wäre?",
      "Wenn jede Linie an demselben Gerät endet, ist das Netz zentral. Gibt es Umwege, ist es dezentral.",
    ],
    erklaerung: istZentral
      ? "Jede Linie endet am Gerät in der Mitte. Fällt es aus, können die anderen Geräte nicht mehr miteinander reden. Das Netz ist zentral."
      : "Es gibt kein Gerät, an dem jede Linie endet. Die Daten haben mehrere Wege, und der Ausfall eines Geräts legt nicht alles lahm. Das Netz ist dezentral.",
    reiz: skizze,
    ...waehlen(z, liste),
  };
}

/** Welche Geräte erreicht PC A noch, wenn ein Router ausfällt? */
export function jg10DezentralAusfall(seed: number): AufgabeS {
  const z = zufall(seed);
  for (;;) {
    const rk = routerNetz(z);
    const nm = routerNamen(z, ROUTER);
    const an: Record<string, string> = { A: z.pick(END_AN.A), B: z.pick(END_AN.B), C: z.pick(END_AN.C) };
    const kanten: Kante2[] = [...rk, ["A", an.A], ["B", an.B], ["C", an.C]];
    const aus = z.pick(ROUTER);
    if (aus === an.A) continue;
    const erreicht = erreichbar("A", kanten, aus);
    const kandidaten = [...ROUTER.filter((r) => r !== aus), "B", "C"];
    const richtige = kandidaten.filter((k) => erreicht.has(k));
    const verloren = kandidaten.filter((k) => !erreicht.has(k));
    if (richtige.length < 2 || verloren.length === 0) continue;
    const name = (id: string) => (id === "B" ? "PC B" : id === "C" ? "PC C" : nm[id]);
    const liste: Opt[] = kandidaten.map((k) =>
      erreicht.has(k)
        ? ok(name(k))
        : nein(name(k), `Zu ${name(k)} führt von PC A aus kein Weg mehr, wenn ${nm[aus]} ausgefallen ist. Prüfe, ob ein anderer Weg übrig bleibt.`, "net-weg-gesperrt"),
    );
    return {
      id: JG10_DEZ_AUSFALL_ID,
      seed,
      format: "S",
      ...kopf(ORT_DEZENTRAL),
      titel: "Ein Router fällt aus",
      auftrag: `Router ${nm[aus]} ist ausgefallen (durchgestrichen). Welche Geräte erreicht PC A noch? Wähle alle aus.`,
      tipps: [
        "Der ausgefallene Router leitet nichts mehr weiter. Seine gestrichelten Leitungen kannst du nicht benutzen.",
        "Gehe von PC A aus jede übrige Leitung entlang und hake jedes Gerät ab, das du erreichst.",
        "Ein Gerät ist erreichbar, wenn irgendein Weg dorthin übrig bleibt, auch ein Umweg über mehrere Router.",
      ],
      erklaerung: `Ohne ${nm[aus]} erreicht PC A noch ${richtige.map(name).join(", ")}. Nicht mehr erreichbar: ${verloren.map(name).join(", ")}. Dorthin führte jeder Weg über ${nm[aus]}.`,
      reiz: routerSkizze(kanten, { A: "PC A", B: "PC B", C: "PC C" }, aus, nm),
      ...waehlen(z, liste),
    };
  }
}

/** Bei welchem Router wird das Netz zerteilt? */
export function jg10DezentralSchwachstelle(seed: number): AufgabeS {
  const z = zufall(seed);
  for (;;) {
    const gewaehlt = z.auswahl(F_PAARE, z.int(5, 6));
    const kanten = F_PAARE.filter((p) => gewaehlt.includes(p));
    if (erreichbar("R1", kanten).size !== 5 || !kreuzungsfrei(kanten, F_LAGE)) continue;
    // ein Router ist eine Schwachstelle, wenn die übrigen vier ohne ihn nicht mehr alle verbunden sind
    const schwach = F_IDS.filter((r) => {
      const rest = F_IDS.filter((x) => x !== r);
      return erreichbar(rest[0], kanten, r).size < 4;
    });
    if (schwach.length !== 1) continue;
    const rest = F_IDS.filter((x) => x !== schwach[0]);
    const nm = routerNamen(z, F_IDS);
    // Die Teile, in die das Netz ohne den Router zerfällt
    const teile: string[][] = [];
    for (const x of rest) if (!teile.some((t) => t.includes(x))) teile.push(rest.filter((y) => erreichbar(x, kanten, schwach[0]).has(y)));
    const liste: Opt[] = F_IDS.map((r) =>
      r === schwach[0] ? ok(nm[r]) : nein(nm[r], `Ohne ${nm[r]} bleiben die übrigen Router weiter verbunden. Dieser Router hält das Netz nicht zusammen.`, "net-ersatzweg-vorhanden"),
    );
    return {
      id: JG10_DEZ_SCHWACH_ID,
      seed,
      format: "S",
      ...kopf(ORT_DEZENTRAL),
      titel: "Wo ist die Schwachstelle?",
      auftrag: "Fällt ein einzelner Router aus, kann das Netz in Teile zerfallen. Bei welchem Router passiert das hier?",
      tipps: [
        "Probiere jeden Router einzeln aus: Streiche ihn mit seinen Leitungen und sieh, ob die übrigen noch zusammenhängen.",
        "Ein Router ist unkritisch, wenn es zu seinen Nachbarn auch ohne ihn einen Weg gibt.",
        "Suche den Router, der wie eine Brücke zwischen zwei Teilen des Netzes liegt.",
      ],
      erklaerung: `Ohne ${nm[schwach[0]]} zerfällt das Netz in getrennte Teile: ${teile.map((t) => `(${t.map((x) => nm[x]).join(", ")})`).join(" und ")}. Zwischen ihnen gibt es keine Leitung mehr. Bei allen anderen Routern bleibt das Netz verbunden.`,
      reiz: fuenferSkizze(kanten, nm),
      ...waehlen(z, liste),
    };
  }
}

/** K: Erreicht PC A noch PC B, wenn ein Router ausfällt? */
export function jg10DezentralTabelle(seed: number): AufgabeK {
  const z = zufall(seed);
  for (;;) {
    const rk = routerNetz(z);
    const nm = routerNamen(z, ROUTER);
    const an: Record<string, string> = { A: z.pick(END_AN.A), B: z.pick(END_AN.B) };
    const kanten: Kante2[] = [...rk, ["A", an.A], ["B", an.B]];
    const ergebnis = ROUTER.map((r) => (r !== an.A && r !== an.B && erreichbar("A", kanten, r).has("B") ? "ja" : "nein"));
    if (!ergebnis.includes("ja")) continue;
    const zeilen: KZelle[][] = ROUTER.map((r, i) => [`Router ${nm[r]} fällt aus`, { erwartet: [ergebnis[i]], platzhalter: "ja oder nein" }]);
    return {
      id: JG10_DEZ_TABELLE_ID,
      seed,
      format: "K",
      ...kopf(ORT_DEZENTRAL),
      titel: "Ausfall Router für Router",
      auftrag: "Jeweils ein Router fällt aus. Kann PC A dann noch PC B erreichen? Schreibe ja oder nein.",
      tipps: [
        "Ein Router nach dem anderen: Streiche ihn und seine Leitungen aus der Skizze.",
        "Suche dann einen Weg von PC A nach PC B, der nur über die übrigen Router führt.",
        "Fällt der Router aus, an dem PC A oder PC B selbst hängt, gibt es keinen Weg mehr.",
      ],
      erklaerung: ROUTER.map(
        (r, i) => `${nm[r]}: ${ergebnis[i] === "ja" ? "ja, ein Weg über die übrigen Router bleibt" : r === an.A || r === an.B ? "nein, ein PC hängt nur an diesem Router" : "nein, kein anderer Weg führt von A nach B"}`,
      ).join("\n"),
      reiz: routerSkizze(kanten, { A: "PC A", B: "PC B" }, undefined, nm),
      kopf: ["Ausfall", "PC A erreicht PC B noch?"],
      zeilen,
      hinweis: "Streiche den Router in der Skizze und suche einen Weg von PC A nach PC B.",
    };
  }
}

/** T: Wie viele verschiedene Wege führen von PC A nach PC B? */
export function jg10DezentralWege(seed: number): AufgabeT {
  const z = zufall(seed);
  for (;;) {
    const rk = routerNetz(z, 4, 6);
    const nm = routerNamen(z, ROUTER);
    const an: Record<string, string> = { A: z.pick(END_AN.A), B: z.pick(END_AN.B) };
    const kanten: Kante2[] = [...rk, ["A", an.A], ["B", an.B]];
    const alle = wege("A", "B", kanten);
    if (alle.length < 2) continue;
    const name = (k: string) => (k === "A" ? "PC A" : k === "B" ? "PC B" : nm[k]);
    return {
      id: JG10_DEZ_WEGE_ID,
      seed,
      format: "T",
      ...kopf(ORT_DEZENTRAL),
      titel: "Wie viele Wege gibt es?",
      auftrag: "Wie viele verschiedene Wege führen von PC A nach PC B? Ein Weg darf keinen Router zweimal benutzen.",
      tipps: [
        "Beginne bei PC A und gehe zum Router, an dem er hängt. Von dort aus gibt es mehrere Möglichkeiten weiterzugehen.",
        "Gehe die Möglichkeiten der Reihe nach durch und schreibe jeden Weg auf, der PC B erreicht.",
        "Zwei Wege sind verschieden, sobald sie nicht dieselben Router in derselben Reihenfolge benutzen.",
      ],
      erklaerung: `Es gibt ${alle.length} Wege:\n${alle.map((w) => w.map(name).join(" → ")).join("\n")}`,
      reiz: [routerSkizze(kanten, { A: "PC A", B: "PC B" }, undefined, nm)],
      eingabe: zahlEingabe,
      erwartet: [String(alle.length)],
      hinweis: "Schreibe jeden Weg mit den Routern auf und zähle sie. Kein Router darf in einem Weg doppelt vorkommen.",
    };
  }
}

const WARUM_RICHTIG: readonly string[] = [
  "Fällt ein Router aus, können die Daten oft einen anderen Weg nehmen.",
  "Es gibt keinen einzelnen Rechner, dessen Ausfall das ganze Internet lahmlegt.",
  "Viele Router sind untereinander verbunden, sodass es meist mehrere Wege gibt.",
  "Das Netz kann wachsen, ohne dass ein Rechner in der Mitte alle Verbindungen verwalten muss.",
  "Eine Störung an einer Stelle trifft nur einen kleinen Teil des Netzes.",
];
const WARUM_FALSCH: readonly { text: string; hinweis: string; code: string }[] = [
  { text: "Ein zentraler Rechner kennt alle Adressen und verteilt jede Nachricht.", hinweis: "So wäre das Netz zentral, und genau dieser Rechner wäre eine Schwachstelle.", code: "net-zentral-vorteil" },
  { text: "Dezentral heißt, dass jedes Gerät direkt mit jedem anderen verbunden ist.", hinweis: "Dezentral heißt nicht, dass alles mit allem verbunden ist. Es gibt viele Verbindungen, aber nicht jede mögliche.", code: "net-dezentral-gedeutet" },
  { text: "Dezentrale Netze brauchen weniger Kabel als zentrale.", hinweis: "Meist ist es umgekehrt: Dezentrale Netze haben mehr Verbindungen, damit es Ersatzwege gibt.", code: "net-kabel-gespart" },
  { text: "Ein einzelner Rechner in der Mitte wäre zu langsam, deshalb fiel die Wahl auf viele.", hinweis: "Die Geschwindigkeit ist nicht der Hauptgrund. Wichtig ist, dass nichts alles lahmlegen kann.", code: "net-geschwindigkeit-gedeutet" },
  { text: "Im dezentralen Netz braucht man keine Router mehr.", hinweis: "Router sind die Knoten, über die die Pakete ihren Weg finden. Ohne sie gäbe es kein Internet.", code: "net-router-unnoetig" },
  { text: "Dezentral heißt, dass jede Nachricht über denselben Weg läuft.", hinweis: "Gerade nicht: Pakete können verschiedene Wege nehmen.", code: "net-weg-fest" },
  { text: "Dezentral heißt, dass die Daten nirgends gespeichert sind.", hinweis: "Mit dem Speichern von Daten hat das Wort nichts zu tun. Es geht um die Verbindungen.", code: "net-dezentral-gedeutet" },
];

export function jg10DezentralWarum(seed: number): AufgabeS {
  const z = zufall(seed);
  const richtig = z.pick(WARUM_RICHTIG);
  const falsche = z.auswahl(WARUM_FALSCH, 3);
  return {
    id: JG10_DEZ_WARUM_ID,
    seed,
    format: "S",
    ...kopf(ORT_DEZENTRAL),
    titel: "Warum dezentral?",
    auftrag: "Das Internet ist dezentral aufgebaut. Welche Aussage nennt einen Vorteil davon?",
    tipps: [
      "Denke an die Router-Ausfälle aus den letzten Aufgaben: Was passiert mit den Daten?",
      "Ein Vorteil muss etwas sein, das bei einem zentralen Netz nicht klappt.",
      "Prüfe jede Aussage: Würde der Vorteil verschwinden, wenn ein einzelnes Gerät ausfällt?",
    ],
    erklaerung: "Im dezentralen Netz kommt es nicht auf ein einziges Gerät an. Es gibt viele Verbindungen und mehrere Wege. So bleibt das Netz auch bei Störungen nutzbar.",
    reiz: text("Das Internet ist ein Netz aus vielen Netzen."),
    ohneBuehne: true,
    ...waehlen(z, [ok(richtig), ...falsche.map((f) => nein(f.text, f.hinweis, f.code))]),
  };
}

// =====================================================================================================================
// jg10-2-3 · Kommunikationswege

export const JG10_WEG_DNS_ID = "jg10-dns-aufgabe";
export const JG10_WEG_NACHSCHLAGEN_ID = "jg10-dns-nachschlagen";
export const JG10_WEG_REIHENFOLGE_ID = "jg10-weg-reihenfolge";
export const JG10_WEG_SENDER_ID = "jg10-weg-sender";
export const JG10_WEG_IP_ID = "jg10-ip-gueltig";
export const JG10_WEG_KUERZESTER_ID = "jg10-weg-kuerzester";
export const JG10_WEG_PAKETE_ID = "jg10-weg-pakete";

const ip4 = (z: Zufall): string => `${z.int(11, 223)}.${z.int(0, 255)}.${z.int(0, 255)}.${z.int(1, 254)}`;

const DNS_ABLENKER: readonly { name: (seite: string) => string; hinweis: string; code: string }[] = [
  { name: () => "Der Switch im Klassenraum", hinweis: "Ein Switch verbindet Geräte im Netz, er kennt aber keine Webseiten-Namen.", code: "net-dns-verwechselt" },
  { name: () => "Der Drucker im Klassenraum", hinweis: "Ein Drucker druckt. Mit Namen und Adressen hat er nichts zu tun.", code: "net-dns-verwechselt" },
  { name: (s) => `Der Webserver von ${s}`, hinweis: "Den Webserver will der Browser ja erst finden. Wo er steht, weiß der Browser noch nicht.", code: "net-dns-webserver" },
  { name: () => "Der Browser selbst", hinweis: "Der Browser kennt den Namen, aber nicht die Adresse. Er muss sie erst erfragen.", code: "net-dns-verwechselt" },
  { name: () => "Der Router in der Schule", hinweis: "Ein Router leitet Pakete anhand der IP-Adresse weiter. Namen in IP-Adressen zu übersetzen ist Aufgabe des DNS, nicht des Routings.", code: "net-dns-router" },
  { name: () => "Der Bildschirm", hinweis: "Ein Bildschirm zeigt nur an. Er liefert keine Adressen.", code: "net-dns-verwechselt" },
  { name: () => "Der Mailserver der Schule", hinweis: "Ein Mailserver verwaltet E-Mails, keine Adressen von Webseiten.", code: "net-dns-verwechselt" },
];

/** Erarbeitung: Wer übersetzt den Namen einer Webseite in eine IP-Adresse? */
export function jg10WegDnsAufgabe(seed: number): AufgabeS {
  const z = zufall(seed);
  const seite = z.pick(SEITEN);
  const falsche = z.auswahl(DNS_ABLENKER, 3);
  return {
    id: JG10_WEG_DNS_ID,
    seed,
    format: "S",
    ...kopf(ORT_WEGE),
    titel: "Wer kennt die Adresse?",
    auftrag: `Dein Browser kennt nur den Namen ${seite}. Wer liefert ihm die IP-Adresse dazu?`,
    info: {
      titel: "Name und IP-Adresse",
      absaetze: [
        "Jedes Gerät im Internet hat eine IP-Adresse, zum Beispiel 93.184.12.7. Router leiten Pakete anhand dieser IP-Adresse weiter, nicht anhand von Namen wie schulzquiz.de.",
        "Der DNS-Server ist wie ein Telefonbuch: Er übersetzt den Namen einer Webseite in ihre IP-Adresse. Erst mit der Adresse kann der Browser die Anfrage losschicken.",
      ],
      anzeige: {
        art: "tabelle",
        kopf: ["Name", "IP-Adresse"],
        zeilen: [["schulzquiz.de", "93.184.12.7"], ["schulzblog.de", "145.20.8.31"], ["schulzshop.de", "62.101.4.88"]],
        unterschrift: "So könnte die Liste eines DNS-Servers aussehen",
      },
    },
    tipps: [
      "Der Browser braucht eine Zahl, keinen Namen, damit die Router das Ziel finden.",
      "Gesucht ist ein Gerät, das Namen in Adressen übersetzt, wie ein Telefonbuch.",
      "Die Abkürzung DNS steht für Domain Name System, also für das Namensverzeichnis des Internets.",
    ],
    erklaerung: `Der DNS-Server kennt die Zuordnung von Namen zu IP-Adressen. Der Browser fragt ihn nach ${seite} und bekommt die IP-Adresse zurück. Erst dann geht die Anfrage an den Webserver.`,
    reiz: text(seite),
    ...waehlen(z, [ok("Der DNS-Server"), ...falsche.map((f) => nein(f.name(seite), f.hinweis, f.code))]),
  };
}

/** T: IP-Adresse in der DNS-Tabelle nachschlagen */
export function jg10WegDnsNachschlagen(seed: number): AufgabeT {
  const z = zufall(seed);
  const namen = z.auswahl(SEITEN, 5);
  const adressen: string[] = [];
  while (adressen.length < namen.length) {
    const a = ip4(z);
    if (!adressen.includes(a)) adressen.push(a);
  }
  const i = z.int(0, namen.length - 1);
  return {
    id: JG10_WEG_NACHSCHLAGEN_ID,
    seed,
    format: "T",
    ...kopf(ORT_WEGE),
    titel: "Im DNS nachschlagen",
    auftrag: `Der DNS-Server hat diese Liste. Welche IP-Adresse liefert er für ${namen[i]}?`,
    tipps: [
      "Suche den Namen in der linken Spalte.",
      "Lies in derselben Zeile die Adresse in der rechten Spalte ab.",
      "Die Adresse besteht aus vier Zahlen, die durch Punkte getrennt sind. Schreibe sie genau ab.",
    ],
    erklaerung: `Der DNS-Server findet ${namen[i]} in seiner Liste und antwortet mit der zugehörigen IP-Adresse ${adressen[i]}.`,
    reiz: [{ art: "tabelle", kopf: ["Name", "IP-Adresse"], zeilen: namen.map((n, k) => [n, adressen[k]]) }],
    eingabe: { label: "IP-Adresse", platzhalter: "vier Zahlen mit Punkten", art: "text" },
    erwartet: [adressen[i]],
    hinweis: "Die Adresse steht in derselben Zeile wie der Name. Achte auf jede Zahl und jeden Punkt.",
  };
}

const GERAETE_DEIN = ["Dein Tablet", "Dein Laptop", "Dein Smartphone", "Dein Schul-PC", "Dein Notebook", "Dein Smart-TV"] as const;

/** O: Der Weg einer Seitenanfrage in der richtigen Reihenfolge */
export function jg10WegReihenfolge(seed: number): AufgabeO {
  const z = zufall(seed);
  const seite = z.pick(SEITEN);
  const g = z.pick(GERAETE_DEIN);
  const schritte = {
    s0: `Du tippst ${seite} in die Adresszeile des Browsers.`,
    s1: `${g} fragt den DNS-Server nach der IP-Adresse von ${seite}.`,
    s2: "Der DNS-Server antwortet mit der IP-Adresse.",
    s3: `${g} schickt die Anfrage als Pakete an diese IP-Adresse.`,
    s4: "Router leiten die Pakete Schritt für Schritt zum Webserver.",
    s5: "Der Webserver schickt die Seite in Paketen zurück.",
    s6: `${g} setzt die Pakete zusammen und zeigt die Seite an.`,
  };
  type S = keyof typeof schritte;
  const frei = teilmenge<S>(z, ["s0", "s4", "s6"], 1);
  const richtig = (["s1", "s2", "s3", "s5", ...frei] as S[]).sort();
  const gemischt = nichtSortiert(z, richtig);
  const karten = gemischt.map((s, i) => ({ id: `k${i}`, anzeige: text(schritte[s]) }));
  const idVon = (s: S) => karten[gemischt.indexOf(s)].id;
  return {
    id: JG10_WEG_REIHENFOLGE_ID,
    seed,
    format: "O",
    ...kopf(ORT_WEGE),
    titel: "Der Weg einer Anfrage",
    auftrag: `Du rufst ${seite} auf. Bringe diese Schritte in die richtige Reihenfolge.`,
    tipps: [
      "Überlege, was der Browser zuerst braucht, bevor er eine Seite anfordern kann.",
      "Erst muss die IP-Adresse bekannt sein, dann kann die Anfrage losgeschickt werden, und erst danach kann die Antwort kommen.",
      richtig[0] === "s0" ? "Der erste Schritt ist etwas, das du selbst tust." : "Der erste Schritt ist eine Frage deines Geräts, noch bevor die Seite angefordert wird.",
    ],
    erklaerung: `Zuerst wird der Name in eine IP-Adresse übersetzt, dann geht die Anfrage an diese Adresse, und danach kommt die Antwort zurück. Reihenfolge: ${richtig.map((s) => schritte[s]).join(" ")}`,
    karten,
    loesung: richtig.map(idVon),
    markeAnfang: "zuerst",
    markeEnde: "zuletzt",
    hinweis: "Die Antwort kann erst kommen, nachdem die Anfrage abgeschickt wurde.",
  };
}

/** K: Wer sendet welche Nachricht? Client, DNS-Server oder Webserver */
export function jg10WegSender(seed: number): AufgabeK {
  const z = zufall(seed);
  const seite = z.pick(SEITEN);
  const ip = ip4(z);
  const wunsch = z.pick([
    { frage: "die Startseite", antwort: "Hier ist die Startseite." },
    { frage: "das Video", antwort: "Hier ist das Video." },
    { frage: "die neuen Beiträge", antwort: "Hier sind die neuen Beiträge." },
  ]);
  const client: KZelle = { erwartet: ["Client", "Browser"], platzhalter: "Wer?" };
  const dns: KZelle = { erwartet: ["DNS-Server", "DNS"], platzhalter: "Wer?" };
  const web: KZelle = { erwartet: ["Webserver", "Server"], platzhalter: "Wer?" };
  return {
    id: JG10_WEG_SENDER_ID,
    seed,
    format: "K",
    ...kopf(ORT_WEGE),
    titel: "Wer sendet die Nachricht?",
    auftrag: "Du rufst eine Webseite auf. Wer schickt jede Nachricht: Client, DNS-Server oder Webserver?",
    tipps: [
      "Eine Anfrage schickt der Client. Eine Antwort schickt ein Server.",
      "Die Adresse einer Webseite kennt der DNS-Server. Die Seite selbst liegt auf dem Webserver.",
      "Nachricht 2 enthält eine IP-Adresse als Antwort auf Nachricht 1. Nachricht 4 liefert den Inhalt, den Nachricht 3 verlangt hat.",
    ],
    erklaerung: `Der Client fragt den DNS-Server nach der Adresse von ${seite}. Der DNS-Server antwortet mit ${ip}. Der Client schickt seine Anfrage an diese Adresse, und der Webserver antwortet mit dem Inhalt.`,
    kopf: ["Nr.", "Wer sendet?", "Nachricht"],
    zeilen: [
      ["1", client, `Wie lautet die IP-Adresse von ${seite}?`],
      ["2", dns, `${seite} hat die IP-Adresse ${ip}.`],
      ["3", client, `An ${ip}: Schick mir bitte ${wunsch.frage}.`],
      ["4", web, wunsch.antwort],
    ],
    hinweis: "Wer fragt, ist der Client. Wer antwortet, ist ein Server: für Adressen der DNS-Server, für Inhalte der Webserver.",
  };
}

// --- S: Gültige IPv4-Adresse

type IpArt = "bereich" | "anzahl" | "zeichen" | "trenner";
const IP_FEHLER: Readonly<Record<IpArt, { hinweis: string; fehlercode: string }>> = {
  bereich: { hinweis: "Eine Zahl ist größer als 255. Jede Zahl einer IPv4-Adresse liegt zwischen 0 und 255.", fehlercode: "net-ip-bereich" },
  anzahl: { hinweis: "Eine IPv4-Adresse hat genau vier Zahlen. Hier sind es mehr oder weniger.", fehlercode: "net-ip-anzahl" },
  zeichen: { hinweis: "In einer IPv4-Adresse stehen nur Ziffern. Ein Buchstabe gehört nicht dazu.", fehlercode: "net-ip-zeichen" },
  trenner: { hinweis: "Die vier Zahlen werden durch Punkte getrennt, nicht durch Kommas.", fehlercode: "net-ip-trenner" },
};

const IP_REGEL: Readonly<Record<IpArt, string>> = { bereich: "eine Zahl über 255", anzahl: "falsche Anzahl von Zahlen", zeichen: "ein Buchstabe", trenner: "ein falscher Trenner" };

function gueltigeIp(z: Zufall): string {
  const familie = z.pick(["192.168", "10", "172.16", "kein"] as const);
  if (familie === "192.168") return `192.168.${z.int(0, 255)}.${z.int(1, 254)}`;
  if (familie === "10") return `10.${z.int(0, 255)}.${z.int(0, 255)}.${z.int(1, 254)}`;
  if (familie === "172.16") return `172.${z.int(16, 31)}.${z.int(0, 255)}.${z.int(1, 254)}`;
  return ip4(z);
}

function kaputteIp(z: Zufall, art: IpArt): string {
  const teile = [z.int(11, 223), z.int(0, 255), z.int(0, 255), z.int(1, 254)];
  switch (art) {
    case "bereich": {
      const stelle = z.int(0, 3);
      return teile.map((t, i) => (i === stelle ? z.int(256, 999) : t)).join(".");
    }
    case "anzahl":
      return z.next() < 0.5 ? teile.slice(0, 3).join(".") : [...teile, z.int(0, 255)].join(".");
    case "zeichen":
      return teile.map((t, i) => (i === 2 ? z.pick(["x", "O", "a"]) + String(t % 10) : String(t))).join(".");
    case "trenner":
      return teile.join(",");
  }
}

export function jg10IpGueltig(seed: number): AufgabeS {
  const z = zufall(seed);
  const gesucht: "gueltig" | "ungueltig" = z.next() < 0.5 ? "gueltig" : "ungueltig";
  const arten = z.auswahl(["bereich", "anzahl", "zeichen", "trenner"] as const, gesucht === "gueltig" ? 3 : 1);
  const kaputt = arten.map((a) => ({ a, ip: kaputteIp(z, a) }));
  const gut = Array.from({ length: gesucht === "gueltig" ? 1 : 3 }, () => gueltigeIp(z));
  while (new Set(gut).size < gut.length) gut[z.int(0, gut.length - 1)] = gueltigeIp(z);
  const liste: Opt[] =
    gesucht === "gueltig"
      ? [ok(gut[0]), ...kaputt.map((k) => nein(k.ip, IP_FEHLER[k.a].hinweis, IP_FEHLER[k.a].fehlercode))]
      : [ok(kaputt[0].ip), ...gut.map((g) => nein(g, "Diese Adresse hat vier Zahlen zwischen 0 und 255, getrennt durch Punkte. Sie ist gültig.", "net-ip-gueltig-gewaehlt"))];
  return {
    id: JG10_WEG_IP_ID,
    seed,
    format: "S",
    ...kopf(ORT_WEGE),
    titel: "Gültige IP-Adresse",
    auftrag: gesucht === "gueltig" ? "Welche dieser Adressen ist eine gültige IPv4-Adresse?" : "Eine dieser Adressen ist keine gültige IPv4-Adresse. Welche?",
    tipps: [
      "Eine IPv4-Adresse besteht aus vier Zahlen, die durch Punkte getrennt sind.",
      "Jede der vier Zahlen liegt zwischen 0 und 255. Prüfe jede Adresse Zahl für Zahl.",
      "Prüfe auch, ob es genau vier Zahlen sind, ob nur Ziffern vorkommen und ob Punkte trennen.",
    ],
    erklaerung:
      gesucht === "gueltig"
        ? `${gut[0]} hat vier Zahlen zwischen 0 und 255, getrennt durch Punkte. Bei den anderen Adressen ist je eine Regel verletzt: ${kaputt.map((k) => IP_REGEL[k.a]).join(", ")}.`
        : `${kaputt[0].ip} ist keine gültige Adresse. ${IP_FEHLER[kaputt[0].a].hinweis}`,
    reiz: text("IPv4-Adressen"),
    ohneBuehne: true,
    ...waehlen(z, liste),
  };
}

// --- S: Kürzester Weg


export function jg10WegKuerzester(seed: number): AufgabeS {
  const z = zufall(seed);
  for (;;) {
    const rk = routerNetz(z, 4, 6);
    const nm = routerNamen(z, ROUTER);
    const wegName = (k: string): string => (k === "A" ? "PC A" : k === "B" ? "Server" : nm[k]);
    const wegText = (weg: readonly string[]): string => weg.map(wegName).join(" → ");
    const an: Record<string, string> = { A: z.pick(END_AN.A), B: z.pick(END_AN.B) };
    const kanten: Kante2[] = [...rk, ["A", an.A], ["B", an.B]];
    const alle = wege("A", "B", kanten).sort((x, y) => x.length - y.length);
    if (alle.length < 2 || alle[0].length === alle[1].length) continue;
    const kuerzester = alle[0];
    // Wege, die es gibt, aber länger sind; und Wege, bei denen eine Leitung fehlt
    const laenger = alle.slice(1);
    const hat = (a: string, b: string) => kanten.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
    const erfunden: { weg: string[]; luecke: [string, string] }[] = [];
    for (const r1 of ROUTER)
      for (const r2 of ROUTER) {
        if (r1 === r2) continue;
        const weg = ["A", r1, r2, "B"];
        const fehlt = weg.findIndex((k, i) => i > 0 && !hat(weg[i - 1], k));
        if (fehlt > 0) erfunden.push({ weg, luecke: [weg[fehlt - 1], weg[fehlt]] });
      }
    const wenigeLaenger = z.auswahl(laenger, Math.min(2, laenger.length));
    const fehlend = z.auswahl(erfunden, 3 - wenigeLaenger.length);
    if (fehlend.length < 3 - wenigeLaenger.length) continue;
    const liste: Opt[] = [
      ok(wegText(kuerzester)),
      ...wenigeLaenger.map((w) => nein(wegText(w), "Dieser Weg führt auch zum Ziel, aber über mehr Router als nötig.", "net-weg-laenger")),
      ...fehlend.map((f) => nein(wegText(f.weg), `Zwischen ${wegName(f.luecke[0])} und ${wegName(f.luecke[1])} gibt es in der Skizze keine Leitung.`, "net-weg-leitung-fehlt")),
    ];
    const anzahl = kuerzester.length - 2;
    return {
      id: JG10_WEG_KUERZESTER_ID,
      seed,
      format: "S",
      ...kopf(ORT_WEGE),
      titel: "Der kürzeste Weg",
      auftrag: "Pakete nehmen den kürzesten Weg. Welcher Weg führt von PC A zum Server über die wenigsten Router?",
      tipps: [
        "Prüfe bei jedem Vorschlag, ob zwischen allen aufeinanderfolgenden Geräten wirklich eine Leitung in der Skizze liegt.",
        "Zähle bei den übrig gebliebenen Wegen die Router, die das Paket durchläuft.",
        "Gibt es mehrere Wege, die wirklich vorhanden sind, ist der mit den wenigsten Routern der kürzeste.",
      ],
      erklaerung: `Der Weg ${wegText(kuerzester)} läuft über ${anzahl === 1 ? "einen Router" : `${anzahl} Router`}. Kein anderer vorhandener Weg ist kürzer.`,
      reiz: routerSkizze(kanten, { A: "PC A", B: "Server" }, undefined, nm),
      ...waehlen(z, liste),
    };
  }
}

// --- T: Pakete zusammensetzen

const PAKET_WOERTER = [
  "SCHULHOF",
  "KLASSENRAUM",
  "INFORMATIK",
  "ADRESSBUCH",
  "STUNDENPLAN",
  "PAUSENBROT",
  "LEHRERZIMMER",
  "BIBLIOTHEK",
  "TAFELBILD",
  "HAUSAUFGABE",
  "FERIENZEIT",
  "SPORTHALLE",
  "MUSIKRAUM",
  "SCHULBUS",
  "KREIDESTAUB",
  "WANDTAFEL",
] as const;

export function jg10WegPakete(seed: number): AufgabeT {
  const z = zufall(seed);
  const wort = z.pick(PAKET_WOERTER);
  const n = z.int(3, 4);
  // n Teile mit mindestens zwei Zeichen: n-1 Schnittstellen
  let schnitte: number[] = [];
  for (;;) {
    schnitte = z.auswahl(Array.from({ length: wort.length - 1 }, (_, i) => i + 1), n - 1).sort((a, b) => a - b);
    const grenzen = [0, ...schnitte, wort.length];
    if (grenzen.every((g, i) => i === 0 || g - grenzen[i - 1] >= 2)) break;
  }
  const grenzen = [0, ...schnitte, wort.length];
  const teile = grenzen.slice(1).map((g, i) => ({ nr: i + 1, inhalt: wort.slice(grenzen[i], g) }));
  const angekommen = nichtSortiert(z, teile);
  return {
    id: JG10_WEG_PAKETE_ID,
    seed,
    format: "T",
    ...kopf(ORT_WEGE),
    titel: "Pakete zusammensetzen",
    auftrag: "Ein Webserver schickt eine Nachricht in nummerierten Paketen. Sie kommen durcheinander an. Wie lautet die Nachricht?",
    tipps: [
      "Jedes Paket trägt eine Nummer. Daran setzt dein Browser die Nachricht wieder richtig zusammen.",
      "Sortiere die Pakete nach der Nummer, beginnend mit 1.",
      "Setze die Inhalte in dieser Reihenfolge ohne Lücken hintereinander.",
    ],
    erklaerung: `Nach den Nummern sortiert ergeben die Pakete ${teile.map((t) => `${t.nr}: ${t.inhalt}`).join(", ")}. Zusammengesetzt entsteht ${wort}.`,
    reiz: [{ art: "tabelle", kopf: ["Paket-Nr.", "Inhalt"], zeilen: angekommen.map((t) => [String(t.nr), t.inhalt]), unterschrift: "So kamen die Pakete an" }],
    eingabe: { label: "Nachricht", platzhalter: "Das ganze Wort", art: "text" },
    erwartet: [wort],
    hinweis: "Sortiere die Pakete nach ihrer Nummer, nicht nach der Reihenfolge, in der sie angekommen sind.",
  };
}

// =====================================================================================================================
// jg10-2-4 · Lokales Netz entwerfen

export const JG10_LAN_SELBES_NETZ_ID = "jg10-lan-selbes-netz";
export const JG10_LAN_ZERLEGEN_ID = "jg10-lan-adresse-zerlegen";
export const JG10_LAN_ZAEHLEN_ID = "jg10-lan-netz-zaehlen";
export const JG10_LAN_NEUE_ADRESSE_ID = "jg10-lan-neue-adresse";
export const JG10_LAN_BAUSTEINE_ID = "jg10-lan-bausteine";
export const JG10_LAN_SWITCH_ID = "jg10-lan-switch-anzahl";
export const JG10_LAN_FEHLER_ID = "jg10-lan-skizze-fehler";

const PRIVAT = ["192.168", "10.0", "172.16"] as const;
type Adresse = { netz: string; host: number };
const adr = (a: Adresse): string => `${a.netz}.${a.host}`;
/** Drei Zahlen des Netzes: privater Bereich mit zufälliger dritter Zahl */
const zufallsNetz = (z: Zufall): string => `${z.pick(PRIVAT)}.${z.int(1, 60)}`;
/** Ein Netz, das sich in der zweiten oder dritten Zahl vom gegebenen unterscheidet */
function anderesNetz(z: Zufall, netz: string): string {
  const [a, b, c] = netz.split(".").map(Number);
  const art = z.int(0, 2);
  if (art === 0) return `${a}.${b}.${c + z.pick([1, 2, 10])}`;
  if (art === 1) return `${a}.${b === 168 ? 169 : b + 1}.${c}`;
  return `${a}.${b}.${c === 1 ? 2 : c - 1}`;
}

const INFO_ADRESSE: Anzeige = {
  art: "tabelle",
  kopf: ["Adresse", "Netz (erste drei Zahlen)", "Gerät (letzte Zahl)"],
  zeilen: [["192.168.4.17", "192.168.4", "17"], ["192.168.4.50", "192.168.4", "50"], ["192.168.9.17", "192.168.9", "17"]],
  unterschrift: "Die ersten beiden Adressen liegen im selben Netz",
};

/** Erarbeitung: Welches Gerät liegt im selben Netz? */
export function jg10LanSelbesNetz(seed: number): AufgabeS {
  const z = zufall(seed);
  const netz = zufallsNetz(z);
  const pc: Adresse = { netz, host: z.int(2, 250) };
  let gleichHost = z.int(2, 250);
  while (gleichHost === pc.host) gleichHost = z.int(2, 250);
  const gleich = adr({ netz, host: gleichHost });
  const andere = new Set<string>();
  while (andere.size < 3) andere.add(`${anderesNetz(z, netz)}.${z.int(2, 250)}`);
  return {
    id: JG10_LAN_SELBES_NETZ_ID,
    seed,
    format: "S",
    ...kopf(ORT_LAN),
    titel: "Im selben Netz?",
    auftrag: `PC A hat die Adresse ${adr(pc)}. Das Netz ist ein /24. Welches Gerät liegt im selben Netz wie PC A?`,
    info: {
      titel: "Adressen im lokalen Netz",
      absaetze: [
        "Geräte im selben lokalen Netz erreichen sich ohne Router. Das erkennst du an der IP-Adresse: Bei einem /24-Netz (Maske 255.255.255.0) bilden die ersten drei Zahlen das Netz, die letzte Zahl ist das Gerät.",
        "Jede Zahl der Adresse besteht aus 8 Bit, also aus 8 Stellen mit 0 oder 1. /24 heißt: Die ersten 24 Bit, das sind die ersten drei Zahlen, bilden das Netz. Die Maske 255.255.255.0 sagt dasselbe.",
        "Gleiche ersten drei Zahlen heißen: selbes Netz. Die Adresse mit der letzten Zahl 0 bezeichnet das Netz selbst, die mit 255 ist für Rundrufe reserviert. Beide bekommen kein Gerät.",
      ],
      anzeige: INFO_ADRESSE,
    },
    tipps: [
      "Bei einem /24-Netz entscheiden die ersten drei Zahlen, welches Netz es ist.",
      "Vergleiche bei jeder Adresse die ersten drei Zahlen mit denen von PC A. Die letzte Zahl darf anders sein.",
      "Auch eine kleine Abweichung in der zweiten oder dritten Zahl bedeutet: ein anderes Netz.",
    ],
    erklaerung: `PC A liegt im Netz ${netz}. Nur ${gleich} beginnt mit denselben drei Zahlen. Bei den anderen Adressen weicht mindestens eine der ersten drei Zahlen ab.`,
    reiz: text(`PC A: ${adr(pc)}`),
    ...waehlen(z, [ok(gleich), ...[...andere].map((a) => nein(a, "Die ersten drei Zahlen stimmen nicht mit denen von PC A überein. Das ist ein anderes Netz.", "net-anderes-netz-gewaehlt"))]),
  };
}

/** K: Adresse in Netz und Gerät zerlegen (/24) */
export function jg10LanAdresseZerlegen(seed: number): AufgabeK {
  const z = zufall(seed);
  const adressen: Adresse[] = [];
  for (let i = 0; i < 3; i++) adressen.push({ netz: zufallsNetz(z), host: z.int(2, 250) });
  return {
    id: JG10_LAN_ZERLEGEN_ID,
    seed,
    format: "K",
    ...kopf(ORT_LAN),
    titel: "Netz und Gerät trennen",
    auftrag: "Die Netze sind /24-Netze. Trenne jede Adresse in den Netzteil (erste drei Zahlen) und den Geräteteil.",
    tipps: [
      "Bei einem /24-Netz gehören die ersten drei Zahlen zum Netz.",
      "Der Netzteil besteht aus drei Zahlen mit Punkten, zum Beispiel 192.168.4.",
      "Der Geräteteil ist nur die letzte Zahl.",
    ],
    erklaerung: adressen.map((a) => `${adr(a)}: Netz ${a.netz}, Gerät ${a.host}`).join("\n"),
    kopf: ["Adresse", "Netz", "Gerät"],
    zeilen: adressen.map((a) => [adr(a), { erwartet: [a.netz, `${a.netz}.0`], platzhalter: "drei Zahlen" }, { erwartet: [String(a.host)], platzhalter: "eine Zahl" }]),
    hinweis: "Schreibe den Netzteil mit seinen drei Zahlen und Punkten, den Geräteteil nur als eine Zahl.",
  };
}

const LAN_GERAETE = ["PC A", "Laptop", "Tablet", "Drucker", "Server", "Smartphone"] as const;

/** T: Wie viele Geräte liegen im Netz von PC A? */
export function jg10LanNetzZaehlen(seed: number): AufgabeT {
  const z = zufall(seed);
  for (;;) {
    const netz = zufallsNetz(z);
    const andere = [anderesNetz(z, netz), anderesNetz(z, netz)];
    const hosts = z.auswahl(Array.from({ length: 249 }, (_, i) => i + 2), LAN_GERAETE.length);
    const adressen: Adresse[] = LAN_GERAETE.map((_, i) => (i === 0 || z.next() < 0.5 ? { netz, host: hosts[i] } : { netz: z.pick(andere), host: hosts[i] }));
    const gleiche = LAN_GERAETE.filter((_, i) => i > 0 && adressen[i].netz === netz);
    if (gleiche.length < 1 || gleiche.length > 4) continue;
    return {
      id: JG10_LAN_ZAEHLEN_ID,
      seed,
      format: "T",
      ...kopf(ORT_LAN),
      titel: "Wer liegt im Netz von PC A?",
      auftrag: "Alle Netze sind /24-Netze. Wie viele der anderen Geräte liegen im selben Netz wie PC A?",
      tipps: [
        "Bei einem /24-Netz zählen nur die ersten drei Zahlen.",
        "Schreibe den Netzteil von PC A auf und vergleiche damit die Adresse jedes anderen Geräts.",
        "Vorsicht bei Adressen, die sich nur in der zweiten oder dritten Zahl unterscheiden: Sie gehören nicht dazu.",
      ],
      erklaerung: `PC A liegt im Netz ${netz}. Im selben Netz liegen ${gleiche.join(", ")}. Das sind ${gleiche.length} Geräte.`,
      reiz: [{ art: "tabelle", kopf: ["Gerät", "IP-Adresse"], zeilen: LAN_GERAETE.map((g, i) => [g, adr(adressen[i])]) }],
      eingabe: zahlEingabe,
      erwartet: [String(gleiche.length)],
      hinweis: "Vergleiche bei jedem Gerät die ersten drei Zahlen mit denen von PC A.",
    };
  }
}

/** S: Welche Adresse passt für einen neuen PC? */
export function jg10LanNeueAdresse(seed: number): AufgabeS {
  const z = zufall(seed);
  const netz = zufallsNetz(z);
  const belegt = [1, ...z.auswahl(Array.from({ length: 249 }, (_, i) => i + 2), 3)];
  const geraete = ["Router", "PC 1", "PC 2", "Drucker"];
  let frei = z.int(2, 254);
  while (belegt.includes(frei)) frei = z.int(2, 254);
  let freiAnders = z.int(2, 254);
  while (belegt.includes(freiAnders)) freiAnders = z.int(2, 254);
  const reserviert = z.next() < 0.5 ? 0 : 255;
  const liste: Opt[] = [
    ok(`${netz}.${frei}`),
    nein(`${netz}.${z.pick(belegt)}`, "Diese Adresse hat schon ein Gerät im Netz. Jede Adresse darf nur einmal vorkommen.", "net-adresse-doppelt"),
    nein(`${anderesNetz(z, netz)}.${freiAnders}`, "Diese Adresse liegt in einem anderen Netz. Ein Gerät in diesem Netz braucht dieselben ersten drei Zahlen.", "net-anderes-netz-gewaehlt"),
    nein(
      `${netz}.${reserviert}`,
      reserviert === 0
        ? "Die Adresse mit der letzten Zahl 0 bezeichnet das Netz selbst. Sie bekommt kein Gerät."
        : "Die Adresse mit der letzten Zahl 255 ist für Rundrufe an alle Geräte reserviert. Sie bekommt kein Gerät.",
      "net-adresse-reserviert",
    ),
  ];
  return {
    id: JG10_LAN_NEUE_ADRESSE_ID,
    seed,
    format: "S",
    ...kopf(ORT_LAN),
    titel: "Adresse für einen neuen PC",
    auftrag: `Im Netz ${netz}.0 (/24) sind diese Adressen vergeben. Welche Adresse kann ein neuer PC bekommen?`,
    tipps: [
      "Die neue Adresse muss im selben Netz liegen, die ersten drei Zahlen müssen also passen.",
      "Sie darf noch nicht vergeben sein. Vergleiche mit der Tabelle.",
      "Die Adressen mit den letzten Zahlen 0 und 255 sind für das Netz selbst und für Rundrufe reserviert.",
    ],
    erklaerung: `Die richtige Adresse liegt im Netz ${netz}, ist noch frei und endet nicht auf 0 oder 255. Die anderen Vorschläge sind doppelt vergeben, liegen in einem anderen Netz oder sind reserviert.`,
    reiz: { art: "tabelle", kopf: ["Gerät", "IP-Adresse"], zeilen: geraete.map((g, i) => [g, `${netz}.${belegt[i]}`]) },
    ...waehlen(z, liste),
  };
}

const BAUSTEINE_RICHTIG = [
  "Switche mit genug Anschlüssen für alle PCs und den Router",
  "Ein Router für den Zugang zum Internet",
  "Eine eigene IP-Adresse für jeden PC im selben Netz",
  "Eine Leitung oder ein WLAN-Anschluss für jeden PC",
] as const;
const BAUSTEINE_FALSCH: readonly { text: string; hinweis: string }[] = [
  { text: "Ein eigener DNS-Server in jedem Raum", hinweis: "Einen DNS-Server braucht das Netz nur einmal, meist bei der Schule oder beim Anbieter. Im Raum ist er nicht nötig." },
  { text: "Ein Router für jeden einzelnen PC", hinweis: "Den Zugang zum Internet teilen sich alle PCs über den Switch und einen Router. Ein Router pro PC wäre unnötig." },
  { text: "Eine andere Netzadresse für jeden PC im Raum", hinweis: "PCs im selben Netz brauchen dieselben ersten drei Zahlen. Nur die letzte Zahl ist verschieden." },
  { text: "Ein eigener Webserver für jeden PC", hinweis: "Ein Webserver wird nur gebraucht, wenn Seiten angeboten werden sollen. Zum Surfen reicht ein Client." },
  { text: "Ein Drucker für jeden PC", hinweis: "Ein Drucker ist keine Voraussetzung für ein Netz." },
];

/** S (mehrere richtig): Was gehört zu einem Computerraum? */
export function jg10LanBausteine(seed: number): AufgabeS {
  const z = zufall(seed);
  const n = z.pick([12, 16, 20, 24, 30]);
  const richtige = z.auswahl(BAUSTEINE_RICHTIG, z.int(2, 3));
  const falsche = z.auswahl(BAUSTEINE_FALSCH, 5 - richtige.length);
  return {
    id: JG10_LAN_BAUSTEINE_ID,
    seed,
    format: "S",
    ...kopf(ORT_LAN),
    titel: "Das Netz für den Computerraum",
    auftrag: `Du planst das Netz für einen Computerraum mit ${n} PCs und Internetzugang. Was gehört unbedingt dazu? Wähle alle passenden Teile.`,
    tipps: [
      "Überlege, wie die PCs miteinander und mit dem Internet verbunden werden.",
      "Innerhalb des Raumes verbindet ein Switch, nach draußen verbindet ein Router.",
      "Prüfe jede Antwort: Ist das für diesen Raum unbedingt nötig, oder braucht es das Netz nur einmal oder gar nicht?",
    ],
    erklaerung:
      "Die PCs im Raum hängen an einem Switch und teilen sich einen Router zum Internet. Jeder PC hat eine eigene Adresse im selben Netz. DNS-Server, Webserver und mehrere Router braucht der Raum nicht selbst.",
    reiz: text("Computerraum"),
    ohneBuehne: true,
    ...waehlen(z, [...richtige.map((r) => ok(r)), ...falsche.map((f) => nein(f.text, f.hinweis, "net-baustein-unnoetig"))]),
  };
}

/** T: Wie viele Switche braucht der Raum mindestens? */
export function jg10LanSwitchAnzahl(seed: number): AufgabeT {
  const z = zufall(seed);
  for (;;) {
    const p = z.pick([5, 8, 16, 24]);
    const pcs = z.int(10, 45);
    const drucker = z.int(0, 2);
    const geraete = pcs + 1 + drucker;
    const frei = (k: number) => k * p - 2 * (k - 1);
    let k = 1;
    while (frei(k) < geraete) k++;
    if (k < 2 || k > 5) continue;
    return {
      id: JG10_LAN_SWITCH_ID,
      seed,
      format: "T",
      ...kopf(ORT_LAN),
      titel: "Wie viele Switche?",
      auftrag: "Jedes Gerät im Raum braucht einen Anschluss an einem Switch. Wie viele Switche brauchst du mindestens?",
      tipps: [
        "Jedes Gerät braucht einen eigenen Anschluss, auch der Router.",
        "Verbindest du zwei Switche, belegt die Leitung zwischen ihnen bei jedem Switch einen Anschluss.",
        `Rechne für k Switche: k mal ${p} minus 2 mal (k − 1) Anschlüsse bleiben für Geräte. Probiere k = 2, 3 und so weiter.`,
      ],
      erklaerung: `Es sind ${pcs} + ${drucker} + 1 = ${geraete} Geräte. ${k - 1} ${k - 1 === 1 ? "Switch bietet" : "Switche bieten"} nur ${frei(k - 1)} freie Anschlüsse, ${k} Switche bieten ${k} · ${p} − 2 · ${k - 1} = ${frei(k)}. Das reicht.`,
      reiz: [
        {
          art: "tabelle",
          kopf: ["Im Raum", "Anzahl"],
          zeilen: [["PCs", String(pcs)], ["Drucker", String(drucker)], ["Router", "1"], ["Anschlüsse je Switch", String(p)]],
        },
        {
          art: "graph",
          knoten: [geraet("r", "Router", 70, 40), geraet("s1", "Switch 1", 240, 40), geraet("s2", "Switch 2", 410, 40), geraet("p", "PCs", 580, 40)],
          kanten: [linie("r", "s1"), linie("s1", "s2"), linie("s2", "p")],
          unterschrift: "Die Leitung zwischen zwei Switchen braucht an jedem einen Anschluss",
        },
      ],
      eingabe: { label: "Anzahl der Switche", platzhalter: "Zahl", art: "zahl" },
      erwartet: [String(k)],
      hinweis: "Verbundene Switche verlieren je Verbindung zwei Anschlüsse für Geräte.",
    };
  }
}

/** S: Fehler im Netzplan finden */
export function jg10LanSkizzeFehler(seed: number): AufgabeS {
  const z = zufall(seed);
  const clients = z.auswahl(ENDGERAETE, z.int(3, 4));
  const { knoten, kanten: alle } = netzSkizze(clients, "Switch", "Router", undefined);
  const fehlt: "client" | "switch" = z.next() < 0.5 ? "client" : "switch";
  let kanten: GraphKante[];
  let liste: Opt[];
  let erklaerung: string;
  let auftrag: string;
  let titel: string;
  if (fehlt === "client") {
    const i = z.int(0, clients.length - 1);
    kanten = alle.filter((k) => !(k.von === `c${i}` && k.nach === "switch"));
    const vom: Kante2[] = kanten.map((k) => [k.von, k.nach]);
    const nicht = clients.filter((_, j) => !erreichbar("inet", vom).has(`c${j}`));
    liste = clients.map((c) => (nicht.includes(c) ? ok(c) : nein(c, `${c} ist mit dem Switch verbunden und erreicht das Internet über den Router.`, "net-verbunden-gewaehlt")));
    titel = "Wer kommt nicht ins Internet?";
    auftrag = "Im Netzplan ist ein Gerät nicht angeschlossen. Welches Gerät kann das Internet nicht erreichen?";
    erklaerung = `${nicht[0]} hat keine Verbindung zum Switch. Ohne diese Leitung führt von ${nicht[0]} kein Weg zum Router und zum Internet. Die anderen Geräte hängen am Switch.`;
  } else {
    kanten = alle.filter((k) => !(k.von === "switch" && k.nach === "router"));
    const c = z.pick(clients);
    liste = [
      ok("zwischen Switch und Router"),
      nein("zwischen Router und Internet", "Diese Leitung ist in der Skizze schon vorhanden.", "net-linie-vorhanden"),
      nein(`zwischen ${c} und Switch`, `${c} ist schon mit dem Switch verbunden. Das Problem liegt weiter hinten im Netz.`, "net-linie-vorhanden"),
      nein("zwischen Switch und Internet", "Ein Switch verbindet Geräte in einem Netz. Zum Internet führt der Weg über den Router.", "net-switch-internet"),
    ];
    titel = "Welche Leitung fehlt?";
    auftrag = "Kein Gerät im Netzplan erreicht das Internet. Welche Leitung fehlt?";
    erklaerung = "Die Geräte hängen am Switch, aber der Switch ist nicht mit dem Router verbunden. Es fehlt die Leitung zwischen Switch und Router.";
  }
  return {
    id: JG10_LAN_FEHLER_ID,
    seed,
    format: "S",
    ...kopf(ORT_LAN),
    titel,
    auftrag,
    tipps: [
      "Verfolge von jedem Gerät aus die Leitungen Richtung Internet: Endgerät, Switch, Router, Internet.",
      "Ein Gerät kommt nur ins Internet, wenn jede Leitung auf diesem Weg vorhanden ist.",
      "Suche die Stelle, an der der Weg unterbrochen ist.",
    ],
    erklaerung,
    reiz: { art: "graph", knoten, kanten },
    ...waehlen(z, liste),
  };
}

// =====================================================================================================================
// jg10-2-5 · Lokal oder verteilt

export const JG10_VERT_ERKENNEN_ID = "jg10-verteilt-erkennen";
export const JG10_VERT_TABELLE_ID = "jg10-verteilt-tabelle";
export const JG10_VERT_LUECKEN_ID = "jg10-verteilt-luecken";
export const JG10_VERT_ROLLEN_ID = "jg10-verteilt-rollen";
export const JG10_VERT_OHNE_NETZ_ID = "jg10-verteilt-ohne-netz";
export const JG10_VERT_ZAEHLEN_ID = "jg10-verteilt-zaehlen";
export const JG10_VERT_ANFORDERUNG_ID = "jg10-verteilt-anforderung";

export const LOKAL = [
  "Taschenrechner-App",
  "Textverarbeitung mit Dateien auf dem eigenen Rechner",
  "Bildbearbeitung am PC",
  "Notizen-App ohne Konto",
  "Schachprogramm gegen den Computer",
  "Musikplayer mit gespeicherten Liedern",
  "Zeichenprogramm",
  "Stoppuhr-App",
] as const;
export const VERTEILT = [
  "Online-Chat",
  "Videoportal schulztube.de",
  "Online-Spiel mit Mitspielern",
  "Gemeinsames Online-Dokument",
  "Online-Banking",
  "Wetterabfrage im Browser",
  "Videokonferenz",
  "Kartendienst mit aktuellem Verkehr",
  "Cloud-Speicher",
  "Streaming-Dienst für Musik",
] as const;

/** Erarbeitung: Welche Anwendung ist verteilt (oder lokal)? */
export function jg10VerteiltErkennen(seed: number): AufgabeS {
  const z = zufall(seed);
  const gesucht: "verteilt" | "lokal" = z.next() < 0.5 ? "verteilt" : "lokal";
  const richtig = gesucht === "verteilt" ? z.pick(VERTEILT) : z.pick(LOKAL);
  const falsche = z.auswahl(gesucht === "verteilt" ? LOKAL : VERTEILT, 3);
  return {
    id: JG10_VERT_ERKENNEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_VERTEILT),
    titel: gesucht === "verteilt" ? "Welche Anwendung ist verteilt?" : "Welche Anwendung ist lokal?",
    auftrag: gesucht === "verteilt" ? "Eine dieser Anwendungen ist verteilt. Welche?" : "Eine dieser Anwendungen ist lokal. Welche?",
    info: {
      titel: "Lokal und verteilt",
      absaetze: [
        "Eine lokale Anwendung läuft ganz auf einem Gerät. Sie braucht kein Netz, ihre Daten liegen auf dem Gerät.",
        "Eine verteilte Anwendung besteht aus Teilen auf verschiedenen Rechnern, die über ein Netz zusammenarbeiten: Clients nutzen den Dienst, Server stellen ihn bereit.",
      ],
      anzeige: {
        art: "tabelle",
        kopf: ["Art", "Wo läuft sie?", "Beispiel"],
        zeilen: [["lokal", "ganz auf dem eigenen Gerät", "Taschenlampen-App"], ["verteilt", "auf mehreren Rechnern im Netz", "Online-Shop"]],
      },
    },
    tipps: [
      "Frage bei jeder Anwendung: Läuft sie ganz auf meinem Gerät, oder arbeiten mehrere Rechner zusammen?",
      "Eine verteilte Anwendung braucht einen Server und ein Netz. Ohne beides geht nichts.",
      gesucht === "verteilt" ? "Gesucht ist die Anwendung, bei der Daten von einem anderen Rechner geholt oder dorthin geschickt werden." : "Gesucht ist die Anwendung, die auch ohne Internet vollständig funktioniert.",
    ],
    erklaerung:
      gesucht === "verteilt"
        ? `${richtig} ist verteilt: Teile laufen auf einem Server, und dein Gerät arbeitet als Client mit ihm zusammen. Die anderen Anwendungen laufen ganz auf dem Gerät.`
        : `${richtig} ist lokal: Sie läuft ganz auf dem eigenen Gerät und braucht kein Netz. Die anderen Anwendungen brauchen einen Server.`,
    reiz: text("Anwendungen"),
    ohneBuehne: true,
    ...waehlen(z, [
      ok(richtig),
      ...falsche.map((f) =>
        gesucht === "verteilt"
          ? nein(f, `${f} läuft ganz auf dem eigenen Gerät. Es ist kein Server beteiligt.`, "net-lokal-als-verteilt")
          : nein(f, `${f} braucht einen Server im Netz. Ohne Verbindung geht nichts.`, "net-verteilt-als-lokal"),
      ),
    ]),
  };
}

/** K: Lokal oder verteilt, und wo liegen die Daten? */
export function jg10VerteiltTabelle(seed: number): AufgabeK {
  const z = zufall(seed);
  const nLokal = z.int(2, 3);
  const apps = nichtSortiert(z, [...z.auswahl(LOKAL, nLokal).map((a) => ({ a, v: false })), ...z.auswahl(VERTEILT, 5 - nLokal).map((a) => ({ a, v: true }))]);
  return {
    id: JG10_VERT_TABELLE_ID,
    seed,
    format: "K",
    ...kopf(ORT_VERTEILT),
    titel: "Anwendungen einordnen",
    auftrag: "Ordne jede Anwendung ein: lokal oder verteilt? Und wo liegen ihre Daten, auf dem Gerät oder auf einem Server?",
    tipps: [
      "Eine lokale Anwendung läuft ganz auf dem Gerät. Eine verteilte nutzt einen Server im Netz.",
      "Die Daten einer lokalen Anwendung liegen auf dem Gerät. Bei einer verteilten Anwendung liegen sie meist auf dem Server.",
      "Frage dich bei jeder Anwendung: Was passiert, wenn das Internet ausfällt?",
    ],
    erklaerung: apps.map((x) => `${x.a}: ${x.v ? "verteilt, die Daten liegen auf dem Server" : "lokal, die Daten liegen auf dem Gerät"}`).join("\n"),
    kopf: ["Anwendung", "Lokal oder verteilt?", "Daten auf Gerät oder Server?"],
    zeilen: apps.map((x) => [
      x.a,
      { erwartet: [x.v ? "verteilt" : "lokal"], platzhalter: "lokal oder verteilt" },
      { erwartet: x.v ? ["Server"] : ["Gerät", "Geraet", "Eigenes Gerät"], platzhalter: "Gerät oder Server" },
    ]),
    hinweis: "Verteilte Anwendungen brauchen einen Server, lokale kommen ohne ihn aus.",
  };
}

// --- B: Lückentext

const VERT_NAMEN = ["Der Online-Chat", "Das Videoportal schulztube.de", "Das Online-Spiel", "Das gemeinsame Online-Dokument", "Der Cloud-Speicher", "Die Videokonferenz", "Der Kartendienst", "Das Online-Banking"] as const;
const LOKAL_NAMEN = [
  "Die Taschenrechner-App",
  "Das Zeichenprogramm",
  "Die Bildbearbeitung am PC",
  "Das Schachprogramm",
  "Die Notizen-App ohne Konto",
  "Der Musikplayer mit gespeicherten Liedern",
  "Die Stoppuhr-App",
  "Die Textverarbeitung am eigenen Rechner",
] as const;
const LUECKEN_ABLENKER = ["Drucker", "Bildschirm", "Lautsprecher", "Scanner", "Protokoll", "Tastatur", "Maus", "Kamera"] as const;

export function jg10VerteiltLuecken(seed: number): AufgabeB {
  const z = zufall(seed);
  const rahmen = z.int(0, 2);
  let teile: (string | { luecke: number })[];
  let loesung: string[];
  if (rahmen === 0) {
    teile = [
      "Eine ",
      { luecke: 0 },
      " Anwendung läuft komplett auf einem Gerät. Eine ",
      { luecke: 1 },
      " Anwendung besteht aus Teilen auf mehreren Rechnern. Der ",
      { luecke: 2 },
      " nutzt den Dienst, der ",
      { luecke: 3 },
      " stellt ihn bereit.",
    ];
    loesung = ["lokale", "verteilte", "Client", "Server"];
  } else if (rahmen === 1) {
    teile = [`${z.pick(VERT_NAMEN)} ist eine verteilte Anwendung. Dein Gerät ist der `, { luecke: 0 }, ", die Daten liegen auf dem ", { luecke: 1 }, ". Ohne ", { luecke: 2 }, " funktioniert sie nicht."];
    loesung = ["Client", "Server", "Netz"];
  } else {
    teile = [`${z.pick(LOKAL_NAMEN)} ist eine `, { luecke: 0 }, " Anwendung. Sie braucht ", { luecke: 1 }, " Server und läuft auch ohne ", { luecke: 2 }, "."];
    loesung = ["lokale", "keinen", "Netz"];
  }
  return {
    id: JG10_VERT_LUECKEN_ID,
    seed,
    format: "B",
    ...kopf(ORT_VERTEILT),
    titel: "Lokal oder verteilt im Satz",
    auftrag: "Setze die passenden Wörter in die Lücken. Tippe eine Lücke an und wähle das Wort.",
    tipps: [
      "Lies den ganzen Satz. Er sagt, ob die Anwendung auf einem Gerät läuft oder mehrere Rechner braucht.",
      "Bei einer verteilten Anwendung arbeiten Client und Server über ein Netz zusammen.",
      "Eine lokale Anwendung braucht weder Server noch Netz.",
    ],
    erklaerung: "Eine lokale Anwendung läuft ganz auf einem Gerät und braucht weder Server noch Netz. Eine verteilte Anwendung besteht aus Client und Server, die über ein Netz zusammenarbeiten.",
    teile,
    wortliste: z.mischen([...loesung, ...z.auswahl(LUECKEN_ABLENKER, 2)]),
    loesung,
    buehne: { art: "graph", knoten: [geraet("c", "Client", 70, 40), geraet("n", "Netz", 250, 40), geraet("s", "Server", 430, 40)], kanten: [linie("c", "n"), linie("n", "s")] },
  };
}

// --- K: Wo passiert das, Client oder Server?

const ROLLEN_SCHRITTE: readonly { app: string; schritte: readonly { text: string; server: boolean }[] }[] = [
  {
    app: "Online-Chat",
    schritte: [
      { text: "Nachricht eintippen", server: false },
      { text: "Nachricht speichern und an alle Mitglieder verteilen", server: true },
      { text: "Nachricht auf dem Display anzeigen", server: false },
      { text: "Liste aller Mitglieder verwalten", server: true },
      { text: "Auf „Senden“ tippen", server: false },
      { text: "Prüfen, wer in der Gruppe ist", server: true },
    ],
  },
  {
    app: "Videoportal",
    schritte: [
      { text: "Auf „Abspielen“ tippen", server: false },
      { text: "Videodatei bereithalten", server: true },
      { text: "Video auf dem Bildschirm abspielen", server: false },
      { text: "Anfragen vieler Zuschauer beantworten", server: true },
      { text: "Lautstärke einstellen", server: false },
      { text: "Alle hochgeladenen Videos speichern", server: true },
    ],
  },
  {
    app: "Online-Spiel",
    schritte: [
      { text: "Wischen oder Tasten auswerten", server: false },
      { text: "Spielstand aller Spieler verwalten", server: true },
      { text: "Spielfeld auf dem Bildschirm zeichnen", server: false },
      { text: "Prüfen, ob ein Zug erlaubt ist", server: true },
      { text: "Töne abspielen", server: false },
      { text: "Bestenliste führen", server: true },
    ],
  },
  {
    app: "gemeinsames Dokument",
    schritte: [
      { text: "Text auf der Tastatur tippen", server: false },
      { text: "Alle Änderungen zusammenführen und speichern", server: true },
      { text: "Das Dokument im Fenster anzeigen", server: false },
      { text: "Festhalten, wer das Dokument bearbeiten darf", server: true },
      { text: "Schriftart auswählen", server: false },
      { text: "Frühere Fassungen aufbewahren", server: true },
    ],
  },
  {
    app: "Online-Banking",
    schritte: [
      { text: "Betrag in das Formular eintragen", server: false },
      { text: "Kontostand führen", server: true },
      { text: "Den Kontostand auf dem Display anzeigen", server: false },
      { text: "Überweisung ausführen und buchen", server: true },
      { text: "Auf „Absenden“ tippen", server: false },
      { text: "Prüfen, ob genug Geld auf dem Konto ist", server: true },
    ],
  },
];

export function jg10VerteiltRollen(seed: number): AufgabeK {
  const z = zufall(seed);
  const rahmen = z.pick(ROLLEN_SCHRITTE);
  for (;;) {
    const gewaehlt = z.auswahl(rahmen.schritte, 4);
    if (!gewaehlt.some((s) => s.server) || !gewaehlt.some((s) => !s.server)) continue;
    return {
      id: JG10_VERT_ROLLEN_ID,
      seed,
      format: "K",
      ...kopf(ORT_VERTEILT),
      titel: "Client oder Server?",
      auftrag: `Beim Programm „${rahmen.app}“ arbeiten Client und Server zusammen. Wo passiert jeder Schritt?`,
      tipps: [
        "Alles, was du auf deinem Gerät siehst, tippst oder hörst, passiert auf dem Client.",
        "Alles, was für mehrere Nutzer gespeichert, verwaltet oder geprüft wird, passiert auf dem Server.",
        "Frage bei jedem Schritt: Betrifft das nur mein Gerät, oder müssen es alle Nutzer teilen?",
      ],
      erklaerung: gewaehlt.map((s) => `${s.text}: ${s.server ? "Server" : "Client"}`).join("\n"),
      kopf: ["Schritt", "Wo passiert er?"],
      zeilen: gewaehlt.map((s) => [s.text, { erwartet: s.server ? ["Server"] : ["Client", "Clients"], platzhalter: "Client oder Server" }]),
      hinweis: "Was nur dein Gerät betrifft, macht der Client. Was alle Nutzer teilen, macht der Server.",
    };
  }
}

// --- S (mehrere richtig): Ohne Netz

export function jg10VerteiltOhneNetz(seed: number): AufgabeS {
  const z = zufall(seed);
  const lokale = z.auswahl(LOKAL, z.int(2, 3));
  const verteilte = z.auswahl(VERTEILT, 5 - lokale.length);
  return {
    id: JG10_VERT_OHNE_NETZ_ID,
    seed,
    format: "S",
    ...kopf(ORT_VERTEILT),
    titel: "Das Netz ist weg",
    auftrag: "Das WLAN fällt aus. Welche Anwendungen laufen weiter wie gewohnt? Wähle alle aus.",
    tipps: [
      "Ohne WLAN erreicht dein Gerät keinen Server mehr.",
      "Eine Anwendung läuft weiter, wenn sie keinen Server braucht und alles auf dem Gerät liegt.",
      "Gehe jede Anwendung durch und frage: Holt sie Daten von einem anderen Rechner?",
    ],
    erklaerung: `Weiter laufen ${lokale.join(", ")}: Sie sind lokal und brauchen keinen Server. Die verteilten Anwendungen (${verteilte.join(", ")}) brauchen das Netz.`,
    reiz: text("Das WLAN ist ausgefallen."),
    ohneBuehne: true,
    ...waehlen(z, [
      ...lokale.map((a) => ok(a)),
      ...verteilte.map((a) => nein(a, `${a} braucht einen Server im Netz. Ohne WLAN erreicht dein Gerät ihn nicht.`, "net-verteilt-als-lokal")),
    ]),
  };
}

// --- T: Wie viele sind verteilt?

export function jg10VerteiltZaehlen(seed: number): AufgabeT {
  const z = zufall(seed);
  const n = z.int(6, 7);
  const verteilte = z.int(2, 4);
  const apps = nichtSortiert(z, [...z.auswahl(VERTEILT, verteilte), ...z.auswahl(LOKAL, n - verteilte)]);
  const treffer = apps.filter((a) => (VERTEILT as readonly string[]).includes(a));
  return {
    id: JG10_VERT_ZAEHLEN_ID,
    seed,
    format: "T",
    ...kopf(ORT_VERTEILT),
    titel: "Wie viele sind verteilt?",
    auftrag: "Wie viele dieser Anwendungen sind verteilte Anwendungen?",
    tipps: [
      "Eine verteilte Anwendung arbeitet mit einem Server im Netz zusammen.",
      "Prüfe jede Anwendung einzeln und mache dir ein Zeichen, wenn sie einen Server braucht.",
      "Zähle am Ende deine Zeichen. Anwendungen, die ganz auf deinem Gerät laufen, zählen nicht.",
    ],
    erklaerung: `Verteilt sind ${treffer.join(", ")}. Das sind ${treffer.length} Anwendungen. Die übrigen laufen lokal.`,
    reiz: [{ art: "tabelle", kopf: ["Anwendung"], zeilen: apps.map((a) => [a]) }],
    eingabe: zahlEingabe,
    erwartet: [String(treffer.length)],
    hinweis: "Zähle nur die Anwendungen, die einen Server im Netz brauchen.",
  };
}

// --- S: Welche Lösung passt zur Lage?

interface Lage {
  text: string;
  verteilt: boolean;
  grund: string;
}
const LAGEN: readonly Lage[] = [
  { text: "Eine Klasse schreibt gleichzeitig an einem Referat. Alle sollen immer den neuesten Stand sehen.", verteilt: true, grund: "mehrere Geräte auf dieselben Daten zugreifen" },
  { text: "Du willst im Zug ohne Internet Mathe-Aufgaben rechnen.", verteilt: false, grund: "alles auf dem eigenen Gerät läuft" },
  { text: "Zwei Freunde in verschiedenen Städten wollen zusammen spielen.", verteilt: true, grund: "ein Server die Spieler verbindet" },
  { text: "Du möchtest ein Foto im Zeichenprogramm bearbeiten, das nur auf deinem Laptop liegt.", verteilt: false, grund: "nur das eigene Gerät gebraucht wird" },
  { text: "Eine Lehrkraft will Videos für die ganze Schule bereitstellen, die jederzeit abrufbar sind.", verteilt: true, grund: "ein Server die Videos für alle bereithält" },
  { text: "Du schreibst Notizen für dich allein auf dem Tablet, ohne Konto.", verteilt: false, grund: "die Notizen nur auf dem Gerät liegen müssen" },
  { text: "Ein Verein will, dass alle Mitglieder den Terminplan am Handy abrufen können.", verteilt: true, grund: "die Daten für alle auf einem Server liegen" },
  { text: "Du brauchst einen Taschenrechner für die Klassenarbeit, ganz ohne Netz.", verteilt: false, grund: "kein Server nötig ist" },
];
const ALLGEMEIN_VERTEILT = ["mehrere Geräte zusammenarbeiten müssen", "ein Server die Daten für alle verwaltet", "die Daten für viele Nutzer an einer Stelle liegen"] as const;
const ALLGEMEIN_LOKAL = ["alles auf dem eigenen Gerät bleibt", "kein Netz gebraucht wird", "kein Server beteiligt sein muss"] as const;

export function jg10VerteiltAnforderung(seed: number): AufgabeS {
  const z = zufall(seed);
  const lage = z.pick(LAGEN);
  const art = (v: boolean) => (v ? "Verteilt" : "Lokal");
  const gruendeEigen = lage.verteilt ? ALLGEMEIN_VERTEILT : ALLGEMEIN_LOKAL;
  const gruendeAnder = lage.verteilt ? ALLGEMEIN_LOKAL : ALLGEMEIN_VERTEILT;
  const liste: Opt[] = [
    ok(`${art(lage.verteilt)}, weil ${lage.grund}.`),
    nein(`${art(!lage.verteilt)}, weil ${z.pick(gruendeAnder)}.`, "Die Art der Anwendung passt nicht zur Lage. Frage dich, ob ein Server und ein Netz gebraucht werden.", "net-art-falsch"),
    nein(`${art(lage.verteilt)}, weil ${z.pick(gruendeAnder)}.`, "Die Art stimmt, aber der Grund gehört zur anderen Art von Anwendung.", "net-grund-falsch"),
    nein(`${art(!lage.verteilt)}, weil ${z.pick(gruendeEigen)}.`, "Der Grund passt zur Lage, aber nicht zur genannten Art. Lies Art und Begründung zusammen.", "net-grund-falsch"),
  ];
  return {
    id: JG10_VERT_ANFORDERUNG_ID,
    seed,
    format: "S",
    ...kopf(ORT_VERTEILT),
    titel: "Welche Art von Anwendung passt?",
    auftrag: "Lies die Lage. Welche Art von Anwendung passt, und welcher Grund stimmt?",
    tipps: [
      "Frage dich: Müssen mehrere Geräte zusammenarbeiten oder dieselben Daten sehen?",
      "Wenn ja, braucht es einen Server und ein Netz: verteilt. Wenn nein, genügt ein einzelnes Gerät: lokal.",
      "Art und Grund müssen beide stimmen. Prüfe, ob der Grund wirklich zur genannten Art gehört.",
    ],
    erklaerung: `${art(lage.verteilt)}, weil ${lage.grund}. ${lage.verteilt ? "Mehrere Geräte brauchen gemeinsame Daten oder müssen sich verbinden, das übernimmt ein Server." : "Es wird nur das eigene Gerät gebraucht. Ein Server und ein Netz wären unnötig."}`,
    reiz: text(lage.text),
    ...waehlen(z, liste),
  };
}

// =====================================================================================================================
// jg10-2-6 · Information und Daten

export const JG10_INFO_AUSSAGE_ID = "jg10-info-aussage";
export const JG10_INFO_ZUORDNEN_ID = "jg10-info-daten-zuordnen";
export const JG10_INFO_GLEICH_ID = "jg10-info-gleiche-info";
export const JG10_INFO_CODE_BAUEN_ID = "jg10-info-code-bauen";
export const JG10_INFO_CODIEREN_ID = "jg10-info-codieren";
export const JG10_INFO_DECODIEREN_ID = "jg10-info-decodieren";
export const JG10_INFO_FEHLER_ID = "jg10-info-fehler";

const INFO_RICHTIG = [
  "Daten sind die Darstellung einer Information, zum Beispiel als Zahlen oder Zeichen.",
  "Dieselbe Information kann durch verschiedene Daten dargestellt werden.",
  "Information ist die Bedeutung, die wir den Daten geben.",
  "Aus Daten wird erst Information, wenn man weiß, wie man sie deutet.",
  "Die Bitfolge 1100 und die Zahl 12 können dieselbe Information darstellen.",
] as const;
const INFO_FALSCH: readonly { text: string; hinweis: string; code: string }[] = [
  { text: "Information und Daten bedeuten genau dasselbe.", hinweis: "Die Information ist die Bedeutung, die Daten sind ihre Darstellung. Das ist nicht dasselbe.", code: "net-info-gleichgesetzt" },
  { text: "Jede Information hat genau eine mögliche Darstellung.", hinweis: "Dieselbe Information lässt sich auf verschiedene Arten darstellen, zum Beispiel 12, zwölf oder XII.", code: "net-info-eindeutig" },
  { text: "Daten sind immer Zahlen.", hinweis: "Daten können auch Buchstaben, Zeichen, Farben oder Bilder sein.", code: "net-daten-nur-zahlen" },
  { text: "Information ist die Folge von Nullen und Einsen im Speicher.", hinweis: "Nullen und Einsen sind Daten. Die Information ist das, was sie bedeuten.", code: "net-info-ist-bits" },
  { text: "Wer die Daten sieht, kennt automatisch die Information.", hinweis: "Ohne zu wissen, wie die Daten zu deuten sind, bleibt die Information verborgen. Die Bitfolge 1100 sagt allein nicht, was sie bedeutet.", code: "net-deutung-vergessen" },
  { text: "Je mehr Daten es gibt, desto mehr Information steckt darin.", hinweis: "Viele Daten können dieselbe Information mehrfach wiederholen. Die Menge der Daten sagt wenig über die Information.", code: "net-mehr-daten" },
  { text: "Die Information ändert sich, wenn man sie in einer anderen Schrift aufschreibt.", hinweis: "Die Bedeutung bleibt gleich, nur die Darstellung ändert sich.", code: "net-info-eindeutig" },
  { text: "Nur Computer können Daten speichern.", hinweis: "Auch ein Zettel, ein Buch oder ein Foto speichert Daten.", code: "net-daten-nur-computer" },
];

export function jg10InfoAussage(seed: number): AufgabeS {
  const z = zufall(seed);
  const richtig = z.pick(INFO_RICHTIG);
  const falsche = z.auswahl(INFO_FALSCH, 3);
  return {
    id: JG10_INFO_AUSSAGE_ID,
    seed,
    format: "S",
    ...kopf(ORT_INFO),
    titel: "Information oder Daten?",
    auftrag: "Welche Aussage über Information und Daten stimmt?",
    info: {
      titel: "Information und Daten",
      absaetze: [
        "Information ist die Bedeutung, die etwas für uns hat. Daten sind die Zeichen, mit denen die Information dargestellt wird.",
        "Dieselbe Information lässt sich mit verschiedenen Daten darstellen. Ob jemand die Daten versteht, hängt davon ab, ob er das Verfahren zum Deuten kennt.",
      ],
      anzeige: {
        art: "tabelle",
        kopf: ["Darstellung", "Daten"],
        zeilen: [["Dezimalzahl", "12"], ["Wort", "zwölf"], ["römische Zahl", "XII"], ["Binärzahl", "1100"]],
        unterschrift: "Vier Daten, eine Information: die Zahl zwölf",
      },
    },
    tipps: [
      "Denke an das Beispiel mit der Zahl zwölf: Es gibt viele Arten, sie aufzuschreiben.",
      "Was bedeutet die Zahl zwölf? Und was schreibst du hin, um sie festzuhalten?",
      "Prüfe bei jeder Aussage, ob sie Bedeutung und Darstellung sauber trennt.",
    ],
    erklaerung:
      "Information ist die Bedeutung, Daten sind die Darstellung. Dieselbe Information lässt sich mit unterschiedlichen Daten darstellen. Um aus Daten Information zu gewinnen, muss man das Verfahren kennen, nach dem sie dargestellt wurden.",
    reiz: text("Information und Daten"),
    ohneBuehne: true,
    ...waehlen(z, [ok(richtig), ...falsche.map((f) => nein(f.text, f.hinweis, f.code))]),
  };
}

const ZUORDNUNG_PAARE: readonly { daten: string; information: string }[] = [
  { daten: "12.04.", information: "ein Datum: der zwölfte April" },
  { daten: "9:45", information: "eine Uhrzeit: Viertel vor zehn" },
  { daten: "#FF0000", information: "die Farbe Rot" },
  { daten: "...---...", information: "der Notruf SOS im Morsecode" },
  { daten: "1100 (Binärzahl)", information: "die Zahl zwölf" },
  { daten: "★★★☆☆", information: "drei von fünf Sternen" },
  { daten: "+49 30", information: "eine Berliner Telefonvorwahl" },
  { daten: "IV", information: "die Zahl vier" },
  { daten: "20 %", information: "der Akku ist fast leer" },
  { daten: "−5 °C", information: "es friert draußen" },
  { daten: "Note 2", information: "eine gute Leistung" },
  { daten: "→ ↑ ↑", information: "erst rechts, dann zweimal geradeaus" },
];

export function jg10InfoZuordnen(seed: number): AufgabeZ {
  const z = zufall(seed);
  const gewaehlt = z.auswahl(ZUORDNUNG_PAARE, 4).map((p, i) => ({ ...p, nr: i }));
  const rechts = nichtSortiert(z, gewaehlt.map((p) => ({ id: `r${p.nr}`, anzeige: text(p.information) })));
  return {
    id: JG10_INFO_ZUORDNEN_ID,
    seed,
    format: "Z",
    ...kopf(ORT_INFO),
    titel: "Daten und ihre Bedeutung",
    auftrag: "Links stehen Daten, rechts Informationen. Ordne jedem Datum die Information zu, die es darstellt.",
    tipps: [
      "Daten sind Zeichen, die man hinschreiben oder speichern kann. Die Information ist ihre Bedeutung.",
      "Frage bei jedem Datum: Was sagt es mir, wenn ich weiß, wie man es liest?",
      "Manche Daten kennst du aus dem Alltag: Uhrzeit, Datum, Farbcode, Note, Vorwahl, Akkustand.",
    ],
    erklaerung: gewaehlt.map((p) => `${p.daten} stellt dar: ${p.information}.`).join("\n"),
    links: gewaehlt.map((p) => ({ id: `l${p.nr}`, anzeige: text(p.daten) })),
    rechts,
    loesung: Object.fromEntries(gewaehlt.map((p) => [`l${p.nr}`, `r${p.nr}`])),
    hinweis: "Lies jedes Datum langsam und frage dich, was es bedeutet.",
  };
}

// --- S (mehrere richtig): Dieselbe Information

const ZAHLWORT = ["null", "eins", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf", "dreizehn", "vierzehn", "fünfzehn"];
function roemisch(n: number): string {
  const teile: [number, string][] = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
  let rest = n;
  let s = "";
  for (const [wert, zeichen] of teile)
    while (rest >= wert) {
      s += zeichen;
      rest -= wert;
    }
  return s;
}
type Darstellung = { art: "Wort" | "römisch" | "binär"; text: (n: number) => string };
const DARSTELLUNGEN: readonly Darstellung[] = [
  { art: "Wort", text: (n) => ZAHLWORT[n] },
  { art: "römisch", text: roemisch },
  { art: "binär", text: (n) => n.toString(2) },
];

export function jg10InfoGleicheInfo(seed: number): AufgabeS {
  const z = zufall(seed);
  const n = z.int(6, 15);
  const richtigeDarst = teilmenge(z, DARSTELLUNGEN, z.int(2, 3));
  const richtigeTexte = richtigeDarst.map((d) => d.text(n));
  const anzahlFalsch = 5 - richtigeDarst.length;
  const falsch: { text: string; wert: number }[] = [];
  // Eine Zahl mit vertauschten Ziffern ist ein häufiger Fehler
  const gedreht = Number(String(n).split("").reverse().join(""));
  if (n >= 12 && z.next() < 0.5) falsch.push({ text: String(gedreht), wert: gedreht });
  while (falsch.length < anzahlFalsch) {
    const w = z.int(5, 15);
    if (w === n) continue;
    const t = z.pick(DARSTELLUNGEN).text(w);
    if (!falsch.some((x) => x.text === t) && !richtigeTexte.includes(t)) falsch.push({ text: t, wert: w });
  }
  return {
    id: JG10_INFO_GLEICH_ID,
    seed,
    format: "S",
    ...kopf(ORT_INFO),
    titel: "Dieselbe Information?",
    auftrag: `Welche Daten stellen dieselbe Information dar wie die Zahl ${n}? Es können mehrere richtig sein.`,
    tipps: [
      "Rechne jede Darstellung in eine gewöhnliche Zahl um und vergleiche.",
      "Binärzahlen: Von rechts nach links stehen die Stellenwerte 1, 2, 4, 8. Zähle die Stellenwerte der Einsen zusammen.",
      "Römische Zahlen: I ist 1, V ist 5, X ist 10. Steht ein I links von V oder X, wird es abgezogen.",
    ],
    erklaerung: `Die Zahl ${n} lässt sich so darstellen: ${richtigeTexte.join(", ")}. Das sind verschiedene Daten für dieselbe Information. Die anderen Angaben stellen andere Zahlen dar.`,
    reiz: text(`Die Zahl ${n}`),
    ...waehlen(z, [...richtigeTexte.map((t) => ok(t)), ...falsch.map((x) => nein(x.text, `${x.text} stellt die Zahl ${x.wert} dar, nicht ${n}.`, "net-info-andere-zahl"))]),
  };
}

// --- Codes mit zwei Bit

const SYMBOLE: readonly (readonly [string, string, string, string])[] = [
  ["Sonne", "Wolke", "Regen", "Schnee"],
  ["Rot", "Gelb", "Grün", "Blau"],
  ["Hund", "Katze", "Vogel", "Fisch"],
  ["Norden", "Osten", "Süden", "Westen"],
  ["Kreuz", "Pik", "Herz", "Karo"],
  ["Frühling", "Sommer", "Herbst", "Winter"],
  ["Apfel", "Banane", "Brot", "Käse"],
];
const CODES2 = ["00", "01", "10", "11"] as const;

/** Wort in der Schreibweise ohne Umlaut (ä = ae), wie ein Kind es auch tippen darf */
const umlautFrei = (s: string): string => s.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/Ä/g, "Ae").replace(/Ö/g, "Oe").replace(/Ü/g, "Ue").replace(/ß/g, "ss");

/** K: Code nach Vorschrift bauen */
export function jg10InfoCodeBauen(seed: number): AufgabeK {
  const z = zufall(seed);
  const symbole = z.mischen(z.pick(SYMBOLE));
  return {
    id: JG10_INFO_CODE_BAUEN_ID,
    seed,
    format: "K",
    ...kopf(ORT_INFO),
    titel: "Einen Code nach Vorschrift bauen",
    auftrag: "Codiere die vier Symbole nach den Schritten im Kasten. Fülle die weißen Zellen aus.",
    regel: {
      titel: "So wird codiert",
      schritte: [
        "Die Symbole stehen in einer Liste. Das erste hat die Nummer 0, das zweite die Nummer 1, danach 2 und 3.",
        "Der Code eines Symbols ist seine Nummer als Binärzahl mit zwei Stellen.",
        "Ein Bit ist eine Stelle, die 0 oder 1 sein kann. Zwei Bit sind also zwei Stellen.",
      ],
    },
    tipps: [
      "Zähle die Symbole von oben nach unten und beginne mit 0.",
      "Der Code ist die Nummer in Binärschreibweise mit zwei Stellen. Die Nummer 1 ist also 01, nicht 1.",
      "Im Binärsystem folgt auf 1 die Zahl 10, weil es keine Ziffer 2 gibt. Wo eine Stelle fehlt, füllst du vorn mit 0 auf.",
    ],
    erklaerung: `Jedes Symbol bekommt seine Nummer und daraus seinen Code: ${symbole.map((s, i) => `${s} = ${i} = ${CODES2[i]}`).join(", ")}. Mit diesem Verfahren lässt sich jede Nachricht aus diesen Symbolen codieren.`,
    kopf: ["Symbol", "Nummer", "Code"],
    zeilen: symbole.map((s, i) => [s, { erwartet: [String(i)], platzhalter: "0 bis 3" }, { erwartet: [CODES2[i]], platzhalter: "zwei Bit" }]),
    hinweis: "Beginne mit der Nummer 0 beim ersten Symbol und schreibe den Code immer mit zwei Stellen.",
  };
}

interface Codetabelle {
  symbole: readonly string[];
  code: Readonly<Record<string, string>>;
}

function zufallsCode(z: Zufall): Codetabelle {
  const symbole = z.pick(SYMBOLE);
  const codes = z.mischen(CODES2);
  return { symbole, code: Object.fromEntries(symbole.map((s, i) => [s, codes[i]])) };
}

const codeTabelle = (c: Codetabelle): Anzeige => ({ art: "tabelle", kopf: ["Symbol", "Code"], zeilen: c.symbole.map((s) => [s, c.code[s]]) });

/** T: Eine Nachricht codieren */
export function jg10InfoCodieren(seed: number): AufgabeT {
  const z = zufall(seed);
  const c = zufallsCode(z);
  // Die erste Gruppe beginnt mit 1: So gilt die Antwort nicht auch ohne führende Nullen
  const erste = z.pick(c.symbole.filter((s) => c.code[s].startsWith("1")));
  const nachricht = [erste, ...Array.from({ length: z.int(2, 4) }, () => z.pick(c.symbole))];
  const bits = nachricht.map((s) => c.code[s]).join("");
  return {
    id: JG10_INFO_CODIEREN_ID,
    seed,
    format: "T",
    ...kopf(ORT_INFO),
    titel: "Eine Nachricht codieren",
    auftrag: `Codiere die Nachricht „${nachricht.join(" ")}“ mit der Tabelle. Schreibe alle Codes hintereinander.`,
    tipps: [
      "Suche für jedes Symbol der Nachricht seinen Code in der Tabelle.",
      "Gehe die Nachricht von links nach rechts durch und schreibe die Codes in derselben Reihenfolge auf.",
      "Jeder Code hat zwei Stellen. Deine Antwort hat doppelt so viele Stellen, wie die Nachricht Symbole hat.",
    ],
    erklaerung: `${nachricht.map((s) => `${s} = ${c.code[s]}`).join(", ")}. Zusammen: ${bits}.`,
    reiz: [codeTabelle(c)],
    eingabe: { label: "Code", platzhalter: "Nullen und Einsen", art: "bits" },
    erwartet: [bits],
    hinweis: "Jedes Symbol hat genau einen Code. Setze die Codes in der Reihenfolge der Nachricht zusammen.",
  };
}

/** T: Eine Bitfolge decodieren */
export function jg10InfoDecodieren(seed: number): AufgabeT {
  const z = zufall(seed);
  const c = zufallsCode(z);
  const nachricht = Array.from({ length: z.int(3, 4) }, () => z.pick(c.symbole));
  const bits = nachricht.map((s) => c.code[s]).join("");
  const gruppen = nachricht.map((s) => c.code[s]).join(" ");
  return {
    id: JG10_INFO_DECODIEREN_ID,
    seed,
    format: "T",
    ...kopf(ORT_INFO),
    titel: "Eine Bitfolge decodieren",
    auftrag: `Decodiere die Bitfolge ${bits} mit der Tabelle. Schreibe die Symbole nacheinander auf.`,
    tipps: [
      "Teile die Bitfolge in Gruppen aus je zwei Stellen.",
      "Suche für jede Gruppe in der Tabelle das passende Symbol.",
      "Schreibe die Symbole in der Reihenfolge der Gruppen auf, mit einem Leerzeichen dazwischen.",
    ],
    erklaerung: `Die Gruppen lauten ${gruppen}. Mit der Tabelle ergibt das: ${nachricht.join(" ")}.`,
    reiz: [codeTabelle(c)],
    eingabe: { label: "Nachricht", platzhalter: "Symbole hintereinander", art: "text" },
    erwartet: [nachricht.join(""), nachricht.map(umlautFrei).join("")],
    hinweis: "Lies die Bitfolge immer in Zweiergruppen und suche jede Gruppe in der Tabelle.",
  };
}

/** S: Wo hat jemand falsch codiert? */
export function jg10InfoFehler(seed: number): AufgabeS {
  const z = zufall(seed);
  const c = zufallsCode(z);
  const n = z.int(4, 5);
  const nachricht = Array.from({ length: n }, () => z.pick(c.symbole));
  const falschZeile = z.int(0, n - 1);
  const richtig = nachricht.map((s) => c.code[s]);
  const gemeint = [...richtig];
  gemeint[falschZeile] = z.pick(CODES2.filter((x) => x !== richtig[falschZeile]));
  return {
    id: JG10_INFO_FEHLER_ID,
    seed,
    format: "S",
    ...kopf(ORT_INFO),
    titel: "Wo steckt der Codierfehler?",
    auftrag: "Nutrotto hat die Nachricht mit der Codetabelle codiert und sich einmal vertan. In welcher Zeile?",
    tipps: [
      "Vergleiche in jeder Zeile den Code von Nutrotto mit dem Code der Tabelle für dasselbe Symbol.",
      "Die Spalte „Tabelle“ nennt den richtigen Code, die Spalte „Nutrotto“ seinen.",
      "Genau eine Zeile weicht ab. Prüfe die Zeilen eine nach der anderen.",
    ],
    erklaerung: `In Zeile ${falschZeile + 1} gehört zu ${nachricht[falschZeile]} der Code ${richtig[falschZeile]}, Nutrotto hat ${gemeint[falschZeile]} geschrieben. Alle anderen Zeilen stimmen mit der Tabelle überein.`,
    reiz: {
      art: "tabelle",
      kopf: ["Zeile", "Symbol", "Tabelle", "Nutrotto"],
      zeilen: nachricht.map((s, i) => [String(i + 1), s, richtig[i], gemeint[i]]),
    },
    ...waehlen(
      z,
      nachricht.map((s, i) => (i === falschZeile ? ok(`Zeile ${i + 1}: ${s}`) : nein(`Zeile ${i + 1}: ${s}`, "In dieser Zeile stimmen Tabelle und Nutrottos Code überein.", "net-codierfehler-uebersehen"))),
    ),
  };
}

// =====================================================================================================================
// Katalog

export const JG10_2_EINTRAEGE: readonly Katalogeintrag[] = [
  eintrag(ORT_KOMPONENTEN, { id: JG10_NETZ_SWITCH_ID, format: "T", titel: "Leitungen am Switch", generator: jg10NetzAmSwitch }),
  eintrag(ORT_KOMPONENTEN, { id: JG10_NETZ_ROLLEN_ID, format: "Z", titel: "Wer macht was im Netz?", generator: jg10NetzRollen }),
  eintrag(ORT_KOMPONENTEN, { id: JG10_NETZ_CLIENTS_ID, format: "S", titel: "Wer ist hier Client?", generator: jg10NetzClients }),
  eintrag(ORT_KOMPONENTEN, { id: JG10_NETZ_BEGRIFFE_ID, format: "B", titel: "Die Begriffe im Satz", generator: jg10NetzBegriffe }),
  eintrag(ORT_KOMPONENTEN, { id: JG10_NETZ_ROUTER_FINDEN_ID, format: "S", titel: "Router oder Switch finden", generator: jg10NetzRouterFinden }),
  eintrag(ORT_KOMPONENTEN, { id: JG10_NETZ_WEG_ID, format: "T", titel: "Geräte auf dem Weg", generator: jg10NetzGeraeteAufWeg }),

  eintrag(ORT_DEZENTRAL, { id: JG10_DEZ_ZENTRAL_ID, format: "S", titel: "Zentral oder dezentral?", generator: jg10DezentralZentralOder }),
  eintrag(ORT_DEZENTRAL, { id: JG10_DEZ_AUSFALL_ID, format: "S", titel: "Ein Router fällt aus", generator: jg10DezentralAusfall }),
  eintrag(ORT_DEZENTRAL, { id: JG10_DEZ_TABELLE_ID, format: "K", titel: "Ausfall Router für Router", generator: jg10DezentralTabelle }),
  eintrag(ORT_DEZENTRAL, { id: JG10_DEZ_SCHWACH_ID, format: "S", titel: "Wo ist die Schwachstelle?", generator: jg10DezentralSchwachstelle }),
  eintrag(ORT_DEZENTRAL, { id: JG10_DEZ_WEGE_ID, format: "T", titel: "Wie viele Wege gibt es?", generator: jg10DezentralWege }),
  eintrag(ORT_DEZENTRAL, { id: JG10_DEZ_WARUM_ID, format: "S", titel: "Warum dezentral?", generator: jg10DezentralWarum }),

  eintrag(ORT_WEGE, { id: JG10_WEG_DNS_ID, format: "S", titel: "Wer kennt die Adresse?", generator: jg10WegDnsAufgabe }),
  eintrag(ORT_WEGE, { id: JG10_WEG_NACHSCHLAGEN_ID, format: "T", titel: "Im DNS nachschlagen", generator: jg10WegDnsNachschlagen }),
  eintrag(ORT_WEGE, { id: JG10_WEG_REIHENFOLGE_ID, format: "O", titel: "Der Weg einer Anfrage", generator: jg10WegReihenfolge }),
  eintrag(ORT_WEGE, { id: JG10_WEG_SENDER_ID, format: "K", titel: "Wer sendet die Nachricht?", generator: jg10WegSender }),
  eintrag(ORT_WEGE, { id: JG10_WEG_IP_ID, format: "S", titel: "Gültige IP-Adresse", generator: jg10IpGueltig }),
  eintrag(ORT_WEGE, { id: JG10_WEG_KUERZESTER_ID, format: "S", titel: "Der kürzeste Weg", generator: jg10WegKuerzester }),
  eintrag(ORT_WEGE, { id: JG10_WEG_PAKETE_ID, format: "T", titel: "Pakete zusammensetzen", generator: jg10WegPakete }),

  eintrag(ORT_LAN, { id: JG10_LAN_SELBES_NETZ_ID, format: "S", titel: "Im selben Netz?", generator: jg10LanSelbesNetz }),
  eintrag(ORT_LAN, { id: JG10_LAN_ZERLEGEN_ID, format: "K", titel: "Netz und Gerät trennen", generator: jg10LanAdresseZerlegen }),
  eintrag(ORT_LAN, { id: JG10_LAN_ZAEHLEN_ID, format: "T", titel: "Wer liegt im Netz von PC A?", generator: jg10LanNetzZaehlen }),
  eintrag(ORT_LAN, { id: JG10_LAN_NEUE_ADRESSE_ID, format: "S", titel: "Adresse für einen neuen PC", generator: jg10LanNeueAdresse }),
  eintrag(ORT_LAN, { id: JG10_LAN_BAUSTEINE_ID, format: "S", titel: "Das Netz für den Computerraum", generator: jg10LanBausteine }),
  eintrag(ORT_LAN, { id: JG10_LAN_SWITCH_ID, format: "T", titel: "Wie viele Switche?", generator: jg10LanSwitchAnzahl }),
  eintrag(ORT_LAN, { id: JG10_LAN_FEHLER_ID, format: "S", titel: "Fehler im Netzplan", generator: jg10LanSkizzeFehler }),

  eintrag(ORT_VERTEILT, { id: JG10_VERT_ERKENNEN_ID, format: "S", titel: "Lokal oder verteilt erkennen", generator: jg10VerteiltErkennen }),
  eintrag(ORT_VERTEILT, { id: JG10_VERT_TABELLE_ID, format: "K", titel: "Anwendungen einordnen", generator: jg10VerteiltTabelle }),
  eintrag(ORT_VERTEILT, { id: JG10_VERT_LUECKEN_ID, format: "B", titel: "Lokal oder verteilt im Satz", generator: jg10VerteiltLuecken }),
  eintrag(ORT_VERTEILT, { id: JG10_VERT_ROLLEN_ID, format: "K", titel: "Client oder Server?", generator: jg10VerteiltRollen }),
  eintrag(ORT_VERTEILT, { id: JG10_VERT_OHNE_NETZ_ID, format: "S", titel: "Das Netz ist weg", generator: jg10VerteiltOhneNetz }),
  eintrag(ORT_VERTEILT, { id: JG10_VERT_ZAEHLEN_ID, format: "T", titel: "Wie viele sind verteilt?", generator: jg10VerteiltZaehlen }),
  eintrag(ORT_VERTEILT, { id: JG10_VERT_ANFORDERUNG_ID, format: "S", titel: "Welche Art von Anwendung passt?", generator: jg10VerteiltAnforderung }),

  eintrag(ORT_INFO, { id: JG10_INFO_AUSSAGE_ID, format: "S", titel: "Information oder Daten?", generator: jg10InfoAussage }),
  eintrag(ORT_INFO, { id: JG10_INFO_ZUORDNEN_ID, format: "Z", titel: "Daten und ihre Bedeutung", generator: jg10InfoZuordnen }),
  eintrag(ORT_INFO, { id: JG10_INFO_GLEICH_ID, format: "S", titel: "Dieselbe Information?", generator: jg10InfoGleicheInfo }),
  eintrag(ORT_INFO, { id: JG10_INFO_CODE_BAUEN_ID, format: "K", titel: "Einen Code nach Vorschrift bauen", generator: jg10InfoCodeBauen }),
  eintrag(ORT_INFO, { id: JG10_INFO_CODIEREN_ID, format: "T", titel: "Eine Nachricht codieren", generator: jg10InfoCodieren }),
  eintrag(ORT_INFO, { id: JG10_INFO_DECODIEREN_ID, format: "T", titel: "Eine Bitfolge decodieren", generator: jg10InfoDecodieren }),
  eintrag(ORT_INFO, { id: JG10_INFO_FEHLER_ID, format: "S", titel: "Wo steckt der Codierfehler?", generator: jg10InfoFehler }),
];
