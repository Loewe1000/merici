// Ablauf und Bedienung: Zahl legen, werfen, streichen, Regel nennen. Rechnen tut regeln.js, zeigen szene.js.
import { neueSaat, wuerfel } from "../../spielwerk/zufall.js";
import { baueAlbum } from "./album.js";
import { ARTEN } from "./arten.js";
import * as R from "./regeln.js";
import { rat, tippBlick, tippZug } from "./tipps.js";
import { belege, geraten, grundSatz, portionen, regelKurz, satz, setze, verloren as verlorenText } from "./worte.js";

const TELLER =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="9" rx="9" ry="4"/><path d="M3 9c0 3 3 6 9 6s9-3 9-6M8 17.5h8"/></svg>';
const FELD = `
  <div id="legen">
    <div class="reihe"><div id="ablage" aria-label="Deine Zahl"></div><button id="werfen" type="button">Werfen</button></div>
    <div class="reihe" id="hand"></div>
  </div>
  <div id="zettel"><h3 class="ja">gefressen</h3><h3 class="nein">ausgespuckt</h3><p class="mathe" id="ja"></p><p class="mathe" id="nein"></p></div>
  <div id="regeln"><div class="reihe"><span id="frage"></span><button id="nennen" type="button"></button></div>
    <div id="unten"><div id="wahl"></div><div id="belege" hidden></div></div></div>`;

