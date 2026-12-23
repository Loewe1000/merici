/**
 * Netzwerkzentrale: Was steht wo im Diorama, und was steht auf den Schildern? Rein aus Aufbau und Zustand der Welt, ohne Three.js.
 * Daraus zeichnet `netzSzene.ts` das Diorama; ohne WebGL zeigt `NetzBuehne.tsx` dieselben Schilder als Karten.
 */
import { fertigerSpeicher, salat, teile, type NetzEreignis, type NetzPaket, type NetzSetup, type NetzState } from "../../../course/universes/netz";
import { hausZuNetz, type HausArt } from "./netzModelle";

export type Punkt = [number, number];
export interface Ort {
  /** Name wie in `NetzEreignis.route` */
  id: string;
  art: HausArt;
  x: number;
  z: number;
  /** Größe des Modells (Standard 1) */
  s?: number;
  /** Nummer des Anschlusses, an dem das Haus hängt */
  nr?: number;
  /** Bekommt eine Fahne, die bei der Ankunft hochgeht; sonst rechts vom Haus, bei Häusern am rechten Rand links */
  fahne?: boolean | "links";
  /** Schild rechts neben dem Haus statt darüber */
  daneben?: boolean;
}
export interface Bahn {
  von: string;
  nach: string;
  punkte: Punkt[];
  /** Nummer der Farbe (siehe LEITUNG) */
  farbe: number;
}
export interface Lage {
  orte: Ort[];
  bahnen: Bahn[];
  /** Verteilstation */
  geraet?: { art: "router" | "switch"; x: number; z: number };
  /** Rollenband: vorderstes Päckchen bei `vorn`, das andere Ende liegt links (Router) oder rechts (Empfang) davon */
  band?: { vorn: number; hinten: number; z: number };
  korb?: Punkt;
  /** See zwischen Sender und Empfänger: Mitte und Halbachsen */
  see?: { x: number; z: number; rx: number; rz: number };
  /** Inseln mit Sendemast im See */
  inseln?: Punkt[];
  /** Hier laufen beim Empfang die Leitungen zusammen und geben die Päckchen aufs Band. */
  auslauf?: Punkt;
  figur: { x: number; z: number; dreh: number; s?: number };
  /** Platz der hinteren Laterne, wenn sie links hinten im Weg steht */
  laterne?: Punkt;
  /** Freie Stelle für Mühle und Feld */
  deko?: Punkt;
  /** Gemüsebeete auf sonst leerer Wiese */
  beete?: Punkt[];
  /** Bildausschnitt [x0, x1, Höhe, z0, z1] */
  kasten: [number, number, number, number, number];
}
export type BriefArt = "offen" | "zu" | "aussen";
/** Ohne Inhaltsspalte ist nur die Außenseite bekannt. */
export const briefArt = (setup: NetzSetup, p: NetzPaket): BriefArt => (!setup.inhaltSpalte ? "aussen" : p.verschluesselt ? "zu" : "offen");
export type Marke = "gut" | "schlecht" | "aktiv";
export interface Schild {
  id: string;
  titel: string;
  zeilen?: string[];
  /** Zeilen in Festbreite (Adressen) */
  fest?: boolean;
  nr?: number;
  /** Farbpunkt der Leitung, die hierher führt (siehe LEITUNG) */
  punkt?: number;
  marke?: Marke;
  /** Adresse in großer Schrift, Netzanteil und Gerätenummer verschieden gefärbt */
  ip?: string;
  /** Briefumschlag: offen lesbar, verschlossen oder nur außen beschriftet */
  brief?: BriefArt;
}

export const adressen = (setup: NetzSetup) => (setup.inputs ?? []).filter((v): v is string => typeof v === "string" && /^\d+\.\d+\.\d+\.\d+$/.test(v));
const kurz = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

/** Farben der Leitungen vom Client zu den Webservern */
export const SERVER_FARBE = [1, 3, 4];
export const mehrereServer = (setup: NetzSetup) => (setup.server?.length ?? 0) > 1;

