// Ablauf und Bedienung. Regeln: regeln.js, Bild: szene.js, Texte: worte.js.
import { MINUS, formel, mit, op, v, zahl } from "../../spielwerk/satz.js";
import { neueSaat, wuerfel } from "../../spielwerk/zufall.js";
import { KAPITEL } from "./level.js";
import { FELD, FORMEN, amNetz, antwort, aufschlag, baueLage, bester, flugzeit, formVon, glatt, neueLagen, scheitel, schlage } from "./regeln.js";
import { KARTEN, bilanz, faktor, landung, netzTerm, rueckblick, stelle, term, tippLage, tippZug, urteil } from "./worte.js";

const PFEIL = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${{ auf: "M5 15l7-7 7 7", ab: "M5 9l7 7 7-7", links: "M15 5l-7 7 7 7", rechts: "M9 5l7 7-7 7" }[d]}"/></svg>`;
const rad = (was, um, art, name) => `<span class="rad ${art}" data-rad="${was}" role="group" aria-label="${name}">
    <button type="button" data-was="${was}" data-um="${um}" aria-label="${name} größer">${PFEIL("auf")}</button>
    <output></output>
    <button type="button" data-was="${was}" data-um="${-um}" aria-label="${name} kleiner">${PFEIL("ab")}</button>
  </span>`;

