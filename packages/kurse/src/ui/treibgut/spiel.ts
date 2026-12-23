/**
 * Treibgut: das Laufwerk des Spiels ohne React. Es hält Spielstand, Betrieb und 3D-Welt zusammen, zählt die Takte und
 * speichert. Die Seite liest es über `useSpiel` (Zähler `version`), die Welt bekommt jedes Bild direkt.
 */
import { apiRequest, ApiError } from "@app/src/api";
import { fromCode, toCode } from "../../course/code";
import { programFromWorkspace, workspaceForProgram } from "../../course/blockProgram";
import { countBlocks, validateProgram, type Program, type Task } from "../../course/engine";
import { spielAufgabe } from "../../treibgut/aufgabe";
import { auftraegeVon, auftrag, hatOffene, type Auftrag } from "../../treibgut/auftraege";
import { ausbau, ausbauStand, BAUM, GUT_NAME, ROBOTER_AB, ROBOTER_NAME, SCHIFFE } from "../../treibgut/baum";
import { Betrieb, messe, pannenZahl, pruefungOffen, type Flotte, type Messung } from "../../treibgut/betrieb";
import { aendere, aktive, ART, ART_NAME, dupliziere, findeProgramm, legeAn, MAX_CODE, passtHinein, fassungSprache, trageEin, type Fassung, type Programm, type Sprache } from "../../treibgut/programme";
import { bewerte, fehltImFluss, laufe, zuVieleBloecke, type Ergebnis, type Fehlbetrag } from "../../treibgut/pruefe";
import { gleichesProgramm, textsprache, uebersetze } from "../../treibgut/sprachen";
import { neuerStand, pruefeStand, type Spielstand } from "../../treibgut/stand";
import { neueWimpel, WIMPEL } from "../../treibgut/wimpel";
import { hat, neueBucht, ROBOTER, type Gut, type Lager, type RoboterId, type Tat, type Werft } from "../../treibgut/welt";
import type { Sicht, Szene } from "./szene";

export type Tempo = 1 | 4 | 16 | 64;
const TAKTE_JE_SEKUNDE: Record<Tempo, number> = { 1: 0.8, 4: 3.2, 16: 12, 64: 50 };
export interface Fehler { text: string; nodeId?: string; zeile?: number }
export interface Lauf { programm: string; code: string; sprache: Sprache; program: Program }
export interface TestErgebnis { messung: Messung; roboter: RoboterId[]; ohne: { roboter: RoboterId; text: string }[] }
export type KaufAntwort = { art: "gekauft"; id: string } | { art: "stapellauf"; id: string } | { art: "pruefung"; id: string; offen: { gut: Gut; ist: number; soll: number }[]; test: TestErgebnis } | { art: "nein" };
/** Ein Lauf in der Übungsbucht */
export interface Bucht {
  /** Welche Strecke des Auftrags gerade im Wasser ist */
  nr: number;
  stand: "bereit" | "laeuft" | "ende";
  ergebnis?: Ergebnis;
  /** Bahn des Greifers in jedem Takt, für die Flusskarte */
  spur: number[];
  /** Gefangenes und Pannen für die Flusskarte */
  marken: { t: number; b: number; ok: boolean }[];
  /** Die erste Panne im Lauf */
  panne?: { takt: number; text: string };
}
/** Was nach einem geschafften Auftrag dran ist */
export type Weiter = { art: "auftrag"; id: string } | { art: "ausbau"; id: string } | { art: "baum" } | { art: "fluss" };
interface Lage { betrieb: Betrieb; laeufe: Partial<Record<RoboterId, Lauf>>; fehler: Partial<Record<RoboterId, Fehler>>; ergebnis: Spiel["ergebnis"] }
export type SpeicherStand = "gespeichert" | "offen" | "fehler" | "vorfuehrung";

const lesStreifen = (): boolean => { try { return localStorage.getItem("treibgut.streifen") !== "0"; } catch { return true; } };
const zeileVon = (nodeId?: string) => (nodeId?.startsWith("line:") ? Number(nodeId.slice(5)) : undefined);
export const roboterDa = (stand: Spielstand, r: RoboterId): boolean => ROBOTER_AB[r] === null || hat(stand.werft, ROBOTER_AB[r]!);
/** Reihenfolge der Reiter: so, wie die Roboter ins Spiel kommen */
export const REITER: readonly RoboterId[] = ["steg", "steg2", "werkbank", "floss"];