/** Richtungen der Häuser rund um die Verteilstation (Grad, 0 = rechts, 90 = hinten) */
const RICHTUNG: Record<number, number[]> = { 1: [16], 2: [72, 6], 3: [100, 53, 2], 4: [132, 90, 52, 2], 5: [150, 114, 82, 52, 1] };

export function lageFuer(setup: NetzSetup): Lage | undefined {
  switch (setup.art) {
    case "switch":
    case "router":
    case "lernen": {
      const ports = setup.ports ?? [];
      const viele = ports.length > 3;
      const [gx, gz] = viele ? [-0.4, 0.9] : [-1.3, 0.9];
      const orte = ports.map((p, i): Ort => {
        const w = ((RICHTUNG[ports.length] ?? RICHTUNG[5])[i] * Math.PI) / 180;
        return { id: `p${i + 1}`, art: p.netz || p.internet ? hausZuNetz(p.internet ? "Internet" : p.name) : "rechner", x: gx + Math.cos(w) * (viele ? 6.1 : 6.3), z: gz - Math.sin(w) * 4.4, nr: i + 1, fahne: true, s: viele ? 1 : 1.12 };
      });
      const bahnen = orte.map((o, i): Bahn => {
        const [dx, dz] = [o.x - gx, o.z - gz];
        const l = Math.hypot(dx, dz);
        const [ex, ez] = [dx / l, dz / l];
        const quer = (i % 2 ? 1 : -1) * 0.22;
        return { von: "geraet", nach: o.id, farbe: i + 1, punkte: [[gx + ex * 1.25, gz + ez * 1.25], [gx + ex * 1.9, gz + ez * 1.9], [gx + dx * 0.55 - ez * quer, gz + dz * 0.55 + ex * quer], [o.x - ex * 1.45, o.z - ez * 1.3]] };
      });
      const verwirft = !!(setup.sperre || setup.tracker || setup.pakete?.some((p) => p.ttl !== undefined));
      return { orte, bahnen, geraet: { art: setup.art === "router" ? "router" : "switch", x: gx, z: gz }, band: { vorn: gx - 2.3, hinten: -17, z: 2.5 }, korb: verwirft ? [gx + 3.4, 2.75] : undefined, figur: { x: gx + 1.75, z: 2.55, dreh: 0.2 }, deko: viele ? undefined : [-6.1, -2.4], kasten: [-7.2, viele ? 6.7 : 6.1, 2.3, orte.length > 1 ? -3.8 : -2, 3.1] };
    }
    case "client": {
      const server = setup.server ?? [];
      // Mehrere Server stehen untereinander, jeder Name steht rechts neben seinem Turm.
      const reihe = (i: number) => (server.length > 2 ? -3 + i * 2.65 : -2.4 + i * 3.4);
      if (mehrereServer(setup)) return {
        orte: [{ id: "client", art: "client", x: -2.7, z: 1.5, s: 1.05 }, { id: "dns", art: "dns", x: -2.1, z: -2.8 }, ...server.map((_, i): Ort => ({ id: `s${i}`, art: "server", x: 1.35, z: reihe(i), s: server.length > 2 ? 0.95 : 1.05, daneben: true }))],
        bahnen: [
          { von: "client", nach: "dns", farbe: 2, punkte: [[-2.7, 0.5], [-2.8, -0.3], [-2.6, -1.0], [-2.2, -1.7]] },
          ...server.map((_, i): Bahn => {
            const z = reihe(i) + 0.45;
            return { von: "client", nach: `s${i}`, farbe: SERVER_FARBE[i], punkte: [[-1.6, 1.05 + i * 0.35], [-1.05, 0.85 + i * 0.4], [-0.35, z * 0.75 + 0.4], [0.4, z]] };
          }),
        ],
        figur: { x: -0.9, z: 2.9, dreh: 0.2 },
        kasten: [-4.3, 5.4, 1.9, -3.3, 2.9],
      };
      const speicher = fertigerSpeicher(setup);
      if (speicher) return {
        // Enger gestellt: Hier liegen die Karten immer neben dem Diorama.
        orte: [{ id: "client", art: "client", x: -3.3, z: 1.3, s: 1.1 }, { id: "dns", art: "dns", x: -2.5, z: -2.7 }, { id: "s0", art: "server", x: 3.3, z: -0.8 }, { id: "cache", art: "speicher", x: 1.6, z: 2 }],
        bahnen: [{ von: "client", nach: "dns", farbe: 2, punkte: [[-3.0, 0.3], [-3.1, -0.4], [-2.9, -1.0], [-2.6, -1.6]] }, { von: "client", nach: "s0", farbe: 1, punkte: [[-2.1, 0.9], [-0.6, 0.5], [0.9, 0.2], [2.3, -0.4]] }],
        figur: { x: -1.2, z: 2.3, dreh: 0.2 },
        kasten: [-5, 4.6, 2.2, -3.2, 3.2],
      };
      const orte: Ort[] = [
        { id: "client", art: "client", x: -4.4, z: 1.7, s: 1.1 },
        { id: "dns", art: "dns", x: -1.9, z: -2.9 },
        { id: "s0", art: "server", x: 4.4, z: -0.9 },
      ];
      return {
        orte,
        bahnen: [
          { von: "client", nach: "dns", farbe: 2, punkte: [[-4.0, 0.7], [-3.8, -0.2], [-3.1, -1.0], [-2.3, -1.8]] },
          { von: "client", nach: "s0", farbe: 1, punkte: [[-3.2, 1.2], [-1.6, 0.7], [1.34, 0.2], [3.4, -0.45]] },
        ],
        figur: { x: -5.95, z: 2.3, dreh: -0.5 },
        deko: [-6.6, -2.2],
        beete: [[1.6, 2.7]],
        kasten: [-6.7, 6.4, 2.3, -3.6, 3.5],
      };
    }
    case "server":
      if (setup.dienst === "dhcp") return {
        orte: [{ id: "server", art: "serverhaus", x: 2.2, z: -0.3, s: 1.15 }, { id: "anfragen", art: "geraete", x: -2.5, z: -2.7, s: 1.1, fahne: "links" }],
        bahnen: [{ von: "server", nach: "anfragen", farbe: 4, punkte: [[0.35, -0.8], [0.1, -1.4], [-0.1, -2.0], [-0.65, -2.4]] }],
        band: { vorn: -0.4, hinten: -17, z: 1.8 },
        figur: { x: 4.3, z: 1.7, dreh: 0.4 },
        laterne: [-4.2, 0.1],
        kasten: [-4.5, 4.9, 2.6, -3.3, 2.7],
      };
      return {
        orte: [{ id: "server", art: "serverhaus", x: 3.4, z: -0.5, s: 1.15 }, { id: "anfragen", art: "geraete", x: -4.2, z: -2.3, s: 1.05, fahne: true }],
        bahnen: [{ von: "server", nach: "anfragen", farbe: 4, punkte: [[1.5, -0.9], [0.4, -1.3], [-1.0, -1.1], [-2.35, -2.0]] }],
        band: { vorn: 0.75, hinten: -17, z: 1.6 },
        figur: { x: 5.75, z: 1.5, dreh: 0.4 },
        kasten: [-6.2, 6.3, 2.5, -2.9, 2.6],
      };
    case "senden": {
      const wege: Punkt[][] = [
        [[-4.2, -0.9], [-2.6, -1.9], [-0.5, -2.5], [1.9, -2.0], [4.1, -0.9]],
        [[-4.2, -0.5], [-2.0, -0.4], [0.5, -0.45], [2.4, -0.3], [4.1, -0.5]],
        [[-4.2, -0.1], [-2.4, 1.1], [-0.2, 1.55], [2.1, 1.2], [4.1, -0.1]],
      ];
      return {
        orte: [{ id: "sender", art: "client", x: -5.4, z: -0.6, s: 1.1 }, { id: "empfaenger", art: "haus", x: 5.4, z: -0.6, s: 1.1 }],
        bahnen: wege.map((punkte, i): Bahn => ({ von: "sender", nach: "empfaenger", farbe: i + 1, punkte })),
        see: { x: 0, z: -0.45, rx: 3.35, rz: 2.75 },
        inseln: [[-0.5, -2.5], [0.5, -0.45], [-0.2, 1.55]],
        figur: { x: -6.75, z: 1.1, dreh: -0.35 },
        kasten: [-7.2, 7.2, 2.2, -3.2, 1.9],
      };
    }
    case "empfangen": {
      // Alles läuft von rechts nach links: Das vorderste Päckchen liegt links, wie in der Karte „Warteschlange“.
      const wege: Punkt[][] = [
        [[5.2, -0.6], [4.6, -1.5], [3.4, -1.95], [2.3, -1.35], [1.65, -0.3]],
        [[5.2, -0.2], [4.3, -0.25], [3.5, -0.2], [2.5, -0.1], [1.65, 0.05]],
        [[5.2, 0.2], [4.5, 1.05], [3.3, 1.5], [2.3, 1.15], [1.65, 0.4]],
      ];
      return {
        orte: [{ id: "sender", art: "haus", x: 6.5, z: -0.3, s: 1.1 }, { id: "empfaenger", art: "client", x: -6.2, z: -0.4, s: 1.1 }],
        bahnen: [...wege.map((punkte, i): Bahn => ({ von: "sender", nach: "empfaenger", farbe: i + 1, punkte })), { von: "empfaenger", nach: "auslauf", farbe: 4, punkte: [[-4.9, -0.8], [-4, -0.95], [-1.8, -1], [0.2, -0.95], [1.15, -0.5]] }],
        band: { vorn: -4.2, hinten: 0.9, z: 0.05 },
        auslauf: [1.3, 0.05],
        see: { x: 3.35, z: -0.2, rx: 1.6, rz: 2.05 },
        inseln: [[3.4, -1.95], [3.5, -0.2], [3.3, 1.5]],
        figur: { x: -4.3, z: 1.75, dreh: -0.3 },
        kasten: [-7.7, 7.9, 2.1, -2.2, 2],
      };
    }
    case "protokoll":
      return {
        orte: [{ id: "absender", art: "rechner", x: -5.2, z: -0.4, s: 1.05 }, { id: "dienst", art: "internet", x: 5.2, z: -0.5 }],
        bahnen: [{ von: "absender", nach: "geraet", farbe: 1, punkte: [[-3.9, 0], [-2.8, 0.15], [-1.35, 0.1]] }, { von: "geraet", nach: "dienst", farbe: 4, punkte: [[1.35, 0.1], [2.8, 0.15], [3.9, 0]] }],
        geraet: { art: "router", x: 0, z: 0.1 },
        figur: { x: 1.9, z: 1.2, dreh: 0.35 },
        kasten: [-6.4, 6.4, 3.1, -0.8, 1.9],
      };
    case "ausgabe": {
      const zwei = (setup.inputs?.length ?? 0) > 1;
      if (!zwei) return { orte: [{ id: "a", art: "rechner", x: 0, z: 0, s: 1.5 }], bahnen: [], figur: { x: 2.6, z: 0.9, dreh: 0.3, s: 1.25 }, kasten: [-4, 4, 3.2, -1.3, 1.6] };
      const bahn = (nach: string, von: string, punkte: Punkt[]): Bahn => ({ von, nach, farbe: nach === "switch" ? 1 : 2, punkte });
      return {
        orte: [{ id: "a", art: "rechner", x: -4.4, z: 0.1, s: 1.2 }, { id: "b", art: "rechner", x: 4.4, z: 0.1, s: 1.2 }],
        bahnen: [bahn("switch", "a", [[-3.0, -0.3], [-2.2, -1.1], [-1.2, -1.5]]), bahn("switch", "b", [[3.0, -0.3], [2.2, -1.1], [1.2, -1.5]]), bahn("router", "a", [[-3.0, 0.5], [-2.2, 1.2], [-1.1, 1.6]]), bahn("router", "b", [[3.0, 0.5], [2.2, 1.2], [1.1, 1.6]])],
        figur: { x: 2.9, z: 2.6, dreh: 0.3 },
        kasten: [-5.6, 5.6, 2.6, -2.2, 2.7],
      };
    }
    default:
      return undefined;
  }
}

