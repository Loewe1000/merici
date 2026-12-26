// Zu zweit an zwei Geräten: die Oberfläche der fünf Spiele. Bauen, Fahren und Aussehen
// kommen vom Einzelspiel; hier steht, was in welcher Phase zu sehen und zu tun ist.
// Die Regeln stehen in zuzweit-regeln.js. Wer das Spiel einbaut, gibt mit zeige() jeden neuen
// Stand herein und bekommt über senden() die Züge.

import { zahlText, wertBei } from "./band.js";
import { baue, mathe } from "./html.js";
import { konfettiRegen } from "./konfetti.js";
import { fahrplan, luecke, termAn } from "./netz.js";
import { Hallenspiel, ZURUECK } from "./spiel.js";
import { VARIANTEN, ZAHLEN, halleVon, kette, liesTerm, schritte, termText } from "./zuzweit-regeln.js";

const gerade = (t) => t;
const zahlwort = (n, ein, viele) => `${n === 1 ? ein : `${n} ${viele}`}`;
const zahlen = (n) => zahlwort(n, "eine Zahl", "Zahlen");
const HAKEN = '<span class="gut">✓</span>';
const KREUZ = '<span class="schlecht">✗</span>';

export class Zweierspiel extends Hallenspiel {
  /** `senden(zug)` schickt einen Zug und liefert einen Satz, wenn er nicht geht, sonst null. */
  constructor(blatt, szene, klang, senden) {
    super(blatt, szene, klang, {});
    Object.assign(this, { senden, warten: [], sperre: 0 });
    this.punkte = baue("p", "", "", { id: "punkte" });
    this.$("tippKnopf").remove();
    this.$("hilfe").before(this.punkte);
    this.$("hilfe").hidden = this.$("fehler").hidden; // ohne Tipp steht dort nur „Fehler melden“
  }

  // --- Stand vom Server --------------------------------------------------------------------

  /** Neuer Stand. Läuft gerade etwas auf dem Bildschirm, kommt er danach dran. */
  zeige(stand, sitz, name) {
    Object.assign(this, { neu: stand, sitz, name });
    for (const f of this.warten.splice(0)) f();
    if (!this.sperre) this.uebernimmStand();
  }

  uebernimmStand() {
    const vorher = this.stand;
    const s = this.stand = this.neu;
    this.schluessel ??= "";
    const schluessel = `${s.runde}:${s.phase}`;
    if (schluessel !== this.schluessel) {
      this.schluessel = schluessel;
      if (s.phase === "fertig") this.deckeAuf(); else this.beginnePhase();
    }
    this.zeichnePunkte();
    this.zeichneTafel();
    if (s.phase === "fertig") return this.zeichneLeiste();
    const dran = this.istDran();
    if (s.variante === "wege" && s.gleich > (vorher?.runde === s.runde ? vorher.gleich : 0)) {
      this.sage(`Ihr habt beide ${termText(this.level, this.netz)} gebaut. Sprecht euch ab: Einer von euch baut anders.`, "tipp");
      this.klang.spiele("wrong_placement");
    }
    if (s.variante === "ansage" && this.ansager && s.daneben && s.versuche !== vorher?.versuche) {
      this.sage(`Aus ${s.daneben.x} macht die Halle von ${this.name} ${s.daneben.dort}. Bei dir kommt ${s.daneben.hier} heraus. Sag es noch einmal genauer.`, "anders");
      this.klang.spiele("wrong_placement");
    }
    if (!["fahrt", "schritt"].includes(this.zustand)) this.setze(dran);
  }

  /** Sendet und wartet, bis der eigene Zug im Stand angekommen ist. Das Bild wechselt erst, wenn `danach` fertig ist. */
  async sende(zug, danach) {
    if (this.sperre) return;
    this.sperre++;
    const zuege = this.neu.zuege[this.sitz];
    let fehler = null;
    try {
      this.leiste.classList.add("sendet");
      fehler = await this.senden(zug);
      if (!fehler) {
        while (this.neu.zuege[this.sitz] === zuege && !this.vorbei) await new Promise((f) => this.warten.push(f));
        if (!this.vorbei) await danach?.(this.neu);
      }
    } finally {
      this.sperre--;
      this.leiste.classList.remove("sendet");
    }
    if (this.vorbei) return;
    if (fehler) return this.sage(fehler, "tipp");
    this.zustand = "";
    this.uebernimmStand();
  }

  beende() { this.vorbei = true; for (const f of this.warten.splice(0)) f(); super.beende(); }