export class Spiel {
  stand: Spielstand;
  betrieb: Betrieb;
  revision: number;
  /** Fluss läuft */
  laeuft = true;
  tempo: Tempo = 1;
  roboter: RoboterId = "steg";
  sicht: Sicht = "fluss";
  /** gestartete Fassung je Roboter */
  laeufe: Partial<Record<RoboterId, Lauf>> = {};
  fehler: Partial<Record<RoboterId, Fehler>> = {};
  ergebnis: Partial<Record<RoboterId, { gut: Lager; pannen: number; vorher?: Fassung; nr: number }>> = {};
  speicher: SpeicherStand = "gespeichert";
  vorfuehrung = false;
  /** steigt, wenn der Text eines Programms von außen kommt (Bibliothek): Der Editor lädt neu. */
  ladung = 0;
  /** Stapellauf läuft: keine Eingaben */
  feier = false;
  /** Taktstreifen auf dem Wasser */
  streifen = lesStreifen();
  version = 0;
  /** Gesetzt, solange in der Übungsbucht gespielt wird */
  bucht: Bucht | null = null;
  /** Letzte Messung für einen Auftrag im freien Fluss */
  flussMessung: { gut: Lager; fehlt: Fehlbetrag[] } | null = null;
  meldung: (text: string, dauer?: number) => void = () => {};
  konflikt: () => void = () => {};

  private szene: Szene | null = null;
  private hoerer = new Set<() => void>();
  private phase = 1;
  private bildId = 0;
  private zuletzt = 0;
  private gemeldet = 0;
  private einzeln = 0;
  private uhrwerk: number | undefined;
  private sendet: Promise<void> | null = null;
  private schmutzig = false;
  private echt: { stand: Spielstand; revision: number } | null = null;
  private tot = false;
  /** Der freie Fluss wartet hier, solange die Bucht dran ist. */
  private draussen: Lage | null = null;
  /** Nach dem Ende eines Laufs fließt es noch kurz weiter, damit der letzte Fang im Lager ankommt. */
  private nachlauf = 0;
  private zahl: { schluessel: unknown; n: number | null } = { schluessel: null, n: null };

  constructor(stand: Spielstand | null, revision: number) {
    this.stand = stand ?? neuerStand();
    this.revision = revision;
    this.betrieb = new Betrieb(this.stand.werft);
    this.richteEin();
  }

