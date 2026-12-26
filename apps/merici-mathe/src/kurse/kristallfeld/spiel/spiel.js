// Ablauf und Bedienung. Die Regeln stehen in regeln.js, das Bild macht szene.js.
import { bruch, formel, v } from "../../spielwerk/satz.js";
import { neueSaat } from "../../spielwerk/zufall.js";
import { KURVE } from "../../spielwerk/welt.js";
import { KAPITEL } from "./level.js";
import { Y, baueLage, beste, fertig, feuere, knapp, kuerze, neueLage, neuePartie, nochMoeglich, vorrechnen, woran } from "./regeln.js";
import { baueSchilder } from "./schilder.js";
import { gleichung, punkt, rechnung, wert } from "./schrift.js";
import { tipp } from "./tipps.js";

// Farben der Geraden: weder das Blau von b noch das Orange von m
const FARBEN = ["#c9a8ff", "#8fe3c0", "#f3e6cf", "#ff9db4", "#d6e27a"],
  AUF = '<svg viewBox="0 0 24 12" aria-hidden="true"><path d="M5 9.5l7-7 7 7"/></svg>',
  AB = '<svg viewBox="0 0 24 12" aria-hidden="true"><path d="M5 2.5l7 7 7-7"/></svg>',
  mehrzahl = (n, eins, viele) => `${n} ${n === 1 ? eins : viele}`,
  punkte = (n) => mehrzahl(n, "Punkt", "Punkte").replace("-", "−"),
  schuesse = (n) => mehrzahl(n, "Schuss", "Schüsse");
const farbig = (was) => `<span class="farbe-${was}">${v(was)}</span>`,
  mitDen = (n) => (n === 1 ? "dem letzten Schuss" : `den letzten ${n} Schüssen`);
const steller = (was, name) => `<div class="steller ${was}" role="group" aria-label="${name}">
    <button type="button" data-was="${was}" data-um="1" aria-label="${was} größer">${AUF}</button>
    <output id="wert-${was}"></output>
    <button type="button" data-was="${was}" data-um="-1" aria-label="${was} kleiner">${AB}</button>
  </div>`;

