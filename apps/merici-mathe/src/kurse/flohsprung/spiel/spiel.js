// Ablauf und Bedienung: Weiten einstellen, Los, zusehen, nachbessern, Ergebnis.
import { bruch, formel } from "../../spielwerk/satz.js";
import { baueSchreibweise, schreibe } from "../../spielwerk/schreibweise.js";
import { neueSaat } from "../../spielwerk/zufall.js";
import { ARTEN } from "./level.js";
import * as R from "./regeln.js";
import { baueSchilder } from "./schilder.js";
import { planZu, rat, tipp } from "./tipps.js";

const NAME = ["Rot", "Blau"],
  ART = ["rot", "blau"],
  FLIEGE =
    '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<path class="f" d="M11 11C7 4 2 5 2.6 8.4 3 11 7 12 11 12zM13 11c4-7 9-6 8.4-2.6C21 11 17 12 13 12z"/>' +
    '<ellipse cx="12" cy="15" rx="3.6" ry="5.4"/><circle cx="12" cy="8.6" r="2.7"/></svg>',
  SPRUNG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="s" d="M2 18C4 5 10 5 12 18 14 5 20 5 22 18"/></svg>',
  PFEIL = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`,
  MINUS = PFEIL("M6 12h12"),
  PLUS = PFEIL("M6 12h12M12 6v12");
/** „1 1/4“, „150%“, „2,(6)“ gesetzt */
const satz = (form) =>
  form
    .replace(/(?:(\d+) )?(\d+)\/(\d+)/g, (_, g, z, n) => (g ?? "") + bruch(z, n))
    .replace("%", "\u202f%")
    .replace(/\((\d+)\)/, '<span class="periode">$1</span>');
const zahl = (form) => formel(satz(form));
/** Zahlen in Leveltexten (reiner Text) setzen */
const gesetzt = (text) => text.replace(/(\d+ )?\d+\/\d+/g, zahl).replace(/(\d+) %/g, "$1\u202f%");
const alsForm = ({ z, n }) => z + "/" + n;
const viele = (n) => (n === 1 ? "1 Sprung" : n + " Sprünge");

export function baueSpiel(r, sz, optionen) {
  const { $ } = r,
    { w } = sz,
    tafel = baueSchilder(r, sz),
    schrift = baueSchreibweise(r, optionen, neuBeschriftet),
    /** Zahl einer Fliege oder Spinne in der gewählten Schreibweise. Landezahlen zählen Schritte und bleiben unechte Brüche */
    wahl = (form) => schreibe(form, schrift.art()),
    /** Tipps erklären gemischte Zahlen auch durch unechte Brüche, darum nur in eine Richtung */
    lesbar = (text) => gesetzt(schrift.art() === "unecht" ? schreibe(text, "unecht") : text);
  let level = null,
    ort = {},
    lage = null,
    weiten = [],
    phase = "aus",
    lauf = 0,
    versuch = 0,
    netzNr = 0,
    beruehrt = true, // seit dem letzten Versuch schon verstellt
    geschafft = false,
    neuerung = false, // die Karte mit der Neuerung ist offen
    uebung = false, // Einführung: der erste Lauf zählt nicht
    gelaufen = 0,
    gezaehlt = false, // diese Leine steht schon im Sammelstand
    runde = 0,
    saat = null,
    abStufe = 1, // mit dieser Stufe beginnt der Tipp
    beraten = null, // Kennwort des zuletzt geöffneten berechneten Tipps
    offen = null, // derselbe, solange seine Karte offen ist
    gesagt = () => {};

  // ---------- Bedienfeld ----------
  const dreh = (i, was, um) =>
      `<button type="button" class="dreh" data-i="${i}" data-was="${was}" data-um="${um}"
        aria-label="${was === "z" ? "Zähler" : "Nenner"} ${NAME[i]} ${um < 0 ? "kleiner" : "größer"}">${um < 0 ? MINUS : PLUS}</button>`,
    zeile = (i, was) => `<div class="zeile ${was}">${dreh(i, was, -1)}<output></output>${dreh(i, was, 1)}</div>`,
    weite = (i) =>
      `<div class="weite ${ART[i]}" role="group" aria-label="Sprungweite ${NAME[i]}"><span class="wer">${NAME[i]}</span>
        <div class="bruch">${zeile(i, "z")}${zeile(i, "n")}</div></div>`;
  $("feld").innerHTML = weite(0) + weite(1) + `<button id="los" class="haupt" type="button">Los</button>`;
  const felder = [...$("feld").querySelectorAll(".weite")];

  function zeigeWeite(i) {
    const q = weiten[i],
      o = felder[i].querySelectorAll("output"),
      k = felder[i].querySelectorAll(".dreh");
    o[0].textContent = q.z;
    o[1].textContent = q.n;
    k[0].disabled = q.z <= 1;
    k[1].disabled = q.z >= R.hoechstens(q.n);
    k[2].disabled = q.n === R.NENNER[0];
    k[3].disabled = q.n === R.NENNER.at(-1);
  }
  function stelle(i, was, um) {
    if (phase !== "stellen") return false;
    const q = weiten[i],
      alt = q[was];
    if (was === "z") q.z = Math.max(1, Math.min(R.hoechstens(q.n), q.z + um));
    else {
      q.n = R.NENNER[Math.max(0, Math.min(R.NENNER.length - 1, R.NENNER.indexOf(q.n) + um))];
      q.z = Math.min(q.z, R.hoechstens(q.n));
    }
    if (q[was] === alt) return false;
    r.klang.ton(was === "z" ? 620 + q.z * 14 : 420 + q.n * 14, { dauer: 0.06, staerke: 0.06, art: "triangle" });
    zeigeWeite(i);
    raeumeAuf();
    vorschau();
    if (offen && /^(los|netz|viele)/.test(offen)) r.karteZu(); // Dieser Tipp galt nur für die Weite von eben
    return true;
  }
  let halt = 0;
  const lass = () => clearTimeout(halt);
  for (const k of $("feld").querySelectorAll(".dreh")) {
    const tu = () => stelle(Number(k.dataset.i), k.dataset.was, Number(k.dataset.um));
    r.hoer(k, "pointerdown", (e) => {
      if ((e.button ?? 0) > 0) return;
      lass();
      tu();
      const weiter = () => (tu() ? (halt = setTimeout(weiter, 110)) : 0);
      halt = setTimeout(weiter, 420);
    });
    for (const art of ["pointerup", "pointercancel", "pointerleave"]) r.hoer(k, art, lass);
    r.hoer(k, "click", (e) => e.detail === 0 && tu()); // Tastatur
  }
  // auf der Zahl ziehen
  felder.forEach((f, i) =>
    f.querySelectorAll("output").forEach((o, j) => {
      let von = null;
      r.hoer(o, "pointerdown", (e) => {
        von = e.clientX - e.clientY;
        o.setPointerCapture(e.pointerId);
      });
      r.hoer(o, "pointermove", (e) => {
        if (von === null) return;
        const d = Math.trunc((e.clientX - e.clientY - von) / 18);
        if (!d) return;
        von += d * 18;
        stelle(i, j ? "n" : "z", d);
      });
      for (const art of ["pointerup", "pointercancel"]) r.hoer(o, art, () => (von = null));
    }),
  );
  r.hoer($("los"), "click", () => void springe());
  r.hoer($("bild"), "pointerdown", () => phase === "springt" && sz.eile(3.5));

  function zaehle(fang = 0, spruenge = 0) {
    const stand = (bild, ist, von, was, art = "") =>
      `<span class="stand ${art}" aria-label="${ist} von ${von} ${was}">${bild}${ist}<small></small>${von}</span>`;
    r.zaehler(
      stand(FLIEGE, fang, lage.fliegen.length, "Fliegen") +
        stand(SPRUNG, spruenge, lage.spruenge, "Sprüngen", spruenge > lage.spruenge ? "zuviel" : ""),
    );
  }
  /** tu liefert den Satz: So lässt er sich in anderer Schreibweise noch einmal sagen */
  function sage(tu, meldung) {
    gesagt = () => r.satz(`<span>${tu()}</span>`, meldung);
    gesagt();
  }
  const schildTexte = () => [...lage.fliegen, ...(lage.spinnen ?? [])].map((x) => satz(wahl(x)));
  function neuBeschriftet() {
    tafel.schreibe(schildTexte());
    gesagt();
    hilfe();
  }

  // ---------- zwischen den Versuchen ----------
  /** Alles zurück an den Start. Bögen und Landezahlen des letzten Versuchs bleiben blass stehen */
  function raeumeAuf() {
    if (beruehrt) return;
    beruehrt = true;
    lage.fliegen.forEach((_, i) => tafel.faerbe(i, ""));
    (lage.spinnen ?? []).forEach((_, i) => tafel.spinne(i, false));
    tafel.blass(true);
    if (lage.versteckt) tafel.glas(true);
    sz.boegenBlass();
    sz.fliegenZurueck();
    zaehle();
    void sz.heim(0.3);
  }
  function vorschau() {
    if (!level.vorschau) return;
    tafel.landeWeg();
    const q = R.weite(weiten[0]) / (lage.ende * R.GANZ);
    sz.vorschau(0, 0, Math.min(1, q));
  }

  // ---------- Versuch ----------
  async function springe() {
    if (phase !== "stellen") return;
    const meine = lauf,
      drin = () => meine === lauf;
    phase = "springt";
    sz.eile(1);
    if (!r.fuehrt()) r.karteZu();
    $("los").disabled = true;
    $("feld").classList.add("laeuft");
    raeumeAuf();
    beruehrt = false;
    sz.boegenWeg();
    tafel.landeWeg();
    tafel.blass(false);
    sage(versuch === 1 ? () => "Tippst du auf die Leine, springen sie schneller." : aufgabe);
    const v = R.versuche(lage, weiten),
      ganz = lage.ende * R.GANZ,
      kopf = R.kopf(lage),
      grund = v.grund;
    await sz.heim(0.25);
    if (!drin()) return;
    if (lage.versteckt) {
      tafel.glas(false);
      await sz.raus(versuch > 0);
      if (!drin()) return;
    }
    let fang = 0,
      nr = 0;
    for (const [i, f] of v.floehe.entries()) {
      let bei = kopf[i] === "links" ? 0 : 1;
      if (i) await sz.pause(0.12);
      if (!drin()) return;
      for (const s of f.sprung) {
        const nach = s.wert / ganz;
        await sz.springe(i, bei, nach, nr < 2 ? 0.52 : versuch ? 0.34 : 0.42);
        if (!drin()) return;
        bei = nach;
        nr++;
        tafel.lande(i, nach, satz(alsForm(s)), { treffer: s.fliege >= 0 || s.spinne >= 0 });
        if (s.fliege >= 0) {
          fang++;
          sz.friss(i, s.fliege);
          tafel.faerbe(s.fliege, ART[i]);
          r.klang.fang(fang + 1);
        }
        zaehle(fang, nr);
        if (s.spinne >= 0) {
          tafel.spinne(s.spinne, true);
          tafel.betone(i, f.sprung.length - 1);
          await sz.klebe(i, s.spinne, netzNr % 2, netzNr++ > 0);
          if (!drin()) return;
        }
      }
      if (!f.klebt) {
        await (f.muede ? sz.erschoepft(i) : sz.laufHeim(i));
        if (!drin()) return;
      }
    }
    sz.eile(1);
    gelaufen++;
    if (v.sieg) return void gewinne(v);
    if (!uebung) {
      versuch++;
      r.melde.versuch?.();
    }
    v.uebrig.forEach((i) => tafel.faerbe(i, "fehlt"));
    v.floehe.forEach((f, i) => !f.klebt && !f.muede && v.uebrig.length && sz.schaut(i, "schnute"));
    v.floehe.forEach((f, i) => f.klebt && sz.zurueck(i));
    if (grund.art === "daneben") {
      const bei = v.floehe[grund.floh].sprung;
      for (const s of grund.offen ? [grund.davor, grund.danach] : [grund.sprung]) if (s) tafel.betone(grund.floh, bei.indexOf(s));
    }
    r.klang.schade();
    sage(() => erklaere(v), true);
    hilfe();
    phase = "stellen";
    $("los").disabled = false;
    $("feld").classList.remove("laeuft");
  }
  function erklaere(v) {
    const g = v.grund,
      wer = weiten.length > 1 ? NAME[g.floh] : "Der Floh",
      rest = v.uebrig.length === 1 ? "Eine Fliege sitzt noch da." : `${v.uebrig.length} Fliegen sitzen noch da.`,
      trost = versuch === 3 ? (weiten.length > 1 ? " Oben beim Fragezeichen gibt es Hilfe." : " Oben beim Fragezeichen gibt es einen Tipp.") : "";
    if (g.art === "netz") {
      const da = alsForm(g.sprung),
        dort = wahl(lage.spinnen[g.sprung.spinne]),
        ist = da === dort ? "Dort hängt das Netz." : `Das ist so viel wie ${zahl(dort)}, dort hängt das Netz.`;
      return `${wer} landet bei ${zahl(da)}. ${ist}` + trost;
    }
    if (g.art === "zuviel") return `Alle Fliegen gefangen, aber mit ${g.spruenge} Sprüngen. Erlaubt sind ${lage.spruenge}.` + trost;
    if (g.art === "keiner") return "Die Sprungweite ist länger als die Leine." + trost;
    if (g.art === "muede")
      return (
        `Nach ${g.spruenge} Sprüngen ist ${weiten.length > 1 ? wer : "der Floh"} müde. ` +
        `Mehr sind ${weiten.length > 1 ? "für beide zusammen " : ""}nicht erlaubt.${trost}`
      );
    const fliege = zahl(wahl(lage.fliegen[g.fliege]));
    if (g.offen) {
      const [a, b] = [g.davor, g.danach].map((s) => s && zahl(alsForm(s)));
      if (!a) return `Schon der erste Sprung geht bis ${b}. Die Fliege bei ${fliege} sitzt davor.` + trost;
      if (!b) return `Der Floh landet zuletzt bei ${a}. Die Fliege bei ${fliege} sitzt weiter hinten.` + trost;
      return `Der Floh landet bei ${a} und dann bei ${b}. Die Fliege bei ${fliege} sitzt dazwischen.` + trost;
    }
    const luecke = zahl(wahl(R.form(g.abstand)));
    return (
      `${rest} ${wer} landet bei ${zahl(alsForm(g.sprung))}. ` +
      (g.zuweit ? `Das ist ${luecke} zu weit für die Fliege bei ${fliege}.` : `Bis zur Fliege bei ${fliege} fehlt noch ${luecke}.`) +
      trost
    );
  }

  async function gewinne(v) {
    const meine = lauf;
    phase = "ende";
    uebung = false;
    if (!geschafft) ((geschafft = true), r.melde.geschafft?.());
    sz.boegenBlass(0.7);
    await sz.feiere();
    if (meine !== lauf) return;
    const best = R.bestwert(lage),
      saetze = [v.spruenge === best ? `${viele(v.spruenge)}. Weniger geht nicht.` : `${viele(v.spruenge)}. Bestwert: ${best}.`];
    if (weiten.length > 1) {
      const wer = (i) => {
        const l = v.floehe[i].sprung.filter((s) => s.fliege >= 0);
        return `<span class="${ART[i]}">${NAME[i]}</span> fing ${l.length === 1 ? "eine Fliege" : l.length + " Fliegen"}`;
      };
      saetze.push(`${wer(0)}, ${wer(1)}.`);
    }
    const nochmal = { text: "Noch einmal", tu: () => beginne(false) };
    let titel = weiten.length > 1 || lage.fliegen.length > 2 ? "Alle Fliegen gefangen" : "Beide Fliegen gefangen";
    if (level.zufall) {
      const n = (r.lies().leinen ?? 0) + (gezaehlt ? 0 : 1);
      if (!gezaehlt) r.merke({ leinen: n });
      gezaehlt = true;
      saetze.push(`Neue Leinen geschafft: ${n}.`);
    }
    r.ende({
      titel,
      fest: true,
      text: saetze.map((s) => `<p>${s}</p>`).join(""),
      knoepfe: level.zufall
        ? [nochmal, { text: "Neue Leine", haupt: true, tu: () => beginne(true) }]
        : [nochmal, { text: ort.letztes ? "Zur Übersicht" : "Weiter", haupt: true, tu: () => r.melde.weiter?.() }],
    });
  }

  // ---------- Tipps ----------
  /** Woran erkennt man, dass ein Tipp erledigt ist: Es geht um einen anderen Floh oder etwas anderes. Nenner und Zähler gehören zusammen */
  const kennwort = () => ((t) => `${t.art.replace("sprung", "nenner")} ${t.floh ?? ""}`)(rat(lage, weiten));
  /** Stufe 2 oder 3 zu den eingestellten Weiten. Die gemeinten Schilder bekommen einen Rand */
  function stufe(n) {
    let t = null;
    return {
      text() {
        if (phase !== "stellen") {
          t = null;
          return phase === "springt" ? "Gerade wird gesprungen. Öffne den Tipp danach noch einmal."
            : "Alle Fliegen sind gefangen, hier gibt es nichts mehr zu tun.";
        }
        beraten = offen = kennwort();
        t = tipp(lage, weiten, n, (form, eigen) => zahl(eigen ? form : wahl(form)));
        tafel.meine(t.fliegen);
        return t.text;
      },
      ziel: () => (!t?.ziel || phase !== "stellen" ? null
        : t.ziel === "los" ? $("los") : felder[t.floh].querySelector(t.ziel === "nenner" ? ".zeile.n" : ".bruch")),
      zu() {
        offen = null;
        tafel.meine([]);
      },
    };
  }
  // Ist der letzte Tipp erledigt, beginnt der nächste wieder mit dem Blick auf die Lage
  r.hoer($("hilfe"), "click", () => {
    if (!beraten || phase !== "stellen" || kennwort() === beraten) return;
    beraten = null;
    abStufe = 2;
    hilfe(true);
  });

  // ---------- Beginn ----------
  /** vonVorn: Der Rahmen zählt die Stufen nur neu, wenn sich die Liste ändert, darum kommt erst eine leere */
  function hilfe(vonVorn = false) {
    const mehr = [];
    if (versuch >= 3 && weiten.length > 1) mehr.push({ text: "Gruppen zeigen", tu: gruppen });
    if (level.zufall) mehr.push({ text: "Neue Leine", tu: () => beginne(true) });
    mehr.push(...schrift.mehr([...lage.fliegen, ...(lage.spinnen ?? [])]));
    if (vonVorn) r.hilfe({});
    const rat1 = lesbar((schrift.art() === "unecht" && level.tippUnecht) || level.tipp);
    r.hilfe({ tipp: [rat1, stufe(2), stufe(3)].slice(abStufe - 1), erklaerung: fuehre, mehr });
  }
  /** nach drei Fehlversuchen: welche Fliegen fängt Rot, welche Blau (nach der besten Lösung) */
  function gruppen() {
    if (phase !== "stellen") return;
    r.melde.tipp?.();
    raeumeAuf();
    // Rot und Blau so verteilt wie in den Tipps, passend zu den eingestellten Weiten
    R.versuche(lage, planZu(lage, weiten)).floehe.forEach((f, i) => f.sprung.forEach((s) => s.fliege >= 0 && tafel.faerbe(s.fliege, ART[i])));
    sage(() => "So kann es gehen: Rot fängt die roten Zahlen, Blau die blauen.", true);
  }
  const aufgabe = () =>
    level.zufall
      ? `Fangt alle ${lage.fliegen.length} Fliegen mit höchstens ${lage.spruenge} Sprüngen.` +
        (lage.versteckt ? " Sie sitzen noch im Glas." : R.kopf(lage)[1] === "rechts" ? " Blau startet rechts." : "")
      : lesbar(level.text);
  function beginne(neueLage) {
    lauf++;
    w.stopp();
    lass();
    r.karteZu();
    r.ende(null);
    abStufe = 1;
    beraten = null;
    if (neueLage || !lage) {
      if (level.zufall) {
        const x = saat ?? neueSaat();
        saat = null;
        gezaehlt = false;
        lage = R.erzeuge(x, ARTEN[runde++ % ARTEN.length]);
      } else lage = level;
      versuch = 0;
    }
    weiten = R.kopf(lage).map(() => ({ ...R.START }));
    geschafft = false;
    uebung = false;
    beruehrt = true;
    gelaufen = 0;
    const ganz = lage.ende * R.GANZ,
      { fliegen, spinnen } = R.werte(lage),
      // im Glas verrät die Reihenfolge nichts: nach Schreibweise gemischt
      platz = [...lage.fliegen.keys()].sort((a, b) => ((fliegen[a] * 7919) % 101) - ((fliegen[b] * 7919) % 101) || a - b);
    $("feld").classList.toggle("eins", weiten.length === 1);
    $("feld").classList.remove("laeuft");
    $("los").disabled = false;
    felder[1].hidden = weiten.length === 1;
    felder.forEach((f, i) => f.classList.toggle("rechts", R.kopf(lage)[i] === "rechts"));
    weiten.forEach((_, i) => zeigeWeite(i));
    zaehle();
    sage(aufgabe);
    sz.neu({ ende: lage.ende, floehe: R.kopf(lage), fliegen: fliegen.map((x) => x / ganz), spinnen: spinnen.map((x) => x / ganz),
      versteckt: lage.versteckt });
    const texte = schildTexte();
    tafel.neu(
      [
        ...fliegen.map((x, i) => ({ html: texte[i], a: x / ganz, platz: platz.indexOf(i) })),
        ...spinnen.map((x, i) => ({ html: texte[fliegen.length + i], a: x / ganz, spinne: true })),
      ],
      lage.ende,
      lage.versteckt,
    );
    tafel.blass(false);
    hilfe(true);
    phase = "stellen";
    vorschau();
  }

  // ---------- Einführung ----------
  /** Karte oben über der Leine, wo nur Himmel ist */
  r.karteOrt((b, h) => {
    const f = r.frei(),
      breit = Math.min(f.b - 16, Math.max(b, Math.min(560, f.b * 0.5))),
      p = $("pult"),
      k = $("karte"),
      // Nach einem Versuch stehen dort am Handy die Landezahlen: Der Tipp liegt dann über dem Satz, die Weiten bleiben frei
      satz = phase === "stellen" && !neuerung && !r.fuehrt() && p.offsetWidth < 420 && tafel.gelandet();
    k.classList.toggle("flach", satz);
    if (satz) {
      const o = $("blatt").getBoundingClientRect(),
        q = p.getBoundingClientRect();
      k.style.width = q.width + "px"; // erst dann stimmt die Höhe
      // Die Namen Rot und Blau und der Ring um eine Weite bleiben zu sehen
      const oben = (e) => felder[0].querySelector(e).getBoundingClientRect().top - o.top,
        unten = weiten.length > 1 ? oben(".wer") + 5 : oben(".bruch") - 8;
      return { x: q.left - o.left, y: Math.max(6, unten - k.offsetHeight), b: q.width };
    }
    // Am Handy ist über der Leine zu wenig Platz: Die Neuerung liegt dann auf dem Bedienfeld
    if (neuerung && lage && f.y + h > (lage.versteckt ? f.y + 60 : sz.schirm(0, 1.5).y) && p.offsetWidth >= 260) {
      const q = Math.min(p.offsetWidth - 12, b);
      return { x: p.offsetLeft + (p.offsetWidth - q) / 2, y: p.offsetTop + 6, b: q };
    }
    return { x: f.x + (f.b - breit) / 2, y: f.y + 4, b: breit };
  });
  async function fuehre() {
    const meine = lauf,
      drin = () => meine === lauf;
    if (level.id !== "floh-1" || phase !== "stellen" || versuch || gelaufen) {
      await r.fuehre([
        { text: "Jeder Floh springt immer gleich weit, bis zum Ende der Leine. Er fängt jede Fliege, auf der er genau landet.", weiter: "Weiter" },
        { text: "Unten im Bruch steht, in wie viele Teile du ein Ganzes teilst. Oben steht, wie viele dieser Teile der Floh weit springt.",
          weiter: "Weiter", ziel: () => felder[0] },
        { text: "Oben rechts stehen die gefangenen Fliegen und die Sprünge. Sind alle erlaubten Sprünge verbraucht, schläft der Floh ein.",
          weiter: "Los", ziel: () => $("zaehler") },
      ]);
      return;
    }
    uebung = true;
    weiten = [{ ...R.START }];
    zeigeWeite(0);
    vorschau();
    await r.fuehre([
      {
        text: `Der Floh springt immer gleich weit. Jetzt ist seine Weite ${zahl("1/2")}. Drück auf Los und sieh zu.`,
        ziel: () => (phase === "stellen" ? $("los") : null),
        fertig: () => !drin() || (gelaufen > 0 && phase === "stellen"),
      },
      {
        text: `Er hat keine Fliege gefangen. Die erste sitzt bei ${zahl("2/3")}. Stell die Weite darauf ein.`,
        ziel: () => felder[0].querySelector(".bruch"),
        start: () => (uebung = false),
        fertig: () => !drin() || (weiten[0].z === 2 && weiten[0].n === 3),
      },
      {
        text: "Der blasse Bogen zeigt den ersten Sprung, aber nur in diesem Level. Drück wieder auf Los.",
        ziel: () => (phase === "stellen" ? $("los") : null),
        start: () => drin() && vorschau(),
        fertig: () => !drin() || phase !== "stellen",
      },
    ]);
    if (drin()) uebung = false;
  }

  const spiel = {
    starte(neu, wo = {}) {
      level = neu;
      ort = wo;
      lage = null;
      r.karteZu();
      r.titel(level.name, ort.nummer);
      beginne(true);
      const gesehen = r.lies().gesehen ?? [];
      if (ort.erklaeren) void fuehre();
      else if (level.neu && !gesehen.includes(level.id)) {
        r.merke({ gesehen: [...gesehen, level.id] });
        neuerung = true;
        void r.karte(lesbar(level.neu), { knopf: "Alles klar" }).then(() => (neuerung = false));
      }
    },
    beende() {
      lauf++;
      phase = "aus";
      lass();
      w.stopp();
      tafel.leer();
    },
    probe: {
      stand: () => ({ level: level?.id, phase, versuch, gelaufen, weiten: weiten.map(alsForm), spruenge: lage?.spruenge,
        fliegen: lage?.fliegen, spinnen: lage?.spinnen }),
      raffer: (x) => w.raffer(x),
      /** stellt ein, was Tippstufe 3 rät */
      schritt() {
        const t = rat(lage, weiten);
        if (t.art === "nenner" && weiten.length > 1) while (weiten[t.floh].n !== t.w.n) stelle(t.floh, "n", Math.sign(t.w.n - weiten[t.floh].n));
        else if (t.art !== "los") spiel.probe.stelle(...weiten.map((q, i) => alsForm(i === t.floh ? t.w : q)));
      },
      loesungen: () => R.loesungen(lage).map((l) => l.weiten.map(alsForm).join(" ") + " " + l.spruenge),
      stelle(...formen) {
        formen.forEach((f, i) => {
          const [z, n] = f.split("/").map(Number);
          for (let k = 0; k < 40 && weiten[i].n !== n; k++) stelle(i, "n", Math.sign(n - weiten[i].n));
          for (let k = 0; k < 40 && weiten[i].z !== z; k++) stelle(i, "z", Math.sign(z - weiten[i].z));
        });
      },
      saat(x, art = 0) {
        runde = art;
        saat = x;
        beginne(true);
      },
      async loese() {
        r.karteZu();
        spiel.probe.stelle(...R.loesungen(lage)[0].weiten.map(alsForm));
        $("los").click();
        while (phase === "springt") await w.warte(0.05);
        return phase === "ende";
      },
      sz,
      R,
    },
  };
  return spiel;
}