  // ---------------------------------------------------------------- Aufträge
  get auftrag(): Auftrag { return auftrag(this.stand.auftrag)!; }
  /** Gibt es den freien Fluss schon? */
  get flussOffen(): boolean { return hat(this.stand.werft, "jolle"); }
  /** Die Werft, die gerade zu sehen ist */
  get werft(): Werft { return this.betrieb.werft; }
  get auftragGeschafft(): boolean { return this.stand.geschafft.includes(this.stand.auftrag); }
  /** Stellt Bucht oder freien Fluss her, passend zum Auftrag. */
  private richteEin() {
    const a = this.auftrag;
    if (this.stand.frei || a.fluss) {
      if (this.draussen) ({ betrieb: this.betrieb, laeufe: this.laeufe, fehler: this.fehler, ergebnis: this.ergebnis } = this.draussen);
      this.draussen = null;
      this.bucht = null;
      this.phase = 1;
    } else {
      this.draussen ??= { betrieb: this.betrieb, laeufe: this.laeufe, fehler: this.fehler, ergebnis: this.ergebnis };
      this.ergebnis = {};
      this.fuelleBucht(0);
    }
    if (!this.stand.frei) this.roboter = a.roboter;
    this.flussMessung = null;
    this.ersteProgramme();
    this.ladung++;
    this.szene?.setze(this.werft);
    this.setzeSicht(this.roboter === "werkbank" ? "werkbank" : this.roboter === "floss" ? "kanal" : "fluss");
  }
  private fuelleBucht(nr: number) {
    const ab = Object.fromEntries(Object.keys(this.stand.werft.ab).map((id) => [id, -999]));
    this.betrieb = new Betrieb(neueBucht(this.auftrag.strecken[nr], ab));
    this.laeufe = {};
    this.fehler = {};
    this.bucht = { nr, stand: "bereit", spur: [], marken: [] };
    this.phase = 1;
    this.nachlauf = 0;
  }
  /** Zurück an den Anfang der Strecke */
  vonVorn() {
    if (!this.bucht) return;
    this.fuelleBucht(this.bucht.nr);
    this.szene?.setze(this.werft);
    this.melde();
  }
  /** Eine andere Strecke des Auftrags ansehen */
  zeigeStrecke(nr: number) {
    if (!this.bucht || !this.auftrag.strecken[nr]) return;
    this.fuelleBucht(nr);
    this.szene?.setze(this.werft);
    this.melde();
  }
  waehleAuftrag(id: string) {
    if (!auftrag(id)) return;
    this.stand.auftrag = id;
    this.stand.frei = false;
    this.beruehrt();
    this.richteEin();
    this.melde();
  }
  setzeFrei(frei: boolean) {
    if (frei === this.stand.frei) return;
    this.stand.frei = frei;
    this.beruehrt();
    this.richteEin();
    this.melde();
  }
  weiter(): Weiter {
    const a = this.auftrag;
    const naechster = auftraegeVon(a.ausbau).find((x) => !this.stand.geschafft.includes(x.id)) ?? BAUM.filter((b) => hat(this.stand.werft, b.id)).flatMap((b) => auftraegeVon(b.id)).find((x) => !this.stand.geschafft.includes(x.id));
    if (naechster) return { art: "auftrag", id: naechster.id };
    const frei = BAUM.find((b) => !Object.keys(b.preis).length && this.ausbauStand(b.id) === "kaufbar");
    if (frei) return { art: "ausbau", id: frei.id };
    return BAUM.some((b) => this.ausbauStand(b.id) === "kaufbar") || (!this.bucht && !this.flussOffen) ? { art: "baum" } : { art: "fluss" };
  }
  ausbauStand(id: string) {
    const w = this.stand.werft;
    return id === "start" ? "da" as const : ausbauStand(ausbau(id)!, w.ab, w.lager, hatOffene(this.stand.geschafft));
  }
  private schaffe() {
    if (this.auftragGeschafft) return;
    this.stand.geschafft = [...this.stand.geschafft, this.stand.auftrag];
    this.beruehrt(1000);
  }
  /** Belegte Steckplätze des Programms im Editor; null, solange der Text nicht lesbar ist */
  steckplaetze(): number | null {
    const p = this.programm();
    if (!p) return 0;
    const schluessel = p.sprache === "blocks" && p.bloecke !== undefined ? p.bloecke : p.code;
    if (this.zahl.schluessel !== schluessel) {
      let n: number | null = null;
      try { n = countBlocks(p.sprache === "blocks" && p.bloecke !== undefined ? programFromWorkspace(p.bloecke, { allowLoose: true }) : fromCode(p.code, textsprache(p.sprache), this.aufgabe(this.roboter))); } catch { /* unfertig */ }
      this.zahl = { schluessel, n };
    }
    return this.zahl.n;
  }
  private starteBucht(r: RoboterId, p: Programm, program: Program) {
    const a = this.auftrag;
    if (zuVieleBloecke(a, program)) throw new Error(`Dein Programm hat ${countBlocks(program)} Blöcke, der Steuerkasten nur ${a.bloecke} Steckplätze. Finde ein kürzeres Programm.`);
    const ab = this.stand.werft.ab;
    // Zu sehen ist immer eine Strecke, die noch nicht klappt. Klappen alle, ist der Auftrag geschafft.
    const klappt = a.strecken.map((s) => laufe(a, s, program, ab).geschafft);
    const alt = this.bucht!.nr as number;
    this.fuelleBucht(klappt[alt] && klappt.includes(false) ? klappt.indexOf(false) : alt);
    this.szene?.setze(this.werft);
    this.betrieb.starte(r, program);
    this.bucht!.stand = "laeuft";
    this.laeufe[r] = { programm: p.id, code: p.code, sprache: p.sprache, program };
    this.stand.programme = aendere(this.stand.programme, p.id, { logbuch: trageEin(p, Date.now()).logbuch });
    this.beruehrt();
  }
  /** Nach jedem Takt in der Bucht: Karte weiterschreiben, Ende erkennen */
  private pruefeBucht(taten: readonly Tat[]) {
    const b = this.bucht;
    if (!b || b.stand !== "laeuft") return;
    const a = this.auftrag;
    const s = a.strecken[b.nr];
    const w = this.werft;
    const t = w.uhr - (s.uhr ?? 0);
    const bahn = a.roboter === "steg2" ? w.bahn.steg2 : w.bahn.steg;
    for (const tat of taten) {
      const jetzt = tat.takt - (s.uhr ?? 0);
      if (tat.name === "grasp" || tat.name === "scoop") b.marken.push({ t: jetzt, b: bahn, ok: tat.ok });
      if (!tat.ok) b.panne ??= { takt: jetzt, text: tat.text ?? "Das ging daneben." };
    }
    b.spur[t] = bahn;
    const e = bewerte(a, s, w, this.betrieb.motoren[a.roboter]);
    if (!e.ende) return;
    b.stand = "ende";
    b.ergebnis = e;
    this.nachlauf = 2;
    const motor = this.betrieb.motoren[a.roboter];
    if (motor?.stand === "laeuft") motor.stand = "fertig";
    if (e.geschafft) { this.schaffe(); this.szene?.jubel(); }
    this.melde();
  }

