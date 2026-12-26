// Ablauf und Bedienung: Räder im Term drehen, Los, zusehen, nachbessern. Drei Läufe hat ein Tag.
import { neueSaat } from "../../spielwerk/zufall.js";
import { v } from "../../spielwerk/satz.js";
import * as R from "./regeln.js";
import { rat } from "./tipps.js";
import { emuGrund, gesetzt, gleichung, grund, loesung, NAME, term, viele } from "./satz.js";

const KOPF =
    '<svg class="kopf" viewBox="0 0 32 32" aria-hidden="true"><path d="M9.2 13C6.6 9 6.4 3.6 8.4 2c2.3.4 4 4.2 4.3 8 .5-.1 1.2-.1 1.8 0C14.600' +
      ' 6 16 2.400 18.200 1.800c2.300 1.600 1.900 7-.3 10.800' +
    ' 2.500 1.500 3.900 3.300 7.200 4.200 3 .9 4.400 2.200 4 4.300-.4 2.300-3 3.300-6.600 3.300-1.800 2.600-5 4.600-8.700 4.600C9 29 5.400' +
      ' 25.400 5.400 20.500c0-3 1.400-5.700 3.800-7.500z"/><circle cx="17.500" cy="17.500" r="1.900" fill="#fff"/></svg>',
  EMU =
    '<svg class="kopf" viewBox="0 0 32 32" aria-hidden="true"><path d="M9 9 6 3.500l5 3.200L10.500 1l4 4.900L16 1.500l1.500 5c3 .9 5 3 5.300' +
      ' 5.700L30 15.500l-8 1.700c-.6 1.300-1.600 2.300-2.800 3L21 31H9l1.800-11C8 18.300 6.800 15.500 7.300 12.700 7.600 11.200 8.200 10 9' +
        ' 9z"/><circle cx="17.800" cy="12.300" r="2" fill="#fff"/></svg>',
  PFEIL = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`,
  AUF = PFEIL("M6 15l6-6 6 6"),
  AB = PFEIL("M6 9l6 6 6-6"),
  BEERE = '<svg class="voll" viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="15.500" r="4.700"/><circle cx="16" cy="15.500"' +
    ' r="4.700"/><circle cx="12" cy="10" r="4.700"/><path d="M12 6C11 3 8 2.500 6 3c1 2.500 3.500 3.500 6 3 2.500.5 5-.5 6-3-2-.5-5 0-6 3z"/></svg>',
  HAKEN = '<svg class="haken" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>',
  FAZIT = { nie: "nie gleich", auseinander: "negativ, also nie", dahinter: "erst hinter dem Ende", luft: "keine ganze Zahl" },
  SONNE = '<svg class="sonne" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5.200"/><path d="M12 1.800v3M12 19.200v3M1.800 12h3' +
    'M19.200 12h3M4.800 4.800l2.100 2.100M17.100 17.100l2.100 2.100M4.800 19.200l2.100-2.100M17.100 6.900l2.100-2.100"/></svg>';

export function baueSpiel(r, w, sz) {
  const { $ } = r;
  let level = null,
    ort = {},
    lage = null,
    ein = { m: 1, b: 0 }, // Einstellung von Rot
    phase = "aus", // stellen, laeuft, ende
    lauf = 0, // Laufnummer: ältere Abläufe hören auf
    versuch = 1, // Lauf am heutigen Tag
    laeufeGanz = 0,
    tag = 0, // der wievielte Tag in diesem Level: jeder hat eine eigene Lage
    gesperrt = false, // Einführung: Die Räder gehen erst nach dem ersten Lauf
    bereit = 0, // Doppeltipp auf „Neuer Morgen“ trifft kein „Los“
    letzter = null, // Ergebnis des letzten Laufs
    gemeldet = false,
    gezaehlt = false,
    uebung = false,
    art = 0,
    offen = -1, // welche Gleichung steht auf der Tafel
    takt = 0, // zählt die Lagen: Zu jeder beginnen die Tipps wieder bei Stufe 1
    gemeint = null, // was der offene Tipp meint: { felder, wer }
    reiter = 0; // am Handy nach dem Sieg: eine Gleichung nach der anderen

  // ---------- Bedienfeld ----------
  const rad = (was, name) =>
    `<div class="rad" data-was="${was}" role="group" aria-label="${name}"><button type="button" data-um="1"` +
      ` aria-label="${name} größer">${AUF}</button>` +
    `<output></output><button type="button" data-um="-1" aria-label="${name} kleiner">${AB}</button>` +
      `<small>${was === "m" ? "Weite" : "Start"}</small></div>`;
  $("feld").innerHTML =
    `<div id="andere"></div><div id="mein"><div class="zeile rot">${KOPF}<div class="term mathe">${rad("m", "Sprungweite")}<span class="mal">` +
      `<span class="op">·</span>${v("x")}<span class="op">+</span></span>${rad("b", "Startfeld")}</div></div>` +
    `</div><div id="tun"><button id="los" class="haupt" type="button">Los</button><p id="uhr" class="mathe" hidden></p><p id="tag"></p></div>`;
  const raeder = Object.fromEntries([...$("feld").querySelectorAll(".rad")].map((e) => [e.dataset.was, e]));
  const tafel = document.createElement("div");
  tafel.id = "tafel";
  tafel.hidden = true;
  $("schilder").append(tafel);
  const streifen = document.createElement("div");
  streifen.id = "leiste-weg";
  $("blatt").append(streifen);

  const andere = () => R.alle(lage),
    farbe = (p) => p.art,
    fest = (was) => (was === "m" ? lage.weiten[0] === lage.weiten[1] : lage.starts[0] === lage.starts[1]);

  function zeigeAndere() {
    $("andere").innerHTML = andere()
      .map((p, i) => `<button type="button" class="zeile ${farbe(p)}" data-i="${i}"` +
        ` aria-label="${p.art === "emu" ? "Emu" : NAME[p.art]}">${p.art === "emu" ? EMU : KOPF}<span class="mathe term">${term(p)}</span><span` +
          ` class="aus"></span></button>`)
      .join("");
    zeigeErgebnisse();
  }
  /** hinter jedem Term: was beim letzten Lauf herauskam */
  function zeigeErgebnisse(bis = Infinity) {
    const z = [...$("andere").querySelectorAll(".zeile")];
    andere().forEach((p, i) => {
      const a = z[i].querySelector(".aus"),
        t = letzter && R.treffen(lage, letzter.ein, p),
        da = t && (p.art === "emu" ? letzter.erg.emu : letzter.erg.geschafft[i]) && t.x <= bis;
      z[i].disabled = !letzter || bis !== Infinity;
      z[i].classList.toggle("gut", !!da && p.art !== "emu");
      z[i].classList.toggle("schlecht", !!da && p.art === "emu");
      a.innerHTML = da && p.art !== "emu" ? HAKEN : "";
      z[i].classList.toggle("offen", i === offen);
    });
  }
  function zeigeRad(was) {
    const e = raeder[was],
      [auf, ab] = e.querySelectorAll("button"),
      w2 = ein[was];
    e.querySelector("output").textContent = w2;
    e.classList.toggle("fest", fest(was));
    const [k, g] = was === "m" ? [lage.weiten[0], lage.weiten[1]] : [R.starts(lage)[0], R.starts(lage).at(-1)];
    auf.disabled = w2 >= g || phase !== "stellen" || gesperrt;
    ab.disabled = w2 <= k || phase !== "stellen" || gesperrt;
  }
  const zeigeRaeder = () => ["m", "b"].forEach(zeigeRad);
  function zaehle(treffer = 0, beeren = 0) {
    const n = lage.partner.length,
      stand = (bild, ist, von, was) => `<span class="stand${ist >= von ? " voll" : ""}" aria-label="${ist} von` +
        ` ${von} ${was}">${bild}${ist}<small></small>${von}</span>`;
    r.zaehler(stand(KOPF, treffer, n, "Treffen") + stand(BEERE, beeren, lage.ziel, "Beeren"));
  }
  function zeigeTag() {
    $("tag").innerHTML = `Lauf ${Math.min(versuch, R.LAEUFE)} von ${R.LAEUFE}`;
  }
  const sage = (html, meldung) => r.satz(`<span>${html}</span>`, meldung);

  function stelle(was, um) {
    if (phase !== "stellen" || gesperrt || fest(was) || performance.now() < bereit) return false;
    let neu = ein[was] + um,
      wer = null;
    if (was === "m") neu = Math.max(lage.weiten[0], Math.min(lage.weiten[1], neu));
    else {
      const s = um < 0 ? -1 : 1;
      while (R.besetzt(lage, neu)) ((wer = R.besetzt(lage, neu)), (neu += s));
      if (neu < lage.starts[0] || neu > lage.starts[1]) return false;
    }
    if (neu === ein[was]) return false;
    ein = { ...ein, [was]: neu };
    if (gemeint?.haengt?.includes(was)) r.karteZu(); // der offene Tipp sprach von der alten Stellung
    r.klang.ton(was === "m" ? 420 + neu * 40 : 330 + neu * 18, { dauer: 0.06, staerke: 0.07, art: "triangle" });
    alt();
    zeigeRaeder();
    if (wer) sage(`Auf Feld ${wer.b} steht schon ${NAME[wer.art]}.`);
    else if ($("satz").classList.contains("meldung")) sage(aufgabe());
    if (was === "b") void sz.start(neu);
    return true;
  }
  /** Räder gedreht: Der letzte Lauf bleibt nur noch blass stehen */
  function alt() {
    if (!letzter) return;
    letzter = null;
    zeigeTafel(-1);
    zeigeErgebnisse();
    sz.blass([], 0.22);
    for (const e of $("schilder").querySelectorAll(".am")) e.classList.add("alt");
    zaehle();
  }
  let halt = 0;
  const lass = () => clearTimeout(halt);
  for (const [was, e] of Object.entries(raeder)) {
    for (const k of e.querySelectorAll("button")) {
      const um = Number(k.dataset.um);
      r.hoer(k, "pointerdown", (ev) => {
        if ((ev.button ?? 0) > 0) return;
        lass();
        stelle(was, um);
        const weiter = () => stelle(was, um) && (halt = setTimeout(weiter, 130));
        halt = setTimeout(weiter, 430);
      });
      for (const n of ["pointerup", "pointercancel", "pointerleave"]) r.hoer(k, n, lass);
      r.hoer(k, "click", (ev) => ev.detail === 0 && stelle(was, um)); // Tastatur
    }
    // am Rad ziehen: nach oben größer
    const o = e.querySelector("output");
    let y = null;
    r.hoer(o, "pointerdown", (ev) => ((y = ev.clientY), o.setPointerCapture(ev.pointerId)));
    r.hoer(o, "pointermove", (ev) => {
      if (y === null) return;
      const d = Math.trunc((y - ev.clientY) / 20);
      if (!d) return;
      y -= d * 20;
      for (let i = 0; i < Math.abs(d); i++) stelle(was, Math.sign(d));
    });
    for (const n of ["pointerup", "pointercancel"]) r.hoer(o, n, () => (y = null));
  }
  r.hoer($("los"), "click", () => performance.now() >= bereit && void laufe());
  r.hoer($("andere"), "click", (e) => {
    const z = e.target.closest(".zeile");
    if (!z || !letzter || phase !== "stellen") return;
    const i = Number(z.dataset.i);
    zeigeTafel(offen === i ? -1 : i);
    if (offen === i) void zeigeStelle(andere()[i]);
  });

  // ---------- Tafel mit der Gleichung ----------
  /** i: Nummer des anderen, "alle" nach dem Sieg, −1 = weg. langsam: Zeile für Zeile */
  function zeigeTafel(i, langsam = false) {
    offen = i;
    zeigeErgebnisse();
    // am Handy steht nur das Schild zur offenen Gleichung am Weg
    for (const e of $("schilder").querySelectorAll(".am[data-i]")) e.classList.toggle("fremd", Number(e.dataset.i) !== i);
    tafel.hidden = i === -1 || !letzter;
    warKlein = klein();
    if (tafel.hidden) return;
    const { ein: a } = letzter,
      reihe = i === "alle" && klein() && lage.partner.length > 1,
      liste = reihe ? [lage.partner[reiter]] : i === "alle" ? lage.partner : [andere()[i]],
      kopf = (q, j) => `<button type="button" class="${q.art}" data-j="${j}" aria-pressed="${j === reiter}">${NAME[q.art]}</button>`,
      paar = (q) => `<b class="rot">Rot</b> und <b class="${farbe(q)}">${q.art === "emu" ? "Emu" : NAME[q.art]}</b>`,
      block = (p) => {
        const t = R.treffen(lage, a, p),
          ende = t.art === "treffen" ? `Feld ${t.feld}` : t.art === "anderswo" ? `Feld ${t.feld}, nicht am Wasserloch` : FAZIT[t.art];
        const oben = reihe ? `<p class="reiter">${lage.partner.map(kopf).join("")}</p>` : `<p class="paar">${paar(p)}</p>`;
        return `<div class="block ${farbe(p)}">${oben}` +
          `<div class="gl mathe">${gleichung(a, p)}</div>${ende ? `<p class="fazit">${ende}</p>` : ""}</div>`;
      };
    tafel.className = (langsam ? "langsam " : "") + "n" + liste.length;
    tafel.innerHTML = liste.map(block).join("");
    lageTafel();
  }
  let warKlein = false;
  const klein = () => r.frei().b < 640;
  r.hoer(tafel, "click", (e) => {
    const k = e.target.closest("button");
    if (!k) return;
    reiter = Number(k.dataset.j);
    zeigeTafel("alle");
    void zeigeStelle(lage.partner[reiter]);
  });
  /** am kleinen Bildschirm dorthin fahren, wo ihr euch trefft oder verfehlt */
  async function zeigeStelle(p, nurFalls = false) {
    const t = letzter && R.treffen(lage, letzter.ein, p),
      a = sz.ausschnitt();
    if (!a || !(t?.feld >= 0 && t.feld <= lage.ende) || (nurFalls && t.feld > a.von + 1.5 && t.feld < a.bis - 1.5)) return;
    await fahreZu(t.feld);
  }
  /** Ausschnitt am kleinen Bildschirm weich auf dieses Feld schieben */
  async function fahreZu(feld) {
    if (!sz.ausschnitt()) return;
    const m0 = sz.mitte(),
      meine = lauf,
      l0 = letzter;
    for (let i = 1; i <= 10 && meine === lauf && l0 === letzter && phase !== "laeuft"; i++) {
      sz.schau(m0 + ((feld - m0) * i) / 10);
      await sz.warte(0.02);
    }
  }
  function lageTafel() {
    // am Handy ist nach dem Sieg im Bedienfeld Platz, quer auch in der Nacht. Über der Bühne läge sie auf den Köpfen
    const f = r.frei(),
      drin = !$("ende").hidden && ($("blatt").clientHeight < 500 || (klein() && offen === "alle")) ? $("ende").querySelector(".worte") : null;
    if (tafel.parentNode !== (drin ?? $("schilder"))) (drin ?? $("schilder")).append(tafel);
    tafel.classList.toggle("innen", !!drin);
    if (tafel.hidden) return;
    if (drin) {
      tafel.style.setProperty("--k", 1);
      // So hoch, wie das Bedienfeld im Spiel war, abzüglich allem außer der Tafel. Die Reiter bleiben immer groß genug zum Tippen
      const stil = getComputedStyle($("pult")),
        innen = parseFloat($("pult").style.minHeight || stil.height) - parseFloat(stil.paddingTop) * 2 - 3,
        knoepfe = tafel.querySelector(".reiter")?.offsetHeight ?? 0,
        worte = [...drin.querySelectorAll(":scope > p")].reduce((h, p) => h + p.offsetHeight, 6),
        rest = $("ende").querySelector("h2").offsetHeight + worte + $("ende").lastChild.offsetHeight + 24 + knoepfe;
      const k = Math.min(1, drin.clientWidth / tafel.offsetWidth, (innen - rest) / (tafel.offsetHeight - knoepfe));
      tafel.style.setProperty("--k", Math.max(0.68, k));
      return;
    }
    tafel.style.setProperty("--k", 1);
    // passt sie nicht über die Kängurus, wird sie kleiner
    const platz = Math.max(110, sz.oben() - f.y - 4),
      k = Math.max(Math.min(klein() ? 0.78 : 0.88, (f.b - 12) / tafel.offsetWidth), Math.min(1, platz / tafel.offsetHeight,
        (f.b - 12) / tafel.offsetWidth));
    tafel.style.setProperty("--k", k);
    tafel.style.left = f.x + f.b / 2 + "px";
    tafel.style.top = f.y + 4 + "px";
  }
  r.beiMass(() => (offen === "alle" && warKlein !== klein() ? zeigeTafel("alle") : lageTafel(), zeigeStreifen()));

  // ---------- Übersicht des ganzen Wegs am kleinen Bildschirm ----------
  function zeigeStreifen() {
    const a = lage && sz.ausschnitt();
    streifen.hidden = !a;
    if (!a) return;
    const proz = (x) => Math.max(0, Math.min(100, (x / (lage.ende + 1)) * 100)) + "%",
      p = (feld) => proz(feld + 0.5),
      f = r.frei(),
      nass = ortVon(),
      figuren = phase === "laeuft" ? [] : [{ ...ein, art: "rot" }, ...andere()];
    Object.assign(streifen.style, { left: f.x + 10 + "px", width: f.b - 20 + "px", top: f.y + f.h - 34 + "px" });
    streifen.innerHTML =
      '<div class="bahn">' +
      (nass ? `<i class="nass" style="left:${proz(nass[0])};width:${proz(nass[1] - nass[0] + 1)}"></i>` : "") +
      lage.beeren.map((b) => `<i class="beere" style="left:${p(b)}"></i>`).join("") +
      figuren.map((q) => `<i class="fig ${q.art}" style="left:${p(q.b)}"></i>`).join("") +
      `<i class="fenster" style="left:${proz(a.von + 0.5)};right:${proz(lage.ende + 0.5 - a.bis)}"></i></div>`;
  }
  sz.beiSchub(zeigeStreifen);
  let zieht = null;
  r.hoer($("bild"), "pointerdown", (e) => {
    if (phase === "laeuft") return;
    if (sz.ausschnitt()) ((zieht = { x: e.clientX, m: sz.mitte() }), $("bild").setPointerCapture(e.pointerId));
  });
  r.hoer($("bild"), "pointermove", (e) => zieht && sz.schau(zieht.m - (e.clientX - zieht.x) / sz.pxFeld()));
  for (const n of ["pointerup", "pointercancel"]) r.hoer($("bild"), n, () => (zieht = null));
  const springeHin = (e) => {
    const q = streifen.getBoundingClientRect();
    sz.schau(((e.clientX - q.left) / q.width) * (lage.ende + 1) - 0.5);
  };
  r.hoer(streifen, "pointerdown", (e) => phase !== "laeuft" && (streifen.setPointerCapture(e.pointerId), springeHin(e)));
  r.hoer(streifen, "pointermove", (e) => e.buttons && phase !== "laeuft" && springeHin(e));

  const ortVon = () => {
    const p = lage.partner.find((q) => q.von !== undefined);
    return p ? [p.von, p.bis] : null;
  };
  const starts = () => [ein.b, ...andere().map((p) => p.b)];

  // ---------- Lauf ----------
  async function laufe() {
    if (phase !== "stellen") return;
    const meine = lauf,
      drin = () => meine === lauf;
    phase = "laeuft";
    if (!r.fuehrt()) r.karteZu();
    lass();
    const erg = R.laufe(lage, ein),
      wer = [{ ...ein, art: "rot" }, ...andere()],
      tempo = laeufeGanz > 1 ? 0.82 : 1;
    letzter = null;
    zeigeTafel(-1);
    $("los").hidden = true;
    $("uhr").hidden = false;
    $("feld").classList.add("laeuft");
    zeigeRaeder();
    sage(aufgabe());
    sz.spurenWeg();
    zaehle();
    zeigeUhr(0);
    if (!sz.ausschnitt()) await sz.warte(0.05);
    else {
      const m0 = sz.mitte();
      for (let i = 1; i <= 8 && drin(); i++) ((sz.schau(m0 + ((ein.b + 4 - m0) * i) / 8)), await sz.warte(0.02));
    }
    if (!drin()) return;
    letzter = { ein: { ...ein }, erg };
    zeigeErgebnisse(0);
    let treffer = 0,
      beeren = 0;
    const pfluecke = (x) => {
      if (!erg.beeren.some((b) => b.x === x)) return;
      beeren++;
      sz.friss(R.feld(ein, x));
      r.klang.fang(beeren);
      zaehle(treffer, beeren);
    };
    pfluecke(0);
    const da = (p, x) => R.feld(p, x) >= 0 && R.feld(p, x) <= lage.ende,
      // letzter Sprung, nach dem noch etwas geschehen kann
      schluss = erg.emu ? erg.emu.x : Math.max(erg.beeren.at(-1)?.x ?? 0,
        ...erg.treffen.map((t) => (t.art === "treffen" || t.art === "anderswo" ? t.x : t.art === "luft" ? t.davor + 1 : t.art === "dahinter" ? 99
          : 3)));
    for (let x = 1; x <= Math.min(erg.n + 1, schluss); x++) {
      const liste = wer.flatMap((p, i) => (da(p, x - 1) ? [{ i, von: R.feld(p, x - 1), nach: R.feld(p, x), raus: !da(p, x) }] : []));
      const dauer = (x <= 3 ? 0.62 : x <= 7 ? 0.5 : 0.4) * tempo;
      r.klang.ton(240, { dauer: dauer * 0.5, staerke: 0.07, bis: 420, art: "triangle" });
      await sz.sprung(liste, dauer);
      if (!drin()) return;
      if (liste[0].raus) break;
      r.klang.ton(130, { dauer: 0.08, staerke: 0.14, bis: 80 });
      zeigeUhr(x);
      const feld = R.feld(ein, x);
      if (erg.emu?.x === x) {
        zeigeErgebnisse(x);
        await sz.pickt(feld);
        if (!drin()) return;
        break;
      }
      pfluecke(x);
      const hier = erg.treffen.flatMap((t, i) => (t.art === "treffen" && t.x === x ? [i + 1] : []));
      if (hier.length) {
        treffer += hier.length;
        sz.goldfeld(feld);
        zeigeErgebnisse(x);
        zaehle(treffer, beeren);
        await sz.klatsch(hier, feld, 0.9);
        if (!drin()) return;
      }
    }
    laeufeGanz++;
    $("feld").classList.remove("laeuft");
    $("uhr").hidden = true;
    $("los").hidden = false;
    if (erg.sieg) return void gewonnen(erg);
    await verfehlt(erg, drin);
  }
  function zeigeUhr(x) {
    $("uhr").innerHTML = `${v("x")}<span class="op">=</span>${x}`;
  }

  /** Bögen und Schilder nach dem Lauf: wo ihr zusammen wart und wo aneinander vorbei */
  function spuren(erg) {
    const stark = [],
      da = {},
      vorDemEmu = (t) => !erg.emu || t.x <= erg.emu.x;
    andere().forEach((p, i) => {
      const t = R.treffen(lage, letzter.ein, p),
        zwei = (nr) => stark.push({ i: 0, nr }, { i: i + 1, nr });
      if (!vorDemEmu(t)) return;
      if ((t.art === "luft" && p.art !== "emu") || t.art === "anderswo") {
        const luft = t.art === "luft";
        zwei(luft ? t.davor + 1 : t.x);
        // kleine Bühne: Über dem Weg liegt die Gleichung, darum unter die Feldnummern
        const e = sz.schild(t.feld, `${v("x")} = ${loesung(letzter.ein, p)}`, p.art, luft && !klein() ? 3.4 : 0);
        e.dataset.i = i;
      } else if (t.art === "treffen") da[t.x] ??= [t.feld, p.art];
    });
    for (const [x, [feld, wer]] of Object.entries(da)) sz.schild(feld, `${v("x")} = ${x}`, wer === "emu" ? "emu" : "gold");
    sz.blass(stark);
  }

  async function verfehlt(erg, drin) {
    const fehlt = lage.partner.findIndex((_, i) => !erg.geschafft[i]),
      satz = erg.emu ? emuGrund(erg.emu)
        : fehlt >= 0 ? grund(lage, letzter.ein, lage.partner[fehlt])
          : `${lage.partner.length > 1 ? "Alle getroffen" : "Getroffen"}, aber nur ${viele(erg.beeren.length, "Beere", "Beeren")} gefressen.` +
            ` Du brauchst ${lage.ziel}.`;
    r.klang.schade();
    if (!uebung) versuch++;
    const nacht = versuch > R.LAEUFE;
    sz.traurig();
    await sz.warte(0.35);
    if (!drin()) return;
    spuren(erg);
    void sz.zeit(nacht ? 3 : versuch - 1, 1.2);
    await sz.heim(starts(), 0.55);
    if (!drin()) return;
    phase = nacht ? "ende" : "stellen";
    if (!r.fuehrt()) {
      zeigeTafel(erg.emu ? lage.partner.length : fehlt >= 0 ? fehlt : -1);
      if (offen >= 0) void zeigeStelle(andere()[offen], true);
    }
    if (!nacht) {
      zeigeRaeder();
      zeigeTag();
      zeigeStreifen();
      sage(satz, true);
      return;
    }
    sz.schlaf(true);
    zeigeRaeder();
    r.melde.versuch?.();
    r.ende({
      titel: "Es ist dunkel, alle schlafen",
      text: `<p>${satz}</p>${level.zufall || level.tage.length > 1 ? "<p>Morgen springen andere los.</p>" : ""}`,
      fest: true,
      knoepfe: [{ text: "Neuer Morgen", haupt: true, tu: () => neueLage(true) }],
    });
    lageTafel();
  }

  async function gewonnen(erg) {
    const meine = lauf;
    phase = "ende";
    if (!gemeldet) ((gemeldet = true), r.melde.geschafft?.());
    r.klang.jubel();
    spuren(erg);
    const orte = erg.treffen.map((t) => t.feld),
      letztes = erg.treffen.reduce((a, b) => (b.x > a.x ? b : a)).feld;
    await sz.versammle([letztes, ...orte, ...(lage.emu ? [null] : [])], 0.45);
    if (meine !== lauf) return;
    await sz.jubel(1.1);
    if (meine !== lauf) return;
    reiter = 0;
    if (klein()) await zeigeStelle(lage.partner[0]);
    if (meine !== lauf) return;
    const sonnen = R.LAEUFE + 1 - versuch,
      saetze = level.zufall ? [] : [`Im ${versuch}. Lauf geschafft, ${viele(erg.beeren.length, "Beere", "Beeren")} gefressen.`];
    if (level.zufall) {
      const { tage = 0, erste = 0 } = r.lies(),
        neu = { tage: tage + !gezaehlt, erste: erste + (!gezaehlt && versuch === 1) };
      if (!gezaehlt) r.merke(neu);
      gezaehlt = true;
      saetze.push(`Geschaffte Tage: ${neu.tage}, im ersten Lauf: ${neu.erste}.`);
    }
    zeigeTafel("alle", true);
    r.ende({
      titel: `${lage.partner.length > 1 ? "Alle getroffen" : "Getroffen"}<span class="sonnen" role="img" aria-label="${sonnen} von` +
        ` ${R.LAEUFE} Sonnen">${SONNE.repeat(R.LAEUFE)}</span>`,
      text: saetze.map((s) => `<p>${s}</p>`).join(""),
      fest: true,
      knoepfe: level.zufall
        ? [{ text: "Noch einmal", tu: () => tagBeginnt() }, { text: "Neuer Tag", haupt: true, tu: () => (art++, neueLage()) }]
        : [{ text: "Noch einmal", tu: () => neueLage() },
          { text: ort.letztes ? "Zur Übersicht" : "Weiter", haupt: true, tu: () => r.melde.weiter?.() }],
    });
    $("ende").querySelectorAll(".sonne").forEach((e, i) => e.classList.toggle("leer", i >= sonnen));
    lageTafel();
  }

  // ---------- Beginn ----------
  const aufgabe = () => {
    if (!level.zufall) return gesetzt(level.text);
    const o = lage.partner.find((p) => p.von !== undefined),
      namen = lage.partner.map((p) => NAME[p.art] + (p === o ? " am Wasserloch" : "")),
      wen = namen.length > 1 ? namen.slice(0, -1).join(", ") + " und " + namen.at(-1) : namen[0];
    return gesetzt(`Triff ${wen}${o ? `, auf Feld ${o.von} bis ${o.bis}` : ""}${lage.emu ? ", aber nie den Emu" : ""}. Friss mindestens` +
      ` ${lage.ziel} Beeren.`);
  };
  /** Neuer Tag, andere Tiere: die nächste Lage des Levels, im Zufallslevel eine neue derselben Art */
  function neueLage(morgens = false, saat = null) {
    lage = level.zufall ? R.erzeuge(saat ?? neueSaat(), R.ARTEN[art % R.ARTEN.length]) : R.lagen(level)[tag++ % level.tage.length];
    gezaehlt = false;
    takt++;
    tagBeginnt(morgens);
  }
  /** Von vorn mit dieser Lage. morgens: Es war Nacht, der Himmel wird hell */
  function tagBeginnt(morgens = false) {
    lauf++;
    w.stopp();
    sz.stopp();
    lass();
    r.ende(null);
    letzter = null;
    offen = -1;
    tafel.hidden = true;
    versuch = 1;
    laeufeGanz = 0;
    uebung = gesperrt = gemeldet = false;
    phase = "stellen";
    bereit = performance.now() + 400;
    ein = { ...lage.vor };
    $("los").hidden = false;
    $("uhr").hidden = true;
    $("feld").classList.remove("laeuft");
    $("feld").classList.toggle("viele", andere().length > 2);
    zeigeAndere();
    zeigeRaeder();
    zeigeTag();
    zaehle();
    // Erst der Text, dann der Titel: Er setzt zurück, was der Rahmen als Wachstum der Zeile zählt, sonst sitzt die Bühne zu tief
    sage(aufgabe());
    r.titel(level.name, ort.nummer);
    sz.spurenWeg();
    sz.neu({
      ende: lage.ende, beeren: lage.beeren, ort: ortVon(),
      figuren: [{ art: "rot", feld: ein.b, vor: true }, ...andere().map((p) => ({ art: p.art, feld: p.b, vor: p.m > 0 }))],
    });
    sz.herein(morgens ? 0.9 : 0.6);
    void sz.zeit(0, morgens ? 0.9 : 0);
    sz.schlaf(false);
    sz.traurig(false);
    zeigeTafel(-1);
    lageTafel();
    zeigeStreifen();
    hilfe();
  }
  function hilfe() {
    const mehr = [];
    if (level.zufall) mehr.push({ text: "Anderer Tag", tu: () => (art++, neueLage()) });
    // Der Rahmen merkt am geänderten Text, dass die Tipps von vorn beginnen
    r.hilfe({ tipp: [gesetzt(level.tipp) + " ".repeat(takt % 2), stufe(2), stufe(3)], erklaerung: () => void fuehre(), mehr });
  }
  /** Tippstufe 2 oder 3 zum jetzigen Stand. Solange die Karte offen ist, sind die gemeinten Felder und Kängurus umrandet */
  function stufe(n) {
    return {
      text() {
        if (phase === "ende") return "Dieser Tag ist vorbei. Morgen passen die Tipps zu den neuen Kängurus.";
        const t = rat(lage, ein, n, !!letzter && phase === "stellen");
        zeigeGemeint(t);
        return gesetzt(t.text);
      },
      zu: () => zeigeGemeint(null),
    };
  }
  const rahmen = document.createElement("div");
  rahmen.id = "gemeint";
  $("schilder").append(rahmen);
  function zeigeGemeint(t) {
    gemeint = t;
    rahmen.innerHTML = (t?.felder ?? []).map(() => "<i></i>").join("");
    [...$("andere").children].forEach((e, i) => e.classList.toggle("gemeint", !!t?.wer.includes(i)));
    lageGemeint();
    if (t?.felder.length) void fahreZu(t.felder[0]);
  }
  function lageGemeint() {
    if (!gemeint) return;
    const f = r.frei();
    [...rahmen.children].forEach((e, i) => {
      const q = sz.felder(gemeint.felder[i], gemeint.felder[i]);
      Object.assign(e.style, { left: q.x + "px", top: q.y + "px", width: q.b + "px", height: q.h + "px" });
      e.hidden = q.x < f.x - 2 || q.x + q.b > f.x + f.b + 2;
    });
  }
  w.jeBild(lageGemeint);

  // ---------- Einführung ----------
  r.karteOrt((b) => {
    const f = r.frei(),
      breit = Math.min(f.b - 16, Math.max(b, Math.min(600, f.b * 0.56)));
    // Am Handy liegt der Tipp (nur er hat Stufenpunkte) oben über dem Himmel: Terme, Räder und Felder braucht man dabei
    if (klein() && !r.fuehrt() && $("karte").querySelector(".schritte i")) return { x: f.x + 8, y: f.y + 2, b: f.b - 16 };
    // Die Neuerung liegt unten im Bedienfeld, der Weg bleibt frei
    if (klein() && !r.fuehrt()) {
      const o = $("blatt").getBoundingClientRect(),
        q = $("pult").getBoundingClientRect();
      $("karte").style.width = q.width - 12 + "px"; // schmaler bricht der Text anders um
      return { x: q.left - o.left + 6, y: q.bottom - o.top - $("karte").offsetHeight - 6, b: q.width - 12 };
    }
    return { x: f.x + (f.b - breit) / 2, y: f.y + 4, b: breit };
  });
  async function fuehre() {
    const meine = lauf,
      drin = () => meine === lauf;
    if (level.id !== "sprung-1" || phase !== "stellen" || laeufeGanz) {
      await r.fuehre([
        { text: `Alle springen gleichzeitig los. Der Term sagt, auf welchem Feld ein Känguru nach ${v("x")} Sprüngen steht.`, weiter: "Weiter",
          ziel: () => $("andere") },
        { text: "Stell für Rot die Sprungweite und das Startfeld ein. Ein Treffen zählt, wenn beide gleichzeitig auf demselben Feld landen.",
          weiter: "Weiter",
          ziel: () => $("mein").querySelector(".term") },
        { text: "Oben rechts stehen Treffen und Beeren, die du in einem Lauf schaffen musst. Nach drei Läufen wird es dunkel.", weiter: "Los",
          ziel: () => $("zaehler") },
      ]);
      return;
    }
    const frei = () => ((uebung = gesperrt = false), zeigeRaeder());
    uebung = gesperrt = true;
    zeigeRaeder();
    await r.fuehre([
      { text: `Du bist Rot, mit dem Jungen im Beutel. Du startest auf Feld 2 und springst immer 5 Felder weit. Nach ${v("x")} Sprüngen bist du` +
        ` auf Feld <span class="mathe eng">${term({ m: 5, b: 2 })}</span>.`,
        ziel: () => $("mein").querySelector(".term"), weiter: "Weiter" },
      { text: "Alle springen gleichzeitig. Triffst du Blau so? Drück auf Los und sieh zu.",
        ziel: () => (phase === "stellen" ? $("los") : null), fertig: () => !drin() || (laeufeGanz > 0 && phase !== "laeuft") },
      { text: "Ihr seid in der Luft aneinander vorbei. Ihr müsst gleichzeitig auf demselben Feld landen. Stell eine andere Sprungweite ein.",
        start: frei, ziel: () => raeder.m, fertig: () => !drin() || ein.m !== 5 || phase === "ende" },
      { text: "Rechne nach, ob es passt. Friss auch Beeren, dafür musst du genau auf ihrem Feld landen. Jeder Tag hat drei Läufe.",
        weiter: "Alles klar" },
    ]);
    if (drin()) frei();
  }

  const spiel = {
    starte(neu, wo = {}) {
      lauf++;
      level = neu;
      ort = wo;
      art = tag = 0;
      r.karteZu();
      neueLage();
      const gesehen = r.lies().gesehen ?? [];
      if (ort.erklaeren) void fuehre();
      else if (level.neu && !gesehen.includes(level.id)) {
        r.merke({ gesehen: [...gesehen, level.id] });
        void r.karte(gesetzt(level.neu), { knopf: "Alles klar" });
      }
    },
    beende() {
      lauf++;
      phase = "aus";
      lass();
      w.stopp();
      sz.beende();
    },
    probe: {
      stand: () => ({ level: level?.id, phase, versuch, tag, laeufeGanz, ein: { ...ein },
        sieg: letzter?.erg.sieg ?? null, satz: $("satz").textContent,
        lage }),
      raffer: (x) => w.raffer(x),
      stelle(m, b) {
        for (let i = 0; i < 40 && ein.m !== m; i++) stelle("m", Math.sign(m - ein.m));
        for (let i = 0; i < 40 && ein.b !== b; i++) stelle("b", Math.sign(b - ein.b));
      },
      laufe,
      loesungen: () => R.loesungen(lage),
      rat: (n) => rat(lage, ein, n, !!letzter && phase === "stellen"),
      saat: (x, a = 0) => ((art = a), neueLage(false, x)),
      async loese() {
        r.karteZu();
        while (performance.now() < bereit) await new Promise((o) => setTimeout(o, 50));
        const l = R.loesungen(lage)[0];
        spiel.probe.stelle(l.m, l.b);
        $("los").click();
        while (phase === "laeuft") await w.warte(0.05);
        return phase === "ende";
      },
      sz,
    },
  };
  return spiel;
}
