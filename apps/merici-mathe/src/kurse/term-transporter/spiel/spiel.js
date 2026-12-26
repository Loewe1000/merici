// Eine Halle spielen: Bänder ziehen, Pakete schicken, letztes Paket voraussagen.

import { zahlText, wertBei, ladung } from "./band.js";
import { baue, gesetzt, mathe } from "./html.js";
import { konfettiRegen } from "./konfetti.js";
import { neueZahlen } from "./level.js";
import { LEER, amTor, anfassen, benutzt, fahrplan, gebaut, lege, loslassen, luecke, nimmWeg, teilBei, teile, ziehe } from "./netz.js";
import { tipp, tippZurFrage } from "./tipps.js";
import { standText } from "../../spielwerk/stand.js";

const gerade = (t) => t;
const TEMPO = 200; // Millisekunden je Feld: langsam genug, um jede Rechnung mitzulesen
const SCHNELL = 3;
export const ZURUECK = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 5 4 9l4 4"/><path d="M4 9h10a5 5 0 0 1 0 10h-4"/></svg>';
const VOR = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M3 5.5v13l8.5-6.5zM12.5 5.5v13L21 12z"/></svg>';
const gleich = (p, q) => p && q && p[0] === q[0] && p[1] === q[1];

export class Hallenspiel {
  /**
   * `blatt` ist das Element mit dem Gerüst aus index.js. `melde` sagt weiter, was
   * das Kind tut: tipp(level, stufe), versuch(level) für jeden Fehlversuch,
   * geschafft(level, { vorhersage }) und weiter(level).
   */
  constructor(blatt, szene, klang, melde) {
    Object.assign(this, { blatt, szene, klang, melde, lauf: 0, marken: new Map() });
    const frei = this.$("frei");
    szene.setzeFreiraum(() => {
      const [r, b] = [frei.getBoundingClientRect(), blatt.getBoundingClientRect()];
      return { x: r.left - b.left + 4, y: r.top - b.top + 4, breite: Math.max(60, r.width - 8), hoehe: Math.max(60, r.height - 8) };
    });
    this.waechter = new ResizeObserver(() => szene.passeAn());
    this.waechter.observe(frei);
    this.karte = baue("div", "", undefined, { id: "tippkarte", role: "status", hidden: true });
    this.$("spiel").append(this.karte);
    this.$("tippKnopf").addEventListener("click", () => this.zeigeTipp());
    const flaeche = this.$("szene");
    flaeche.addEventListener("pointerdown", (e) => this.runter(e));
    flaeche.addEventListener("pointermove", (e) => this.bewegt(e));
    for (const art of ["pointerup", "pointercancel"]) flaeche.addEventListener(art, (e) => this.hoch(e));
    this.hoere = (e) => this.taste(e);
    addEventListener("keydown", this.hoere);
  }

  $(id) { return this.blatt.querySelector(`#${id}`); }

  /** Kurzer Stand für „Fehler melden“: Lage, Hinweise, Tafel und das gebaute Netz */
  standText() {
    return standText([
      ["Level", this.$("name")], ["Lage", this.zustand ?? ""], ["Hinweis", this.$("meldung")], ["Tipp", this.karte], ["Tafel", this.$("tafel")], ["Bedienfeld", this.$("leiste")],
      ["Netz", this.netz ? JSON.stringify(this.netz) : "", 700],
    ]);
  }

  beende() {
    this.lauf++;
    this.waechter.disconnect();
    removeEventListener("keydown", this.hoere);
    this.szene.beende();
  }

