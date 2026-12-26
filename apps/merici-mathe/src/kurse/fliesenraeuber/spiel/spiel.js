// Ablauf und Bedienung: Rechteck einstellen, legen, die Räuberin zieht, Ergebnis mit Rückblick.
import { neueSaat, wuerfel } from "../../spielwerk/zufall.js";
import * as R from "./regeln.js";
import { kopfZusatz, X } from "./szene.js";
import { tipp } from "./tipps.js";
import {
  fehlSatz, flaechen, KARTEN, kurzeRechnung, mathe, produkt, rechnung, rueckblickSatz, schlussGrund, seite, term, termMinus,
} from "./worte.js";

const MASKE = '<svg class="maske" viewBox="0 0 28 18" aria-hidden="true"><path fill-rule="evenodd" ' +
    'd="M2 3c5-2 8 0 12 0s7-2 12 0c1 7-2 12-7 12-3 0-3-3-5-3s-2 3-5 3C4 15 1 10 2 3Z' +
    'm7 3.2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Zm10 0a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z"/></svg>',
  FREI = "Wer kein Rechteck mehr legen kann, verliert den Saal.";

export function baueSpiel(r, sz) {
  const { $ } = r,
    { w, sie } = sz;
  let level = null,
    ort = {},
    p = null, // laufender Saal (regeln.js)
    phase = "aus", // ich | zieht | sie | ende
    lauf = 0,
    stand = { ich: 0, sie: 0 },
    nr = 0, // welcher Vorrat der Liste als Nächstes kommt
    erst = null, // Saat aus der Prüfung
    fertig = false,
    z = { a: 0, b: 1, c: 1 }, // eingestelltes Rechteck
    feld = "b",
    zug = null,
    lektion = false,
    w1 = wuerfel(neueSaat()),
    buch = null, // Licht aus: { v, z } Vorrat vor ihrem Zug und ihr Rechteck
    offenerTipp = null, // Stufe 2 oder 3, solange die Karte offen ist (tipps.js)
    tippNr = 0,
    getippt = 0; // jedes Tippen kürzt eine Lesezeit ab
  $("feld").innerHTML = '<div id="formel" class="mathe"></div><div id="zahlen" role="group" aria-label="Zahlen"></div>' +
    '<button id="legen" class="haupt" type="button">Legen</button>';

  // ---------- Term über dem Boden ----------
  function zeigeTerm(html) {
    const e = $("term");
    e.innerHTML = html;
    passeTerm();
  }
  function passeTerm() {
    const e = $("term"),
      f = r.frei();
    e.style.top = f.y + kopfZusatz(r) + "px";
    e.style.left = f.x + f.b / 2 + "px";
    e.style.fontSize = "";
    const g = parseFloat(getComputedStyle(e).fontSize),
      platz = f.b - 12;
    if (e.offsetWidth > platz) e.style.fontSize = Math.max(14, Math.floor((g * platz) / e.offsetWidth * 0.98)) + "px";
  }
  /** Lange Rechnungen brechen vor „=“ um. Reicht das nicht, wird die Schrift kleiner */
  function passeRechnung() {
    const e = $("satz").querySelector(".rechnung");
    if (!e) return;
    e.style.fontSize = "";
    const breit = Math.max(...[...e.querySelectorAll(".eng")].map((t) => t.offsetWidth)),
      platz = $("satz").clientWidth - 4;
    if (breit > platz) e.style.fontSize = Math.floor((parseFloat(getComputedStyle(e).fontSize) * platz) / breit) + "px";
  }
  /** Was jetzt im Boden liegt. Bei „Licht aus“ bleibt ihr Rechteck unausgerechnet stehen */
  const zeigeVorrat = () => zeigeTerm(buch ? termMinus(buch.v, buch.z) : term(p.v));

  // ---------- Schilder auf dem Boden ----------
  const kante = [schild("kante"), schild("kante")];
  const holen = document.createElement("button"); // ohne Räuberin: erstes Rechteck zurück in den Boden, liegt auf ihrem leeren Platz
  holen.type = "button";
  holen.id = "holen";
  holen.className = "taste";
  holen.textContent = "Zurücklegen";
  holen.hidden = true;
  $("schilder").append(holen);
  let flaechenSchilder = [],
    gezeigt = null; // Rechteck, dessen Kanten beschriftet sind
  function schild(art) {
    const e = document.createElement("div");
    e.className = "schild mathe " + art;
    e.hidden = true;
    $("schilder").append(e);
    return e;
  }
  const setze = (e, q) => ((e.style.left = q.x.toFixed(1) + "px"), (e.style.top = q.y.toFixed(1) + "px"));
  function stelleSchilder() {
    if (gezeigt) {
      setze(kante[0], w.schirm(sz.ort.oben(gezeigt)));
      setze(kante[1], w.schirm(sz.ort.links(gezeigt)));
    }
    for (const f of flaechenSchilder) setze(f.e, w.schirm(sz.ort.feld(f.x, f.z)));
    if (!holen.hidden) {
      const f = r.frei(),
        halb = holen.offsetWidth / 2 + 6,
        q = w.schirm(sz.ort.frei());
      setze(holen, { x: Math.max(f.x + halb, Math.min(f.x + f.b - halb, q.x)), y: q.y });
    }
  }
  function zeigeKanten(q, wer = "ich") {
    gezeigt = q && { ...q };
    kante.forEach((e, i) => {
      e.hidden = !q;
      e.classList.toggle("ihr", wer === "sie");
      if (q) e.innerHTML = i ? seite(1, q.c) : seite(q.a, q.b);
    });
    stelleSchilder();
  }
  function zeigeFlaechen(q) {
    flaechenSchilder.forEach((f) => f.e.remove());
    flaechenSchilder = q
      ? flaechen(q, X).map((f) => {
          const e = schild("flaeche");
          e.hidden = false;
          e.innerHTML = f.html;
          return { ...f, e };
        })
      : [];
    stelleSchilder();
  }
  r.beiMass(() => {
    passeTerm();
    passeRechnung();
    if (p) stelleSchilder();
  });

  // ---------- Bedienfeld ----------
  function zeichneFeld() {
    const lang = level.formen.length > 1,
      slot = (n, html, name) =>
        `<button type="button" class="slot${feld === n && phase === "ich" ? " an" : ""}" ` +
        `data-feld="${n}" aria-label="${name}">${html}</button>`,
      xx = `<i class="v">x</i>`,
      plus = '<span class="op">+</span>',
      vorn = (z.a > 1 ? z.a : "") + xx,
      erstes = lang ? slot("a", vorn, "x oder 2x") : vorn,
      B = slot("b", z.b, "erste Zahl"),
      C = slot("c", z.c, "zweite Zahl");
    $("formel").innerHTML = z.a ? `<span class="kl">(${erstes}${plus}${B})</span><span class="kl">(${xx}${plus}${C})</span>`
      : `<span class="kl">${B}<span class="op">·</span></span><span class="kl">(${xx}${plus}${C})</span>`;
    const wahl = feld === "a" ? level.formen.map((a) => [a, (a > 1 ? a : "") + xx]) : Array.from({ length: level.bis }, (_, i) => [i + 1, i + 1]);
    $("zahlen").className = "n" + wahl.length;
    $("zahlen").innerHTML = wahl.map(([n, t]) =>
      `<button type="button" class="taste mathe${z[feld] === n ? " an" : ""}" data-zahl="${n}">${t}</button>`).join("");
    const zu = phase !== "ich";
    $("feld").classList.toggle("warten", zu);
    for (const b of $("feld").querySelectorAll("button")) b.disabled = zu;
    holen.hidden = zu || !level.allein || !p?.zuege.length;
  }
  function stelleEin(neu) {
    z = { ...z, ...neu };
    zeichneFeld();
    sz.rahmen(z, "ich", true);
    zeigeKanten(z);
    if ($("satz").classList.contains("meldung") && !lektion) ruhe();
  }
  function ruhe() {
    if (!level.allein) return r.satz(`Du bist dran. ${FREI}`);
    const n = level.allein - p.zuege.length;
    if (n > 1) return r.satz(`Du hast ${n} Rechtecke. Am Ende darf keine Fliese übrig sein.`);
    r.satz(`Gibt es zwei Zahlen mit Summe ${p.v[1]} und Produkt ${p.v[2]}? Sonst leg das Rechteck zurück.`);
  }
  r.hoer($("formel"), "click", (e) => {
    const b = e.target.closest("[data-feld]");
    if (!b || phase !== "ich") return;
    feld = b.dataset.feld;
    r.klang.tipp();
    zeichneFeld();
  });
  /** In der Einführung bleibt das verlangte Rechteck stehen, sobald es eingestellt ist */
  const gesperrt = () => lektion && z.b === 2 && z.c === 2;
  function tippe(n) {
    if (phase !== "ich" || gesperrt()) return;
    r.klang.tipp();
    const alt = feld;
    if (feld === "a") feld = "b";
    else if (feld === "b") feld = "c";
    stelleEin({ [alt]: n });
  }
  r.hoer($("zahlen"), "click", (e) => {
    const b = e.target.closest("[data-zahl]");
    if (b) tippe(+b.dataset.zahl);
  });
  r.hoer($("legen"), "click", () => void legen());
  r.hoer(holen, "click", () => void legeZurueck());
  r.hoer($("blatt"), "pointerdown", () => void getippt++);
  r.hoer($("blatt"), "keydown", (e) => {
    if (phase !== "ich" || !$("karte").hidden) return;
    const n = +e.key;
    if (n >= 1 && n <= (feld === "a" ? 0 : level.bis)) tippe(n);
    else if (feld === "a" && level.formen.includes(n)) tippe(n);
  });
  // Ecke des Rechtecks auf dem Teppich ziehen
  const amGriff = (e) => {
    const g = sz.ort.griff();
    if (!g) return false;
    const o = $("bild").getBoundingClientRect(),
      q = w.schirm(g),
      m = sz.pixel("rechteck"),
      x = e.clientX - o.left,
      y = e.clientY - o.top;
    return Math.hypot(x - q.x, y - q.y) < 46 || (x > m.x && x < m.x + m.b && y > m.y && y < m.y + m.h);
  };
  r.hoer($("bild"), "pointerdown", (e) => {
    if (phase !== "ich" || zug || gesperrt() || (e.button ?? 0) > 0 || !amGriff(e)) return;
    const t = sz.aufTeppich(e);
    if (!t) return;
    zug = { id: e.pointerId, dx: z.a * X + z.b - t[0], dz: X + z.c - t[1] };
    $("bild").setPointerCapture(e.pointerId);
  });
  r.hoer($("bild"), "pointermove", (e) => {
    if (!zug || e.pointerId !== zug.id) return;
    if (phase !== "ich" || gesperrt()) return void (zug = null);
    const t = sz.aufTeppich(e);
    if (!t) return;
    const breit = t[0] + zug.dx,
      tief = t[1] + zug.dz,
      grenze = (n) => Math.max(1, Math.min(level.bis, Math.round(n)));
    let best = null;
    for (const a of level.formen) {
      const b = grenze(breit - a * X),
        d = Math.abs(a * X + b - breit) - (a === z.a ? 0.35 : 0);
      if (!best || d < best.d) best = { a, b, d };
    }
    const c = grenze(tief - X);
    if (best.a === z.a && best.b === z.b && c === z.c) return;
    r.klang.ton(620 + (best.b + c) * 25, { dauer: 0.04, staerke: 0.04, art: "triangle" });
    stelleEin({ a: best.a, b: best.b, c });
  });
  const los = (e) => zug?.id === e.pointerId && (zug = null);
  r.hoer($("bild"), "pointerup", los);
  r.hoer($("bild"), "pointercancel", los);

  // ---------- Zähler ----------
  function zaehle() {
    if (level.allein) return r.zaehler(`<span>Saal ${Math.min(level.siege, stand.ich + 1)} von ${level.siege}</span>`);
    const punkte = (n) => Array.from({ length: level.siege }, (_, i) => `<i class="${i < n ? "voll" : ""}"></i>`).join(""),
      wer = phase === "ich" || phase === "zieht" ? "ich" : phase === "sie" ? "sie" : "";
    r.zaehler(
      `<span class="seite ${wer === "ich" ? "dran" : ""}">Du <b>${punkte(stand.ich)}</b></span>` +
        `<span class="seite sie ${wer === "sie" ? "dran" : ""}"><b>${punkte(stand.sie)}</b>` +
          `<span class="lang"> Räuberin</span><span class="kurz">${MASKE}</span></span>`,
    );
  }
  function setzePhase(neu) {
    if (neu !== "ich") {
      if (offenerTipp) r.karteZu(); // der Tipp galt für den Stand davor
      tippNr++;
      menue();
    }
    phase = neu;
    if (neu === "ich") feld = "b";
    zeichneFeld();
    zaehle();
  }

  // ---------- Tipps ----------
  const stufe = (n) => ({
    text() {
      offenerTipp = null;
      if (phase === "ende") return `Dieser Saal ist entschieden. ${level.allein ? "Beim nächsten Versuch" : "Im nächsten"} hilft dir der Tipp wieder.`;
      if (phase !== "ich") return level.allein ? "Einen Moment, die Fliesen sind noch unterwegs. Öffne den Tipp gleich noch einmal."
        : "Du bist gerade nicht dran. Öffne den Tipp bei deinem nächsten Zug noch einmal.";
      offenerTipp = tipp(p, n, buch);
      return offenerTipp.text;
    },
    ziel() {
      const o = offenerTipp?.ring;
      return !o ? null : o === "holen" ? holen : /^[abc]$/.test(o) ? $("formel").querySelector(`[data-feld="${o}"]`) : $("term").querySelector("." + o);
    },
    zu: () => (offenerTipp = null),
  });
  /** Jeder eigene Zug ist eine neue Frage: Die Tipps beginnen wieder bei Stufe 1 (der Rahmen merkt es am geänderten Text) */
  const menue = () =>
    r.hilfe({
      tipp: [level.tipp + " ".repeat(tippNr % 2), stufe(2), stufe(3)],
      erklaerung: () => void fuehre(),
      mehr: [{ text: "Neu beginnen", tu: () => (r.karteZu(), void beginne()) }],
    });

  // ---------- Züge ----------
  /** Zeit zum Lesen, ein Tippen geht sofort weiter */
  async function lies(s) {
    const t = getippt,
      ende = w.zeit() + s;
    while (w.zeit() < ende && t === getippt) await w.warte(0.04);
  }
  async function legeZurueck() {
    if (phase !== "ich" || !level.allein || !p.zuege.length) return;
    const meine = lauf,
      vor = p.zuege[0].vor;
    zug = null;
    p = R.neuerSaal(vor, level);
    setzePhase("zieht");
    zeigeKanten(null);
    sz.rahmen(null);
    zeigeVorrat();
    r.klang.wusch();
    await sz.hole(vor);
    if (meine === lauf) dran();
  }
  const klackt = (s) => r.klang.ton([150, 230, 340][s], { dauer: 0.09, staerke: 0.2, bis: [95, 150, 230][s], art: "triangle" });
  async function legen() {
    if (phase !== "ich" || (lektion && !gesperrt())) return;
    const meine = lauf,
      q = { ...z },
      vor = [...p.v];
    zug = null;
    setzePhase("zieht");
    sz.rahmen(q, "ich");
    const e = R.lege(p, q);
    r.klang.wusch();
    sie.schau(-0.9, 0);
    buch = null;
    await sz.lege(q, klackt);
    if (meine !== lauf) return;
    if (e.fehlt) {
      r.satz(`${kurzeRechnung(q)} <span class="fehl">${fehlSatz(e.fehlt)}</span>`, true);
      if (level.allein) p.zuege.pop(); // allein kostet ein Fehlgriff nichts
      zeigeFlaechen(q);
      zeigeTerm(termMinus(vor, q, true));
      if (level.dunkel) void sz.licht(true, 0.2);
      r.klang.schade();
      sie.laune("froh");
      await sz.ruettle();
      if (meine !== lauf) return;
      await lies(2.4);
      if (meine !== lauf) return;
      if (!level.allein) r.satz("Dein Zug ist weg, die Räuberin ist dran.", true);
      zeigeFlaechen(null);
      zeigeKanten(null);
      sz.rahmen(null);
      zeigeVorrat();
      await sz.zurueck();
      if (meine !== lauf) return;
    } else {
      r.satz(rechnung(q), true);
      zeigeFlaechen(q);
      zeigeTerm(termMinus(vor, q, true));
      r.klang.klack();
      await lies(1.6);
      if (meine !== lauf) return;
      zeigeFlaechen(null);
      zeigeKanten(null);
      sz.rahmen(null);
      zeigeVorrat();
      await sz.raeume("ich");
      if (meine !== lauf) return;
    }
    const s = R.sieger(p);
    if (s) return void endeSaal(s);
    if (level.allein) return void dran();
    await ihrZug(meine);
  }
  async function ihrZug(meine) {
    setzePhase("sie");
    sie.laune("denkt");
    sie.schau(-0.5, 0.6);
    if (level.dunkel) await sz.licht(false, 0.35);
    await w.warte(0.4);
    if (meine !== lauf) return;
    const vor = [...p.v],
      q = lektion ? { a: 0, b: 1, c: 1 } : R.ihrZug(p, w1);
    R.lege(p, q);
    if (level.dunkel) buch = { v: vor, z: q };
    sie.winke();
    sie.schau(-0.8, 0);
    r.klang.wusch();
    sz.rahmen(q, "sie");
    zeigeKanten(q, "sie");
    zeigeTerm(termMinus(vor, q));
    await sz.lege(q, klackt);
    if (meine !== lauf) return;
    r.satz(`Die Räuberin nimmt ${mathe(produkt(q))}.`, true);
    r.klang.klack();
    await w.warte(0.55);
    if (meine !== lauf) return;
    sz.rahmen(null);
    zeigeKanten(null);
    sie.laune("froh");
    await sz.raeume("sie");
    if (meine !== lauf) return;
    r.klang.ton(140, { dauer: 0.16, staerke: 0.2, bis: 80 });
    const weg = p.zuege.filter((e) => e.wer === "sie" && !e.fehlt).length;
    sie.fuelle(Math.min(1, weg / 3));
    const s = R.sieger(p);
    if (s) return void endeSaal(s);
    zeigeVorrat();
    r.satz(`Die Räuberin nimmt ${mathe(produkt(q))}. Du bist dran.`, true);
    dran(true);
  }
  function dran(melde) {
    sie.laune("ruhig");
    sie.schau(-0.2, 0.1);
    setzePhase("ich");
    sz.rahmen(z, "ich", true);
    zeigeKanten(z);
    if (!melde) ruhe();
  }

  // ---------- Ergebnis ----------
  async function endeSaal(wer) {
    const meine = lauf,
      gewonnen = wer === "ich";
    setzePhase("ende");
    buch = null;
    zeigeTerm(term(p.v));
    if (level.dunkel) void sz.licht(true, 0.3);
    stand[wer]++;
    if (level.allein && !gewonnen) stand.sie = 0;
    zaehle();
    const ganz = level.allein ? !gewonnen || stand.ich >= level.siege : stand.ich >= level.siege || stand.sie >= level.siege;
    if (gewonnen) {
      if (!level.allein) {
        r.satz(schlussGrund(p.v, level), true);
        sie.laune("staunt");
        sie.schau(-0.6, 0.6);
        await w.warte(0.7);
        if (meine !== lauf) return;
        sie.laune("aerger");
        r.klang.ton(260, { dauer: 0.3, bis: 180, art: "sawtooth", staerke: 0.05 });
        await w.warte(0.45);
        if (meine !== lauf) return;
        r.klang.rausch({ dauer: 0.5, staerke: 0.22, von: 700, bis: 200 });
        await sz.verpufft();
        if (meine !== lauf) return;
      }
      if (ganz || level.allein) (r.klang.jubel(), !w.ruhig && void sz.funken());
      else r.klang.glocke(740);
      if (ganz && !fertig) ((fertig = true), r.melde.geschafft?.());
      await w.warte(level.allein ? 0.5 : 0.25);
    } else {
      r.satz(schlussGrund(p.v, level) + (level.allein ? "" : " Du kannst nichts mehr legen."), true);
      if (ganz) r.melde.versuch?.();
      r.klang.schade();
      sie.laune("froh");
      sie.schau(0, 0);
      await (level.allein || w.ruhig ? w.warte(1) : sz.huepfe(3));
      if (meine === lauf) await w.warte(0.35);
    }
    if (meine !== lauf) return;
    const nochmal = { text: "Noch einmal", tu: () => beginne() },
      naechster = { text: "Nächster Saal", haupt: true, tu: () => neuerSaal() },
      weiter = { text: ort.letztes ? "Zur Übersicht" : "Weiter", tu: () => r.melde.weiter?.() },
      neu = { text: "Neue Säle", haupt: true, tu: () => beginne() },
      { titel, text } = gewonnen ? siegText(ganz) : level.allein ? restText() : verlustText(ganz);
    r.ende({
      titel,
      text: `<p>${text}</p>`,
      fest: true,
      knoepfe: level.allein && !gewonnen ? [{ text: "Noch einmal", haupt: true, tu: () => neuerSaal() }]
        : !ganz ? [naechster]
          : level.zufall ? [neu]
            : gewonnen ? [nochmal, { ...weiter, haupt: true }]
              : [{ ...nochmal, haupt: true }],
    });
    if (!gewonnen && !level.allein) void zeigeRueckblick(meine);
  }
  function siegText(ganz) {
    if (level.allein)
      return {
        titel: ganz ? "Beide Säle sind leer" : "Der Saal ist leer",
        text: `${p.zuege.map((e) => mathe(produkt(e.z))).join(" und ")} räumen zusammen ${mathe(term(p.zuege[0].vor))} ab.`,
      };
    let text = schlussGrund(p.v, level);
    if (ganz && level.zufall) {
      const serie = (r.lies().serie ?? 0) + 1,
        rekord = Math.max(serie, r.lies().rekord ?? 0);
      r.merke({ serie, rekord });
      if (serie > 1) text += ` Das war Sieg ${serie} in Folge${rekord > serie ? `, dein Rekord ist ${rekord}` : ""}.`;
    }
    return { titel: ganz ? `Du gewinnst ${stand.ich}&nbsp;zu&nbsp;${stand.sie}` : "Dieser Saal gehört dir", text };
  }
  function verlustText(ganz) {
    if (ganz && level.zufall) r.merke({ serie: 0 });
    const e = R.rueckblick(p);
    return {
      titel: ganz ? `Die Räuberin gewinnt ${stand.sie}&nbsp;zu&nbsp;${stand.ich}` : "Dieser Saal geht an die Räuberin",
      text: e ? rueckblickSatz(e, level) : schlussGrund(p.v, level),
    };
  }
  function restText() {
    const vor = p.zuege[0].vor,
      l = p.zuege.at(-1).nach;
    return { titel: "Es ist etwas übrig",
      text: `Von ${mathe(term(vor))} liegen noch ${mathe(term(l))}. Überlege beim ersten Rechteck, was für das zweite bleibt.` };
  }
  /** Der Boden springt zu dem Zug zurück, der gewonnen hätte, und zeigt ihn */
  async function zeigeRueckblick(meine) {
    const e = R.rueckblick(p);
    if (!e) return;
    await w.warte(0.5);
    if (meine !== lauf) return;
    sz.setze(e.vor);
    zeigeTerm(term(e.vor));
    sie.laune("ruhig");
    await w.warte(0.5);
    if (meine !== lauf) return;
    sz.rahmen(e.z, "ich");
    zeigeKanten(e.z);
    zeigeTerm(termMinus(e.vor, e.z, true));
    await sz.lege(e.z, klackt);
    if (meine !== lauf) return;
    zeigeFlaechen(e.z);
  }

  // ---------- Beginn ----------
  function beginne() {
    stand = { ich: 0, sie: 0 };
    fertig = false;
    if (level.allein) nr = 0;
    return neuerSaal();
  }
  async function neuerSaal() {
    const meine = ++lauf;
    w.stopp();
    zug = null;
    lektion = false;
    buch = null;
    r.ende(null);
    $("pult").style.minHeight = "";
    zeigeFlaechen(null);
    let vorrat;
    if (level.zufall) vorrat = R.zufallsVorrat(level, erst ?? neueSaat());
    else vorrat = level.lagen[(level.allein ? stand.ich : nr++) % level.lagen.length];
    erst = null;
    p = R.neuerSaal(vorrat, level);
    z = { a: level.formen[0], b: 1, c: 1 };
    setzePhase("zieht");
    zeigeKanten(null);
    sz.rahmen(null);
    sie.laune("ruhig");
    zeigeVorrat();
    if (stand.ich + stand.sie) ruhe();
    else r.satz(level.text);
    r.klang.rausch({ dauer: 0.6, staerke: 0.08, von: 400, bis: 1400 });
    const da = sz.neu(vorrat, level);
    await da;
    if (meine !== lauf) return;
    if (level.dunkel) await sz.licht(false);
    if (meine !== lauf) return;
    sie.schau(-0.2, 0.1);
    setzePhase("ich");
    sz.rahmen(z, "ich", true);
    zeigeKanten(z);
  }
  const wenn = async (f) => {
    while (!f()) await new Promise((o) => setTimeout(o, 60));
  };
  let kartenOrt = "unten";
  async function fuehre() {
    // der geführte Zug beginnt den Saal neu, mitten in der Partie gibt es darum Karten zum Lesen
    const erste = level.id === "fliesen-1" && !stand.ich && !stand.sie && !p.zuege.length,
      x = mathe(term([0, 1, 0])),
      sorten = level.formen[0] ? `${mathe(term([1, 0, 0]))} ist ein Quadrat, ${x} ein Streifen` : `${x} ist ein Streifen`;
    kartenOrt = "oben";
    if (!erste) {
      await r.fuehre([
        { text: buch ? "Oben steht, was vor ihrem Zug lag, und dahinter das Rechteck, das sie genommen hat. Multipliziere es aus und zieh es ab."
            : `Oben steht, was im Boden liegt: ${sorten}, dazu die Einer.${level.dunkel ? " Nach ihrem Zug rechnest du den Rest selbst aus." : ""}`,
          ziel: () => $("term"), weiter: "Weiter" },
        { text: "Stell die beiden Seiten des Rechtecks ein, im Term oder durch Ziehen an der Ecke. Lege es erst, wenn du weißt, was es braucht.",
          ziel: () => $("formel"), weiter: "Weiter" },
        level.allein
          ? { text: "Passt nach dem ersten Rechteck kein zweites genau auf den Rest, leg das erste zurück.", weiter: "Los" }
          : { text: `Fehlen Fliesen, ist dein Zug weg. ${FREI} Räum also eine Sorte leer.`, ziel: () => $("zaehler"), weiter: "Los" },
      ]);
      return;
    }
    nr = 0;
    stand = { ich: 0, sie: 0 };
    void neuerSaal();
    const meine = lauf,
      drin = () => meine === lauf;
    lektion = true;
    kartenOrt = "unten";
    await wenn(() => !drin() || phase === "ich");
    if (!drin()) return;
    const ganz = await r.fuehre([
      { text: `Hier liegen 5 Streifen und 8 Einer. Ein Streifen ist ${mathe('<i class="v">x</i>')} lang und 1 breit, ` +
          `darum steht oben ${mathe(term([0, 5, 8]))}.`,
        ziel: () => $("term"), weiter: "Weiter" },
      {
        text: `Ihr nehmt abwechselnd ein Rechteck. Stell ${mathe(produkt({ a: 0, b: 2, c: 2 }))} ein: Tippe auf eine Lücke, dann auf die 2.`,
        ziel: () => $("formel"),
        fertig: () => !drin() || (z.b === 2 && z.c === 2),
      },
      { text: "Leg das Rechteck.", ziel: () => $("legen"), fertig: () => !drin() || phase !== "ich" },
    ]);
    if (!drin()) return;
    if (!ganz) return void (lektion = false);
    await wenn(() => !drin() || (phase === "ich" && p.zuege.length > 1));
    if (!drin()) return;
    lektion = false;
    kartenOrt = "unten";
    await r.fuehre([
      {
        text: "Jetzt liegen noch 2 Streifen und 3 Einer. Ohne Streifen oder ohne Einer geht kein Rechteck. " +
          "Nimm von einer Sorte alle, dann verliert die Räuberin.",
        ziel: () => $("term"),
        weiter: "Los",
      },
    ]);
  }
  // Karten liegen in der freien Ecke neben dem Teppich, hochkant über oder unter dem Rechteck
  r.karteOrt((_, h) => {
    if (!p) return null;
    const f = r.frei(),
      t = $("term").getBoundingClientRect(),
      o = $("blatt").getBoundingClientRect(),
      links = sz.pixel("rechteck").x - f.x - 84;
    if (f.b > f.h * 1.3 && f.b > 700) {
      // quer: freie Ecke links, sonst rechts über den Füßen der Räuberin
      const ganz = 21.5 * parseFloat(getComputedStyle($("blatt")).fontSize), // am Beamer mit der Schrift breiter
        breit = Math.min(links, ganz),
        frei = links > 268 && !sz.neben(), // schmaler passen „Noch ein Tipp“ und „Alles klar“ nicht nebeneinander
        k = $("karte");
      k.style.width = (frei ? breit : ganz) + "px";
      return { x: frei ? f.x + 12 : f.x + f.b - ganz - 12, y: f.y + f.h - k.offsetHeight - 12, b: frei ? breit : ganz };
    }
    const breit = Math.min(f.b - 20, 460),
      k = $("karte");
    k.style.width = breit + "px"; // erst die Breite, dann stimmt die Höhe
    h = k.offsetHeight;
    return { x: f.x + (f.b - breit) / 2, y: kartenOrt === "oben" ? t.bottom - o.top + 6 : f.y + f.h - h - 8, b: breit };
  });

  const spiel = {
    starte(neu, wo = {}) {
      level = neu;
      ort = wo;
      nr = 0;
      r.karteZu();
      r.satz(level.text); // vor dem Titel: Ab da misst der Rahmen, ob das Bedienfeld wächst
      r.titel(level.name, ort.nummer);
      $("blatt").classList.toggle("dreifach", level.formen.length > 1);
      $("blatt").classList.toggle("einfach", !level.formen[0]);
      void beginne();
      kartenOrt = "unten";
      if (ort.erklaeren) void fuehre();
      else if (level.karte) void r.karte(KARTEN[level.karte](level), { knopf: "Los" });
    },
    beende() {
      lauf++;
      phase = "aus";
    },
    probe: {
      stand: () => ({ level: level?.id, phase, v: p?.v, z, zuege: p?.zuege.length, letzter: p?.zuege.at(-1), ...stand, boden: sz.zahl(), lektion,
        nr }),
      raffer: (x) => w.raffer(x),
      saat(n) {
        erst = n;
        void beginne();
      },
      /** guter Zug aus der jetzigen Lage */
      zug: (art = "plant") => (level.allein ? (R.raeumeAus(p.v, level, level.allein - p.zuege.length) ?? [])[0] : R.KINDER[art](p.v, level,
        wuerfel(p.zuege.length + nr))),
      stelleEin: (q) => stelleEin(q),
      legen: () => legen(),
      ecke: () => w.schirm(sz.ort.griff()),
      /** spielt bis zum Sieg über dieselben Wege wie das Kind */
      async loese(art = "plant") {
        r.karteZu();
        for (let i = 0; i < 400 && !fertig; i++) {
          if (phase === "ich") {
            stelleEin(spiel.probe.zug(art));
            await legen();
          } else if (phase === "ende" && !$("ende").hidden) {
            await w.warte(0.6);
            if (!fertig) await (stand.sie >= level.siege ? beginne() : neuerSaal());
          } else await w.warte(0.05);
        }
        return fertig;
      },
      sz,
    },
  };
  return spiel;
}