export function baueSpiel(r, szene) {
  const { $, klang, melde } = r,
    { w } = szene,
    schilder = baueSchilder(r, szene);
  $("feld").innerHTML = `<div class="gleichung mathe">${v("y")}<span>=</span>
    ${steller("m", "Steigung m")}<span>·</span>
    ${v("x")}${steller("b", "y-Achsenabschnitt b")}</div>
    <button class="haupt" id="feuern" type="button"><span>Feuern</span><small></small></button>`;

  let level = null,
    ort = {},
    lage = null,
    partie = null,
    stufe = 0, // Platz der Steigung in lage.steigungen
    b = 0,
    phase = "zielen", // zielen, schuss, ende
    geschafft = false,
    verloren = false,
    frisch = false, // gerade geschossen: Das Steigungsdreieck zeigt den letzten Schuss, bis etwas verstellt wird
    lehrt = false, // die Einführung erklärt gerade m, dabei steht das Dreieck auch vor dem Schuss da
    pause = null, // die eigene Partie, während die Einführung läuft
    nur = null, // in der Einführung: was gerade erlaubt ist
    lauf = 0,
    tippNr = 0, // zählt Schüsse und Anläufe, mit jedem beginnen die Tipps wieder bei Stufe 1
    offen = false, // Stufe 2 oder 3 liegt gerade auf der Karte
    gezeigt = 0; // Punkte im Zähler, laufen beim Schuss mit

  /** ein Kasten um den Satz: Er steht am Handy mittig in fester Höhe */
  const sag = (html, meldung) => r.satz(html && `<span>${html}</span>`, meldung);
  const z = () => lage.steigungen[stufe],
    m = () => z() / lage.nenner,
    dieselbe = () => partie.schuesse.some((s) => s.z === z() && s.b === b),
    teileDa = () => lage.teile.filter((_, i) => partie.da & (1 << i)),
    doppelt = () => lage.doppelt && partie.uebrig === 1;

  // ---------- Anzeigen ----------
  function zeigeZaehler() {
    const gut = gezeigt >= lage.ziel ? ' class="gut"' : "";
    r.zaehler(`<span${gut}><b>${String(gezeigt).replace("-", "−")}</b> / ${lage.ziel}${szene.schmal() ? "" : " Punkte"}</span>`);
  }
  /** Das Dreieck geht von (0 | b) waagerecht, dann senkrecht bis zur Geraden, nach links nur, wenn es rechts nicht auf die Tafel passt */
  function dreieckMasse() {
    const q = kuerze(z(), lage.nenner),
      seite = Math.abs(b + q.z) <= Y + 0.4 ? 1 : -1;
    return { rechts: seite * q.n, hoch: seite * q.z };
  }
  function zeigeWerte() {
    const q = kuerze(z(), lage.nenner),
      an = phase === "zielen" && (frisch || lehrt),
      zeigt = !lage.blind || frisch,
      d = dreieckMasse();
    // Vorzeichen und Zahl in festen Spalten, damit beim Verstellen nichts springt
    $("wert-m").innerHTML = `<span>${q.z < 0 ? "−" : ""}</span><span>${wert({ z: Math.abs(q.z), n: q.n })}</span>`;
    $("wert-b").innerHTML = `<span>${b < 0 ? "−" : "+"}</span><span>${Math.abs(b)}</span>`;
    for (const t of $("feld").querySelectorAll("[data-was]")) t.setAttribute("aria-disabled", String(!geht(t.dataset.was, +t.dataset.um)));
    szene.ziel.b = b;
    szene.ziel.m = zeigt || phase !== "zielen" ? m() : 0;
    szene.zeigeRichtung(phase === "zielen" && zeigt && !an);
    szene.zeigeDreieck({ b, ...d, an });
    if (phase === "zielen") {
      const minus = (n) => String(n).replace("-", "−");
      schilder.kanone({ b, bText: minus(b), dreieck: an && d.hoch ? { ...d, nach: minus(d.rechts), auf: minus(d.hoch) } : null, da: teileDa() });
    } else schilder.ohneKanone();
    const f = $("feuern");
    f.setAttribute("aria-disabled", String(phase !== "zielen" || dieselbe() || !darf("feuern")));
    f.lastChild.textContent = doppelt() ? "zählt doppelt" : partie.uebrig === 1 ? "letzter Schuss" : `noch ${schuesse(partie.uebrig)}`;
  }
  const aufgabe = () => `Hol mindestens ${punkte(lage.ziel)} mit ${partie.uebrig === 1 ? "einem Schuss" : partie.uebrig + " Schüssen"}.`,
    rest = () =>
      partie.punkte >= lage.ziel
        ? `Ziel erreicht. Du hast noch ${schuesse(partie.uebrig)}.`
        : verloren
          ? `Du hast noch ${schuesse(partie.uebrig)}.`
          : `Noch ${punkte(lage.ziel - partie.punkte)} mit ${partie.uebrig === 1 ? "einem Schuss" : partie.uebrig + " Schüssen"}.`;

  // ---------- Einstellen ----------
  const darf = (was) => !nur || nur.includes(was);
  function geht(was, um) {
    if (phase !== "zielen" || !darf(was)) return false;
    return was === "m" ? !!(lage.steigungen[stufe + um] !== undefined) : Math.abs(b + um) <= Y;
  }
  function verstelle(was, um) {
    if (phase !== "zielen") return;
    if (!geht(was, um)) return klang.ton(130, { dauer: 0.08, staerke: 0.06, bis: 100 });
    if (was === "m") {
      stufe += um;
      klang.ton(420 * 2 ** (m() / 5), { dauer: 0.06, staerke: 0.05, art: "triangle" });
    } else {
      b += um;
      klang.ton(220 + 22 * b, { dauer: 0.08, staerke: 0.09, art: "triangle" });
    }
    frisch = false;
    szene.zeigeAbstand();
    schilder.daneben();
    if (partie.schuesse.length) sag(rest());
    zeigeWerte();
  }
  for (const t of $("feld").querySelectorAll("[data-was]")) {
    let uhr = 0;
    const tu = () => verstelle(t.dataset.was, +t.dataset.um),
      halte = (ms) => (uhr = setTimeout(() => (tu(), halte(120)), ms));
    r.hoer(t, "pointerdown", (e) => {
      clearTimeout(uhr);
      if (e.button) return;
      tu();
      halte(450);
    });
    for (const art of ["pointerup", "pointercancel", "pointerleave", "lostpointercapture"]) r.hoer(t, art, () => clearTimeout(uhr));
    r.hoer(t, "click", (e) => e.detail === 0 && tu()); // Tastatur
  }
  r.hoer(window, "blur", () =>
    $("feld")
      .querySelectorAll("[data-was]")
      .forEach((t) => t.dispatchEvent(new Event("pointercancel"))),
  );
  r.hoer(window, "keydown", (e) => {
    const t = { ArrowUp: ["b", 1], ArrowDown: ["b", -1], ArrowRight: ["m", 1], ArrowLeft: ["m", -1] }[e.key];
    if (t && phase === "zielen") (e.preventDefault(), verstelle(...t));
    else if (e.key === "Enter" && !e.repeat && phase === "zielen" && !r.wurzel.activeElement) schiess();
  });

  // Auf der Tafel: Kanone an der y-Achse ziehen oder antippen, Dinge antippen
  let zieht = false;
  const zurHoehe = (y) => {
    const n = Math.max(-Y, Math.min(Y, Math.round(y)));
    if (n !== b && darf("b")) verstelle("b", n - b);
  };
  r.hoer($("bild"), "pointerdown", (e) => {
    const p = lage && szene.tafel(e);
    if (!p) return;
    const t = teileDa().find((q) => Math.hypot(q.x - p[0], q.y - p[1]) < Math.max(0.5, 20 / szene.einheit()));
    if (Math.abs(p[0]) < 0.6 && phase === "zielen") {
      zieht = true;
      $("bild").setPointerCapture(e.pointerId);
      return zurHoehe(p[1]);
    }
    szene.zeigeLot(t);
    if (!t || phase !== "zielen") return;
    klang.tipp();
    if (t.art === "bombe") sag("Bombe: Triffst du sie, zerspringt alles in ihrem Rahmen mit.");
    if (t.art === "mine") sag("Minenstein: Trifft ihn der Strahl, kostet das 10 Punkte.");
  });
  r.hoer($("bild"), "pointermove", (e) => {
    const p = zieht && szene.tafel(e);
    if (p) zurHoehe(p[1]);
  });
  for (const art of ["pointerup", "pointercancel"]) r.hoer($("bild"), art, () => (zieht = false));

  // ---------- Schuss ----------
  r.hoer($("feuern"), "click", () => schiess());
  async function schiess() {
    if (phase !== "zielen" || !darf("feuern")) return;
    if (dieselbe()) return sag("Diese Gerade hast du schon geschossen. Ändere erst m oder b.");
    const meine = lauf,
      nr = partie.schuesse.length,
      steigung = m(),
      hoehe = b,
      { partie: neu, schuss } = feuere(partie, z(), b),
      takt = nr ? 0.15 : 0.24;
    if (offen) r.karteZu(); // der Tipp galt für den Stand davor
    partie = neu;
    phase = "schuss";
    szene.zeigeLot();
    szene.markiere([]);
    szene.zeigeAbstand();
    schilder.daneben();
    sag("");
    zeigeWerte();
    klang.ton(90, { dauer: 0.2, staerke: 0.12, art: "sawtooth", bis: 620 });
    await w.lauf(lage.blind ? 0.32 : 0.18, (k) => szene.lade(k));
    if (meine !== lauf) return;
    klang.ton(1400, { dauer: 0.4, staerke: 0.12, art: "sawtooth", bis: 80 });
    klang.rausch({ dauer: 0.35, staerke: 0.16, von: 6000, bis: 400, art: "lowpass" });
    await w.lauf(0.12, (k) => szene.zeigeStrahl(steigung, hoehe, k, 1), KURVE.gerade);
    let gesprengt = false;
    for (const e of schuss.ereignisse) {
      const t = lage.teile[e.i];
      if (e.von !== undefined && !gesprengt) {
        gesprengt = true;
        for (const g of schuss.ereignisse) if (g.art === "bombe") szene.bombe(g.i);
        klang.wumms();
        await w.warte(0.22);
      }
      if (e.art === "kristall") {
        szene.zerspringe(e.i, e.n);
        klang.fang(e.n - 1);
      } else if (e.art === "mine") {
        if (e.von === undefined) (szene.mine(e.i), klang.wumms(), szene.freue(-1));
        else szene.raeume(e.i);
      } else continue;
      if (e.punkte) schilder.plus((e.punkte < 0 ? "−" : "+") + Math.abs(e.punkte), t.x, t.y, e.n, e.punkte < 0);
      gezeigt += e.punkte;
      zeigeZaehler();
      await w.warte(takt);
      if (meine !== lauf) return;
    }
    if (!gesprengt)
      for (const g of schuss.ereignisse)
        if (g.art === "bombe") {
          szene.bombe(g.i);
          klang.wumms();
          await w.warte(0.2);
        }
    gezeigt = partie.punkte;
    zeigeZaehler();
    if (schuss.kristalle >= 3) szene.freue(1);
    else if (schuss.punkte <= 0) (szene.freue(-1), klang.schade());
    await w.lauf(0.22, (k) => (szene.zeigeStrahl(steigung, hoehe, 1, 1 - k), szene.lade(1 - k)));
    if (meine !== lauf) return;
    zeichneSpur(partie.schuesse.length - 1);
    sag(urteil(partie.schuesse.at(-1), neu.da), true);
    await w.warte(schuss.kristalle > 1 ? 0.55 : 0.2);
    if (meine !== lauf) return;
    schilder.ohnePlus();
    weiter();
  }
  /** Was der Schuss gebracht hat, bei einem Fehlschuss auch, woran es lag */
  function urteil(s, nachher) {
    const nah = s.kristalle < 2 && !s.bomben ? knapp(lage, nachher, s.z, s.b) : null;
    let text = s.kristalle || s.minen ? rechnung(s) : s.bomben ? "Nur die Bombe getroffen, 0 Punkte" : "Kein Kristall getroffen";
    text += ".";
    if (s.minen) text += s.minen === 1 ? " Der Minenstein kostet 10 Punkte." : ` Die ${s.minen} Minensteine kosten ${10 * s.minen} Punkte.`;
    if (nah) {
      const t = lage.teile[nah.i],
        d = wert(kuerze(Math.round(Math.abs(nah.d) * lage.nenner), lage.nenner));
      text += ` Bei ${punkt(t.x, t.y)} liegt die Gerade um ${formel(d)} zu ${nah.d > 0 ? "hoch" : "tief"}.`;
      szene.zeigeAbstand(t.x, t.y, t.y + nah.d);
      schilder.daneben(d, t.x, t.y + nah.d / 2, teileDa());
    }
    return text;
  }
  function zeichneSpur(i) {
    const s = partie.schuesse[i],
      d = dreieckMasse(); // beim neuesten Schuss steht noch das Dreieck da, das Schild macht ihm Platz
    const besetzt =
      i === partie.schuesse.length - 1 ? [d.rechts / 2, b + d.hoch / 2, Math.abs(d.rechts) / 2 + 0.7, Math.abs(d.hoch) / 2 + 0.5, 1] : null;
    szene.spur(s.z / lage.nenner, s.b, FARBEN[i % FARBEN.length]);
    schilder.spur(gleichung(s.z, lage.nenner, s.b), FARBEN[i % FARBEN.length], s.z / lage.nenner, s.b, teileDa(), besetzt);
  }

  // ---------- Wie es weitergeht ----------
  function weiter() {
    const aus = fertig(partie);
    if (partie.punkte >= lage.ziel && !geschafft && !verloren) {
      geschafft = true;
      melde.geschafft?.();
      klang.jubel();
      szene.freue(1, 4);
      merkeBesten();
      return aus ? gewonnen() : zwischenstand();
    }
    if (aus) return geschafft ? gewonnen() : verliert();
    // Reicht es nicht mehr, sagt das Spiel es sofort. Zu Ende schießen darf man trotzdem
    if (!geschafft && !verloren) {
      const drin = nochMoeglich(partie);
      if (partie.punkte + drin < lage.ziel) return verliert(drin);
    }
    phase = "zielen";
    frisch = true;
    tippNr++;
    hilfe();
    zeigeWerte();
  }
  function schluss(e) {
    phase = "ende";
    zeigeWerte();
    r.ende({ ...e, fest: true });
  }
  const nochmal = (haupt) => ({ text: "Noch einmal", haupt, tu: () => beginne() }),
    zuEnde = () => ({ text: "Zu Ende schießen", tu: () => (r.ende(null), (phase = "zielen"), tippNr++, hilfe(), zeigeWerte(), sag(rest())) }),
    vorwaerts = () =>
      level.zufall
        ? { text: "Neue Lage", haupt: true, tu: () => (neuesFeld(), beginne()) }
        : { text: ort.letztes ? "Zur Übersicht" : "Weiter", haupt: true, tu: () => melde.weiter?.() };
  const bestwert = () => (lage.best ??= beste(lage).punkte);
  function merkeBesten() {
    if (level.zufall) return;
    const alt = r.lies().rekord ?? {};
    if (partie.punkte > (alt[level.id] ?? 0)) r.merke({ rekord: { ...alt, [level.id]: partie.punkte } });
  }
  function zwischenstand() {
    schluss({
      titel: `Geschafft, ${punkte(partie.punkte)}`,
      text: `Du hast noch ${schuesse(partie.uebrig)}. Auf diesem Feld sind höchstens ${punkte(bestwert())} möglich.`,
      knoepfe: [zuEnde(), vorwaerts()],
    });
  }
  function gewonnen() {
    merkeBesten();
    const rekord = r.lies().rekord?.[level.id] ?? 0,
      voll = partie.punkte >= bestwert();
    schluss({
      titel: `${partie.punkte >= lage.ziel ? "Geschafft" : "Am Ende"}, ${punkte(partie.punkte)}`,
      text: voll
        ? "Mehr ist auf diesem Feld nicht möglich."
        : `Bestwert: ${bestwert()} Punkte.${rekord > partie.punkte ? ` Dein Rekord: ${rekord} Punkte.` : ""}`,
      knoepfe: [nochmal(), vorwaerts()],
    });
  }
  function verliert(drin) {
    const zuerst = !verloren;
    verloren = true;
    if (zuerst) (melde.versuch?.(), szene.freue(-1, 3), klang.schade());
    const frueh = drin !== undefined;
    schluss({
      titel: `${punkte(partie.punkte)} von ${lage.ziel}`,
      text: frueh ? `Mit ${mitDen(partie.uebrig)} sind höchstens noch ${punkte(drin)} drin. Das reicht nicht. ${grund()}` : grund(),
      knoepfe: [frueh ? zuEnde() : level.zufall ? { text: "Neue Lage", tu: () => (neuesFeld(), beginne()) } : null, nochmal(true)].filter(Boolean),
    });
  }
  /** Woran es lag, mit Zahlen und ohne die Lösung */
  function grund() {
    const g = woran(partie),
      kristalle = (n) => mehrzahl(n, "Kristall", "Kristalle");
    switch (g.art) {
      case "leer":
        if (g.zahl === partie.schuesse.length) return g.zahl === 1 ? "Der Schuss traf keinen Kristall." : "Kein Schuss traf einen Kristall.";
        return g.zahl === 1 ? "Ein Schuss traf keinen Kristall." : `${["Zwei", "Drei", "Vier"][g.zahl - 2]} Schüsse trafen keinen Kristall.`;
      case "laenge":
        return `Dein bester Schuss traf ${kristalle(g.meiste)}, <span class="eng">möglich sind ${g.zahl}</span>${g.nurBombe ? ", wenn du die Bombe triffst" : ""}.`;
      case "mine":
        return g.zahl === 1 ? "Der Minenstein hat dich 10 Punkte gekostet." : `${g.zahl} Minensteine haben dich ${10 * g.zahl} Punkte gekostet.`;
      case "schnitt":
        return `Schuss ${g.dann + 1} ging durch ${punkt(lage.teile[g.i].x, lage.teile[g.i].y)}. Diesen Kristall hatte Schuss ${g.zuerst + 1} schon geholt.`;
      case "doppelt":
        return `Dein letzter Schuss zählte doppelt, traf aber nur ${kristalle(g.kristalle)}. Schuss ${g.nr + 1} traf ${g.meiste}.`;
      default:
        return `Schuss ${g.nr + 1} brachte nur ${punkte(g.punkte)}.`;
    }
  }

  // ---------- Beginn ----------
  /** Alles so zeichnen, wie es in partie steht */
  function zeichne() {
    schilder.leere();
    szene.leereSpuren();
    szene.markiere([]);
    szene.zeigeStrahl(0, 0, 0, 0);
    szene.lade(0);
    szene.zeigeAbstand();
    szene.zeigeLot();
    szene.setzeFeld(lage.teile);
    lage.teile.forEach((_, i) => partie.da & (1 << i) || szene.nimm(i));
    partie.schuesse.forEach((_, i) => zeichneSpur(i));
    gezeigt = partie.punkte;
    zeigeZaehler();
    zeigeWerte();
  }
  function neuesFeld() {
    lage = level.zufall ? neueLage(neueSaat()) : { ...baueLage(level), best: level.best };
  }
  /** Dieselbe Lage von vorn */
  function beginne() {
    lauf++;
    w.stopp();
    partie = neuePartie(lage);
    stufe = lage.steigungen.indexOf((level.m ?? 1) * lage.nenner);
    b = 0;
    phase = "zielen";
    geschafft = verloren = zieht = frisch = lehrt = false;
    nur = null;
    tippNr++;
    if (offen) r.karteZu();
    hilfe();
    void denkVor();
    r.ende(null);
    szene.leereZug();
    zeichne();
    sag(aufgabe());
  }
  const tippStufe = (n) => ({
    text() {
      szene.markiere([]);
      offen = true;
      if (phase === "ende") return "Dieses Feld ist zu Ende gespielt. Auf dem nächsten hilft dir der Tipp wieder.";
      if (phase !== "zielen") return "Gerade fliegt der Strahl. Öffne den Tipp danach noch einmal.";
      const t = tipp(partie, n);
      szene.markiere(t.zeig);
      return t.text;
    },
    zu() {
      offen = false;
      szene.markiere([]);
    },
  });
  /** Rechnet die Schussfolgen für den Tipp in kurzen Stücken zwischen den Bildern vor */
  async function denkVor() {
    const meine = lage,
      schritte = vorrechnen(lage);
    for (let da = false; !da && meine === lage && r.wurzel.host?.isConnected; ) {
      await new Promise((o) => setTimeout(o, 4));
      for (const t = performance.now(); !da && performance.now() - t < 10; ) da = schritte.next().done;
    }
  }
  function hilfe() {
    const { neu } = level;
    r.hilfe({
      tipp: [level.tipp + " ".repeat(tippNr % 2), tippStufe(2), tippStufe(3)], // am geänderten Text merkt der Rahmen den neuen Anfang
      erklaerung: () => void einfuehrung(true),
      mehr: [...(neu ? [{ text: "Neu in diesem Level", tu: () => void r.karte(neu) }] : []), { text: "Neustart", tu: neustart }],
    });
  }
  function neustart() {
    r.karteZu();
    if (pause) ({ level, lage } = pause);
    pause = null;
    beginne();
  }
  function starte(neues, neuerOrt = {}) {
    r.karteZu();
    pause = null;
    level = neues;
    ort = neuerOrt;
    const kapitel = KAPITEL.findIndex((k) => k.level.some((l) => l.id === level.id));
    szene.welt(Math.max(0, kapitel));
    r.titel(level.name, ort.nummer);
    neuesFeld();
    beginne();
    if (ort.erklaeren) return void einfuehrung(false);
    const gesehen = r.lies().neu ?? [];
    if (level.neu && !gesehen.includes(level.id)) {
      r.merke({ neu: [...gesehen, level.id] });
      void r.karte(level.neu);
    }
  }

  // ---------- Einführung: der erste Schuss auf dem ersten Feld ----------
  /** zurueck: mitten aus einer anderen Partie geöffnet, danach geht es dort weiter */
  async function einfuehrung(zurueck) {
    r.karteZu();
    if (zurueck) {
      pause ??= { level, lage, partie, stufe, b, phase, geschafft, verloren };
      level = KAPITEL[0].level[0];
      neuesFeld();
      beginne();
    }
    const meine = lauf,
      reihe = lage.teile.filter((t) => t.y === 3),
      taste = (was) => $("feld").querySelector(`.steller.${was}`),
      setze = (erlaubt, marken = []) => {
        nur = erlaubt;
        szene.markiere(marken);
        if (phase === "zielen") zeigeWerte();
      };
    await r.fuehre([
      {
        text: `${farbig("b")} ist die Höhe der Kanone auf der <span class="eng">y-Achse</span>. Fahr zu den drei Kristallen hoch.`,
        ziel: () => taste("b"),
        start: () => setze(["b"], reihe),
        fertig: () => b === 3,
      },
      {
        text: "Der Strahl fliegt nach links und nach rechts, bis zum Rand. Feuere.",
        ziel: () => $("feuern"),
        start: () => setze(["feuern"], reihe),
        fertig: () => partie.schuesse.length > 0 && phase === "zielen",
      },
      {
        text: `Jeder weitere Kristall im selben Schuss zählt doppelt so viel wie der vorige:<br>${formel("1 + 2 + 4 = 7")} Punkte`,
        ziel: () => $("zaehler"),
        start: () => setze([]),
        weiter: "Weiter",
      },
      {
        text: `${farbig("m")} ist die Steigung: 1 nach rechts und ${farbig("m")} nach oben. Stell sie ein.`,
        ziel: () => taste("m"),
        start: () => ((lehrt = true), setze(["m"])),
        fertig: () => z() !== 0,
      },
      {
        text: `Vor dem Schuss siehst du das Dreieck ab jetzt nicht mehr. Such lange Reihen und hol zusammen ${lage.ziel} Punkte.`,
        start: () => setze([]),
        weiter: zurueck ? "Zurück ins Spiel" : "Los",
      },
    ]);
    if (meine !== lauf) return;
    nur = null;
    lehrt = false;
    szene.markiere([]);
    if (!zurueck) return phase === "zielen" ? zeigeWerte() : undefined;
    lauf++;
    w.stopp();
    ({ level, lage, partie, stufe, b, phase, geschafft, verloren } = pause);
    pause = null;
    szene.leereZug();
    zeichne();
    if (phase === "ende") return weiterNach();
    sag(partie.schuesse.length ? rest() : aufgabe());
    if (phase === "schuss") weiter(); // mitten im Schuss geöffnet: Er ist gezählt, aber noch nicht ausgewertet
  }
  /** Nach der Einführung dorthin zurück, wo die Partie stand */
  function weiterNach() {
    if (geschafft) return fertig(partie) ? gewonnen() : zwischenstand();
    return verliert(fertig(partie) ? undefined : nochMoeglich(partie));
  }

  // Die Karte liegt dort, wo sonst der Satz steht, so bleiben Tafel und Gleichung frei
  r.karteOrt(() => {
    const k = $("karte"),
      rand = 10,
      o = $("blatt").getBoundingClientRect(),
      kasten = (id) => $(id).getBoundingClientRect(),
      pult = kasten("pult"),
      feld = kasten("feld"),
      hoch = (b) => ((k.style.width = b + "px"), k.offsetHeight),
      f = r.frei();
    if (!$("ende").hidden) {
      const b = Math.min(f.b - 2 * rand, 480);
      return { x: rand, y: f.y + f.h - hoch(b) - rand, b };
    }
    if (f.b < o.width * 0.9) return { x: pult.left - o.left, y: Math.max(pult.top - o.top, feld.top - o.top - hoch(pult.width) - 4), b: pult.width };
    // breit: links neben der Gleichung, hochkant: unter der Tafel über der Gleichung
    const neben = feld.left - o.left - 2 * rand > 360,
      b = Math.min(neben ? feld.left - o.left - 2.4 * rand : o.width - 2 * rand, 540),
      unten = neben ? pult.bottom : feld.top - 6;
    return { x: neben ? rand : (o.width - b) / 2, y: unten - o.top - hoch(b), b };
  });
  r.beiMass(() => {
    if (!lage) return;
    zeigeZaehler();
    schilder.ordne(teileDa());
    zeigeWerte();
  });

  // ---------- Nur für Prüfungen ----------
  const probe = {
    stand: () => ({
      ...{
        level: level.id,
        phase,
        punkte: partie.punkte,
        ziel: lage.ziel,
        uebrig: partie.uebrig,
        m: m(),
        b,
        geschafft,
        verloren,
        fuehrt: r.fuehrt(),
      },
      ...{ da: teileDa().length, gezeigt, best: lage.best, ende: !$("ende").hidden },
    }),
    raffer: (x) => w.raffer(x),
    loesung: () => beste(lage, partie.da, partie.uebrig).folge.map((g) => ({ ...g, m: g.z / lage.nenner })),
    stelle(steigung, hoehe) {
      const ziel = lage.steigungen.findIndex((q) => Math.abs(q / lage.nenner - steigung) < 1e-9);
      while (stufe !== ziel) verstelle("m", Math.sign(ziel - stufe));
      while (b !== hoehe) verstelle("b", Math.sign(hoehe - b));
    },
    schiess,
    ort: (x, y) => szene.schirm(x, y),
    async loese() {
      r.karteZu();
      while (!geschafft && phase !== "ende") {
        const [g] = probe.loesung(),
          steigung = g.b > Y ? 0 : g.m;
        probe.stelle(steigung, g.b > Y ? Y : g.b);
        await schiess();
      }
    },
  };
  return { starte, beende: () => lauf++, probe };
}