export const anschlussVon = (setup: NetzSetup, ip: string | undefined) => (setup.ports ?? []).findIndex((p) => ip !== undefined && p.hosts?.includes(ip)) + 1;

/** Bei diesen Aufgaben ist die Karte hoch und liegt immer neben dem Diorama. */
export const kartenNeben = (setup: NetzSetup) => setup.dienst === "dhcp" || fertigerSpeicher(setup);

/** Breite, flache Szenen: Neben den Karten wären sie winzig, die Karten bleiben immer darunter. */
export const kartenUnten = (setup: NetzSetup) => setup.art === "protokoll" || setup.art === "senden" || setup.art === "empfangen";

/** Wie viele Päckchen (oder Anfragen) warten auf dem Band? */
export const wartend = (setup: NetzSetup, state: NetzState) => Math.max(0, (setup.art === "server" ? (setup.anfragen?.length ?? 0) : state.queue.length) - state.pos);
/** Bei einem Fehler liegt das vorderste Päckchen schon am falschen Ort. */
export const vorderstesFehlt = (ev: NetzEreignis | undefined) => !!ev?.schlecht && (ev.route[0] === "eingang" || ev.route[0] === "anfragen");

/** Alles gesendet (und quittiert)? Erst dann zeigt der letzte Ort Grün. */
function vollstaendig(setup: NetzSetup, state: NetzState): boolean {
  if (setup.art === "empfangen") return false;
  if (setup.art !== "senden") return true;
  return (setup.verluste ? state.quittiert.length : Object.keys(state.gesendet).length) >= teile(setup.nachricht ?? "", setup.groesse ?? 1).length;
}

