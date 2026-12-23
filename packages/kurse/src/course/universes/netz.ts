import type { Value } from "../engine.ts";
import { gruppe, UniverseError, type Universe } from "./types.ts";

/**
 * Netzwerkzentrale: Das Programm des Kindes ist die Software eines Geräts im Netz (Switch, Router, Client, Server,
 * Empfänger, Auswertung eines Protokolls). Je Aufgabe gibt es eine `art`; Warteschlange, Tabellen und Erwartung
 * stehen im Setup, Zufallsrunden erzeugt `netzRunde` aus einer Beschreibung (`zufall`).
 *
 * Vereinfachungen (bewusst): Adressen sind IPv4 mit Netzanteil = die ersten drei Blöcke (Netz „/24“), Geräteteil =
 * der letzte Block. Ein Switch schaut hier auf die IP-Adresse; ein echter Switch nutzt die MAC-Adresse.
 */
export type NetzArt =
  | "switch"
  | "router"
  | "lernen"
  | "ausgabe"
  | "client"
  | "server"
  | "senden"
  | "empfangen"
  | "protokoll";

export interface NetzPaket {
  absender: string;
  ziel: string;
  inhalt?: string;
  /** Paketnummer (Transport) */
  nr?: number;
  /** Uhrzeit „HH:MM“ des Eintrags im Mitschnitt (Protokoll), kein Feld des Pakets selbst */
  zeit?: string;
  /** Wochentag des Eintrags, wenn das Protokoll mehrere Tage umfasst */
  tag?: string;
  verschluesselt?: boolean;
  /** Lebenszeit: Jeder Router zählt sie um 1 herunter. */
  ttl?: number;
  /** Messwerte im Paket und die mitgeschickte Summe (Prüfsumme) */
  werte?: number[];
  summe?: number;
}
export interface NetzPort {
  /** Beschriftung: Besitzer des Rechners (Switch) oder Name des Netzes (Router). */
  name: string;
  netz?: string;
  hosts?: string[];
  internet?: boolean;
}
export interface NetzSeite {
  name: string;
  text: string;
}
export interface NetzServer {
  name: string;
  ip: string;
  seiten: NetzSeite[];
}

export type NetzZufall =
  | { kind: "switch"; ports: number; pakete: number; paketeMax?: number; zielPort?: number }
  | {
      kind: "router";
      netze: number;
      pakete: number;
      paketeMax?: number;
      internet?: boolean;
      sperre?: boolean;
      /** Netze und Reihenfolge der Anschlüsse wechseln je Runde (Routingtabelle auslesen). */
      tabelle?: boolean;
      /** Pakete tragen eine TTL, manche laufen hier ab. */
      ttl?: boolean;
    }
  | { kind: "filter" }
  | { kind: "lernen"; pakete: number }
  | { kind: "adresse"; aufgabe: "zerlegen" | "gleich" }
  | {
      kind: "client";
      aufgabe: "dns" | "seite" | "eingabe" | "zweiSeiten" | "liste" | "cache" | "unbekannt";
      /** Der Zwischenspeicher wird selbst gebaut, die fertigen Blöcke dafür sind gesperrt. */
      eigenerCache?: boolean;
    }
  | { kind: "server"; dienst: "web" | "dns" | "dhcp"; anfragen: number }
  | { kind: "senden"; aufgabe: "kurz" | "teilbar" | "rest" | "wiederholen" }
  | {
      kind: "empfangen";
      aufgabe: "ordnung" | "durcheinander" | "fehlt" | "nachfordern" | "bestaetigen" | "pruefsumme" | "alles";
    }
  | {
      kind: "protokoll";
      aufgabe:
        | "zaehlen"
        | "besuche"
        | "lieblingZwei"
        | "frueh"
        | "nacht"
        | "mitlesen"
        | "verschluesselt"
        | "lieblingListe";
    };

export interface NetzSetup {
  art: NetzArt;
  /** Eingaben für read() (auch für feste Runden). */
  inputs?: Value[];
  /** Beschreibung der Zufallsrunde (`vary` erzeugt daraus eine neue Runde). */
  zufall?: NetzZufall;
  /** Erwartete Ausgabe (write). */
  erwartet?: Value[];
  // Switch, Router, lernender Switch
  ports?: NetzPort[];
  sperre?: string[];
  /** Gesperrte Ziele (Filterregel), zugleich die Eingabe des Programms */
  tracker?: string[];
  /** Pakete in der Reihenfolge ihres Eintreffens (auch Protokoll und Empfang). */
  pakete?: NetzPaket[];
  // Client
  server?: NetzServer[];
  dnsMax?: number;
  serverMax?: number;
  eigenerCache?: boolean;
  // Server
  dienst?: "web" | "dns" | "dhcp";
  /** DHCP: freie Adressen */
  frei?: string[];
  anfragen?: string[];
  tabelle?: NetzSeite[];
  unbekannt?: string;
  // Senden / Empfangen
  nachricht?: string;
  groesse?: number;
  gesamt?: number;
  verloren?: number[];
  bestaetigen?: boolean;
  /** Je Paketnummer: was bei den ersten Sendeversuchen verloren geht */
  verluste?: ("paket" | "quittung")[][];
  /** Empfang mit Prüfsumme: die heilen Werte je Paketnummer */
  originale?: number[][];
  // Protokoll
  inhaltSpalte?: boolean;
  /** Zieladressen mit Namen (nur Anzeige). */
  ziele?: { ip: string; name: string }[];
}

/** Letztes sichtbares Ereignis: Die Ansicht lässt einen Umschlag entlang `route` wandern. */
export interface NetzEreignis {
  n: number;
  route: string[];
  text: string;
  /** Beschriftung auf dem Rückweg (Antwort). */
  text2?: string;
  schlecht?: boolean;
}

export interface NetzState {
  zaehler: number;
  letzte?: NetzEreignis;
  pos: number;
  zugestellt: number;
  verworfen: number;
  gelernt: Record<string, number>;
  fehler?: { paket: number; port: number; text: string };
  queue: NetzPaket[];
  dns: Record<string, number>;
  dnsGesamt: number;
  serverGesamt: number;
  serverAnfragen: Record<string, number>;
  dnsAntwort: string;
  antwort: string;
  cache: Record<string, string>;
  beantwortet: number;
  gesendet: Record<string, string>;
  bestaetigt: number[];
  nachgefordert: number[];
  /** DHCP: Gerät → Adresse */
  vergeben: Record<string, string>;
  versuche: Record<string, number>;
  quittiert: number[];
}

export const NOT_FOUND = "404 Seite nicht gefunden";
export const DNS_UNKNOWN = "unbekannt";

// ------------------------------------------------------------------ Hilfen

const ganz = (random: () => number, min: number, max: number) =>
  min + Math.floor(random() * (max - min + 1));
const wahl = <T>(random: () => number, items: readonly T[]): T =>
  items[Math.floor(random() * items.length)];
