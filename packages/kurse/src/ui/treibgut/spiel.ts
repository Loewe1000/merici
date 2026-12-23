/**
 * Treibgut: das Laufwerk des Spiels ohne React. Es hält Spielstand, Betrieb und 3D-Welt zusammen, zählt die Takte und
 * speichert. Die Seite liest es über `useSpiel` (Zähler `version`), die Welt bekommt jedes Bild direkt.
 */
import { apiRequest, ApiError } from "@app/src/api";
import { fromCode, toCode } from "../../course/code";
import { programFromWorkspace, workspaceForProgram } from "../../course/blockProgram";
import { validateProgram, type Program, type Task } from "../../course/engine";
import { spielAufgabe } from "../../treibgut/aufgabe";
import { ausbau, ausbauStand, GUT_NAME, ROBOTER_AB, ROBOTER_NAME, SCHIFFE } from "../../treibgut/baum";
import { Betrieb, messe, pannenZahl, pruefungOffen, type Flotte, type Messung } from "../../treibgut/betrieb";
import { aendere, aktive, ART, ART_NAME, dupliziere, findeProgramm, legeAn, MAX_CODE, passtHinein, fassungSprache, trageEin, type Fassung, type Programm, type Sprache } from "../../treibgut/programme";
import { gleichesProgramm, textsprache, uebersetze } from "../../treibgut/sprachen";
import { neuerStand, pruefeStand, type Spielstand } from "../../treibgut/stand";
import { neueWimpel, WIMPEL } from "../../treibgut/wimpel";
import { hat, ROBOTER, type Gut, type Lager, type RoboterId, type Tat } from "../../treibgut/welt";
import type { Sicht, Szene } from "./szene";