  starte(level) {
    this.lauf++;
    this.vergissTipp();
    this.unterwegs = false;
    this.schnell = false;
    this.frageAn = level.frage ?? level.ausgaenge[0].name;
    this.blatt.classList.remove("unterwegs");
    this.level = level;
    this.netz = LEER;
    this.verlauf = [];
    this.zug = null;
    this.zuerst = null;
    this.ergebnisse = {}; // `${ausgang}:${x}` -> { wert, gut }
    this.marken.clear();
    this.szene.baue(level);
    this.szene.zeige(LEER);
    this.szene.warte(level.proben.map(String));
    if (!level.dach) this.beschrifte("tor", "Tor");
    this.gefunden = this.gefunden?.level === level ? this.gefunden : { level, wege: new Map() };
    if (level.ausgaenge.length === 1) this.beschrifte(level.ausgaenge[0].name, "Ausgang"); // sonst steht A oder B darauf
    this.torzahl = baue("div", "marke", "", { hidden: true });
    this.szene.hefte(this.torzahl, () => (level.dach ? this.szene.ueber([level.tor[0] - 0.5, level.tor[1]], 0.75, -1.85) : this.szene.ueber(level.tor, 0.9, -0.62)));
    this.hand = baue("div", "zieh", "<span>●</span>");
    this.szene.hefte(this.hand, () => this.szene.ueber([level.tor[0] + (level.dach ? 0.4 : 0), level.tor[1]], 0.4));
    this.$("name").innerHTML = `<span class="nr">${level.id}</span> <span class="titel">${level.name}</span>`;
    this.$("text").innerHTML = mathe(level.text);
    this.sage("");
    this.setze("bau");
    this.zeichneTafel();
  }

  beschrifte(id, text) {
    const t = teile(this.level, this.netz).find((q) => q.id === id);
    this.szene.hefte(baue("div", "spurname", text), () => this.szene.ueber(t.ort, 0, 0.72));
  }

  setze(zustand) {
    // Eine neue Lage: Der offene Tipp spricht noch von der alten
    const lage = (z) => (z === "schritt" ? "fahrt" : z);
    if (lage(zustand) !== lage(this.zustand)) this.schliesseTipp();
    if (zustand === "frage") this.stufe = 1;
    this.zustand = zustand;
    this.blatt.dataset.zustand = zustand;
    this.hand.hidden = zustand !== "bau" || this.netz.straenge.length > 0;
    this.zeichneLeiste();
  }

  sage(text, art = "") {
    const m = this.$("meldung");
    m.className = art;
    m.innerHTML = text ? mathe(text) : "";
  }

  // --- Tipps ---------------------------------------------------------------------------

  /** Öffnet eine Stufe des Tipps, zuerst die, bei der das Kind war. Gerechnet wird aus dem jetzigen Netz. */
  zeigeTipp(stufe = this.stufe) {
    const frage = this.zustand === "frage";
    const von = frage ? 2 : this.zustand === "bau" ? 3 : 1; // während der Fahrt nur der Rat des Levels
    const n = Math.min(stufe, von);
    if (von > 1) this.stufe = n;
    const t = frage ? tippZurFrage(this.level, this.netz, n, this.frageAn) : tipp(this.level, this.netz, n, [...this.gefunden.wege.keys()]);
    this.melde.tipp?.(this.level, n);
    this.szene.hebe(t.zeig);
    this.blatt.classList.add("tippt");
    const seit = performance.now();
    const mehr = baue("button", "nochein", "Noch ein Tipp", { type: "button" });
    // Ein Doppeltipp soll keine Stufe überspringen
    mehr.addEventListener("click", () => { if (performance.now() - seit > 350) this.zeigeTipp(n + 1); });
    mehr.classList.toggle("fort", n >= von);
    const zu = baue("button", "zweit", "Alles klar", { type: "button" });
    zu.addEventListener("click", () => this.schliesseTipp());
    const fuss = baue("div", "fuss", von > 1 ? `<span class="stufen" aria-hidden="true">${Array.from({ length: von }, (_, i) => `<i${i < n ? ' class="da"' : ""}></i>`).join("")}</span>` : "");
    fuss.prepend(mehr);
    fuss.append(zu);
    this.karte.replaceChildren(baue("p", "", gesetzt(t.text)), fuss);
    this.karte.hidden = false;
  }

  schliesseTipp() {
    if (this.karte.hidden) return;
    this.karte.hidden = true;
    this.blatt.classList.remove("tippt");
    this.szene.hebe([]);
  }

  /** Nach einem eigenen Zug beginnen die Tipps von vorn. */
  vergissTipp() { this.schliesseTipp(); this.stufe = 1; }

  // --- Bauen ---------------------------------------------------------------------------

  runter(e) {
    this.klang.entsperre();
    this.weg?.();
    if (this.zustand !== "bau" || this.zug || e.button > 0) return;
    const ort = this.szene.feld(e.clientX, e.clientY);
    if (!ort) return;
    if (this.unterwegs) this.raeumeFahrt();
    this.$("szene").setPointerCapture(e.pointerId);
    this.zug = { finger: e.pointerId, ort, zuletzt: ort, roh: anfassen(this.level, this.netz, ort), bewegt: false };
  }