  get leiste() { return this.$("leiste"); }
  get ansager() { return this.stand.variante === "ansage" && this.stand.ansager === this.sitz; }
  get spiel() { return VARIANTEN.find((v) => v.id === this.stand.variante); }

  istDran() {
    const { stand: s, sitz } = this;
    if (this.ansager) return "zeigen";
    if (s.fertig[sitz]) return "warten";
    if (s.phase === "bau") return s.steht[sitz] && !(s.variante === "wege" && (this.umbau || (s.steht[1 - sitz] && s.gleich))) ? "warten" : "bau";
    return s.variante === "post" ? "schreiben" : "bau";
  }

  // --- Phasen ---------------------------------------------------------------------------------

  auftrag() {
    const { stand: s, name } = this;
    if (s.phase === "bau") {
      return {
        geheim: `Bau heimlich einen Weg mit mindestens zwei Maschinen. ${name} muss ihn herausfinden.`,
        rueckweg: `Bau eine Fabrik mit mindestens zwei Maschinen. ${name} muss alles wieder rückgängig machen.`,
        wege: `Baut beide diesen Term, aber jeder anders. Sprich dich mit ${name} ab.`,
        post: `Bau diesen Term. ${name} sieht danach nur deine Halle.`,
      }[s.variante];
    }
    if (this.ansager) return `Sag ${name}, was deine Halle mit einer Zahl macht. Bei ${name} stehen die Maschinen woanders.`;
    return {
      geheim: `Welchen Weg hat ${name} gebaut? Schick Zahlen hinein, dann bau ihn nach.`,
      rueckweg: `${name} hat eine Fabrik gebaut. Am Ausgang soll wieder x ankommen.`,
      ansage: `${name} sieht eine fertige Halle. Hör zu und bau sie nach.`,
      post: `Welchen Term hat ${name} gebaut? Schreib ihn auf.`,
    }[s.variante];
  }

  level_(halle) {
    const { stand: s } = this;
    const a = { ziel: [1, 0], zeige: "", schild: "", ...halle.ausgaenge[0] };
    return { ...halle, ausgaenge: [a], id: s.runde, name: this.spiel.titel, text: this.auftrag(), proben: s.variante === "rueckweg" && s.phase === "raten" ? [1, 2, 5] : [], letztes: null };
  }

  beginnePhase() {
    const { stand: s, sitz } = this;
    this.umbau = false;
    this.ansicht = 0;
    this.eingabe = [];
    const l = this.level_(halleVon(s, sitz));
    if (s.variante === "wege") l.proben = [1, 2, 5];
    this.starte(l);
    // Wer eine schon laufende Runde wieder öffnet, sieht, was er gebaut hat.
    if (s.phase === "bau" && s.netz[sitz]) this.lege(s.netz[sitz]);
    if (this.ansager) this.lege(s.netz[sitz]);
    if (s.variante === "post" && s.phase === "raten") this.lege(s.netz[1 - sitz]);
  }

  lege(netz) {
    this.netz = netz;
    this.verlauf = [];
    this.szene.zeige(netz);
  }

  // --- Prüfen und Schicken ------------------------------------------------------------------------

  async pruefe() {
    this.weg?.();
    const { stand: s, level: l } = this;
    this.raeumeFahrt();
    const fehlt = luecke(l, this.netz);
    if (fehlt) { this.sage(fehlt.text); this.szene.blinke(fehlt.teil); return; }
    const netz = { t: "netz", netz: this.netz };
    this.sage("");
    if (s.variante === "wege") return this.los();
    if (s.phase === "bau") return this.sende(netz);
    if (s.variante === "geheim") return this.pruefeNachbau(netz);
    if (s.variante === "rueckweg") {
      return this.sende(netz, async (neu) => {
        const gut = neu.fertig[this.sitz];
        await this.los();
        if (gut && this.zustand !== "bau") this.jubel();
      });
    }
    return this.sende(netz, async (neu) => {
      const gut = neu.phase === "fertig";
      await this.fahreEine(2);
      if (gut) return this.jubel();
      this.klang.spiele("wrong_placement");
      this.sage(`Das ist noch nicht die Halle von ${this.name}. Lass sie dir noch einmal beschreiben.`, "anders");
    });
  }