export type Tempo = 1 | 4 | 16 | 64;
const TAKTE_JE_SEKUNDE: Record<Tempo, number> = { 1: 1.4, 4: 5, 16: 20, 64: 90 };
export interface Fehler { text: string; nodeId?: string; zeile?: number }
export interface Lauf { programm: string; code: string; sprache: Sprache; program: Program }
export interface TestErgebnis { messung: Messung; roboter: RoboterId[]; ohne: { roboter: RoboterId; text: string }[] }
export type KaufAntwort = { art: "gekauft"; id: string } | { art: "stapellauf"; id: string } | { art: "pruefung"; id: string; offen: { gut: Gut; ist: number; soll: number }[]; test: TestErgebnis } | { art: "nein" };
export type SpeicherStand = "gespeichert" | "offen" | "fehler" | "vorfuehrung";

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
  version = 0;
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

  constructor(stand: Spielstand | null, revision: number) {
    this.stand = stand ?? neuerStand();
    this.revision = revision;
    this.betrieb = new Betrieb(this.stand.werft);
    this.ersteProgramme();
  }

  // ---------------------------------------------------------------- Anbindung
  abonniere = (f: () => void) => { this.hoerer.add(f); return () => { this.hoerer.delete(f); }; };
  lesen = () => this.version;
  melde() { this.version++; this.gemeldet = performance.now(); this.hoerer.forEach((f) => f()); }
  verbinde(szene: Szene | null) {
    this.szene = szene;
    if (szene) { szene.setze(this.stand.werft); szene.sicht(this.sicht, true); }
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
    const w = () => this.stand.werft;
    if ((this.laeuft || this.einzeln > 0) && !this.feier) {
      this.phase += dt * (this.laeuft ? TAKTE_JE_SEKUNDE[this.tempo] : 1.6);
      const leise = this.laeuft && this.tempo >= 16;
      let runden = 0;
      while (this.phase >= 1 && runden < 6) {
        if (!this.laeuft && this.einzeln-- <= 0) { this.einzeln = 0; this.phase = 1; break; }
        this.phase -= 1;
        runden++;
        const vorher = REITER.map((r) => this.betrieb.motoren[r]?.stand);
        const taten: Tat[] = this.betrieb.takt();
        this.szene?.schritt(w(), taten, leise);
        if (REITER.some((r, i) => this.betrieb.motoren[r]?.stand !== vorher[i])) this.pruefeMotoren();
      }
      if (runden === 6) this.phase = Math.min(this.phase, 0.99);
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
  schrittWeiter() { this.laeuft = false; this.einzeln = 1; this.melde(); }
  setzeTempo(t: Tempo) { this.tempo = t; this.laeuft = true; this.melde(); }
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
    return { ...spielAufgabe(r, ab), id: `treibgut-${r}-${Object.keys(ab).length}` };
  }
  programm(r: RoboterId = this.roboter): Programm | undefined { return findeProgramm(this.stand.programme, this.stand.zuteilung[r]); }
  /** Jeder Roboter, den es schon gibt, hat ein Programm. */
  private ersteProgramme() {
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
    if (neu.code !== undefined) for (const r of REITER) if (this.stand.zuteilung[r] === id) delete this.fehler[r];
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
  halte(r: RoboterId) { this.betrieb.halte(r); delete this.laeufe[r]; delete this.fehler[r]; this.melde(); }
  halteAlle() { for (const r of REITER) this.halte(r); }

  /** Misst die gestartete Fassung (Anteil dieses Roboters) und trägt sie ins Logbuch ein. */
  private werteAus(r: RoboterId) {
    const lauf = this.laeufe[r];
    const p = lauf && findeProgramm(this.stand.programme, lauf.programm);
    if (!lauf || !p || this.tot) return;
    const flotte: Flotte = Object.fromEntries(REITER.flatMap((x) => (this.laeufe[x] ? [[x, this.laeufe[x]!.program]] : [])));
    const m = messe(flotte, this.stand.werft.ab);
    const gut = m.von[r]!;
    const eigenePannen = Object.keys(flotte).length === 1 ? pannenZahl(m.pannen) : pannenZahl(messe({ [r]: lauf.program }, this.stand.werft.ab).pannen);
    const neu = trageEin({ ...p, code: lauf.code, sprache: lauf.sprache }, Date.now(), gut, eigenePannen);
    const vorher = neu.logbuch.slice(0, -1).filter((f) => f.werte).at(-1);
    this.stand.programme = aendere(this.stand.programme, p.id, { logbuch: neu.logbuch });
    this.ergebnis[r] = { gut, pannen: eigenePannen, vorher, nr: neu.logbuch.at(-1)!.nr };
    this.holeWimpel(flotte, m);
    this.beruehrt();
    this.melde();
  }
  private holeWimpel(flotte: Flotte, m: Messung) {
    const neu = neueWimpel(this.stand, flotte, m);
    if (!neu.length) return;
    this.stand.wimpel = [...this.stand.wimpel, ...neu];
    this.meldung(neu.length === 1 ? `Neuer Wimpel: ${WIMPEL.find((w) => w.id === neu[0])!.name}` : `${neu.length} neue Wimpel`);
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
    if (!a || ausbauStand(a, w.ab, w.lager) !== "kaufbar") return { art: "nein" };
    if (a.pruefung) {
      const test = this.teste();
      const offen = pruefungOffen(a.pruefung, test.messung);
      if (offen.length) return { art: "pruefung", id, offen, test };
    }
    for (const [g, n] of Object.entries(a.preis) as [Gut, number][]) w.lager[g] -= n;
    // Neues Treibgut kommt von links in den Fluss, statt mitten im Bild aufzutauchen.
    w.ab[id] = w.uhr + 12;
    this.beruehrt(1500);
    if (!(SCHIFFE as readonly string[]).includes(id)) {
      this.ersteProgramme();
      this.szene?.setze(w);
      if (a.roboter) this.waehle(a.roboter);
      this.melde();
      return { art: "gekauft", id };
    }
    this.feier = true;
    this.sicht = "schiff";
    this.melde();
    return { art: "stapellauf", id };
  }
  feiere(id: string, fertig: () => void) {
    const schluss = () => { this.feier = false; this.szene?.setze(this.stand.werft); this.setzeSicht("fluss"); fertig(); };
    if (this.szene) this.szene.stapellauf(id, schluss);
    else schluss();
  }
  gelesen(id: string) { if (!this.stand.gelesen.includes(id)) { this.stand.gelesen = [...this.stand.gelesen, id]; this.beruehrt(); this.melde(); } }

  // ---------------------------------------------------------------- Bibliothek
  neuesProgramm(r: RoboterId, vorlage?: { name: string; code: string }): Programm | null {
    const alt = this.programm(r);
    const sprache = alt?.sprache ?? "blocks";
    // Vorlagen stehen in Python
    const neu = legeAn(this.stand.programme, { name: vorlage?.name, art: ART[r], sprache, code: vorlage && uebersetze(vorlage.code, "python", textsprache(sprache)) }, Date.now());
    if (!neu) { this.meldung("Deine Bibliothek ist voll. Wirf ein altes Programm in den Papierkorb."); return null; }
    this.stand.programme = neu.liste;
    this.gib(r, neu.programm.id);
    return neu.programm;
  }
  gib(r: RoboterId, id: string) {
    this.stand.zuteilung[r] = id;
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
    for (const r of REITER) if (this.stand.zuteilung[r] === id) {
      this.halte(r);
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
    this.roboter = "steg";
    this.phase = 1;
    this.ladung++;
    this.speicher = this.vorfuehrung ? "vorfuehrung" : "gespeichert";
    this.ersteProgramme();
    this.szene?.setze(stand.werft);
    this.setzeSicht("fluss");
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