  bewegt(e) {
    const z = this.zug;
    if (!z || e.pointerId !== z.finger || !z.roh) return;
    // Schnelle Finger überspringen Felder; die Zwischenpunkte liefert der Browser mit.
    const punkte = e.getCoalescedEvents?.() ?? [];
    for (const p of punkte.length ? punkte : [e]) {
      const ort = this.szene.feld(p.clientX, p.clientY, { zieht: true });
      if (!ort || gleich(ort, z.zuletzt)) continue;
      z.zuletzt = ort;
      const neu = ziehe(this.level, z.roh, ort);
      if (neu === z.roh) continue;
      const laenger = neu.weg.length > z.roh.weg.length;
      z.roh = neu;
      z.bewegt = true;
      this.hand.hidden = true;
      this.szene.zeige(lege(this.level, neu));
      const geraet = neu.weg.length && teilBei(this.level, neu.netz, neu.weg.at(-1));
      this.klang.spiele(!laenger ? "remove" : geraet ? "place_processor" : "place_belt");
    }
  }

  hoch(e) {
    const z = this.zug;
    if (!z || e.pointerId !== z.finger) return;
    this.zug = null;
    if (z.bewegt) {
      const vorher = this.netz.straenge.filter((s) => s.von === z.roh.von).length;
      const neu = loslassen(this.level, z.roh);
      this.uebernimm(neu);
      if (vorher && this.level.kopierer && !this.netz.kopierer[z.roh.von] && teilBei(this.level, this.netz, z.ort)) {
        this.sage("Aus jedem Gerät kommt nur ein Band, das alte ist weg. Für ein zweites: Zieh es mitten aus dem Band heraus.", "tipp");
      }
    } else if (e.type === "pointerup") this.angetippt(z.ort);
    this.setze("bau");
  }

  uebernimm(netz) {
    this.vergissTipp();
    this.verlauf.push(this.netz);
    this.netz = netz;
    this.ergebnisse = {};
    this.szene.zeige(netz);
    this.sage("");
    this.zeichneTafel();
  }

  /** Ein Antippen bietet das Löschen an, statt sofort zu löschen. */
  angetippt(ort) {
    const neu = nimmWeg(this.level, this.netz, ort);
    if (neu === this.netz) return;
    const k = baue("button", "weg", "✕", { type: "button", "aria-label": "Dieses Band wegnehmen" });
    const loese = this.szene.hefte(k, () => this.szene.ueber(ort, 0.3));
    this.weg = () => { loese(); this.weg = null; };
    k.addEventListener("click", () => {
      this.weg?.();
      this.klang.spiele("remove");
      this.uebernimm(neu);
      this.setze("bau");
    });
  }

  zurueck() {
    if (!this.verlauf.length) return;
    this.vergissTipp();
    this.raeumeFahrt();
    this.netz = this.verlauf.pop();
    this.ergebnisse = {};
    this.szene.zeige(this.netz);
    this.klang.spiele("remove");
    this.sage("");
    this.zeichneTafel();
    this.setze("bau");
  }

  // --- Fahren ----------------------------------------------------------------------------

  raeumeFahrt() {
    this.unterwegs = false;
    this.blatt.classList.remove("unterwegs");
    this.szene.brichAb();
    this.szene.raeumePakete();
    this.torzahl.hidden = true;
    this.zeigeMarken([]);
    this.szene.warte(this.level.proben.map(String));
  }

  /** Rechnungen über den Geräten: [{ teil, text }] */
  zeigeMarken(liste) {
    const soll = new Map(liste.map((h) => [h.teil, h.text]));
    for (const [id, m] of this.marken) if (!soll.has(id)) { m.loese(); this.marken.delete(id); }
    for (const [id, text] of soll) {
      let m = this.marken.get(id);
      if (!m) {
        const t = teile(this.level, this.netz).find((q) => q.id === id);
        if (!t) continue;
        const el = baue("div", "marke rechnung");
        m = { el, loese: this.szene.hefte(el, () => this.szene.ueber(t.ort, 0.9, -0.62)) };
        this.marken.set(id, m);
      }
      if (m.el.textContent !== text) m.el.textContent = text;
    }
  }