  async pruefeNachbau(zug) {
    const zeilen = this.stand.zeilen[this.sitz];
    if (!zeilen.length) return this.sage("Schick zuerst eine Zahl hinein.", "tipp");
    const term = termAn(this.level, this.netz, "A");
    // Was der Nachbau aus den schon bekannten Zahlen macht, darf man umsonst sehen.
    const falsch = zeilen.find((z) => zahlText(wertBei(term, z.x)) !== z.kommt);
    if (falsch) {
      const wert = zahlText(wertBei(term, falsch.x));
      if (!(await this.fahreEine(falsch.x))) return;
      this.klang.spiele("wrong_placement");
      this.sage(`Aus ${falsch.x} macht dein Nachbau ${wert}. Bei ${this.name} kommt ${falsch.kommt} heraus.`, "anders");
      return;
    }
    await this.sende(zug, async (neu) => {
      if (neu.fertig[this.sitz]) { await this.fahreEine(zeilen.at(-1).x); this.jubel(); return; }
      const z = neu.zeilen[this.sitz].at(-1);
      await this.schicke(z);
      this.klang.spiele("wrong_placement");
      this.sage(`Deine Zahlen passen, aber es ist nicht dieselbe Halle: Bei ${z.x} kommt ${z.kommt} heraus, bei dir ${zahlText(wertBei(term, z.x))}.`, "anders");
    });
  }

  /** Eine Zahl fährt durch die eigene Halle. */
  async fahreEine(x) {
    const lauf = ++this.lauf;
    this.schrittweise = false;
    this.setze("fahrt");
    this.torzahl.hidden = false;
    this.torzahl.innerHTML = mathe(`x = ${x}`);
    const ok = await this.fahrt(fahrplan(this.level, this.netz, x), {});
    if (!ok || lauf !== this.lauf) return false;
    this.setze(this.istDran());
    return true;
  }

  /** Eine Zahl fährt in die verdeckte Halle des anderen und kommt verändert heraus. */
  async schicke({ x, kommt }) {
    const lauf = ++this.lauf;
    const { szene } = this;
    this.raeumeFahrt();
    this.setze("fahrt");
    const f = szene.soll.f;
    const tuch = baue("div", "tuch", `<span>Halle von ${this.name}</span><b>?</b>`, { style: `width:${5.7 * f}px;height:${5.7 * f}px` });
    const loese = szene.hefte(tuch, () => ({ c: 4, r: 2.5 }));
    this.torzahl.hidden = false;
    this.torzahl.innerHTML = mathe(`x = ${x}`);
    const [tor, aus] = [this.level.tor[1], this.level.ausgaenge[0].ort[1]];
    const flott = () => (this.schnell ? 3 : 1);
    const paket = (text, c, r) => { szene.pakete = [{ text, c, r }]; szene.neu = true; };
    const ok = await szene.bewege(700, (t) => paket(zahlText(x), t * 2, tor), undefined, flott)
      && await szene.bewege(800, (t) => { szene.pakete = []; tuch.style.setProperty("--r", `${Math.sin(t * 25) * (1 - t) * 0.8}deg`); }, gerade, flott)
      && await szene.bewege(700, (t) => paket(kommt, 5.9 + t * 1.4, aus), undefined, flott);
    if (ok && lauf === this.lauf) {
      this.klang.spiele("place_processor");
      await szene.bewege(450, () => {});
      tuch.classList.add("auf");
      await szene.bewege(250, () => {});
    }
    loese();
    if (lauf !== this.lauf) return;
    szene.raeumePakete();
    this.torzahl.hidden = true;
    this.setze(this.istDran());
  }

  jubel() {
    this.klang.spiele("victory");
    konfettiRegen(this.blatt);
  }

  /** Alle Proben stimmen: Beim Rückweg weiß es der Server schon, bei „Zwei Wege“ jetzt erst. */
  letztesPaket() {
    if (this.stand.variante !== "wege") return;
    this.umbau = false;
    this.setze("bau");
    this.sende({ t: "netz", netz: this.netz });
  }

  halteAn() { super.halteAn(); this.setze(this.istDran()); }

  uebernimm(netz) { this.umbau = this.stand.variante === "wege"; super.uebernimm(netz); }

  // --- Auflösung ----------------------------------------------------------------------------------