const paketZeilen = (p: NetzPaket | undefined) => (p ? [`An  ${p.ziel}`, `Von ${p.absender}`, ...(p.ttl !== undefined ? [`TTL ${p.ttl}`] : [])] : ["kein Paket"]);

/** Beschriftungen aller Orte; `ereignis` nur, wenn es fertig gezeigt ist (dann trägt sein letzter Ort eine Marke). */
export function schilder(setup: NetzSetup, state: NetzState, ereignis: NetzEreignis | undefined, ausgabe?: unknown): Schild[] {
  const letzter = ereignis?.route[ereignis.route.length - 1];
  const marke = (id: string): Marke | undefined => (ereignis && letzter === id ? (ereignis.schlecht ? "schlecht" : vollstaendig(setup, state) && ereignis.text2 !== "unbekannt" ? "gut" : "aktiv") : undefined);
  switch (setup.art) {
    case "switch":
    case "router":
    case "lernen": {
      const n = wartend(setup, state);
      const sender = setup.art === "lernen" ? anschlussVon(setup, state.queue[state.pos]?.absender) : 0;
      const ziel = letzter === "alle" ? anschlussVon(setup, ereignis?.text) : 0;
      const verwirft = !!(setup.sperre || setup.tracker || state.queue.some((p) => p.ttl !== undefined));
      return [
        { id: "eingang", titel: n > 0 ? `Eingang (${n})` : "Eingang leer", zeilen: paketZeilen(state.queue[state.pos]), fest: true },
        { id: "geraet", titel: setup.art === "router" ? "Router" : "Switch", marke: letzter === "papierkorb" && !verwirft ? "schlecht" : undefined },
        ...(setup.ports ?? []).map((p, i): Schild => ({
          id: `p${i + 1}`,
          nr: i + 1,
          titel: p.internet ? "Internet" : p.name,
          zeilen: [p.internet ? "alle anderen Ziele" : (p.netz ?? p.hosts?.[0] ?? "")],
          fest: !p.internet,
          marke: marke(`p${i + 1}`) ?? (ziel === i + 1 ? "gut" : sender === i + 1 ? "aktiv" : undefined),
        })),
        ...(verwirft ? [{ id: "papierkorb", titel: "Verworfen", marke: marke("papierkorb") }] : []),
      ];
    }
    case "client":
      return [
        { id: "client", titel: "Client", zeilen: ["dein Programm"], marke: marke("client") },
        { id: "dns", titel: "DNS-Server", marke: marke("dns") },
        ...(setup.server ?? []).map((s, i): Schild => ({ id: `s${i}`, titel: s.name, punkt: mehrereServer(setup) ? SERVER_FARBE[i] : undefined, zeilen: [s.ip], fest: true, marke: marke(`s${i}`) })),
        ...(fertigerSpeicher(setup) ? [{ id: "cache", titel: "Zwischenspeicher", marke: marke("cache") }] : []),
      ];
    case "server": {
      const n = wartend(setup, state);
      const dran = setup.anfragen?.[state.pos];
      return [
        { id: "eingang", titel: n > 0 ? `Anfragen (${n} offen)` : "Alle beantwortet", zeilen: dran === undefined ? [] : [kurz(dran, 24)], fest: true },
        { id: "server", titel: setup.dienst === "dhcp" ? "DHCP-Server" : setup.dienst === "dns" ? "DNS-Server" : "Webserver", zeilen: ["dein Programm"] },
        { id: "anfragen", titel: "Geräte im Netz", marke: marke("anfragen") },
      ];
    }
    case "senden":
    case "empfangen": {
      const empfang = setup.art === "empfangen";
      const da = Object.keys(state.gesendet).length;
      const n = wartend(setup, state);
      return [
        { id: "sender", titel: "Sender", zeilen: [empfang ? "schickt Pakete" : "dein Programm"], marke: marke("sender") },
        { id: "netz", titel: "Netz", zeilen: ["Wege ändern sich"], marke: marke("netz") },
        { id: "empfaenger", titel: "Empfänger", zeilen: [empfang ? "dein Programm" : da === 1 ? "1 Paket da" : `${da} Pakete da`], marke: marke("empfaenger") },
        ...(empfang ? [{ id: "eingang", titel: n > 0 ? `Warteschlange (${n})` : "Warteschlange leer" }] : []),
      ];
    }
    case "protokoll": {
      const p = state.queue[Math.min(state.pos, state.queue.length - 1)];
      const da = state.pos < state.queue.length;
      if (!p) return [];
      const zeit = [p.tag, p.zeit].filter(Boolean).join(" ");
      return [
        { id: "absender", titel: "Absender", zeilen: [p.absender], fest: true },
        { id: "dienst", titel: da ? (setup.ziele?.find((z) => z.ip === p.ziel)?.name ?? "Ziel") : "Ziel", zeilen: da ? [p.ziel] : [], fest: true },
        da
          ? { id: "geraet", titel: `Nr. ${state.pos + 1}, ${zeit}`, brief: briefArt(setup, p), zeilen: setup.inhaltSpalte ? [p.verschluesselt ? salat(p.inhalt ?? "") : (p.inhalt ?? "")] : [], fest: true }
          : { id: "geraet", titel: "Alle Einträge gelesen" },
      ];
    }
    case "ausgabe": {
      const ips = adressen(setup);
      return [
        ...ips.map((ip, i): Schild => ({ id: i ? "b" : "a", titel: "", ip })),
        ...(ips.length > 1 ? ["Switch", "Router"].map((titel): Schild => ({ id: titel.toLowerCase(), titel, marke: ausgabe === titel ? "aktiv" : undefined })) : []),
      ];
    }
    default:
      return [];
  }
}
