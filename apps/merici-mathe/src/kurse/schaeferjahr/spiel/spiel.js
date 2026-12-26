// Ablauf und Bedienung: Weide ziehen, Tiere kaufen, Sommer ansehen, Rechnung lesen, nächster Frühling
import { formel, mit, op, v, zahl } from "../../spielwerk/satz.js";
import { neueSaat } from "../../spielwerk/zufall.js";
import {
  amZiel, anfang, bedarf, bestes, einwand, erreichbar, grasflaeche, graszellen, kosten, luecken, MIN, muster, passt, rueckblick,
  rundweg, seiten, sommer, teileGras, zaunstuecke, zufallslage,
} from "./regeln.js";
import { gilt, tipp } from "./tipps.js";

const NAME = { schaf: ["Schaf", "Schafe", "Schafen"], ziege: ["Ziege", "Ziegen", "Ziegen"] };
const tiere = (n, art, fall = 1) => `${n} ${NAME[art][n === 1 ? 0 : fall]}`;
const taler = (n) => `${zahl(n)}\u202fTaler`;
const ORDNUNG = (n) => `${n}.`;
const m2 = (n) => mit(n, "m²");
const mal = op("·"), gleich = op("="), durch = op(":");

export function baueSpiel(r, szene) {
  const { $, klang, melde } = r;
  let level = null, ort = {}, lage = null, stand = null, zug = null, verlauf = [], phase = "leer", lauf = 0, saat = 0, aktiv = 0, partien = 0,
    fuehrt = false, fest = false, raffer = 1, luecke = null, // fest = Weide lässt sich gerade nicht ziehen
    hinweis = null; // offener Tipp der Stufe 2 oder 3 (tipps.js)
  const lagen = new Map();

  // ---- Partie ----
  function starte(neu, o = {}) {
    level = neu;
    ort = o;
    partien = 0;
    lage = null;
    if (level.zufall) saat = neueSaat();
    r.titel(level.name, ort.nummer);
    r.hilfe({ tipp: [stufe(1), stufe(2), stufe(3)], erklaerung: erklaere,
      mehr: [{ text: "Neu beginnen", tu: () => nochmal(phase === "ende") }] });
    partie();
    if (ort.erklaeren) erklaere();
  }
  function partie() {
    lauf++;
    szene.halt();
    fuehrt = fest = false;
    luecke = null;
    void r.fuehre([]); // offene Karte schließen
    $("blatt").classList.remove("laeuft");
    if (level.zufall && !lagen.has(saat)) lagen.set(saat, zufallslage(saat));
    lage = level.zufall ? lagen.get(saat) : level.lage;
    stand = anfang(lage);
    zug = { weiden: stand.weiden, kauf: lage.arten.map(() => 0), zaun: 0 };
    verlauf = [];
    aktiv = 0;
    phase = "planen";
    szene.baue(lage);
    $("pult").style.minHeight = $("feld").style.minHeight = "";
    r.ende(null);
    plan();
    zeigeFeld(true);
  }
  /** Von vorn: ein begonnener und nicht gewonnener Versuch zählt */
  function nochmal(gezaehlt = false) {
    if (!gezaehlt && verlauf.length) melde.versuch?.();
    partien++;
    partie();
  }
  /** Tipp zum jetzigen Stand. Was er meint, ist auf der Wiese gestrichelt, solange die Karte offen ist */
  const stufe = (nr) => ({
    text() {
      const plant = phase === "planen";
      if (nr > 1 && phase === "sommer") hinweis = { art: "warte", text: "Der Sommer läuft gerade. Öffne den Tipp danach noch einmal." };
      else if (nr > 1 && phase === "ende") hinweis = { art: "warte", text: "Diese Partie ist zu Ende. Beginne neu und öffne den Tipp dann noch einmal." };
      else if (nr === 1) hinweis = { art: level.lage?.arten.length > 1 ? "rat" : "allgemein", text: level.tipp };
      else hinweis = { ...tipp(lage, stand, plant ? zug : { weiden: stand.weiden, kauf: lage.arten.map(() => 0), zaun: 0 }, nr), stufe: nr };
      if (phase === "bilanz" && nr > 1)
        hinweis.text = hinweis.art !== "gut" ? hinweis.text.replace("diesen Sommer", "nächsten Sommer")
          : nr === 2 ? `Du hast jetzt ${taler(stand.geld)}. Überlege, was du im nächsten Frühling davon brauchst.`
            : "Weide und Herde passen auch im nächsten Sommer noch. Geh weiter zum nächsten Frühling.";
      zeigeHinweis();
      return hinweis.text;
    },
    ziel() {
      const k = phase === "planen" ? hinweis?.knopf : undefined;
      return k === undefined ? null : k === "los" ? $("los") : knoepfe(k);
    },
    zu() {
      hinweis = null;
      zeigeHinweis();
    },
  });
  function zeigeHinweis() {
    $("blatt").classList.toggle("zeigt", ["rat", "weide", "zaun"].includes(hinweis?.art));
    $("blatt").classList.toggle("zaun", hinweis?.art === "zaun");
    schilder();
  }
  const tippZu = () => hinweis && r.karteZu();
  /** Weide, Zaun oder Herde sind anders als eben: Ist der offene Tipp damit erledigt oder überholt? */
  const tippPruefen = () => hinweis?.stufe && phase === "planen" && !gilt(hinweis, lage, stand, zug, hinweis.stufe) && r.karteZu();
  function neueLage() {
    saat = neueSaat();
    partien = 0;
    partie();
  }

  // ---- Feld ----
  function zeigeFeld(sofort = false) {
    szene.zeigeWeiden(
      lage.arten.map((a, i) => ({ art: a.art, weide: zug.weiden[i], kaesten: graszellen(lage, zug.weiden[i]), tiere: stand.tiere[i] + zug.kauf[i] })),
      zaunstuecke(lage, zug.weiden),
      { sofort, aktiv, schnur: lage.messen, vorrat: stand.zaun + zug.zaun },
    );
    schilder();
  }
  const ecken = (w) => [[w.x, w.y, "lo"], [w.x + w.b, w.y, "ro"], [w.x, w.y + w.h, "lu"], [w.x + w.b, w.y + w.h, "ru"]];
  let gefasst = "";
  /** Maße an den Weiden, Griffe an der gewählten, Maße von Fels und Teich */
  function schilder() {
    if (!lage || phase === "leer") return;
    const h = [], s = [], P = (x, y) => szene.schirm(x, y), klein = $("bild").clientWidth < 560 || $("bild").clientHeight < 500;
    const mass = (a, b, innen, text, art = "") => {
      const p = P(...a), q = P(...b), m = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }, l = Math.hypot(q.x - p.x, q.y - p.y),
        e = { x: (q.x - p.x) / l, y: (q.y - p.y) / l };
      const c = P(...innen);
      let n = { x: -e.y, y: e.x };
      if (n.x * (m.x - c.x) + n.y * (m.y - c.y) < 0) n = { x: -n.x, y: -n.y };
      const d = art ? (klein ? -9 : -14) : klein ? 17 : 24;
      const A = [p.x + n.x * d, p.y + n.y * d], B = [q.x + n.x * d, q.y + n.y * d], k = 7;
      if (!art) {
        const ast = (z, v2, q) => `${z[0] + (e.x * v2 + n.x * q) * k} ${z[1] + (e.y * v2 + n.y * q) * k}`;
        const pf = (z, v2) => `M${ast(z, v2, 0.55)}L${z[0]} ${z[1]}L${ast(z, v2, -0.55)}`;
        s.push(`M${A}L${B}${pf(A, 1)}${pf(B, -1)}`);
      }
      h.push(`<span class="mass ${art}" style="left:${m.x + n.x * d}px;top:${m.y + n.y * d}px">${mit(text, "m")}</span>`);
    };
    for (const q of lage.hindernis ?? []) {
      const c = [q.x + q.b / 2, q.y + q.h / 2];
      mass([q.x, q.y + q.h], [q.x + q.b, q.y + q.h], c, q.b, "still");
      mass([q.x, q.y], [q.x, q.y + q.h], c, q.h, "still");
    }
    zug.weiden.forEach((w, i) => {
      const c = [w.x + w.b / 2, w.y + w.h / 2], andere = zug.weiden[1 - i];
      const stoert = (x, y) => (andere && x > andere.x - 1 && x < andere.x + andere.b + 1 && y > andere.y - 1 &&
        y < andere.y + andere.h + 1 ? 2 : 0) + (x < -0.2 && lage.wand?.links ? 1 : 0) + (y < -0.2 && lage.wand?.oben ? 1 : 0);
      const unten = stoert(c[0], w.y + w.h + 0.5) <= stoert(c[0], w.y - 0.5) ? w.y + w.h : w.y;
      const links = stoert(w.x - 0.5, c[1]) <= stoert(w.x + w.b + 0.5, c[1]) ? w.x : w.x + w.b;
      mass([w.x, unten], [w.x + w.b, unten], c, w.b);
      mass([links, w.y], [links, w.y + w.h], c, w.h);
      if (lage.arten.length > 1 && phase === "planen") {
        const p = P(w.x + w.b / 2, w.y);
        h.push(`<span class="wer${i === aktiv ? " an" : ""}" style="left:${p.x}px;top:${p.y}px">${NAME[lage.arten[i].art][1]}</span>`);
      }
    });
    if (luecke) {
      const p = P(luecke.x, luecke.y), w = zug.weiden[0], c = P(w.x + w.b / 2, w.y + w.h / 2), l = Math.hypot(c.x - p.x, c.y - p.y) || 1;
      p.x += ((c.x - p.x) / l) * Math.min(l, klein ? 34 : 62); // nach innen, außen steht das Maß
      p.y += ((c.y - p.y) / l) * Math.min(l, klein ? 34 : 62);
      h.push(`<span class="mass fehlt" style="left:${p.x}px;top:${p.y}px">${mit(luecke.n, "m")} ${luecke.n === 1 ? "fehlt" : "fehlen"}</span>`);
    }
    if (phase === "planen" && !fest) {
      for (const [x, y, n] of ecken(zug.weiden[aktiv])) {
        const p = P(x, y);
        h.push(`<i class="griff${gefasst.includes(n) ? " an" : ""}" style="left:${p.x}px;top:${p.y}px"></i>`);
      }
    }
    $("schilder").innerHTML = `<svg class="masse">${zeichneHinweis(P)}<path class="hell" d="${s.join("")}"/><path d="${s.join("")}"/></svg>${h.join("")}`;
  }

  /** Offener Tipp: die gemeinte Weide gestrichelt, Fels und Ufer als Linie */
  function zeichneHinweis(P) {
    if (!hinweis) return "";
    const eck = ({ x, y, b, h }) => [[x, y], [x + b, y], [x + b, y + h], [x, y + h]], zug2 = (l) => l.map((q) => P(...q)).map((p) => `${p.x} ${p.y}`).join("L");
    const linie = (d, art) => `<path class="hell" d="${d}"/><path class="${art}" d="${d}"/>`;
    const kanten = (hinweis.kanten ?? []).map((k) => (k.block ? `M${zug2(eck(k.block))}Z` : `M${zug2([k.von, k.bis])}`)).join("");
    return `<g class="tipp">${kanten ? linie(kanten, "kante") : ""}${hinweis.weide ? linie(`M${zug2(eck(hinweis.weide))}Z`, "soll") : ""}</g>`;
  }

  // ---- Weide ziehen ----
  function setzeWeide(i, w) {
    const alt = zug.weiden[i], probe = (n) => passt(lage, zug.weiden.map((q, k) => (k === i ? n : q)));
    const n = [w, { ...alt, x: w.x, b: w.b }, { ...alt, y: w.y, h: w.h }].find(probe); // stößt sie an die andere Weide, gleitet sie an ihr entlang
    if (!n || ["x", "y", "b", "h"].every((k) => n[k] === alt[k])) return false;
    zug.weiden = zug.weiden.map((q, k) => (k === i ? n : q));
    klang.ton(210, { dauer: 0.05, staerke: 0.07, bis: 150, art: "triangle" });
    zeigeFeld();
    rechnung();
    return true;
  }
  const grenze = (x, a, b) => Math.min(b, Math.max(a, x));
  let zieh = null;
  /** Ecke oder Seite unter dem Finger. Innen reicht der Griff höchstens ein Drittel weit, damit die Mitte immer verschiebt */
  function griffBei(e, innen) {
    const o = $("bild").getBoundingClientRect(), p = { x: e.clientX - o.left, y: e.clientY - o.top };
    const w = zug.weiden[aktiv], E = ecken(w).map(([x, y, n]) => ({ n, ...szene.schirm(x, y) }));
    const kurz2 = Math.min(Math.hypot(E[0].x - E[1].x, E[0].y - E[1].y), Math.hypot(E[0].x - E[2].x, E[0].y - E[2].y));
    let best = null, bd = innen ? Math.min(36, kurz2 / 3) : 36;
    for (const q of E) {
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d < bd) (bd = d), (best = q.n);
    }
    if (best) return best;
    bd = innen ? Math.min(22, kurz2 / 4) : 22;
    for (const [a, b, n] of [["lo", "ro", "o"], ["lu", "ru", "u"], ["lo", "lu", "l"], ["ro", "ru", "r"]]) {
      const A = E.find((q) => q.n === a), B = E.find((q) => q.n === b), l2 = (B.x - A.x) ** 2 + (B.y - A.y) ** 2,
        k = grenze(((p.x - A.x) * (B.x - A.x) + (p.y - A.y) * (B.y - A.y)) / l2, 0, 1);
      const d = Math.hypot(A.x + k * (B.x - A.x) - p.x, A.y + k * (B.y - A.y) - p.y);
      if (d < bd) (bd = d), (best = n);
    }
    return best;
  }
  const drin = (w, p) => p.x >= w.x && p.x <= w.x + w.b && p.y >= w.y && p.y <= w.y + w.h;
  r.hoer($("bild"), "pointerdown", (e) => {
    if (phase !== "planen" || zieh || fest) return;
    const p = szene.feldpunkt(e);
    if (!p) return;
    let teil = griffBei(e, drin(zug.weiden[aktiv], p));
    if (!teil) {
      const anders = zug.weiden.findIndex((w, i) => i !== aktiv && drin(w, p));
      if (anders >= 0) {
        aktiv = anders;
        teil = griffBei(e, true) ?? "alles";
        zeigeFeld();
      } else teil = drin(zug.weiden[aktiv], p) ? "alles" : "bis";
    }
    zieh = { id: e.pointerId, teil, p, w: zug.weiden[aktiv] };
    gefasst = teil.length === 2 ? teil : "";
    try {
      $("bild").setPointerCapture(e.pointerId);
    } catch {} // Prüfskripte schicken eigene Ereignisse
    if (teil === "bis") bewege(e);
    schilder();
  });
  function bewege(e) {
    if (!zieh || e.pointerId !== zieh.id || phase !== "planen") return;
    const p = szene.feldpunkt(e);
    if (!p) return;
    const { w, teil } = zieh, dx = Math.round(p.x - zieh.p.x), dy = Math.round(p.y - zieh.p.y);
    let l = w.x, re = w.x + w.b, o = w.y, u = w.y + w.h;
    if (teil === "alles") {
      const x = grenze(w.x + dx, 0, lage.b - w.b), y = grenze(w.y + dy, 0, lage.h - w.h);
      return void setzeWeide(aktiv, { ...w, x, y });
    }
    if (teil === "bis") {
      // Tippen neben die Weide: Sie wächst bis zum getroffenen Kästchen
      l = Math.min(l, Math.floor(p.x));
      re = Math.max(re, Math.ceil(p.x));
      o = Math.min(o, Math.floor(p.y));
      u = Math.max(u, Math.ceil(p.y));
      if (p.x < -0.8 || p.y < -0.8 || p.x > lage.b + 0.8 || p.y > lage.h + 0.8) return;
    }
    if (teil.includes("l") && teil !== "alles") l = grenze(w.x + dx, 0, re - MIN);
    if (teil.includes("r")) re = grenze(re + dx, l + MIN, lage.b);
    if (teil.includes("o")) o = grenze(o + dy, 0, u - MIN);
    if (teil.includes("u")) u = grenze(u + dy, o + MIN, lage.h);
    l = Math.max(0, l);
    o = Math.max(0, o);
    setzeWeide(aktiv, { x: l, y: o, b: Math.min(lage.b, re) - l, h: Math.min(lage.h, u) - o });
  }
  r.hoer($("bild"), "pointermove", bewege);
  for (const art of ["pointerup", "pointercancel"])
    r.hoer($("bild"), art, (e) => {
      if (zieh?.id !== e.pointerId) return;
      const vorher = zieh.w;
      zieh = null;
      gefasst = "";
      schilder();
      if (vorher !== zug.weiden[aktiv]) tippPruefen(); // erst beim Loslassen, sonst ginge der Tipp unterwegs zu
    });

  // ---- Bedienfeld ----
  const ziel = () => lage.ziel.map((n, i) => tiere(n, lage.arten[i].art)).join(" und ");
  const nochSommer = () => `${lage.sommer} ${lage.sommer === 1 ? "Sommer" : "Sommern"}`;
  function aufgabe() {
    const d = lage.duerre, extra = lage.extra ? ` Volle Weide: ${taler(lage.extra)} extra.` : "";
    if (d?.sommer === stand.nr) return `Dürre: Diesen Sommer braucht jedes Schaf ${m2(d.gras)} Gras. Ziel: ${ziel()}.`;
    if (d?.sommer === stand.nr + 1) return `Nächsten Sommer ist Dürre, dann braucht jedes Schaf ${m2(d.gras)}. Ziel: ${ziel()}.`;
    if (d && d.sommer > stand.nr) return `Ziel: ${ziel()} nach ${nochSommer()}. Im ${ORDNUNG(d.sommer)} Sommer braucht jedes Schaf ${m2(d.gras)}.`;
    return stand.nr === 1 && level.neu ? `${level.neu} Ziel: ${ziel()} nach ${nochSommer()}.` : `Ziel: ${ziel()} nach ${nochSommer()}.${extra}`;
  }
  function plan() {
    r.zaehler(`<span class="lang">Sommer ${stand.nr} von ${lage.sommer}</span><span class="kurz">${stand.nr}/${lage.sommer}</span>`);
    r.satz(aufgabe());
    const knopf = (d, art, was) => `<button class="taste rund" data-art="${art}" data-d="${d}" type="button"
      aria-label="${was} ${d < 0 ? "weniger" : "mehr"}">${d < 0 ? "−" : "+"}</button>`;
    const zeilen = lage.arten
      .map((a, i) => {
        const [ein, viele] = NAME[a.art], g = bedarf(lage, i, stand.nr);
        return `<div class="zeile"><p class="was"><b>${viele}</b>
          <small>kostet ${taler(a.preis)},
          braucht ${m2(g)}<span class="lang"> Gras</span>, bringt ${taler(a.ertrag)}</small></p>
          <div class="mitte"><span class="da" ${stand.tiere[i] ? "" : "hidden"}>${stand.tiere[i]}${op("+")}</span>
          ${knopf(-1, i, "ein " + ein)}<output id="kauf${i}">0</output>${knopf(1, i, "ein " + ein)}</div>
          <span class="preis" id="preis${i}"></span></div>`;
      })
      .join("");
    $("feld").innerHTML = `<div class="buch${lage.messen ? " messen" : ""}">
        <div class="zeile"><p class="was"><b>Zaun</b><small>1\u202fm kostet ${taler(lage.zaunpreis)}</small></p>
          <div class="mitte">${lage.messen
            ? `<span class="da" ${stand.zaun ? "" : "hidden"}>${mit(stand.zaun, "m")}${op("+")}</span>
              ${knopf(-1, "zaun", "ein Meter Zaun")}<output id="kaufzaun"></output>${knopf(1, "zaun", "ein Meter Zaun")}`
            : '<span id="zaun"></span>'}</div><span class="preis" id="zaunpreis"></span></div>${zeilen}</div>
      <div class="kasse"><p><span>Geld</span><b>${taler(stand.geld)}</b></p><p id="rest"></p>
        <button class="haupt" id="los" type="button">Sommer starten</button></div>`;
    rechnung();
    if (!$("feld").style.minHeight) platzFuerBilanz();
    haltHoehe();
  }
  /** Die Rechnung nach dem Sommer ist oft höher als der Einkauf: ihre Höhe gleich mit reservieren */
  function platzFuerBilanz() {
    const probe = sommer(lage, stand, { ...zug, kauf: lage.arten.map(() => 9), zaun: 99 }).bilanz, alt = [$("feld").innerHTML, $("satz").innerHTML];
    $("feld").innerHTML = bilanzHtml({ ...probe, extra: 0 }, "");
    $("satz").innerHTML = habeZiel(lage.ziel);
    $("feld").style.minHeight = $("feld").offsetHeight + "px"; // am Feld, denn die Höhe von #pult verwaltet der Rahmen
    [$("feld").innerHTML, $("satz").innerHTML] = alt;
  }
  /** Bedienfeld wird während der Partie nie niedriger, sonst springt die Bühne */
  function haltHoehe() {
    const p = $("pult");
    p.style.minHeight = p.offsetHeight + "px";
    szene.stelle();
  }
  function rechnung() {
    if (phase !== "planen") return;
    const k = kosten(lage, stand, zug);
    if (lage.messen) $("kaufzaun").innerHTML = mit(zug.zaun, "m");
    else $("zaun").innerHTML = `${mit(k.zaun, "m")}${stand.zaun ? `<small>${mit(stand.zaun, "m")} hast du schon</small>` : ""}`;
    $("zaunpreis").textContent = taler(k.zaungeld);
    lage.arten.forEach((a, i) => {
      $("kauf" + i).textContent = zug.kauf[i];
      $("preis" + i).textContent = taler(k.tiere[i]);
    });
    for (const b of $("feld").querySelectorAll("[data-art]")) {
      const i = b.dataset.art;
      const [n, preis] = i === "zaun" ? [zug.zaun, lage.zaunpreis] : [zug.kauf[i], lage.arten[i].preis];
      b.disabled = +b.dataset.d < 0 ? n === 0 : k.rest < preis;
    }
    $("rest").innerHTML = k.rest < 0 ? `<span>es fehlen</span><b>${taler(-k.rest)}</b>` : `<span>übrig</span><b>${taler(k.rest)}</b>`;
    $("rest").classList.toggle("fehlt", k.rest < 0);
    $("los").classList.toggle("zu", !!einwand(lage, stand, zug));
    if ($("satz").classList.contains("meldung")) r.satz(aufgabe());
  }
  function kaufe(i, d) {
    if (phase !== "planen") return false;
    if (i === "zaun") {
      const m = zug.zaun + d;
      if (m < 0 || (d > 0 && kosten(lage, stand, zug).rest < lage.zaunpreis)) return false;
      zug.zaun = m;
      klang.ton(d > 0 ? 250 : 200, { dauer: 0.06, staerke: 0.12, bis: 160, art: "triangle" });
      zeigeFeld();
      rechnung();
      tippPruefen();
      return true;
    }
    const n = zug.kauf[i] + d;
    if (n < 0 || (d > 0 && kosten(lage, stand, zug).rest < lage.arten[i].preis)) return false;
    zug.kauf = zug.kauf.map((k, j) => (j === i ? n : k));
    if (i !== aktiv) aktiv = i;
    if (d > 0) maeh(0.05, lage.arten[i].art);
    else klang.tipp();
    zeigeFeld();
    rechnung();
    if (fuehrt && n * bedarf(lage, i, stand.nr) > grasflaeche(lage, zug.weiden[i])) {
      const g = bedarf(lage, i, stand.nr);
      r.satz(`${tiere(n, lage.arten[i].art)} brauchen ${formel(`${n}${mal}${m2(g)}${gleich}${m2(n * g)}`)}. So viel Gras ist hier nicht.`, true);
    }
    tippPruefen();
    return true;
  }
  const maeh = (staerke = 0.08, art = "schaf", nach = 0) => {
    const h = (art === "ziege" ? 520 : 390) * (0.9 + Math.random() * 0.2);
    for (let i = 0; i < 5; i++) klang.ton(h * (i % 2 ? 0.94 : 1),
      { dauer: 0.1, staerke: staerke * (1 - i * 0.12), art: "sawtooth", bis: h * 0.9, nach: nach + i * 0.065 });
  };
  const welche = (b) => (b.dataset.art === "zaun" ? "zaun" : +b.dataset.art);
  // Halten kauft weiter
  let halte = null;
  const loslassen = () => {
    clearTimeout(halte);
    halte = null;
  };
  r.hoer($("feld"), "pointerdown", (e) => {
    const b = e.target.closest?.("[data-art]");
    if (!b || b.disabled) return;
    loslassen();
    const tu = () => {
      if (kaufe(welche(b), +b.dataset.d)) halte = setTimeout(tu, 130);
    };
    halte = setTimeout(tu, 450);
  });
  for (const art of ["pointerup", "pointercancel", "pointerleave"]) r.hoer($("blatt"), art, loslassen);
  r.hoer($("feld"), "click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.art) kaufe(welche(b), +b.dataset.d);
    else if (b.id === "los") performance.now() - geblaettert > 500 && los(); // Doppeltipp auf „Nächster Frühling“
    else if (b.id === "weiter") naechster();
    else if (b.id === "vorn") nochmal();
  });

  // ---- Sommer ----
  async function los() {
    if (phase !== "planen") return;
    const w = einwand(lage, stand, zug);
    if (w) {
      klang.schade();
      const satz = { geld: `Es fehlen ${taler(-kosten(lage, stand, zug).rest)}. Nimm weniger Zaun oder weniger Tiere.`,
        zaun: "Bestelle zuerst Zaun für deine Weide.", tiere: "Kaufe zuerst mindestens ein Schaf." };
      return r.satz(satz[w] ?? satz.tiere, true);
    }
    tippZu();
    const meine = lauf, e = sommer(lage, stand, zug), b = e.bilanz;
    phase = "sommer";
    zieh = null;
    loslassen();
    verlauf.push(b);
    klang.klack();
    $("blatt").classList.add("laeuft");
    r.satz(lage.duerre?.sommer === b.nr ? "Es regnet nicht. Das Gras wächst nur langsam." : "Der Sommer läuft.");
    schilder();
    const stuecke = rundweg(zaunstuecke(lage, zug.weiden)), steht = b.zaun - b.fehlt;
    const rufe = {
      bau: (n) => n % 2 || klang.ton(230, { dauer: 0.05, staerke: 0.12, bis: 150, art: "triangle" }),
      luecke: () => {
        const q = stuecke[steht];
        luecke = { x: q.x + (q.quer ? 0.5 : 0), y: q.y + (q.quer ? 0 : 0.5), n: b.fehlt };
        const eins = b.arten.reduce((s, a) => s + a.durch, 0) === 1;
        r.satz(`Der Zaun ist ${mit(b.fehlt, "m")} zu kurz. ${entlaufen(b)} ${eins ? "läuft" : "laufen"} weg.`, true);
        schilder();
        klang.schade();
        for (let i = 0; i < Math.min(3, b.fehlt); i++) maeh(0.09, "schaf", i * 0.2);
      },
      fressen: () => klang.rausch({ dauer: 1.2, staerke: 0.05, von: 1400, bis: 900, guete: 2 }),
      weg: () => {
        const weg = b.arten.filter((a) => a.weg);
        const tun = weg.length === 1 && weg[0].weg === 1 ? "springt" : "springen";
        r.satz(`Das Gras ist alle. ${weg.map((a) => tiere(a.weg, a.art)).join(" und ")} ${tun} in den Garten nebenan.`, true);
        for (let i = 0; i < Math.min(4, weg[0].weg + 1); i++) maeh(0.09, weg[0].art, i * 0.22);
      },
      schur: () => r.satz("Die Schur bringt Geld."),
      wolle: (i) => klang.fang(Math.min(10, i)),
    };
    const ganz = await szene.sommer(
      b.arten.map((a, i) => ({ art: a.art, ...teileGras(graszellen(lage, zug.weiden[i]), a.je, a.satt), weg: a.weg, durch: a.durch })),
      { bau: lage.messen ? { weg: stuecke, n: steht, vorrat: b.vorrat } : null, duerre: lage.duerre?.sommer === b.nr,
        tempo: partien ? 1.5 : b.nr > 1 ? 1.2 : 1, schritt: (n, i) => meine === lauf && rufe[n]?.(i) },
    );
    if (!ganz || meine !== lauf) return;
    stand = e.stand;
    $("blatt").classList.remove("laeuft");
    if (stand.tiere.every((n) => !n) || stand.nr > lage.sommer) return schluss();
    phase = "bilanz";
    tippZu(); // „Der Sommer läuft gerade“
    bilanz(b);
  }
  const entlaufen = (b) => b.arten.filter((a) => a.durch).map((a) => tiere(a.durch, a.art)).join(" und ");
  /** Rechnung zur Weide einer Herde, zeilenweise */
  function rechne(a) {
    const w = a.weide, prod = (q) => `${mit(q.b, "m")}${mal}${mit(q.h, "m")}`;
    const A = `${v("A")}${gleich}${prod(w)}${a.luecken.map((q) => op("−") + prod(q)).join("")}<wbr>${gleich}${m2(a.gras)}`;
    const rest = a.gras % a.je, teile = `${a.gras}${durch}${a.je}${gleich}${a.platz}${rest ? ` Rest ${rest}` : ""}`;
    return [A, teile];
  }
  function urteil(a) {
    const fort = a.weg === 1 ? `1 ${NAME[a.art][0]} war zu viel und ist weg.` : `${a.weg} waren zu viel und sind weg.`;
    if (a.durch && !a.satt) return `Alle ${NAME[a.art][1]} sind weg.`;
    if (a.weg) return `Das Gras reicht für ${tiere(a.platz, a.art)}. ${fort}`;
    if (a.frei) return `Das Gras reicht für ${tiere(a.platz, a.art)}. ${a.frei === 1 ? "1 Platz blieb" : `${a.frei} Plätze blieben`} frei.`;
    return a.voll
      ? `Das Gras reicht genau für ${a.platz > 1 ? "deine " : ""}${tiere(a.platz, a.art)}.`
      : `Das Gras reicht für ${tiere(a.platz, a.art)}.`;
  }
  /** Zaun als Summe der Seiten. Steht ringsum Zaun, ist das der Umfang */
  function zaunzeile(b, dazu) {
    const [w] = b.arten.map((a) => a.weide), ganz = b.arten.length === 1 && b.zaun === 2 * (w.b + w.h);
    return zeile(ganz ? "Umfang" : "Zaun", zaunsumme(b), dazu);
  }
  function zaunsumme(b) {
    const l = seiten(zaunstuecke(lage, b.arten.map((a) => a.weide))).map((n) => mit(n, "m"));
    return l.length > 1 ? `${l.join("<wbr>" + op("+"))}<wbr>${gleich}${mit(b.zaun, "m")}` : l.join("");
  }
  const zeile = (wort, mathe, dazu = "") => `<p class="reihe"><span>${wort}</span><span class="mathe">${mathe}</span><span>${dazu}</span></p>`;
  const habeZiel = (n) => `Du hast ${n.map((k, i) => tiere(k, lage.arten[i].art)).join(" und ")}. Ziel: ${ziel()}.`;
  function bilanzHtml(b, warnung) {
    const eine = b.arten.length === 1, herden = b.arten.map((a) => {
      const [A, teile] = rechne(a), name = NAME[a.art][1];
      return `<div class="herde">${zeile(eine ? "Gras" : name, A)}${zeile(eine ? name : "", teile, urteil(a))}</div>`;
    }).join("");
    const einer = b.arten.reduce((n, a) => n + a.durch, 0) === 1;
    const zuKurz = b.fehlt ? `Der Zaun war ${mit(b.fehlt, "m")} zu kurz. ${entlaufen(b)} ${einer ? "lief" : "liefen"} weg.` : "";
    const knoepfe = warnung
      ? `<div class="knoepfe"><button class="taste" id="weiter" type="button">Weiter</button>
        <button class="haupt" id="vorn" type="button">Von vorn</button></div>`
      : '<button class="haupt" id="weiter" type="button">Nächster Frühling</button>';
    return `<div class="bilanz${eine ? "" : " zwei"}"><div class="herde">${zaunzeile(b, zuKurz)}</div>${herden}${warnung}</div>
      <div class="kasse"><p><span>${eine ? "Wolle" : "Ertrag"}</span><b>+\u202f${taler(b.wolle)}</b></p>
      <p class="${b.extra ? "" : "nichts"}"><span>${b.extra > lage.extra ? "Volle Weiden" : "Volle Weide"}</span>
        <b>${b.extra ? "+\u202f" : ""}${taler(b.extra)}</b></p>
      <p><span>Geld</span><b>${taler(b.rest + b.wolle + b.extra)}</b></p>
      ${knoepfe}</div>`;
  }
  function bilanz(b) {
    let warnung = "";
    if (!erreichbar(lage, stand)) {
      const g = rueckblick(lage, verlauf), schonGesagt = !g || (g.b === b && ["weg", "luecke", "frei"].includes(g.was));
      warnung = `<p class="zu">${schonGesagt ? `So sind ${ziel()} nicht mehr zu schaffen.`
        : `${grund(g, g.b === b)} ${ziel()} sind so nicht mehr zu schaffen.`}</p>`;
    }
    if (b.arten.some((a) => a.weg || a.durch)) klang.schade();
    else klang.glocke(b.extra ? 880 : 660);
    if (b.extra) {
      szene.freue(1.4);
      klang.fang(7);
    }
    r.satz(habeZiel(stand.tiere));
    $("feld").innerHTML = bilanzHtml(b, warnung);
    schilder();
    ($("vorn") ?? $("weiter")).focus({ preventScroll: true });
  }
  let geblaettert = 0;
  async function naechster() {
    if (phase !== "bilanz") return;
    tippZu();
    geblaettert = performance.now();
    phase = "planen";
    klang.wusch();
    luecke = null;
    zug = { weiden: stand.weiden, kauf: lage.arten.map(() => 0), zaun: 0 };
    plan();
    const f = szene.fruehling();
    zeigeFeld();
    await f;
  }

  // ---- Schluss ----
  /** Satz zum Rückblick. jetzt = gerade eben, sonst mit Angabe des Sommers */
  function grund(g = rueckblick(lage, verlauf), jetzt = false) {
    if (!g) return "";
    const a = g.b.arten[g.i], im = `Im ${ORDNUNG(g.nr)} Sommer`, mehr = (n, viele) => (n === 1 ? "" : viele);
    if (g.was === "weg") {
      const brauchen = `${tiere(a.herde - a.durch, a.art)} brauchen ${m2((a.herde - a.durch) * a.je)} Gras`;
      return `${im} ${a.weg === 1 ? "ist" : "sind"} ${tiere(a.weg, a.art)} weggelaufen: ${brauchen}, die Weide hatte ${m2(a.gras)}.`;
    }
    if (g.was === "luecke") return `${im} war der Zaun ${mit(g.b.fehlt, "m")} zu kurz.`;
    if (g.was === "form") {
      return jetzt ? `Mit ${mit(g.b.zaun, "m")} Zaun geht hier mehr Gras.`
        : `${im} hattest du mit ${mit(g.b.zaun, "m")} Zaun ${m2(a.gras)} Gras. Mit gleich viel Zaun geht mehr.`;
    }
    if (g.was === "frei") return `${im} blieb${mehr(a.frei, "en")} ${a.frei === 1 ? "1 Platz" : `${a.frei} Plätze`} auf der Weide frei.`;
    if (g.was === "vorrat") {
      const n = Math.min(g.b.neu, g.b.vorrat - g.b.zaun);
      return jetzt ? `${mit(n, "m")} Zaun ${n === 1 ? "war" : "waren"} zu viel.` : `${im} ${n === 1 ? "war" : "waren"} ${mit(n, "m")} Zaun zu viel.`;
    }
    return jetzt ? `${taler(g.b.rest)} blieben liegen.` : `${im} blieben ${taler(g.b.rest)} liegen.`;
  }
  function schluss() {
    phase = "ende";
    tippZu();
    const n = stand.tiere, gut = stand.nr > lage.sommer && amZiel(lage, n), habe = n.map((k, i) => tiere(k, lage.arten[i].art)).join(" und ");
    const b = verlauf.at(-1), eine = lage.arten.length === 1, best = eine ? bestwert() : 0;
    schilder();
    const summe = b.fehlt ? `<p class="mathe"><span class="eng">${zaunsumme(b)}</span></p>` : "";
    const rechnungen = summe + b.arten.map((a) => `<p class="mathe">${rechne(a).map((z) => `<span class="eng">${z}</span>`).join("")}</p>`).join("");
    const g = grund(rueckblick(lage, n.every((k) => !k) ? [b] : verlauf)); // sind alle weg, zählt nur der letzte Sommer
    let text, titel;
    if (gut) {
      const alt = r.lies()[level.id] ?? 0;
      if (eine && !level.zufall && n[0] > alt) r.merke({ [level.id]: n[0] });
      titel = `${habe}, Ziel erreicht`;
      text = eine ? (n[0] >= best ? "Mehr ist hier nicht möglich." : `Bestwert: ${tiere(best, lage.arten[0].art)}. ${g}`) : "";
      klang.jubel();
      szene.freue();
      konfetti();
      melde.geschafft?.();
    } else {
      titel = n.every((k) => !k) ? "Alle Tiere sind weg" : `${habe}, Ziel waren ${ziel()}`;
      text = g;
      klang.schade();
      melde.versuch?.();
    }
    const wieder = { text: "Noch einmal", tu: () => nochmal(true) };
    const knoepfe = level.zufall
      ? gut ? [wieder, { text: "Neue Lage", tu: neueLage, haupt: true }] : [{ text: "Neue Lage", tu: neueLage }, { ...wieder, haupt: true }]
      : gut ? [wieder, { text: ort.letztes ? "Zur Übersicht" : "Weiter", tu: () => melde.weiter?.(), haupt: true }] : [{ ...wieder, haupt: true }];
    r.ende({ titel, text: `${rechnungen}<p>${text}</p>`, knoepfe });
  }
  const bestwert = () => (lage.best ??= bestes(lage).tiere);
  function konfetti() {
    if (szene.w.ruhig) return;
    for (const x of [-3, 0, 3]) szene.w.funken([x, 0.6, 0], ["#f4c542", "#e2574c", "#4aa3c7", "#fffaf0", "#7cb342"],
      { n: 26, tempo: 6, dauer: 1.8, groesse: 0.18, hoch: 0.9 });
  }

  // ---- Geführter Anfang ----
  async function erklaere() {
    if (phase !== "planen" || verlauf.length) return lies();
    if (level.id !== "schaefer-1") return kurz();
    partie();
    fuehrt = true;
    const meine = lauf, w = () => zug.weiden[0], fertig = () => phase !== "planen" || meine !== lauf;
    const ecke = () => {
      const q = w(), p = szene.schirm(q.x + q.b, q.y + q.h);
      return { x: p.x - 17, y: p.y - 17, b: 34, h: 34 };
    };
    const haltFest = (ja) => {
      fest = ja; // die Karte rechnet mit 5 m mal 4 m
      schilder();
    };
    await r.fuehre([
      { text: `Du brauchst ${ziel()} nach ${nochSommer()}. Zieh an einer Ecke, bis deine Weide ${mit(5, "m")} lang und ${mit(4, "m")} breit ist.`,
        ziel: ecke, start: () => aufPult(true),
        fertig: () => fertig() || (w().b * w().h === 20 && Math.abs(w().b - w().h) === 1) },
      {
        text: `Innen wachsen ${formel(`${mit(5, "m")}${mal}${mit(4, "m")}${gleich}${m2(20)}`)} Gras, jedes Schaf braucht ${m2(4)}.
          Kaufe so viele Schafe, wie satt werden.`,
        ziel: () => knoepfe(), start: () => (aufPult(false), haltFest(true)), fertig: () => fertig() || zug.kauf[0] === 5,
      },
      { text: `${formel(`20${durch}4${gleich}5`)}, also 5 Schafe. Starte den Sommer und sieh zu.`, ziel: () => $("los"), fertig },
      { start: () => haltFest(false), text: "Die Schafe fressen ihr Gras. Danach werden sie geschoren.",
        fertig: () => phase === "bilanz" || phase === "ende" || meine !== lauf },
      { text: `Ist kein Platz frei und kein Schaf zu viel, ist die Weide voll. Dafür gibt es ${taler(lage.extra)} extra.
        Im Frühling steckst du den alten Zaun kostenlos um.`, ziel: () => $("weiter"), weiter: "Alles klar" },
    ]);
    if (!hinweis && !r.fuehrt()) aufPult(false);
    if (meine !== lauf) return;
    fuehrt = false;
    if (fest) haltFest(false);
  }
  /** Rechteck knapp um die Knöpfe − und + einer Zeile */
  const knoepfe = (art = 0) => {
    const l = [...$("feld").querySelectorAll(`[data-art="${art}"]`)].map((b) => b.getBoundingClientRect()), o = r.wurzel.host.getBoundingClientRect();
    return l.length ? { x: l[0].left - o.left + 2, y: l[0].top - o.top + 2, b: l[1].right - l[0].left - 4, h: l[0].height - 4 } : null;
  };
  /** Handy: Die Karte liegt auf dem Bedienfeld, die Weide bleibt frei */
  const aufPult = (ja) => $("blatt").classList.toggle("zeigt", ja);
  /** Anfang eines anderen Levels: dieselben Handgriffe ohne vorgegebene Maße */
  function kurz() {
    const meine = lauf, alt = zug.weiden, fertig = () => phase !== "planen" || meine !== lauf;
    $("blatt").classList.toggle("unten", !!lage.messen); // Handy quer: Karte unter die Zeilen, die gerade dran sind
    void r.fuehre([
      { text: "Zieh an den Ecken der Weide oder verschiebe sie. Gras gibt es nur innerhalb des Zauns.",
        start: () => aufPult(true), fertig: () => fertig() || zug.weiden !== alt },
      ...(lage.messen ? [{ text: `Bestelle den Zaun: Zähle alle Seiten zusammen, an denen kein Fels und kein Wasser ist.
        Für jeden Meter, der fehlt, läuft ein Tier weg.`, ziel: () => knoepfe("zaun"), start: () => aufPult(false), fertig: () => fertig() || zug.zaun > 0 }] : []),
      {
        text: `Länge mal Breite gibt die Quadratmeter Gras. Ein Schaf braucht ${m2(bedarf(lage, 0, stand.nr))}.
          Kaufe so viele Schafe, wie satt werden.`,
        ziel: () => knoepfe(), start: () => aufPult(false), fertig: () => fertig() || zug.kauf.some((k) => k > 0),
      },
      { start: () => $("blatt").classList.remove("unten"), text: "Passt alles? Dann starte den Sommer und sieh zu.", ziel: () => $("los"), fertig },
    ]).then(() => hinweis || r.fuehrt() || aufPult(false));
  }
  /** mitten in der Partie: nur zum Nachlesen */
  function lies() {
    $("blatt").classList.remove("unten");
    void r.fuehre([
      { text: `Länge mal Breite gibt die Quadratmeter Gras. Ein Schaf braucht ${m2(lage.arten[0].gras)}.
        Ist zu wenig Gras da, laufen die übrigen weg.`, weiter: "Weiter" },
      { text: `Satte Tiere bringen Geld. Ist kein Platz frei und kein Tier zu viel, gibt es ${taler(lage.extra)} extra.`, weiter: "Weiter" },
      { text: "Im Frühling darfst du den alten Zaun kostenlos umstecken und bezahlst nur neue Meter.",
        weiter: "Alles klar" },
    ]);
  }

  r.beiMass(() => {
    $("blatt").style.setProperty("--pult", $("pult").offsetHeight + "px");
    $("blatt").style.setProperty("--satz", $("satz").offsetHeight + "px"); // Platz für die Erklärkarte darüber
    schilder();
  });
  // Gedreht: Das Fenster meldet sich vor dem Rahmen. Erst die neue Höhe reservieren, sonst hält er die alte für immer fest
  r.hoer(window, "resize", () => {
    if (!lage || phase === "leer") return;
    $("pult").style.minHeight = $("feld").style.minHeight = "";
    if (phase === "planen" || phase === "sommer") platzFuerBilanz();
  });
  let mass = "";
  r.beiMass(() => {
    const neu = $("blatt").clientWidth + "x" + $("blatt").clientHeight;
    if (neu === mass || phase !== "planen") return;
    mass = neu;
    $("pult").style.minHeight = $("feld").style.minHeight = "";
    platzFuerBilanz();
    haltHoehe();
  });

  const warte = async (f) => {
    while (!f()) await new Promise((t) => setTimeout(t, 30));
  };
  return {
    starte,
    halt() {
      lauf++;
      phase = "leer";
      loslassen();
      szene.halt();
    },
    probe: {
      stand: () => ({
        level: level?.id, phase, nr: stand?.nr, geld: stand?.geld, zaun: stand?.zaun, tiere: stand?.tiere, weiden: zug?.weiden, kauf: zug?.kauf,
          fuehrt, lauf, raffer, bestellt: zug?.zaun,
        ziel: lage?.ziel, bilanz: verlauf.at(-1) ?? null, rest: lage && kosten(lage, stand, zug).rest,
      }),
      lage: () => lage,
      raffer: (x) => szene.w.raffer((raffer = x)),
      /** Feldpunkt → Pixel, für echte Mausklicks */
      punkt: (x, y) => szene.schirm(x, y),
      weide: (i, w) => setzeWeide(i, w),
      kaufe,
      saat: (n) => ((saat = n), partie()),
      schau: (min, max, richtung) => szene.w.zeige({ min, max, richtung }),
      /** spielt die Musterlösung über dieselben Wege wie das Kind */
      async loese() {
        if (phase !== "planen" || verlauf.length) partie();
        const meine = lauf;
        for (const z of muster(lage)) {
          await warte(() => phase === "planen" || meine !== lauf);
          if (meine !== lauf) return false;
          // zwei Weiden: erst beide klein, dann nacheinander auf ihr Maß
          if (z.weiden.length > 1) zug.weiden = z.weiden.map((w) => ({ ...w }));
          else setzeWeide(0, z.weiden[0]);
          for (let k = 0; lage.messen && k < z.zaun; k++) kaufe("zaun", 1);
          z.kauf.forEach((n, i) => {
            for (let k = 0; k < n; k++) kaufe(i, 1);
          });
          zeigeFeld();
          rechnung();
          await los();
          if (phase === "bilanz") await naechster();
        }
        return amZiel(lage, stand.tiere);
      },
      element: r.wurzel,
    },
  };
}