  // ---------------------------------------------------------------- Anbindung
  abonniere = (f: () => void) => { this.hoerer.add(f); return () => { this.hoerer.delete(f); }; };
  lesen = () => this.version;
  melde() { this.version++; this.gemeldet = performance.now(); this.hoerer.forEach((f) => f()); }
  verbinde(szene: Szene | null) {
    this.szene = szene;
    if (szene) { szene.setze(this.werft); szene.sicht(this.sicht, true); szene.streifen(this.streifen); }
  }
  beginne() {
    this.tot = false;
    this.zuletzt = performance.now();
    const bild = (jetzt: number) => {
      if (this.tot) return;
      this.bildId = requestAnimationFrame(bild);
      const dt = Math.min(0.1, (jetzt - this.zuletzt) / 1000);
      this.zuletzt = jetzt;
      this.schreite(dt);
      if (this.laeuft && jetzt - this.gemeldet > 140) this.melde();
    };
    this.bildId = requestAnimationFrame(bild);
    this.uhrwerk = window.setInterval(() => { if (this.laeuft && this.betrieb.laeuft()) this.schmutzig = true; void this.speichere(); }, 30_000);
  }
  ende() {
    this.tot = true;
    cancelAnimationFrame(this.bildId);
    window.clearInterval(this.uhrwerk);
    window.clearTimeout(this.bald);
    void this.speichere();
  }

  /** Rechnet die nötigen Takte und zeichnet ein Bild. */
  private schreite(dt: number) {
    const w = () => this.werft;
    const fliesst = !this.bucht || this.bucht.stand === "laeuft" || this.nachlauf > 0;
    if ((this.laeuft || this.einzeln > 0 || (this.bucht?.stand === "ende" && this.nachlauf > 0)) && fliesst && !this.feier) {
      const laeuft = this.laeuft || this.bucht?.stand === "ende";
      this.phase += dt * (laeuft ? TAKTE_JE_SEKUNDE[this.tempo] : 1.2);
      const leise = this.laeuft && this.tempo >= 16;
      let runden = 0;
      while (this.phase >= 1 && runden < 6) {
        if (!laeuft && this.einzeln-- <= 0) { this.einzeln = 0; this.phase = 1; break; }
        if (this.bucht?.stand === "ende" && this.nachlauf-- <= 0) { this.nachlauf = 0; this.phase = 1; break; }
        this.phase -= 1;
        runden++;
        const vorher = REITER.map((r) => this.betrieb.motoren[r]?.stand);
        const taten: Tat[] = this.betrieb.takt();
        this.szene?.schritt(w(), taten, leise);
        this.pruefeBucht(taten);
        if (REITER.some((r, i) => this.betrieb.motoren[r]?.stand !== vorher[i])) this.pruefeMotoren();
      }
      if (runden >= 6) this.phase = Math.min(this.phase, 0.99);
      if (!this.laeuft) this.melde();
    } else this.phase = Math.min(1, this.phase + dt * 1.6);
    this.szene?.bild(w().uhr - 1.5 + this.phase, dt);
  }
  private pruefeMotoren() {
    for (const r of REITER) {
      const m = this.betrieb.motoren[r];
      if (m?.stand === "fehler" && !this.fehler[r]) this.fehler[r] = { text: m.fehler?.text ?? "Hier stimmt etwas nicht.", nodeId: m.fehler?.nodeId, zeile: zeileVon(m.fehler?.nodeId) };
    }
    this.melde();
  }

  // ---------------------------------------------------------------- Bedienung
  setzeLauf(an: boolean) { this.laeuft = an; if (an) this.einzeln = 0; this.melde(); }
  schrittWeiter() {
    // Im Einzelschritt beginnt auch ein neuer Lauf.
    if (this.bucht && this.bucht.stand !== "laeuft" && !this.starte(this.roboter)) return;
    this.laeuft = false;
    this.einzeln = 1;
    this.melde();
  }
  setzeTempo(t: Tempo) { this.tempo = t; this.laeuft = true; this.melde(); }
  setzeStreifen(an: boolean) {
    this.streifen = an;
    try { localStorage.setItem("treibgut.streifen", an ? "1" : "0"); } catch { /* ohne Speicher */ }
    this.szene?.streifen(an);
    this.melde();
  }
  setzeSicht(s: Sicht) { this.sicht = s; this.szene?.sicht(s); this.melde(); }
  waehle(r: RoboterId) {
    this.roboter = r;
    this.ersteProgramme();
    const s: Sicht = r === "werkbank" ? "werkbank" : r === "floss" ? "kanal" : "fluss";
    if (s !== this.sicht) this.setzeSicht(s);
    this.melde();
  }