  /** Lässt die Zeit eines Fahrplans von 0 bis zum Ende laufen. false = abgebrochen. */
  async fahrt(plan, { schritt = false, still = false, beschrifte = null }) {
    const lauf = this.lauf;
    this.unterwegs = true;
    this.blatt.classList.add("unterwegs");
    let frage = null;
    const stelle = (t) => {
      if (lauf !== this.lauf) return;
      this.szene.stelleZeit([{ plan, ab: 0, beschrifte }], t);
      if (still) return;
      // Am Kopierer steht nichts: Dieselbe Zahl kommt sichtbar zweimal heraus.
      const da = plan.halte.filter((h) => h.art !== "kopierer" && t >= h.t0 && t < h.t1 + 4).map((h) => ({ teil: h.teil, text: h.text }));
      this.zeigeMarken(frage ? [...da.filter((d) => d.teil !== frage.teil), { teil: frage.teil, text: `${frage.frage} = ?` }] : da);
    };
    let t = 0;
    const halte = schritt ? plan.halte.filter((h) => h.art !== "kopierer").map((h) => h.t0) : [];
    for (const bis of [...new Set(halte), plan.ende + 0.01]) {
      const ab = t;
      const ok = await this.szene.bewege((bis - ab) * TEMPO, (p) => { t = ab + (bis - ab) * p; stelle(t); }, gerade, () => (this.schnell && !schritt ? SCHNELL : 1));
      if (!ok || lauf !== this.lauf) return false;
      if (bis > plan.ende) break;
      frage = plan.halte.find((h) => h.t0 === bis);
      stelle(bis);
      await this.warteAufWeiter();
      frage = null;
      if (lauf !== this.lauf) return false;
    }
    return true;
  }

  warteAufWeiter() {
    this.setze("schritt");
    return new Promise((fertig) => { this.weiterGehts = () => { this.weiterGehts = null; this.setze("fahrt"); fertig(); }; });
  }

  /** Gilt sofort, auch mitten in der Fahrt, und bleibt bis zum nächsten Level. */
  schalteTempo() {
    this.schnell = !this.schnell;
    this.zeichneLeiste();
  }

  halteAn() {
    this.lauf++;
    this.weiterGehts?.();
    this.raeumeFahrt();
    this.ergebnisse = {};
    this.zeichneTafel();
    this.setze("bau");
  }

  async los(schritt = false) {
    const l = this.level;
    this.weg?.();
    this.schliesseTipp();
    this.raeumeFahrt();
    const fehlt = luecke(l, this.netz);
    if (fehlt) {
      this.sage(fehlt.text);
      this.szene.blinke(fehlt.teil);
      return;
    }
    const lauf = ++this.lauf;
    this.schrittweise = schritt;
    this.sage("");
    this.ergebnisse = {};
    this.zeichneTafel();
    this.setze("fahrt");
    // Nach einem Fehler fährt zuerst die Zahl, an der es gehangen hat.
    const reihe = [...l.proben].sort((p, q) => (q === this.zuerst) - (p === this.zuerst));
    for (const [i, x] of reihe.entries()) {
      this.szene.warte(reihe.slice(i + 1).map(String));
      this.torzahl.hidden = false;
      this.torzahl.innerHTML = mathe(`x = ${x}`);
      this.jetzt = x;
      this.zeichneTafel();
      const plan = fahrplan(l, this.netz, x);
      const falsch = plan.ankunft.filter((a) => zahlText(a.wert) !== this.soll(a.ausgang, x));
      for (const a of falsch) a.fahrt.vor = 0.8; // bleibt vor dem Ausgang stehen
      if (!(await this.fahrt(plan, { schritt })) || lauf !== this.lauf) return;
      for (const a of plan.ankunft) this.ergebnisse[`${a.ausgang}:${x}`] = { wert: zahlText(a.wert), gut: !falsch.includes(a) };
      this.zeichneTafel();
      if (falsch.length) return this.daneben(plan, falsch[0], x);
      this.klang.spiele(`correct_${Math.min(4, i + 1)}`);
      if (!(await this.szene.bewege(260, () => {})) || lauf !== this.lauf) return;
    }
    this.jetzt = null;
    this.schrittweise = false;
    this.setze("fahrt");
    this.letztesPaket();
  }

  soll(ausgang, x) {
    return zahlText(wertBei(ladung(...this.level.ausgaenge.find((a) => a.name === ausgang).ziel), x));
  }