  /** Was man sich am Ende ansehen kann: [{ titel, halle, netz }] */
  ansichten() {
    const { stand: s, sitz, name } = this;
    const o = 1 - sitz;
    if (s.variante === "geheim") {
      return [{ titel: `Halle von ${name}`, halle: s.halle, netz: s.netz[o] }, { titel: "Dein Nachbau", halle: s.halle, netz: s.nachbau[sitz] }, { titel: "Deine Halle", halle: s.halle, netz: s.netz[sitz] }];
    }
    if (s.variante === "rueckweg") {
      return [{ titel: "Dein Rückweg", halle: halleVon(s, sitz), netz: s.nachbau[sitz] }, { titel: `Rückweg von ${name}`, halle: halleVon(s, o), netz: s.nachbau[o] }];
    }
    if (s.variante === "ansage") {
      const [a, b] = [s.ansager, 1 - s.ansager];
      const alle = [{ titel: a === sitz ? "Deine Halle" : `Halle von ${name}`, halle: s.halle, netz: s.netz[a] }, { titel: b === sitz ? "Dein Nachbau" : `Nachbau von ${name}`, halle: s.andereHalle, netz: s.nachbau[b] }];
      return b === sitz ? alle.reverse() : alle;
    }
    const wort = s.variante === "wege" ? ["Dein Weg", "Weg"] : ["Deine Halle", "Halle"];
    return [{ titel: wort[0], halle: s.halle, netz: s.netz[sitz] }, { titel: `${wort[1]} von ${name}`, halle: s.halle, netz: s.netz[o] }];
  }

  deckeAuf() {
    const lief = this.auf?.runde === this.stand.runde;
    this.auf = { runde: this.stand.runde, liste: this.ansichten().filter((a) => a.netz && !luecke(a.halle, a.netz)) };
    this.zeigeAnsicht(0);
    if (!lief && this.stand.gewonnen[this.sitz] && !this.spiel.gegen && this.zuletztGejubelt !== this.stand.runde) { this.zuletztGejubelt = this.stand.runde; this.jubel(); }
  }

  zeigeAnsicht(i) {
    this.ansicht = i;
    const a = this.auf.liste[i];
    if (!a) { this.starte(this.level_(this.stand.halle)); this.setze("fertig"); return; }
    const l = this.level_(a.halle);
    l.proben = [];
    l.text = "Schaut euch die Hallen zusammen an.";
    this.starte(l);
    this.lege(a.netz);
    this.setze("fertig");
    this.zeichneTafel();
    this.serie();
  }

  urteil() {
    const { stand: s, sitz, name } = this;
    const o = 1 - sitz;
    const [ich, du] = [s.gewonnen[sitz], s.gewonnen[o]];
    if (this.spiel.gegen) {
      const kopf = ich && du ? "Unentschieden!" : ich ? "Du gewinnst!" : du ? `${name} gewinnt.` : "Diesmal hat es keiner geschafft.";
      const was = (i) => (s.auf[i] ? "aufgelöst" : s.variante === "geheim" ? s.zeilen[i].length : s.fehler[i]);
      return { kopf, satz: `${s.variante === "geheim" ? "Gebrauchte Zahlen" : "Fehlversuche"}: du ${was(sitz)}, ${name} ${was(o)}.` };
    }
    if (s.variante === "ansage") {
      if (!ich) return { kopf: "Diesmal nicht.", satz: "Vergleicht die beiden Hallen. Was hat in der Ansage gefehlt?" };
      return { kopf: s.versuche === 1 ? "Auf Anhieb verstanden!" : `Geschafft im ${s.versuche}. Versuch!`, satz: "In der nächsten Runde tauscht ihr die Rollen." };
    }
    if (s.variante === "wege") return ich ? { kopf: "Anders gebaut, gleich geliefert!", satz: "Warum kommt für jede Zahl dasselbe heraus?" } : { kopf: "Diesmal nicht.", satz: "Es geht auch anders. Probiert es in der nächsten Runde." };
    return ich ? { kopf: "Beide Terme sind angekommen!", satz: "Nichts ist unterwegs verloren gegangen." } : { kopf: "Unterwegs ist etwas passiert.", satz: "Schaut in der Tabelle nach, wo sich der Term verändert hat." };
  }

  // --- Anzeige ------------------------------------------------------------------------------------

  zeichnePunkte() {
    const { stand: s, sitz, name } = this;
    const [a, b] = [s.punkte[sitz], s.punkte[1 - sitz]];
    this.punkte.innerHTML = this.spiel.gegen ? `<span>Du</span> <b>${a} : ${b}</b> <span>${name}</span>` : `<b>${s.gemeinsam}</b> geschafft`;
    this.punkte.setAttribute("aria-label", this.spiel.gegen ? `Punkte: du ${a}, ${name} ${b}` : `${s.gemeinsam} zusammen geschafft`);
  }