  aufgabe(r: RoboterId): Task {
    const ab = this.stand.werft.ab;
    return { ...spielAufgabe(r, ab, this.stand.frei ? [] : this.auftrag.ohne), id: `treibgut-${r}-${Object.keys(ab).length}-${this.stand.frei ? "frei" : this.stand.auftrag}` };
  }
  programm(r: RoboterId = this.roboter): Programm | undefined { return findeProgramm(this.stand.programme, this.bucht || (!this.stand.frei && r === this.auftrag.roboter) ? this.stand.loesung[this.stand.auftrag] : this.stand.zuteilung[r]); }
  /** Neues Programm zu einem Auftrag: leer oder mit der eigenen Lösung eines früheren Auftrags */
  private auftragsProgramm(a: Auftrag): Programm | null {
    const vor = a.weiter && auftrag(a.weiter);
    const vorlage = vor ? findeProgramm(this.stand.programme, this.stand.loesung[vor.id]) : undefined;
    const zuletzt = [...this.stand.programme].sort((x, y) => y.geaendert - x.geaendert)[0];
    const sprache = vorlage?.sprache ?? zuletzt?.sprache ?? "blocks";
    const neu = legeAn(this.stand.programme, { name: a.titel, art: ART[a.roboter], sprache, code: vorlage?.code ?? (a.anfang && uebersetze(a.anfang, "python", textsprache(sprache))), bloecke: vorlage?.bloecke }, Date.now());
    if (!neu) { this.meldung("Deine Bibliothek ist voll. Wirf ein altes Programm in den Papierkorb."); return null; }
    this.stand.programme = neu.liste;
    return neu.programm;
  }
  /** Zu jedem Auftrag in der Bucht und zu jedem Roboter am Fluss gehört ein Programm. */
  private ersteProgramme() {
    const a = this.auftrag;
    if (!this.stand.frei) {
      const p = this.programm(a.roboter);
      const neu = p && !p.weg ? p : this.auftragsProgramm(a);
      if (neu) this.stand.loesung[a.id] = neu.id;
      if (this.bucht) return;
      if (neu) this.stand.zuteilung[a.roboter] = neu.id;
    }
    for (const r of REITER) {
      const p = this.programm(r);
      if (!roboterDa(this.stand, r) || (p && !p.weg)) continue;
      const sprache = this.programm(this.roboter)?.sprache ?? "blocks";
      const neu = legeAn(this.stand.programme, { name: `${ART_NAME[ART[r]]} 1`, art: ART[r], sprache }, Date.now());
      if (!neu) continue;
      this.stand.programme = neu.liste;
      this.stand.zuteilung[r] = neu.programm.id;
    }
  }
  aendereProgramm(id: string, neu: Partial<Programm>, vonAussen = false) {
    if (neu.code !== undefined && neu.code.length > MAX_CODE) { this.meldung("Dieses Programm ist zu lang. Teile es in zwei Programme."); return; }
    this.stand.programme = aendere(this.stand.programme, id, { ...neu, geaendert: Date.now() });
    if (neu.code !== undefined) for (const r of REITER) if (this.programm(r)?.id === id) delete this.fehler[r];
    if (vonAussen) this.ladung++;
    this.beruehrt();
    this.melde();
  }

  /** Liest das Programm so, wie es im Editor steht. Wirft mit einem Satz für das Kind. */
  lies(r: RoboterId, p: Programm): Program {
    const task = this.aufgabe(r);
    const program = p.sprache === "blocks" && p.bloecke !== undefined ? programFromWorkspace(p.bloecke, { allowLoose: true }) : fromCode(p.code, textsprache(p.sprache), task);
    validateProgram(program, task);
    return program;
  }
  private leseFehler(e: unknown): Fehler {
    const d = e as Error & { nodeId?: string; line?: number };
    return { text: d.message, nodeId: d.nodeId, zeile: d.line ?? zeileVon(d.nodeId) };
  }

  starte(r: RoboterId): boolean {
    const p = this.programm(r);
    if (!p) return false;
    delete this.fehler[r];
    delete this.ergebnis[r];
    try {
      const program = this.lies(r, p);
      if (!program.length) throw new Error(p.sprache === "blocks" ? "Hänge zuerst einen Block an den Start-Block." : "Schreibe zuerst einen Befehl.");
      if (this.bucht) {
        this.starteBucht(r, p, program);
        this.laeuft = true;
        this.melde();
        return true;
      }
      this.betrieb.starte(r, program);
      this.laeufe[r] = { programm: p.id, code: p.code, sprache: p.sprache, program };
      this.laeuft = true;
      this.melde();
      // Erst zeigen, dann im Testbecken messen: Der Greifer soll sofort loslegen.
      window.setTimeout(() => this.werteAus(r), 60);
      return true;
    } catch (e) {
      this.fehler[r] = this.leseFehler(e);
      this.melde();
      return false;
    }
  }
  starteAlle() { for (const r of REITER) if (roboterDa(this.stand, r) && this.programm(r)?.code.trim()) this.starte(r); }
  halte(r: RoboterId) { if (this.bucht) { this.vonVorn(); return; } this.betrieb.halte(r); delete this.laeufe[r]; delete this.fehler[r]; this.melde(); }
  halteAlle() { for (const r of REITER) this.halte(r); }