export function baueSpiel(r, szene) {
  const { $, klang, melde } = r;
  $("feld").innerHTML = FELD;
  const album = baueAlbum(r),
    albumKnopf = document.createElement("button");
  albumKnopf.type = "button";
  albumKnopf.textContent = "Album";
  $("auswahl").append(albumKnopf);
  r.hoer(albumKnopf, "click", () => {
    $("auswahl").hidden = true;
    $("hilfe").setAttribute("aria-expanded", "false");
    album.zeige();
  });

  const klein = matchMedia("(orientation: portrait) and (max-width: 560px), (max-height: 500px)");
  let level = null,
    ort = {},
    p = null, // Partie
    dran = 0, // gewählter Gast
    gelegt = [], // Kekse der Zahl, in Reihenfolge
    laeuft = false,
    phase = "leer", // spielt, gewonnen, verloren
    nr = 0, // Laufnummer: Abläufe einer alten Partie hören auf
    wuerfe = 0,
    tipps = [], // jede genannte Regel: { name, tipp, andere }
    vorgabe = null, // in der Einführung ist die erste Zahl vorgegeben, Regeln nennen geht erst danach
    vonVorn = false, // in der Einführung verloren: sie beginnt noch einmal
    verdeckt = null, // geworfene Zahl, deren Ausgang noch nicht zu sehen ist
    tipp = null, // offene Tippstufe 2 oder 3 (tipps.js), wartet: kommt nach der Bewegung
    geholt = false, // bei diesem Stand war Stufe 2 schon offen
    frisch = null;
  const gast = () => p.gaeste[dran],
    voll = () => gelegt.length === p.stellen,
    name = (g = gast()) => ARTEN[g.monster].name;

  // ---------- Partie ----------
  function starte(l, o = {}) {
    level = l;
    ort = o;
    album.zu();
    r.titel(l.name, l.zufall ? 0 : o.nummer);
    neu(o.erklaeren);
  }
  /** Karte der Einführung oder des Tipps schließen */
  function karteZu() {
    if (r.fuehrt()) $("skip").click();
    if (!$("karte").hidden) $("karte-weiter").click();
  }
  /** Neue Partie mit neuen Geheimnissen. einfuehrung = mit geführtem Anfang, fest = in der festen Lage dafür, falls das Level eine hat */
  function neu(einfuehrung = false, fest = einfuehrung) {
    nr++;
    karteZu();
    const l = level.zufall ? { ...level, gaeste: gaesteZiehen() } : level;
    p = R.neuePartie(l, neueSaat() % 1e6, fest && !!l.einstieg);
    p.einstieg = fest ? l.einstieg : null;
    dran = 0;
    gelegt = [];
    laeuft = false;
    phase = "spielt";
    wuerfe = 0;
    tipps = [];
    vonVorn = false;
    verdeckt = frisch = vorgabe = null;
    tippsAb(1);
    r.ende(null);
    szene.decke(p.gaeste.map((g) => g.monster));
    r.satz(level.text);
    male();
    if (einfuehrung) void fuehrung();
  }
  // ---------- Tipps ----------
  /** Stufe 2 und 3 sehen beim Öffnen auf die Notizen, der Ring zeigt, was gemeint ist */
  const stufe = (n) => ({
    text() {
      if (laeuft) {
        tipp = { wartet: true }; // der Ausgang ist noch nicht zu sehen
        return "Warte kurz, bis der Gast fertig ist. Der Tipp kommt dann von selbst.";
      }
      tipp = rat(p, dran);
      tipp.stufe = n;
      geholt = true;
      markiere(klein.matches && tipp.gast !== gast() ? tipp.gast : null);
      return (n === 3 ? tippZug : tippBlick)(tipp, gast()).replace(/durch (?=\d)/g, "durch\u00a0");
    },
    ziel: () => tipp && tippZiel(tipp),
    zu() {
      tipp = null;
      markiere(null);
    },
  });
  const schildVon = (g) => $("schilder").querySelectorAll(".schild")[p.gaeste.indexOf(g)];
  /** Auf kleinen Bildschirmen rückt die Bühne unter die Karte, ein Ring bliebe stehen: Dort bekommt das Schild selbst einen Rand */
  const markiere = (g) => {
    p.gaeste.forEach((x) => schildVon(x)?.classList.toggle("gemeint", x === g));
    $("schilder").classList.toggle("fremd", !!g);
  };
  function tippZiel(t) {
    const regel = t.regel && r.wurzel.querySelector(`#wahl [data-regel="${t.regel}"]`);
    if (!t.gast) return null;
    if (t.gast !== gast()) return klein.matches ? null : schildVon(t.gast);
    if (t.stufe === 3) {
      if (t.art === "nennen" || (t.art === "raten" && t.regeln.length === 1)) return $("nennen");
      if (t.art !== "werfen") return regel ?? $("wahl");
      return gelegt.some((k) => k.z === t.ende) ? null : $("hand").children[p.hand.findIndex((k) => k.z === t.ende)];
    }
    if (t.art === "nennen") return regel;
    if (t.art === "streichen") return [...r.wurzel.querySelectorAll("#ja span, #nein span")].find((x) => x.textContent === String(t.zahl));
    return $("wahl");
  }
  /** Tipps wieder von vorn. ab = 2: neuer Stand in derselben Partie, der allgemeine Rat ist schon bekannt */
  function tippsAb(ab) {
    geholt = false;
    r.hilfe({}); // der Rahmen vergisst damit, wie weit die Stufen schon offen waren
    r.hilfe({ tipp: [setze(level.tipp), stufe(2), stufe(3)].slice(ab - 1), erklaerung: () => void fuehrung() });
  }
  /** Der Stand ändert sich: Ein offener Tipp gilt nicht mehr */
  function tippAlt() {
    if (tipp) r.karteZu();
    if (geholt) tippsAb(2);
  }
  /** Der Ausgang ist zu sehen: Wer schon auf den Tipp wartet, bekommt ihn jetzt, wieder ab Stufe 2 */
  function tippNach() {
    if (!tipp?.wartet) return;
    r.karteZu();
    tippsAb(2);
    $("tipp").click();
  }

  /** Zufallsabend: zuerst Monster, die im Album noch fehlen */
  function gaesteZiehen() {
    const da = r.lies().album ?? {},
      l = wuerfel(neueSaat()).mische(Object.keys(ARTEN));
    return [...l.filter((id) => !da[id]), ...l.filter((id) => da[id])].slice(0, level.gaeste.length);
  }

  // ---------- Bedienfeld ----------
  const keks = (k, art) => `<button class="keks ${art}" type="button" data-id="${k.id}" aria-label="Ziffer ${k.z}">${k.z}</button>`;
  function maleKekse(neue = []) {
    $("hand").innerHTML = p.hand.map((k) => (gelegt.includes(k) ? '<i class="platz"></i>' : keks(k, neue.includes(k.id) ? "neu" : ""))).join("");
    $("ablage").innerHTML = Array.from({ length: p.stellen }, (_, i) => (gelegt[i] ? keks(gelegt[i], "") : '<i class="platz"></i>')).join("");
    $("ablage").classList.toggle("voll", gelegt.length > 0);
    if (tipp) r.ende(null); // es gibt kein Ergebnis, aber der Rahmen setzt dabei den Ring neu
  }
  function maleNotizen() {
    const g = gast(),
      zeile = (l) => l.filter((n) => !(verdeckt?.gast === g &&
      verdeckt.zahl === n)).map((n) => `<span${frisch === n ? ' class="frisch"' : ""}>${n}</span>`).join("");
    $("ja").innerHTML = zeile(g.gefressen);
    $("nein").innerHTML = zeile(g.ausgespuckt);
    for (const id of ["ja", "nein"]) $(id).classList.toggle("viel", $(id).childElementCount > 6); // schmale Bildschirme setzen dann kleiner
    frisch = null;
  }
  function maleRegeln() {
    const g = gast(),
      eine = R.letzteRegel(p, g),
      naechster = p.gaeste.find((x) => !x.satt);
    $("wahl").classList.toggle("weg", g.satt); // behält seinen Platz, damit das Bedienfeld gleich hoch bleibt
    $("belege").hidden = !g.satt;
    if (g.satt) {
      $("frage").innerHTML = `${name()} frisst Zahlen,<br>teilbar durch ${regelKurz(g.regel)}`;
      $("frage").classList.remove("neu");
      $("belege").innerHTML = belege(g)
        .map((b) => `<p class="${b.frisst ? "ja" : "nein"}"><b>${b.frisst ? "gefressen" : "ausgespuckt"}</b> ${b.n}, denn ${b.grund}</p>`)
        .join("");
      $("nennen").textContent = "Nächster Gast";
      $("nennen").hidden = !naechster;
      $("nennen").disabled = laeuft;
      $("nennen").className = "haupt";
    } else {
      // nach einem falschen Tipp sind die Regeln wieder offen, das steht da, bis das Kind neu streicht
      $("frage").innerHTML = g.neuOffen ? "Regeln wieder offen.<br>Prüfe die Notizen." : `${name()} frisst Zahlen,<br>teilbar durch`;
      $("frage").classList.toggle("neu", !!g.neuOffen);
      if ($("wahl").childElementCount !== p.regeln.length || $("wahl").dataset.nr !== String(nr)) {
        $("wahl").dataset.nr = nr;
        const knopf = (x) =>
          `<button class="regel${x.includes("-") ? " lang" : ""}" type="button" data-regel="${x}">` +
          `<span class="mathe">${regelKurz(x)}</span></button>`;
        $("wahl").innerHTML = p.regeln.map(knopf).join("");
      }
      for (const b of $("wahl").children) {
        const weg = g.gestrichen.includes(b.dataset.regel);
        b.classList.toggle("weg", weg);
        b.setAttribute("aria-label", `durch ${b.textContent}${weg ? ", gestrichen" : ""}`);
      }
      $("nennen").textContent = "Das ist die Regel";
      $("nennen").hidden = false;
      $("nennen").disabled = !eine || laeuft;
      $("nennen").className = eine ? "haupt" : "taste";
    }
    $("werfen").className = eine || g.satt || (gelegt.length && gelegt.length < p.stellen) ? "taste" : "haupt";
    $("werfen").disabled = laeuft || !gelegt.length || g.satt || p.portionen < 1;
  }
  function maleZaehler() {
    r.zaehler(`${TELLER}<span role="text">${klein.matches ? p.portionen : portionen(p.portionen)}</span>`);
    $("zaehler").classList.toggle("knapp", p.portionen < 2);
    szene.portionen(p.portionen);
  }
  function male(neue) {
    maleKekse(neue);
    maleNotizen();
    maleRegeln();
    maleZaehler();
    szene.lockt(voll() && !laeuft);
  }

  // ---------- Züge ----------
  function waehle(i) {
    if (i === dran || phase !== "spielt") return;
    const folgt = tipp?.stufe === 3 && tipp.gast === p.gaeste[i]; // das Kind folgt dem Tipp: Er geht beim neuen Gast weiter
    if (folgt) r.karteZu();
    else tippAlt();
    dran = i;
    klang.tipp();
    szene.waehle(i);
    maleNotizen();
    maleRegeln();
    szene.lockt(voll() && !laeuft);
    if (folgt) $("tipp").click();
  }
  function lege(id, stelle = gelegt.length) {
    const k = p.hand.find((x) => x.id === id);
    if (!k || gelegt.includes(k) || phase !== "spielt") return;
    if (gelegt.length >= p.stellen) return r.satz(`Deine Zahl hat schon ${p.stellen} Stellen.`, true);
    if (k.z === 0 && stelle === 0) return r.satz("Eine Zahl beginnt nicht mit 0.", true);
    gelegt.splice(stelle, 0, k);
    klang.klack();
    maleKekse();
    maleRegeln();
    szene.lockt(voll() && !laeuft);
  }
  function nimm(id) {
    gelegt = gelegt.filter((k) => k.id !== id);
    if (gelegt[0]?.z === 0) gelegt = [];
    klang.tipp();
    maleKekse();
    maleRegeln();
    szene.lockt(voll() && !laeuft);
  }
  const mitte = (e) => ((q) => ({ x: q.left + q.width / 2, y: q.top + q.height / 2 }))(e.getBoundingClientRect());

  async function wirf(von = mitte($("ablage"))) {
    if (laeuft || phase !== "spielt") return;
    const g = gast(),
      grund = R.hindernis(p, g, gelegt);
    if (grund) {
      if (grund === "kurz") r.satz(satz.kurz(name(g), p.stellen, gelegt.length), true);
      if (grund === "doppelt") r.satz(`${R.zahlAus(gelegt)} hat ${name(g)} schon probiert. Lege eine andere Zahl.`, true);
      if (grund === "alle") r.satz(satz.alle(), true);
      if (grund === "satt") r.satz(`${name(g)} ist schon satt. Tippe auf einen anderen Gast.`, true);
      return;
    }
    if (vorgabe && !wuerfe && (R.zahlAus(gelegt) !== vorgabe.zahl ||
      dran !== vorgabe.dran)) return r.satz(`Wirf zum Kennenlernen zuerst die ${vorgabe.zahl}.`, true);
    tippAlt();
    const meine = nr,
      i = dran,
      alt = new Set(p.hand.map((k) => k.id)),
      { zahl, frisst } = R.wirf(p, g, gelegt),
      tempo = [1, 0.9, 0.8, 0.72][Math.min(3, wuerfe++)],
      ziffern = String(zahl),
      striche = g.gestrichen.length;
    gelegt = [];
    laeuft = true;
    verdeckt = { gast: g, zahl };
    r.satz(`${name(g)} probiert ${zahl}.`);
    male(p.hand.filter((k) => !alt.has(k.id)).map((k) => k.id));
    await szene.wirf(i, ziffern, von, tempo);
    if (meine !== nr) return;
    verdeckt = null;
    if (dran === i) frisch = zahl;
    r.satz(frisst ? satz.gefressen(name(g), zahl) : satz.ausgespuckt(name(g), zahl), true);
    maleNotizen();
    if (frisst) await szene.schmeckt(i, g.gefressen.length, tempo);
    else await szene.spuckt(i, ziffern, tempo);
    if (meine !== nr) return;
    laeuft = false;
    maleRegeln();
    szene.lockt(voll());
    tippNach();
    if (gast().satt) return;
    const eine = R.letzteRegel(p, gast());
    if (eine && g === gast() && g.gestrichen.length !== striche) r.satz(satz.eine(eine), true); // schon während der Bewegung gestrichen
    else if (!eine && !p.portionen) r.satz(satz.alle(), true);
  }
  function streiche(regel) {
    const g = gast();
    if (phase !== "spielt" || g.satt) return;
    if (vorgabe && !wuerfe) return r.satz(`Wirf zuerst die ${vorgabe.zahl}. Dann weißt du, welche Regeln du streichen kannst.`, true);
    tippAlt();
    R.streiche(g, regel);
    g.neuOffen = false;
    klang.ton(g.gestrichen.includes(regel) ? 300 : 420, { dauer: 0.08, staerke: 0.07, art: "triangle" });
    maleRegeln();
    if (laeuft) return;
    const eine = R.letzteRegel(p, g);
    if (eine) r.satz(satz.eine(eine), true);
    else if (g.gestrichen.length === p.regeln.length) r.satz(satz.keine(), true);
  }
  async function nenne() {
    if (laeuft || phase !== "spielt") return;
    const g = gast(),
      i = dran,
      meine = nr;
    if (g.satt) {
      const n = p.gaeste.findIndex((x) => !x.satt);
      if (n < 0) return;
      waehle(n);
      return r.satz(p.portionen ? `Jetzt ist ${name()} dran.` : satz.alle());
    }
    const genannt = R.letzteRegel(p, g);
    if (!genannt) return;
    if (vorgabe) return r.satz(satz.zuerst(vorgabe.weg), true);
    tippAlt();
    const auch = R.offen(p, g).filter((x) => x !== genannt);
    laeuft = true;
    szene.lockt(false);
    const e = R.tippe(p, g, genannt);
    tipps.push({ name: name(g), tipp: genannt, andere: e.richtig ? auch : null });
    if (e.richtig) {
      const fertig = R.alleSatt(p);
      if (fertig) phase = "gewonnen";
      const neuDa = sammle(g);
      if (neuDa) p.neue = [...(p.neue ?? []), name(g)];
      szene.schild(i, `<b>${name(g)}</b> <span>${R.regelWort(g.regel).replace("aber nicht durch", "nicht")}</span>`);
      r.satz(satz.richtig(name(g), g.regel, !fertig), true);
      maleRegeln();
      await szene.satt(i);
      if (meine !== nr) return;
      laeuft = false;
      if (fertig) return gewonnen();
      maleRegeln();
      szene.lockt(voll());
      tippNach();
      return;
    }
    if (e.aus) phase = "verloren";
    r.satz(e.bekannt ? satz.falsch(name(g), e) : satz.holt(name(g), genannt), true);
    verdeckt = e.bekannt ? null : { gast: g, zahl: e.zahl };
    maleRegeln();
    maleZaehler();
    await szene.schmollt(i);
    if (meine !== nr) return;
    if (!e.bekannt) {
      await szene.holt(i, String(e.zahl));
      if (meine !== nr) return;
      verdeckt = null;
      if (dran === i) frisch = e.zahl;
      r.satz(satz.falsch(name(g), e), true);
      maleNotizen();
      if (e.frisst) await szene.schmeckt(i, g.gefressen.length);
      else await szene.spuckt(i, String(e.zahl));
      if (meine !== nr) return;
    }
    if (e.aus) {
      szene.traurig();
      await szene.w.warte(e.bekannt ? 0.9 : 0.4); // die Begründung steht gleich noch einmal im Ergebnis
      if (meine === nr) verloren(g, e);
      return;
    }
    R.oeffne(p, g);
    g.neuOffen = !R.letzteRegel(p, g);
    laeuft = false;
    maleRegeln();
    szene.lockt(voll());
    tippNach();
  }

  // ---------- Ende ----------
  /** Im Ergebnis gibt es nichts zu erklären, hinter dem Fragezeichen bleibt nur das Album */
  function hilfeWeg() {
    r.hilfe({});
    $("hilfe").hidden = false;
  }
  /** Satter Gast ins Album. Zum ersten Mal? */
  function sammle(g) {
    const da = r.lies().album ?? {},
      vorher = da[g.monster];
    r.merke({ album: { ...da, [g.monster]: [...(vorher ?? []).filter((x) => x !== g.regel), g.regel] } });
    return !vorher;
  }
  function gewonnen() {
    karteZu();
    hilfeWeg();
    const unsicher = geraten(tipps),
      worte = [];
    if (unsicher) worte.push(unsicher, "Für den Rekord zählen nur Siege ohne Raten.");
    else {
      const rekorde = r.lies().rekord ?? {},
        alt = rekorde[level.id],
        n = p.portionen;
      if (alt === undefined || n > alt) r.merke({ rekord: { ...rekorde, [level.id]: n } });
      const vergleich = alt === undefined ? "" : n > alt ? ` Bisher war es höchstens ${alt}.` : ` Dein Rekord: ${alt}.`;
      worte.push(`Du hast nichts geraten. ${n ? `${portionen(n)} übrig.` : "Es hat genau gereicht."}${vergleich}`);
    }
    if (p.neue) worte.push(`Neu im Album: ${p.neue.join(", ")}.`);
    const b = belege(gast())[0];
    if (b && !unsicher) worte.push(`${name()} frisst nur Zahlen, die ${R.regelWort(gast().regel)} teilbar sind. ${name()} ${grundSatz(b)}`);
    szene.jubel();
    melde.geschafft?.();
    const weiter = { text: ort.letztes ? "Zur Übersicht" : "Weiter", tu: () => melde.weiter?.() },
      nochmal = { text: level.zufall ? "Neue Lage" : "Noch einmal", tu: noch };
    r.ende({
      titel: p.gaeste.length > 1 ? "Alle Gäste sind satt" : `${name()} ist satt`,
      text: worte.map((w) => `<p>${w}</p>`).join(""),
      knoepfe: [{ text: "Album", tu: album.zeige },
      ...(level.zufall ? [weiter, { ...nochmal, haupt: true }] : [nochmal, { ...weiter, haupt: true }])],
    });
  }
  function verloren(g, e) {
    vonVorn = r.fuehrt() && !!p.gefuehrt;
    karteZu();
    hilfeWeg();
    melde.versuch?.();
    laeuft = false;
    r.ende({
      titel: "Keine Portionen mehr",
      text: verlorenText(name(g), g.regel, e, p.gaeste.length === 1).map((w) => `<p>${w}</p>`).join(""),
      knoepfe: [{ text: level.zufall ? "Neue Lage" : "Noch einmal", tu: noch, haupt: true }],
    });
  }
  const noch = () => neu(vonVorn, false); // die Lösung der festen Lage ist jetzt verraten

  // ---------- Geführter Anfang ----------
  function fuehrung() {
    const meine = nr,
      g = gast();
    if (phase !== "spielt") return;
    const m = R.offen(p, g),
      jung = !wuerfe && !laeuft && p.gaeste.every((x) => !x.gestrichen.length);
    if (!jung || g.satt || m.length < 2) return nurZeigen();
    // Die erste Zahl gibt es geschenkt, danach entscheidet das Kind selbst
    if (gelegt.length) (gelegt = []), male();
    const karten = p.einstieg ? p.einstieg.map((z) => p.hand.find((k) => k.z === z)) : R.denkzug({ ...p, gaeste: [g] }).karten,
      zahl = R.zahlAus(karten),
      frisst = R.passt(g.regel, zahl),
      raus = p.regeln.filter((x) => R.passt(x, zahl) !== frisst),
      weg = raus.find((x) => !x.includes("-")) ?? raus[0], // eine einfache Regel als erstes Beispiel
      passend = weg.includes("-") ? `zur Regel „${R.regelWort(weg)}“ passt` : `${R.regelWort(weg)} teilbar ist`,
      ziffern = karten.map((k) => k.z),
      alt = () => meine !== nr;
    const meineVorgabe = (vorgabe = { zahl, dran, weg });
    p.gefuehrt = true;
    return r.fuehre([
      { text: `${name()} hat Hunger, frisst aber nur Zahlen, die zu einer geheimen Regel passen. Welche Regel das ist, findest du heraus.`,
      weiter: "Weiter" },
      {
        text: `Lege die ${zahl}. Tippe nacheinander auf ${ziffern.slice(0, -1).join(", ")} und ${ziffern.at(-1)}.`,
        ziel: () => {
          const k = karten.find((x) => !gelegt.includes(x));
          return k ? r.wurzel.querySelector(`#hand [data-id="${k.id}"]`) : $("ablage");
        },
        fertig: () => alt() || wuerfe > 0 || (gelegt.length === karten.length && R.zahlAus(gelegt) === zahl),
      },
      { text: `Wirf sie ${name()} ins Maul. Tippe auf „Werfen“ oder ziehe die Zahl nach oben.`, ziel: () => $("werfen"),
      fertig: () => alt() || (wuerfe > 0 && !laeuft) },
      {
        text:
          `${frisst ? `${name()} frisst ${zahl}, obwohl ${zahl} nicht` : `${name()} spuckt ${zahl} aus, obwohl ${zahl}`} ` +
          `${passend}. Diese Regel ist es also nicht. Tippe sie an.`,
        ziel: () => r.wurzel.querySelector(`#wahl [data-regel="${weg}"]`),
        fertig: () => alt() || g.gestrichen.includes(weg),
      },
      {
        text: `Jetzt du: Prüfe weitere Zahlen und streiche, bis eine Regel übrig ist. Dann nenne sie. ` +
          `Ein falscher Tipp kostet ${R.STRAFE} Portionen.`,
        ziel: () => $("nennen"),
        weiter: "Los",
        start: () => (vorgabe = null),
      },
    ]).then(() => vorgabe === meineVorgabe && (vorgabe = null));
  }
  /** Mitten im Spiel: nur erinnern, nichts verraten */
  const nurZeigen = () =>
    r.fuehre([
      { text: "Lege aus den Keksen eine Zahl und wirf sie einem Gast ins Maul. Jeder Wurf kostet eine Portion.", ziel: () => $("legen"),
      weiter: "Weiter" },
      { text: "Hier steht, was der Gast gefressen und was er ausgespuckt hat.", ziel: () => $("zettel"), weiter: "Weiter" },
      { text: `Tippe Regeln an, die nicht mehr passen. Ist eine übrig, nenne sie. Ein falscher Tipp kostet ${R.STRAFE} Portionen.`,
      ziel: () => $("regeln"), weiter: "Weiter" },
    ]);

  // ---------- Finger ----------
  let zug = null,
    gezogen = false; // das click nach dem Ziehen zählt nicht
  r.hoer(r.wurzel, "pointerdown", () => (gezogen = false), { capture: true });
  r.hoer($("feld"), "pointerdown", (e) => {
    const k = e.target.closest(".keks");
    if (!k || phase !== "spielt" || !e.isPrimary) return;
    const id = Number(k.dataset.id),
      ausAblage = !!k.closest("#ablage");
    zug = { id, ausAblage, x: e.clientX, y: e.clientY, geist: null, zeiger: e.pointerId };
  });
  r.hoer(window, "pointermove", (e) => {
    if (!zug || e.pointerId !== zug.zeiger) return;
    const dx = e.clientX - zug.x,
      dy = e.clientY - zug.y;
    if (!zug.geist) {
      if (Math.hypot(dx, dy) < 9) return;
      const quelle = zug.ausAblage ? [...$("ablage").querySelectorAll(".keks")] : [$("hand").querySelector(`[data-id="${zug.id}"]`)];
      if (!quelle[0]) return void (zug = null);
      const g = document.createElement("div"),
        q = quelle[0].getBoundingClientRect(),
        o = $("blatt").getBoundingClientRect();
      g.id = "geist";
      for (const x of quelle) g.append(x.cloneNode(true)), x.classList.add("gezogen");
      $("blatt").append(g);
      Object.assign(zug, { geist: g, quelle, gx: q.left - o.left, gy: q.top - o.top });
    }
    zug.geist.style.transform = `translate(${zug.gx + dx}px, ${zug.gy + dy}px)`;
    if (zug.ausAblage && !laeuft) szene.zielt(ziel(e));
  });
  const imBild = (e) => {
    const p0 = $("pult").getBoundingClientRect();
    return p0.height > $("blatt").clientHeight * 0.8 ? e.clientX < p0.left : e.clientY < p0.top;
  };
  /** Gast, auf den der Finger zeigt */
  const ziel = (e) => {
    if (!imBild(e)) return null;
    const o = $("blatt").getBoundingClientRect();
    return szene.naechstes(e.clientX - o.left, e.clientY - o.top, (i) => !p.gaeste[i].satt);
  };
  function los(e, abbruch) {
    if (!zug || e.pointerId !== zug.zeiger) return;
    const z = zug;
    zug = null;
    if (!z.geist) return; // war ein Tippen, das macht click
    gezogen = true;
    const g = z.geist.getBoundingClientRect();
    z.geist.remove();
    for (const x of z.quelle) x.classList.remove("gezogen");
    szene.zielt(null);
    if (abbruch || phase !== "spielt") return;
    const dx = e.clientX - z.x,
      dy = e.clientY - z.y;
    if (!z.ausAblage) {
      if (dy > -24 && Math.abs(dx) < 60) return;
      const stelle = [...$("ablage").querySelectorAll(".keks")].filter((x) => mitte(x).x < e.clientX).length;
      const nah = $("ablage").getBoundingClientRect();
      return lege(z.id, e.clientX > nah.left && e.clientX < nah.right ? stelle : gelegt.length);
    }
    if (laeuft) return;
    let i = ziel(e);
    if (i === null && (dy < -36 || (imQuer() && dx < -36))) i = gast().satt ? null : dran; // kurzer Wisch: an den gewählten Gast
    if (i === null) return;
    if (i !== dran) waehle(i);
    void wirf({ x: g.left + g.width / 2, y: g.top + g.height / 2 });
  }
  const imQuer = () => $("pult").getBoundingClientRect().height > $("blatt").clientHeight * 0.8;
  r.hoer(window, "pointerup", (e) => los(e, false));
  r.hoer(window, "pointercancel", (e) => los(e, true));
  r.hoer($("feld"), "click", (e) => {
    if (gezogen || phase !== "spielt") return;
    const b = e.target.closest("button");
    if (!b) return;
    if (b.id === "werfen") return void wirf();
    if (b.id === "nennen") return void nenne();
    if (b.dataset.regel) return streiche(b.dataset.regel);
    if (b.dataset.id) return b.closest("#ablage") ? nimm(Number(b.dataset.id)) : lege(Number(b.dataset.id));
  });
  r.hoer($("bild"), "click", (e) => {
    if (phase !== "spielt") return;
    const i = szene.unter(e);
    if (i === null) return;
    if (i !== dran) return waehle(i);
    if (gelegt.length && !laeuft) void wirf(); // noch einmal auf denselben Gast: füttern
  });
  r.beiMass(() => p && maleZaehler());
  // Auf kleinen Bildschirmen rückt die Bühne unter die Erklärkarte, damit die Monster zu sehen bleiben
  szene.w.jeBild(() => {
    const k = $("karte");
    szene.platzOben(!k.hidden && klein.matches && k.offsetTop < $("pult").offsetTop ? k.offsetHeight + 6 : 0);
    $("schilder").classList.toggle("eng", !k.hidden && p?.gaeste.length > 2); // hochkant ist dann nur Platz für ein Namensschild
  });

  // ---------- Prüfungen ----------
  const probe = {
    stand: () => ({
      level: level.id, phase, laeuft, dran, wuerfe, portionen: p.portionen, gelegt: gelegt.map((k) => k.z).join(""),
      hand: p.hand.map((k) => k.z), regeln: p.regeln,
      gaeste: p.gaeste.map((g) => ({ monster: g.monster, regel: g.regel, satt: g.satt, offen: R.offen(p, g), ja: g.gefressen, nein: g.ausgespuckt,
      gestrichen: g.gestrichen })), tipp: tipp?.art ?? null, fuehrt: r.fuehrt(), pult: $("pult").offsetHeight,
    }),
    raffer: (x) => szene.w.raffer(x),
    maul: (i) => szene.maulPunkt(i),
    /** Bühne nicht zeichnen: Software-Grafik ist langsam, geprüft wird dann nur der Ablauf */
    leicht: (an = true) => void (szene.w.szene.visible = !an),
    zug: () => ((z) => ({ art: z.art, gast: p.gaeste.indexOf(z.gast), regel: z.regel, ziffern: z.karten?.map((k) => k.z) }))(R.denkzug(p)),
    /** nur Bilder: Album füllen */
    album: (d) => r.merke({ album: d }),
    async loese(schritte = 99) {
      const meine = nr;
      while (phase === "spielt" && meine === nr && schritte-- > 0) {
        const z = R.denkzug(p);
        waehle(p.gaeste.indexOf(z.gast));
        if (z.art === "wurf") {
          gelegt = [];
          maleKekse();
          for (const k of z.karten) lege(k.id);
          await wirf();
          for (const x of p.regeln) if (!R.offen(p, z.gast).includes(x) && !z.gast.gestrichen.includes(x)) streiche(x);
        } else {
          for (const x of p.regeln) if (x !== z.regel && !z.gast.gestrichen.includes(x)) streiche(x);
          await nenne();
        }
      }
      return phase;
    },
  };
  return { starte, beende: () => void nr++, probe };
}
