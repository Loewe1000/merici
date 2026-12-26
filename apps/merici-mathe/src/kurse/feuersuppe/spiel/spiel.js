// Ablauf und Bedienung: schöpfen, zurückschütten, servieren. Rechnen tut regeln.js, zeigen szene.js.
import { bruch, formel } from "../../spielwerk/satz.js";
import { neueSaat } from "../../spielwerk/zufall.js";
import * as R from "./regeln.js";
import { rat } from "./tipps.js";
import { bilanz, gaesteWort, ml, NAMEN, proz, prozentHtml, rechnung, sorten, urteil, wunsch } from "./worte.js";

const bild = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`,
  FROH = bild('<circle cx="12" cy="12" r="9"/><path d="M8 14c1.6 2.6 6.4 2.6 8 0M9 9.4v.1M15 9.4v.1"/>'),
  GAST = bild('<circle cx="12" cy="8" r="4"/><path d="M4.5 20c.6-4.4 3.4-6.4 7.5-6.4s6.900 2 7.500 6.400"/>'),
  NAPF = bild('<path d="M3 11h18c0 5-3.600 8-9 8s-9-3-9-8zM9 7.500c-1-1.200 1-2 0-3.500M14 7.500c-1-1.200 1-2 0-3.500"/>'),
  CHILI = bild(
    '<path class="rot" d="M7.500 8.500c3-1.600 7-1 7.800 2 .9 3.600-2.600 8.200-9.300 9.500 3.300-3 2.300-6 1-7.700-.8-1.200-.6-3 .5-3.800z"/>' +
    '<path d="M13.500 8c.2-2 1.600-3.300 3.700-3.600"/>'),
  KELLE = bild('<path d="M3 13h10c0 3.600-2.200 6-5 6s-5-2.400-5-6zM12.600 13C14 9 16 6 20 4"/>');

export function baueSpiel(r, szene) {
  const { $, klang, melde, wurzel } = r;
  $("feld").innerHTML = `<div id="streifen"><div id="balken" role="group" aria-label="Schüssel"></div>` +
    `<div id="skala"></div></div><button id="los" class="haupt" type="button"></button>`;
  let level = null, ort = {},
    lage = null, // Daten des Levels, beim Zufall die gezogene Lage
    s = null, sorte = [], ging = [],
    phase = "leer", // mischt, isst, gegessen, wechselt, ende
    nr = 0, // Laufnummer: Abläufe einer alten Schicht hören auf
    takt = 0, // mit jedem Gast beginnen die Tipps wieder bei Stufe 1
    gemeint = [], // Töpfe, die der offene Tipp meint
    nurTopf = null, zuletzt = -1e9, gedrueckt = -1e9, unterwegs = Promise.resolve();

  // ---------- Schicht ----------
  function starte(l, o = {}) {
    level = l;
    ort = o;
    r.titel(l.name, l.zufall ? 0 : o.nummer);
    if (l.zufall) lage = R.zufallsabend(neueSaat());
    beginne(o.erklaeren);
  }
  const fest = (t) => t.replace(/(\d) (%|ml)/g, "$1\u202f$2"); // Zahl und Einheit bleiben in einer Zeile
  const erinnerung = () => `Mach mindestens ${s.ziel} von ${s.gaeste.length} Gästen zufrieden.`;
  /** Ab Level 4 hat ein Level mehrere Abende. Ist ein Gast bedient, kommt beim nächsten Versuch der nächste Abend dran:
      Gemerkte Mischungen helfen dann nicht. */
  const abendNr = () => (r.lies().abend ?? {})[level.id] ?? 0;
  /** Tippstufe 2 oder 3 zum Gast, der gerade dran ist */
  function stufe(n) {
    return {
      text() {
        if (phase === "ende") return "Der Abend ist vorbei. Beim nächsten passen die Tipps wieder zu deinen Gästen.";
        if (phase !== "mischt") return "Dieser Gast ist schon bedient. Beim nächsten Gast passt der Tipp wieder.";
        const t = rat(s, n);
        markiere(t.toepfe);
        return t.text;
      },
      zu: () => markiere([]),
    };
  }
  function markiere(toepfe) {
    gemeint = toepfe;
    $("schilder").querySelectorAll(".topf").forEach((x, i) => x.classList.toggle("gemeint", gemeint.includes(i)));
  }
  function hilfe() {
    takt++;
    r.hilfe({ tipp: [fest(level.tipp) + " ".repeat(takt % 2), stufe(2), stufe(3)], erklaerung: () => void fuehrung(),
      mehr: [{ text: "Neu beginnen", tu: () => beginne() }] });
  }
  function beginne(einfuehrung = false) {
    nr++;
    if (!level.zufall) lage = R.abend(level, abendNr());
    r.karteZu();
    r.ende(null);
    s = R.neueSchicht(lage);
    sorte = sorten(lage.toepfe);
    nurTopf = null;
    ging = [];
    phase = "mischt";
    szene.decke({ toepfe: s.toepfe.map((t, i) => ({ sorte: sorte[i], anteil: 1 })), gaeste: s.gaeste.map((g) => g.art), schuessel: R.dran(s).ml,
      inhalt: fuellung() });
    ging.push(true);
    r.satz(level.zufall ? erinnerung() : lage === level ? fest(level.text) : `Andere Schüsseln und Wünsche als beim letzten Mal. ${erinnerung()}`);
    hilfe();
    $("blatt").classList.remove("zeigt");
    schilder();
    male();
    if (einfuehrung) return void fuehrung();
    const gesehen = r.lies().gesehen ?? [];
    if (level.neu && !gesehen.includes(level.id)) {
      r.merke({ gesehen: [...gesehen, level.id] });
      void r.karte(fest(level.neu), { knopf: "Los" });
    }
  }
  const fuellung = () => R.inhalt(s) / R.dran(s).ml;
  function male() {
    r.zaehler(`<span class="paar" role="text" aria-label="${s.zufrieden} von ${s.ziel} Gästen zufrieden">${FROH}` +
      `${s.zufrieden > s.ziel ? `${s.zufrieden}, Ziel ${s.ziel}` : `${s.zufrieden} von ${s.ziel}`}</span>` +
      `<span class="paar" role="text" aria-label="noch ${gaesteWort(R.offen(s))}">${GAST}${R.offen(s)}</span>`);
    const knapp = phase !== "ende" && s.zufrieden + R.offen(s) === s.ziel && R.offen(s) > 0;
    $("zaehler").classList.toggle("knapp", knapp);
    balken();
    const los = $("los");
    los.textContent = phase === "mischt" ||
      phase === "isst" ? "Servieren" : !R.offen(s) ? "Feierabend" : R.stand(s) === "verloren" ? "Weiter" : "Nächster Gast";
    los.disabled = phase === "mischt" ? !R.kannServieren(s) : phase !== "gegessen";
  }

  // ---------- Streifen: der ganze Streifen ist die ganze Schüssel ----------
  const lauf = (teile, tu) => { let x = 0; return teile.map((t) => { const e = tu(t, x); x += t.b; return e; }).join(""); };
  const stueck = (klasse, x, b, inhalt = "", mehr = "") =>
    `<${mehr ? "button type=\"button\"" : "div"} class="${klasse}" style="left:${x}%;width:${b}%" ${mehr}>${inhalt}</${mehr ? "button" : "div"}>`;
  function balken() {
    if (phase !== "mischt") return;
    const g = R.dran(s), voll = g.ml, teile = [];
    if (g.drin) teile.push({ b: (g.drin.ml / voll) * 100, sorte: "gast", ml: g.drin.ml, p: g.drin.p });
    s.mix.forEach((n, t) => n && teile.push({ b: ((n * s.kelle) / voll) * 100, sorte: sorte[t], ml: n * s.kelle, t }));
    const frei = R.platz(s), belegt = 100 - (frei / voll) * 100;
    const px = $("balken").clientWidth / 100, eng = (b) => (b * px < 88 ? "eng" : "");
    let html = lauf(teile, (t, x) => stueck(`teil ${t.sorte} ${t.t === undefined ? "" : eng(t.b)}`, x, t.b,
      `<span>${ml(t.ml)}</span>${t.t === undefined ? "" : "<i>−</i>"}`,
      t.t === undefined ? "" : `data-t="${t.t}" aria-label="Eine Kelle aus dieser Suppe zurückschütten, ${t.ml} ml sind drin"`));
    if (frei) html += stueck("rest", belegt, 100 - belegt,
      (100 - belegt) * px > (g.chili ? 130 : 96) ? `<span>${g.chili ? "Platz für" : "noch"} ${ml(frei)}</span>` : "");
    for (let m = s.kelle; m < voll; m += s.kelle) html += `<u style="left:${(m / voll) * 100}%"></u>`;
    $("balken").innerHTML = html;
    $("balken").className = "";
    $("skala").innerHTML = `<span class="kelle">${KELLE}<span>Kelle ${ml(s.kelle)}</span></span><span class="r">${ml(voll)}</span>`;
  }
  /** Nach dem Servieren: Das Chili trennt sich vom Rest und rückt nach links. So ist der Prozentsatz abzulesen */
  async function zeigeSchaerfe(e, g, meine) {
    const w = szene.w, B = $("balken"),
      t = e.teile.map((x) => ({ b: (x.ml / e.ml) * 100, c: (x.ml * x.p) / e.ml, sorte: x.t < 0 ? "gast" : sorte[x.t] }));
    B.className = "ergebnis";
    B.innerHTML = lauf(t, (x, l) => stueck("ohne", l + x.c, x.b - x.c) + stueck("chili", l, x.c));
    $("skala").innerHTML = "";
    await w.warte(0.4);
    if (meine !== nr) return;
    let c = 0, o = e.prozent;
    const ohne = B.querySelectorAll(".ohne"), chili = B.querySelectorAll(".chili");
    t.forEach((x, i) => {
      chili[i].style.left = c + "%";
      ohne[i].style.left = o + "%";
      c += x.c;
      o += x.b - x.c;
    });
    await w.warte(0.5);
    if (meine !== nr) return;
    const b = Math.max(g.bis - g.von, 0.8), mitte = (g.von + g.bis) / 2;
    B.insertAdjacentHTML("beforeend",
      `<div class="zone" style="left:${Math.min(g.von, 100 - b)}%;width:${b}%"></div>` +
      `<div class="wert" style="left:${e.prozent}%"><span>${prozentHtml(e, g)}</span></div>`);
    $("skala").innerHTML = `<span class="rand">0 %</span><span class="mitte wunschzahl" style="left:${mitte}%">${wunsch(g)}</span>` +
      `<span class="rand r">100 %</span>`;
    for (const x of B.querySelectorAll(".wert > span")) klemme(x, B);
    for (const x of $("skala").querySelectorAll(".mitte")) klemme(x, B);
    const m = $("skala").querySelector(".mitte").getBoundingClientRect();
    for (const x of $("skala").querySelectorAll(".rand")) { // „0 %“ und „100 %“ weichen dem Wunsch
      const q = x.getBoundingClientRect();
      x.hidden = q.right + 8 > m.left && q.left - 8 < m.right;
    }
  }
  /** schiebt ein zentriertes Schild zurück in den Streifen */
  function klemme(x, B) {
    x.style.marginLeft = "";
    const q = x.getBoundingClientRect(), p = B.getBoundingClientRect(), d = Math.max(0, p.left - q.left) - Math.max(0, q.right - p.right);
    if (d) x.style.marginLeft = d * 2 + "px";
  }

  // ---------- Schilder in der Welt ----------
  const topfText = (t) => (t.rezept ? `<b class="rezept">${ml((t.p * t.ml) / 100)} Chili<br>in ${ml(t.ml)}</b>` : `<b>${proz(t.p)}</b>`);
  function wunschHtml(g, kurz = false) {
    const zeile = (i, t) => `<div>${i}<span>${t}</span></div>`;
    if (g.chili) return zeile(CHILI, `<b>${ml(g.chili)} Chili</b>`) + zeile("", `<b>${wunsch(g)}</b>`) + zeile(NAPF, "Menge frei");
    return zeile(NAPF, ml(g.ml)) + zeile(CHILI, `<b>${wunsch(g)}</b>`) +
      (g.drin ? kurz ? `<p>drin ${ml(g.drin.ml)}, ${proz(g.drin.p)}</p>` : `<p>schon drin ${ml(g.drin.ml)}<br>mit ${proz(g.drin.p)} Chili</p>` : "");
  }
  function schilder() {
    const g = s.gaeste, warte = [g[s.i + 1], g[s.i + 2]];
    $("schilder").innerHTML = s.toepfe.map((t) => `<div class="topf">${topfText(t)}<span></span></div>`).join("") +
      `<div class="wunsch dran">${wunschHtml(R.dran(s), r.frei().b < 560)}</div>` +
      warte.map((x) => `<div class="wunsch wartet" ${x ? "" : "hidden"}>${x ? wunschHtml(x, true) : ""}</div>`).join("");
    rest();
    markiere(gemeint);
    lege();
  }
  const rest = () => $("schilder").querySelectorAll(".topf > span").forEach((x, i) => {
    x.innerHTML = s.toepfe[i].rest ? `noch ${ml(s.toepfe[i].rest)}` : "leer";
    x.parentElement.classList.toggle("leer", s.toepfe[i].rest < s.kelle);
  });
  function lege() {
    if (!s) return;
    const o = szene.orte(), S = $("schilder"), an = (e, p) => e && (e.style.left = p.x + "px", e.style.top = p.y + "px");
    S.style.setProperty("--je", o.je + "px");
    S.classList.toggle("empore", o.empore);
    S.querySelectorAll(".topf").forEach((e, i) => o.toepfe[i] && an(e, o.toepfe[i]));
    const B = r.frei().b, d = S.querySelector(".dran"), breit = (e) => e.offsetWidth;
    if (d) an(d, { x: Math.max(o.gast.x, breit(d) + 6), y: o.gast.y });
    const [e1, e2] = S.querySelectorAll(".wartet"), x2 = Math.min(o.warte[1].x, B - breit(e2 ?? S) / 2 - 6);
    an(e2, { x: x2, y: o.warte[1].y });
    an(e1, { x: e2 && !e2.hidden ? Math.min(o.warte[0].x, x2 - (breit(e1) + breit(e2)) / 2 - 3) : o.warte[0].x, y: o.warte[0].y });
    if (!d || !o.empore) return; // hochkant stehen die Wartenden darüber: Abstand halten
    const unten = Math.max(...[e1, e2].filter((e) => e && !e.hidden).map((e) => e.offsetTop + e.offsetHeight / 2), 0),
      fehlt = unten + 5 - (d.offsetTop - d.offsetHeight / 2);
    if (fehlt > 0) an(d, { x: Math.max(o.gast.x, breit(d) + 6), y: o.gast.y + fehlt });
  }
  r.beiMass(() => {
    if (!s) return;
    if (phase !== "ende") schilder();
    balken();
  });

  // ---------- Züge ----------
  function schoepfe(t) {
    if (phase !== "mischt" || (nurTopf !== null && t !== nurTopf)) return;
    if (!R.schoepfe(s, t)) {
      const g = R.dran(s);
      if (s.toepfe[t].rest < s.kelle) r.satz("Dieser Topf ist leer.", true);
      else if (R.platz(s) < s.kelle)
        r.satz(g.chili ? `<span>Mehr als ${ml(g.ml)} passen nicht in die Schüssel.</span>`
          : "Die Schüssel ist voll. Serviere oder schütte etwas zurück.", true);
      return;
    }
    if ($("satz").classList.contains("meldung")) r.satz(erinnerung());
    unterwegs = szene.kelle(t, s.kelle / 100, s.toepfe[t].rest / s.toepfe[t].ml, fuellung());
    rest();
    male();
  }
  function zurueck(t) {
    if (phase !== "mischt" || nurTopf !== null || !R.zurueck(s, t)) return;
    unterwegs = szene.kelle(t, s.kelle / 100, s.toepfe[t].rest / s.toepfe[t].ml, fuellung(), true,
      [...(R.dran(s).drin ? ["gast"] : []), ...s.folge.map((x) => sorte[x])]);
    rest();
    male();
  }
  async function serviere() {
    if (phase !== "mischt" || !R.kannServieren(s)) return;
    const meine = nr, g = R.dran(s), e = R.serviere(s);
    phase = "isst";
    if (s.ergebnisse.length === 1 && lage.fassungen) {
      r.merke({ abend: { ...r.lies().abend, [level.id]: (abendNr() + 1) % (lage.fassungen.length + 1) } });
    }
    if (!r.fuehrt()) r.karteZu();
    $("los").disabled = true;
    $("blatt").classList.add("zeigt");
    await unterwegs;
    if (meine !== nr) return;
    const reagiert = szene.serviere({ gut: "gut", scharf: "scharf", viel: "viel", mild: "mild", wenig: "wenig" }[e.urteil]);
    await szene.w.warte(0.45);
    if (meine !== nr) return;
    r.satz(`<span class="fett">${urteil(e, g)}</span>${rechnung(e, lage.toepfe, g)}`, true);
    await Promise.all([zeigeSchaerfe(e, g, meine), reagiert]);
    if (meine !== nr) return;
    phase = "gegessen";
    male();
    $("los").focus({ preventScroll: true });
  }
  async function weiter() {
    if (phase !== "gegessen") return;
    if (R.stand(s) !== "laeuft") return ende();
    const meine = nr;
    phase = "wechselt";
    $("los").disabled = true;
    R.naechster(s);
    ging.push(R.passende(s).length > 0);
    $("blatt").classList.add("wechselt");
    const da = szene.naechster(R.dran(s).ml, fuellung());
    await szene.w.warte(0.3);
    if (meine !== nr) return;
    schilder();
    $("blatt").classList.remove("zeigt");
    phase = "mischt";
    hilfe();
    r.satz(ging.at(-1) ? erinnerung() : `Für diesen Wunsch reicht der Rest in den Töpfen nicht mehr. Serviere, was du übrig hast.`, !ging.at(-1));
    male();
    await da;
    if (meine === nr) $("blatt").classList.remove("wechselt");
  }

  // ---------- Ende ----------
  function ende() {
    phase = "ende";
    r.karteZu();
    const sieg = s.zufrieden >= s.ziel, n = s.gaeste.length, alle = s.zufrieden === n, best = R.bestwert(lage), worte = [];
    $("blatt").classList.add("zeigt");
    $("schilder").innerHTML = "";
    szene.gruppenbild(sieg);
    if (sieg) {
      klang.jubel();
      melde.geschafft?.();
      const heiss = s.toepfe.reduce((b, t, i) => (t.p > s.toepfe[b].p ? i : b), 0), uebrig = s.toepfe[heiss].rest;
      if (!alle) worte.push(`Bestwert: alle ${n} Gäste.`);
      else if (level.fassungen) worte.push("Beim nächsten Mal bringen sie andere Schüsseln und Wünsche mit.");
      else if (!level.zufall && uebrig < best.uebrig) {
        const topf = proz(s.toepfe[heiss].p), bei = uebrig === 0 ? "ist er leer" : `waren es ${ml(uebrig)}`;
        worte.push(`Es geht noch sparsamer: Im Topf mit ${topf} können ${ml(best.uebrig)} übrig bleiben, bei dir ${bei}.`);
      }
      if (level.zufall) {
        const abende = (r.lies().abende ?? 0) + 1;
        r.merke({ abende });
        if (abende > 1) worte.push(`Das war dein ${abende}. geschaffter Zufallsabend.`);
      } else {
        const rekorde = r.lies().rekord ?? {}, alt = rekorde[level.id];
        if (alt === undefined || s.zufrieden > alt) r.merke({ rekord: { ...rekorde, [level.id]: s.zufrieden } });
        if (alt !== undefined && alt > s.zufrieden) worte.push(`Dein Rekord: ${alt} Gäste.`);
      }
    } else {
      klang.schade();
      melde.versuch?.();
      worte.push(`Dein Ziel waren ${s.ziel} von ${n}.`);
      const leer = s.ergebnisse.findIndex((e, i) => !ging[i]);
      worte.push(bilanz(s.ergebnisse));
      if (leer >= 0) worte.push(`${NAMEN[s.ergebnisse[leer].gast.art]} ` +
        "konnte nicht mehr zufrieden werden, weil vorher zu viel aus den knappen Töpfen kam.");
    }
    male();
    const w = { text: ort.letztes ? "Zur Übersicht" : "Weiter", tu: () => melde.weiter?.() };
    r.ende({
      titel: alle ? `Alle ${n} Gäste sind zufrieden` : `${s.zufrieden} von ${n} Gästen ${s.zufrieden === 1 ? "ist" : "sind"} zufrieden`,
        text: worte.join(" "), fest: true,
      knoepfe: sieg ? (level.zufall ? [w, { text: "Neue Lage", tu: neueLage, haupt: true }] : [{ text: "Noch einmal", tu: () => beginne() },
        { ...w, haupt: true }])
        : [...(level.zufall ? [{ text: "Neue Lage", tu: neueLage }] : []), { text: "Noch einmal", tu: () => beginne(), haupt: true }],
    });
  }
  function neueLage() {
    lage = R.zufallsabend(neueSaat());
    beginne();
  }

  // ---------- Geführter Anfang ----------
  /** Die Karte deckt nichts zu, was man gerade braucht: neben oder unter den Töpfen, sonst dort, wo der Satz im Bedienfeld steht */
  /** Rahmen um einen Topf mitsamt seinem Schild */
  function topfRahmen(i) {
    const t = szene.rechteck(i), e = $("schilder").querySelectorAll(".topf")[i];
    return { ...t, h: Math.max(t.h, (e?.offsetTop ?? 0) + (e?.offsetHeight ?? 0) / 2 + 3 - t.y) };
  }
  r.karteOrt((b, h) => {
    const k = $("karte"), f = r.frei(), imSatz = (ja) => k.classList.toggle("imsatz", ja);
    imSatz(false);
    k.style.minHeight = "";
    if (!s || phase === "ende") return null;
    const t = szene.rechteck(s.toepfe.length - 1), rechts = t.x + t.b + 14, unten = t.y + t.h + 12;
    if (f.b - rechts > 270) {
      const schmal = Math.min(b, f.b - rechts - 12);
      return { x: rechts, y: f.y + f.h - (h * b) / schmal - 4, b: schmal };
    }
    if (f.b >= 560) {
      const breit = Math.min(f.b - 40, 660);
      k.style.width = breit + "px";
      if (f.y + f.h - unten > k.offsetHeight + 4) return { x: (f.b - breit) / 2, y: unten, b: breit };
    }
    imSatz(true);
    const o = $("blatt").getBoundingClientRect(), q = $("satz").getBoundingClientRect(), oben = $("pult").getBoundingClientRect().top + 5;
    k.style.width = q.width + "px";
    k.style.minHeight = q.bottom - oben + "px";
    return { x: q.left - o.left, y: q.bottom - o.top - k.offsetHeight, b: q.width };
  });
  function fuehrung() {
    if (phase === "ende") return void r.karte("Jeder Gast will eine Schüssel mit so viel Prozent Chili, wie auf seinem Schild steht. " +
      "Rechne, bevor du servierst. Ein Gast darf unzufrieden bleiben.");
    const meine = nr, alt = () => meine !== nr;
    if (level.id !== "suppe-1" || s.i || s.folge.length || phase !== "mischt") return kurz();
    const frei = () => { nurTopf = null; };
    return r.fuehre([
      { text: `Der Frosch will ${ml(300)} Suppe mit ${proz(30)} bis ${proz(40)} Chili. Tippe zweimal auf die rote Suppe.`,
        ziel: () => topfRahmen(1),
        start: () => (nurTopf = 1),
        fertig: () => alt() || s.mix[1] > 1 },
      { text: `${formel(`${ml(200)}<span class="op">·</span>${bruch(50, 100)}<span class="op">=</span>${ml(100)}`)} ` +
        `Chili sind jetzt drin. Fülle mit Milch auf ${ml(300)} auf.`,
        ziel: () => topfRahmen(0), start: () => (nurTopf = 0), fertig: () => alt() || s.mix[0] > 0 },
      { text: `${ml(100)} Chili in ${ml(300)} Suppe, das sind etwa ${proz(33)}. Das passt zum Wunsch.`, ziel: () => $("los"),
        fertig: () => alt() || phase === "gegessen" },
      { text: "Im Streifen ist alles Chili nach links geschoben. Grün ist der Wunsch. " +
        "Liegt die Schärfe daneben, ist der Gast unzufrieden.",
        ziel: () => $("streifen"), weiter: "Weiter" },
      { text: (szene.orte().empore ? "Oben" : "Rechts") + " warten die nächsten Gäste. Ab jetzt rechnest du selbst. " +
        "Mit dem Minus im Streifen schüttest du eine Kelle zurück.", weiter: "Los" },
    ]).then(frei);
  }
  /** Mitten im Spiel oder in einem anderen Level: nur erinnern */
  const kurz = () => r.fuehre([
    { text: `Tippe auf einen Topf, dann kommt eine Kelle mit ${ml(s.kelle)} in die Schüssel. Am Topf steht, wie viel Prozent davon Chili sind.`,
      ziel: () => topfRahmen(s.toepfe.length - 1), weiter: "Weiter" },
    { text: "Neben dem Gast steht sein Wunsch. Rechne aus, wie viel Prozent der ganzen Schüssel Chili sind. " +
      "Das Spiel zeigt es erst nach dem Servieren.", ziel: () => $("schilder").querySelector(".dran"), weiter: "Weiter" },
    { text: "Der Streifen zeigt, was in der Schüssel ist. Mit dem Minus schüttest du eine Kelle zurück.", ziel: () => $("streifen"),
      weiter: "Weiter" },
  ]);

  // ---------- Finger ----------
  r.hoer($("los"), "click", (e) => {
    if (e.timeStamp - gedrueckt < 350) return;
    gedrueckt = e.timeStamp;
    if (phase === "mischt") void serviere();
    else void weiter();
  });
  r.hoer($("balken"), "click", (e) => {
    // Am Handy sind einzelne Kellen schmal: knapp daneben zählt auch
    const b = e.target.closest("[data-t]") ?? [...$("balken").querySelectorAll("[data-t]")].find((x) => {
      const q = x.getBoundingClientRect(), luft = Math.max(0, 46 - q.width);
      return e.detail && e.clientX > q.left - luft && e.clientX < q.right + luft;
    });
    if (!b) return;
    const t = Number(b.dataset.t);
    if (e.timeStamp - zuletzt < (t === minus || minus < 0 ? 90 : 250)) return; // die Stücke rücken nach: rasch nur im selben Stück
    zuletzt = e.timeStamp;
    minus = t;
    zurueck(t);
  });
  let griff = null, minus = -1;
  r.hoer($("bild"), "pointerdown", (e) => { if (e.isPrimary && s) griff = { t: szene.unter(e), x: e.clientX, y: e.clientY, id: e.pointerId }; });
  r.hoer(window, "pointerup", (e) => {
    if (!griff || e.pointerId !== griff.id) return;
    const g = griff, weg = Math.hypot(e.clientX - g.x, e.clientY - g.y);
    griff = null;
    // Antippen oder nach oben zur Schüssel ziehen. Jeder Tipp ist eine Kelle, nur ein Prellen des Fingers zählt nicht
    if (g.t < 0 || e.timeStamp - zuletzt < 80 || (weg > 24 && e.clientY > g.y - 24)) return;
    zuletzt = e.timeStamp;
    minus = -1;
    schoepfe(g.t);
  });
  r.hoer(window, "pointercancel", () => (griff = null));
  r.hoer($("bild"), "pointermove",
    (e) => { if (e.pointerType === "mouse" && s) $("bild").style.cursor = phase === "mischt" && szene.unter(e) >= 0 ? "pointer" : ""; });
  r.hoer(window, "keydown", (e) => {
    if (!s || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    const t = Number(e.key) - 1;
    if (t >= 0 && t < s.toepfe.length) schoepfe(t);
    else if (e.key === "Backspace") {
      e.preventDefault(); // sonst geht WebKit eine Seite zurück
      if (s.folge.length) zurueck(s.folge.at(-1));
    }
  });

  // ---------- Prüfungen ----------
  const probe = {
    stand: () => ({
      level: level.id, phase, i: s.i, zufrieden: s.zufrieden, ziel: s.ziel, offen: R.offen(s), mix: [...s.mix], reste: s.toepfe.map((t) => t.rest),
        kann: R.kannServieren(s),
      satz: $("satz").textContent, fuehrt: r.fuehrt(), ende: !$("ende").hidden, urteile: s.ergebnisse.map((e) => e.urteil),
    }),
    rat: (n) => rat(s, n),
    raffer: (x) => szene.w.raffer(x),
    punkt: (t) => szene.punkt(t),
    /** Kellen je Topf, mit denen dieser Gast gut, zu scharf oder zu mild bedient ist */
    mischung(art = "gut") {
      if (art === "gut") return R.plane(s).mix;
      return R.mischungen(s, R.dran(s), R.reste(s)).find((m) => R.bewerte(s, m).urteil === art) ?? null;
    },
    async bediene(art = "gut") {
      const m = probe.mischung(art);
      if (!m) return false;
      for (const [t, n] of m.entries()) for (let k = 0; k < n; k++) schoepfe(t);
      await serviere();
      return true;
    },
    weiter,
    async loese() {
      const meine = nr;
      r.karteZu();
      while (phase !== "ende" && meine === nr) {
        if (phase === "mischt") await probe.bediene();
        await weiter();
      }
      return s.zufrieden;
    },
    szene,
  };
  return { starte, beende: () => void nr++, probe };
}