function mischen<T>(random: () => number, items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function seededNetz(seed: number): () => number {
  let cursor = seed >>> 0;
  return () => {
    cursor = (cursor + 0x6d2b79f5) >>> 0;
    let value = Math.imul(cursor ^ (cursor >>> 15), cursor | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Teilt eine IPv4-Adresse in vier Zahlen; sonst Fehler mit Hinweis. */
function blocks(ip: Value, wer: string): number[] {
  const parts = typeof ip === "string" ? ip.split(".") : [];
  if (
    parts.length !== 4 ||
    parts.some((part) => !/^\d{1,3}$/.test(part) || Number(part) > 255)
  )
    throw new UniverseError(
      `„${String(ip)}“ ist keine IP-Adresse. ${wer} braucht vier Zahlen von 0 bis 255, durch Punkte getrennt, zum Beispiel 192.168.2.17.`,
      "ip",
    );
  return parts.map(Number);
}
export const netzanteil = (ip: Value): string =>
  blocks(ip, "Der Netzanteil").slice(0, 3).join(".");
export const geraeteteil = (ip: Value): number => blocks(ip, "Die Gerätenummer")[3];

const NAMEN = ["Mia", "Ben", "Lea", "Can", "Theo", "Esra"];
const NETZ_NAMEN = ["Büro", "Labor", "Bibliothek", "Mensa", "Aula", "Werkstatt", "Sporthalle"];
const SEITEN = ["start", "news", "wetter", "kontakt", "bilder", "termine", "speisen", "plan"];
const TEXTE = [
  "Willkommen",
  "Heute: Pizza",
  "Sonnig, 21 Grad",
  "Training um 16 Uhr",
  "Neues Foto online",
  "Bus fällt aus",
  "Elternabend am Montag",
  "Vorverkauf gestartet",
  "Hausaufgaben: Seite 42",
  "Neue Spielergebnisse",
  "Bibliothek bis 18 Uhr",
  "Fundsachen im Sekretariat",
];
const DOMAINS = [
  "www.schule.example",
  "www.wetter.example",
  "www.sport.example",
  "www.musik.example",
  "www.kino.example",
  "www.bus.example",
  "www.zeitung.example",
  "www.verein.example",
];
const NACHRICHTEN = [
  "HALLO WELT",
  "TREFFEN UM ACHT",
  "BRING DEN KUCHEN MIT",
  "WIR SIND SCHON DA",
  "KLASSENFAHRT NACH BERLIN",
  "PIZZA NACH DER SCHULE",
  "DANKE FUER DIE HILFE",
  "MATHE TEST AM FREITAG",
  "HEUTE KEIN TRAINING",
  "BIS GLEICH IM FOYER",
];
const WOERTER = ["ROUTER", "SWITCH", "SERVER", "BANANE", "KAKTUS", "MURMEL", "WINTER", "SOMMER", "GARTEN"];
const WEBSITES = [
  "Videoportal",
  "Chat-Dienst",
  "Lernplattform",
  "Nachrichtenseite",
  "Spieleportal",
  "Online-Shop",
  "Musikdienst",
];

function hostZahlen(random: () => number, n: number): number[] {
  const used = new Set<number>();
  while (used.size < n) used.add(ganz(random, 2, 250));
  return [...used];
}

export const teile = (text: string, size: number): string[] =>
  Array.from({ length: Math.ceil(text.length / size) }, (_, i) => text.slice(i * size, (i + 1) * size));

// ------------------------------------------------------------------ Runden

/** Gesperrter Absender (Adressbereich für Beispiele nach RFC 5737). */
export const SPERRE_IP = "203.0.113.66";

/** Adressen „draußen“: nur aus den drei Beispielbereichen nach RFC 5737, je Runde ohne Doppelte. */
function aussenIps(random: () => number): () => string {
  const belegt = new Set([SPERRE_IP]);
  return () => {
    let ip: string;
    do ip = `${wahl(random, ["192.0.2", "198.51.100", "203.0.113"])}.${ganz(random, 1, 254)}`;
    while (belegt.has(ip));
    belegt.add(ip);
    return ip;
  };
}

/** Feste Einrichtung des Switches: Wer wo hängt, ändert sich nicht, nur die Pakete wechseln. */
const SWITCH_RECHNER = [
  { name: "Mia", n: 11 },
  { name: "Ben", n: 20 },
  { name: "Lea", n: 35 },
  { name: "Can", n: 42 },
];
/** Feste Einrichtung des Routers (außer bei `tabelle`): Netze, Namen und ein paar Beispielrechner. */
const ROUTER_NETZE = [
  { n: 1, name: "Büro", hosts: [10, 24, 57] },
  { n: 2, name: "Labor", hosts: [11, 31, 90] },
  { n: 3, name: "Bibliothek", hosts: [15, 42, 77] },
  { n: 4, name: "Mensa", hosts: [12, 60, 88] },
];

function switchRunde(z: Extract<NetzZufall, { kind: "switch" }>, random: () => number): NetzSetup {
  const rechner = SWITCH_RECHNER.slice(0, z.ports);
  const ips = rechner.map((r) => `192.168.1.${r.n}`);
  const ports: NetzPort[] = rechner.map((r, i) => ({ name: r.name, hosts: [ips[i]] }));
  const pakete: NetzPaket[] = [];
  const anzahl = z.paketeMax ? ganz(random, z.pakete, z.paketeMax) : z.pakete;
  for (let i = 0; i < anzahl; i++) {
    const ziel = z.zielPort ? z.zielPort - 1 : ganz(random, 0, z.ports - 1);
    let von = ganz(random, 0, z.ports - 1);
    if (von === ziel) von = (von + 1) % z.ports;
    pakete.push({ absender: ips[von], ziel: ips[ziel], inhalt: wahl(random, TEXTE) });
  }
  return { art: "switch", zufall: z, ports, pakete };
}

function routerRunde(z: Extract<NetzZufall, { kind: "router" }>, random: () => number): NetzSetup {
  let netze = ROUTER_NETZE.slice(0, z.netze);
  if (z.tabelle) {
    const nummern = mischen(random, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 30]).slice(0, z.netze);
    const namen = mischen(random, NETZ_NAMEN);
    netze = nummern.map((n, i) => ({ n, name: namen[i], hosts: hostZahlen(random, 3).sort((a, b) => a - b) }));
  }
  const ports: NetzPort[] = netze.map((net) => ({
    name: net.name,
    netz: `192.168.${net.n}`,
    hosts: net.hosts.map((h) => `192.168.${net.n}.${h}`),
  }));
  if (z.internet) ports.push({ name: "Internet", internet: true });
  const bad = z.sperre ? SPERRE_IP : undefined;
  const aussenIp = aussenIps(random);
  const anzahl = z.paketeMax ? ganz(random, z.pakete, z.paketeMax) : z.pakete;
  const lan = ports.map((_, i) => i).filter((i) => !ports[i].internet);
  // Zielanschlüsse: jeder mindestens einmal, der Rest zufällig.
  const ziele = mischen(random, [
    ...ports.map((_, i) => i),
    ...Array.from({ length: Math.max(0, anzahl - ports.length) }, () => ganz(random, 0, ports.length - 1)),
  ]).slice(0, anzahl);
  const schlecht = new Set<number>();
  if (bad) {
    const n = Math.max(2, Math.min(anzahl - 2, Math.round(anzahl * 0.35)));
    for (const i of mischen(random, ziele.map((_, i) => i)).slice(0, n)) schlecht.add(i);
  }
  const pakete = ziele.map((anschluss, i): NetzPaket => {
    let ziel = anschluss;
    if (schlecht.has(i) && ports[ziel].internet) ziel = wahl(random, lan);
    const port = ports[ziel];
    const ip = port.internet
      ? aussenIp()
      : random() < 0.6
        ? wahl(random, port.hosts!)
        : `${port.netz}.${ganz(random, 2, 250)}`;
    let absender: string;
    if (schlecht.has(i)) absender = bad!;
    else if (port.internet || random() < 0.3) {
      const other = wahl(random, lan.filter((j) => j !== ziel));
      absender = wahl(random, ports[other].hosts!);
    } else absender = aussenIp();
    return { absender, ziel: ip, inhalt: wahl(random, TEXTE) };
  });
  if (z.ttl) {
    // Mindestens zwei Pakete laufen hier ab, mindestens eins hat gerade noch TTL 2.
    const reihe = mischen(random, pakete.map((_, i) => i));
    const ab = Math.max(2, Math.round(pakete.length * 0.35));
    reihe.forEach((i, k) => (pakete[i].ttl = k < ab ? 1 : k === ab ? 2 : ganz(random, 3, 64)));
  }
  return { art: "router", zufall: z, ports, pakete, ...(bad ? { sperre: [bad] } : {}) };
}

/** Filterregel: Pakete aus dem eigenen WLAN ins Internet, manche an Adressen auf der Tracker-Liste. */
function filterRunde(z: Extract<NetzZufall, { kind: "filter" }>, random: () => number): NetzSetup {
  const aussenIp = aussenIps(random);
  const tracker = Array.from({ length: ganz(random, 3, 4) }, aussenIp);
  const andere = Array.from({ length: 4 }, aussenIp);
  const genutzt = tracker.slice(0, tracker.length - 1);
  const ziele = mischen(random, [
    ...genutzt,
    ...Array.from({ length: ganz(random, 0, 2) }, () => wahl(random, genutzt)),
    ...andere.slice(0, ganz(random, 3, 4)),
  ]);
  const pakete = ziele.map(
    (ziel): NetzPaket => ({ absender: `192.168.1.${ganz(random, 10, 60)}`, ziel, inhalt: "Anfrage" }),
  );
  const liste = mischen(random, tracker);
  return {
    art: "router",
    zufall: z,
    ports: [{ name: "Internet", internet: true }],
    pakete,
    tracker: liste,
    inputs: [liste],
  };
}

function lernenRunde(z: Extract<NetzZufall, { kind: "lernen" }>, random: () => number): NetzSetup {
  const netz = `192.168.${ganz(random, 1, 9)}`;
  const namen = mischen(random, NAMEN).slice(0, 4);
  const ips = hostZahlen(random, 4).map((n) => `${netz}.${n}`);
  const ports: NetzPort[] = ips.map((ip, i) => ({ name: namen[i], hosts: [ip] }));
  for (let versuch = 0; versuch < 500; versuch++) {
    const pakete: NetzPaket[] = [];
    const bekannt = new Set<number>();
    let fluten = 0;
    let gezielt = 0;
    for (let i = 0; i < z.pakete; i++) {
      let von = ganz(random, 0, 3);
      let ziel = ganz(random, 0, 3);
      // Das zweite Paket antwortet dem ersten, damit der Switch schon etwas gelernt hat.
      if (i === 1) {
        von = ips.indexOf(pakete[0].ziel);
        ziel = ips.indexOf(pakete[0].absender);
      }
      if (von === ziel) ziel = (ziel + 1) % 4;
      if (bekannt.has(ziel)) gezielt++;
      else fluten++;
      bekannt.add(von);
      pakete.push({ absender: ips[von], ziel: ips[ziel], inhalt: wahl(random, TEXTE) });
    }
    if (fluten >= 2 && gezielt >= 2) return { art: "lernen", zufall: z, ports, pakete };
  }
  throw new Error("Keine passende Runde für den lernenden Switch.");
}

function adresseRunde(z: Extract<NetzZufall, { kind: "adresse" }>, random: () => number): NetzSetup {
  // Nur 192.168.x.y: Für diese Adressen gilt die Drei-Blöcke-Regel (Netz „/24“) wirklich.
  const ip = (): string => `192.168.${ganz(random, 0, 20)}.${ganz(random, 1, 254)}`;
  if (z.aufgabe === "zerlegen") {
    const adresse = ip();
    return { art: "ausgabe", zufall: z, inputs: [adresse], erwartet: [netzanteil(adresse), geraeteteil(adresse)] };
  }
  const a = ip();
  let b: string;
  if (random() < 0.5) {
    const hostB = ganz(random, 1, 254);
    b = `${netzanteil(a)}.${hostB === geraeteteil(a) ? (hostB % 254) + 1 : hostB}`;
  } else {
    do b = ip();
    while (netzanteil(b) === netzanteil(a));
  }
  return {
    art: "ausgabe",
    zufall: z,
    inputs: [a, b],
    erwartet: [netzanteil(a) === netzanteil(b) ? "Switch" : "Router"],
  };
}

function baueServer(random: () => number, aussenIp: () => string, name: string, seiten: string[]): NetzServer {
  const texte = mischen(random, TEXTE);
  return { name, ip: aussenIp(), seiten: seiten.map((s, i) => ({ name: s, text: texte[i] })) };
}

function clientRunde(z: Extract<NetzZufall, { kind: "client" }>, random: () => number): NetzSetup {
  const seiteVon = (s: NetzServer, name: string) => s.seiten.find((x) => x.name === name)!.text;
  const domains = mischen(random, DOMAINS);
  const basis = { art: "client" as const, zufall: z, ...(z.eigenerCache ? { eigenerCache: true } : {}) };
  const aussenIp = aussenIps(random);
  switch (z.aufgabe) {
    case "dns": {
      const s = baueServer(random, aussenIp, "www.schule.example", ["start", "plan", "kontakt"]);
      return { ...basis, server: [s], erwartet: [s.ip], dnsMax: 1, serverMax: 0 };
    }
    case "seite": {
      const s = baueServer(random, aussenIp, "www.schule.example", ["start", "plan", "kontakt"]);
      return { ...basis, server: [s], erwartet: [seiteVon(s, "start")], dnsMax: 1, serverMax: 1 };
    }
    case "eingabe": {
      const s = baueServer(random, aussenIp, domains[0], mischen(random, SEITEN).slice(0, 3));
      const seite = wahl(random, s.seiten.map((x) => x.name));
      return {
        ...basis,
        server: [s],
        inputs: [s.name, seite],
        erwartet: [seiteVon(s, seite)],
        dnsMax: 1,
        serverMax: 1,
      };
    }
    case "zweiSeiten": {
      const namen = mischen(random, SEITEN);
      const a = baueServer(random, aussenIp, domains[0], namen.slice(0, 3));
      const b = baueServer(random, aussenIp, domains[1], namen.slice(3, 6));
      const [erste, dritte] = mischen(random, a.seiten.map((x) => x.name));
      const zweite = wahl(random, b.seiten.map((x) => x.name));
      return {
        ...basis,
        server: [a, b],
        inputs: [a.name, b.name, erste, zweite, dritte],
        erwartet: [seiteVon(a, erste), seiteVon(b, zweite), seiteVon(a, dritte)],
        dnsMax: 2,
        serverMax: 3,
      };
    }
    case "liste": {
      const s = baueServer(random, aussenIp, domains[0], mischen(random, SEITEN).slice(0, 5));
      const liste = mischen(random, s.seiten.map((x) => x.name)).slice(0, ganz(random, 3, 5));
      return {
        ...basis,
        server: [s],
        inputs: [s.name, liste],
        erwartet: liste.map((x) => seiteVon(s, x)),
        dnsMax: 1,
        serverMax: liste.length,
      };
    }
    case "cache": {
      const s = baueServer(random, aussenIp, domains[0], mischen(random, SEITEN).slice(0, 3));
      const nutzen = s.seiten.slice(0, ganz(random, 2, 3)).map((x) => x.name);
      let liste: string[];
      do liste = Array.from({ length: ganz(random, 5, 7) }, () => wahl(random, nutzen));
      while (new Set(liste).size < nutzen.length);
      return {
        ...basis,
        server: [s],
        inputs: [s.name, liste],
        erwartet: liste.map((x) => seiteVon(s, x)),
        dnsMax: 1,
        serverMax: nutzen.length,
      };
    }
    case "unbekannt": {
      const server = domains.slice(0, 3).map((d) => baueServer(random, aussenIp, d, ["start"]));
      const unbekannt = mischen(random, server)
        .slice(0, ganz(random, 1, 2))
        // Tippfehler: ein Buchstabe zu viel.
        .map((s) => s.name.replace(/(.)\.example$/, "$1$1.example"));
      const namen = mischen(random, [...server.map((s) => s.name), ...unbekannt]);
      const erwartet = namen.map((n) => {
        const s = server.find((x) => x.name === n);
        return s ? seiteVon(s, "start") : DNS_UNKNOWN;
      });
      return { ...basis, server, inputs: [namen], erwartet, dnsMax: namen.length, serverMax: server.length };
    }
  }
}

function dhcpRunde(z: Extract<NetzZufall, { kind: "server" }>, random: () => number): NetzSetup {
  const arten = mischen(random, ["Laptop", "Tablet", "Handy", "Drucker", "Beamer", "Konsole"]);
  const geraete = arten.slice(0, 4).map((art) => `${art}-${ganz(random, 10, 99)}`);
  const anfragen = mischen(random, [
    ...geraete,
    ...Array.from({ length: z.anfragen - geraete.length }, () => wahl(random, geraete)),
  ]);
  const frei = mischen(random, hostZahlen(random, 6)).map((n) => `192.168.1.${n}`);
  return { art: "server", zufall: z, dienst: "dhcp", anfragen, frei, inputs: [frei], tabelle: [] };
}

function serverRunde(z: Extract<NetzZufall, { kind: "server" }>, random: () => number): NetzSetup {
  if (z.dienst === "dhcp") return dhcpRunde(z, random);
  const aussenIp = aussenIps(random);
  const web = z.dienst === "web";
  const unbekannt = web ? NOT_FOUND : DNS_UNKNOWN;
  const gemischt = mischen(random, web ? SEITEN : DOMAINS);
  const texte = mischen(random, TEXTE);
  const tabelle: NetzSeite[] = gemischt
    .slice(0, 4)
    .map((name, i) => ({ name, text: web ? texte[i] : aussenIp() }));
  const fremd = gemischt.slice(4, 6);
  const fehlt = ganz(random, 1, 2);
  let anfragen: string[];
  do {
    anfragen = mischen(
      random,
      Array.from({ length: z.anfragen }, (_, i) =>
        i < fehlt ? wahl(random, fremd) : wahl(random, tabelle.map((t) => t.name)),
      ),
    );
  } while (new Set(anfragen.filter((a) => tabelle.some((t) => t.name === a))).size < 2);
  return {
    art: "server",
    zufall: z,
    dienst: z.dienst,
    tabelle,
    unbekannt,
    anfragen,
    erwartet: anfragen.map((a) => tabelle.find((t) => t.name === a)?.text ?? unbekannt),
  };
}

function sendenRunde(z: Extract<NetzZufall, { kind: "senden" }>, random: () => number): NetzSetup {
  if (z.aufgabe === "kurz") {
    const wort = wahl(random, WOERTER);
    return { art: "senden", zufall: z, inputs: [wort], nachricht: wort, groesse: 3 };
  }
  if (z.aufgabe === "teilbar") {
    const kandidaten = NACHRICHTEN.filter((n) => [2, 3, 4, 5].some((g) => n.length % g === 0));
    const nachricht = wahl(random, kandidaten);
    const groesse = wahl(random, [2, 3, 4, 5].filter((g) => nachricht.length % g === 0));
    return { art: "senden", zufall: z, inputs: [nachricht, groesse], nachricht, groesse };
  }
  if (z.aufgabe === "wiederholen") {
    const groesse = 4;
    const nachricht = wahl(random, NACHRICHTEN.filter((n) => teile(n, groesse).length <= 5));
    const stuecke = teile(nachricht, groesse);
    // Ein Paket kommt sofort durch, eins erst nach mindestens drei Verlusten.
    const zahlen = mischen(random, [0, ganz(random, 3, 4), ...stuecke.slice(2).map(() => ganz(random, 0, 2))]);
    const verluste = zahlen.map((n) =>
      Array.from({ length: n }, (): "paket" | "quittung" => wahl(random, ["paket", "quittung"])),
    );
    return { art: "senden", zufall: z, inputs: [stuecke], nachricht, groesse, verluste };
  }
  const nachricht = wahl(random, NACHRICHTEN);
  const groesse = wahl(random, [3, 4, 5, 6].filter((g) => nachricht.length % g !== 0));
  return { art: "senden", zufall: z, inputs: [nachricht, groesse], nachricht, groesse };
}

const summeVon = (werte: number[]) => werte.reduce((a, b) => a + b, 0);

function pruefsummenRunde(z: Extract<NetzZufall, { kind: "empfangen" }>, random: () => number): NetzSetup {
  const gesamt = ganz(random, 5, 7);
  const originale = Array.from({ length: gesamt }, () =>
    Array.from({ length: ganz(random, 3, 5) }, () => ganz(random, 1, 9)),
  );
  const kaputt = new Set(mischen(random, originale.map((_, i) => i)).slice(0, ganz(random, 1, 3)));
  const pakete = originale.map((original, i): NetzPaket => {
    const werte = [...original];
    if (kaputt.has(i)) {
      const stelle = ganz(random, 0, werte.length - 1);
      werte[stelle] = (werte[stelle] % 9) + 1;
    }
    return { absender: "10.0.0.2", ziel: "10.0.0.9", nr: i + 1, werte, summe: summeVon(original) };
  });
  return {
    art: "empfangen",
    zufall: z,
    gesamt,
    originale,
    pakete: mischen(random, pakete),
    bestaetigen: true,
  };
}

function empfangenRunde(z: Extract<NetzZufall, { kind: "empfangen" }>, random: () => number): NetzSetup {
  if (z.aufgabe === "pruefsumme") return pruefsummenRunde(z, random);
  const groesse = wahl(random, [3, 4]);
  const kandidaten = NACHRICHTEN.filter((n) => teile(n, groesse).length >= 4 && teile(n, groesse).length <= 8);
  const nachricht = wahl(random, kandidaten);
  const stuecke = teile(nachricht, groesse);
  const alle = stuecke.map((inhalt, i): NetzPaket => ({ absender: "10.0.0.2", ziel: "10.0.0.9", nr: i + 1, inhalt }));
  const verlorenAnzahl = z.aufgabe === "fehlt" || z.aufgabe === "nachfordern" ? 1 : z.aufgabe === "alles" ? 2 : 0;
  const verloren = mischen(random, alle.map((p) => p.nr!))
    .slice(0, verlorenAnzahl)
    .sort((a, b) => a - b);
  let ankunft = alle.filter((p) => !verloren.includes(p.nr!));
  if (z.aufgabe !== "ordnung") {
    const vorher = ankunft;
    do ankunft = mischen(random, vorher);
    while (ankunft.every((p, i) => p === vorher[i]));
  }
  if (z.aufgabe === "bestaetigen" || z.aufgabe === "alles") {
    const doppelt = mischen(random, ankunft).slice(0, z.aufgabe === "alles" ? 2 : ganz(random, 1, 2));
    for (const p of doppelt) ankunft.splice(ganz(random, 1, ankunft.length), 0, { ...p });
  }
  return {
    art: "empfangen",
    zufall: z,
    nachricht,
    groesse,
    gesamt: stuecke.length,
    verloren,
    pakete: ankunft,
    bestaetigen: z.aufgabe === "bestaetigen" || z.aufgabe === "alles",
    erwartet: z.aufgabe === "fehlt" ? [verloren[0]] : [nachricht],
  };
}

/** Uhrzeiten zu den Stunden, aufsteigend wie in einem echten Protokoll. */
const uhrzeiten = (stunden: number[], random: () => number): string[] =>
  stunden.map((h) => `${String(h).padStart(2, "0")}:${String(ganz(random, 0, 59)).padStart(2, "0")}`).sort();
const zufallsZeiten = (random: () => number, n: number, von = 7, bis = 21) =>
  uhrzeiten(Array.from({ length: n }, () => ganz(random, von, bis)), random);

function protokollRunde(z: Extract<NetzZufall, { kind: "protokoll" }>, random: () => number): NetzSetup {
  const geraet = `192.168.2.${ganz(random, 10, 60)}`;
  const seiten = mischen(random, WEBSITES).slice(0, 5);
  // Beispieladressen: 198.51.100.0/24 und 203.0.113.0/24 sind nicht privat, sondern nach RFC 5737 für Beispiele und Dokumentation reserviert (im echten Internet nicht vergeben).
  const endungen = hostZahlen(random, seiten.length);
  const ziele = seiten.map((name, i) => ({ ip: `${i < 3 ? "198.51.100" : "203.0.113"}.${endungen[i]}`, name }));
  const rec = (ziel: string, zeit: string, absender = geraet): NetzPaket => ({
    absender,
    ziel,
    zeit,
    inhalt: "Anfrage",
    verschluesselt: true,
  });
  const basis = { art: "protokoll" as const, zufall: z, ziele, inhaltSpalte: false };
  switch (z.aufgabe) {
    case "zaehlen": {
      const zeiten = zufallsZeiten(random, ganz(random, 8, 14));
      return {
        ...basis,
        pakete: zeiten.map((zeit) => rec(wahl(random, ziele).ip, zeit)),
        erwartet: [zeiten.length],
      };
    }
    case "besuche": {
      const zeiten = zufallsZeiten(random, ganz(random, 10, 16));
      const pakete = zeiten.map((zeit) => rec(wahl(random, ziele.slice(0, 3)).ip, zeit));
      const gesucht = wahl(random, ziele.slice(0, 3)).ip;
      return { ...basis, inputs: [gesucht], pakete, erwartet: [pakete.filter((p) => p.ziel === gesucht).length] };
    }
    case "lieblingZwei": {
      const [a, b] = ziele;
      const mehr = ganz(random, 5, 8);
      const weniger = ganz(random, 2, mehr - 2);
      const siegerA = random() < 0.5;
      const reihe = mischen(random, [
        ...Array<string>(siegerA ? mehr : weniger).fill(a.ip),
        ...Array<string>(siegerA ? weniger : mehr).fill(b.ip),
        ...Array<string>(ganz(random, 1, 3)).fill(ziele[2].ip),
      ]);
      const zeiten = zufallsZeiten(random, reihe.length);
      return {
        ...basis,
        inputs: [a.ip, b.ip],
        pakete: reihe.map((ip, i) => rec(ip, zeiten[i])),
        erwartet: [siegerA ? a.ip : b.ip],
      };
    }
    case "frueh": {
      // Extremwerte wechseln weit, dicht daneben liegen weitere Einträge: Feste Schwellen treffen nicht.
      const frueh = ganz(random, 4, 11);
      const spaet = ganz(random, 15, 23);
      const tagFrueh = ganz(random, 0, 2);
      const tagSpaet = ganz(random, 0, 1);
      const pakete = ["Mo", "Di", "Mi"].flatMap((tag, t) => {
        const stunden = [frueh + ganz(random, 1, 2), spaet - ganz(random, 1, 2), ganz(random, frueh + 1, spaet - 1)];
        if (t === 2) stunden.push(frueh + 1, spaet - 1);
        if (t === tagFrueh) stunden.push(frueh);
        if (t === tagSpaet) stunden.push(spaet);
        const innen = stunden.map((h) => (h === frueh || h === spaet ? h : Math.min(spaet - 1, Math.max(frueh + 1, h))));
        return uhrzeiten(innen, random).map((zeit) => ({ ...rec(wahl(random, ziele).ip, zeit), tag }));
      });
      return { ...basis, pakete, erwartet: [frueh, spaet] };
    }
    case "nacht": {
      const hours = [
        ...Array.from({ length: ganz(random, 3, 7) }, () => wahl(random, [22, 23, 0, 1, 2, 3, 4, 5])),
        ...Array.from({ length: ganz(random, 6, 10) }, () => ganz(random, 6, 21)),
      ];
      return {
        ...basis,
        pakete: uhrzeiten(hours, random).map((zeit) => rec(wahl(random, ziele).ip, zeit)),
        erwartet: [hours.filter((h) => h >= 22 || h < 6).length],
      };
    }
    case "mitlesen":
    case "verschluesselt": {
      const login = ziele[0].ip;
      const verschl = z.aufgabe === "verschluesselt";
      const geheim = mischen(random, ["Passwort: sonne42", "Passwort: blau77", "Passwort: tiger9", "Passwort: mond21"]);
      const normal = ["Seite laden", "Bild laden", "Suche: Wetter", "Seite laden"];
      const anmeldungen = geheim.slice(0, ganz(random, 2, 3)).map((inhalt) => ({ ziel: login, inhalt }));
      const sonstige = Array.from({ length: ganz(random, 4, 6) }, () => ({
        ziel: wahl(random, ziele.slice(1, 4)).ip,
        inhalt: wahl(random, normal),
      }));
      // Beim Mitlesen zählt Ziel und Inhalt: auch harmlose Pakete an den Login-Server, fremde Logins anderswo.
      if (!verschl)
        sonstige.push(
          { ziel: login, inhalt: wahl(random, normal) },
          { ziel: login, inhalt: wahl(random, normal) },
          { ziel: ziele[1].ip, inhalt: geheim[3] },
        );
      const eintraege = mischen(random, [...anmeldungen, ...sonstige]);
      const zeiten = zufallsZeiten(random, eintraege.length);
      // Mit Verschlüsselung: Logins sind geschützt, ein Teil der übrigen Seiten ist noch ohne https (lesbar).
      // Die beiden gesuchten Zahlen sind nie gleich, sonst fiele Vertauschen nicht auf.
      const offeneZahl = wahl(random, [2, 3, 4].filter((n) => n !== anmeldungen.length));
      const offen = new Set(
        mischen(random, eintraege.map((e, i) => (e.ziel === login ? -1 : i)).filter((i) => i >= 0)).slice(0, offeneZahl),
      );
      const pakete = eintraege.map(
        (e, i): NetzPaket => ({
          absender: geraet,
          ziel: e.ziel,
          zeit: zeiten[i],
          inhalt: e.inhalt,
          verschluesselt: verschl && !offen.has(i),
        }),
      );
      const treffer = pakete.filter((p) => p.ziel === login);
      return {
        ...basis,
        inhaltSpalte: true,
        inputs: [login],
        pakete,
        erwartet: verschl
          ? [pakete.filter((p) => !p.verschluesselt).length, treffer.length]
          : treffer.filter((p) => p.inhalt!.startsWith("Passwort:")).map((p) => `Warnung: ${p.zeit}`),
      };
    }
    case "lieblingListe": {
      const gewicht = mischen(random, [9, 6, 5, 4, 3]).slice(0, ganz(random, 3, 5));
      const reihe = mischen(
        random,
        gewicht.flatMap((g, i) => Array<string>(g).fill(ziele[i].ip)),
      );
      const zeiten = zufallsZeiten(random, reihe.length);
      return {
        ...basis,
        pakete: reihe.map((ip, i) => rec(ip, zeiten[i])),
        erwartet: [ziele[gewicht.indexOf(Math.max(...gewicht))].ip],
      };
    }
  }
}

export function netzRunde(z: NetzZufall, random: () => number): NetzSetup {
  switch (z.kind) {
    case "switch":
      return switchRunde(z, random);
    case "router":
      return routerRunde(z, random);
    case "filter":
      return filterRunde(z, random);
    case "lernen":
      return lernenRunde(z, random);
    case "adresse":
      return adresseRunde(z, random);
    case "client":
      return clientRunde(z, random);
    case "server":
      return serverRunde(z, random);
    case "senden":
      return sendenRunde(z, random);
    case "empfangen":
      return empfangenRunde(z, random);
    case "protokoll":
      return protokollRunde(z, random);
  }
}

/** Feste Runde aus einem Seed (die Lernrunden erzeugt `vary` später neu). */
export const netzSeed = (z: NetzZufall, seed: number): NetzSetup => netzRunde(z, seededNetz(seed));

// ------------------------------------------------------------------ Regeln

type Soll =
  | { aktion: "port"; port: number }
  | { aktion: "verwerfen"; grund: string }
  | { aktion: "fluten" };

/** Was ein richtig arbeitendes Gerät mit dem Paket tut. */
function sollMit(setup: NetzSetup, paket: NetzPaket, state: NetzState): Soll {
  if (setup.sperre?.includes(paket.absender))
    return { aktion: "verwerfen", grund: `Der Absender ${paket.absender} steht auf der Sperrliste.` };
  if (setup.tracker?.includes(paket.ziel))
    return { aktion: "verwerfen", grund: `Das Ziel ${paket.ziel} steht auf der Tracker-Liste.` };
  if (paket.ttl !== undefined && paket.ttl <= 1)
    return { aktion: "verwerfen", grund: "Seine TTL ist 1. Beim Herunterzählen wird daraus 0, hier ist Endstation." };
  const ports = setup.ports ?? [];
  if (setup.art === "lernen") {
    const port = state.gelernt[paket.ziel];
    return port ? { aktion: "port", port } : { aktion: "fluten" };
  }
  const direkt = ports.findIndex((p) => p.hosts?.includes(paket.ziel) && !p.netz);
  if (direkt >= 0) return { aktion: "port", port: direkt + 1 };
  const netz = netzanteil(paket.ziel);
  const im = ports.findIndex((p) => p.netz === netz);
  if (im >= 0) return { aktion: "port", port: im + 1 };
  const internet = ports.findIndex((p) => p.internet);
  if (internet >= 0) return { aktion: "port", port: internet + 1 };
  return { aktion: "verwerfen", grund: "Für dieses Ziel gibt es keinen Anschluss." };
}

/** Anschluss, an dem der Rechner mit dieser Adresse wirklich hängt (Wahrheit der Welt). */
const portVon = (setup: NetzSetup, ip: string) =>
  (setup.ports ?? []).findIndex((p) => p.hosts?.includes(ip)) + 1;

const beschreibe = (setup: NetzSetup, port: number): string => {
  const p = setup.ports?.[port - 1];
  if (!p) return `Anschluss ${port}`;
  if (p.internet) return `Anschluss ${port} (Internet)`;
  if (p.netz) return `Anschluss ${port} (Netz ${p.netz})`;
  return `Anschluss ${port} (${p.name}, ${p.hosts?.[0] ?? ""})`;
};

const paketName = (state: NetzState, i: number) => `Paket ${i + 1} von ${state.queue.length}`;

/** `weg`: Was das Paket erledigt hat; gesetzt, wenn jemand danach noch nach ihm fragt. */
function aktuell(state: NetzState, weg?: string): { paket: NetzPaket; index: number } {
  const paket = state.queue[state.pos];
  if (!paket && weg && state.pos > 0)
    throw new UniverseError(
      `Das Paket ist schon weg. Nach ${weg} meint „Ziel des Pakets“ das nächste. Merke dir das Ziel in einer Variablen oder nutze „wenn … sonst“.`,
      "kein_paket",
    );
  if (!paket)
    throw new UniverseError(
      "Es wartet kein Paket mehr. Frage vorher mit „Wartet ein Paket?“ nach, ob noch eins da ist.",
      "kein_paket",
    );
  return { paket, index: state.pos };
}

/** Wie oft in Folge nach Wartendem gefragt wurde, ohne dass etwas passiert ist (nicht Teil des Zustands). */
const nachfragen = new WeakMap<NetzState, { stand: string; n: number }>();
const NACHFRAGEN_MAX = 40;

function haengt(state: NetzState, meldung: string) {
  const stand = `${state.pos}/${state.queue.length}`;
  const merker = nachfragen.get(state);
  const n = merker?.stand === stand ? merker.n + 1 : 1;
  nachfragen.set(state, { stand, n });
  if (n > NACHFRAGEN_MAX) throw new UniverseError(meldung, "haengt");
}

function ereignis(state: NetzState, route: string[], text: string, extra: Partial<NetzEreignis> = {}) {
  state.zaehler++;
  state.letzte = { n: state.zaehler, route, text, ...extra };
}

/** Paket abgearbeitet: Das nächste rückt vor, der Switch lernt den Absender. */
function weiterRuecken(state: NetzState, setup: NetzSetup, paket: NetzPaket) {
  if (setup.art === "lernen") state.gelernt[paket.absender] = portVon(setup, paket.absender);
  state.pos++;
}

function fehlerRoute(state: NetzState, index: number, port: number, text: string): never {
  state.fehler = { paket: index + 1, port, text };
  ereignis(state, ["eingang", "geraet", port > 0 ? `p${port}` : "papierkorb"], state.queue[index].ziel, { schlecht: true });
  throw new UniverseError(text, "falsch_geleitet");
}

function sollText(setup: NetzSetup, s: Soll, paket: NetzPaket): string {
  if (s.aktion === "verwerfen") return s.grund;
  if (s.aktion === "fluten")
    return `Der Switch kennt ${paket.ziel} noch nicht. Dann schickt er das Paket an alle anderen Anschlüsse.`;
  const p = setup.ports![s.port - 1];
  return p.netz
    ? `${paket.ziel} liegt im Netz ${netzanteil(paket.ziel)}, das hängt an Anschluss ${s.port}.`
    : p.internet
      ? `${paket.ziel} gehört zu keinem Netz an den anderen Anschlüssen, also geht es ins Internet (Anschluss ${s.port}).`
      : `${paket.ziel} hängt an Anschluss ${s.port} (${p.name}).`;
}

function weiterleiten(state: NetzState, setup: NetzSetup, port: number): string {
  const { paket, index } = aktuell(state, "dem Weiterleiten");
  const n = setup.ports?.length ?? 0;
  if (!Number.isInteger(port) || port < 1 || port > n)
    throw new UniverseError(
      `Anschluss ${String(port)} gibt es nicht. Dieses Gerät hat die Anschlüsse 1 bis ${n}.`,
      "anschluss",
    );
  const s = sollMit(setup, paket, state);
  const wer = `${paketName(state, index)} (von ${paket.absender} an ${paket.ziel})`;
  if (s.aktion !== "port" || s.port !== port)
    fehlerRoute(
      state,
      index,
      port,
      s.aktion === "verwerfen"
        ? `${wer} ging an ${beschreibe(setup, port)}. ${s.grund} Solche Pakete wirfst du weg.`
        : `${wer} ging an ${beschreibe(setup, port)}. Dort kommt es nicht an. ${sollText(setup, s, paket)}`,
    );
  ereignis(state, ["eingang", "geraet", `p${port}`], paket.ziel);
  state.zugestellt++;
  weiterRuecken(state, setup, paket);
  return `Paket an ${paket.ziel} geht an Anschluss ${port}.`;
}

function verwerfen(state: NetzState, setup: NetzSetup): string {
  const { paket, index } = aktuell(state, "dem Verwerfen");
  const s = sollMit(setup, paket, state);
  if (s.aktion !== "verwerfen")
    fehlerRoute(
      state,
      index,
      0,
      `${paketName(state, index)} (von ${paket.absender} an ${paket.ziel}) hast du verworfen. Dieses Paket musst du weiterleiten. Verwerfen darfst du es nicht. ${sollText(setup, s, paket)}`,
    );
  ereignis(state, ["eingang", "geraet", "papierkorb"], paket.ziel);
  state.verworfen++;
  weiterRuecken(state, setup, paket);
  return `Paket von ${paket.absender} wurde verworfen.`;
}

function fluten(state: NetzState, setup: NetzSetup): string {
  const { paket, index } = aktuell(state);
  const s = sollMit(setup, paket, state);
  if (s.aktion !== "fluten")
    fehlerRoute(
      state,
      index,
      0,
      `${paketName(state, index)} (von ${paket.absender} an ${paket.ziel}) ging an alle Anschlüsse. ${paket.ziel} ist dem Switch aber schon bekannt: Er hängt an Anschluss ${state.gelernt[paket.ziel]}. Schicke das Paket nur dorthin.`,
    );
  ereignis(state, ["eingang", "geraet", "alle"], paket.ziel);
  state.zugestellt++;
  weiterRuecken(state, setup, paket);
  return `Paket an ${paket.ziel} geht an alle anderen Anschlüsse.`;
}

// ------------------------------------------------------------------ Client und Server

function frage(state: NetzState, setup: NetzSetup, name: Value): string {
  if (typeof name !== "string" || !name)
    throw new UniverseError("Der DNS-Server braucht einen Namen als Text, zum Beispiel „www.schule.example“.", "name");
  state.dns[name] = (state.dns[name] ?? 0) + 1;
  state.dnsGesamt++;
  const treffer = setup.server?.find((s) => s.name === name);
  state.dnsAntwort = treffer ? treffer.ip : DNS_UNKNOWN;
  ereignis(state, ["client", "dns", "client"], `Adresse von ${name}?`, { text2: state.dnsAntwort });
  return treffer ? `Der DNS-Server kennt ${name}: ${treffer.ip}.` : `Der DNS-Server kennt ${name} nicht.`;
}

function anfrage(state: NetzState, setup: NetzSetup, ip: Value, seite: Value): string {
  if (typeof ip !== "string" || typeof seite !== "string")
    throw new UniverseError("Eine Anfrage braucht die Adresse des Servers und den Namen der Seite, beides als Text.", "typ");
  const index = (setup.server ?? []).findIndex((s) => s.ip === ip);
  if (index < 0)
    throw new UniverseError(
      ip === DNS_UNKNOWN
        ? "Der DNS-Server kennt den Namen nicht, also gibt es keine Adresse. Prüfe die Antwort des DNS-Servers, bevor du den Server anfragst."
        : `Unter der Adresse ${ip} antwortet kein Server. Hast du die Adresse vom DNS-Server geholt?`,
      "kein_server",
    );
  const server = setup.server![index];
  state.serverGesamt++;
  const schluessel = `${ip}/${seite}`;
  state.serverAnfragen[schluessel] = (state.serverAnfragen[schluessel] ?? 0) + 1;
  const eintrag = server.seiten.find((s) => s.name === seite);
  state.antwort = eintrag ? eintrag.text : NOT_FOUND;
  ereignis(state, ["client", `s${index}`, "client"], `Seite „${seite}“, bitte`, { text2: state.antwort });
  return `${server.name} antwortet auf „${seite}“.`;
}

const keineAnfrage = (state: NetzState) =>
  new UniverseError(
    state.pos > 0
      ? "Die Anfrage ist schon beantwortet. Nach „Antwort senden“ meint „Gefragt wird nach“ die nächste. Merke dir die Frage in einer Variablen oder nutze „wenn … sonst“."
      : "Es wartet keine Anfrage mehr. Frage vorher mit „Wartet eine Anfrage?“ nach.",
    "keine_anfrage",
  );

function vergeben(state: NetzState, setup: NetzSetup, geraet: string, text: Value): string {
  const wer = `Anfrage ${state.pos + 1} von ${setup.anfragen!.length}: ${geraet}`;
  const hatte = state.vergeben[geraet];
  const andere = Object.keys(state.vergeben).find((name) => state.vergeben[name] === text);
  const fehler = hatte
    ? text !== hatte && `${wer} hatte schon ${hatte}. Dasselbe Gerät bekommt wieder dieselbe Adresse, du hast „${String(text)}“ geantwortet.`
    : !(setup.frei ?? []).includes(text as string)
      ? `${wer} hat „${String(text)}“ bekommen. Die Adresse steht nicht in der Liste der freien Adressen.`
      : andere && `${wer} hat ${String(text)} bekommen. Diese Adresse gehört schon ${andere}.`;
  if (fehler) {
    ereignis(state, ["anfragen", "server", "anfragen"], geraet, { text2: String(text), schlecht: true });
    throw new UniverseError(fehler, "falsche_antwort");
  }
  state.vergeben[geraet] = text as string;
  ereignis(state, ["anfragen", "server", "anfragen"], geraet, { text2: String(text) });
  state.pos++;
  state.beantwortet++;
  return `${geraet} hat die Adresse ${String(text)}.`;
}

function antworten(state: NetzState, setup: NetzSetup, text: Value): string {
  const liste = setup.anfragen ?? [];
  const gefragt = liste[state.pos];
  if (gefragt === undefined) throw keineAnfrage(state);
  if (setup.dienst === "dhcp") return vergeben(state, setup, gefragt, text);
  const eintrag = setup.tabelle?.find((t) => t.name === gefragt);
  const richtig = eintrag?.text ?? setup.unbekannt!;
  if (text !== richtig) {
    ereignis(state, ["anfragen", "server", "anfragen"], gefragt, { text2: String(text), schlecht: true });
    throw new UniverseError(
      eintrag
        ? `Anfrage ${state.pos + 1} von ${liste.length}: Gefragt war „${gefragt}“. Du hast „${String(text)}“ geantwortet, im Server steht dazu „${eintrag.text}“.`
        : `Anfrage ${state.pos + 1} von ${liste.length}: „${gefragt}“ gibt es im Server nicht. Antworte dann genau „${setup.unbekannt}“, du hast „${String(text)}“ geantwortet.`,
      "falsche_antwort",
    );
  }
  ereignis(state, ["anfragen", "server", "anfragen"], gefragt, { text2: richtig });
  state.pos++;
  state.beantwortet++;
  return `Antwort auf „${gefragt}“ gesendet.`;
}

function nurFertigerSpeicher(setup: NetzSetup) {
  if (setup.eigenerCache)
    throw new UniverseError("Hier baust du den Zwischenspeicher selbst, mit zwei Listen.", "eigener_cache");
}

function merken(state: NetzState, key: Value, text: Value): string {
  if (typeof key !== "string")
    throw new UniverseError("Der Zwischenspeicher braucht einen Namen als Text, zum Beispiel den Namen der Seite.", "typ");
  state.cache[key] = String(text);
  ereignis(state, ["client", "cache"], `merke „${key}“`);
  return `„${key}“ liegt jetzt im Zwischenspeicher.`;
}

// ------------------------------------------------------------------ Transport

function paketSenden(state: NetzState, setup: NetzSetup, nr: Value, inhalt: Value): string {
  if (typeof nr !== "number" || typeof inhalt !== "string")
    throw new UniverseError("Ein Paket braucht eine Nummer (Zahl) und einen Inhalt (Text).", "typ");
  const groesse = setup.groesse ?? 1;
  const stuecke = teile(setup.nachricht ?? "", groesse);
  if (!Number.isInteger(nr) || nr < 1 || nr > stuecke.length)
    throw new UniverseError(
      `Paket ${nr} gibt es nicht. Diese Nachricht ergibt bei ${groesse} Zeichen je Paket die Pakete 1 bis ${stuecke.length}.`,
      "nummer",
    );
  if (setup.verluste) {
    if (state.quittiert.includes(nr))
      throw new UniverseError(
        `Paket ${nr} ist schon quittiert. Sende nur neu, solange die Quittung fehlt.`,
        "doppelt",
      );
  } else if (state.gesendet[nr] !== undefined)
    throw new UniverseError(`Paket ${nr} wurde schon gesendet. Jedes Paket geht nur einmal raus.`, "doppelt");
  if (inhalt !== stuecke[nr - 1]) {
    ereignis(state, ["sender", "netz", "empfaenger"], `${nr}: ${inhalt}`, { schlecht: true });
    throw new UniverseError(
      `Paket ${nr} enthält „${inhalt}“. Bei ${groesse} Zeichen je Paket gehören zu Paket ${nr} die Zeichen ${(nr - 1) * groesse + 1} bis ${Math.min(nr * groesse, (setup.nachricht ?? "").length)} der Nachricht. Im Befehl teiltext() zählst du ab 0 und das Ende gehört nicht dazu, also von Stelle ${(nr - 1) * groesse} bis Stelle ${Math.min(nr * groesse, (setup.nachricht ?? "").length)}.`,
      "inhalt",
    );
  }
  if (setup.verluste) {
    const versuch = state.versuche[nr] ?? 0;
    state.versuche[nr] = versuch + 1;
    const verlust = setup.verluste[nr - 1]?.[versuch];
    if (verlust === "paket") ereignis(state, ["sender", "netz"], `${nr}: ${inhalt}`, { schlecht: true });
    else {
      state.gesendet[nr] = inhalt;
      if (verlust) ereignis(state, ["sender", "netz", "empfaenger", "netz"], `${nr}: ${inhalt}`, { text2: `OK ${nr}`, schlecht: true });
      else {
        state.quittiert.push(nr);
        ereignis(state, ["sender", "netz", "empfaenger", "netz", "sender"], `${nr}: ${inhalt}`, { text2: `OK ${nr}` });
      }
    }
    return `Paket ${nr} ist unterwegs.`;
  }
  state.gesendet[nr] = inhalt;
  ereignis(state, ["sender", "netz", "empfaenger"], `${nr}: ${inhalt}`);
  return `Paket ${nr} ist unterwegs.`;
}

const angekommen = (state: NetzState): number[] =>
  state.queue.slice(0, Math.min(state.pos + 1, state.queue.length)).map((p) => p.nr!);

function nachfordern(state: NetzState, setup: NetzSetup, nr: Value): string {
  const gesamt = setup.gesamt ?? 0;
  if (typeof nr !== "number" || !Number.isInteger(nr) || nr < 1 || nr > gesamt)
    throw new UniverseError(`Paket ${String(nr)} gibt es nicht. Die Nachricht besteht aus den Paketen 1 bis ${gesamt}.`, "nummer");
  if (setup.originale) return erneutAnfordern(state, setup, nr);
  if ((setup.pakete ?? []).some((p) => p.nr === nr))
    throw new UniverseError(`Paket ${nr} ist schon angekommen. Fordere nur Pakete nach, die wirklich fehlen.`, "schon_da");
  if (state.nachgefordert.includes(nr))
    throw new UniverseError(`Paket ${nr} hast du schon nachgefordert. Es kommt gleich an.`, "doppelt");
  state.nachgefordert.push(nr);
  state.queue.push({
    absender: "10.0.0.2",
    ziel: "10.0.0.9",
    nr,
    inhalt: teile(setup.nachricht ?? "", setup.groesse ?? 1)[nr - 1],
  });
  ereignis(state, ["empfaenger", "sender", "empfaenger"], `Paket ${nr} noch einmal, bitte`, { text2: `Paket ${nr}` });
  return `Paket ${nr} ist nachgefordert und kommt gleich an.`;
}

/** Stimmen die Werte nicht zur mitgeschickten Summe? */
const beschaedigt = (p: NetzPaket) => p.werte !== undefined && summeVon(p.werte) !== p.summe;

/** Empfang mit Prüfsumme: Nachgefordert wird nur, was beschädigt ankam. */
function erneutAnfordern(state: NetzState, setup: NetzSetup, nr: number): string {
  const da = state.queue.slice(0, state.pos + 1).filter((p) => p.nr === nr);
  if (!da.length)
    throw new UniverseError(`Paket ${nr} ist noch nicht angekommen. Prüfe es erst, wenn du es hast.`, "unbekannt");
  if (state.nachgefordert.includes(nr))
    throw new UniverseError(`Paket ${nr} hast du schon nachgefordert. Es kommt gleich an.`, "doppelt");
  if (!beschaedigt(da[0]))
    throw new UniverseError(`Paket ${nr} ist heil angekommen. Fordere nur beschädigte Pakete nach.`, "schon_da");
  const werte = [...setup.originale![nr - 1]];
  state.nachgefordert.push(nr);
  state.queue.push({ absender: "10.0.0.2", ziel: "10.0.0.9", nr, werte, summe: summeVon(werte) });
  ereignis(state, ["empfaenger", "sender", "empfaenger"], `Paket ${nr} noch einmal, bitte`, { text2: `Paket ${nr}` });
  return `Paket ${nr} ist nachgefordert und kommt gleich an.`;
}

function bestaetigen(state: NetzState, nr: Value): string {
  const jetzt = state.queue[state.pos];
  if (typeof nr !== "number" || jetzt?.nr !== nr)
    throw new UniverseError(
      typeof nr === "number" && angekommen(state).includes(nr)
        ? `Paket ${nr} wartet nicht mehr. Bestätige jedes Paket, bevor du zum nächsten gehst.`
        : `Paket ${String(nr)} ist noch nicht angekommen. Bestätigt wird nur, was du schon hast. Bestätige jedes Paket, bevor du zum nächsten gehst.`,
      "unbekannt",
    );
  if (beschaedigt(jetzt))
    throw new UniverseError(
      `Paket ${nr} ist beschädigt. Seine Zahlen ergeben ${summeVon(jetzt.werte!)}, die Prüfsumme ist ${jetzt.summe}. Bestätige nur heile Pakete.`,
      "beschaedigt",
    );
  if (!state.bestaetigt.includes(nr)) state.bestaetigt.push(nr);
  ereignis(state, ["empfaenger", "sender"], `OK ${nr}`);
  return `Paket ${nr} bestätigt.`;
}

function naechstes(state: NetzState): string {
  const { paket } = aktuell(state);
  ereignis(state, ["netz", "empfaenger"], paket.nr ? `${paket.nr}` : (paket.zeit ?? ""));
  state.pos++;
  return "Das nächste Paket rückt vor.";
}

// ------------------------------------------------------------------ Protokoll

const SCHRIFT = "x7QdLm9ZvK2pRw8bTy4NhS3";
/** Zeichensalat gleicher Länge: So sieht ein verschlüsselter Inhalt für Mitlesende aus. */
export function salat(text: string): string {
  return Array.from(text, (c, i) =>
    SCHRIFT[(c.charCodeAt(0) * 7 + i * 13 + text.length) % SCHRIFT.length],
  ).join("");
}

// ------------------------------------------------------------------ Welt

/** Gibt es in dieser Aufgabe den fertigen Zwischenspeicher? */
export const fertigerSpeicher = (setup: NetzSetup) =>
  setup.zufall?.kind === "client" && setup.zufall.aufgabe === "cache" && !setup.eigenerCache;

const zeige = (v: Value) => (typeof v === "string" ? `„${v}“` : JSON.stringify(v));
const anzahl = (n: number, eins: string, viele: string) => (n === 1 ? eins : viele.replace("#", String(n)));

function vergleich(erwartet: Value[], ausgabe: Value[]): string[] {
  if (ausgabe.length === 0)
    return [`Es wurde noch nichts ausgegeben. ${anzahl(erwartet.length, "Erwartet ist 1 Ausgabe", "Erwartet sind # Ausgaben")}, jede mit „gib … aus“.`];
  for (let i = 0; i < Math.min(erwartet.length, ausgabe.length); i++)
    if (JSON.stringify(erwartet[i]) !== JSON.stringify(ausgabe[i]))
      return [`Ausgabe ${i + 1}: erwartet wurde ${zeige(erwartet[i])}, ausgegeben wurde ${zeige(ausgabe[i])}.`];
  if (ausgabe.length !== erwartet.length)
    return [
      `${anzahl(erwartet.length, "Erwartet ist 1 Ausgabe", "Erwartet sind # Ausgaben")}, ${anzahl(ausgabe.length, "ausgegeben wurde 1", "ausgegeben wurden #")}.`,
    ];
  return [];
}

export const netz: Universe<NetzState, NetzSetup> = {
  id: "netz",
  title: "Netzwerkzentrale",
  tagline: "Pakete, Adressen und Router: Bring Nachrichten sicher durchs Netz.",
  colour: "#2f7f8f",
  gruppen: [
    gruppe("Weiterleiten", "motion", "nextPacket", "routePacket", "floodPacket", "dropPacket"),
    gruppe("Senden", "action", "sendPacket", "askAgain", "ackPacket", "replyWith", "askDns", "askServer"),
    gruppe("Speichern", "extra", "cacheStore", "cacheHas", "cacheGet"),
  ],
  commands: [
    {
      name: "routePacket",
      block: "Paket an Anschluss %1 weiterleiten",
      params: [{ label: "Anschluss", type: "number", default: 1 }],
      tooltip: "Schickt das wartende Paket durch den Anschluss mit dieser Nummer. Danach rückt das nächste Paket vor.",
    },
    {
      name: "floodPacket",
      block: "Paket an alle anderen Anschlüsse senden",
      tooltip: "Der Switch kennt das Ziel noch nicht und fragt überall nach. Danach rückt das nächste Paket vor.",
    },
    {
      name: "dropPacket",
      block: "Paket verwerfen",
      tooltip: "Wirft das wartende Paket weg. Danach rückt das nächste Paket vor.",
    },
    {
      name: "nextPacket",
      block: "Nächstes Paket annehmen",
      tooltip: "Das aktuelle Paket ist erledigt, das nächste in der Warteschlange kommt dran.",
    },
    {
      name: "sendPacket",
      block: "Paket Nummer %1 mit Inhalt %2 senden",
      params: [
        { label: "Nummer", type: "number", default: 1 },
        { label: "Inhalt", type: "string", default: "ABC" },
      ],
      tooltip: "Schickt ein nummeriertes Paket mit einem Stück der Nachricht auf den Weg.",
    },
    {
      name: "askAgain",
      block: "Paket %1 nachfordern",
      params: [{ label: "Nummer", type: "number", default: 1 }],
      tooltip: "Bittet den Absender, ein fehlendes Paket noch einmal zu senden. Es kommt hinten in der Warteschlange an.",
    },
    {
      name: "ackPacket",
      block: "Paket %1 bestätigen",
      params: [{ label: "Nummer", type: "number", default: 1 }],
      tooltip: "Meldet dem Absender: Das Paket mit dieser Nummer ist angekommen.",
    },
    {
      name: "askDns",
      block: "DNS-Server fragen: Adresse von %1",
      params: [{ label: "Name", type: "string", default: "www.schule.example" }],
      tooltip: "Fragt den DNS-Server nach der IP-Adresse eines Namens. Die Antwort holst du danach mit „Antwort des DNS-Servers“.",
    },
    {
      name: "askServer",
      block: "Server %1 nach Seite %2 fragen",
      params: [
        { label: "IP-Adresse", type: "string", default: "192.0.2.10" },
        { label: "Seite", type: "string", default: "start" },
      ],
      tooltip: "Schickt eine Anfrage an den Webserver mit dieser Adresse. Die Antwort holst du danach mit „Antwort des Servers“.",
    },
    {
      name: "cacheStore",
      block: "Im Zwischenspeicher merken: %1 ist %2",
      params: [
        { label: "Name", type: "string", default: "start" },
        { label: "Inhalt", type: "string", default: "" },
      ],
      tooltip: "Legt einen Inhalt im Zwischenspeicher (Cache) ab, damit du ihn nicht noch einmal anfragen musst.",
    },
    {
      name: "replyWith",
      block: "Antwort senden: %1",
      params: [{ label: "Text", type: "string", default: "" }],
      tooltip: "Der Server antwortet auf die wartende Anfrage. Danach rückt die nächste Anfrage vor.",
    },
  ],
  queries: [
    { name: "packetWaiting", block: "Wartet ein Paket?", returns: "boolean", tooltip: "Wahr, solange noch ein Paket zu bearbeiten ist." },
    { name: "packetTarget", block: "Ziel des Pakets", returns: "string", tooltip: "Die IP-Adresse, an die das wartende Paket gehen soll, als Text." },
    { name: "packetFrom", block: "Absender des Pakets", returns: "string", tooltip: "Die IP-Adresse, von der das wartende Paket kommt, als Text." },
    { name: "packetNo", block: "Nummer des Pakets", returns: "number", tooltip: "Die Paketnummer des wartenden Pakets." },
    { name: "packetData", block: "Inhalt des Pakets", returns: "string", tooltip: "Der Inhalt des wartenden Pakets als Text. Verschlüsselte Pakete zeigen nur Zeichensalat." },
    {
      name: "netPart",
      block: "Netzanteil von %1",
      params: [{ label: "IP-Adresse", type: "string", default: "192.168.2.17" }],
      returns: "string",
      tooltip: "Die ersten drei Blöcke einer IP-Adresse. Aus 192.168.2.17 wird 192.168.2.",
    },
    {
      name: "hostPart",
      block: "Gerätenummer von %1",
      params: [{ label: "IP-Adresse", type: "string", default: "192.168.2.17" }],
      returns: "number",
      tooltip: "Der letzte Block einer IP-Adresse als Zahl. Aus 192.168.2.17 wird 17.",
    },
    { name: "routeCount", block: "Zahl der Zeilen der Routingtabelle", returns: "number", tooltip: "Wie viele Netze in der Routingtabelle stehen." },
    {
      name: "routeNet",
      block: "Netz in Zeile %1 der Routingtabelle",
      params: [{ label: "Zeile", type: "number", default: 0 }],
      returns: "string",
      tooltip: "Das Netz in dieser Zeile (ab 0). Zeile 0 gehört zu Anschluss 1, Zeile 1 zu Anschluss 2 und so weiter.",
    },
    { name: "inPort", block: "Eingangsanschluss des Pakets", returns: "number", tooltip: "Der Anschluss, an dem das wartende Paket hereingekommen ist." },
    { name: "dnsResult", block: "Antwort des DNS-Servers", returns: "string", tooltip: "Die IP-Adresse aus der letzten DNS-Frage, oder „unbekannt“." },
    { name: "serverResult", block: "Antwort des Servers", returns: "string", tooltip: "Der Inhalt der Seite aus der letzten Serveranfrage, oder „404 Seite nicht gefunden“." },
    {
      name: "cacheHas",
      block: "Im Zwischenspeicher: %1?",
      params: [{ label: "Name", type: "string", default: "start" }],
      returns: "boolean",
      tooltip: "Wahr, wenn zu diesem Namen schon etwas im Zwischenspeicher liegt.",
    },
    {
      name: "cacheGet",
      block: "Aus dem Zwischenspeicher: %1",
      params: [{ label: "Name", type: "string", default: "start" }],
      returns: "string",
      tooltip: "Holt den gemerkten Inhalt aus dem Zwischenspeicher.",
    },
    { name: "requestWaiting", block: "Wartet eine Anfrage?", returns: "boolean", tooltip: "Wahr, solange noch eine Anfrage zu beantworten ist." },
    { name: "requested", block: "Gefragt wird nach", returns: "string", tooltip: "Wonach die wartende Anfrage fragt (Name einer Seite oder einer Domain)." },
    {
      name: "hasEntry",
      block: "Server hat Eintrag %1?",
      params: [{ label: "Name", type: "string", default: "start" }],
      returns: "boolean",
      tooltip: "Wahr, wenn der Server zu diesem Namen einen Eintrag hat.",
    },
    {
      name: "entryOf",
      block: "Eintrag des Servers zu %1",
      params: [{ label: "Name", type: "string", default: "start" }],
      returns: "string",
      tooltip: "Der Inhalt, den der Server zu diesem Namen gespeichert hat.",
    },
    { name: "packetTtl", block: "TTL des Pakets", returns: "number", tooltip: "Die Lebenszeit des wartenden Pakets. Jeder Router zählt sie um 1 herunter, bei 0 wird das Paket verworfen." },
    { name: "valueCount", block: "Anzahl Zahlen im Paket", returns: "number", tooltip: "Wie viele Zahlen das wartende Paket enthält." },
    {
      name: "valueAt",
      block: "Zahl %1 im Paket",
      params: [{ label: "Stelle", type: "number", default: 0 }],
      returns: "number",
      tooltip: "Die Zahl an dieser Stelle (ab 0) im wartenden Paket.",
    },
    { name: "checksum", block: "Prüfsumme des Pakets", returns: "number", tooltip: "Die Summe, die der Absender aus den Zahlen berechnet und mitgeschickt hat." },
    {
      name: "ackReceived",
      block: "Quittung für Paket %1 da?",
      params: [{ label: "Nummer", type: "number", default: 1 }],
      returns: "boolean",
      tooltip: "Wartet kurz auf die Quittung. Falsch heißt: Die Wartezeit ist abgelaufen, die Quittung fehlt.",
    },
    { name: "packetTotal", block: "Pakete insgesamt", returns: "number", tooltip: "Aus wie vielen Paketen die Nachricht besteht." },
    { name: "clockHour", block: "Stunde des Pakets", returns: "number", tooltip: "Die Stunde (0 bis 23) dieses Eintrags im Protokoll." },
    { name: "clockTime", block: "Uhrzeit des Pakets", returns: "string", tooltip: "Die Uhrzeit dieses Eintrags im Protokoll als Text, zum Beispiel 07:42." },
    { name: "isEncrypted", block: "Paket verschlüsselt?", returns: "boolean", tooltip: "Wahr, wenn der Inhalt des Pakets verschlüsselt ist." },
  ],
  create: (setup) => ({
    zaehler: 0,
    pos: 0,
    zugestellt: 0,
    verworfen: 0,
    gelernt: {},
    queue: structuredClone(setup.pakete ?? []),
    dns: {},
    dnsGesamt: 0,
    serverGesamt: 0,
    serverAnfragen: {},
    dnsAntwort: "",
    antwort: "",
    cache: {},
    beantwortet: 0,
    gesendet: {},
    bestaetigt: [],
    nachgefordert: [],
    vergeben: {},
    versuche: {},
    quittiert: [],
  }),
  run(state, name, args, setup) {
    switch (name) {
      case "routePacket":
        return weiterleiten(state, setup, args[0] as number);
      case "floodPacket":
        return fluten(state, setup);
      case "dropPacket":
        return verwerfen(state, setup);
      case "nextPacket":
        return naechstes(state);
      case "sendPacket":
        return paketSenden(state, setup, args[0], args[1]);
      case "askAgain":
        return nachfordern(state, setup, args[0]);
      case "ackPacket":
        return bestaetigen(state, args[0]);
      case "askDns":
        return frage(state, setup, args[0]);
      case "askServer":
        return anfrage(state, setup, args[0], args[1]);
      case "cacheStore":
        nurFertigerSpeicher(setup);
        return merken(state, args[0], args[1]);
      case "replyWith":
        return antworten(state, setup, args[0]);
    }
    throw new UniverseError(`Den Befehl „${name}“ gibt es in dieser Welt nicht.`);
  },
  ask(state, name, args, setup) {
    const weg = setup.art === "protokoll" || setup.art === "empfangen" ? "„Nächstes Paket annehmen“" : "dem Weiterleiten";
    const paket = () => aktuell(state, weg).paket;
    switch (name) {
      case "packetWaiting": {
        const wartet = state.pos < state.queue.length;
        if (wartet)
          haengt(
            state,
            setup.art === "protokoll" || setup.art === "empfangen"
              ? "Du bist nie zum nächsten Paket gegangen."
              : `Paket ${state.pos + 1} wurde weder weitergeleitet noch verworfen.`,
          );
        return wartet;
      }
      case "packetTtl":
        return paket().ttl ?? 64;
      case "valueCount":
        return paket().werte?.length ?? 0;
      case "valueAt": {
        const werte = paket().werte ?? [];
        const i = args[0];
        if (typeof i !== "number" || !Number.isInteger(i) || i < 0 || i >= werte.length)
          throw new UniverseError(`Dieses Paket hat die Stellen 0 bis ${werte.length - 1}, nicht ${String(i)}.`, "zeile");
        return werte[i];
      }
      case "checksum":
        return paket().summe ?? 0;
      case "ackReceived":
        return state.quittiert.includes(args[0] as number);
      case "packetTarget":
        return paket().ziel;
      case "packetFrom":
        return paket().absender;
      case "packetNo":
        return paket().nr ?? state.pos + 1;
      case "packetData": {
        const p = paket();
        return p.verschluesselt ? salat(p.inhalt ?? "") : (p.inhalt ?? "");
      }
      case "isEncrypted":
        return !!paket().verschluesselt;
      case "clockHour":
        return Number((paket().zeit ?? "00:00").slice(0, 2));
      case "clockTime":
        return paket().zeit ?? "00:00";
      case "netPart":
        return netzanteil(args[0]);
      case "hostPart":
        return geraeteteil(args[0]);
      case "routeCount":
        return (setup.ports ?? []).filter((p) => p.netz).length;
      case "routeNet": {
        const nets = (setup.ports ?? []).filter((p) => p.netz);
        const i = args[0];
        if (typeof i !== "number" || !Number.isInteger(i) || i < 0 || i >= nets.length)
          throw new UniverseError(`Die Routingtabelle hat die Zeilen 0 bis ${nets.length - 1}, nicht ${String(i)}.`, "zeile");
        return nets[i].netz!;
      }
      case "inPort":
        return portVon(setup, paket().absender);
      case "dnsResult":
        return state.dnsAntwort;
      case "serverResult":
        return state.antwort;
      case "cacheHas":
        nurFertigerSpeicher(setup);
        return Object.hasOwn(state.cache, String(args[0]));
      case "cacheGet":
        nurFertigerSpeicher(setup);
        if (!Object.hasOwn(state.cache, String(args[0])))
          throw new UniverseError(
            `Im Zwischenspeicher liegt nichts unter „${String(args[0])}“. Frage zuerst mit „Im Zwischenspeicher?“ nach.`,
            "cache_leer",
          );
        return state.cache[String(args[0])];
      case "requestWaiting": {
        const wartet = state.pos < (setup.anfragen?.length ?? 0);
        if (wartet) haengt(state, `Anfrage ${state.pos + 1} wurde nicht beantwortet.`);
        return wartet;
      }
      case "requested": {
        const q = setup.anfragen?.[state.pos];
        if (q === undefined) throw keineAnfrage(state);
        return q;
      }
      case "hasEntry":
        return !!setup.tabelle?.some((t) => t.name === args[0]);
      case "entryOf": {
        const t = setup.tabelle?.find((x) => x.name === args[0]);
        if (!t)
          throw new UniverseError(
            `Der Server hat keinen Eintrag „${String(args[0])}“. Prüfe vorher mit „Server hat Eintrag?“.`,
            "kein_eintrag",
          );
        return t.text;
      }
      case "packetTotal":
        return setup.gesamt ?? 0;
    }
    throw new UniverseError(`Den Sensor „${name}“ gibt es in dieser Welt nicht.`);
  },
  goal(state, setup, run) {
    const fehler: string[] = [];
    switch (setup.art) {
      case "switch":
      case "router":
      case "lernen": {
        const offen = state.queue.length - state.pos;
        if (offen > 0)
          fehler.push(
            `Es ${offen === 1 ? "wartet noch 1 Paket" : `warten noch ${offen} Pakete`} im Eingang. Bearbeite alle Pakete, zum Beispiel mit „solange ein Paket wartet“.`,
          );
        break;
      }
      case "server": {
        const offen = (setup.anfragen?.length ?? 0) - state.pos;
        if (offen > 0)
          fehler.push(
            `Es ${offen === 1 ? "wartet noch 1 Anfrage" : `warten noch ${offen} Anfragen`}. Beantworte alle, zum Beispiel mit „solange eine Anfrage wartet“.`,
          );
        break;
      }
      case "senden": {
        const gesamt = teile(setup.nachricht ?? "", setup.groesse ?? 1).length;
        const fehlt = gesamt - (setup.verluste ? state.quittiert.length : Object.keys(state.gesendet).length);
        if (setup.verluste && fehlt > 0)
          fehler.push(
            `Bei ${fehlt === 1 ? "1 Paket" : `${fehlt} Paketen`} fehlt noch die Quittung. Sende neu, bis sie da ist.`,
          );
        else if (fehlt > 0)
          fehler.push(
            `Es ${fehlt === 1 ? "fehlt noch 1 Paket" : `fehlen noch ${fehlt} Pakete`}: Gesendet wurden ${gesamt - fehlt} von ${gesamt}.`,
          );
        break;
      }
      case "client": {
        fehler.push(...vergleich(setup.erwartet ?? [], run.output));
        if (setup.dnsMax !== undefined && state.dnsGesamt > setup.dnsMax)
          fehler.push(
            `Du hast den DNS-Server ${state.dnsGesamt}-mal gefragt, ${setup.dnsMax === 1 ? "einmal reicht" : `${setup.dnsMax}-mal reicht`}. Merke dir die Adresse, statt noch einmal zu fragen.`,
          );
        if (setup.serverMax !== undefined && state.serverGesamt > setup.serverMax)
          fehler.push(
            `Du hast den Server ${state.serverGesamt}-mal angefragt, ${setup.serverMax}-mal reicht. Was schon einmal angekommen ist, kannst du im Zwischenspeicher aufheben.`,
          );
        break;
      }
      case "empfangen": {
        if (setup.originale) {
          const nummern = setup.originale.map((_, i) => i + 1);
          const offen = nummern.filter((n) => !state.bestaetigt.includes(n));
          if (state.pos < state.queue.length) fehler.push("Es warten noch Pakete in der Warteschlange.");
          else if (offen.length)
            fehler.push(
              `Nicht bestätigt ${offen.length === 1 ? "ist Paket" : "sind die Pakete"} ${offen.join(", ")}. Heile Pakete bestätigst du, beschädigte forderst du nach.`,
            );
          break;
        }
        const sollAus = setup.erwartet ?? [];
        const text = run.output.length === 1 && typeof run.output[0] === "string" ? run.output[0] : undefined;
        const richtig = sollAus[0];
        if (text !== undefined && typeof richtig === "string" && text !== richtig) {
          const stuecke = teile(setup.nachricht ?? "", setup.groesse ?? 1);
          const ohneLuecke = stuecke.filter((_, i) => !(setup.verloren ?? []).includes(i + 1)).join("");
          const wieAngekommen = state.queue.map((p) => p.inhalt).join("");
          if (text === ohneLuecke && (setup.verloren?.length ?? 0) > 0)
            fehler.push(
              `Die Nachricht ist unvollständig: ${setup.verloren!.length === 1 ? "Ein Paket fehlt" : "Pakete fehlen"} und ${setup.verloren!.length === 1 ? "wurde" : "wurden"} nicht nachgefordert.`,
            );
          else if (text === wieAngekommen)
            fehler.push(
              "Du hast die Stücke so zusammengesetzt, wie sie angekommen sind. Die Paketnummern sagen dir die richtige Reihenfolge.",
            );
          else if (text.length > richtig.length)
            fehler.push(
              "Die Nachricht ist zu lang: Ein Paket kam doppelt an und steckt zweimal drin. Gleiche Nummer heißt gleiches Paket.",
            );
          else fehler.push(...vergleich(sollAus, run.output));
        } else fehler.push(...vergleich(sollAus, run.output));
        if (setup.bestaetigen) {
          // Auch nachgeforderte Pakete müssen bestätigt werden.
          const offen = [...new Set([...(setup.pakete ?? []).map((p) => p.nr!), ...state.nachgefordert])]
            .sort((x, y) => x - y)
            .filter((n) => !state.bestaetigt.includes(n));
          if (offen.length)
            fehler.push(
              `Nicht bestätigt ${offen.length === 1 ? "ist Paket" : "sind die Pakete"} ${offen.join(", ")}. Jedes angekommene Paket braucht eine Bestätigung.`,
            );
        }
        break;
      }
      case "protokoll":
      case "ausgabe":
        fehler.push(...vergleich(setup.erwartet ?? [], run.output));
        break;
    }
    return fehler;
  },
  vary(setup, random) {
    return setup.zufall ? netzRunde(setup.zufall, random) : setup;
  },
  stats(state, setup) {
    const n = state.queue.length;
    switch (setup.art) {
      case "switch":
      case "router":
        return [
          { label: "Zugestellt", value: `${state.zugestellt} von ${n}` },
          { label: "Verworfen", value: String(state.verworfen) },
        ];
      case "lernen":
        return [
          { label: "Bearbeitet", value: `${state.pos} von ${n}` },
          { label: "Gelernt", value: `${Object.keys(state.gelernt).length} Adressen` },
        ];
      case "client":
        return [
          { label: "DNS-Fragen", value: String(state.dnsGesamt) },
          { label: "Server-Anfragen", value: String(state.serverGesamt) },
          ...(fertigerSpeicher(setup)
            ? [{ label: "Im Zwischenspeicher", value: String(Object.keys(state.cache).length) }]
            : []),
        ];
      case "server":
        return [{ label: "Beantwortet", value: `${state.beantwortet} von ${setup.anfragen?.length ?? 0}` }];
      case "senden":
        return [
          {
            label: setup.verluste ? "Quittiert" : "Gesendet",
            value: `${setup.verluste ? state.quittiert.length : Object.keys(state.gesendet).length} von ${teile(setup.nachricht ?? "", setup.groesse ?? 1).length}`,
          },
        ];
      case "empfangen":
        return [
          { label: "Pakete insgesamt", value: String(setup.gesamt ?? 0) },
          { label: "Nachgefordert", value: String(state.nachgefordert.length) },
          ...(setup.bestaetigen ? [{ label: "Bestätigt", value: String(state.bestaetigt.length) }] : []),
        ];
      case "protokoll":
        return [{ label: "Einträge", value: `${Math.min(state.pos, n)} von ${n}` }];
      default:
        return [];
    }
  },
};