  daneben(plan, a, x) {
    this.zuerst = x;
    this.melde.versuch?.(this.level);
    this.jetzt = null;
    this.klang.spiele("wrong_placement");
    const wo = this.level.ausgaenge.length > 1 ? ` bei ${a.ausgang}` : "";
    this.sage(this.level.dach
      ? `Für x = ${x} kommt${wo} ${zahlText(a.wert)} an. Gebraucht wird ${this.soll(a.ausgang, x)}.`
      : `Aus ${x} wird${wo} ${zahlText(a.wert)}. Gebraucht wird ${this.soll(a.ausgang, x)}.`, "anders");
    // Alle Rechnungen dieser Fahrt bleiben stehen: So sieht man, wo es abgebogen ist.
    this.zeigeMarken(plan.halte.filter((h) => h.art !== "kopierer"));
    this.setze("bau");
  }

  // --- Letztes Paket und Serie ---------------------------------------------------------------

  /** Eine neue Zahl fährt los, bleibt verdeckt vor dem Ausgang stehen — das Kind sagt sie voraus. */
  async letztesPaket() {
    const l = this.level;
    const lauf = this.lauf;
    const x = l.letztes;
    this.eingabe = "";
    const heraus = this.heraus(x);
    this.torzahl.innerHTML = mathe(l.dach ? "x = ?" : `x = ${x}`);
    this.szene.warte([]);
    this.zeigeMarken([]);
    this.ergebnisse[`${this.frageAn}:${x}`] = { wert: "?", gut: null };
    this.zeichneTafel();
    this.sage(l.dach ? `Alles passt! Jetzt kommt ${heraus} aus der Fabrik. Welche Zahl fuhr hinein?` : `Alles passt! Ein letztes Paket: Was kommt${l.ausgaenge.length > 1 ? ` bei ${this.frageAn}` : ""} heraus?`);
    const plan = fahrplan(l, this.netz, x);
    for (const a of plan.ankunft) a.fahrt.vor = 0.8;
    const bekannt = this.unveraendert();
    if (!(await this.fahrt(plan, { still: true, beschrifte: (f) => (bekannt.has(f.strang) ? heraus : "?") })) || lauf !== this.lauf) return;
    this.setze("frage");
  }

  /** Was für dieses x aus dem Tor kommt. */
  heraus(x) { return zahlText(wertBei(amTor(this.level), x)); }

  /** Stränge, auf denen noch die Zahl vom Tor fährt. */
  unveraendert() {
    const da = new Set();
    const geh = (id) => this.netz.straenge.filter((s) => s.von === id).forEach((s) => { da.add(s.id); if (this.netz.kopierer[s.nach]) geh(s.nach); });
    geh("tor");
    return da;
  }

  tippe(zeichen) {
    if (this.zustand !== "frage") return;
    if (zeichen === "ok") { if (this.eingabe) this.antworte(); return; }
    if (zeichen === "weg") this.eingabe = this.eingabe.slice(0, -1);
    else if (zeichen === "−") this.eingabe = this.eingabe.startsWith("−") ? this.eingabe.slice(1) : `−${this.eingabe}`;
    else if (this.eingabe.length < 6) this.eingabe += zeichen;
    this.zeichneLeiste();
  }

  taste(e) {
    if (e.target.closest?.("dialog, input")) return;
    if (this.zustand === "frage") {
      const z = /^\d$/.test(e.key) ? e.key : { Backspace: "weg", Enter: "ok", ...(this.level.dach ? { "-": "−", ",": "," } : {}) }[e.key];
      if (z) { e.preventDefault(); this.tippe(z); }
    } else if (e.key === " " && this.zustand === "fahrt" && !this.schrittweise && !e.repeat && !e.composedPath().some((el) => el.localName === "button")) {
      e.preventDefault();
      this.schalteTempo();
    } else if ((e.metaKey || e.ctrlKey) && e.key === "z" && this.zustand === "bau") { e.preventDefault(); this.zurueck(); }
  }

