// Ablauf und Bedienung: Rad einstellen, rollen lassen, Spur lesen, nächster Lauf, Ergebnis.
import { bruch, formel, mit, op, v } from "../../spielwerk/satz.js";
import { neueSaat } from "../../spielwerk/zufall.js";
import { PLAENE } from "./level.js";
import * as R from "./regeln.js";
import { baueScheibe } from "./scheibe.js";
import { baueSchilder } from "./schilder.js";
import { FARBEN } from "./szene.js";
import { aussichtslos, laeufe, laeufen, LAENGSTER, nachLauf, tippStufen, verloren } from "./worte.js";

const bild = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`,
  KLEINER = bild("M14.5 5.5L8 12l6.5 6.5"),
  GROESSER = bild("M9.5 5.5l6.5 6.5-6.5 6.5"),
  KREUZ = bild("M7 7l10 10M17 7L7 17"),
  NEU = bild("M19 12a7 7 0 1 1-2.2-5.100M19 4v4h-4"),
  TROPFEN = "M12 3C8.5 8 6 11.5 6 15a6 6 0 0 0 12 0c0-3.5-2.5-7-6-12z",
  css = (n) => "#" + FARBEN[n].toString(16).padStart(6, "0"),
  komma = (x, n) => x.toFixed(n).replace(".", ","),
  START_R = 0.5;
/** Startwert, mit dem noch kein Stein getroffen wird */
const startRad = (lage) =>
  lage.rad ?? lage.start
    ?? [START_R, 1, 1.5, 2, ...R.RADIEN].find((r) => !R.drucke({ r, winkel: [0] }).some((p) => lage.steine.some((s) => R.trifftStein(p.x,
    s)))) ?? START_R;

/** Variablen in Leveltexten (reiner Text) setzen */
const gesetzt = (t) => t.replace(/(^|[ (])([rUbα])(?=[ .,)]|$)/g, (_, a, x) => a + v(x)).replace(/2 · π( · )?/g, (_,
  m) => `2${op("·")}<span class="mathe">π</span>${m ? op("·") : ""}`);

export function baueSpiel(r, sz) {
  const { $ } = r,
    { w } = sz,
    tafel = baueSchilder(r, sz);
  $("satz").dataset.platz = LAENGSTER;
  const sag = (html, meldung) => r.satz(`<span>${html}</span>`, meldung);
  let level = null,
    ort = {},
    lage = null,
    stand = null,
    e = { r: START_R, winkel: [0] }, // Einstellung
    phase = "aus",
    lauf = 0, // veraltete Abläufe erkennen das an ihrer Nummer
    bereit = Promise.resolve(), // Rad wieder am Start, Regen vorbei
    geschafft = false,
    uebung = false, // Einführung: der erste Lauf zählt nicht
    gerollt = new Set(), // Bauweisen, deren Ergebnisse schon bekannt sind
    versuche = 0,
    rollte = 0, // Läufe seit Öffnen des Levels
    grau = [], // wer beim nächsten Regen die Farbe verliert
    karteHoch = false, // Handy hochkant: Diese Karte darf den Plan verdecken, dafür bleibt das Rad frei
    saat = null;

  // ---------- Bedienfeld ----------
  const steller = (was, name) =>
      `<span class="steller" data-was="${was}" role="group" aria-label="${name}">` +
      `<button type="button" class="dreh" data-um="-1" aria-label="${name} kleiner">${KLEINER}</button>` +
      `<output></output><button type="button" class="dreh" data-um="1" aria-label="${name} größer">${GROESSER}</button></span>`,
    erg = (art) => `<span class="erg ${art}">${op("=")}<b></b></span>`,
    zeileB = (i) =>
      `<div class="formel b" data-i="${i}"><span class="name">${v("b")}<sub></sub></span>${op("=")}` +
      `<span class="winkel">${steller("w" + i,
        "Winkel")}</span><span class="lang">${op("·")}2${op("·")}${v("π")}${op("·")}<span class="rwert"></span></span>` +
      `<span class="kurz">${op("·")}${v("U")}</span>${erg("b")}` +
      `<button type="button" class="weg" aria-label="Klecks 2 entfernen">${KREUZ}</button></div>`;
  $("feld").innerHTML =
    `<div id="scheibe"></div><div id="formeln">` +
    `<div class="formel u"><span class="name">${v("U")}</span>${op("=")}2${op("·")}${v("π")}${op("·")}${steller("r",
      "Radius")}<span class="fest"></span>${erg("u")}</div>` +
    zeileB(0) +
    `<div class="zweite">${zeileB(1)}<button type="button" id="dazu" class="taste">Zweiter Klecks</button></div></div>` +
    `<div id="knoepfe"><button id="neu" class="taste" type="button" aria-label="Neu beginnen">${NEU}<span>Neu beginnen</span></button>` +
    `<button id="los" class="haupt" type="button">Los</button></div>`;
  const F = $("feld"),
    f = (s) => F.querySelector(s),
    alle = (s) => [...F.querySelectorAll(s)],
    scheibe = baueScheibe(r, $("scheibe"), (i, winkel) => stelle("w" + i, winkel));

  const farbe = () => Math.min(stand.lauf, 3),
    schluesselB = (i) => e.r + "/" + e.winkel[i];
  function zeige(an) {
    f('[data-was="r"] output').innerHTML = mit(komma(e.r, 1), "m");
    f(".fest").innerHTML = mit(komma(e.r, 1), "m");
    alle(".rwert").forEach((x) => (x.innerHTML = mit(komma(e.r, 1), "m")));
    e.winkel.forEach((x, i) => (f(`[data-was="w${i}"] output`).innerHTML = bruch(x + "°", "360°")));
    const zwei = e.winkel.length > 1;
    f('.formel.b[data-i="0"] sub').textContent = zwei ? "1" : "";
    f('.formel.b[data-i="1"] sub').textContent = "2";
    f('.formel.b[data-i="1"]').hidden = !zwei;
    $("dazu").hidden = zwei;
    const offen = '<i class="offen">?</i>';
    f(".erg.u b").innerHTML = gerollt.has("r" + e.r) ? mit(komma(R.umfang(e.r), 2), "m") : offen;
    e.winkel.forEach((_, i) => (f(`[data-i="${i}"] .erg.b b`).innerHTML = gerollt.has(schluesselB(i)) ? mit(komma(R.bogen(e.r, e.winkel[i]), 2),
      "m") : offen));
    const k = alle('[data-was="r"] .dreh');
    k[0].disabled = e.r <= R.R_MIN;
    k[1].disabled = e.r >= R.R_MAX;
    scheibe.zeige(e.winkel, css(farbe()), an);
    if (phase === "stellen" || phase === "aus") sz.stellRad(e.r, e.winkel, farbe());
  }
  /** neu = Wert, oder um = Schritte */
  function stelle(was, neu, um) {
    if (phase !== "stellen") return false;
    if (was === "r") {
      const x = Math.round(Math.max(R.R_MIN, Math.min(R.R_MAX, um ? e.r + um * R.R_SCHRITT : neu)) * 10) / 10;
      if (x === e.r) return false;
      e = { ...e, r: x };
      r.klang.ton(560 - x * 130, { dauer: 0.07, staerke: 0.07, art: "triangle" });
    } else {
      const i = Number(was[1]),
        dreh = (x) => (((x + (um ?? 0) * R.W_SCHRITT) % 360) + 360) % 360;
      let x = um ? dreh(e.winkel[i]) : neu;
      while (um && e.winkel.some((y, j) => j !== i && R.abstand(x, y) < R.W_LUECKE)) x = dreh(x);
      if (x === e.winkel[i]) return false;
      e = { ...e, winkel: e.winkel.map((y, j) => (j === i ? x : y)) };
      r.klang.ton(420 + x * 0.6, { dauer: 0.05, staerke: 0.05, art: "triangle" });
    }
    tafel.ohneMarken();
    zeige(was === "r" ? undefined : Number(was[1]));
    return true;
  }
  let halt = 0;
  const lass = () => clearTimeout(halt);
  for (const k of alle(".dreh")) {
    const tu = () => stelle(k.closest(".steller").dataset.was, null, Number(k.dataset.um));
    r.hoer(k, "pointerdown", (ev) => {
      if ((ev.button ?? 0) > 0) return;
      lass();
      tu();
      const weiter = () => (tu() ? (halt = setTimeout(weiter, 90)) : 0);
      halt = setTimeout(weiter, 420);
    });
    for (const art of ["pointerup", "pointercancel", "pointerleave"]) r.hoer(k, art, lass);
    r.hoer(k, "click", (ev) => ev.detail === 0 && tu()); // Tastatur
  }
  // auf dem Wert ziehen
  for (const o of alle(".steller output")) {
    let von = null;
    r.hoer(o, "pointerdown", (ev) => {
      von = ev.clientX - ev.clientY;
      o.setPointerCapture(ev.pointerId);
    });
    r.hoer(o, "pointermove", (ev) => {
      if (von === null) return;
      const d = Math.trunc((ev.clientX - ev.clientY - von) / 14);
      if (!d) return;
      von += d * 14;
      stelle(o.closest(".steller").dataset.was, null, d);
    });
    for (const art of ["pointerup", "pointercancel"]) r.hoer(o, art, () => (von = null));
  }
  const klecksWeg = () => {
    if (phase !== "stellen") return;
    e = { ...e, winkel: [e.winkel[0]] };
    r.klang.tipp();
    tafel.ohneMarken();
    zeige(0);
  };
  r.hoer($("dazu"), "click", () => {
    if (phase !== "stellen") return;
    e = { ...e, winkel: [e.winkel[0], (e.winkel[0] + 180) % 360] };
    r.klang.tipp();
    tafel.ohneMarken();
    zeige(1);
  });
  r.hoer(f('[data-i="1"] .weg'), "click", klecksWeg);
  r.hoer($("los"), "click", () => void rolle());
  r.hoer($("neu"), "click", () => phase === "stellen" && beginne(false));

  // Tippen auf die Straße: schneller. Ziehen: Ausschnitt verschieben, wenn die Kamera mitfährt
  let zugX = null;
  r.hoer($("bild"), "pointerdown", (ev) => {
    if (phase === "rollt") return sz.eile(3.5);
    zugX = ev.clientX;
  });
  r.hoer($("bild"), "pointermove", (ev) => {
    if (zugX === null || !ev.buttons) return;
    sz.ziehe(ev.clientX - zugX);
    zugX = ev.clientX;
  });
  for (const art of ["pointerup", "pointercancel", "pointerleave"]) r.hoer($("bild"), art, () => (zugX = null));

  // ---------- Anzeige ----------
  const offen = () => lage.steine.filter((_, i) => !R.fertig(lage, stand, i)).length;
  function zaehle(zwischen = 0) {
    const n = lage.steine.length,
      da = n - offen() + zwischen;
    const tropfen = Array.from(
      { length: lage.laeufe },
      (_, i) => `<svg viewBox="0 0 24 24" class="${i < stand.lauf ? "leer"
        : ""}" style="--c:${css(i)}" aria-hidden="true"><path d="${TROPFEN}"/></svg>`,
    ).join("");
    r.zaehler(
      `<span class="stand" aria-label="${da} von ${n} Steinen gefärbt"><i class="stein"></i>${da}<small></small>${n}</span>` +
        `<span class="eimer" aria-label="noch ${laeufe(lage.laeufe - stand.lauf)}"><small>Läufe</small>${tropfen}</span>`,
    );
  }
  const ziel = () => {
    if (!level.zufall) return gesetzt(level.text);
    const zwei = lage.steine.some((s) => s.farben === 2);
    const satz = `Färbe alle ${lage.steine.length} Steine mit höchstens ${laeufen(lage.laeufe)}.`;
    return satz + (zwei ? " Der geteilte Stein braucht zwei Farben." : "");
  };
  function sperre(ja) {
    F.classList.toggle("laeuft", ja);
    if (!ja) $("blatt").classList.remove("rollt");
    $("los").disabled = ja;
    $("neu").classList.toggle("unsichtbar", ja || !stand?.lauf);
  }

  // ---------- Ein Lauf ----------
  async function rolle() {
    if (phase !== "stellen") return;
    const meine = lauf,
      drin = () => meine === lauf;
    phase = "rollt";
    sperre(true);
    if (uebung) $("blatt").classList.add("rollt"); // Karte weg, solange es etwas zu sehen gibt
    else r.karteZu();
    await bereit;
    if (!drin()) return;
    sz.eile(1);
    tafel.ohneMarken();
    tafel.gemeint([]);
    sz.schlaft();
    sz.munter();
    const farb = farbe(),
      einst = { r: e.r, winkel: [...e.winkel] },
      q = R.rolle(lage, stand, einst),
      davor = tafel.zahlDrucke(),
      warten = [...q.drucke],
      getroffen = new Set(),
      vorher = stand;
    sag(rollte ? ziel() : "Tippst du auf die Straße, rollt das Rad schneller.");
    if (sz.folgt()) void sz.schaue(0, 0.25);
    sz.stellRad(einst.r, einst.winkel, farb);
    await sz.frisch();
    if (!drin()) return;
    let zwischen = 0,
      meter = 0;
    grau = [];
    await sz.rolle(rollte ? 2.9 : 3.9, (x) => {
      if (!drin()) return;
      if (Math.floor(x * 1.5) > meter) {
        meter = Math.floor(x * 1.5);
        r.klang.ton(130 + (meter % 2) * 25, { dauer: 0.05, staerke: 0.05, art: "triangle", bis: 90 });
      }
      while (warten.length && warten[0].x <= x + 1e-6) {
        const p = warten.shift();
        sz.druck(p.x, farb);
        tafel.druck(p.x, farb);
        r.klang.rausch({ dauer: 0.16, staerke: 0.2, von: 1500, bis: 380 });
        for (const i of p.neu) {
          const nr = vorher.farben[i].length;
          sz.faerbe(i, farb, nr);
          grau.push({ i, nr });
          r.klang.fang(vorher.farben.filter((x) => x.length).length + ++zwischen);
          if (!q.tiere.length) zaehle(lage.steine.filter((_, j) => R.fertig(lage, q.stand, j) && !R.fertig(lage, vorher, j)
            && grau.some((g) => g.i === j)).length);
        }
        for (const i of p.tiere) {
          if (getroffen.has(i)) continue;
          getroffen.add(i);
          const t = lage.tiere[i];
          sz.bekleckse(t.art, p.x, farb);
          r.klang.platsch();
          if (t.art === "gans") [0, 0.16].forEach((nach) => r.klang.ton(430,
            { dauer: 0.14, staerke: 0.13, art: "sawtooth", bis: 260, nach: nach + 0.1 }));
          else r.klang.ton(620, { dauer: 0.4, staerke: 0.12, art: "sawtooth", bis: 340, nach: 0.08 });
        }
      }
    });
    if (!drin()) return;
    sz.eile(1);
    rollte++;
    gerollt.add("r" + einst.r);
    einst.winkel.forEach((x) => gerollt.add(einst.r + "/" + x));
    stand = q.stand;
    const knapp = R.knapp(lage, stand, q.drucke),
      sieg = R.gewonnen(lage, stand) && !uebung,
      aus = !sieg && stand.lauf >= lage.laeufe && !uebung;
    tafel.stand(stand);
    tafel.beschrifte(q.drucke, farb, (p) => (p.tiere.length ? 0 : knapp && p.x === knapp.x ? 1 : p.steine.length ? 2 : 3));
    const spur = tafel.strecken(R.umfang(einst.r), einst.winkel.map((x) => R.bogen(einst.r, x)));
    zeigeErgebnis(einst);
    zaehle();
    if (sieg) {
      phase = "ende";
      await gewinne(meine);
      return;
    }
    // Rückweg und Regen laufen, während das Kind schon liest
    const regen = q.tiere.length ? sz.regen({ grau }) : null;
    if (regen) {
      r.klang.rausch({ dauer: 1.5, staerke: 0.1, von: 5000, bis: 3000, nach: 0.5 });
      void w.warte(0.7).then(() => drin() && tafel.blass(davor));
      grau = [];
    } else grau = [];
    bereit = Promise.all([sz.heim(1.2), regen ? w.warte(1.4) : null]);
    if (aus) {
      phase = "ende";
      versuche++;
      r.melde.versuch?.();
      sz.traurig();
      r.klang.schade();
      await spur;
      if (!drin()) return;
      return void verliere(q, knapp);
    }
    if (q.tiere.length || !q.neu.length) r.klang.schade();
    let satz = nachLauf(lage, q, offen(), knapp);
    const geht = uebung || R.loese(lage, stand);
    if (!geht) satz = aussichtslos(lage, q);
    phase = "stellen";
    F.classList.toggle("besserneu", !geht);
    sag(satz, true);
    sperre(false);
    hilfe();
    // Die Karte der Einführung wartet, bis das Rad wieder am Start steht
    if (uebung) ($("blatt").classList.add("rollt"), void bereit.then(() => w.warte(0.2)).then(() => drin() && $("blatt").classList.remove("rollt")));
    void bereit.then(neueFarbe(meine));
  }
  /** Rad wieder am Start: nächste Farbe auf den Reifen */
  const neueFarbe = (meine) => () => {
    if (meine !== lauf || phase !== "stellen") return;
    zeige();
    void sz.frisch();
  };
  /** Ergebnisse in den Formeln, ohne das Rad unterwegs anzufassen */
  function zeigeErgebnis(einst) {
    f(".erg.u b").innerHTML = mit(komma(R.umfang(einst.r), 2), "m");
    einst.winkel.forEach((x, i) => (f(`[data-i="${i}"] .erg.b b`).innerHTML = mit(komma(R.bogen(einst.r, x), 2), "m")));
  }

  async function gewinne(meine) {
    if (!geschafft) ((geschafft = true), r.melde.geschafft?.());
    r.klang.jubel();
    await sz.feiere();
    if (meine !== lauf) return;
    const n = stand.lauf,
      best = R.bestwert(lage);
    const nochmal = { text: "Noch einmal", tu: () => beginne(false) };
    let text = `${laeufe(n)}. ${n === best ? "Weniger geht nicht." : `Es geht auch mit ${best === 1 ? "einem Lauf" : best + " Läufen"}.`}`;
    if (level.zufall) {
      const neu = (r.lies().strassen ?? 0) + (saat.gezaehlt ? 0 : 1);
      if (!saat.gezaehlt) r.merke({ strassen: neu });
      saat.gezaehlt = true;
      text += ` Neue Straßen geschafft: ${neu}.`;
    }
    r.ende({
      titel: "Alle Steine sind bunt",
      text: `<p>${text}</p>`,
      knoepfe: level.zufall
        ? [nochmal, { text: "Neue Straße", haupt: true, tu: () => beginne(true) }]
        : [nochmal, { text: ort.letztes ? "Zur Übersicht" : "Weiter", haupt: true, tu: () => r.melde.weiter?.() }],
    });
  }
  function verliere(q, knapp) {
    const n = offen(),
      trost = versuche === 2 ? " Tipps stehen hinter dem Fragezeichen." : "";
    r.ende({
      titel: n === 1 ? "Es fehlt noch 1 Stein" : `Es fehlen noch ${n} Steine`,
      text: `<p>Kein Lauf mehr übrig. ${verloren(lage, q, knapp)}${trost}</p>`,
      knoepfe: [...(level.zufall ? [{ text: "Neue Straße", tu: () => beginne(true) }] : []),
        { text: "Noch einmal", haupt: true, tu: () => beginne(false) }],
    });
  }

  // ---------- Beginn ----------
  function hilfe() {
    const stufen = () => tippStufen(lage, stand),
      zu = () => tafel.gemeint([]);
    r.hilfe({
      tipp: [
        gesetzt(level.tipp),
        { text: () => { const t = stufen(); tafel.gemeint(t.gemeint); return t.blick; }, zu },
        { text: () => { const t = stufen(); tafel.gemeint(t.gemeint); return t.teil; }, zu },
      ],
      erklaerung: () => fuehre(),
      mehr: [{ text: "Neu beginnen", tu: () => phase !== "aus" && beginne(false) }, ...(level.zufall
        ? [{ text: "Neue Straße", tu: () => beginne(true) }] : [])],
    });
  }
  /** Straße leer. neu = andere Straße (Zufall) */
  function beginne(neu) {
    const schonDa = lage && !neu && phase !== "aus",
      spuren = schonDa && tafel.zahlDrucke() > 0;
    lauf++;
    karteHoch = false;
    sz.stopp();
    r.ende(null);
    r.karteZu();
    if (level.zufall && (neu || !lage)) {
      saat = { nr: neueSaat() };
      lage = R.neueStrasse(saat.nr, PLAENE[(r.lies().strassen ?? 0) % PLAENE.length]);
    } else if (!lage) lage = R.lageVon(level);
    stand = R.anfang(lage);
    grau = [];
    uebung = false;
    phase = "stellen";
    if (!schonDa) {
      e = { r: startRad(lage), winkel: [0] };
      gerollt = new Set(lage.rad ? ["r" + lage.rad] : []); // festes Rad: U steht da
      sz.baue(lage);
      tafel.neueLage(lage, stand);
      bereit = Promise.resolve();
    } else {
      sz.munter();
      sz.schlaft();
      if (spuren) {
        r.klang.rausch({ dauer: 1.2, staerke: 0.08, von: 5000, bis: 3000, nach: 0.4 });
        const meine = lauf;
        void sz.regen({ alles: true, grau: lage.steine.map((_, i) => ({ i })) });
        bereit = Promise.all([sz.heim(1), w.warte(1.3)]);
        void w.warte(0.7).then(() => meine === lauf && tafel.leere());
      } else bereit = sz.heim(0.6);
      void bereit.then(neueFarbe(lauf));
      tafel.stand(stand);
      tafel.ohneMarken();
    }
    F.classList.remove("besserneu");
    aufbau();
    sperre(false);
    zaehle();
    sag(ziel());
    hilfe();
  }
  function aufbau() {
    F.classList.toggle("nurrad", !!lage.nurRad);
    $("scheibe").classList.toggle("starr", !!lage.nurRad);
    F.classList.toggle("festrad", !!lage.rad);
    F.classList.toggle("doppel", lage.kleckse === 2);
    zeige(0);
  }

  async function fuehre() {
    if (phase === "rollt") return;
    if (lage.nurRad || level.zufall) return void fuehreRad();
    return void fuehreWinkel();
  }
  async function fuehreRad() {
    beginne(false);
    const meine = lauf,
      ab = rollte;
    if (!lage.rad) e = { r: 1, winkel: [0] };
    uebung = karteHoch = true;
    zeige(0);
    await r.fuehre([
      {
        text: "Der Hamster rollt das Rad nach rechts. Der Klecks unten am Reifen druckt bei jeder Umdrehung einmal. Drück auf Los.",
        ziel: () => $("los"),
        fertig: () => rollte > ab && phase === "stellen" && sz.rad.x < 0.01,
      },
      {
        text: `Der Abstand der Abdrücke ist der Umfang ${v("U")}. ` +
          `Beim Radius ${formel(v("r") + op("=") + mit("1", "m"))} sind es ${formel(mit("6,28", "m"))}.`,
        ziel: () => tafel.ortU(),
        weiter: "Weiter",
      },
      {
        text:
          "Graue Steine sollen bunt werden. Ein Abdruck muss sie berühren. " +
          `${sz.folgt() ? "Oben im Plan" : "Unter dem Maßband"} steht, wo sie liegen.`,
        start: () => (karteHoch = false),
        ziel: () => (sz.folgt() ? $("plan") : null),
        weiter: "Weiter",
      },
      {
        text: `Die Tropfen oben zeigen deine Läufe. Rechne den Radius ${v("r")} aus und stelle ihn ein. Ein Taschenrechner hilft.`,
        start: () => (karteHoch = true),
        ziel: () => f('[data-was="r"]'),
        weiter: "Alles klar",
      },
    ]);
    if (meine !== lauf) return;
    karteHoch = false;
    e = { r: startRad(lage), winkel: [0] };
    beginne(false); // der Probelauf zählt nicht
  }
  async function fuehreWinkel() {
    const alt = JSON.stringify(e.winkel);
    if (phase !== "stellen") beginne(false);
    r.merke({ winkel: true });
    const meine = lauf;
    karteHoch = true;
    await r.fuehre([
      {
        text: `Du bestimmst, wo der Klecks sitzt. ${v("α")} zählt vom Boden aus nach vorn. Dreh am Rad oder nimm die Knöpfe.`,
        ziel: () => $("scheibe"),
        fertig: () => JSON.stringify(e.winkel) !== alt,
      },
      {
        text: `Bis zum ersten Abdruck rollt genau der Bogen ${v("b")} ab. Danach druckt der Klecks wieder in Abständen von ${v("U")}.`,
        ziel: () => f('.formel.b[data-i="0"]'),
        weiter: "Alles klar",
      },
    ]);
    if (meine === lauf) karteHoch = false;
  }

  function starte(l, wo = {}) {
    lauf++;
    lass();
    sz.stopp();
    r.karteZu();
    r.ende(null);
    level = l;
    ort = wo;
    lage = null;
    phase = "aus";
    geschafft = false;
    versuche = rollte = 0;
    r.titel(l.name, wo.nummer);
    beginne(true);
    if (wo.erklaeren) void fuehreRad();
    else if (l.probe && !r.lies().winkel) void fuehreWinkel();
    else if (l.neu) {
      const meine = lauf;
      karteHoch = true;
      void r.karte(l.neu, { knopf: "Alles klar" }).then(() => meine === lauf && (karteHoch = false));
    }
  }
  r.karteOrt((b, h) => {
    // Handy quer: Karte oben ins Bedienfeld, damit Rad und Straße frei bleiben
    const p0 = $("pult").getBoundingClientRect(),
      o = $("blatt").getBoundingClientRect();
    if (p0.height > o.height * 0.8) return { x: p0.left - o.left + 5, y: p0.top - o.top + 5, b: p0.width - 10 };
    const p = tafel.planUnten(),
      q = r.frei();
    if (!p) return null;
    if (karteHoch && q.b < 560) return { x: q.x + (q.b - b) / 2, y: q.y + 2 };
    return { x: q.x + (q.b - b) / 2, y: Math.min(p + 8, q.y + q.h - h - 4) };
  });
  r.beiMass(() => tafel.mass());

  const probe = {
    stand: () => ({
      level: level?.id, phase, lauf: stand?.lauf, laeufe: lage?.laeufe, offen: lage ? offen() : 0, r: e.r, winkel: e.winkel, x: sz.rad.x, versuche,
        rollte,
      fuehrt: r.fuehrt(), steine: lage?.steine, tiere: lage?.tiere, folgt: sz.folgt(),
    }),
    raffer: (x) => w.raffer(x),
    stelle(neu) {
      if (phase !== "stellen") return;
      e = { r: neu.r, winkel: [...neu.winkel] };
      tafel.ohneMarken();
      zeige(0);
    },
    rolle: () => rolle(),
    loesung: () => R.loese(lage, stand),
    ort: (x) => sz.aufSpur(x, 0),
    async loese() {
      if (phase === "ende" || stand.lauf) beginne(false);
      for (const x of R.loese(lage)) {
        probe.stelle(x);
        await rolle();
      }
      while (phase !== "ende") await w.warte(0.05);
    },
  };
  return { starte, beende: () => lass(), probe };
}