  zeichneTafel() {
    const s = this.stand;
    if (!s) return;
    const tafel = this.$("tafel");
    const kopf = (titel, term = "") => `<div class="kopfzeile"><h2>${titel}</h2>${term ? `<p class="term auftragsterm${term.length > 14 ? " lang" : ""}">${mathe(term)}</p>` : ""}</div>`;
    let html = "";
    if (s.phase === "fertig") {
      if (s.variante === "post") {
        const zeile = (t, k) => [k(this.sitz), k(1 - this.sitz)].map((w, i) => (i ? `<td>${w}</td>` : `<tr><th>${t}</th><td>${w}</td>`)).join("") + "</tr>";
        const ks = [kette(s, 0), kette(s, 1)];
        const t = (x) => `<span class="term">${mathe(x)}</span>`;
        html = `<div class="seite post">${kopf("Der Weg der Terme")}<table><thead><tr><th></th><th>Dein Term</th><th>Term von ${this.name}</th></tr></thead><tbody>
          ${zeile("Auftrag", (i) => t(ks[i].auftrag))}${zeile("gebaut", (i) => `${t(ks[i].gebaut)} ${ks[i].bauGut ? HAKEN : KREUZ}`)}${zeile("gelesen", (i) => `${t(ks[i].antwort)} ${ks[i].leseGut ? HAKEN : KREUZ}`)}</tbody></table></div>`;
      }
      if (this.auf?.liste.length) html += `<div class="reiter">${this.auf.liste.map((a, i) => `<button type="button" data-i="${i}" aria-pressed="${i === this.ansicht}"><span>${a.titel}</span><span class="term">${mathe(a.halle.dach ? schritte(a.halle, a.netz) : termText(a.halle, a.netz))}</span></button>`).join("")}</div>`;
    } else if (s.variante === "geheim" && s.phase === "raten") {
      const z = s.zeilen[this.sitz];
      const leer = Math.max(0, 3 - z.length);
      html = `<div class="seite">${kopf(`Halle von ${this.name}`)}<table><thead><tr><th>${mathe("x")}</th><th>heraus</th></tr></thead><tbody>${z.map((q) => `<tr${q.gegen ? ' class="gegen"' : ""}><td>${q.x}</td><td class="ist">${q.kommt}</td></tr>`).join("")}${"<tr><td>&nbsp;</td><td></td></tr>".repeat(leer)}</tbody></table></div>`;
    } else if (s.variante === "wege" || (s.variante === "rueckweg" && s.phase === "raten")) return this.zeige2(tafel);
    else if (s.variante === "post" && s.phase === "bau") html = `<div class="seite nur">${kopf("Dein Term", s.auftrag[this.sitz])}</div>`;
    tafel.hidden = !html;
    tafel.innerHTML = html;
    if (s.phase === "raten") tafel.scrollTop = tafel.scrollHeight;
    for (const k of tafel.querySelectorAll("[data-i]")) k.addEventListener("click", () => this.zeigeAnsicht(Number(k.dataset.i)));
  }

  zeige2(tafel) {
    tafel.hidden = false;
    super.zeichneTafel();
  }