  /** Misst die gestartete Fassung (Anteil dieses Roboters) und trägt sie ins Logbuch ein. */
  private werteAus(r: RoboterId) {
    const lauf = this.laeufe[r];
    const p = lauf && findeProgramm(this.stand.programme, lauf.programm);
    if (!lauf || !p || this.tot || this.bucht) return;
    const flotte: Flotte = Object.fromEntries(REITER.flatMap((x) => (this.laeufe[x] ? [[x, this.laeufe[x]!.program]] : [])));
    const m = messe(flotte, this.stand.werft.ab, this.stand.frei ? 0 : this.auftrag.anlauf);
    const gut = m.von[r]!;
    const eigenePannen = Object.keys(flotte).length === 1 ? pannenZahl(m.pannen) : pannenZahl(messe({ [r]: lauf.program }, this.stand.werft.ab).pannen);
    const neu = trageEin({ ...p, code: lauf.code, sprache: lauf.sprache }, Date.now(), gut, eigenePannen);
    const vorher = neu.logbuch.slice(0, -1).filter((f) => f.werte).at(-1);
    this.stand.programme = aendere(this.stand.programme, p.id, { logbuch: neu.logbuch });
    this.ergebnis[r] = { gut, pannen: eigenePannen, vorher, nr: neu.logbuch.at(-1)!.nr };
    const ziel = this.auftrag.fluss;
    if (ziel && !this.stand.frei) {
      this.flussMessung = { gut: m.gut, fehlt: fehltImFluss(ziel, m.gut) };
      if (!this.flussMessung.fehlt.length) { this.schaffe(); this.szene?.jubel(); }
    }
    this.holeWimpel(flotte, m);
    this.beruehrt();
    this.melde();
  }
  private holeWimpel(flotte: Flotte, m: Messung) {
    const neu = neueWimpel(this.stand, flotte, m);
    if (!neu.length) return;
    this.stand.wimpel = [...this.stand.wimpel, ...neu];
    this.meldung(neu.length === 1 ? `Neuer Wimpel: ${WIMPEL.find((w) => w.id === neu[0])!.name}` : `${neu.length} neue Wimpel. Du findest sie bei der Fahne.`);
  }

  /** Testbecken: alle zugeteilten Programme zusammen, 100 Takte, ohne den Fluss draußen zu berühren */
  teste(): TestErgebnis {
    const flotte: Flotte = {};
    const ohne: TestErgebnis["ohne"] = [];
    for (const r of REITER) {
      if (!roboterDa(this.stand, r)) continue;
      const p = this.programm(r);
      try {
        const program = p && this.lies(r, p);
        if (program?.length) flotte[r] = program;
        else ohne.push({ roboter: r, text: "hat noch kein Programm" });
      } catch (e) { ohne.push({ roboter: r, text: (e as Error).message }); }
    }
    const messung = messe(flotte, this.stand.werft.ab);
    this.holeWimpel(flotte, messung);
    this.melde();
    return { messung, roboter: Object.keys(flotte) as RoboterId[], ohne };
  }

  kaufe(id: string): KaufAntwort {
    const a = ausbau(id);
    const w = this.stand.werft;
    if (!a || this.ausbauStand(id) !== "kaufbar") return { art: "nein" };
    if (a.pruefung) {
      const test = this.teste();
      const offen = pruefungOffen(a.pruefung, test.messung);
      if (offen.length) return { art: "pruefung", id, offen, test };
    }
    for (const [g, n] of Object.entries(a.preis) as [Gut, number][]) w.lager[g] -= n;
    // Neues Treibgut kommt von links in den Fluss, statt mitten im Bild aufzutauchen.
    w.ab[id] = w.uhr + 12;
    this.beruehrt(1500);
    const erster = auftraegeVon(id)[0];
    if (erster) { this.stand.auftrag = erster.id; this.stand.frei = false; }
    if (!(SCHIFFE as readonly string[]).includes(id)) {
      this.richteEin();
      this.melde();
      return { art: "gekauft", id };
    }
    this.feier = true;
    this.sicht = "schiff";
    this.melde();
    return { art: "stapellauf", id };
  }
  feiere(id: string, fertig: () => void) {
    const schluss = () => { this.feier = false; this.richteEin(); fertig(); };
    if (this.szene) this.szene.stapellauf(id, schluss);
    else schluss();
  }
  gelesen(id: string) { if (!this.stand.gelesen.includes(id)) { this.stand.gelesen = [...this.stand.gelesen, id]; this.beruehrt(); this.melde(); } }