  async antworte() {
    const l = this.level;
    const lauf = this.lauf;
    const x = l.letztes;
    const soll = this.soll(this.frageAn, x);
    const richtig = this.eingabe.replace(/^(−?)0+(?=\d)/, "$1") === soll;
    this.torzahl.innerHTML = mathe(`x = ${zahlText(x)}`);
    this.setze("fahrt");
    const plan = fahrplan(l, this.netz, x);
    if (richtig) {
      this.szene.stelleZeit([{ plan, ab: 0 }], plan.ende + 1);
      this.zeigeMarken(plan.halte.filter((h) => h.art !== "kopierer"));
    } else {
      this.melde.versuch?.(l);
      this.klang.spiele("wrong_placement");
      this.sage(`Du sagst ${this.eingabe}. Schau zu, was die Maschinen rechnen.`);
      if (!(await this.fahrt(plan, {})) || lauf !== this.lauf) return;
      this.zeigeMarken(plan.halte.filter((h) => h.art !== "kopierer"));
    }
    this.ergebnisse[`${this.frageAn}:${x}`] = { wert: soll, gut: true };
    this.zeichneTafel();
    this.sage("");
    this.klang.spiele("victory");
    konfettiRegen(this.blatt);
    this.melde.geschafft?.(l, { vorhersage: richtig });
    if (!l.dach) this.gefunden.wege.set(benutzt(l, this.netz), l.ausgaenge.map((a) => gebaut(l, this.netz, a.name)));
    this.setze("fertig");
    if (!(await this.szene.bewege(richtig ? 1500 : 2200, () => {})) || lauf !== this.lauf) return;
    this.serie();
  }

  /** Zum Schluss läuft die Fabrik für viele Zahlen hintereinander. */
  async serie() {
    this.zeigeMarken([]);
    this.torzahl.hidden = true;
    const plaene = [3, 4, 6, 7, 8, 9, 12, 20, 50, 100, 1000].map((x, i) => {
      const plan = fahrplan(this.level, this.netz, x, { kurz: 0.6 });
      for (const a of plan.ankunft) a.fahrt.bis = a.t + 0.4;
      return { plan, ab: i * 2.5 };
    });
    const ende = plaene.at(-1).ab + plaene.at(-1).plan.ende + 0.5;
    const lauf = this.lauf;
    await this.szene.bewege(ende * TEMPO, (p) => { if (lauf === this.lauf) this.szene.stelleZeit(plaene, p * ende); }, gerade);
  }

  // --- Tafel und Leiste --------------------------------------------------------------------------

  zeichneTafel() {
    const l = this.level;
    const viele = l.ausgaenge.length > 1;
    this.$("tafel").innerHTML = l.ausgaenge.map((a) => {
      const zahlen = a.zeige === "zahlen" || a.zeige === "beides";
      const reihen = [...l.proben, ...(this.ergebnisse[`${a.name}:${l.letztes}`] ? [l.letztes] : [])].map((x) => {
        const e = this.ergebnisse[`${a.name}:${x}`];
        const ist = !e ? "" : e.gut === null ? "?" : `${e.wert} <span class="${e.gut ? "gut" : "schlecht"}">${e.gut ? "✓" : "✗"}</span>`;
        const letztes = x === l.letztes;
        const soll = letztes ? "" : this.soll(a.name, x);
        const hinein = letztes && l.dach && e.gut === null ? "?" : zahlText(x);
        return `<tr class="${this.jetzt === x ? "jetzt" : ""}"><td>${hinein}</td>${l.dach ? `<td>${this.heraus(x)}</td>` : ""}${zahlen ? `<td>${soll}</td>` : ""}<td class="ist">${ist}</td></tr>`;
      }).join("");
      return `<div class="seite${a.name === this.frageAn ? " gefragt" : ""}"><div class="kopfzeile"><h2>${viele ? `Ausgang ${a.name}` : "Ausgang"}</h2>
        ${a.zeige === "term" || a.zeige === "beides" ? `<p class="term auftragsterm${a.schild.length > 14 ? " lang" : ""}">${mathe(a.schild)}</p>` : ""}</div>
        <table><thead><tr><th>${mathe("x")}</th>${l.dach ? "<th>Fabrik</th>" : ""}${zahlen ? "<th>soll</th>" : ""}<th>kommt an</th></tr></thead><tbody>${reihen}</tbody></table></div>`;
    }).join("");
  }

