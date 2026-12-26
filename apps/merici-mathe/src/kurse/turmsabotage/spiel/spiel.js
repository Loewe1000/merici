// Ablauf und Bedienung. Regeln: regeln.js, Bild: szene.js, Texte: worte.js.
import { formel } from "../../spielwerk/satz.js";
import { neueSaat } from "../../spielwerk/zufall.js";
import { KAPITEL } from "./level.js";
import { GRUND, HOCH, istBruch, istMinus, potenz } from "./potenz.js";
import { DU, KAESTEN, darf, fertig, groessterFehler, kasten, lagen, marderZug, musterspiel, naechste, neueLage, neuesSpiel, nochMoeglich, paarStand,
  paarVon, passt, stand, teilVon, turm, werVon, ziehe } from "./regeln.js";
import { NEU, ZEICHEN, grundHtml, guterZug, karteHtml, karteText, nenntKasten, rechnung, rueckblickHtml, schoenstesPaar, teilName, tippLage, tippZug,
  turmName, warumNicht, wertHtml, zugSatz } from "./worte.js";

const WACKEL = 24, // so weit darf ein Finger beim Tippen wandern
  ZUGTIPPS = 2; // so oft je Partie nennt der Tipp Kästchen oder Karte

export function baueSpiel(r, szene) {
  const { $, klang, melde } = r,
    { w, marder } = szene;
  $("feld").innerHTML = `<div id="karten" role="group" aria-label="Offene Karten">${[0, 1, 2]
    .map((i) => `<button class="karte mathe" type="button" data-karte="${i}"></button>`).join("")}
      <span id="danach"><small>danach</small><span class="karte klein mathe"></span></span></div>
    <div id="rechnung"><small></small><div class="mathe"></div></div>`;
  $("schilder").innerHTML = `<div id="skala" class="mathe"></div>` + [0, 1, 2].map((p) => `<div class="paar" data-paar="${p}">${[0, 1].map((wer) =>
    `<div class="tafel t${wer}" data-turm="${p * 2 + wer}"><span class="wer">${wer ? "Marder" : "Du"}</span>${[GRUND, HOCH].map((t) =>
      `<button class="kasten ${t ? "oben" : "unten"} mathe" type="button" data-kasten="${kasten(p, wer, t)}"></button>`).join("")}
        <span class="potenz mathe"></span></div>`).join("")}
      <div class="vergleich mathe"><span class="wert"></span><span class="zeichen"></span><span class="wert"></span></div></div>`).join("");
  const alle = (q) => [...r.wurzel.querySelectorAll(q)],
    kaesten = alle(".kasten").sort((a, b) => a.dataset.kasten - b.dataset.kasten),
    karten = alle("#karten > .karte"),
    tafeln = alle(".tafel"),
    paare = alle(".paar");

  let level = null,
    ort = {},
    lage = null,
    klug = {},
    s = null,
    verlauf = [], // Stand vor jedem Zug, zuletzt der jetzige
    phase = "lauf", // du, lauf (etwas bewegt sich), marder, ende
    wahl = null, // Platz der gewählten Karte
    zuletzt = null, // Kästchen des letzten Zugs
    zeigt = null, // Turm, dessen Rechnung im Bedienfeld steht
    stehen = new Set(), // Türme, die in der Szene schon gebaut sind
    nur = null, // in der Einführung: was gerade erlaubt ist, Test (art, wert)
    pause = null,
    rat = null, // { s, z }: der Zug, von dem der offene Tipp spricht
    zugtipps = [], // Stände, zu denen das Kind den Tipp mit dem Zug geöffnet hat
    unterwegs = null, // Stand nach dem Zug, dessen Karte gerade fliegt
    gewertet = false, // Ergebnis ist schon gemeldet
    serie = 0, // Siege in Folge vor dieser Partie
    gemerkt = null, // Tipp auf eine Karte, während der Marder dran war
    lauf = 0;
  const auf = (art, wert) => !nur || nur(art, wert);

  // ---------- Anzeigen ----------
  function zeigeZaehler() {
    const t = stand(s.felder.map((x, k) => (stehen.has(k >> 1) ? x : null)));
    r.zaehler(`<span class="du name">Du</span><span class="punkte mathe"><span class="du">${t.du}</span> : <span class="er">${t.marder}</span></span>
      <span class="er name">Marder</span>`);
  }
  function setzeKarte(e, k) {
    e.innerHTML = k ? karteHtml(k) : "";
    e.classList.toggle("bruch", !!k && istBruch(k));
  }
  function zeigeKarten() {
    const ende = fertig(s);
    karten.forEach((e, i) => {
      setzeKarte(e, ende ? null : s.offen[i]);
      e.classList.toggle("leer", ende);
      e.classList.toggle("an", wahl === i);
      e.setAttribute("aria-pressed", String(wahl === i));
      e.setAttribute("aria-label", ende ? "leer" : `Karte ${karteText(s.offen[i])}`);
    });
    const rest = s.felder.filter((x) => x === null).length;
    setzeKarte($("danach").querySelector(".karte"), rest > 3 ? naechste(s) : null);
    $("danach").classList.toggle("weg", rest <= 3);
    $("karten").classList.toggle("ruht", phase !== "du");
  }
  function zeigeKaesten() {
    const karte = wahl === null ? null : s.offen[wahl];
    kaesten.forEach((e, k) => {
      const x = s.felder[k],
        klammer = x !== null && teilVon(k) === GRUND && (istMinus(x) || istBruch(x));
      const html = x === null ? "" : klammer ? `<span class="kl">(</span>${karteHtml(x)}<span class="kl">)</span>` : karteHtml(x);
      if (e.dataset.html !== html) ((e.innerHTML = html), (e.dataset.html = html));
      e.classList.toggle("voll", x !== null);
      e.classList.toggle("bruch", x !== null && istBruch(x));
      e.classList.toggle("lang", klammer);
      e.classList.toggle("frei", karte !== null && x === null && passt(s.o, karte, teilVon(k)) && auf("kasten", k));
      e.classList.toggle("zu", karte !== null && x === null && !(passt(s.o, karte, teilVon(k)) && auf("kasten", k)));
      e.classList.toggle("neu", zuletzt === k);
      e.classList.toggle("ganz", x !== null && s.felder[k ^ 1] !== null);
      e.setAttribute("aria-label", `${teilName(k)}, ${turmName(paarVon(k), werVon(k))}, ${x === null ? "leer" : karteText(x)}`);
    });
    // Fertige Potenz: aus den zwei Kästchen wird eine gesetzte Formel
    tafeln.forEach((e, i) => {
      const [g, h] = [s.felder[i * 2], s.felder[i * 2 + 1]],
        html = g === null || h === null ? "" : `<span class="g">${grundHtml(g)}</span><sup class="h">${karteHtml(h)}</sup>`,
        f = e.querySelector(".potenz");
      if (f.dataset.html !== html) ((f.innerHTML = html), (f.dataset.html = html));
      if (html) [...f.children].forEach((x, t) => x.classList.toggle("neu", zuletzt === i * 2 + t));
    });
    passeTafeln();
  }
  function zeigePaare() {
    const fahnen = [];
    paare.forEach((e, p) => {
      const [a, b] = [0, 1].map((wer) => (stehen.has(p * 2 + wer) ? turm(s.felder, p, wer) : null)),
        x = a && b ? paarStand(s.felder)[p] : null,
        [l, z, re] = e.querySelector(".vergleich").children;
      l.innerHTML = a ? wertHtml(a) : "";
      re.innerHTML = b ? wertHtml(b) : "";
      z.innerHTML = x === null ? "?" : ZEICHEN[x];
      e.classList.toggle("sieg0", x === 1);
      e.classList.toggle("sieg1", x === -1);
      e.classList.toggle("gleich", x === 0);
      if (x) fahnen.push(p * 2 + (x === 1 ? 0 : 1));
    });
    passeTafeln();
    szene.setzeFahnen(fahnen);
    zeigeZaehler();
  }
  /** Rechnung des Turms i ins Bedienfeld */
  function zeigeRechnung(i) {
    zeigt = i;
    const [titel, inhalt] = $("rechnung").children;
    titel.textContent = i === null ? "" : turmName(i >> 1, i & 1);
    inhalt.innerHTML = i === null ? "" : rechnung(s.felder[i * 2], s.felder[i * 2 + 1]);
    $("rechnung").classList.toggle("t1", i !== null && (i & 1) === 1);
    $("rechnung").classList.toggle("leer", i === null);
    if (i === null) titel.textContent = "Hier steht die Rechnung, sobald ein Turm fertig ist.";
    passeRechnung();
  }
  /** Lange Rechnungen etwas kleiner setzen, damit sie in eine Zeile passen */
  function passeRechnung() {
    const e = $("rechnung").children[1];
    e.style.fontSize = "";
    if (e.scrollWidth > e.clientWidth && e.clientWidth)
      e.style.fontSize = `calc(${(e.clientWidth / e.scrollWidth) * 0.98} * ${getComputedStyle(e).fontSize})`;
  }
  /** Dasselbe für die Formeln auf den Tafeln und die Werte darunter */
  function passeTafeln() {
    const enge = (e, breit, b) => {
      e.style.fontSize = b > breit && breit > 0 ? `calc(${(breit / b).toFixed(3)} * ${getComputedStyle(e).fontSize})` : "";
    };
    for (const e of alle(".potenz")) {
      e.style.fontSize = "";
      // Hochzahlen haben eine kleinste Schriftgröße, darum in mehreren Schritten
      for (let i = 0; i < 4 && e.children.length; i++) {
        const b = [...e.children].reduce((x, c) => x + c.getBoundingClientRect().width, 0) + 2;
        if (b <= e.clientWidth - 2) break;
        enge(e, e.clientWidth - 3, b);
      }
    }
    for (const e of alle(".wert")) {
      e.style.fontSize = "";
      const st = getComputedStyle(e),
        innen = document.createRange();
      innen.selectNodeContents(e);
      enge(e, e.clientWidth - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight) - 2, innen.getBoundingClientRect().width);
    }
  }
  function zeige() {
    zeigeKarten();
    zeigeKaesten();
  }

  // ---------- Platz im Bild ----------
  function legeAus() {
    if (!s) return;
    const blatt = $("blatt"),
      f = r.frei();
    for (let i = 0; i < 2; i++) {
      // Größe der Tafeln hängt an der Spaltenbreite, die Spaltenbreite an der Höhe der Tafeln: zwei Runden reichen
      const hoch = paare[0].offsetHeight || 130,
        l = szene.lege(hoch + 10);
      blatt.style.setProperty("--spalte", `${l.breit.toFixed(1)}px`);
      blatt.classList.toggle("schmal", l.breit < 92);
      paare.forEach((e, p) => {
        const x = (l.spalten[p * 2] + l.spalten[p * 2 + 1]) / 2;
        Object.assign(e.style, { left: `${x - l.breit}px`, width: `${l.breit * 2}px`, top: `${l.oben + 3}px` });
      });
      if (i) zeigeSkala(l);
    }
    blatt.style.setProperty("--oben", `${f.y}px`);
    passeRechnung();
    passeTafeln();
  }
  function zeigeSkala(l) {
    const eng = l.stufe < 23,
      schmal = l.breit < 90;
    $("skala").innerHTML = l.marken
      .filter((m) => m.n === null || !(eng || schmal) || m.n % 2 === 0)
      .filter((m) => !(m.n === null && l.eins < 20))
      .map((m) => {
        const wert = m.n === null ? "0" : wertHtml({ z: 10 ** m.n, n: 1, w: 10 ** m.n });
        const rechts = (m.x - (schmal ? 6 : 14)).toFixed(1);
        return `<span style="top:${m.y.toFixed(1)}px;right:calc(100% - ${rechts}px)">${m.vor < 0 ? "−" : ""}${wert}</span>`;
      })
      .join("");
  }

  // ---------- Zug des Kindes ----------
  const FRAGE = () => {
    const k = s.offen[wahl],
      wo = k === "0" || (istMinus(k) && s.o.minus) ? "als Hochzahl" : istBruch(k) && s.o.bruch ? "als Grundzahl" : "als Grundzahl oder Hochzahl";
    return `Leg ${istBruch(k) ? "" : "die "}${formel(karteHtml(k))} ${wo}, bei dir oder beim Marder.`;
  };
  function waehle(i) {
    if (phase === "marder" || phase === "lauf") return void (gemerkt = { i, karte: s.offen[i] });
    if (phase !== "du" || !auf("karte", i)) return;
    if (wahl !== i) klang.tipp();
    wahl = i;
    zeige();
    if (!nur) r.satz(FRAGE());
  }
  function tippeKasten(k) {
    if (phase !== "du") return;
    if (s.felder[k] !== null) {
      if (stehen.has(k >> 1)) return zeigeRechnung(k >> 1);
      return wahl === null ? undefined : r.satz("Dieses Kästchen ist schon belegt.");
    }
    if (wahl === null) return void (nur || r.satz("Wähle zuerst eine Karte."));
    if (!passt(s.o, s.offen[wahl], teilVon(k))) {
      klang.ton(140, { dauer: 0.12, staerke: 0.07, bis: 100 });
      return r.satz(warumNicht(s.o, s.offen[wahl], teilVon(k)));
    }
    if (auf("kasten", k)) void lege(wahl, k);
  }
  /** Karte wandert von a nach b (Elemente) */
  async function fliege(a, b, karte, klasse, dauer, von = null) {
    const o = $("blatt").getBoundingClientRect(),
      A = von ?? a.getBoundingClientRect(),
      B = b.getBoundingClientRect(),
      e = document.createElement("span");
    e.className = `karte mathe fliegt ${klasse}`;
    setzeKarte(e, karte);
    Object.assign(e.style, { width: `${A.width}px`, height: `${A.height}px`, left: `${A.left - o.left}px`, top: `${A.top - o.top}px` });
    $("blatt").append(e);
    const g = Math.min(1, (B.height + 8) / A.height),
      dx = B.left + B.width / 2 - A.left - A.width / 2,
      dy = B.top + B.height / 2 - A.top - A.height / 2,
      weg = Math.hypot(dx, dy);
    await w.lauf(dauer, (k) => {
      e.style.transform = `translate(${dx * k}px, ${dy * k - Math.sin(k * Math.PI) * Math.min(46, weg * 0.12)}px) scale(${1 + (g - 1) * k})`;
    });
    e.remove();
  }
  async function fuehreAus(platz, k, von = null) {
    const meine = lauf,
      karte = s.offen[platz],
      wer = s.dran,
      alt = karten[platz],
      neu = ziehe(s, platz, k);
    phase = "lauf";
    wahl = null;
    unterwegs = neu;
    zeige();
    alt.classList.add("weg");
    klang.wusch();
    await fliege(alt, kaesten[k], karte, `t${wer}`, wer === DU ? (von ? 0.14 : 0.3) : 0.5, von);
    if (meine !== lauf) return false;
    alt.classList.remove("weg");
    klang.klack();
    s = neu;
    unterwegs = null;
    verlauf.push(s);
    zuletzt = k;
    zeige();
    karten[platz].classList.add("kommt");
    for (const i of s.tausch ?? []) karten[i].classList.add("kommt");
    void w.warte(0.3).then(() => karten.forEach((e) => e.classList.remove("kommt")));
    const i = k >> 1,
      wert = turm(s.felder, i >> 1, i & 1);
    if (!wert) return true;
    zeigeRechnung(i);
    await szene.baue(i, wert.w, wer === DU ? 1 : 0.9);
    if (meine !== lauf) return false;
    stehen.add(i);
    const vorher = marderLaune(i, wert, wer);
    marder.laune(vorher);
    zeigePaare();
    const p = paarStand(s.felder)[i >> 1];
    if (p === 1) klang.fang(3);
    else if (p === -1) klang.ton(262, { dauer: 0.3, art: "triangle", bis: 220 });
    return true;
  }
  /** Miene des Marders zum fertigen Turm */
  function marderLaune(i, wert, wer) {
    const gross = wert.w >= 100,
      klein = wert.w <= 1,
      seiner = i & 1;
    if (seiner ? gross : klein) return wer === DU ? "froh" : (marder.lache(), "reibt");
    if (seiner ? klein : gross) return seiner ? "aerger" : "staunt";
    return "ruhig";
  }
  async function lege(platz, k, von) {
    const meine = lauf;
    r.satz("");
    if (!r.fuehrt()) r.karteZu(); // ein offener Tipp gilt nicht mehr
    if (level.zufall && !s.zuege.length) r.merke({ serie: 0 }); // Abbrechen zählt wie Verlieren, ein Sieg trägt die Serie wieder ein
    if (!(await fuehreAus(platz, k, von))) return;
    if (fertig(s)) return void schluss();
    await marderDran(meine);
  }
  async function marderDran(meine) {
    phase = "marder";
    zeige();
    r.satz("Der Marder ist am Zug.");
    marder.schau(-0.4, -0.7);
    const eben = stehen.has(s.zuege.at(-1).k >> 1); // gerade ist ein Turm fertig geworden: Zeit zum Hinsehen
    await w.warte(eben ? 0.9 : 0.25);
    if (meine !== lauf) return;
    marder.laune("denkt");
    await w.warte(0.55);
    if (meine !== lauf) return;
    const z = marderZug(s, klug),
      zug = { ...z, karte: s.offen[z.platz] };
    karten[z.platz].classList.add("greift");
    marder.zeige();
    await w.warte(0.4);
    karten[z.platz].classList.remove("greift");
    if (meine !== lauf || !(await fuehreAus(z.platz, z.k))) return;
    if (fertig(s)) return void schluss();
    marder.schau(-0.25, -0.2);
    phase = "du";
    zeige();
    hilfe();
    r.satz(`${zugSatz(zug)} Du bist am Zug.`);
    if (gemerkt && s.offen[gemerkt.i] === gemerkt.karte) waehle(gemerkt.i);
    gemerkt = null;
  }

  // ---------- Ende ----------
  async function schluss() {
    const meine = lauf,
      t = stand(s.felder),
      sieg = t.du > t.marder,
      patt = t.du === t.marder;
    phase = "lauf";
    gewertet = true;
    naechsteLage(); // schon jetzt: Auch wer das Level verlässt, bekommt danach andere Karten
    zeige();
    r.satz("");
    const ruecken = sieg ? null : groessterFehler(verlauf, klug);
    if (sieg) melde.geschafft?.();
    else melde.versuch?.();
    marder.laune(sieg ? "aerger" : patt ? "ruhig" : "froh");
    marder.schau(0, 0);
    if (sieg) {
      klang.jubel();
      const p = paarStand(s.felder);
      p.forEach((x, i) => {
        if (x !== 1) return;
        const o = [(i - 1) * 3.55 - 0.86, 1.6, 0.4];
        void w.funken(o, [0x2f8f97, 0xf4b92f, 0xf2efe4, 0x4b3b6b], { n: 28, tempo: 4.6, dauer: 1.4, groesse: 0.13, schwere: 6 });
      });
    } else if (!patt) (marder.lache(), klang.schade());
    await w.warte(sieg ? 1.1 : 1.3);
    if (meine !== lauf) return;
    phase = "ende";
    zeige();
    const punkte = `${t.du} : ${t.marder}`;
    if (sieg) {
      const nochmal = { text: level.zufall ? "Neue Karten" : "Noch einmal", haupt: !!level.zufall, tu: () => beginne(true) },
        weiter = { text: level.zufall || ort.letztes ? "Zur Übersicht" : "Weiter", haupt: !level.zufall, tu: () => melde.weiter?.() };
      return r.ende({
        titel: `Gewonnen, ${punkte}`,
        text: (level.zufall && merkeSerie()) || schoenstesPaar(s.felder),
        knoepfe: level.zufall ? [weiter, nochmal] : [nochmal, weiter],
      });
    }
    zuletzt = null;
    zeigeKaesten();
    if (ruecken) tafeln[ruecken.zug.k >> 1].querySelector(".potenz").children[ruecken.zug.k & 1].classList.add("schuld");
    r.ende({
      titel: patt ? `Unentschieden, ${punkte}` : `Verloren, ${punkte}`,
      text: rueckblickHtml(ruecken, s.felder),
      knoepfe: [{ text: "Neue Karten", haupt: true, tu: () => beginne(true) }],
    });
  }
  function merkeSerie() {
    const jetzt = serie + 1,
      rekord = Math.max(r.lies().rekord ?? 0, jetzt);
    r.merke({ serie: jetzt, rekord });
    if (jetzt > 1) return `${jetzt} Siege in Folge.${rekord > jetzt ? ` Dein Rekord sind ${rekord}.` : ""}`;
    return rekord > 1 ? `Dein Rekord sind ${rekord} Siege in Folge.` : "";
  }

  // ---------- Beginn ----------
  function raeume() {
    lauf++;
    w.stopp();
    for (const e of alle(".fliegt")) e.remove();
    for (const e of [...karten, ...kaesten]) e.classList.remove("weg", "greift", "kommt");
    zieht = null;
    wahl = zuletzt = gemerkt = nur = unterwegs = null;
    stehen = new Set();
    szene.raeume();
    r.ende(null);
  }
  function naechsteLage() {
    if (level.zufall) return;
    const runden = r.lies().runden ?? {};
    r.merke({ runden: { ...runden, [level.id]: ((runden[level.id] ?? 0) + 1) % lagen(level).length } });
  }
  /** neu: andere Karten, sonst dieselben noch einmal. Feste Level haben mehrere geprüfte Lagen, die reihum kommen */
  function beginne(neu = false) {
    raeume();
    if (level.zufall) {
      serie = r.lies().serie ?? 0;
      if (neu || !lage) {
        klug = { patzer: level.patzer[Math.min(serie, level.patzer.length - 1)] };
        lage = neueLage(neueSaat(), level.arten, klug);
      }
    } else {
      const alle = lagen(level);
      if (neu && !gewertet) naechsteLage();
      klug = level.klug;
      lage = alle[pause ? 0 : (r.lies().runden?.[level.id] ?? 0) % alle.length];
    }
    zugtipps = [];
    gewertet = false;
    stelleAuf(neuesSpiel(lage));
    hilfe();
    r.satz(level.text);
  }
  function stelleAuf(neu, alt = null) {
    s = neu;
    verlauf = alt ?? [s];
    szene.masse({ oben: 4.67, unten: s.o.karten.some(istMinus) && !s.o.minus ? 3.01 : 0 });
    for (let i = 0; i < 6; i++) {
      const t = turm(s.felder, i >> 1, i & 1);
      if (t) (stehen.add(i), szene.setze(i, t.w));
    }
    phase = s.dran === DU ? "du" : "lauf";
    marder.laune("ruhig");
    marder.schau(-0.3, -0.1);
    zeige();
    zeigePaare();
    zeigeRechnung(stehen.size ? (zeigt !== null && stehen.has(zeigt) ? zeigt : [...stehen].at(-1)) : null);
    legeAus();
  }
  /** Nach jedem Zug neu, damit die Tipps wieder bei Stufe 1 beginnen */
  function hilfe() {
    const warten = "Warte, bis du am Zug bist. Dann hilft dir dieser Tipp weiter.",
      // Text und Ring sprechen vom selben Zug, auch wenn das Kind inzwischen weitergespielt hat
      rate = (text, zug) => () => {
        rat = null;
        if (phase !== "du") return phase === "ende" ? "Die Partie ist zu Ende." : warten;
        if (!nochMoeglich(s)) return text(s);
        rat = { s, z: guterZug(s) };
        if (zug && !zugtipps.includes(s)) zugtipps.push(s);
        return text(s, rat.z) + (zug && zugtipps.length === ZUGTIPPS ? " Mehr Tipps zu einem Zug gibt es in dieser Partie nicht." : "");
      },
      ring = (zu) => () => (rat?.s === s && phase === "du" ? zu(rat.z) : null),
      stufen = [
        level.tipp,
        { text: rate(tippLage, false), ziel: ring((z) => paare[paarVon(z.k)]) },
        { text: rate(tippZug, true), ziel: ring((z) => (nenntKasten(s, z) ? kaesten[z.k] : karten[z.platz])) },
      ];
    r.hilfe({}); // Zähler der Stufen im Rahmen auf Anfang
    r.hilfe({
      tipp: zugtipps.length < ZUGTIPPS || zugtipps.includes(s) ? stufen : stufen.slice(0, 2),
      erklaerung: () => void einfuehrung(true),
      mehr: [...(level.neu ? [{ text: "Neu in diesem Level", tu: () => void r.karte(NEU[level.neu]) }] : []), { text: "Neu beginnen", tu: neustart }],
    });
  }
  /** Aus der Erklärung zurück in das Level davor. Liefert den Stand, der dort wartet, oder null */
  function ausPause() {
    const da = pause.da;
    ({ level, lage, klug, serie, zugtipps } = pause);
    pause = null;
    r.titel(level.name, ort.nummer);
    return da;
  }
  function neustart() {
    r.karteZu();
    const partie = pause ? ausPause()?.s : s;
    // Nach dem ersten Zug gibt es andere Karten; nach einer gewerteten Partie liegen sie schon bereit
    beginne(partie ? !!unterwegs || partie.zuege.length > 0 : !!level.zufall);
  }
  function starte(neues, neuerOrt = {}) {
    r.karteZu();
    pause = lage = null;
    level = neues;
    ort = neuerOrt;
    r.titel(level.name, ort.nummer);
    const erstes = level === KAPITEL[0].level[0];
    if (ort.erklaeren && erstes) r.merke({ runden: { ...r.lies().runden, [level.id]: 0 } }); // Die Einführung braucht die erste Lage
    beginne();
    if (ort.erklaeren) return void einfuehrung(!erstes); // in einem anderen Level: dieselbe Übungspartie wie hinter „Erklärung“, danach zurück
    const gesehen = r.lies().neu ?? [];
    if (level.neu && !gesehen.includes(level.id)) {
      r.merke({ neu: [...gesehen, level.id] });
      void r.karte(NEU[level.neu]);
    }
  }

  // ---------- Einführung: die ersten Züge im ersten Level ----------
  async function einfuehrung(zurueck) {
    r.karteZu();
    if (zurueck) {
      const bis = unterwegs ? [...verlauf, unterwegs] : verlauf; // Eine Karte in der Luft ist gelegt
      pause ??= { level, lage, klug, serie, zugtipps, da: gewertet ? null : { s: bis.at(-1), verlauf: bis } };
      level = KAPITEL[0].level[0];
      r.titel("Erklärung");
      beginne();
    }
    const meine = lauf,
      setze = (f) => ((nur = f), zeige()),
      sechs = s.offen.indexOf("6"),
      ziel = kasten(0, DU, HOCH);
    setze(() => false);
    r.satz(level.text);
    await r.fuehre([
      {
        text: `Links baust du, rechts der Marder. Jeder Turm ist eine Potenz.`,
        ziel: () => paare[0],
        weiter: "Weiter",
      },
      {
        text: `Tippe auf die ${formel("6")}, dann auf die Hochzahl in deinem linken Turm.`,
        ziel: () => (wahl === sechs ? kaesten[ziel] : karten[sechs]),
        start: () => setze((art, x) => (art === "karte" ? x === sechs : x === ziel)),
        fertig: () => s.zuege.length > 0,
      },
      {
        text: `Jetzt legt der Marder eine offene Karte. Er darf auch in deine Kästchen.`,
        fertig: () => phase === "du" && s.zuege.length === 2,
      },
      {
        text: `Er legt dir eine ${formel("1")} hinein, dein Turm ist nur ${formel("1")} wert. Das darfst du bei ihm auch.`,
        ziel: () => paare[0].querySelector(".tafel"),
        start: () => setze(() => false),
        weiter: "Weiter",
      },
      {
        text: `Wer in mehr Paaren den größeren Wert hat, gewinnt. Hier steht der Stand.`,
        ziel: () => $("zaehler"),
        weiter: zurueck ? "Zurück ins Spiel" : "Los",
      },
    ]);
    if (meine !== lauf) return;
    nur = null;
    if (!zurueck) {
      zeige();
      if (phase === "du") r.satz(s.zuege.length ? "Du bist am Zug. Wähle eine Karte." : level.text);
      return;
    }
    if (!pause) return;
    const da = ausPause();
    if (!da) return beginne(!!level.zufall);
    raeume();
    gewertet = false;
    stelleAuf(da.s, da.verlauf);
    hilfe();
    if (fertig(s)) return void schluss();
    if (s.dran !== DU) return void marderDran(lauf);
    r.satz("Du bist am Zug. Wähle eine Karte.");
  }

  // ---------- Zeiger ----------
  let zieht = null; // { id, x, y, karte, geist, ziel }
  const blatt = $("blatt");
  function kastenBei(x, y, weit) {
    let best = null;
    kaesten.forEach((e, k) => {
      if (s.felder[k] !== null || wahl === null || !passt(s.o, s.offen[wahl], teilVon(k)) || !auf("kasten", k)) return;
      const q = e.getBoundingClientRect(),
        a = Math.hypot(Math.max(q.left - x, 0, x - q.right), Math.max(q.top - y, 0, y - q.bottom));
      if (a <= weit && (!best || a < best.a)) best = { k, a };
    });
    return best?.k ?? null;
  }
  r.hoer(blatt, "pointerdown", (e) => {
    if (e.button || zieht || !s) return;
    const ziel = e.target.closest("[data-karte], [data-kasten], .tafel, #bild, .vergleich");
    if (!ziel) return;
    zieht = { id: e.pointerId, x: e.clientX, y: e.clientY, ziel, geist: null };
    if (ziel.dataset.karte !== undefined) waehle(+ziel.dataset.karte);
  });
  r.hoer(blatt, "pointermove", (e) => {
    if (!zieht || e.pointerId !== zieht.id || zieht.ziel.dataset.karte === undefined || phase !== "du") return;
    const i = +zieht.ziel.dataset.karte;
    if (wahl !== i) return;
    const dx = e.clientX - zieht.x,
      dy = e.clientY - zieht.y;
    if (!zieht.geist) {
      if (Math.hypot(dx, dy) < WACKEL) return;
      const q = karten[i].getBoundingClientRect(),
        o = blatt.getBoundingClientRect(),
        g = document.createElement("span");
      g.className = "karte mathe fliegt t0";
      setzeKarte(g, s.offen[i]);
      Object.assign(g.style, { width: `${q.width}px`, height: `${q.height}px`, left: `${q.left - o.left}px`, top: `${q.top - o.top}px` });
      blatt.append(g);
      zieht.geist = g;
      karten[i].classList.add("weg");
    }
    zieht.geist.style.transform = `translate(${dx}px, ${dy}px)`;
    const k = kastenBei(e.clientX, e.clientY, 34);
    kaesten.forEach((x, j) => x.classList.toggle("drueber", j === k));
  });
  const losgelassen = (e, gilt) => {
    const z = zieht;
    if (!z || e.pointerId !== z.id) return;
    zieht = null;
    kaesten.forEach((x) => x.classList.remove("drueber"));
    if (z.geist) {
      const von = z.geist.getBoundingClientRect(),
        i = +z.ziel.dataset.karte,
        k = gilt && phase === "du" && wahl === i ? kastenBei(e.clientX, e.clientY, 34) : null;
      z.geist.remove();
      karten[i].classList.remove("weg");
      if (k !== null) void lege(i, k, von);
      return;
    }
    if (!gilt || Math.hypot(e.clientX - z.x, e.clientY - z.y) > WACKEL * 1.5) return;
    if (z.ziel.dataset.karte !== undefined) return;
    if (z.ziel.id === "bild") {
      const i = szene.spalteBei(e.clientX - blatt.getBoundingClientRect().left);
      if (i !== null && stehen.has(i)) zeigeRechnung(i);
      return;
    }
    if (z.ziel.classList.contains("vergleich")) {
      const i = +z.ziel.parentElement.dataset.paar * 2 + (e.clientX > z.ziel.getBoundingClientRect().left + z.ziel.offsetWidth / 2 ? 1 : 0);
      return void (stehen.has(i) && zeigeRechnung(i));
    }
    // Knapp daneben zählt: das nächste passende Kästchen derselben Tafel
    if (z.ziel.dataset.kasten !== undefined) return tippeKasten(+z.ziel.dataset.kasten);
    const nah = kastenBei(e.clientX, e.clientY, 30);
    if (nah !== null && nah >> 1 === +z.ziel.dataset.turm) tippeKasten(nah);
    else if (stehen.has(+z.ziel.dataset.turm)) zeigeRechnung(+z.ziel.dataset.turm);
  };
  r.hoer(window, "pointerup", (e) => losgelassen(e, true));
  r.hoer(window, "pointercancel", (e) => losgelassen(e, false));
  r.hoer(blatt, "click", (e) => {
    if (e.detail !== 0) return; // nur Tastatur, der Zeiger hat schon gehandelt
    const z = e.target.closest("[data-karte], [data-kasten]");
    if (!z) return;
    if (z.dataset.karte !== undefined) waehle(+z.dataset.karte);
    else tippeKasten(+z.dataset.kasten);
  });
  r.beiMass(legeAus);
  // Am Handy liegt die geführte Erklärung über der Textzeile im Bedienfeld: Türme, Marder, Kästchen und Karten bleiben frei
  r.karteOrt(() => {
    const o = blatt.getBoundingClientRect(),
      quer = o.height <= 500 && o.width > o.height;
    if (!s || !(quer || (r.fuehrt() && o.width <= 560))) return null;
    const p = $("pult").getBoundingClientRect(),
      unten = $("karten").getBoundingClientRect().top || p.bottom;
    $("karte").style.width = `${p.width}px`;
    return { x: p.left - o.left, y: Math.max(4, unten - o.top - $("karte").offsetHeight - 6), b: p.width };
  });

  // ---------- Nur für Prüfungen ----------
  const probe = {
    stand: () => ({
      ...{ level: level.id, phase, wahl, zugtipps: zugtipps.length, serie, zug: s.zuege.length },
      felder: s.felder.map((x) => x ?? "_").join(" "),
      karten: [...s.offen],
      ...{ ...stand(s.felder), fuehrt: r.fuehrt(), ende: !$("ende").hidden, lage, klug },
    }),
    raffer: (x) => w.raffer(x),
    waehle,
    tippeKasten,
    /** Spielt einen Zug über dieselben Wege wie das Kind */
    ziehe: (platz, k) => (waehle(platz), tippeKasten(k)),
    muster: () => musterspiel(s, klug)?.zuege.slice(s.zuege.length).filter((z) => z.wer === DU) ?? null,
    async loese(bis = KAESTEN) {
      r.karteZu();
      const meine = lauf,
        plan = probe.muster();
      while (phase !== "ende" && meine === lauf && s.zuege.length < bis) {
        if (phase === "du") {
          const z = plan.shift();
          probe.ziehe(z.platz, z.k);
        }
        await new Promise((o) => setTimeout(o, 15));
      }
    },
    /** beliebigen Stand zeigen: Felder als Text wie in stand() */
    zeigeStand(text) {
      const felder = text.split(" ").map((x) => (x === "_" ? null : x));
      raeume();
      const z = { ...neuesSpiel(lage), felder, zuege: felder.filter((x) => x !== null).map(() => ({ wer: 0, k: 0 })) };
      stelleAuf(z);
    },
    darf: (p, k) => darf(s, p, k),
    potenz,
    szene,
  };
  return { starte, beende: () => lauf++, probe };
}