  zeichneLeiste() {
    if (!this.stand) return;
    const { stand: s, sitz, name, leiste, zustand: z } = this;
    const o = 1 - sitz;
    const knopf = (klasse, text, tu, mehr = {}) => { const k = baue("button", klasse, text, { type: "button", ...mehr }); k.addEventListener("click", tu); return k; };
    if (z === "fahrt" || z === "schritt") {
      super.zeichneLeiste();
      // Ist der Zug schon verschickt, gibt es nichts mehr anzuhalten.
      if (this.sperre) leiste.firstElementChild.remove();
      return;
    }
    leiste.className = z;
    const zurueck = () => knopf("rund", ZURUECK, () => this.zurueck(), { "aria-label": "Rückgängig", title: "Rückgängig", disabled: !this.verlauf.length });
    if (z === "bau") {
      const zu = !!luecke(this.level, this.netz);
      const text = s.phase === "bau" && s.variante !== "wege" ? "Fertig" : "Prüfen";
      const teile = [zurueck(), knopf(`start${zu ? " blass" : " bereit"}`, text, () => this.pruefe())];
      if (s.phase === "raten") {
        const genug = { geheim: s.zeilen?.[sitz].length >= 3, rueckweg: s.fehler?.[sitz] >= 2, ansage: s.versuche >= 2 }[s.variante];
        if (genug) teile.push(knopf("zweit", "Auflösen", () => this.sende({ t: "aufloesen" })));
      }
      if (s.variante === "geheim" && s.phase === "raten") {
        const da = new Set(s.zeilen[sitz].map((q) => q.x));
        const feld = baue("div", "zahlenwahl", "<span>Schick eine Zahl:</span>");
        for (const x of ZAHLEN) feld.append(knopf("taste", String(x), () => this.sende({ t: "zahl", x }, (neu) => { this.sage(""); return this.schicke(neu.zeilen[sitz].at(-1)); }), { disabled: da.has(x) }));
        const zeile = baue("div", "steuer");
        zeile.append(...teile);
        leiste.replaceChildren(feld, zeile);
      } else leiste.replaceChildren(...teile);
    } else if (z === "zeigen") {
      leiste.replaceChildren(baue("p", "warten", s.versuche ? `${name} hat ${zahlwort(s.versuche, "einmal", "mal")} geprüft.` : `${name} baut …`), knopf("zweit", "Zahl fahren lassen", () => { this.raeumeFahrt(); this.sage(""); this.probe = ((this.probe ?? 0) % 3) + 1; this.fahreEine([1, 2, 5][this.probe - 1]); }));
    } else if (z === "schreiben") {
      const feld = baue("div", "zahlenfeld terme");
      for (const t of ["x", "+", "·", "(", ")", "weg", "1", "2", "3", "4", "5", "ok", "6", "7", "8", "9", "0"]) {
        feld.append(knopf(t === "ok" ? "taste ok" : "taste", { weg: "⌫", ok: "OK", x: mathe("x") }[t] ?? t, () => this.schreibe(t), { weg: { "aria-label": "Letztes Zeichen löschen" }, "·": { "aria-label": "mal" } }[t] ?? {}));
      }
      leiste.replaceChildren(baue("p", "vorhersage", `<b class="term">${this.eingabe.length ? mathe(this.term()) : "?"}</b>`), feld);
    } else if (z === "warten") {
      const was = s.phase === "bau" ? (s.variante === "wege" ? "Dein Weg passt." : s.variante === "post" ? "Deine Halle ist fertig." : "Deine Halle steht.") : "Geschafft!";
      const tut = s.variante === "geheim" && s.phase === "raten" ? `${name} hat bisher ${s.zeilen[o].length ? zahlen(s.zeilen[o].length) : "keine Zahl"} geschickt …` : `${name} ist noch dabei …`;
      leiste.replaceChildren(baue("p", "warten", `<b>${s.auf[sitz] ? "Aufgelöst." : was}</b> ${tut}`));
      if (s.variante === "wege") leiste.append(knopf("zweit", "Umbauen", () => { this.umbau = true; this.setze("bau"); }));
    } else if (z === "fertig") {
      const u = this.urteil();
      this.sage(u.satz, "satz");
      const k = baue("div", "steuer");
      k.append(s.bereit[sitz] ? baue("p", "warten", `Warte auf ${name} …`) : knopf("start", "Neue Runde", () => this.sende({ t: "weiter" })));
      leiste.replaceChildren(baue("div", "fazit kurz", `<p class="urteil">${u.kopf}</p>${s.bereit[o] && !s.bereit[sitz] ? `<p class="ruft">${name} will weiterspielen.</p>` : `<p class="satz">${u.satz}</p>`}`), k);
      leiste.classList.add("geschafft", s.variante);
    }
  }

  // --- Term schreiben ---------------------------------------------------------------------------------

  /** Die Eingabe so gesetzt, wie man sie schreibt: „2 · (x + 3)“. */
  term() { return this.eingabe.join("").replace(/([+·])/g, " $1 "); }

  schreibe(t) {
    if (this.zustand !== "schreiben" || this.sperre) return;
    this.sage("");
    if (t === "weg") this.eingabe.pop();
    else if (t !== "ok") { if (this.eingabe.length < 24) this.eingabe.push(t); }
    else if (!this.eingabe.length) return;
    else if (!liesTerm(this.term())) return this.sage("Diesen Term kann man nicht ausrechnen. Fehlt eine Klammer oder ein Rechenzeichen?", "tipp");
    else return this.sende({ t: "term", text: this.term().trim() });
    this.zeichneLeiste();
  }

  taste(e) {
    if (e.target.closest?.("dialog, input")) return;
    if (this.zustand === "schreiben") {
      const z = /^[\dx+()]$/.test(e.key) ? e.key : { "*": "·", "·": "·", Backspace: "weg", Enter: "ok" }[e.key];
      if (z) { e.preventDefault(); this.schreibe(z); }
    } else super.taste(e);
  }
}

