// Ablauf und Bedienung von „Kobold am Tor“: ein bis drei Tore, Kind und Kobold im Wechsel, nach einer Niederlage der Rückblick
import { KAPITEL } from "./level.js";
import * as R from "./regeln.js";
import { FARBEN, kette, kindSVG, koboldSVG, platteHTML, schreibeUnecht, stuecke, torSVG, vergleich, zweiZuege } from "./schrift.js";
import { nachVorbei, tipp } from "./tipps.js";
import { bruch } from "../../spielwerk/satz.js";
import { baueSchreibweise } from "../../spielwerk/schreibweise.js";
import { neueSaat } from "../../spielwerk/zufall.js";

const ERSTES = KAPITEL[0].level[0];
const zahl = (b) =>
  `<b class="eng">${stuecke(b)
    .map((t) => (typeof t === "string" ? t : bruch(t.z, t.n)))
    .join("")}</b>`;
const strich = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`,
  SPRUNG = strich("M3 15C5 4 17 4 19.5 13.5M15.5 11.5l4.2 2.7 2-4.6M9.5 19.5h5M1.5 19.5h4M18.5 19.5h4"),
  DREHEN = strich("M4 10.5A8.2 8.2 0 0 1 18.5 7.2M19 3v4.5h-4.5M20 13.5A8.2 8.2 0 0 1 5.5 16.8M5 21v-4.5h4.5");
const AKTION = { springen: ["sprung", "Springen", SPRUNG], drehen: ["drehen", "Umdrehen", DREHEN] };

export function baueSpiel(r, s, optionen) {
  const { $, klang, melde } = r,
    { w, steg } = s,
    schrift = baueSchreibweise(r, optionen, neuBeschriftet);
  $("feld").innerHTML = `
    <div id="folge" role="img"></div>
    <div id="rechnung" class="mathe"></div>
    <div id="aktionen">${Object.entries(AKTION)
      .map(([art, [id, wort, bild]]) => `<button type="button" class="taste" id="${id}" data-art="${art}">${bild}<span>${wort}</span></button>`)
      .join("")}</div>`;

  let L = ERSTES,
    ort = {},
    tore = [], // Bretter dieses Anlaufs
    nummer = 0, // laufendes Tor
    tippNr = 0, // zählt neue Tore und eigene Züge
    ergebnisse = [],
    kobold = 1, // wie weit der Kobold denkt
    koepfe = false,
    stand = null, // regeln.js
    phase = "leer", // auftritt | wahl | zug | warte | tor | ende
    modus = "gehen", // gehen | springen | drehen
    nr = 0, // Laufnummer: ältere Abläufe hören auf
    angefangen = false, // erster Zug getan: Diese Stege sind verbraucht
    serie = 0, // Zufallslevel: Serie vor dieser Partie
    gemeldet = false, // Ausgang dieser Partie
    zeigEnde = null, // baut das Ergebnis noch einmal auf (nach einer Erklärung)
    frei = null, // Einführung: nur diese Felder
    halt = false, // Einführung: Der Ablauf wartet auf die Karte
    danach = null,
    geparkt = null, // Partie, die nach einer Übung weitergeht
    wunsch = null, // Erklärung, die beim nächsten eigenen Zug beginnt
    offenerTipp = null, // offener Tipp der Stufe 2 oder 3 (tipps.js)
    gesagt = null, // schreibt Satz und Rechnung noch einmal, wenn sich die Schreibweise ändert
    gerechnet = null;

  const gedrehte = (t) => t.verlauf.filter((e) => e.zug.art === "drehen").map((e) => e.zug.nach);

  // ---------- Anzeige ----------
  function zeigeZaehler() {
    const n = tore.length;
    if (geparkt) return r.zaehler("Übung");
    const bilder = tore
      .map((_, i) => torSVG(i < ergebnisse.length ? (ergebnisse[i] ? "auf" : "zu") : i === nummer ? "offen jetzt" : "offen"))
      .join("");
    const text = n > 1 ? `<span class="lang">Tor ${Math.min(nummer, n - 1) + 1} von ${n}</span>` : "";
    r.zaehler(`${text}<span class="tore" role="img" aria-label="${ergebnisse.filter(Boolean).length} Tore geöffnet">${bilder}</span>`);
  }
  /** Wer noch zieht, bis der Steinling am Tor steht. Der erste ist dran */
  function zeigeFolge() {
    const b = stand.brett,
      n = b.breit + b.hoch - 3 - R.zeile(b, stand.ort) - R.spalte(b, stand.ort),
      wer = Array.from({ length: Math.max(0, n) }, (_, i) => ((stand.dran === "du") === (i % 2 === 0) ? "du" : "kobold"));
    $("folge").innerHTML =
      wer.map((x, i) => `<i class="${i ? "" : "dran"}">${x === "du" ? kindSVG : koboldSVG}</i>`).join("") + `<i>${torSVG("offen")}</i>`;
    $("folge").setAttribute(
      "aria-label",
      "Es ziehen noch: " + [...wer.map((x) => (x === "du" ? "du" : "der Kobold")), "dann kommt das Tor"].join(", "),
    );
  }
  function zeigeAktionen() {
    for (const [art, [id, wort]] of Object.entries(AKTION)) {
      const k = $(id),
        an = modus === art,
        moeglich = art === "drehen" || R.spruenge(stand.brett, stand.ort).length > 0;
      k.hidden = !(geparkt ? geparkt.uebung === art : L[id]);
      k.disabled = phase !== "wahl" || !stand[id] || !moeglich || (halt && !an);
      k.classList.toggle("an", an);
      k.setAttribute("aria-pressed", String(an));
      k.querySelector("span").textContent = an ? "Zurück" : stand[id] ? wort : "benutzt";
    }
    $("aktionen").hidden = $("sprung").hidden && $("drehen").hidden;
  }
  /** Was die Zahl gerade für das Tor bedeutet */
  function lage(t = stand, bleibt = "ist zu", offen = "ist offen") {
    const v = vergleich(t.zahl, t.brett.ziel);
    if (v < 0) return `${zahl(t.zahl)} ist kleiner als ${zahl(t.brett.ziel)}, das Tor ${bleibt}.`;
    return `${zahl(t.zahl)} ${v ? `ist größer als ${zahl(t.brett.ziel)}` : "reicht genau"}, das Tor ${offen}.`;
  }
  /** text: Funktion, die den Stand von jetzt bekommt */
  function sage(text, meldung) {
    const t = stand;
    gesagt = () => r.satz(text(t), meldung);
    gesagt();
  }
  function rechnung(wer, vorher, p, nachher) {
    gerechnet = () =>
      ($("rechnung").innerHTML = `<i class="kopf">${wer === "du" ? kindSVG : koboldSVG}</i><span class="kette">${kette(vorher, p, nachher)}</span>`);
    gerechnet();
  }
  function hinweis(text) {
    gerechnet = null;
    $("rechnung").innerHTML = `<span class="hinweis">${text}</span>`;
  }
  function neuBeschriftet() {
    schreibeUnecht(schrift.art() === "unecht");
    menue();
    if (!stand) return;
    if (phase === "ende") return zeigEnde();
    if (phase !== "zug") s.beschrifte(stand); // sonst schreibt gleich die Landung die neue Zahl
    gesagt?.();
    gerechnet?.();
  }

  // ---------- Tipps ----------
  /** Platte, Tafel oder Knopf, um die es geht */
  const tippOrt = () =>
    offenerTipp?.feld !== undefined ? steg.rechteck(offenerTipp.feld)
      : offenerTipp?.ring === "tor" ? s.tafel("tor")
        : offenerTipp?.ring ? $(offenerTipp.ring) : null;
  const stufe = (n) => ({
    text() {
      offenerTipp = null;
      if (phase === "ende") return "Der Weg zu diesem Tor steht schon fest. Am nächsten Tor hilft dir der Tipp wieder.";
      if (phase !== "wahl") return "Gerade läuft ein Zug. Öffne den Tipp noch einmal, wenn du dran bist.";
      const schreibe = (a, p, q) => `<span class="mathe">${q ? zweiZuege(a, p, q) : kette(a, p)}</span>`;
      offenerTipp = tipp(stand, n, kobold, { zahl, platte: platteHTML, kette: schreibe });
      lichter();
      const auf = ergebnisse.filter(Boolean).length;
      return offenerTipp.text + (offenerTipp.art === "vorbei" && !geparkt
        ? " " + nachVorbei(auf, tore.length - nummer - 1, L.noetig, L.zufall ? "Neue Lage" : "Neu beginnen") : "");
    },
    ziel: tippOrt,
    zu: () => ((offenerTipp = null), phase === "wahl" && lichter()),
  });
  /** Jeder Zug beendet den offenen Tipp, er galt für den Stand davor */
  const tippWeg = () => offenerTipp && r.karteZu();
  /** Nach jedem eigenen Zug ist es eine neue Frage: Die Tipps beginnen wieder bei Stufe 1 (der Rahmen merkt es am geänderten Text) */
  function menue() {
    const neu = L.neu && L.neu !== "voraus" ? [{ text: `${AKTION[NEU[L.neu]][1]} zeigen`, tu: () => erklaere(() => uebe(NEU[L.neu])) }] : [];
    r.hilfe({
      tipp: [L.tipp.replace(/(\d+)\/(\d+)/g, (_, z, n) => bruch(z, n)) + " ".repeat(tippNr % 2), stufe(2), stufe(3)],
      erklaerung: () => erklaere(einfuehrung),
      mehr: [...neu, { text: L.zufall ? "Neue Lage" : "Neu beginnen", tu: vonVorn }, ...schrift.mehr(L.kobold === 3)], // vorher bleiben alle Zahlen ganz
    });
  }

  // ---------- Partie ----------
  const anlauf = () => r.lies().anlauf?.[L.id] ?? 0,
    merkeAnlauf = () => r.merke({ anlauf: { ...r.lies().anlauf, [L.id]: anlauf() + 1 } });
  function starte(level, neuOrt = {}) {
    L = level;
    ort = neuOrt;
    geparkt = wunsch = null;
    entsperre();
    r.karteZu();
    $("blatt").classList.toggle("bruch", L.kobold === 3); // hält Platz für Brüche und lange Rechnungen frei (spiel.css)
    $("blatt").classList.toggle("komma", L.kobold > 1);
    r.titel(L.name, ort.nummer);
    schreibeUnecht(schrift.art() === "unecht");
    beginne(!!ort.erklaeren);
    if (ort.erklaeren) wunsch = einfuehrung;
    else if (L.neu && !r.lies()[L.neu]) wunsch = L.neu === "voraus" ? vorausKarte : () => uebe(NEU[L.neu]);
  }
  function vonVorn() {
    // Wer nach einem verlorenen Tor aufhört, hat es versucht
    if (!gemeldet && (geparkt ?? { ergebnisse }).ergebnisse.includes(false)) melde.versuch?.();
    geparkt = wunsch = null;
    entsperre();
    r.karteZu();
    beginne();
  }
  function beginne(erste = false) {
    tore = L.zufall ? R.zufallssatz(L, neueSaat()) : R.satzFuer(L, erste ? 0 : anlauf());
    kobold = L.kobold;
    koepfe = !!L.koepfe;
    ergebnisse = [];
    nummer = 0;
    gemeldet = angefangen = false;
    void neuesTor({ sprung: !!L.sprung, drehen: !!L.drehen });
  }
  /** Ab dem ersten Zug gibt es dieselben Stege nicht noch einmal, sonst ließe sich der Weg aus dem Rückblick einfach nachspielen */
  function benutze() {
    if (geparkt || angefangen) return;
    angefangen = true;
    merkeAnlauf();
    if (!L.zufall) return;
    serie = r.lies().serie ?? 0;
    r.merke({ serie: 0 }); // reißt auch, wenn das Kind die Lage verlässt
  }
  function aufraeumen() {
    tippWeg();
    nr++;
    w.stopp();
    r.ende(null);
    $("blatt").classList.remove("rueckblick");
    zeigEnde = null;
    danach = null;
    modus = "gehen";
    s.naeher(false);
    return nr;
  }
  async function neuesTor(hilfen) {
    const meine = aufraeumen();
    stand = R.neuerStand(tore[nummer], hilfen);
    phase = "auftritt";
    s.lege(stand, { amUfer: true });
    tippNr++;
    menue();
    sage((t) => `Das Tor geht ab ${zahl(t.brett.ziel)} auf. Der Steinling trägt ${zahl(t.zahl)}.`);
    hinweis("");
    zeigeZaehler();
    zeigeFolge();
    zeigeAktionen();
    await s.auftritt(nummer || anlauf() ? 1.6 : 1);
    if (meine === nr) weiter();
  }
  function weiter() {
    if (halt) return void ((phase = "warte"), (danach = weiter));
    if (R.amTor(stand)) return void amTor();
    zeigeFolge();
    const einer = R.einzigerZug(stand);
    if (einer) return void (R.schloss(stand.brett) === einer.nach ? zumSchloss(einer) : ziehe(einer));
    if (stand.dran === "kobold") return void ziehe(R.koboldZug(stand, kobold));
    duBistDran();
  }
  function duBistDran() {
    phase = "wahl";
    modus = "gehen";
    markiere();
    if (wunsch) {
      const tu = wunsch;
      wunsch = null;
      tu();
    }
  }
  const zuege = () => R.deineZuege(stand).filter((z) => z.art === modus && (!frei || frei.includes(z.nach)));
  /** Wohin es geht. Ein Tipp zum Sprung zeigt dazu alle Sprungziele, alle gleich */
  function lichter() {
    steg.aus();
    const ziele = zuege().map((z) => z.nach);
    if (offenerTipp?.felder && modus === "gehen") steg.leuchte(offenerTipp.felder, FARBEN.wahl, "duenn");
    if (koepfe && !frei && modus === "gehen") {
      const kopf = new Set(ziele.flatMap((i) => R.schritte(stand.brett, i)));
      steg.leuchte(
        [...kopf].filter((i) => i !== R.schloss(stand.brett) && !ziele.includes(i)),
        null,
        "kopf",
      );
    }
    steg.leuchte(ziele, FARBEN.wahl, modus === "drehen" ? "feld" : "wahl");
  }
  function markiere() {
    lichter();
    const was = {
      gehen: (t) => `<span class="wer">Du bist dran.</span> ${lage(t)}`,
      springen: () => "Wohin springen? Die Platte dazwischen rechnet nicht.",
      drehen: () => "Welche Platte umdrehen? Aus mal wird geteilt, aus geteilt wird mal.",
    };
    sage(was[modus]);
    if (frei || modus !== "gehen") hinweis("");
    else if (!stand.verlauf.length) hinweis(koepfe && !nummer ? "Die Köpfe zeigen, wohin der Kobold dann kann." : "Tippe auf eine helle Platte.");
    zeigeAktionen();
  }
  function wechsle(art) {
    if (phase !== "wahl" || $(AKTION[art][0]).disabled) return;
    klang.tipp();
    modus = modus === art ? "gehen" : art;
    markiere();
  }
  function waehle(i) {
    if (phase !== "wahl" || i === null) return false;
    const zug = zuege().find((z) => z.nach === i);
    if (zug) return (void ziehe(zug), true);
    if (modus === "gehen" && !frei && i !== stand.ort) sage(() => `<span class="wer">Du bist dran.</span> Es geht nur nach rechts oder nach unten.`);
    return false;
  }

  // ---------- Züge ----------
  async function ziehe(zug) {
    const meine = nr,
      vorher = stand,
      du = stand.dran === "du",
      p = stand.platten[zug.nach];
    if (du) benutze();
    tippWeg();
    phase = "zug";
    if (du) (tippNr++, menue());
    stand = R.ziehe(stand, zug);
    modus = "gehen";
    zeigeAktionen();
    if (zug.art === "drehen") {
      klang.tipp();
      const neu = stand.platten[zug.nach];
      await s.drehe(zug.nach, neu);
      if (meine !== nr) return;
      sage((t) => `<span class="wer">Du bist noch dran.</span> ${lage(t)}`);
      hinweis(`Umgedreht: Aus ${platteHTML(p)} ist ${platteHTML(neu)} geworden.`);
      return weiter();
    }
    const auf = R.offen(stand),
      ansage = () => {
        rechnung(vorher.dran, vorher.zahl, p, stand.zahl);
        sage((t) => lage(t));
      },
      dazu = { p, zahl: stand.zahl, auf };
    if (!du) sage(() => `<span class="wer">Der Kobold ist dran.</span> ${lage(vorher)}`);
    const lauf = du
      ? s.geh(vorher.ort, zug.nach, { ...dazu, weit: zug.art === "springen", beim: ansage })
      : s.schubs(vorher.ort, zug.nach, R.schritte(vorher.brett, vorher.ort), { ...dazu, beim: ansage });
    await lauf;
    if (meine !== nr) return;
    zeigeFolge();
    weiter();
  }
  /** Der letzte Schritt auf das Schloss rechnet nicht und ist kein Zug */
  async function zumSchloss(zug) {
    const meine = nr,
      von = stand.ort;
    phase = "tor";
    stand = { ...R.ziehe(stand, zug), dran: stand.dran };
    zeigeFolge();
    zeigeAktionen();
    await s.geh(von, zug.nach, {});
    if (meine === nr) weiter();
  }
  async function amTor() {
    const meine = nr,
      auf = R.offen(stand);
    phase = "tor";
    ergebnisse.push(auf);
    sage((t) => lage(t, "bleibt zu", "bleibt offen"), true);
    await w.warte(0.5);
    if (meine !== nr) return;
    if (auf) await s.hindurch();
    else await s.pralltAb(stand.ort);
    if (meine !== nr) return;
    zeigeZaehler();
    const aus = geparkt ? null : R.ausgang(ergebnisse, L.noetig, tore.length);
    if (aus === "geschafft") {
      if (!gemeldet) melde.geschafft?.();
      if (L.zufall) r.merke({ serie: serie + 1, rekord: Math.max(r.lies().rekord ?? 0, serie + 1) });
      s.feier();
    } else if (aus === "verloren") melde.versuch?.();
    if (aus) gemeldet = true;
    await w.warte(auf ? (aus ? 0.7 : 1) : 1.3);
    if (meine !== nr) return;
    if (geparkt) return zurueck();
    if (auf && !aus) return naechstes();
    zeigEnde = auf ? () => zeigeSieg() : () => zeigeRueckblick(aus);
    phase = "ende";
    zeigEnde();
    if (wunsch) {
      const tu = wunsch;
      wunsch = null;
      tu();
    }
  }
  function naechstes() {
    nummer++;
    void neuesTor({ sprung: stand.sprung, drehen: stand.drehen });
  }

  // ---------- Ergebnis ----------
  const HILFE = { springen: "Sprung", drehen: "Umdrehen" };
  /** „mit dem Sprung “, wenn der Weg ab dem Zug `ab` Springen oder Umdrehen braucht */
  function mitHilfe(t, ab = 0) {
    const w = t.verlauf.slice(ab).flatMap((e) => HILFE[e.zug.art] ?? []);
    return w.length ? `mit ${w.length > 1 ? "Sprung und Umdrehen" : `dem ${w[0]}`} ` : "";
  }
  function zeigeSieg() {
    const n = tore.length,
      auf = ergebnisse.filter(Boolean).length,
      best = R.bestwert(stand, kobold),
      kam = `Am ${n > 1 ? "letzten " : ""}Tor kam die ${zahl(stand.zahl)} an. `,
      womit =
        mitHilfe(stand) ||
        { 1: "ohne Springen ", 2: "ohne Umdrehen ", 3: "ohne Springen und Umdrehen " }[(L.sprung ? 1 : 0) + (L.drehen ? 2 : 0)] || "",
      dazu = vergleich(best.zahl, stand.zahl) > 0 ? `Möglich war ${womit}die ${zahl(best.zahl)}.` : `Mehr war ${womit}nicht zu holen.`,
      l = r.lies();
    r.ende({
      titel: n > 1 ? `${auf} von ${n} Toren sind offen` : "Das Tor ist offen",
      text: kam + dazu + (L.zufall ? ` In Folge geschafft: ${l.serie}. Rekord: ${l.rekord}.` : ""),
      knoepfe: L.zufall
        ? [
            { text: ort.letztes ? "Zur Übersicht" : "Weiter", tu: () => melde.weiter?.() },
            { text: "Neue Lage", tu: () => beginne(), haupt: true },
          ]
        : [
            { text: "Noch einmal", tu: () => beginne() },
            { text: ort.letztes ? "Zur Übersicht" : "Weiter", tu: () => melde.weiter?.(), haupt: true },
          ],
      fest: true,
    });
  }
  /** Zahlen und Platten ab der entscheidenden Stelle. Am Handy fällt die Mitte langer Wege weg, sie liegt ja auf dem Steg */
  function weg(t, ab) {
    const teile = [];
    t.verlauf.slice(ab).forEach(({ zug, wer, vorher }, i, l) => {
      const p = vorher.platten[zug.nach];
      if (!p) return;
      const kopf = wer === "kobold" ? koboldSVG : zug.art === "gehen" ? "" : AKTION[zug.art][2];
      teile.push(
        `<span class="stein ${p.art} ${i ? "" : "stelle"}">${kopf}${platteHTML(p)}</span>` +
        (zug.art === "drehen" ? "" : zahl((l[i + 1]?.vorher ?? t).zahl)),
      );
    });
    const mitte = teile.length > 4 ? teile.splice(2, teile.length - 3) : [];
    return (
      zahl(t.verlauf[ab].vorher.zahl) +
      teile.slice(0, 2).join("") +
      (mitte.length ? `<span class="mitte">${mitte.join("")}</span><span class="kurz">…</span>` : "") +
      teile.slice(2).join("") +
      torSVG(R.offen(t) ? "auf" : "zu")
    );
  }
  function zeigeRueckblick(aus) {
    const meine = nr,
      rb = R.rueckblick(stand, kobold),
      besser = rb.besser.verlauf[rb.stelle].zug,
      platten = rb.stand.platten,
      war = platteHTML(platten[rb.zug.nach]),
      gut1 = platteHTML(platten[besser.nach]),
      tat = { gehen: `bist du auf ${war} gegangen`, springen: `bist du auf ${war} gesprungen`, drehen: `hast du ${war} umgedreht` }[rb.zug.art],
      spaeter = mitHilfe(rb.besser, rb.stelle + 1),
      rat = {
        gehen: `Besser war ${gut1}${spaeter ? `, später ${spaeter.trim()}` : ""}.`,
        springen: `Hier hätte der Sprung auf ${gut1} noch geholfen.`,
        drehen: `Hier hätte es noch geholfen, ${gut1} umzudrehen.`,
      }[besser.art],
      satz = `<span class="lang">Hier ist es gekippt: </span>Mit der ${zahl(rb.stand.zahl)} ${tat}. ${rat}`;
    $("blatt").classList.add("rueckblick");
    s.lege(rb.stand, { gedrehte: gedrehte(rb.stand), klein: true }); // Tor zu, wie es ausging
    s.naeher(true);
    const felder = (t) =>
        t.verlauf
          .slice(rb.stelle)
          .filter((e) => e.zug.art !== "drehen" && e.vorher.platten[e.zug.nach])
          .map((e) => e.zug.nach),
      dein = felder(stand),
      gut = [...new Set([...(besser.art === "drehen" ? [besser.nach] : []), ...felder(rb.besser)])];
    steg.leuchte(dein, FARBEN.dein, "duenn");
    steg.leuchte([rb.zug.nach], FARBEN.dein, "fest");
    void (async () => {
      await w.warte(0.7);
      for (const [i, f] of gut.entries()) {
        if (meine !== nr || phase !== "ende") return;
        steg.leuchte([f], FARBEN.wahl, i ? "duenn" : "wahl");
        klang.fang(i);
        await w.warte(0.28);
      }
    })();
    const auf = ergebnisse.filter(Boolean).length;
    r.ende({
      titel: `${zahl(stand.zahl)} ist kleiner als ${zahl(stand.brett.ziel)}<span class="dazu">, das Tor bleibt zu</span>`,
      text:
        `<p>${satz}</p><div class="wege"><span>Dein Weg</span><div class="weg dein">${weg(stand, rb.stelle)}</div>` +
        `<span>Besser</span><div class="weg gut">${weg(rb.besser, rb.stelle)}</div></div>`,
      knoepfe: aus
        ? [{ text: L.zufall ? "Neue Lage" : "Noch einmal", tu: () => beginne(), haupt: true }]
        : [{ text: `Weiter zu Tor ${nummer + 2}`, tu: naechstes, haupt: true }],
      fest: false, // die Bühne macht Platz, der ganze Steg soll zu sehen sein
    });
    const p = document.createElement("small");
    p.className = "stand";
    p.textContent =
      (tore.length > 1 ? `Offen: ${auf} von ${tore.length}. Nötig sind ${L.noetig}. ` : "") +
      (aus && !L.zufall ? "Beim nächsten Mal liegen die Platten anders." : "");
    $("ende").querySelector(".worte").append(p);
  }

  // ---------- Erklärungen ----------
  const NEU = { sprung: "springen", drehen: "drehen" };
  function entsperre() {
    frei = null;
    halt = false;
    const tu = danach;
    danach = null;
    tu?.();
  }
  /** Beginnt sofort oder beim nächsten eigenen Zug */
  function erklaere(tu) {
    if (geparkt) return;
    if (phase === "wahl" || phase === "ende") tu();
    else wunsch = tu;
  }
  function parke(uebung, brett, hilfen) {
    geparkt = { uebung, stand, tore, nummer, ergebnisse, kobold, koepfe, phase, zeigEnde };
    const meine = aufraeumen();
    kobold = 1;
    koepfe = true;
    ergebnisse = [];
    nummer = 0;
    tore = [brett];
    stand = R.neuerStand(brett, hilfen);
    s.lege(stand);
    zeigeZaehler();
    zeigeFolge();
    hinweis("");
    duBistDran();
    return meine;
  }
  function zurueck() {
    const g = geparkt;
    geparkt = null;
    frei = null;
    halt = false;
    aufraeumen();
    ({ stand, tore, nummer, ergebnisse, kobold, koepfe, phase, zeigEnde } = g);
    zeigeZaehler();
    zeigeFolge();
    if (phase === "ende") return zeigEnde();
    s.lege(stand, { gedrehte: gedrehte(stand), auf: R.offen(stand), da: (i) => R.erreichbar(stand.brett, stand.ort, i) });
    hinweis("");
    duBistDran();
  }
  /** Zum Mitmachen auf dem ersten Steg. Mitten in einer anderen Partie geht es danach dort weiter */
  async function einfuehrung() {
    const uebung = R.lies(ERSTES.saetze[0][0]),
      echt = L.id === ERSTES.id && phase === "wahl" && !stand.verlauf.length && JSON.stringify(stand.brett) === JSON.stringify(uebung);
    if (!echt) parke("alles", uebung, {});
    const meine = nr,
      gegangen = (n) => () => phase !== "zug" && stand.verlauf.length >= n,
      nur = (...f) => ((frei = f), markiere());
    nur();
    const ganz = await r.fuehre([
      {
        text:
          `Der Steinling trägt eine Zahl, jetzt die ${zahl(stand.zahl)}. ` +
          `Das Tor ist offen, solange er mindestens ${zahl(stand.brett.ziel)} trägt.`,
        ziel: () => s.tafel("tor"),
        weiter: "Weiter",
      },
      {
        text: `Ihr zieht abwechselnd. Du fängst an: Tippe auf ${platteHTML(stand.platten[1])}.`,
        ziel: () => steg.rechteck(1),
        start: () => ((halt = true), nur(1)),
        fertig: gegangen(1),
      },
      { text: "Das Tor ist offen. Der Kobold will, dass es am Ende wieder zu ist.", weiter: "Weiter" },
      {
        text: "Er ist dran. Die Köpfe zeigen, wohin er jetzt gehen kann.",
        start: () => steg.leuchte(R.schritte(stand.brett, stand.ort), null, "kopf"),
        weiter: "Weiter",
      },
      {
        text: "Den letzten Zug hast du. Mit welcher Platte geht das Tor wieder auf?",
        start: () => entsperre(),
        fertig: gegangen(3),
      },
    ]);
    if (nr !== meine) return;
    if (!ganz && geparkt) return zurueck();
    entsperre();
    if (phase === "wahl") markiere();
  }
  function vorausKarte() {
    r.merke({ voraus: true });
    void r.karte("Neu: Der Kobold denkt jetzt an deinen nächsten Zug mit. Die Köpfe auf den Platten gibt es nicht mehr.");
  }
  /** Springen oder Umdrehen einmal ausprobieren, danach steht alles wieder wie vorher */
  async function uebe(art) {
    const [id, wort] = AKTION[art];
    r.merke({ [id]: true });
    parke(art, phase === "ende" ? tore[0] : stand.brett, { [id]: true });
    const meine = nr;
    halt = true;
    frei = [];
    markiere();
    $(id).disabled = false;
    const ganz = await r.fuehre([
      {
        text: `Neu: Einmal im ganzen Level darfst du ${art === "springen" ? "springen" : "eine Platte umdrehen"}. Tippe auf „${wort}“.`,
        ziel: () => $(id),
        fertig: () => modus === art,
      },
      {
        text: art === "springen" ? "Tippe auf eine helle Platte." : "Tippe auf die Platte, die du umdrehen möchtest.",
        start: () => ((frei = null), markiere()),
        fertig: () => stand.verlauf.length > 0 && !!danach,
      },
      {
        text:
          art === "springen"
            ? "Die Platte dazwischen hat nicht gerechnet. Das war zum Üben, den Sprung hast du noch."
            : "Danach darfst du noch ziehen. Das war zum Üben, das Umdrehen hast du noch.",
        weiter: "Weiter",
      },
    ]);
    void ganz;
    if (nr === meine) zurueck();
  }

  // Handy: Die Karte liegt nie auf dem Steg, sondern hoch darunter und quer auf dem Bedienfeld.
  // Sonst quer unten rechts, da bleiben Kobold und Tor frei
  const hoch = matchMedia("(orientation: portrait) and (max-width: 560px)"),
    quer = matchMedia("(orientation: landscape) and (max-height: 500px)"),
    breit = matchMedia("(orientation: landscape)");
  r.karteOrt((b, h) => {
    const f = r.frei(),
      q = $("pult").getBoundingClientRect(),
      o = $("blatt").getBoundingClientRect(),
      hoehe = (neu) => (($("karte").style.width = neu + "px"), $("karte").offsetHeight);
    if (hoch.matches) {
      if (!offenerTipp) return { x: (f.b - b) / 2, y: q.top - o.top - h - 6 };
      // Stufe 2 und 3 liegen über Satz und Rechnung, damit der Steg groß bleibt. Nur die Knopfreihe bleibt frei
      const a = $("aktionen").getBoundingClientRect();
      return { x: q.left - o.left, y: Math.min(q.top, (a.height ? a.top - 8 : q.bottom) - hoehe(q.width)) - o.top, b: q.width };
    }
    if (quer.matches) {
      const oben = (geparkt && AKTION[geparkt.uebung]) || offenerTipp?.art === "hilfe" || offenerTipp?.felder, // Springen und Umdrehen bleiben frei
        runter = oben ? 0 : q.height - hoehe(q.width);
      return { x: q.left - o.left, y: q.top - o.top + runter, b: q.width };
    }
    if (!breit.matches) return null;
    const schmal = Math.min(b, f.b - 20 - steg.rechteck(R.schloss(stand.brett)).x - steg.rechteck(R.schloss(stand.brett)).b);
    return { x: f.b - schmal - 12, y: f.y + f.h - hoehe(schmal) - 10, b: schmal };
  });
  w.jeBild(() => {
    const k = $("karte");
    s.luft(k.hidden ? 0 : offenerTipp && hoch.matches ? Math.max(0, $("pult").getBoundingClientRect().top - k.getBoundingClientRect().top + 8) : 150);
    // Rückt der Steg für die Karte ein Stück, geht der Ring mit
    const q = (offenerTipp?.feld !== undefined || offenerTipp?.ring === "tor") && tippOrt();
    if (q) Object.assign($("ring").style, { left: q.x - 5 + "px", top: q.y - 5 + "px", width: q.b + 10 + "px", height: q.h + 10 + "px" });
  });

  // ---------- Bedienung ----------
  const canvas = $("bild");
  let griff = null;
  r.hoer(canvas, "pointerdown", (e) => {
    if (phase !== "wahl" || griff) return;
    const f = s.figur(),
      x = e.offsetX,
      y = e.offsetY,
      feld = steg.unter(e),
      figur = modus !== "drehen" && x > f.x && x < f.x + f.b && y > f.y && y < f.y + f.h && !zuege().some((z) => z.nach === feld);
    griff = { id: e.pointerId, x, y, feld, figur, zieht: false };
    canvas.setPointerCapture(e.pointerId);
  });
  r.hoer(canvas, "pointermove", (e) => {
    if (griff?.id !== e.pointerId || phase !== "wahl" || !griff.figur) return;
    if (Math.hypot(e.offsetX - griff.x, e.offsetY - griff.y) > 10) griff.zieht = true;
    const p = griff.zieht && w.aufEbene(e, 0.3);
    if (p) s.zieh(p);
  });
  const los = (e) => {
    if (griff?.id !== e.pointerId) return;
    const g = griff;
    griff = null;
    if (phase !== "wahl") return;
    const feld = e.type === "pointerup" ? steg.unter(e) : null;
    if (g.zieht) {
      if (!waehle(feld)) void s.lassLos(stand.ort);
    } else if (feld !== null && feld === g.feld) waehle(feld);
  };
  r.hoer(canvas, "pointerup", los);
  r.hoer(canvas, "pointercancel", los);
  for (const [art, [id]] of Object.entries(AKTION)) r.hoer($(id), "click", () => wechsle(art));
  r.hoer(window, "keydown", (e) => {
    if (phase !== "wahl" || modus !== "gehen" || !["ArrowRight", "ArrowDown"].includes(e.key)) return;
    waehle(stand.ort + (e.key === "ArrowRight" ? 1 : stand.brett.breit));
  });

  // ---------- Prüfung ----------
  /** Spielt über dieselben Wege wie das Kind. kind: Name aus KINDER oder „gut“ */
  async function spiele(kind = "gut") {
    const ruhe = () => new Promise((f) => setTimeout(f, 15));
    for (;;) {
      if (phase === "ende") {
        const aus = R.ausgang(ergebnisse, L.noetig, tore.length);
        if (aus) return aus;
        naechstes();
      }
      if (phase === "wahl" && !r.fuehrt() && $("karte").hidden) {
        const zug = kind === "gut" ? R.guterZug(stand, kobold) : R.KINDER[kind](stand);
        if (zug.art !== "gehen") wechsle(zug.art);
        waehle(zug.nach);
      }
      await ruhe();
    }
  }
  const probe = {
    stand: () => ({
      level: L.id,
      phase,
      modus,
      tor: nummer,
      ergebnisse: [...ergebnisse],
      ort: stand?.ort,
      zahl: stand && R.wert(stand.zahl),
      ziel: stand && R.wert(stand.brett.ziel),
      dran: stand?.dran,
      zuege: stand?.verlauf.length,
      sprung: stand?.sprung,
      drehen: stand?.drehen,
      uebung: geparkt?.uebung ?? null,
      start: stand && R.wert(stand.brett.start),
    }),
    raffer: (x) => w.raffer(x),
    loese: () => ((wunsch = null), $("karte").hidden || r.karteZu(), spiele()),
    spiele,
    feld: (i) => steg.rechteck(i),
    zug: (kind) =>
      kind === "wild"
        ? R.deineZuege(stand).at((Math.random() * 99) % R.deineZuege(stand).length)
        : kind
          ? R.KINDER[kind](stand)
          : R.guterZug(stand, kobold),
    ziele: () => zuege().map((z) => z.nach),
    figur: () => s.figur(),
    tafel: (t) => s.tafel(t),
    tipp: () => offenerTipp && { art: offenerTipp.art, feld: offenerTipp.feld, zug: offenerTipp.zug },
  };
  return { starte, beende: () => nr++, probe };
}