  // ---------------------------------------------------------------- Bibliothek
  neuesProgramm(r: RoboterId, vorlage?: { name: string; code: string }): Programm | null {
    const alt = this.programm(r);
    const sprache = alt?.sprache ?? "blocks";
    // Vorlagen stehen in Python
    const neu = legeAn(this.stand.programme, { name: vorlage?.name ?? (this.bucht ? this.auftrag.titel : undefined), art: ART[r], sprache, code: vorlage && uebersetze(vorlage.code, "python", textsprache(sprache)) }, Date.now());
    if (!neu) { this.meldung("Deine Bibliothek ist voll. Wirf ein altes Programm in den Papierkorb."); return null; }
    this.stand.programme = neu.liste;
    this.gib(r, neu.programm.id);
    return neu.programm;
  }
  gib(r: RoboterId, id: string) {
    if (!this.stand.frei && r === this.auftrag.roboter) this.stand.loesung[this.stand.auftrag] = id;
    if (this.bucht) { this.fuelleBucht(this.bucht.nr); this.szene?.setze(this.werft); }
    else this.stand.zuteilung[r] = id;
    delete this.fehler[r];
    this.ladung++;
    this.beruehrt();
    this.melde();
  }
  kopiere(id: string): Programm | null {
    const neu = dupliziere(this.stand.programme, id, Date.now());
    if (!neu) { this.meldung("Deine Bibliothek ist voll."); return null; }
    this.stand.programme = neu.liste;
    this.beruehrt();
    this.melde();
    return neu.programm;
  }
  wirfWeg(id: string) {
    const p = findeProgramm(this.stand.programme, id);
    if (!p) return;
    this.stand.programme = aendere(this.stand.programme, id, { weg: Date.now() });
    for (const [a, x] of Object.entries(this.stand.loesung)) if (x === id) delete this.stand.loesung[a];
    for (const r of REITER) if (this.stand.zuteilung[r] === id) {
      if (this.bucht) { this.draussen?.betrieb.halte(r); delete this.draussen?.laeufe[r]; } else this.halte(r);
      const ersatz = aktive(this.stand.programme).find((x) => x.art === p.art);
      if (ersatz) this.stand.zuteilung[r] = ersatz.id; else delete this.stand.zuteilung[r];
    }
    this.ersteProgramme();
    this.ladung++;
    this.beruehrt();
    this.melde();
  }
  holZurueck(id: string) { this.stand.programme = this.stand.programme.map((p) => { if (p.id !== id) return p; const { weg: _weg, ...rest } = p; return rest; }); this.beruehrt(); this.melde(); }
  /** Alte Fassung in das Programm zurückholen. Was gerade darin steht, kommt vorher ins Logbuch. */
  holFassung(id: string, f: Fassung) {
    const p = findeProgramm(this.stand.programme, id);
    if (!p) return;
    const gesichert = p.code.trim() && p.logbuch.at(-1)?.code !== p.code ? trageEin(p, Date.now()) : p;
    // Die gewählte Sprache bleibt; nur wenn sich die Fassung nicht übersetzen lässt, kommt ihre eigene mit.
    let inhalt: Pick<Programm, "code" | "sprache">;
    try { inhalt = { sprache: p.sprache, code: uebersetze(f.code, fassungSprache(f), textsprache(p.sprache)) }; }
    catch { inhalt = { sprache: fassungSprache(f), code: f.code }; }
    this.stand.programme = aendere(this.stand.programme, id, { ...gesichert, ...inhalt, zweit: undefined, bloecke: undefined, geaendert: Date.now() });
    this.ladung++;
    this.beruehrt();
    this.melde();
  }
  /** Blöcke, Python und JavaScript: Gespeichert ist immer ein Text, alles andere entsteht daraus. */
  wechsleSprache(id: string, sprache: Sprache): boolean {
    const p = findeProgramm(this.stand.programme, id);
    if (!p || p.sprache === sprache) return true;
    const von = textsprache(p.sprache), nach = textsprache(sprache);
    let code = p.code;
    try {
      if (p.sprache !== "blocks" && p.code.trim()) fromCode(p.code, von, this.aufgabe(this.roboter));
      code = uebersetze(p.code, von, nach);
    } catch (e) {
      this.fehler[this.roboter] = this.leseFehler(e);
      this.melde();
      this.meldung(sprache === "blocks" ? "Im Text steckt noch ein Fehler. Danach werden daraus Blöcke." : "Im Text steckt noch ein Fehler. Danach kannst du die Sprache wechseln.");
      return false;
    }
    if (von === nach) { this.aendereProgramm(id, { sprache }, true); return true; }
    // Eigener Text mit Kommentaren von vorhin gilt weiter, wenn er noch dasselbe tut.
    if (p.zweit?.sprache === nach && gleichesProgramm(p.zweit.code, nach, code, nach)) code = p.zweit.code;
    for (const lauf of Object.values(this.laeufe)) if (lauf.programm === id && lauf.code === p.code) lauf.code = code;
    this.aendereProgramm(id, { sprache, code, zweit: { sprache: von, code: p.code } }, true);
    return true;
  }
  /** Meldung des Blockeditors: Text nur neu schreiben, wenn sich am Programm etwas geändert hat (Kommentare bleiben). */
  ausBloecken(id: string, program: Program, bloecke: unknown) {
    const p = findeProgramm(this.stand.programme, id);
    if (!p || p.sprache !== "blocks") return;
    const code = toCode(program, "python");
    let gleich = false;
    // Beide Seiten einmal durch die Blöcke geschickt: Der Text darf kürzer sein (range(0, 5) statt range(0, 5, 1)).
    try { gleich = toCode(programFromWorkspace(workspaceForProgram(fromCode(p.code, "python", this.aufgabe(this.roboter)))), "python") === code; } catch { /* unfertig */ }
    if (gleich && JSON.stringify(p.bloecke) === JSON.stringify(bloecke)) return;
    this.aendereProgramm(id, { bloecke, ...(gleich ? {} : { code }) });
  }

