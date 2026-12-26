// Ablauf und Bedienung: Karten in die Gleichung legen, springen, zusehen, weiterplanen.
import { formel } from "../../spielwerk/satz.js";
import { neueSaat } from "../../spielwerk/zufall.js";
import { ARTEN } from "./level.js";
import { aussage, gesetzt, loesung, rechnungHtml, zahlSatz } from "./rechnung.js";
import * as R from "./regeln.js";
import { rat } from "./tipps.js";

const EDEL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10l4 6-9 10L3 10z"/><path class="s" d="M3 10h18M9 10l3 10 3-10-3-6z"/></svg>',
  SPRUNG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="b" d="M3 19C5 5 17 3 20 17M20 18l-4.2-2.6M20 18l1.6-4.8"/></svg>',
  X = '<i class="v">x</i>',
  minus = (k) => String(k).replace("-", "−"),
  schritte = (n) => (n === 1 ? "1 Stein" : n + " Steine"),
  viele = (n) => (n === 1 ? "1 Sprung" : n + " Sprünge"),
  edelsteine = (n) => (n === 1 ? "1 Edelstein" : n + " Edelsteine");

export function baueSpiel(r, sz) {
  const { $ } = r,
    { w } = sz;
  let takt = 0, // Mit jeder neuen Hand beginnen die Tipps wieder bei Stufe 1
    gemeint = null; // Stein, den der offene Tipp meint
  let level = null,
    ort = {},
    lage = null,
    p = null, // Partie (regeln.js)
    belegt = [], // je Lücke die Nummer der Handkarte oder null
    aktiv = 0,
    phase = "aus", // legen | springt | wahl | ende
    lauf = 0,
    verlauf = [], // { p (davor), e }
    runde = 0,
    saat = null,
    best = null,
    geschafft = false,
    uebung = false,
    nur = null; // Einführung: { k: einzige erlaubte Karte, i: Lücke dafür, sonst: Satz bei allem anderen }

  $("feld").innerHTML = `
    <div id="tisch"><div id="gleichung" class="mathe" role="group" aria-label="Gleichung"></div>
      <div id="hand" role="group" aria-label="Karten"></div></div>
    <button id="los" class="haupt" type="button">Springen</button>
    <div id="rechnung" class="mathe"></div>`;

  // ---------- Gleichung und Karten ----------
  let lueckenArt = [];
  function baueGleichung() {
    const { form } = lage;
    let i = 0;
    const platz = (wert) => (wert === "?" ? `<button type="button" class="luecke" data-i="${i++}"></button>` : `<span>${minus(wert)}</span>`),
      op = (z) => `<span class="op">${z}</span>`,
      seite = ({ k, n, klammer }) => {
        if (!k) return platz(n);
        const a = platz(k);
        return klammer ? `${a}<span class="kl">(</span>${X}${op("+")}${platz(n)}<span class="kl">)</span>` : a + X + op("+") + platz(n);
      };
    $("gleichung").innerHTML = `<span class="seite">${seite(form.l)}</span>${op("=")}<span class="seite">${seite(form.r)}</span>`;
    lueckenArt = R.luecken(form).map(([, t]) => t);
    belegt = lueckenArt.map(() => null);
    aktiv = 0;
  }
  const lueckenEl = () => [...$("gleichung").querySelectorAll(".luecke")];
  function zeigeGleichung() {
    lueckenEl().forEach((b, i) => {
      const j = belegt[i],
        k = j === null ? null : p.hand[j],
        t = k === null ? "" : lueckenArt[i] === "n" && k < 0 ? `(${minus(k)})` : minus(k);
      b.textContent = t;
      b.className = "luecke" + (k === null ? "" : " voll")
        + (k === null && i === aktiv && phase === "legen" ? " aktiv" : "") + (t.length > 2 ? " lang" : "");
      b.setAttribute("aria-label", k === null ? `Lücke ${i + 1}, leer` : `Lücke ${i + 1}, ${minus(k)}, zurücknehmen`);
      b.disabled = phase !== "legen" && k === null;
    });
    [...$("hand").children].forEach((b, j) => {
      b.classList.toggle("gelegt", belegt.includes(j));
      b.classList.toggle("nicht", !!nur && p.hand[j] !== nur.k);
    });
    $("los").disabled = phase !== "legen" || belegt.includes(null);
    $("feld").classList.toggle("zu", phase !== "legen");
  }
  function zeigeHand(neue = []) {
    $("hand").innerHTML = p.hand
      .map((k, j) => `<button type="button" class="karte mathe${k < 0 ? " minus" : ""}${neue.includes(j) ? " neu" : ""}"
        data-j="${j}">${minus(k)}</button>`)
      .join("");
  }
  const abgelehnt = () => (sage(nur.sonst, true), false);
  const naechste = () => {
    const i = belegt.indexOf(null);
    if (belegt[aktiv] !== null && i >= 0) aktiv = i;
  };
  function lege(j, i = null) {
    if (phase !== "legen" || j === null) return false;
    if (nur && p.hand[j] !== nur.k) return abgelehnt();
    if (nur) i = nur.i;
    const von = belegt.indexOf(j);
    i ??= von >= 0 ? null : belegt[aktiv] === null ? aktiv : belegt.indexOf(null);
    if (i === null || i < 0) return false;
    const alt = belegt[i];
    if (von >= 0) belegt[von] = alt === j ? null : alt; // von Lücke zu Lücke: tauschen
    belegt[i] = j;
    naechste();
    r.klang.klack();
    zeigeGleichung();
    return true;
  }
  function nimm(i) {
    if (phase !== "legen" || belegt[i] === null) return;
    if (nur) return void abgelehnt();
    belegt[i] = null;
    aktiv = i;
    r.klang.tipp();
    zeigeGleichung();
  }
  // Tippen und Ziehen
  let zug = null,
    gezogenEben = false; // der Klick nach dem Ziehen zählt nicht
  const zugWeg = () => {
    zug?.geist?.remove();
    zug?.el.classList.remove("zieht");
    for (const b of lueckenEl()) b.classList.remove("ueber");
    zug = null;
  };
  /** nächste Lücke unter dem Finger, großzügig */
  function lueckeBei(e) {
    let gut = null;
    for (const [i, b] of lueckenEl().entries()) {
      const q = b.getBoundingClientRect(),
        d = Math.hypot(e.clientX - (q.left + q.right) / 2, (e.clientY - (q.top + q.bottom) / 2) * 0.7);
      if (d < q.width * 1.1 && (!gut || d < gut.d)) gut = { d, i };
    }
    return gut?.i ?? null;
  }
  r.hoer($("tisch"), "pointerdown", (e) => {
    gezogenEben = false;
    const el = e.target.closest(".karte, .luecke");
    if (!el || phase !== "legen" || (e.button ?? 0) > 0 || zug) return;
    const i = el.dataset.i === undefined ? null : Number(el.dataset.i),
      j = i === null ? Number(el.dataset.j) : belegt[i];
    zug = { el, i, j, x: e.clientX, y: e.clientY, id: e.pointerId, geist: null };
  });
  r.hoer(window, "pointermove", (e) => {
    if (!zug || e.pointerId !== zug.id || zug.j === null) return;
    if (!zug.geist) {
      if (Math.hypot(e.clientX - zug.x, e.clientY - zug.y) < 9) return;
      zug.geist = document.createElement("div");
      zug.geist.className = "karte geist mathe" + (p.hand[zug.j] < 0 ? " minus" : "");
      zug.geist.textContent = minus(p.hand[zug.j]);
      $("blatt").append(zug.geist);
      zug.el.classList.add("zieht");
    }
    const q = $("blatt").getBoundingClientRect(),
      ueber = lueckeBei(e);
    zug.geist.style.transform = `translate(${e.clientX - q.left}px, ${e.clientY - q.top}px) translate(-50%, -62%)`;
    lueckenEl().forEach((b, i) => b.classList.toggle("ueber", i === ueber));
  });
  r.hoer(window, "pointerup", (e) => {
    if (!zug || e.pointerId !== zug.id) return;
    const z = zug,
      gezogen = !!z.geist,
      auf = gezogen ? lueckeBei(e) : null;
    zugWeg();
    if (gezogen) {
      gezogenEben = true;
      if (auf !== null) lege(z.j, auf);
      else if (z.i !== null) nimm(z.i);
    }
  });
  r.hoer(window, "pointercancel", zugWeg);
  r.hoer($("tisch"), "click", (e) => {
    const el = e.target.closest(".karte, .luecke");
    if (!el || phase !== "legen" || gezogenEben) return;
    if (el.dataset.j !== undefined) lege(Number(el.dataset.j));
    else if (belegt[el.dataset.i] !== null) nimm(Number(el.dataset.i));
    else if (!nur) {
      aktiv = Number(el.dataset.i);
      zeigeGleichung();
    }
  });
  r.hoer($("los"), "click", () => void springe());
  r.hoer($("bild"), "pointerdown", (e) => {
    if (phase !== "wahl") return;
    const i = sz.steinBei(e);
    if (i !== null) waehleStein(i);
  });

  // ---------- Anzeigen ----------
  function zaehle(q = p) {
    const stand = (bild, ist, von, was, art) =>
      `<span class="stand ${art}" aria-label="${ist} von ${von} ${was}">${bild}${ist}<small></small>${von}</span>`;
    r.zaehler(stand(EDEL, q.gesammelt, lage.ziel, "Edelsteinen", "edel") + stand(SPRUNG, q.spruenge, lage.spruenge, "Sprüngen", "spr"));
  }
  const sage = (html, meldung) => r.satz(`<span>${html}</span>`, meldung);
  const aufgabe = () => (level.zufall ? `Hol ${edelsteine(lage.ziel)} mit höchstens ${lage.spruenge} Sprüngen.` : gesetzt(level.text));
  /** Zeilen nacheinander einblenden */
  function rechne(g) {
    $("rechnung").innerHTML = rechnungHtml(R.zeilen(g));
    $("rechnung").classList.remove("alt");
  }
  function berichte(e) {
    const x = e.x,
      n = Math.abs(e.nach - e.von),
      zwei = p.drache === null ? "" : " Der Drache rückt zwei Steine vor.",
      weg = e.gefressen ? (e.gefressen === 1 ? " Er hat einen Edelstein gefressen." : ` Er hat ${e.gefressen} Edelsteine gefressen.`) : "",
      weg1 = weg.replace("Er hat", "Der Drache hat");
    if (e.wo === "stein") {
      const wohin = `${schritte(n)} ${e.nach > e.von ? "vor" : "zurück"}`;
      return (e.edel ? `${wohin}, genau auf den Edelstein.` : `${wohin}. Dort liegt kein Edelstein.`) + weg1;
    }
    if (e.wo === "lava")
      return `${zahlSatz(x)} liegt zwischen ${formel(minus(Math.floor(x.z / x.n)))} und ${formel(minus(Math.ceil(x.z / x.n)))}.`
        + ` Dort ist kein Stein.${zwei}${weg}`;
    if (e.wo === "daneben") {
      const wohin = e.nach > e.von ? "über das Ende des Pfads hinaus"
        : p.drache === null ? "vor den Anfang des Pfads" : "über den Drachen hinweg in die Lava";
      return `${loesung(x)} führt ${wohin}.${zwei}${weg}`;
    }
    if (e.wo === "stelle") return `${loesung(x)}. Du landest wieder auf deinem Stein.${weg1}`;
    return `${aussage(R.zeilen(e.g).at(-1))} ist falsch. Keine Zahl löst die Gleichung, also gibt es keinen Sprung.${weg1}`;
  }

  /** Zur neuen Hand passt kein Edelstein: sagen, sonst sucht das Kind lange nach etwas, das es nicht gibt */
  function berichteOhne(e) {
    const kurz = e.wo === "stein" ? berichte({ ...e, gefressen: 0 }) : e.wo === "lava" ? `${zahlSatz(e.x)} liegt zwischen zwei Steinen.`
      : e.wo === "keine" ? "Die Gleichung hat keine Lösung." : `${loesung(e.x)} führt auf keinen neuen Stein.`;
    return `${kurz} Zu den neuen Karten passt kein Edelstein. Spring erst auf einen freien Stein.`;
  }

  // ---------- Sprung ----------
  let warten = null; // Freisprung: wartet auf die Wahl eines Steins
  function waehleStein(i) {
    if (phase !== "wahl" || !R.frei(lage, p).includes(i)) return false;
    const tu = warten;
    warten = null;
    sz.waehle(null);
    r.klang.tipp();
    phase = "springt";
    tu(i);
    return true;
  }
  async function springe() {
    if (phase !== "legen" || belegt.includes(null)) return;
    const meine = lauf,
      drin = () => meine === lauf,
      plaetze = [...belegt];
    phase = "springt";
    zugWeg();
    if (!r.fuehrt()) r.karteZu();
    zeigeGleichung();
    let { p: q, e } = R.springe(lage, p, plaetze);
    sage("&nbsp;");
    rechne(e.g);
    if (e.wo === "frei") {
      await w.warte(0.9);
      if (!drin()) return;
      phase = "wahl";
      sage(`${aussage(R.zeilen(e.g).at(-1))} stimmt immer. Jede Zahl ist eine Lösung. Tippe auf den Stein, zu dem du willst.`, true);
      sz.waehle(R.frei(lage, p));
      const i = await new Promise((fertig) => (warten = fertig));
      if (!drin()) return;
      ({ p: q, e } = R.springe(lage, p, plaetze, i));
    }
    verlauf.push({ p, e });
    zaehle({ ...p, spruenge: q.spruenge });
    const { wo } = e;
    if (wo === "drache") await sz.zumDrachen(e.nach);
    else if (wo === "stein") await sz.springe(e.nach, e.edel);
    else if (wo === "stelle" || wo === "keine") await sz.bleibe(wo === "stelle");
    else await sz.bade(e.nach);
    if (!drin()) return;
    zaehle(q);
    if (q.ende?.sieg) return void gewinne(q);
    if (wo !== "drache") {
      sage(berichte(e), true);
      if (e.drache) {
        await sz.drache(e.drache);
        if (!drin()) return;
      }
    }
    if (q.ende) return void verliere(q, e);
    // neue Karten
    p = q;
    if (!R.treffer(lage, p).length) sage(berichteOhne(e), true);
    belegt = belegt.map(() => null);
    aktiv = 0;
    phase = "legen";
    sz.bogenBlass();
    zeigeHand(plaetze);
    zeigeGleichung();
    hilfe();
  }

  const spur = () =>
    `<p class="spur">Deine Sprünge ${verlauf
      .map(({ e }) => `<span class="mathe${e.edel ? " gut" : ""}">`
        + `${e.x.art === "zahl" ? zahlSatz(e.x) : e.x.art === "alle" ? minus(e.nach - e.von) : "keiner"}</span>`)
      .join("")}</p>`;
  async function gewinne(q) {
    const meine = lauf;
    p = { ...q, hand: p.hand }; // die gelegte Gleichung bleibt stehen
    phase = "ende";
    zeigeGleichung();
    if (!geschafft) ((geschafft = true), r.melde.geschafft?.());
    best ??= R.loeser(lage)?.length ?? null;
    await sz.feiere();
    if (meine !== lauf) return;
    const wert = best === null ? "" : q.spruenge <= best ? " Weniger geht nicht." : ` Bestwert: ${best}.`,
      text = [`<p>${edelsteine(q.gesammelt)} mit ${viele(q.spruenge)}n.${wert}</p>`];
    if (level.zufall) {
      const { folge = 0, rekord = 0 } = r.lies(),
        f = folge + (gezaehlt ? 0 : 1);
      if (!gezaehlt) r.merke({ folge: f, rekord: Math.max(rekord, f) });
      gezaehlt = true;
      text.push(`<p>Seen in Folge: ${f}. Dein Rekord: ${Math.max(rekord, f)}.</p>`);
    }
    text.push(spur());
    const nochmal = { text: "Noch einmal", tu: () => beginne(false) };
    r.ende({
      titel: "Geschafft",
      fest: true,
      text: text.join(""),
      knoepfe: level.zufall
        ? [{ text: "Neuer See", haupt: true, tu: () => beginne(true) }]
        : [nochmal, { text: ort.letztes ? "Zur Übersicht" : "Weiter", haupt: true, tu: () => r.melde.weiter?.() }],
    });
  }
  let gezaehlt = false;

  /** Rückblick: der erste Sprung, bei dem mehr drin war */
  function rueckblick() {
    const nr = verlauf.findIndex(({ p, e }) => !e.edel && R.guteTreffer(lage, p).length);
    if (nr < 0) return "";
    return ` Bei Sprung ${nr + 1} war mit deinen Karten ein Edelstein erreichbar.`;
  }
  async function verliere(q, e) {
    const meine = lauf,
      { grund, fehlt } = q.ende;
    const davor = p;
    p = { ...q, hand: p.hand };
    phase = "ende";
    zeigeGleichung();
    if (grund === "eingeholt") await sz.fang();
    else if (grund !== "sprung") sz.enttaeuscht();
    r.klang.schade();
    if (!uebung) r.melde.versuch?.();
    if (level.zufall) r.merke({ folge: 0 });
    await w.warte(0.7);
    if (meine !== lauf) return;
    const holte = verlauf.reduce((n, x) => n + x.e.gefressen, 0); // den letzten immer nach dem letzten Sprung, sonst wäre früher Schluss
    const [titel, satz] = {
      sprung: ["Gefangen", `${loesung(e.x)} führt ${e.nach === davor.drache ? "genau zum Drachen" : "dorthin, wo der Drache schon war"}.`
        + ` Er stand ${schritte(davor.stein - davor.drache)} hinter dir.`],
      eingeholt: ["Eingeholt", `Du standest ${schritte(q.stein - (q.drache - e.drache))} vor dem Drachen, er rückte ${schritte(e.drache)} vor.`],
      edel: [
        "Zu wenig Edelsteine",
        (holte === 1 ? `Der Drache hat nach Sprung ${q.spruenge} einen Edelstein geholt.`
          : `Der Drache hat ${holte} Edelsteine geholt, den letzten nach Sprung ${q.spruenge}.`)
          + ` Dir ${fehlt === 1 ? "fehlt" : "fehlen"} noch ${edelsteine(fehlt)},`
          + ` auf dem Pfad ${["liegt keiner mehr", "liegt nur noch einer"][q.edel.length] ?? `liegen nur noch ${q.edel.length}`}.`,
      ],
      spruenge: ["Zu wenig Sprünge", `Dir ${fehlt === 1 ? "fehlt" : "fehlen"} noch ${edelsteine(fehlt)},`
        + ` übrig ${lage.spruenge - q.spruenge === 1 ? "ist" : "sind"} noch ${viele(lage.spruenge - q.spruenge)}.`],
    }[grund];
    r.ende({
      titel,
      fest: true,
      text: `<div class="beides"><p>${satz}${rueckblick()}</p><div class="rechnung mathe alt">${$("rechnung").innerHTML}</div></div>`,
      knoepfe: [...(level.zufall ? [{ text: "Neuer See", tu: () => beginne(true) }] : []),
        { text: "Noch einmal", haupt: true, tu: () => beginne(false) }],
    });
  }

  // ---------- Beginn ----------
  const ring = document.createElement("i");
  ring.id = "gemeint";
  ring.hidden = true;
  $("blatt").append(ring);
  w.jeBild(() => {
    if (gemeint === null) return;
    const q = sz.feld(gemeint);
    Object.assign(ring.style, { left: q.x - 4 + "px", top: q.y - 4 + "px", width: q.b + 8 + "px", height: q.h + 8 + "px" });
  });
  /** Stein und Karten umranden, die der Tipp meint. Ohne Tipp wieder weg */
  function zeigeGemeint(t) {
    gemeint = t?.stein ?? null;
    ring.hidden = gemeint === null;
    const werte = t?.hilft?.weg ?? Object.values(t?.hilft?.fest ?? {}),
      karten = [...$("hand").children];
    for (const b of karten) b.classList.remove("gemeint");
    for (const k of werte) karten.find((b, j) => p.hand[j] === k && !b.classList.contains("gemeint"))?.classList.add("gemeint");
  }
  /** Tippstufe 2 oder 3 zur jetzigen Partie */
  function stufe(n) {
    return {
      text() {
        if (phase === "ende") return "Die Partie ist vorbei. In der nächsten passen die Tipps wieder zu deinen Karten.";
        if (phase !== "legen") return "Warte, bis der Sprung vorbei ist. Dann passt der Tipp zu deinen neuen Karten.";
        const t = rat(lage, p, n, belegt);
        zeigeGemeint(t);
        return t.text;
      },
      zu: () => zeigeGemeint(null),
    };
  }
  function hilfe() {
    takt++;
    r.hilfe({
      tipp: [gesetzt(level.tipp) + " ".repeat(takt % 2), stufe(2), stufe(3)],
      erklaerung: () => void erklaere(),
      mehr: [{ text: "Neu beginnen", tu: () => beginne(false) }, ...(level.zufall ? [{ text: "Neuer See", tu: () => beginne(true) }] : [])],
    });
  }
  /** Einen angefangenen neuen See verlassen beendet die Serie, sonst sagt der Rekord nichts */
  function abbruch() {
    if (level?.zufall && verlauf.length && phase !== "ende") r.merke({ folge: 0 });
    verlauf = [];
  }
  function beginne(neueLage) {
    abbruch();
    lauf++;
    w.stopp();
    zugWeg();
    warten = null;
    r.ende(null);
    r.karteZu();
    if (neueLage || !lage) {
      best = null;
      gezaehlt = false;
      if (level.zufall) {
        const x = saat ?? neueSaat();
        saat = null;
        lage = { ...R.erzeuge(x, ARTEN[runde++ % ARTEN.length]), saat: x % 97 };
      } else lage = level;
    }
    p = R.beginne(lage);
    nur = null;
    geschafft = false;
    uebung = false;
    phase = "legen";
    $("rechnung").innerHTML = `<p class="leer">Nach dem Sprung steht hier die Rechnung.</p>`;
    baueGleichung();
    zeigeHand();
    zaehle();
    sage(aufgabe());
    zeigeGleichung();
    sz.neu({ steine: lage.steine, start: lage.start, drache: lage.drache, edel: lage.edel, saat: lage.saat ?? Number(level.id.slice(5)) });
    hilfe();
  }
  r.beiMass(() => lage && sz.neuGemessen());

  // ---------- Einführung ----------
  r.karteOrt((b, h) => {
    const f = r.frei(),
      klein = f.b < 560 || f.h < 340,
      breit = klein ? f.b - 12 : Math.max(b, Math.min(600, f.b * 0.52));
    sz.karteUeber(klein ? h + 8 : 0); // die Bühne rückt unter die Karte
    return { x: f.x + (f.b - breit) / 2, y: f.y + 4, b: breit };
  });
  const waechter = new MutationObserver(() => $("karte").hidden && sz.karteUeber(0));
  waechter.observe($("karte"), { attributes: true, attributeFilter: ["hidden"] });
  const allgemein = [
    { text: `Du stehst auf dem Stein mit der ${formel("0")}. Die Lösung der Gleichung ist dein Sprung: positive`
        + " Zahlen gehen vor, negative zurück.", weiter: "Weiter", ziel: () => sz.feld(p.stein, 1.7) },
    { text: "Leg Karten in die Lücken und drück auf Springen. Eine Landung zwischen zwei Steinen endet"
        + " in der Lava und kostet einen Sprung.", weiter: "Weiter", ziel: () => $("gleichung") },
    { text: "Der Drache rückt nach jedem Sprung einen Stein vor, nach einer Landung in der Lava zwei."
        + " Was er erreicht, ist weg. Landest du bei ihm, ist die Partie vorbei. In den ersten drei Leveln schläft er.",
      weiter: "Alles klar" },
  ];
  async function erklaere() {
    if (level.id !== "lava-1" || phase !== "legen" || p.spruenge) return void (await r.fuehre(allgemein));
    const meine = lauf,
      drin = () => meine === lauf;
    belegt = belegt.map(() => null);
    aktiv = 0;
    zeigeGleichung();
    const karte = (k) => $("hand").children[p.hand.indexOf(k)],
      /** nur diese eine Karte in diese eine Lücke, damit Text und Tisch immer zusammenpassen */
      erlaube = (k, i, sonst) => () => {
        nur = { k, i, sonst };
        sage(aufgabe());
        zeigeGleichung();
      };
    await r.fuehre([
      {
        text: `Du stehst auf dem Stein mit der ${formel("0")}. Der nächste Edelstein liegt bei ${formel("2")}.`
          + ` Du brauchst also eine Gleichung mit der Lösung ${formel(X + " = 2")}.`,
        start: erlaube(null, 0, "Drück zuerst oben auf Weiter."),
        ziel: () => sz.feld(3),
        weiter: "Weiter",
      },
      {
        text: `Tippe auf die ${formel("3")}. Sie kommt in die erste Lücke vor das ${formel(X)}.`,
        start: erlaube(3, 0, `Nimm für diesen Sprung die ${formel("3")}.`),
        ziel: () => karte(3),
        fertig: () => !drin() || p.hand[belegt[0]] === 3 || p.spruenge > 0,
      },
      {
        text: `Für ${formel(X + " = 2")} steht links ${formel("3 · 2 + 2 = 8")}. Leg die ${formel("8")} in die rechte Lücke.`,
        start: erlaube(8, 1, `Rechts fehlt jetzt die ${formel("8")}.`),
        ziel: () => karte(8),
        fertig: () => !drin() || p.hand[belegt[1]] === 8 || p.spruenge > 0,
      },
      { text: "Jetzt drück auf Springen.", start: erlaube(null, 0, "Die Karten liegen richtig. Drück auf Springen."),
        ziel: () => (phase === "legen" ? $("los") : null),
        fertig: () => !drin() || (p.spruenge > 0 && phase === "legen") || phase === "ende" },
      {
        text: `Hier steht die Rechnung zu deinem Sprung. Die Zahlen an den Steinen zählen jetzt von deinem neuen Platz aus.`
          + ` Hol noch zwei Edelsteine.`,
        ziel: () => $("rechnung"),
        weiter: "Los",
      },
    ]);
    if (!drin() || r.fuehrt()) return; // schon eine neue Einführung
    nur = null;
    zeigeGleichung();
  }

  const spiel = {
    starte(neu, wo = {}) {
      abbruch();
      level = neu;
      ort = wo;
      lage = null;
      runde = 0;
      r.karteZu();
      r.titel(level.name, ort.nummer);
      beginne(true);
      const gesehen = r.lies().gesehen ?? [];
      if (ort.erklaeren) void erklaere();
      else if (level.neu && !gesehen.includes(level.id)) {
        r.merke({ gesehen: [...gesehen, level.id] });
        void r.karte(gesetzt(level.neu), { knopf: "Alles klar" });
      }
    },
    beende() {
      abbruch();
      waechter.disconnect();
      lauf++;
      phase = "aus";
      zugWeg();
      w.stopp();
    },
    probe: {
      stand: () => ({ level: level?.id, phase, spruenge: p?.spruenge, gesammelt: p?.gesammelt,
        stein: p?.stein, drache: p?.drache, edel: p?.edel, hand: p?.hand,
        belegt: [...belegt], ende: p?.ende }),
      raffer: (x) => w.raffer(x),
      lege: (...plaetze) => plaetze.forEach((j, i) => lege(j, i)),
      waehle: waehleStein,
      saat(x, art = 0) {
        runde = art;
        saat = x;
        beginne(true);
      },
      async loese() {
        r.karteZu();
        const weg = R.loeser(lage, p);
        for (const z of weg) {
          for (const i of belegt.keys()) nimm(i);
          z.plaetze.forEach((j, i) => lege(j, i));
          $("los").click();
          while (phase === "springt") await w.warte(0.03);
          if (phase === "wahl") waehleStein(z.wahl);
          while (phase === "springt") await w.warte(0.03);
        }
        return phase === "ende";
      },
      sz,
      R,
      rat: (n) => rat(lage, p, n, belegt),
      p: () => p,
      lage: () => lage,
    },
  };
  return spiel;
}
