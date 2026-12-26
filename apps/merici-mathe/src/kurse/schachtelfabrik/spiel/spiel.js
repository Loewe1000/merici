// Ablauf und Bedienung der Schachtelfabrik
import { neueSaat } from "../../spielwerk/zufall.js";
import { netzbild } from "./netzbild.js";
import * as R from "./regeln.js";
import { PAAR } from "./stoffe.js";
import { rat, tippStelle, tippTeil } from "./tipps.js";

const HEFT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12M9 8h6"/></svg>',
  VORN = [1, 5, 6, 7, 8, 11]; // Kreuz der Einführung auf dem ersten Bogen
const mehrzahl = (n, eins, viele) => `${n} ${n === 1 ? eins : viele}`;

export function baueSpiel(r, s) {
  const { $, klang, melde } = r;
  $("feld").innerHTML = `<div id="stand"><p id="punkte"></p><p id="abfall"></p></div><div id="netze" aria-label="Gefaltete Formen"></div>
    <div id="tasten"><button class="taste" id="probe" type="button"></button><button class="taste" id="neu" type="button"></button>
      <button class="haupt" id="los" type="button">Ausschneiden</button></div>`;
  const heft = document.createElement("section");
  heft.id = "heftblatt";
  heft.hidden = true;
  heft.setAttribute("role", "dialog");
  heft.setAttribute("aria-label", "Sammelheft");
  $("blatt").append(heft);

  let L = null,
    ort = {},
    lauf = 0, // jede neue Partie macht alte Abläufe ungültig
    saat = 0,
    p = null, // Partie (regeln.js)
    wahl = [],
    faltet = null, // laufender Ablauf
    phase = "frei", // frei, ende
    gezeigt = [], // schon gefaltete Formen im Bedienfeld
    moeglich = [], // höchste Punktzahl nach jedem Schnitt
    gemeldet = false,
    fuehrt = null, // Einführung: nur diese Kästchen
    zeigt = false, // Einführung: die Schachtel steht mit Buchstaben auf dem Teller
    lass = null, // und fährt erst weiter, wenn das Kind weitertippt
    gedruckt = false, // auf dem Leuchttisch liegt noch die letzte Auflösung
    verloren = false, // das Ziel ist mit dem Rest nicht mehr zu schaffen
    eilt = false, // „Fertig“ getippt, während noch gefaltet wird
    ablauf = 0, // zählt fertige Faltungen
    tipp = null, // offene Tippstufe 2 oder 3: { nr, felder mit Punkt, wartet: erst fertig falten }
    geholt = false, // Stufe 2 war bei diesem Rest schon offen
    zeitraffer = 1,
    eile = 1;
  const tempo = () => s.w.raffer(zeitraffer * eile);

  // ---- Sammelheft ----
  const funde = () => {
    const h = r.lies().netze;
    return Array.isArray(h) ? h.filter((n) => Number.isInteger(n) && n >= 0 && n < 11) : [];
  };
  function zeigeHeftknopf() {
    const n = funde().length;
    r.zaehler(`<button id="heft" type="button" aria-label="Sammelheft, ${n} von 11 Netzen">${HEFT}<span>${n}/11</span></button>`);
  }
  function oeffneHeft(auf) {
    heft.hidden = !auf;
    if (!auf) return;
    const da = funde();
    const karten = R.NETZE.map((n, i) => {
      if (!da.includes(i)) return '<div class="karte offen">?</div>';
      return `<div class="karte">${netzbild(n, { paare: R.pruefe(n).paare, name: "Netz " + (i + 1) })}</div>`;
    });
    heft.innerHTML = `<h2>${da.length} von 11 Würfelnetzen gefunden</h2><div class="karten">${karten.join("")}</div>
      <footer><p>Gleiche Buchstaben liegen am Würfel gegenüber.</p><button class="haupt" type="button">Schließen</button></footer>`;
    heft.querySelector("button").focus({ preventScroll: true });
  }
  r.hoer($("zaehler"), "click", (e) => e.target.closest("#heft") && (klang.tipp(), oeffneHeft(heft.hidden)));
  r.hoer(heft, "click", (e) => e.target.closest("button") && (klang.tipp(), oeffneHeft(false)));

  // ---- Anzeige ----
  const wort = (n) => (L.griffe ? mehrzahl(n, "Punkt", "Punkte") : mehrzahl(n, "Schachtel", "Schachteln"));
  function zeigeStand() {
    const punkte = gezeigt.reduce((a, e) => a + e.wert, 0),
      schrott = gezeigt.filter((e) => !e.wert).length;
    $("punkte").innerHTML = `<b>${punkte}</b> von ${L.ziel} ${L.griffe ? "Punkten" : "Schachteln"}`;
    $("abfall").textContent = verloren ? "Ziel nicht mehr erreichbar" : `Abfall: ${R.verschnitt(p).length + 6 * schrott} Kästchen`;
    $("abfall").classList.toggle("aus", verloren);
    const regel = L.verschieden && !gezeigt.length ? "<p>Jedes Netz zählt nur einmal.</p>" : "";
    $("netze").innerHTML = regel + gezeigt
      .map((e) => {
        const bild = netzbild(e.form, { ...e, paare: e.wert ? e.paare : [], buchstaben: false });
        return `<span class="${e.wert ? "" : "weg"}">${bild}${e.wert === 2 ? "<b>2</b>" : ""}</span>`;
      })
      .join("");
  }
  function knoepfe() {
    const voll = wahl.length === 6 && !R.hindernis(p, wahl);
    $("los").disabled = !voll;
    $("probe").hidden = !L.proben || gemeldet;
    $("probe").disabled = !voll || !p.proben || !!faltet || !!fuehrt;
    $("probe").textContent = p.proben || !L.proben ? "Probefalten" : "Probe verbraucht";
    $("neu").textContent = gemeldet ? "Fertig" : "Von vorn";
    $("neu").disabled = eilt || (!gemeldet && (!p.schnitte.length || !!fuehrt));
    $("neu").classList.toggle("rat", verloren);
  }
  function aufgabe() {
    const n = wahl.length;
    if (!n && gemeldet) return r.satz("Ziel erreicht. In den Rest passt noch mindestens ein Netz.");
    if (!n && verloren) return r.satz("Das Ziel ist mit diesem Rest nicht mehr zu schaffen.");
    if (!n && L.griffe) return r.satz(`Sammle mindestens ${wort(L.ziel)}. Zwei Griffe genau gegenüber zählen doppelt.`);
    if (!n) return r.satz(L.kurz ?? L.text);
    if (n < 6) return r.satz(`${n} von 6 Kästchen markiert.`);
    if (R.hindernis(p, wahl) === "lose") return r.satz("Die 6 Kästchen hängen nicht alle zusammen.");
    const nr = L.verschieden ? R.netzNummer(R.formAus(p.bogen, wahl)) : -1;
    r.satz(nr >= 0 && R.schonNetze(p).includes(nr) ? "Dieses Netz hast du auf diesem Bogen schon benutzt." : "6 Kästchen markiert.");
  }
  function setzeWahl(neu) {
    wahl = neu;
    woanders = null;
    if (neu.length && gedruckt && !faltet) {
      s.drucke([]);
      gedruckt = false;
    }
    s.markiere(wahl);
    aufgabe();
    knoepfe();
  }

  // ---- Tipps ----
  /** Stufe 2 und 3 sehen auf den jetzigen Rest. Solange die Karte offen ist, liegen Punkte auf den gemeinten Kästchen */
  const stufe = (nr) => ({
    text() {
      if (faltet) {
        tipp = { nr, felder: [], wartet: true };
        return "Schnipp faltet gerade. Der Tipp kommt gleich danach.";
      }
      const t = rat(p),
        felder = t.art !== "netz" ? [] : nr === 3 ? t.teil : (t.griffe ?? [t.eng]);
      tipp = { nr, felder };
      geholt = true;
      s.hinweis(felder, false);
      return (nr === 3 ? tippTeil : tippStelle)(p, t);
    },
    ziel: () => (tipp?.felder.length ? s.rahmen(tipp.felder) : null),
    zu() {
      tipp = null;
      s.hinweis([], false);
    },
  });
  /** Tipps wieder von vorn. ab = 2: neuer Rest auf demselben Bogen, der allgemeine Rat ist schon bekannt */
  function tippsAb(ab) {
    geholt = false;
    r.hilfe({}); // der Rahmen vergisst damit, wie weit die Stufen schon offen waren
    r.hilfe({ tipp: [L.tipp, stufe(2), stufe(3)].slice(ab - 1), erklaerung: () => void erklaere() });
  }
  // Handy quer: Der Bogen füllt die Bühne, die Karte liegt über dem Text des Bedienfelds. „Ausschneiden“ bleibt frei
  r.karteOrt(() => {
    const q = $("pult").getBoundingClientRect(),
      o = $("blatt").getBoundingClientRect();
    return tipp?.felder.length && o.height <= 500 && q.height > o.height * 0.8 ? { x: q.left - o.left + 4, y: q.top - o.top + 4, b: q.width - 8 } : null;
  });
  const tippZu = () => tipp && r.karteZu();
  /** Schnipp ist fertig: Wer schon auf den Tipp wartet, bekommt ihn jetzt, wieder ab Stufe 2 */
  function tippNach() {
    if (!tipp?.wartet) return;
    r.karteZu();
    tippsAb(2);
    $("tipp").click();
  }

  // ---- Markieren: ziehen oder tippen ----
  let zug = null, // { id, letztes, bewegt, schon, fern }
    woanders = null; // dieses Kästchen hängt nicht an der Form: noch ein Tipp beginnt dort neu
  const da = (i) => i !== null && p.frei.has(i);
  function nimm(i, tippen) {
    if (fuehrt && !fuehrt.includes(i)) return false;
    if (wahl.includes(i)) return true;
    const an = !wahl.length || R.angrenzend(p.bogen, i, new Set(wahl));
    if (!an) {
      if (!tippen) return false;
      if (wahl.length > 1 && woanders !== i) {
        woanders = i;
        r.satz("Das hängt nicht an deiner Form. Noch einmal tippen beginnt dort neu.", true);
        return false;
      }
      setzeWahl([i]);
    } else if (wahl.length >= 6) {
      if (tippen) r.satz("Ein Würfel hat 6 Flächen. Tippe ein markiertes Kästchen an, um es abzuwählen.", true);
      return false;
    } else setzeWahl([...wahl, i]);
    klang.ton(330 * 2 ** (wahl.length / 6), { dauer: 0.08, staerke: 0.07, art: "triangle" });
    return true;
  }
  r.hoer($("bild"), "pointerdown", (e) => {
    if (phase !== "frei" || zug || !p) return;
    const i = s.feldUnter(e);
    if (!da(i)) return;
    const schon = wahl.includes(i);
    zug = { id: e.pointerId, letztes: i, bewegt: false, schon, fern: !schon && !nimm(i, true) && !fuehrt ? i : null };
    $("bild").setPointerCapture?.(e.pointerId);
  });
  r.hoer($("bild"), "pointermove", (e) => {
    if (!zug || e.pointerId !== zug.id) return;
    // auch schnelle Striche treffen jedes Kästchen
    for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) {
      const i = s.feldUnter(q);
      if (i === null || i === zug.letztes) continue;
      zug.bewegt = true;
      zug.letztes = i;
      if (!da(i)) continue;
      // Ein Strich, der ganz neben der Form beginnt und weitergeht, ist eine neue Form
      const neben = zug.fern !== null && !wahl.includes(i) && !R.angrenzend(p.bogen, i, new Set(wahl));
      if (neben && !R.angrenzend(p.bogen, zug.fern, new Set(wahl))) setzeWahl([zug.fern]);
      zug.fern = null;
      nimm(i, false);
    }
  });
  const los = (e) => {
    if (!zug || e.pointerId !== zug.id) return;
    const { schon, bewegt, letztes } = zug;
    zug = null;
    if (e.type === "pointerup" && schon && !bewegt && wahl.includes(letztes)) {
      setzeWahl(wahl.filter((i) => i !== letztes));
      klang.ton(300, { dauer: 0.07, staerke: 0.05, art: "triangle" });
    }
  };
  r.hoer($("bild"), "pointerup", los);
  r.hoer($("bild"), "pointercancel", los);

  // ---- Schneiden und falten ----
  function urteil(e, probe) {
    const auf = `${mehrzahl(e.offen, "Seite bleibt", "Seiten bleiben")} offen`,
      zahl = ["", "", "Zwei", "Drei", "Vier", "Fünf"][e.doppelt[0]?.length];
    if (e.block.length) return "Kein Würfelnetz: An einer Würfelecke treffen sich nur 3 Flächen, hier sind es 4.";
    if (e.doppelt.length > 1) return "Kein Würfelnetz: Die beiden Felder 1 liegen aufeinander, die beiden Felder 2 auch.";
    if (e.art === "schrott") return `Kein Würfelnetz: ${zahl} Felder landen auf derselben Fläche, ${auf}.`;
    if (probe) return "Das wird ein Würfel. Du kannst die Form jetzt ausschneiden.";
    if (e.art === "nochmal") return "Dieses Netz hattest du auf diesem Bogen schon. Die Schachtel zählt nicht.";
    const neu = funde().includes(e.nr) ? "" : " Ein neues Netz für dein Sammelheft.";
    if (e.art === "trage") return `Die Griffe liegen gegenüber: 2 Punkte.${neu}`;
    if (L.griffe && e.griffe.length > 1) return `Die Griffe liegen nicht gegenüber: 1 Punkt.${neu}`;
    return neu ? "Ein neues Netz für dein Sammelheft." : `Die Schachtel ist dicht.${L.griffe ? " 1 Punkt." : ""}`;
  }
  /** Was gerade gefaltet wird, schnell zu Ende bringen */
  async function beeile() {
    eile = 5;
    tempo();
    await faltet;
    eile = 1;
    tempo();
  }
  /** Auflösung auf dem Leuchttisch: gegenüberliegende Flächen oder die Felder, an denen es scheitert */
  function drucke(e) {
    gedruckt = true;
    void s.drucke(e.felder, e.felder.map((_, i) => {
      if (e.block.length) return e.block.includes(i) ? { fehler: 0 } : null;
      const doppelt = e.doppelt.findIndex((g) => g.includes(i));
      if (e.art === "schrott") return doppelt < 0 ? null : { fehler: e.doppelt.length > 1 ? doppelt + 1 : 0 };
      return { paar: e.paare.findIndex((q) => q.includes(i)), griff: e.griffe.includes(i) };
    }));
  }
  const zeigeFehler = (netz, e) => (e.block.length ? s.zeigeBlock(netz, e.block) : s.zeigeDoppelte(netz, e.doppelt));
  const falte = (netz, e, dauer) =>
    e.block.length ? s.falte(netz, dauer * 0.75, reisse, 0.5) : s.falte(netz, dauer, klang.klack);
  const reisse = () => klang.rausch({ dauer: 0.3, staerke: 0.3, von: 2600, bis: 700, guete: 1 });
  async function schneide() {
    if (phase !== "frei" || R.hindernis(p, wahl)) return;
    const mein = lauf;
    tippZu();
    if (faltet) {
      $("los").disabled = true;
      await beeile();
      if (mein !== lauf || phase !== "frei" || R.hindernis(p, wahl)) return mein === lauf && knoepfe();
    }
    faltet = schneideJetzt(mein);
    knoepfe();
    await faltet;
    if (mein !== lauf) return;
    faltet = null;
    ablauf++;
    nachher();
  }
  async function schneideJetzt(mein) {
    const felder = wahl,
      e = R.schneide(p, felder),
      bekannt = e.nr >= 0 && funde().includes(e.nr),
      f = bekannt ? 0.62 : 1; // Bekanntes geht schneller
    if (geholt) tippsAb(2);
    wahl = [];
    moeglich.push(R.nochMoeglich(p));
    knoepfe();
    r.satz(fuehrt ? "" : "Schnipp schneidet.");
    s.hinweis([]);
    s.drucke([]);
    gedruckt = false;
    s.robo.miene(0);
    for (let i = 0; i < 6; i++) klang.rausch({ dauer: 0.07, staerke: 0.13, von: i % 2 ? 3800 : 2700, guete: 2, nach: 0.3 + i * 0.13 * f });
    const netz = await s.schneideAus(felder, e.plan, e.griffe, 0.9 * f);
    if (mein !== lauf) return;
    s.schnipsel(felder);
    s.abfall(R.verschnitt(p));
    if (!wahl.length && !fuehrt) r.satz("Wird daraus ein Würfel?");
    klang.wusch();
    void s.sieh("falten");
    await falte(netz, e, 1.45 * f);
    if (mein !== lauf) return;
    if (e.wert || e.art === "nochmal") {
      drucke(e);
      await s.zeigePaare(netz, e.paare, 0.95 * f);
      if (mein !== lauf) return;
      if (fuehrt) {
        // Einführung: Das Kind sieht sich die Schachtel in Ruhe an
        zeigt = true;
        void s.sieh("beides");
        s.dreheLangsam(netz);
        await new Promise((weiter) => (lass = weiter));
        s.dreheLangsam(null);
        if (mein !== lauf) return;
      }
    }
    if (e.wert) {
      const paar = e.art === "trage" ? e.paare.find((q) => q.every((i) => e.griffe.includes(i))) : null;
      s.robo.miene(1);
      klang.fang(gezeigt.filter((x) => x.wert).length + (paar ? 3 : 0));
      if (L.griffe) plus("+" + e.wert);
      melden(e);
      gezeigt.push(e);
      if (e.nr >= 0 && !funde().includes(e.nr)) r.merke({ netze: [...funde(), e.nr] });
      zeigeHeftknopf();
      zeigeStand();
      await s.schmuecke(netz, paar);
      if (mein !== lauf) return;
      await s.aufsBand(netz, !!paar, 0.6);
    } else {
      s.robo.miene(-1);
      if (e.art === "schrott") {
        klang.schade();
        melden(e);
        drucke(e);
        await s.kullere(netz);
        if (mein !== lauf) return;
        await zeigeFehler(netz, e);
        await s.w.warte(0.9);
      } else {
        melden(e);
        klang.schade();
        await s.w.warte(0.7);
      }
      if (mein !== lauf) return;
      gezeigt.push(e);
      zeigeStand();
      klang.rausch({ dauer: 0.25, staerke: 0.2, von: 1500, bis: 500 });
      await s.wegwerfen(netz, gezeigt.filter((x) => !x.wert).length - 1, e.art === "nochmal");
    }
    if (mein !== lauf) return;
    s.robo.schau(0, 0);
    if (phase === "frei" && !eilt) await s.sieh("bogen");
  }
  /** Rückmeldung bleibt stehen, bis das Kind weitermarkiert */
  const melden = (e) => !fuehrt && r.satz(urteil(e), true);
  function plus(t) {
    const q = s.tellerPunkt(),
      d = document.createElement("b");
    d.className = "plus";
    d.textContent = t;
    Object.assign(d.style, { left: q.x + "px", top: q.y + "px" });
    $("schilder").append(d);
    setTimeout(() => d.remove(), 1500);
  }
  function nachher() {
    zeigeStand();
    if (!gemeldet && p.punkte >= L.ziel) {
      gemeldet = true;
      melde.geschafft?.();
      if (R.gehtWeiter(p)) {
        s.robo.miene(1);
        klang.jubel();
        r.satz("Ziel erreicht. In den Rest passt noch mindestens ein Netz.", true);
      }
    }
    if (!R.gehtWeiter(p)) return schluss();
    const rest = moeglich.at(-1);
    if (!gemeldet && !verloren && rest !== null && p.punkte + rest < L.ziel) {
      verloren = true;
      zeigeStand();
      if (p.schnitte.at(-1).wert && !wahl.length) r.satz("Das Ziel ist mit diesem Rest nicht mehr zu schaffen.", true);
    }
    knoepfe();
    if (wahl.length) aufgabe();
    tippNach();
  }
  async function probe() {
    if (faltet || phase !== "frei" || !p.proben || R.hindernis(p, wahl)) return;
    const mein = lauf,
      e = R.beurteile(p, wahl);
    tippZu();
    p.proben--;
    faltet = (async () => {
      const netz = s.abzug(wahl, e.plan, e.griffe);
      r.satz("Der Abzug aus Papier wird gefaltet.");
      void s.sieh("falten");
      klang.wusch();
      await falte(netz, e, 1.35);
      if (mein !== lauf) return;
      r.satz(urteil(e, true), true);
      if (e.art === "schrott") {
        s.robo.miene(-1);
        klang.schade();
        drucke(e);
        await zeigeFehler(netz, e);
        await s.w.warte(1.1);
      } else {
        s.robo.miene(1);
        klang.fang(2);
        drucke(e);
        await s.zeigePaare(netz, e.paare, 1);
      }
      if (mein !== lauf) return;
      await s.verschwinde(netz);
      if (mein === lauf) await s.sieh("bogen");
    })();
    knoepfe();
    await faltet;
    if (mein !== lauf) return;
    faltet = null;
    s.robo.miene(0);
    s.robo.schau(0, 0);
    ablauf++;
    knoepfe();
    tippNach();
  }

  /** Das Kind hört auf, obwohl noch etwas passt. Ein begonnener Schnitt zählt noch mit */
  async function fertig() {
    const mein = lauf;
    eilt = true;
    setzeWahl([]);
    if (faltet) await beeile();
    if (mein === lauf) schluss();
  }

  // ---- Schluss ----
  function rekord() {
    const alt = r.lies().rekorde ?? {},
      vorher = alt[L.id] ?? 0;
    if (!L.zufall && p.punkte > vorher) r.merke({ rekorde: { ...alt, [L.id]: p.punkte } });
  }
  function schluss() {
    if (phase === "ende") return;
    phase = "ende";
    setzeStill();
    tippZu();
    r.hilfe({}); // im Ergebnis gibt es nichts zu erklären
    const gut = p.punkte >= L.ziel,
      schrott = p.schnitte.filter((e) => e.art === "schrott").length,
      doppelt = p.schnitte.filter((e) => e.art === "nochmal").length,
      best = p.punkte === L.best;
    let text;
    if (gut) {
      rekord();
      void s.jubel();
      klang.jubel();
      text = best ? `Mehr geht auf diesem Bogen nicht. Der Bestwert ist\u00a0${L.best}.` : `Bestwert für diesen Bogen: ${wort(L.best)}.`;
    } else {
      melde.versuch?.();
      s.robo.miene(-1);
      klang.schade();
      const gruende = [];
      if (schrott) gruende.push(`${mehrzahl(schrott, "Form war", "Formen waren")} kein Würfelnetz, das sind ${6 * schrott} Kästchen Abfall.`);
      if (doppelt) gruende.push(`${mehrzahl(doppelt, "Schachtel hatte", "Schachteln hatten")} ein Netz, das es schon gab.`);
      if (!gruende.length) gruende.push(`In die ${p.frei.size} übrigen Kästchen passt kein ${L.verschieden ? "neues " : ""}Netz mehr.`);
      // ab welchem Schnitt war das Ziel nicht mehr zu schaffen?
      let summe = 0;
      const k = p.schnitte.findIndex((e, n) => ((summe += e.wert), moeglich[n] !== null && summe + moeglich[n] < L.ziel));
      if (k >= 0) gruende.push(`Nach dem ${k + 1}. Schnitt war das Ziel nicht mehr zu schaffen${k ? ", vorher\u00a0noch" : ""}.`);
      text = gruende.join(" ");
    }
    const noch = { text: "Noch einmal", tu: () => beginne(false) },
      weiter = { text: ort.letztes ? "Zur Übersicht" : "Weiter", tu: () => melde.weiter?.() },
      neu = { text: "Neue Lage", tu: () => ((saat = neueSaat()), beginne(false)) },
      knoepfe = gut ? (L.zufall ? [weiter, noch, neu] : [noch, weiter]) : L.zufall ? [neu, noch] : [noch];
    const titel = L.griffe ? `${p.punkte} von ${L.ziel} Punkten` : `${p.punkte} von ${L.ziel} Schachteln`,
      netze = gezeigt.length ? `<div class="reihe">${$("netze").innerHTML}</div>` : "";
    r.ende({
      titel: gut ? `Geschafft: ${wort(p.punkte)}` : titel,
      text: `<p>${text}</p>${netze}`,
      knoepfe: knoepfe.map((k, i) => ({ ...k, haupt: i === knoepfe.length - 1 })),
    });
    if (gut) void s.sieh("ende", 0.8); // erst jetzt steht die freie Fläche fest
  }
  const setzeStill = () => {
    wahl = [];
    s.markiere([]);
    if (p.punkte >= L.ziel) s.drucke([]);
    zug = null;
  };

  // ---- Partie ----
  function beginne(erklaeren) {
    lauf++;
    tippZu();
    faltet = null;
    eile = 1;
    tempo();
    zug = null;
    fuehrt = null;
    phase = "frei";
    gemeldet = verloren = eilt = zeigt = gedruckt = false;
    lass = woanders = null;
    gezeigt = [];
    moeglich = [];
    wahl = [];
    $("schilder").innerHTML = "";
    oeffneHeft(false);
    const roh = ort.level;
    L = roh.zufall ? { ...roh, ...R.zufallsBogen(saat) } : roh;
    p = R.neuePartie(L);
    tippsAb(1);
    const { breite, hoehe, pappe, griffe } = p.bogen;
    r.ende(null);
    zeigeHeftknopf();
    zeigeStand();
    knoepfe();
    aufgabe();
    s.richteEin({
      breite,
      hoehe,
      felder: Array.from({ length: breite * hoehe }, (_, i) => (griffe.has(i) ? "griff" : pappe.has(i) ? "pappe" : null)),
      plaetze: L.griffe ? Math.min(6, Math.floor(pappe.size / 6)) : L.ziel,
    });
    if (erklaeren) void einfuehrung();
  }
  function starte(level, o = {}) {
    r.fuehrt() && $("skip").click();
    ort = { ...o, level };
    saat = level.saat ?? neueSaat();
    r.titel(level.name, o.nummer);
    beginne(!!o.erklaeren && level.id === "schachtel-1");
    if (o.erklaeren && level.id !== "schachtel-1") void erklaere();
  }

  // ---- Einführung ----
  const paarwort = PAAR.map((q, i) => `<i class="b p${i}">${q.name}</i>`).join("");
  /** Zum Mitmachen auf dem ersten Bogen */
  async function einfuehrung() {
    const mein = lauf;
    fuehrt = VORN;
    knoepfe();
    r.satz("");
    s.hinweis(VORN);
    const ganz = await r.fuehre([
      {
        text: "Aus 6 Kästchen Pappe soll ein Würfel werden. Fahre mit dem Finger über alle Kästchen mit Punkt.",
        ziel: () => s.rahmen(VORN),
        fertig: () => wahl.length === 6,
      },
      {
        text: "Die dicke Linie wird geschnitten, die gestrichelten werden gefaltet. Tippe auf „Ausschneiden“.",
        ziel: () => s.rahmen(VORN),
        fertig: () => p.schnitte.length > 0,
      },
      { text: "Jetzt klappt sich das Netz zusammen.", ziel: () => s.tellerRahmen() ?? s.rahmen(VORN), fertig: () => zeigt },
      {
        text: `Die Schachtel ist dicht. Gleiche Buchstaben ${paarwort} liegen am Würfel gegenüber.`,
        ziel: () => s.paarRahmen(VORN),
        weiter: "Weiter",
      },
      {
        start: () => lass?.(),
        text: "Nicht jede Form aus 6 Kästchen wird ein Würfel. Eine Form darfst du hier vorher probefalten.",
        ziel: () => $("probe"),
        weiter: "Los geht’s",
      },
    ]);
    if (mein !== lauf) return;
    fuehrt = null;
    lass?.();
    if (!tipp) s.hinweis([]); // sonst hat gerade ein Tipp die Einführung abgelöst
    knoepfe();
    if (ganz || !wahl.length) aufgabe();
  }
  /** Zum Nachlesen, in jedem Level */
  function erklaere() {
    if (phase === "ende") return;
    if (L.id === "schachtel-1" && !p.schnitte.length) return einfuehrung();
    const schritte = [
      {
        text: "Fahre über 6 Kästchen oder tippe sie einzeln an. Noch einmal tippen wählt ein Kästchen ab.",
        ziel: () => s.rahmen([...p.frei]),
        weiter: "Weiter",
      },
      { text: "Beim Falten muss jede der 6 Flächen genau einmal bedeckt sein. Sonst ist die Pappe verloren.", weiter: "Weiter" },
    ];
    const griff = [...p.bogen.griffe].find((i) => p.frei.has(i));
    if (L.griffe)
      schritte.push({
        text: "Liegen zwei Griffe am Würfel genau gegenüber, kann Schnipp die Schachtel tragen. Dann zählt sie 2 Punkte.",
        ziel: () => (griff === undefined ? null : s.rahmen([griff])),
        weiter: "Weiter",
      });
    if (L.verschieden)
      schritte.push({ text: "Auf diesem Bogen zählt jedes Netz nur einmal. Gedreht oder umgeklappt ist es dasselbe Netz.", weiter: "Weiter" });
    schritte.push({
      text: `Du brauchst ${wort(L.ziel)}. Dunkle Stücke sind kleiner als 6 Kästchen und damit Abfall.`,
      ziel: () => $("stand"),
      weiter: "Los geht’s",
    });
    return r.fuehre(schritte);
  }

  r.hoer($("los"), "click", () => void schneide());
  r.hoer($("probe"), "click", () => (klang.tipp(), void probe()));
  r.hoer($("neu"), "click", () => {
    klang.tipp();
    if (gemeldet) return void fertig();
    if (r.fuehrt()) $("skip").click();
    if (p.punkte < L.ziel) melde.versuch?.();
    beginne(false);
  });

  return {
    starte,
    beende() {
      lauf++;
      s.beende();
    },
    probe: {
      stand: () => ({
        ...{ level: L?.id, phase, wahl: wahl.length, punkte: p?.punkte, ziel: L?.ziel, best: L?.best },
        tipp: tipp?.felder ?? null,
        ...{ schnitte: p?.schnitte.length, frei: p?.frei.size, faltet: !!faltet, gemeldet, ablauf, zeigt, verloren, proben: p?.proben },
      }),
      raffer(x) {
        zeitraffer = x;
        tempo();
      },
      punkt: (i) => s.punkt(i),
      /** Kästchennummern des Musterspiels */
      plan: () => R.bestwert(p.bogen, p.frei, { verschieden: L.verschieden, schon: R.schonNetze(p) }).plan.map((z) => z.felder),
      waehle: (felder) => felder.forEach((i, k) => (k ? nimm(i, false) : setzeWahl([i]))),
      setzeWahl,
      /** sechs zusammenhängende Kästchen ohne Nachdenken */
      rate() {
        const st = R.stuecke(p.bogen, p.frei).find((t) => t.length > 5);
        return st?.slice(0, 6);
      },
      schneide,
      beginne: () => beginne(false),
      heft: (n) => (r.merke({ netze: n }), zeigeHeftknopf()),
      saat: (n) => ((saat = n), beginne(false)),
      szene: () => s,
      async loese() {
        if (r.fuehrt()) $("skip").click();
        while (phase === "frei") {
          const [felder] = R.bestwert(p.bogen, p.frei, { verschieden: L.verschieden, schon: R.schonNetze(p) }).plan;
          if (!felder) break;
          setzeWahl(felder.felder);
          await schneide();
        }
        return p.punkte;
      },
    },
  };
}