export function baueSpiel(r, szene) {
  const { $, klang, melde } = r,
    { w } = szene;
  $("feld").innerHTML = `<div class="platz">
      <div class="formel mathe" id="eigen">${v("y")}${op("=")}<span class="f-a">${MINUS}0,</span>${rad("a1", 10, "f-a", "a, Zehntel")}${rad("a2", 1, "f-a", "a, Hundertstel")}<span class="eng">${op("·")}<span id="von"></span>${op("·")}</span><span class="eng f-nach">(${v("x")}${op(MINUS)}</span>${rad("nach", 1, "f-nach", "Landestelle")}<span class="f-nach">)</span></div>
      <div class="formel mathe" id="fremd"><span id="term" class="eng"></span><span class="landen eng">
        <button type="button" data-was="platz" data-um="-1" aria-label="nach links">${PFEIL("links")}</button><output class="f-von"></output><button type="button" data-was="platz" data-um="1" aria-label="nach rechts">${PFEIL("rechts")}</button></span></div>
    </div>
    <button class="haupt" id="los" type="button"></button>`;

  let level = null,
    ort = {},
    lagen = [], // Lagen dieses Satzes, siehe level.js
    nr = 0, // Ballwechsel, läuft über mehrere Sätze weiter
    erster = 0, // nr am Anfang des Satzes
    lage = null,
    form = null, // Schreibweise des Terms, null: Ball der Krabben ist ganz zu sehen
    ball = null, // Ball der Krabben, den die Robbe annehmen soll
    klammerArt = 0, // Schreibweise der zwei Klammern, siehe regeln.js
    baelle = 0, // Terme seit Beginn des Levels: Der erste ist der einfachste
    punkte = [0, 0],
    fehler = { netz: 0, da: 0, daneben: 0 },
    knapp = null, // wenigste Luft über dem Netz in diesem Satz
    letzter = null, // { lage, e } des letzten eigenen Schlags
    phase = "flug", // flug (etwas bewegt sich), annehmen, zielen, punkt, ende
    a = 10, // Hundertstel, a = −0,10
    nach = null,
    platz = null, // wo die Robbe auf den Ball der Krabben wartet
    vorschau = false,
    nur = null, // in der Einführung: was gerade erlaubt ist, ein Test (was, wert)
    absage = null, // in der Einführung: Antwort auf einen Platz, der nicht geht
    pause = null, // die eigene Partie samt Punktestand, während die Einführung läuft
    gemeldet = false,
    zufall = wuerfel(1),
    lauf = 0;

  const eigenerBall = () => ({ a: -a / 100, von: lage.von, nach }),
    darf = (was, wert) => !nur || nur(was, wert);

  // ---------- Anzeigen ----------
  function zeigeZaehler() {
    const reihe = (n) => Array.from({ length: level.bis }, (_, i) => `<i class="${i < n ? "da" : ""}"></i>`).join("");
    r.zaehler(`<span class="stand robbe" aria-label="Du: ${punkte[0]} von ${level.bis}"><span>Du</span><span class="perlen">${reihe(punkte[0])}</span></span>
      <span class="stand krabbe" aria-label="Krabben: ${punkte[1]} von ${level.bis}"><span class="perlen">${reihe(punkte[1])}</span><span>${level.krabben.length > 1 ? "Krabben" : "Krabbe"}</span></span>`);
  }
  const knopf = (text, an = true) => {
    $("los").textContent = text;
    $("los").setAttribute("aria-disabled", String(!an));
  };
  function zeige() {
    const annehmen = !!form && !letzterFlug; // Term der Krabben, solange ihr Ball unterwegs ist oder die Robbe ihn verpasst hat
    $("eigen").classList.toggle("weg", annehmen);
    $("fremd").classList.toggle("weg", !annehmen);
    if (ball && form) $("term").innerHTML = term(ball, form, klammerArt);
    $("fremd").querySelector("output").innerHTML = `${v("x")}${op("=")}${platz === null ? '<span class="leer">?</span>' : zahl(platz)}`;
    $("von").innerHTML = lage ? faktor(lage.von, "von") : "";
    const [z, h] = [Math.floor(a / 10), a % 10],
      setze = (was, html) => ($("eigen").querySelector(`[data-rad="${was}"] output`).innerHTML = html);
    setze("a1", z);
    setze("a2", h);
    setze("nach", nach ?? '<span class="leer">?</span>');
    for (const t of $("feld").querySelectorAll("[data-was]")) t.setAttribute("aria-disabled", String(!geht(t.dataset.was, +t.dataset.um)));
    if (phase === "annehmen") knopf("Annehmen", platz !== null);
    else if (phase === "zielen") knopf("Schlag", nach !== null && darf("schlag"));
    else if (phase === "punkt") knopf("Nächster Ball", darf("weiter"));
    else knopf($("los").textContent || "Schlag", false);
    szene.zeigeVorschau(vorschau && phase === "zielen" && nach !== null ? eigenerBall() : null);
  }
  let letzterFlug = false; // der Ball in der Luft kommt von der Robbe
  function zeigeMarken() {
    if (phase === "annehmen") return szene.zeigeMarken({ von: platz });
    szene.zeigeMarken({ von: lage.von, nach });
  }
  const aufgabe = () => {
    const neu = nr === erster && !letzter; // erster Ball: Das Ziel des Levels bleibt stehen
    if (phase === "annehmen") return platz === null
      ? `${neu ? `${level.text}<br>` : ""}Wo landet dieser Ball? Tippe links vom Netz in den Sand.` : `Die Robbe wartet bei ${stelle(platz, "von")}.`;
    if (nach === null) return `${neu ? `${level.text}<br>` : "Du bist dran. "}Wo soll dein Ball landen? Tippe rechts vom Netz in den Sand.`;
    const hilfe = level.hilft ?? (KAPITEL[0].level.indexOf(level) >= 0 && KAPITEL[0].level.indexOf(level) < 2);
    if (hilfe) return `Am Netz ist ${stelle(0)}. Der Ball ist dort ${netzTerm(lage.von, nach)} hoch, nötig sind ${mit(lage.netz, "m")}.`;
    return `Stell ${formel(`<span class="f-a">${v("a")}</span>`)} ein. Der Ball muss über das Netz, das ist ${mit(lage.netz, "m")} hoch.`;
  };

  // ---------- Einstellen ----------
  function geht(was, um) {
    if (was === "platz") return phase === "annehmen" && (platz === null || (platz + um >= -FELD && platz + um <= -1)) && darf(was);
    if (phase !== "zielen") return false;
    if (was === "nach") return (nach === null || (nach + um >= 1 && nach + um <= FELD)) && darf(was, (nach ?? 4) + um);
    return a + um >= 1 && a + um <= 99 && darf("a");
  }
  function verstelle(was, um) {
    if (!geht(was, um)) return phase === "flug" ? undefined : klang.ton(130, { dauer: 0.08, staerke: 0.05, bis: 100 });
    if (was === "platz") return warteBei(platz === null ? -1 : platz + um); // dort landet nie ein Ball
    if (was === "nach") return ziele(nach === null ? 4 : nach + um);
    a += um;
    klang.ton(300 + a * 6, { dauer: 0.05, staerke: 0.05, art: "triangle" });
    zeige();
  }
  /** Landestelle für den eigenen Ball */
  function ziele(x) {
    if (phase !== "zielen" || x === nach) return;
    if (!darf("nach", x)) return void (absage && r.satz(absage(x)));
    nach = x;
    klang.tipp();
    szene.raeume({ krabbe: true });
    zeigeMarken();
    zeige();
    r.satz(aufgabe());
  }
  /** Platz der Robbe für den Ball der Krabben */
  function warteBei(x) {
    if (phase !== "annehmen" || x === platz || !darf("platz", x)) return;
    platz = x;
    klang.tipp();
    void szene.robbeNach(x, 0.35);
    zeigeMarken();
    zeige();
    r.satz(aufgabe());
  }
  for (const t of $("feld").querySelectorAll("[data-was]")) {
    let uhr = 0;
    const tu = () => verstelle(t.dataset.was, +t.dataset.um),
      halte = (ms) => (uhr = setTimeout(() => geht(t.dataset.was, +t.dataset.um) && (tu(), halte(110)), ms));
    r.hoer(t, "pointerdown", (e) => {
      clearTimeout(uhr);
      if (e.button) return;
      tu();
      halte(420);
    });
    for (const art of ["pointerup", "pointercancel", "pointerleave", "lostpointercapture"]) r.hoer(t, art, () => clearTimeout(uhr));
    r.hoer(t, "click", (e) => e.detail === 0 && tu()); // Tastatur
  }
  r.hoer(window, "blur", () => $("feld").querySelectorAll("[data-was]").forEach((t) => t.dispatchEvent(new Event("pointercancel"))));
  // Ziffern lassen sich auch ziehen wie ein Rad
  for (const o of $("eigen").querySelectorAll(".rad output")) {
    const was = o.parentElement.dataset.rad,
      um = was === "a1" ? 10 : 1;
    let y = null;
    r.hoer(o, "pointerdown", (e) => {
      y = e.clientY;
      o.setPointerCapture(e.pointerId);
    });
    r.hoer(o, "pointermove", (e) => {
      while (y !== null && Math.abs(e.clientY - y) > 18) {
        const hoch = e.clientY < y;
        y += hoch ? -18 : 18;
        if (geht(was, hoch ? um : -um)) verstelle(was, hoch ? um : -um);
      }
    });
    for (const art of ["pointerup", "pointercancel"]) r.hoer(o, art, () => (y = null));
  }
  r.hoer(window, "keydown", (e) => {
    const seite = phase === "annehmen" ? "platz" : "nach",
      t = { ArrowUp: ["a2", 1], ArrowDown: ["a2", -1], PageUp: ["a1", 10], PageDown: ["a1", -10], ArrowRight: [seite, 1], ArrowLeft: [seite,
        -1] }[e.key];
    if (t && (phase === "annehmen" || phase === "zielen")) (e.preventDefault(), verstelle(...t));
    else if (e.key === "Enter" && !e.repeat && !r.wurzel.activeElement) druecke();
  });
  // In den Sand tippen oder darauf ziehen. Tipps während einer Bewegung gelten, sobald die Robbe dran ist
  let zieht = false,
    gemerkt = null;
  function tippe(e, neu) {
    const x = szene.sandX(e);
    if (x === null) return;
    const g = Math.round(x);
    if (phase === "annehmen") {
      if (neu && g > 0) return r.satz("Der Ball landet auf deiner Seite, links vom Netz.");
      return warteBei(Math.min(-1, Math.max(-FELD, g)));
    }
    if (phase === "zielen") {
      if (neu && g < 0) return r.satz("Der Ball muss auf die andere Seite. Tippe rechts vom Netz in den Sand.");
      return ziele(Math.min(FELD, Math.max(1, g)));
    }
    if (phase === "flug" && neu) gemerkt = { g, t: performance.now() };
  }
  r.hoer($("bild"), "pointerdown", (e) => {
    if (e.button || !lage) return;
    zieht = true;
    $("bild").setPointerCapture(e.pointerId);
    tippe(e, true);
  });
  r.hoer($("bild"), "pointermove", (e) => zieht && tippe(e, false));
  for (const art of ["pointerup", "pointercancel"]) r.hoer($("bild"), art, () => (zieht = false));
  function holeGemerkt() {
    const m = gemerkt;
    gemerkt = null;
    if (!m || performance.now() - m.t > 1500) return;
    if (phase === "annehmen" && m.g < 0) warteBei(Math.max(-FELD, m.g));
    if (phase === "zielen" && m.g > 0) ziele(Math.min(FELD, m.g));
  }

  let gedrueckt = 0;
  r.hoer($("los"), "click", (e) => {
    if (e.timeStamp - gedrueckt < 350) return; // Doppeltipp
    gedrueckt = e.timeStamp;
    druecke();
  });
  function druecke() {
    if (phase === "annehmen") {
      if (platz === null) return r.satz("Tippe zuerst links vom Netz in den Sand.");
      return void nimmAn();
    }
    if (phase === "zielen") {
      if (nach === null) return r.satz("Tippe zuerst rechts vom Netz in den Sand.");
      if (darf("schlag")) void schlag();
    } else if (phase === "punkt" && darf("weiter")) {
      klang.tipp();
      nr++;
      void eroeffne();
    }
  }

  // ---------- Ballwechsel ----------
  /** Neue Lage: Netz stellen, Krabben laufen auf ihre Plätze, eine schlägt auf */
  async function eroeffne(sofort = false) {
    const meine = lauf;
    phase = "flug";
    letzterFlug = false;
    lage = baueLage({ ...level, lagen }, nr);
    form = formVon(level, nr);
    nach = null;
    platz = form ? null : undefined;
    const auf = aufschlag(lage, nr, form);
    if (form && !glatt(auf.ball, form)) form = FORMEN[0];
    ball = auf.ball;
    vorschau = !!level.vorschau && nr === erster;
    szene.raeume();
    szene.ruhe();
    szene.zeigeMarken({});
    if (sofort) szene.stelleBall(ball.von);
    zeige();
    r.satz(sofort ? level.text : "");
    await Promise.all([szene.stelleNetz(lage.netz, sofort ? 0 : 0.5), szene.stelleKrabben(lage.krabben, sofort), sofort ? null
      : szene.holeBall(ball.von)]);
    if (meine !== lauf) return;
    await w.warte(sofort ? 0.7 : 0.1);
    if (meine === lauf) await krabbeDran(auf.wer, meine);
  }
  /** Eine Krabbe schlägt ball. Ohne Term rutscht die Robbe von selbst hin, sonst muss das Kind die Stelle finden */
  async function krabbeDran(wer, meine) {
    if (form) {
      platz = null;
      klammerArt = baelle || level.zufall ? 1 + (baelle % 2) : 0;
      baelle++;
      wirft = wer;
      phase = "annehmen";
      zeige();
      zeigeMarken();
      r.satz(gerade ? `${gerade}<br>Wo landet ihr Ball?` : aufgabe(), !!gerade);
      gerade = "";
      return holeGemerkt();
    }
    await szene.schlagKrabbe(wer, ball, flugzeit(ball), ball.nach);
    if (meine === lauf) dran();
  }
  let wirft = 0, // Krabbe, die gerade schlägt
    gerade = ""; // Urteil über den letzten Schlag, solange der Ballwechsel weiterläuft
  async function nimmAn() {
    const meine = lauf;
    phase = "flug";
    klang.tipp();
    zeige();
    r.satz("");
    await szene.schlagKrabbe(wirft, ball, flugzeit(ball), platz);
    if (meine !== lauf) return;
    if (platz === ball.nach) return dran();
    szene.zeigeMasse(ball, { scheitel: scheitel(ball), y0: amNetz(ball), farbe: "krabbe" });
    szene.zeigeMarken({ von: ball.nach });
    fehler.daneben++;
    letzter = {};
    void szene.daneben();
    punkt(1, landung(ball, form, klammerArt));
  }
  /** Die Robbe hat den Ball */
  function dran() {
    phase = "zielen";
    letzterFlug = true;
    lage = { ...lage, von: ball.nach };
    if (form && nr === erster) letzter ??= {};
    szene.raeume({ krabbe: false }); // der eigene Bogen von vorhin gehört zu einem anderen Abschlag
    szene.blass("krabbe", 0.3);
    zeige();
    zeigeMarken();
    r.satz(gerade ? `${gerade}<br>Du bist wieder dran.` : aufgabe(), !!gerade);
    gerade = "";
    holeGemerkt();
  }
  async function schlag() {
    const meine = lauf,
      e = schlage(lage, -a / 100, nach),
      orte = lage.krabben.map((k) => k.x);
    phase = "flug";
    letzterFlug = true;
    letzter = { lage, e };
    szene.raeume();
    zeige();
    r.satz("");
    await szene.schlagRobbe(e);
    if (meine !== lauf) return;
    const netz = e.art === "netz";
    if (!netz && (!knapp || e.luft < knapp.luft)) knapp = { luft: e.luft };
    szene.zeigeMasse(e.ball, { y0: e.y0, scheitel: netz ? null : e.scheitel, fehler: netz });
    if (netz) szene.zeigeRest(e.ball);
    else szene.zeigeZonen(e.weiten, orte);
    const text = urteil(e, lage.krabben);
    if (netz) {
      fehler.netz++;
      return punkt(1, text);
    }
    if (e.art === "frei") return punkt(0, text);
    if (e.art === "da") {
      r.satz(text, true);
      await w.warte(0.12);
      if (meine !== lauf) return;
      await szene.schmettere(e.wer, nach, lage.von < -4 ? -2 : -7);
      if (meine !== lauf) return;
      fehler.da++;
      return punkt(1, text);
    }
    // Hechtsprung: Der Ball kommt zurück
    const neu = antwort(lage, e, zufall, level.klug, form);
    gerade = text;
    r.satz(text, true);
    await w.warte(0.9);
    if (meine !== lauf) return;
    lage = neu.lage;
    ball = neu.ball;
    if (form && !glatt(ball, form)) form = FORMEN.find((f) => glatt(ball, f));
    nach = null;
    letzterFlug = false;
    szene.zeigeZonen(null);
    szene.zeigeMarken({});
    if (form) szene.raeume();
    await krabbeDran(e.wer, meine);
  }

  // ---------- Punkte und Ende ----------
  function punkt(wem, text) {
    punkte[wem]++;
    zeigeZaehler();
    szene.jubel(wem === 0);
    if (wem === 0) klang.fang(punkte[0] + 1);
    else klang.schade();
    if (punkte[wem] >= level.bis) return void schluss(wem === 0, text);
    phase = "punkt";
    r.satz(text, true);
    zeige();
  }
  async function schluss(gewonnen, text) {
    const meine = lauf;
    phase = "flug";
    r.satz(text, true);
    zeige();
    if (gewonnen && !gemeldet) {
      gemeldet = true;
      melde.geschafft?.();
    }
    if (!gewonnen) melde.versuch?.();
    if (gewonnen) {
      klang.jubel();
      for (const x of [-6, -3, 0]) void w.funken([x, 3.2, -1], [0xf2b23a, 0x2f7fb8, 0xd8433b, 0xfff3d6], { n: 26, tempo: 4.5, dauer: 1.4,
        groesse: 0.13, schwere: 6 });
    }
    await w.warte(gewonnen ? 1.3 : 1.7);
    if (meine !== lauf) return;
    phase = "ende";
    zeige();
    const stand = `${punkte[0]} : ${punkte[1]}`,
      nochmal = (haupt) => ({ text: level.zufall ? "Neuer Satz" : "Noch einmal", haupt, tu: () => (nr++, beginne()) });
    if (gewonnen) {
      const serie = level.zufall ? merkeSerie(true) : "",
        luft = knapp ? `Dein knappster Ball ging ${knapp.luft < 0.005 ? "genau über die Netzkante" : `${mit(Math.round(knapp.luft * 100), "cm")} über das Netz`}.` : "";
      return r.ende({
        titel: `Satz gewonnen, ${stand}`,
        text: serie || luft,
        knoepfe: level.zufall
          ? [{ text: "Zur Übersicht", tu: () => melde.weiter?.() }, nochmal(true)]
          : [nochmal(false), { text: ort.letztes ? "Zur Übersicht" : "Weiter", haupt: true, tu: () => melde.weiter?.() }],
      });
    }
    if (level.zufall) merkeSerie(false);
    let mehr = "";
    if (letzter?.e) {
      const b = rueckblick(letzter.lage, letzter.e, level.klug);
      mehr = b.text;
      void szene.blickZurueck(letzter.lage, b.e);
    }
    r.ende({ titel: `Satz verloren, ${stand}`, text: `${bilanz(fehler)}${mehr ? `<br>${mehr}` : ""}`, knoepfe: [nochmal(true)] });
  }
  function merkeSerie(sieg) {
    const alt = r.lies(),
      serie = sieg ? (alt.serie ?? 0) + 1 : 0,
      rekord = Math.max(alt.rekord ?? 0, serie);
    r.merke({ serie, rekord });
    return serie > 1 ? `${serie} Sätze in Folge gewonnen.${rekord > serie ? ` Dein Rekord sind ${rekord}.` : ""}` : rekord > 1
      ? `Dein Rekord: ${rekord} Sätze in Folge.` : "";
  }

  // ---------- Beginn ----------
  /** stand: ein unterbrochener Satz, der weitergeht, der Ballwechsel beginnt dabei neu */
  function beginne(stand = null) {
    lauf++;
    w.stopp();
    if (level.zufall && !stand) ((lagen = neueLagen(neueSaat(), level)), (nr = 0));
    else if (!level.zufall) lagen = level.lagen;
    erster = nr;
    zufall = wuerfel(neueSaat());
    punkte = [0, 0];
    fehler = { netz: 0, da: 0, daneben: 0 };
    knapp = null;
    if (stand) ({ lagen, nr, erster, punkte, fehler, knapp } = stand);
    letzter = null;
    gemeldet = false;
    nur = absage = null;
    gerade = "";
    gemerkt = null;
    zieht = false;
    r.ende(null);
    zeigeZaehler();
    void eroeffne(true);
  }
  function hilfe() {
    const lageTipp = () => ({ phase, lage, ball, form, art: klammerArt, nach, klug: level.klug }),
      dran = () => phase === "annehmen" || phase === "zielen",
      warten = "Warte, bis du am Ball bist. Dann hilft dir dieser Tipp weiter.",
      ring = (x) => szene.sandRahmen(x);
    r.hilfe({
      tipp: [
        level.tipp,
        {
          text() {
            if (!dran()) return warten;
            const { text, zeigt } = tippLage(lageTipp());
            if (zeigt) szene.zeigeZonen(zeigt.weiten, lage.krabben.map((k) => k.x));
            return text;
          },
          ziel: () => (phase === "annehmen" ? ring(ball.von) : null),
          zu: () => phase === "zielen" && szene.zeigeZonen(null),
        },
        {
          text: () => (dran() ? tippZug(lageTipp()) : warten),
          ziel: () => (phase === "zielen" ? ring(bester(lage, 2, level.klug).nach) : null),
        },
      ],
      erklaerung: () => void einfuehrung(true),
      mehr: [...(level.neu ? [{ text: "Neu in diesem Level", tu: () => void r.karte(KARTEN[level.neu]) }] : []), { text: "Neustart", tu: neustart }],
    });
  }
  function neustart() {
    r.karteZu();
    if (pause) ({ level, nr, a } = pause);
    pause = null;
    r.titel(level.name, ort.nummer);
    hilfe();
    beginne();
  }
  function starte(neues, neuerOrt = {}) {
    r.karteZu();
    pause = null;
    level = neues;
    ort = neuerOrt;
    nr = baelle = 0;
    a = 10;
    r.titel(level.name, ort.nummer);
    hilfe();
    beginne();
    if (ort.erklaeren) return void einfuehrung(false);
    const gesehen = r.lies().neu ?? [];
    if (level.neu && !gesehen.includes(level.id)) {
      r.merke({ neu: [...gesehen, level.id] });
      void r.karte(KARTEN[level.neu]);
    }
  }

  // ---------- Einführung: der erste Ballwechsel im ersten Level ----------
  async function einfuehrung(zurueck) {
    standFrei = false;
    r.karteZu();
    if (zurueck) {
      const laeuft = Math.max(...punkte) < level.bis;
      pause ??= { level, nr, a, stand: laeuft ? { lagen, nr: phase === "punkt" ? nr + 1 : nr, erster, punkte, fehler, knapp } : null };
      level = KAPITEL[0].level[0];
      r.titel("Erklärung");
      nr = 0;
      a = 10;
      beginne();
    }
    const meine = lauf,
      setze = (f) => ((nur = f), zeige()),
      dran = () => phase === "zielen";
    a = 15;
    nur = () => false;
    zeige();
    await r.fuehre([
      { text: `Der Sand ist die <span class="eng">x-Achse</span>, das Netz steht bei ${stelle(0)}. Die Krabbe schlägt auf.`, fertig: dran },
      {
        text: `Dein Ball liegt bei ${stelle(-4, "von")}. Tippe rechts vom Netz in den Sand, mindestens ${mit(4, "m")} weg von der Krabbe.`,
        ziel: () => szene.sandRahmen(6.5, 2),
        start: () => {
          setze((was, x) => was === "nach" && x >= 5);
          absage = (x) => `Bei ${stelle(x, "nach")} ist die Krabbe schnell. Geh weiter weg, mindestens bis ${stelle(5, "nach")}.`;
        },
        fertig: () => nach !== null,
      },
      {
        text: `Mit <span class="f-a">${v("a")}</span> stellst du ein, wie steil der Ball fliegt. Dreh, bis er knapp über das Netz geht.`,
        ziel: () => $("eigen").querySelector('[data-rad="a2"]'),
        start: () => ((absage = null), setze((was) => was === "a")),
        fertig: () => amNetz(eigenerBall()) >= lage.netz && amNetz(eigenerBall()) <= lage.netz + 0.65,
      },
      {
        text: "Der gestrichelte Bogen ist nur eine Vorschau. Jetzt schlag.",
        ziel: () => $("los"),
        start: () => setze((was) => was === "schlag"),
        fertig: () => phase === "punkt",
      },
      {
        text: "Farbig siehst du, wie weit die Krabbe in der Flugzeit kommt, schraffiert ihren Sprung. Bei einem flachen Ball sind das knapp 4 m.",
        start: () => setze(() => false),
        weiter: "Weiter",
      },
      {
        text: `Wer zuerst ${level.bis} Punkte hat, gewinnt den Satz. Ab jetzt siehst du den Bogen erst nach dem Schlag.`,
        ziel: () => $("zaehler"),
        start: () => {
          standFrei = true;
          if (r.frei().b < 700) szene.raeume(); // sonst lägen die Schilder halb unter der Karte
        },
        weiter: zurueck ? "Zurück ins Spiel" : "Los",
      },
    ]);
    if (meine !== lauf) return;
    nur = null;
    if (!zurueck) return zeige();
    if (!pause) return;
    const { stand } = pause;
    ({ level, nr, a } = pause);
    pause = null;
    r.titel(level.name, ort.nummer);
    beginne(stand);
  }

  // Die Karte liegt neben dem Netz oben, am Handy quer über die Bühne, damit Sand und Bogen frei bleiben
  let standFrei = false; // Die Karte lässt am Handy den Punktestand frei, sonst liegt sie darüber, damit der Bogen zu sehen ist
  r.karteOrt(() => {
    const k = $("karte"),
      f = r.frei(),
      b = Math.min(f.b - 16, f.b < 700 ? 420 : Math.max(400, 24 * parseFloat(getComputedStyle($("blatt")).fontSize))),
      tief = f.b < 700 && standFrei ? 38 : 0;
    k.style.width = b + "px";
    $("blatt").classList.toggle("standfrei", standFrei);
    return { x: f.b < 700 ? (f.b - b) / 2 : 12, y: f.y + 6 + tief, b };
  });
  r.beiMass(() => lage && szene.neuGelegt());

  // ---------- Nur für Prüfungen ----------
  const probe = {
    stand: () => ({ level: level.id, phase, punkte: [...punkte], nr, von: lage?.von, nach, a: -a / 100, platz, netz: lage?.netz,
      krabben: lage?.krabben.map((k) => k.x), ball, form, fuehrt: r.fuehrt(), ende: !$("ende").hidden }),
    raffer: (x) => w.raffer(x),
    druecke,
    verstelle,
    stelle(neuA, x) {
      while (nach !== x) (nach === null ? ziele(x) : verstelle("nach", Math.sign(x - nach)));
      while (a !== Math.round(-neuA * 100)) verstelle(Math.abs(Math.round(-neuA * 100) - a) >= 10 ? "a1" : "a2",
        (Math.abs(Math.round(-neuA * 100) - a) >= 10 ? 10 : 1) * Math.sign(Math.round(-neuA * 100) - a));
    },
    bester: () => bester(lage, 2, level.klug),
    ort: (x, y = 0) => szene.schirm(x, y),
    /** spielt den Satz bis zum Sieg über dieselben Wege wie das Kind */
    async loese(bis = "ende") {
      r.karteZu();
      const meine = lauf;
      while (phase !== bis && meine === lauf) {
        if (phase === "annehmen") (warteBei(ball.nach), druecke());
        else if (phase === "zielen") {
          const b = bester(lage, 2, level.klug);
          probe.stelle(b.a, b.nach);
          druecke();
        } else if (phase === "punkt") druecke();
        await new Promise((o) => setTimeout(o, 20));
      }
    },
  };
  return { starte, beende: () => lauf++, probe };
}