  // ---------------------------------------------------------------- Speichern
  private bald: number | undefined;
  private beruehrt(ms = 4000) {
    if (this.vorfuehrung) return;
    this.schmutzig = true;
    if (this.speicher === "gespeichert") this.speicher = "offen";
    window.clearTimeout(this.bald);
    this.bald = window.setTimeout(() => void this.speichere(), ms);
  }
  async speichere(): Promise<void> {
    if (this.sendet) { await this.sendet; if (this.schmutzig && !this.tot) return this.speichere(); }
    if (!this.schmutzig || this.vorfuehrung) return;
    this.schmutzig = false;
    this.sendet = (async () => {
      try {
        this.stand.programme = passtHinein(this.stand.programme);
        const r = await apiRequest<{ revision: number }>("PUT", "/api/treibgut", { stand: this.stand, revision: this.revision });
        this.revision = r.revision;
        this.speicher = this.schmutzig ? "offen" : "gespeichert";
      } catch (e) {
        if (e instanceof ApiError && e.status === 409) {
          const neu = pruefeStand(e.body?.stand);
          this.uebernimm(neu ?? neuerStand(), Number(e.body?.revision) || 0);
          this.konflikt();
        } else { this.schmutzig = true; this.speicher = "fehler"; }
      }
    })();
    await this.sendet;
    this.sendet = null;
    if (!this.tot) this.melde();
  }
  private uebernimm(stand: Spielstand, revision: number) {
    this.stand = stand;
    this.revision = revision;
    this.betrieb = new Betrieb(stand.werft);
    this.laeufe = {};
    this.fehler = {};
    this.ergebnis = {};
    this.draussen = null;
    this.bucht = null;
    this.roboter = "steg";
    this.speicher = this.vorfuehrung ? "vorfuehrung" : "gespeichert";
    this.richteEin();
  }
  /** Lehrkraft: eine Stufe ausprobieren, ohne den eigenen Stand zu verändern */
  async fuehreVor(stand: Spielstand) {
    if (!this.vorfuehrung) { await this.speichere(); this.echt = { stand: this.stand, revision: this.revision }; }
    this.vorfuehrung = true;
    this.uebernimm(stand, 0);
  }
  beendeVorfuehrung() {
    if (!this.echt) return;
    this.vorfuehrung = false;
    this.uebernimm(this.echt.stand, this.echt.revision);
    this.echt = null;
  }
}

/** „12 Holz und 3 Flaschen“ */
export function gueterText(g: Partial<Lager>): string {
  const teile = (Object.keys(g) as Gut[]).filter((k) => g[k]).map((k) => `${g[k]} ${GUT_NAME[k]}`);
  return teile.length ? (teile.length === 1 ? teile[0] : `${teile.slice(0, -1).join(", ")} und ${teile.at(-1)}`) : "nichts";
}
export { ROBOTER, ROBOTER_NAME };
