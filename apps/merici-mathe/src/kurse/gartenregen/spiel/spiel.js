// Ablauf und Bedienung: Sprenger setzen, Startschenkel drehen, Winkel und Radius einstellen, Wasser an, nächster Tag
import { formel, mit, op, zahl } from "../../spielwerk/satz.js";
import { neueSaat } from "../../spielwerk/zufall.js";
import {
  abstand, anfang, bestwert, BUCHSTABEN, einwand, giesse, musterzug, R_MAX, R_MIN, R_SCHRITT, richtung, rund, SCHRITT, summe, versatz,
    warumTrocken, zufallslage,
} from "./regeln.js";
import { rat } from "./tipps.js";

const PFEIL = { minus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5v14"/></svg>' };
const GEO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 18h20L12 7zM8.2 18a3.8 3.8 0 0 1 7.6 0"/></svg>';
const BLATT = (a) => `<circle cx="12" cy="6.4" r="4.6" transform="rotate(${a} 12 12)"/>`;
const BLUME = `<svg viewBox="0 0 24 24">${[0, 72, 144, 216, 288].map(BLATT).join("")}<circle class="kern" cx="12" cy="12" r="3.4"/></svg>`;
const KATZE = '<svg viewBox="0 0 24 24"><path d="M4 4l5 3.2a11 11 0 0 1 6 0L20 4v9.5a8 7.5 0 0 1-16 0z"/>' +
  '<path class="kern" d="M7.4 13.4a1.7 1.7 0 0 0 3 0M13.6 13.4a1.7 1.7 0 0 0 3 0"/></svg>';
const blumen = (n) => `${n} ${n === 1 ? "Blume" : "Blumen"}`;
/** Einstellräder: Schritte und Beschriftung */
const RAD = {
  winkel: { von: SCHRITT, bis: 360, schritt: SCHRITT, breit: 10, zahlen: 30, was: "Winkel" },
  r: { von: R_MIN, bis: R_MAX, schritt: R_SCHRITT, breit: 30, zahlen: 1, was: "Radius" },
};

export function baueSpiel(r, szene) {
  const { $, klang, melde } = r;
  let gezeigt = null; // zuletzt geöffnete Stufe 3: { text, sprenger }
  let level = null, ort = {}, lage = null, zug = [], aktiv = 0, phase = "leer", lauf = 0, tag = 1, saat = 0, geoBenutzt = false, tage = [],
    partien = 0, laeufe = 0, schon = false, // je Garten: verlorene Partien, wie oft das Wasser lief, schon einmal geschafft
    platz = "karte", vorGedreht = 0,
    marken = []; // was der offene Tipp meint: Ringe um Blumen, Katzen, Hähne. Sie bleiben, bis das Wasser läuft oder es getan ist
  const sage = (html, meldung) => r.satz(`<span>${html}</span>`, meldung);
  const viele = () => lage.sprenger > 1;
  const name = (i) => (viele() ? `Sprenger ${BUCHSTABEN[i]}` : "Sprenger");

  /** Tippstufen 2 und 3: Text zum jetzigen Stand, das Gemeinte bekommt im Garten einen Ring */
  function tippe(stufe) {
    if (phase === "ende" && tage.at(-1)?.geschafft) return "Dieser Garten ist geschafft.";
    const t = rat(lage, zug, stufe, aktiv);
    marken = t.marken;
    if (t.hilft) aktiv = t.hilft.sprenger; // der genannte Sprenger ist gewählt, das Kind kann es gleich oder am nächsten Morgen tun
    gezeigt = stufe === 3 ? { text: t.text, sprenger: aktiv } : null;
    zeige(false);
    return t.text;
  }
  /** Stufen ab der genannten. Der Rahmen zählt nur neu, wenn sich die Liste ändert, darum kommt erst eine leere */
  function tippsAb(stufe) {
    gezeigt = null;
    const rest = { erklaerung: erklaere, mehr: [{ text: "Von vorn", tu: vonVorn }] };
    r.hilfe(rest);
    r.hilfe({ ...rest, tipp: [level.tipp, { text: () => tippe(2) }, { text: () => tippe(3) }].slice(stufe - 1) });
  }
  // Ist der letzte Tipp erledigt, beginnt der nächste wieder mit dem Blick auf die Lage
  r.hoer($("hilfe"), "click", () => gezeigt && rat(lage, zug, 3, gezeigt.sprenger).text !== gezeigt.text && tippsAb(2));

  // ---- Partie ----
  function starte(neu, o = {}) {
    level = neu;
    ort = o;
    neuerGarten();
    lage = null;
    if (level.zufall) saat = neueSaat();
    r.karteZu();
    r.titel(level.name, ort.nummer);
    tippsAb(1);
    partie();
    if (ort.erklaeren) erklaere();
    else if (level.neu) (platz = "karte"), void r.karte(level.neu, { knopf: "Alles klar" });
  }
  const neuerGarten = () => ((partien = laeufe = 0), (schon = false), (platz = "karte"));
  /** nochmal: Startstrahl, Radius, Hahn und die Ringe eines Tipps bleiben stehen, der Winkel wird neu geschätzt */
  function partie(nochmal = false) {
    lauf++;
    lage = level.zufall ? garten(saat) : level.lage;
    if (level.zufall && r.lies().offen) r.merke({ serie: 0, offen: false }); // mit trockenen Blumen weggegangen
    const neu = anfang(lage);
    zug = nochmal ? zug.map((z, i) => ({ ...z, winkel: neu[i].winkel })) : neu;
    if (!nochmal) (aktiv = 0), (marken = []);
    tag = 1;
    tage = [];
    geoBenutzt = false;
    phase = "planen";
    szene.baue(lage);
    r.ende(null);
    baueFeld();
    zeige();
  }
  let fertig = null; // Zufallsgarten zur Saat, damit „Noch einmal“ denselben zeigt
  function garten(n) {
    if (fertig?.saat === n) return fertig.lage;
    let l = null;
    for (let k = n; !(l = zufallslage(k)); k++);
    fertig = { saat: n, lage: l };
    return l;
  }
  /** Ein begonnener und nicht gewonnener Versuch zählt */
  function vonVorn() {
    r.karteZu();
    if (tage.length && phase !== "ende") melde.versuch?.();
    partie();
  }
  function neueLage() {
    saat = neueSaat();
    neuerGarten();
    r.karteZu();
    tippsAb(1);
    partie();
  }

  // ---- Bedienfeld ----
  const knopf = (was, d) => `<button class="taste rund" type="button" data-was="${was}" data-d="${d}"
    aria-label="${RAD[was].was} ${d < 0 ? "kleiner" : "größer"}">${d < 0 ? PFEIL.minus : PFEIL.plus}</button>`;
  const rad = (was) => `<div class="zeile ${was}">${knopf(was, -1)}
    <div class="rad" data-rad="${was}" role="slider" tabindex="0" aria-label="${RAD[was].was}"
      aria-valuemin="${RAD[was].von}" aria-valuemax="${RAD[was].bis}"><canvas></canvas></div>${knopf(was, 1)}</div>`;
  /** Skala um den eingestellten Wert, die Mitte zeigt ihn */
  function maleRad(e) {
    const was = e.dataset.rad, q = RAD[was], wert = zug[aktiv][was], c = e.firstChild, B = e.clientWidth, H = e.clientHeight,
      d = Math.min(3, devicePixelRatio || 1);
    if (!B) return;
    if (c.width !== Math.round(B * d) || c.height !== Math.round(H * d)) (c.width = Math.round(B * d)), (c.height = Math.round(H * d));
    const g = c.getContext("2d"), stil = getComputedStyle(e), gross = parseFloat(stil.fontSize);
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, B, H);
    g.font = `500 ${gross}px Jost, sans-serif`;
    g.textAlign = "center";
    const n = Math.ceil(B / 2 / q.breit) + 3;
    for (let i = -n; i <= n; i++) {
      const w = Math.round((wert + i * q.schritt) * 10) / 10, x = B / 2 + i * q.breit;
      if (w < q.von - (was === "winkel" ? SCHRITT : 0) || w > q.bis) continue;
      const lang = w % q.zahlen === 0;
      g.fillStyle = lang ? "#2c3326" : "#6f7560";
      g.fillRect(x - (lang ? 1 : 0.75), 0, lang ? 2 : 1.5, H * (lang ? 0.32 : w % (was === "winkel" ? 10 : 1) ? 0.15 : 0.24));
      if (lang) g.fillText(zahl(w), x, H * 0.38 + gross);
    }
    g.fillStyle = stil.color;
    g.fillRect(B / 2 - 1.5, 0, 3, H * 0.4);
    g.beginPath();
    g.moveTo(B / 2 - 7, H);
    g.lineTo(B / 2 + 7, H);
    g.lineTo(B / 2, H - 8);
    g.fill();
  }
  function baueFeld() {
    const teile = zug.map((_, i) => `${i ? op("+") : ""}<button class="teil s${i}" type="button" data-s="${i}" ${viele() ? "" : "disabled"}>
      <span class="wer">${BUCHSTABEN[i]}</span><span class="wert" id="w${i}"></span></button>`).join("");
    const pips = lage.blumen.map((_, i) => `<i class="blume${i < lage.ziel ? "" : " extra"}">${BLUME}</i>`).join("") +
      `<b>${lage.katzen.map(() => `<i class="katze">${KATZE}</i>`).join("")}</b>`;
    $("feld").innerHTML = `<div class="heute" aria-hidden="true"><span>Heute nass</span><p>${pips}</p></div>
      <div class="stell"><div class="block"><div class="formel mathe n${zug.length}">${teile}
        ${viele() ? `${op("=")}<span class="summe"><span class="grenze">max. ${lage.summe}°</span><span class="wert" id="summe"></span></span>`
          : ""}</div>${rad("winkel")}</div>
        <div class="block radius"><div class="formel mathe"><span class="v">r</span>${op("=")}<span class="wert" id="wr"></span></div>${lage.radius
          ? "" : rad("r")}</div></div>
      <div class="tun">${lage.geo ? `<button class="taste" id="geo" type="button">${GEO}<span>Geodreieck</span></button>` : ""}
        <button class="haupt" id="los" type="button">Wasser an</button></div>`;
    for (const e of $("feld").querySelectorAll(".rad")) radZiehen(e);
  }
  const aufgabe = () => {
    const alle = lage.ziel === lage.blumen.length, n = alle ? `alle ${lage.ziel}\u00a0Blumen` :
      `mindestens ${lage.ziel}\u00a0von\u00a0${lage.blumen.length}\u00a0Blumen`;
    const k = lage.nasse ? `Höchstens ${lage.nasse} Katze` : "Keine Katze";
    return `<span class="satz">Gieße an einem Tag ${n}.</span> <span class="satz">${k} darf nass werden.</span>`;
  };
  /** Alles nach dem Zug zeichnen */
  function zeige(neu = true) {
    szene.stelle(zug, phase === "planen" ? aktiv : -1);
    r.zaehler(`<span class="lang">Tag ${tag} von ${lage.tage}</span><span class="kurz">Tag ${tag}/${lage.tage}</span>`);
    if (neu && phase === "planen") sage(aufgabe());
    const zuViel = !!einwand(lage, zug);
    zug.forEach((z, i) => {
      $("w" + i).textContent = z.winkel + "°";
      const b = $("w" + i).parentNode;
      b.classList.toggle("an", i === aktiv && viele());
      b.setAttribute("aria-pressed", String(i === aktiv));
    });
    if (viele()) {
      $("summe").textContent = summe(zug) + "°";
      $("summe").parentNode.classList.toggle("zuviel", zuViel);
    }
    $("wr").innerHTML = mit(zug[aktiv].r, "m");
    for (const e of $("feld").querySelectorAll(".rad")) {
      const was = e.dataset.rad, wert = zug[aktiv][was];
      maleRad(e);
      e.setAttribute("aria-valuenow", wert);
      e.setAttribute("aria-valuetext", was === "winkel" ? wert + " Grad" : zahl(wert) + " Meter");
    }
    for (const b of $("feld").querySelectorAll("[data-was]")) {
      const q = RAD[b.dataset.was], wert = zug[aktiv][b.dataset.was] + b.dataset.d * q.schritt;
      b.disabled = wert < q.von || wert > q.bis;
    }
    $("feld").dataset.aktiv = aktiv;
    $("feld").classList.toggle("still", phase !== "planen");
    $("feld").classList.toggle("laeuft", phase === "wasser");
    $("feld").classList.toggle("abend", phase === "abend");
    if ($("geo")) $("geo").disabled = geoBenutzt || phase !== "planen";
    $("los").textContent = phase === "abend" ? "Nächster Tag" : "Wasser an";
    $("los").disabled = phase === "wasser" || phase === "nacht";
    $("los").classList.toggle("zu", zuViel && phase === "planen");
    schilder();
  }
  function pips(nB, nK) {
    $("feld").querySelectorAll(".blume").forEach((e, i) => e.classList.toggle("an", i < nB));
    $("feld").querySelectorAll(".katze").forEach((e, i) => e.classList.toggle("an", i < nK));
  }
  function schilder() {
    if (!lage || phase === "leer") return;
    const h = [], punkt = (m, g, d) => szene.schirm([m[0] + Math.cos(g / 57.2958) * d, m[1] + Math.sin(g / 57.2958) * d]);
    for (const q of marken) {
      const [orte, d] = { blume: [lage.blumen, 0.5], katze: [lage.katzen, 0.62], hahn: [lage.anschluesse, 0.5] }[q.art], m = orte[q.i],
        p = szene.schirm(m), g = 2 * Math.abs(szene.schirm([m[0] + d, m[1]]).x - p.x);
      h.push(`<i class="marke ${q.art} ${q.s === undefined || !viele() ? "" : "s" + q.s}" style="left:${p.x}px;top:${p.y}px;width:${g}px">${
        q.art === "hahn" ? `<b class="name an">${BUCHSTABEN[q.s]}</b>` : ""}</i>`);
    }
    if (phase !== "wasser") for (const s of szene.spuren()) {
      const m = lage.anschluesse[s.z.an], p = punkt(m, s.z.start + s.z.winkel / 2, s.rb + 0.42);
      h.push(`<span class="mass s${s.i}${phase === "planen" ? " alt" : ""}" style="left:${p.x}px;top:${p.y}px">${s.z.winkel}°</span>`);
    }
    if (viele()) zug.forEach((z, i) => {
      const p = punkt(lage.anschluesse[z.an], phase === "planen" ? z.start + 180 : z.start + z.winkel / 2 + 180, 0.5);
      h.push(`<span class="name s${i}${i === aktiv && phase === "planen" ? " an" : ""}" style="left:${p.x}px;top:${p.y}px">${BUCHSTABEN[i]}</span>`);
    });
    $("schilder").innerHTML = h.join("");
  }

  // ---- Verstellen ----
  function stell(was, wert) {
    if (phase !== "planen") return false;
    const q = RAD[was], n = Math.min(q.bis, Math.max(q.von, Math.round(wert / q.schritt) * q.schritt));
    if (n === zug[aktiv][was] || (was === "r" && lage.radius)) return false;
    zug[aktiv] = { ...zug[aktiv], [was]: n };
    klang.ton(was === "winkel" ? 340 + n : 260 + n * 40, { dauer: 0.03, staerke: 0.04, art: "triangle" });
    zeige();
    return true;
  }
  function drehe(g) {
    if (phase !== "planen") return;
    const n = rund(Math.round(g));
    if (n === zug[aktiv].start) return;
    vorGedreht += Math.abs(versatz(n, zug[aktiv].start));
    if (vorGedreht > 6) (vorGedreht = 0), klang.ton(180, { dauer: 0.025, staerke: 0.035, art: "square" });
    zug[aktiv] = { ...zug[aktiv], start: n };
    zeige();
  }
  function waehle(i) {
    if (phase !== "planen" || i === aktiv || i >= zug.length) return;
    aktiv = i;
    klang.tipp();
    zeige();
  }
  /** Gewählten Sprenger an einen freien Hahn setzen */
  function versetze(an) {
    if (phase !== "planen" || zug.some((z) => z.an === an)) return;
    zug[aktiv] = { ...zug[aktiv], an };
    if (marken.some((m) => m.art === "hahn" && m.i === an)) marken = [];
    klang.klack();
    zeige();
  }

  // Rad: ziehen oder auf eine Stelle tippen
  let zieh = null;
  function radZiehen(e) {
    const was = e.dataset.rad, q = RAD[was];
    e.addEventListener("pointerdown", (ev) => {
      if (phase !== "planen" || zieh) return;
      zieh = { id: ev.pointerId, x: ev.clientX, wert: zug[aktiv][was], weit: 0 };
      try { e.setPointerCapture(ev.pointerId); } catch {}
    });
    e.addEventListener("pointermove", (ev) => {
      if (zieh?.id !== ev.pointerId) return;
      const d = ev.clientX - zieh.x;
      zieh.weit = Math.max(zieh.weit, Math.abs(d));
      if (zieh.weit > 5) stell(was, zieh.wert - Math.round(d / q.breit) * q.schritt);
    });
    const los2 = (ev) => {
      if (zieh?.id !== ev.pointerId) return;
      if (ev.type === "pointerup" && zieh.weit <= 5) {
        const b = e.getBoundingClientRect();
        stell(was, zieh.wert + Math.round((ev.clientX - b.left - b.width / 2) / q.breit) * q.schritt);
      }
      zieh = null;
    };
    e.addEventListener("pointerup", los2);
    e.addEventListener("pointercancel", los2);
    e.addEventListener("keydown", (ev) => {
      const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[ev.key];
      if (d) ev.preventDefault(), stell(was, zug[aktiv][was] + d * q.schritt);
    });
  }
  // Halten stellt weiter
  let halte = null;
  const loslassen = () => (clearTimeout(halte), (halte = null));
  r.hoer($("feld"), "pointerdown", (e) => {
    const b = e.target.closest?.("[data-was]");
    if (!b || b.disabled) return;
    loslassen();
    const tu = () => { if (stell(b.dataset.was, zug[aktiv][b.dataset.was] + b.dataset.d * RAD[b.dataset.was].schritt)) halte = setTimeout(tu, 90); };
    halte = setTimeout(tu, 420);
  });
  for (const art of ["pointerup", "pointercancel", "pointerleave"]) r.hoer($("blatt"), art, loslassen);
  let zuletzt = 0;
  r.hoer($("feld"), "click", (e) => {
    const b = e.target.closest("button");
    if (!b || b.disabled) return;
    if (b.dataset.was) stell(b.dataset.was, zug[aktiv][b.dataset.was] + b.dataset.d * RAD[b.dataset.was].schritt);
    else if (b.dataset.s) waehle(+b.dataset.s);
    else if (b.id === "geo") legeAn();
    else if (b.id === "los") {
      if (e.timeStamp - zuletzt < 500) return; // Doppeltipp
      zuletzt = e.timeStamp;
      if (phase === "planen") void los();
      else if (phase === "abend") void naechster();
    }
  });
  function legeAn() {
    if (phase !== "planen" || geoBenutzt || !lage.geo) return;
    geoBenutzt = true;
    klang.klack();
    szene.geodreieck(aktiv);
    zeige(false);
    sage(`Das Geodreieck liegt an, bis das Wasser läuft. Drehst du den Strahl, dreht es sich mit.`);
  }

  // Garten: Hahn antippen, Strahl ziehen, Blume antippen (dann zeigt der Strahl auf sie). Ein Tipp daneben ändert nichts
  let dreh = null;
  /** Sprenger, dessen Strahl dem Punkt am nächsten liegt (bis 24 Pixel), sonst -1. Der gewählte gewinnt bei Gleichstand */
  function strahlBei(x, y) {
    let best = -1, d0 = 24;
    for (const i of [aktiv, ...zug.keys()]) {
      const z = zug[i], m = lage.anschluesse[z.an], a = szene.schirm(m), g = z.start / 57.2958,
        e = szene.schirm([m[0] + Math.cos(g) * z.r, m[1] + Math.sin(g) * z.r]), dx = e.x - a.x, dy = e.y - a.y;
      const k = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy))), d = Math.hypot(a.x + k * dx - x, a.y + k * dy - y);
      if (d < d0 - 0.5) (best = i), (d0 = d);
    }
    return best;
  }
  r.hoer($("bild"), "pointerdown", (e) => {
    if (phase !== "planen" || dreh) return;
    const o = $("bild").getBoundingClientRect(), x = e.clientX - o.left, y = e.clientY - o.top;
    const nah = (liste, weit) => liste.map((q, i) => { const s = szene.schirm(q); return { i, d: Math.hypot(s.x - x, s.y - y) };
      }).filter((q) => q.d < weit).sort((a, b) => a.d - b.d)[0];
    const h = nah(lage.anschluesse, 30), b = nah(lage.blumen, 28), hahn = h && (!b || h.d <= b.d) ? h.i : -1,
      wer = hahn < 0 ? strahlBei(x, y) : zug.findIndex((z) => z.an === hahn);
    dreh = { id: e.pointerId, x, y, hahn, wer, blume: hahn < 0 && b ? b.i : -1, weit: 0 };
    // Auf einer Blume meint ein Tipp den gewählten Sprenger, auch wenn dort der Strahl eines anderen endet. Erst Ziehen nimmt den anderen
    if (wer >= 0 && dreh.blume < 0) waehle(wer);
    try { $("bild").setPointerCapture(e.pointerId); } catch {}
  });
  r.hoer($("bild"), "pointermove", (e) => {
    if (dreh?.id !== e.pointerId || phase !== "planen") return;
    const o = $("bild").getBoundingClientRect(), d = Math.hypot(e.clientX - o.left - dreh.x, e.clientY - o.top - dreh.y);
    dreh.weit = Math.max(dreh.weit, d);
    if (dreh.weit < 8 || (dreh.hahn >= 0 && dreh.wer < 0)) return;
    if (dreh.wer >= 0) waehle(dreh.wer);
    const p = szene.feldpunkt(e), m = lage.anschluesse[zug[aktiv].an];
    if (p && abstand(m, p) > 0.3) drehe(richtung(m, p));
  });
  for (const art of ["pointerup", "pointercancel"]) r.hoer($("bild"), art, (e) => {
    if (dreh?.id !== e.pointerId) return;
    const q = dreh;
    dreh = null;
    if (art !== "pointerup") return;
    if (q.hahn >= 0 && q.wer < 0 && q.weit < 24) versetze(q.hahn);
    else if (q.blume >= 0 && q.weit < 8) drehe(richtung(lage.anschluesse[zug[aktiv].an], lage.blumen[q.blume]));
  });

  // ---- Wasser ----
  async function los() {
    if (phase !== "planen") return;
    if (einwand(lage, zug)) {
      klang.schade();
      return sage(`${zug.map((z) => z.winkel + "°").join(" + ")} = ${summe(zug)}°. Das sind ${summe(zug) - lage.summe}° zu viel.`, true);
    }
    const meine = lauf, e = giesse(lage, zug);
    laeufe++;
    if (level.zufall && !e.geschafft && !schon) r.merke({ offen: true });
    phase = "wasser";
    marken = [];
    zieh = dreh = null;
    loslassen();
    klang.klack();
    zeige();
    let n = 0;
    sage("Das Wasser läuft.");
    const nass = new Set(), nassK = new Set(), rausche = () => {
      if (phase !== "wasser" || meine !== lauf) return;
      klang.rausch({ dauer: 0.5, staerke: 0.05, von: 2600, bis: 1900, guete: 0.6 });
      setTimeout(rausche, 260);
    };
    rausche();
    const ganz = await szene.giesse(zug, e.laeufe, {
      zugleich: tag > 1 || partien > 0, tempo: tag > 1 || partien > 0 ? 1.15 : 1,
      an(art, i) {
        if (meine !== lauf) return;
        if (art === "blume" && !nass.has(i)) {
          nass.add(i);
          szene.bluehe(i);
          pips(nass.size, nassK.size);
          klang.fang(n++);
          sage(`${blumen(nass.size)} ${nass.size === 1 ? "ist" : "sind"} nass.`);
        } else if (art === "katze" && !nassK.has(i)) {
          nassK.add(i);
          void szene.erwischt(i);
          pips(nass.size, nassK.size);
          fauche();
        }
      },
    });
    if (!ganz || meine !== lauf) return;
    tage.push(e);
    if (e.geschafft) return gewonnen(e);
    lage.blumen.forEach((_, i) => e.blumen.includes(i) || szene.schuettle(i));
    if (e.katzen.length) await szene.w.warte(0.7); // die Katze darf erst fertig schmollen
    if (meine !== lauf) return;
    klang.schade();
    if (tag >= lage.tage) return verloren(e);
    phase = "abend";
    zeige();
    sage(bericht(e), true);
    $("los").focus({ preventScroll: true });
  }
  function fauche() {
    klang.rausch({ dauer: 0.42, staerke: 0.24, von: 3200, bis: 6200, guete: 0.9 });
    klang.ton(620, { dauer: 0.34, staerke: 0.1, art: "sawtooth", bis: 980, nach: 0.05 });
    klang.ton(980, { dauer: 0.4, staerke: 0.08, art: "sawtooth", bis: 420, nach: 0.36 });
  }
  /** Was geschah und woran es lag */
  function bericht(e) {
    const n = e.blumen.length, stand = n ? `${n} von ${lage.blumen.length} Blumen ${n === 1 ? "ist" : "sind"} nass.` : "Keine Blume ist nass.";
    if (e.katzen.length > (lage.nasse ?? 0)) return `${katzenGrund(e)} ${stand}`;
    const fehlt = lage.blumen.map((_, i) => i).filter((i) => !e.blumen.includes(i)).map((i) => warumTrocken(lage, zug, i))
      .sort((a, b) => a.kosten - b.kosten);
    if (!fehlt.length) return stand;
    return `${stand} ${viele() || fehlt.length === 1 ? eineBlume(fehlt[0], fehlt.length === 1, n) : alleBlumen(fehlt)}`;
  }
  /** Ein Sprenger, mehrere trockene Blumen: alle zählen */
  function alleBlumen(fehlt) {
    const n = fehlt.length, neben = fehlt.filter((q) => q.was !== "weit"), weit = fehlt.filter((q) => q.was === "weit" || q.was === "beides"),
      radius = mit(zug[0].r, "m"), steht = (k) => `${k} ${k === 1 ? "steht" : "stehen"}`, winkel = "neben dem Winkel α";
    if (!neben.length) return `${n} stehen weiter weg als ${radius}.`;
    if (weit.length) return neben.length === n && weit.length === n ? `${n} stehen ${winkel} und weiter weg als ${radius}.`
      : `${steht(neben.length)} ${winkel}, ${steht(weit.length)} weiter weg als ${radius}.`;
    const am = Math.max(...neben.map((q) => q.grad));
    return `${n} stehen ${winkel}${am > 40 ? ", die letzte weit daneben" : am <= 15 ? ", alle nur knapp" : ""}.`;
  }
  /** Die trockene Blume, bei der am wenigsten fehlte */
  function eineBlume(q, letzte, nasse) {
    const wer = letzte ? "Die letzte" : nasse ? "Eine andere" : "Eine", w = BUCHSTABEN[q.sprenger], r0 = mit(zug[q.sprenger].r, "m"),
      weg = mit(Math.ceil(q.abstand * 10 - 0.001) / 10, "m");
    if (q.was === "weit") return `${wer} ist ${weg} vom ${name(q.sprenger)} entfernt, der Radius war ${r0}.`;
    if (q.was === "mauer") return `${wer} liegt vom ${name(q.sprenger)} aus hinter einer Mauer.`;
    if (q.was === "beides") return `${wer} steht neben dem Winkel ${w} und ist ${weg} entfernt, der Radius war ${r0}.`;
    return `${wer} steht ${q.grad <= 15 ? "knapp " : q.grad > 40 ? "weit " : ""}neben dem Winkel ${w}.`;
  }
  function katzenGrund(e) {
    const n = e.katzen.length, von = e.katzen.map((i) => e.laeufe.findIndex((l) => l.some((t) => t.art === "katze" && t.i === i))), wer = von[0],
      w = BUCHSTABEN[wer], reicht = (dat) => (lage.radius ? "" : ` und der Radius ${mit(zug[wer].r, "m")} reicht bis zu ${dat}`);
    if (n > 1 && von.some((x) => x !== wer)) return `${n} Katzen wurden nass, ${zug.map((_, i) => [von.filter((x) => x === i).length, i])
      .filter(([k]) => k).map(([k, i]) => `${k} durch ${BUCHSTABEN[i]}`).join(" und ")}.`;
    if (n > 1) return `${n} Katzen wurden nass. ${n === 2 ? "Beide" : `Alle ${n}`} liegen im Winkel ${w}${reicht("ihnen")}.`;
    const t = e.laeufe[wer].find((q) => q.art === "katze"), danach = e.laeufe[wer].some((q) => q.art === "blume" && q.bei > t.bei);
    return `Die ${szene.katzenname(e.katzen[0])} Katze wurde nass. ${t.bei === 0 ? `Der Strahl ${viele() ? `von ${w} ` : ""}begann schon bei ihr.`
      : danach ? `Sie liegt mitten im Winkel ${w}${reicht("ihr")}.` : `Der Winkel ${w} reichte bis zu ihr.`}`;
  }
  async function naechster() {
    if (phase !== "abend") return;
    const meine = lauf;
    phase = "nacht";
    zeige();
    sage("Am nächsten Morgen sind alle Blumen wieder durstig.");
    if (!(await szene.nacht()) || meine !== lauf) return;
    tag++;
    phase = "planen";
    pips(0, 0);
    zeige();
  }

  // ---- Schluss ----
  function gewonnen(e) {
    phase = "ende";
    schilder();
    klang.jubel();
    szene.feier(zug);
    melde.geschafft?.();
    const n = e.blumen.length, alle = n === lage.blumen.length, best = alle ? n : bestwert(lage);
    let text = schon ? "Wieder geschafft." : laeufe > 1 ? `Geschafft beim ${laeufe}. Mal.`
      : `Gleich beim ersten Mal geschafft${lage.geo && !geoBenutzt ? ", ohne Geodreieck" : ""}.`;
    if (!alle) text += n >= best ? " Mehr geht hier nicht." : ` Bestwert: ${blumen(best)}.`;
    if (level.zufall && !schon) { // jeder Garten zählt einmal
      const h = r.lies(), serie = (h.serie ?? 0) + 1, rekord = Math.max(h.rekord ?? 0, serie);
      r.merke({ serie, rekord, offen: false });
      text += `<br>${serie === 1 ? "1 Garten" : `${serie} Gärten hintereinander`} geschafft${rekord > serie ? `, dein Rekord: ${rekord}` : ""}.`;
    }
    schon = true;
    const wieder = { text: "Noch einmal", tu: () => partie() };
    r.ende({
      titel: alle ? `Alle ${n} Blumen blühen` : `${n} Blumen blühen`, text: rechnung() + `<p>${text}</p>`, fest: true,
      knoepfe: level.zufall ? [wieder, { text: "Neuer Garten", tu: neueLage, haupt: true }]
        : [wieder, { text: ort.letztes ? "Zur Übersicht" : "Weiter", tu: () => melde.weiter?.(), haupt: true }],
    });
  }
  const rechnung = () => {
    const farbig = (tu) => zug.map((z, i) => `<span class="s${i}">${tu(z, i)}</span>`).join(op("+")), namen = farbig((_, i) => BUCHSTABEN[i]),
      werte = farbig((z) => z.winkel + "°");
    const eng = (t) => `<span class="eng">${t}</span>`;
    const teile = viele() ? [namen + op("="), werte, `${op("=")}${summe(zug)}°`] : [namen + op("=") + werte];
    return `<p class="mathe rechnung">${teile.map(eng).join("")}</p>`;
  };
  function verloren(e) {
    phase = "ende";
    schilder();
    melde.versuch?.();
    const serie = (level.zufall && !schon && r.lies().serie) || 0;
    if (level.zufall && !schon) r.merke({ serie: 0, offen: false });
    partien++;
    const n = e.blumen.length;
    const titel = e.katzen.length > (lage.nasse ?? 0) ? "Nasse Katze am letzten Tag" : `${n} statt ${lage.ziel} Blumen`;
    const wieder = { text: "Noch einmal", tu: () => partie(true), haupt: true };
    const aus = serie ? ` Deine Serie endet bei ${serie === 1 ? "1 Garten" : `${serie} Gärten`}.` : "";
    r.ende({ titel, text: rechnung() + `<p>${bericht(e)}${aus}</p>`, fest: true,
      knoepfe: level.zufall ? [{ text: "Neuer Garten", tu: neueLage }, wieder] : [wieder] });
  }

  // ---- Geführter Anfang ----
  async function erklaere() {
    if (level.id !== "regen-1") return lies();
    if (phase !== "planen" || tage.length) partie();
    const meine = lauf, vorbei = () => meine !== lauf || phase !== "planen", m = lage.anschluesse[0], ersteBlume = richtung(m, lage.blumen[0]);
    const kasten = (p, d) => { const q = szene.schirm(p), s = szene.schirm([p[0] + d, p[1]]).x - q.x;
      return { x: q.x - s, y: q.y - s, b: 2 * s, h: 2 * s }; };
    const alt = zug[0].winkel;
    await r.fuehre([
      { start: () => (platz = "karte"), text: "An diesem Strahl beginnt das Wasser. Ziehe ihn auf die Blume rechts.",
        ziel: () => kasten(lage.blumen[0], 0.5),
        fertig: () => vorbei() || (Math.abs(versatz(zug[0].start, ersteBlume)) <= 5 && !dreh) },
      { text: "Der Strahl dreht sich gegen den Uhrzeigersinn, so wie der kleine Pfeil zeigt. Alle 4 Blumen sollen nass werden.",
        ziel: () => kasten(m, 1), weiter: "Weiter", fertig: vorbei },
      { start: () => (platz = "rad"), text: `Wie weit muss er sich drehen? Ein rechter Winkel hat 90°. Stelle ${formel("α")} ein.`,
        ziel: () => $("feld").querySelector(".block"),
        fertig: () => vorbei() || (zug[0].winkel !== alt && !zieh && !halte && ruhigSeit(900)) },
      { text: "Bist du zufrieden? Dann drehe das Wasser auf.", ziel: () => $("los"), fertig: vorbei },
    ]);
    platz = "karte";
  }
  let wertAlt = null, seit = 0;
  const ruhigSeit = (ms) => {
    if (zug[aktiv].winkel !== wertAlt) (wertAlt = zug[aktiv].winkel), (seit = performance.now());
    return performance.now() - seit > ms;
  };
  function lies() {
    platz = "karte";
    void r.fuehre([
      { text: "Ziehe im Garten, dann dreht sich der Strahl. Dort beginnt das Wasser und dreht sich gegen den Uhrzeigersinn.", weiter: "Weiter" },
      { text: `${formel("α")} sagt, wie weit es sich dreht. ${lage.radius ? "" : `${formel('<i class="v">r</i>')} sagt, wie weit es spritzt. `}` +
        "Trifft es ein Beet oder eine Katzendecke, wird es dort nass.", weiter: "Weiter" },
      ...(viele() ? [{ text: "Tippe einen Sprenger an, um ihn einzustellen. Tippe auf einen freien Wasserhahn, um ihn dorthin zu setzen.",
        weiter: "Weiter" }] : []),
      { text: `Du hast ${lage.tage} Tage. Die nasse Fläche vom Vortag bleibt zu sehen, damit du nachstellen kannst.`, weiter: "Alles klar" },
    ]);
  }
  // Karte: über dem Bedienfeld, damit der Garten ganz zu sehen ist. Nur wenn man dort etwas einstellen soll ("rad"), weicht sie aus
  r.karteOrt((b, h) => {
    const B = $("blatt").clientWidth, H = $("blatt").clientHeight, f = r.frei(), p = $("pult"), quer = B > H;
    const breit = p.offsetWidth, x = p.offsetLeft, k = $("karte");
    $("blatt").classList.toggle("weicht", platz === "rad");
    if (platz !== "rad" || H <= 500) (k.style.width = breit - (quer && H > 500 ? 24 : 0) + "px"), (h = k.offsetHeight); // in ihrer Breite messen
    if (!quer) return platz === "rad" ? { x: (B - Math.min(b, B - 16)) / 2, y: f.y + 4, b: Math.min(b, B - 16) } : { x, y: H - h - x, b: breit };
    if (H <= 500) return { x, y: platz === "rad" ? p.offsetTop : H - h - 8, b: breit };
    const s = ($("feld").querySelector(".heute") ?? $("satz")).getBoundingClientRect().bottom - $("blatt").getBoundingClientRect().top;
    // eine hohe Karte rückt nach oben, damit die Winkel frei bleiben
    const stell = $("feld").querySelector(".stell")?.getBoundingClientRect().top - $("blatt").getBoundingClientRect().top - h - 8,
      hoch = $("feld").offsetHeight ? Math.max($("satz").offsetTop + p.offsetTop + $("satz").offsetHeight + 6, Math.min(s + 14, stell)) : s + 14;
    return { x: x + 12, y: platz === "rad" ? Math.max(s + 14, $("feld").getBoundingClientRect().top - h - 14) : hoch, b: breit - 24 };
  });
  szene.beiFahrt(schilder);
  r.beiMass(() => {
    if (!lage || phase === "leer") return;
    schilder();
    for (const e of $("feld").querySelectorAll(".rad")) maleRad(e);
  });

  const warte = async (f) => { while (!f()) await new Promise((t) => setTimeout(t, 25)); };
  return {
    starte,
    beende() { lauf++; phase = "leer"; loslassen(); szene.halt(); },
    probe: {
      stand: () => ({ level: level?.id, phase, tag, tage: lage?.tage, aktiv, zug, summe: summe(zug), ziel: lage?.ziel, blumen: tage.at(-1)?.blumen,
        katzen: tage.at(-1)?.katzen, geoBenutzt, fuehrt: r.fuehrt() }),
      lage: () => lage,
      marken: () => marken,
      rat: (stufe) => rat(lage, zug, stufe, aktiv),
      raffer: (x) => szene.w.raffer(x),
      punkt: (x, y) => szene.schirm([x, y]),
      muster: () => musterzug(lage),
      setze: (z) => ((zug = z.map((q) => ({ ...q }))), zeige()),
      saat: (n) => ((saat = n), partie()),
      nah: (x, y, d) => szene.w.zeige({ min: [x - d, 0, -y - d], max: [x + d, 0.4, -y + d], richtung: [0, 1, 0.14], rand: 6 }),
      katze: (i) => szene.erwischt(i),
      bluehe: (i) => szene.bluehe(i),
      pose: (i, was) => szene.pose?.(i, was),
      async loese() {
        if (phase !== "planen") partie();
        r.karteZu();
        const meine = lauf;
        zug = musterzug(lage);
        zeige();
        await los();
        await warte(() => phase === "ende" || meine !== lauf);
        return tage.at(-1)?.geschafft;
      },
    },
  };
}