  zeichneLeiste() {
    const leiste = this.$("leiste");
    const knopf = (klasse, text, tu, mehr = {}) => {
      const k = baue("button", klasse, text, { type: "button", ...mehr });
      k.addEventListener("click", tu);
      return k;
    };
    leiste.className = this.zustand;
    const z = this.zustand;
    if (z === "bau") {
      const zu = !!luecke(this.level, this.netz);
      leiste.replaceChildren(
        knopf("rund", ZURUECK, () => this.zurueck(), { "aria-label": "Rückgängig", title: "Rückgängig", disabled: !this.verlauf.length }),
        knopf(`start${zu ? " blass" : " bereit"}`, "Los", () => this.los()),
        knopf("zweit", "Schritt", () => this.los(true), { title: "Hält vor jeder Maschine an" }),
      );
    } else if (z === "schritt") {
      leiste.replaceChildren(knopf("zweit", "Anhalten", () => this.halteAn()), knopf("start", "Weiter", () => this.weiterGehts?.()));
    } else if (z === "fahrt") {
      // Im Schrittbetrieb bleibt „Weiter“ blass stehen: Wer zweimal tippt, trifft sonst „Schneller“.
      leiste.replaceChildren(knopf("zweit", "Anhalten", () => this.halteAn()), this.schrittweise
        ? knopf("start blass", "Weiter", () => {}, { disabled: true })
        : knopf(`zweit schneller${this.schnell ? " an" : ""}`, `${VOR} Schneller`, () => this.schalteTempo(), { "aria-pressed": String(this.schnell), title: "Schneller fahren (Leertaste)" }));
    } else if (z === "frage") {
      const { dach } = this.level; // Auf dem Rückweg kann alles herauskommen, auch −5
      const feld = baue("div", `zahlenfeld${dach ? " breit" : ""}`);
      for (const t of dach ? ["1", "2", "3", "4", "5", "−", "weg", "6", "7", "8", "9", "0", ",", "ok"] : ["1", "2", "3", "4", "5", "weg", "6", "7", "8", "9", "0", "ok"]) {
        feld.append(knopf(t === "ok" ? "taste ok" : "taste", { weg: "⌫", ok: "OK" }[t] ?? t, () => this.tippe(t), { weg: { "aria-label": "Letzte Ziffer löschen" }, "−": { "aria-label": "Minus" } }[t] ?? {}));
      }
      const wo = this.level.ausgaenge.length > 1 ? ` bei ${this.frageAn}` : "";
      leiste.replaceChildren(baue("p", "vorhersage", mathe(`${dach ? "Hinein fuhr x =" : `Aus ${this.level.letztes} wird${wo}`} <b>${this.eingabe || "?"}</b>`).replace(/&lt;(\/?b)&gt;/g, "<$1>")), feld);
    } else {
      const l = this.level;
      const wege = [...this.gefunden.wege.values()];
      const nochEiner = l.wege > wege.length;
      let kopf;
      let satz;
      if (l.dach) {
        kopf = `<span class="rechenweg">${l.heft.map(([g, schritt]) => `<span>${mathe(g)}${schritt ? `<span class="schritt">| ${schritt}</span>` : ""}</span>`).join("")}</span>`;
        satz = l.probe;
      } else {
        // Der eigene Weg neben dem Auftrag: anders gebaut, aber gleich.
        const eigen = l.wege ? wege.map((w) => w[0]) : wege.at(-1);
        const gleichung = l.wege ? [[l.ausgaenge[0].schild, ...eigen].filter((t, i, alle) => alle.indexOf(t) === i).join(" = ")]
          : l.ausgaenge.map((a, i) => (eigen[i] === a.schild ? a.schild : `${a.schild} = ${eigen[i]}`));
        kopf = gleichung.map(mathe).join('<span class="klein"> und </span>');
        satz = nochEiner ? "Das hast du gebaut. Es geht auch ganz anders, mit anderen Maschinen. Findest du es?" : l.heft;
      }
      const f = baue("div", "fazit", `<p class="ergebnis">${kopf}</p><p class="satz">${mathe(satz)}</p>`);
      this.sage(satz, "satz"); // nur am Handy hochkant zu sehen, dort fehlt er unten
      const k = baue("div", "steuer");
      k.append(knopf("zweit", nochEiner ? "Anderen Weg suchen" : "Neue Zahlen", () => this.starte(nochEiner ? l : neueZahlen(l))), knopf("start", "Weiter", () => this.melde.weiter?.(this.level)));
      leiste.replaceChildren(f, k);
      leiste.classList.add("geschafft");
    }
  }
}
