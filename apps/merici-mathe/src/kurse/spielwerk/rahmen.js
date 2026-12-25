// Rahmen für ein Lernspiel: Shadow DOM, Kopfzeile, Bedienfeld, Erklärkarte, Ergebnis. Kennt keine Regeln und keine Szene.
import "../term-transporter/spiel/schriften.css";
import grund from "./stil.css?inline";
import { baueKlang } from "./klang.js";

const GERUEST = `
  <canvas id="bild"></canvas>
  <div id="schilder"></div>
  <header>
    <div class="leiste" id="kopf">
      <button id="zurueck" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
      <h1 id="name"></h1>
    </div>
    <div class="leiste" id="rechtsoben">
      <span id="zaehler"></span>
      <button id="hilfe" type="button" aria-label="Hilfe" aria-expanded="false" aria-controls="auswahl">?</button>
      <button id="ton" type="button"></button>
      <div id="auswahl" hidden><button id="tipp" type="button">Tipp</button><button id="erklaerung" type="button">Erklärung</button></div>
    </div>
  </header>
  <section id="pult" aria-label="Bedienfeld"><p id="satz" role="status"></p><div id="feld"></div><div id="ende" hidden></div></section>
  <div id="karte" role="dialog" aria-label="Erklärung" hidden><p aria-live="polite"></p><footer><button id="skip" type="button">Überspringen</button><span class="schritte" aria-hidden="true"></span><button class="haupt" id="karte-weiter" type="button"></button></footer></div>
  <i id="ring" hidden></i>`;
const TON_AN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg>',
  TON_AUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>';
const SCHRIFTEN = ['500 40px "Jost"', '700 40px "Jost"', '40px "Mathe"', 'italic 40px "Mathe"'];

/** rem hängt an der Schriftgröße der fremden Seite, darum eine eigene Einheit */
const eigen = (css) => css.replace(/(-?[\d.]+)rem\b/g, "calc($1 * var(--rem))");

/**
 * Baut den Rahmen in `element` (das braucht eine Größe).
 * optionen: wie bei starteSpiel (index.d.ts): hinaus, stumm, ton, melde, speicher. css: Stil des Spiels (?inline), kommt nach dem Grundstil.
 */
export async function baueRahmen(element, optionen, css = "") {
  const { hinaus, stumm = false, ton, melde = {}, speicher } = optionen;
  await Promise.all(SCHRIFTEN.map((s) => document.fonts.load(s, "x0Ä").catch(() => {}))); // Leinwände zeichnen nicht nach
  const wurzel = element.shadowRoot ?? element.attachShadow({ mode: "open" });
  wurzel.innerHTML = `<style>${eigen(grund)}\n${eigen(css)}</style><div id="blatt">${GERUEST}</div>`;
  const $ = (id) => wurzel.getElementById(id),
    aus = new AbortController(),
    klang = baueKlang(stumm),
    masse = new Set();
  let gemerkt = {},
    schritte = null,
    nr = 0,
    tippText = null,
    erklaere = null,
    fest = false, // Höhe des Bedienfelds gehalten
    ort = null, // eigener Platz der Erklärkarte
    danach = null; // wartet auf das Schließen einer einzelnen Karte

  const r = {
    wurzel,
    /** Element im Spiel nach id */
    $,
    klang,
    melde,
    hinaus,
    /** Ereignis anmelden, wird beim Abbauen von selbst abgemeldet */
    hoer: (ziel, art, tu, o = {}) => ziel.addEventListener(art, tu, { ...o, signal: aus.signal }),
    /** Wird bei jeder Größenänderung (Fenster, Bedienfeld) gerufen und einmal sofort */
    beiMass(tu) {
      masse.add(tu);
      tu();
    },
    /** Freies Rechteck der Bühne in Pixeln: das Bild ohne Kopfzeile und Bedienfeld */
    frei() {
      const B = element.clientWidth,
        H = element.clientHeight,
        p = $("pult"),
        q = p.getBoundingClientRect(),
        o = element.getBoundingClientRect(),
        oben = $("kopf").getBoundingClientRect().bottom - o.top + 6;
      if (p.hidden || !q.width) return { x: 0, y: oben, b: B, h: H - oben };
      if (q.height > H * 0.8) return { x: 0, y: oben, b: q.left - o.left, h: H - oben }; // Bedienfeld an der rechten Seite
      return { x: 0, y: oben, b: B, h: q.top - o.top - oben };
    },
    /** Name des Levels, davor seine Nummer. Ein offener Tipp aus dem Level davor geht dabei zu */
    titel(name, nummer) {
      if (!schritte && !$("karte").hidden) r.karteZu();
      $("name").textContent = (nummer ? nummer + ". " : "") + name;
    },
    /** kurzer Stand oben rechts, zum Beispiel „Fahrt 2“ */
    zaehler(html = "") {
      if ($("zaehler").innerHTML !== html) $("zaehler").innerHTML = html;
    },
    /** Zeile über dem Bedienfeld. meldung = Rückmeldung (fett), sonst Aufgabe (leise) */
    satz(html, meldung = false) {
      $("satz").innerHTML = html;
      $("satz").classList.toggle("meldung", meldung);
      gemessen();
    },
    /** Hinter dem Fragezeichen: Tipp (HTML), Einführung (Funktion) und eigene Einträge mehr: [{ text, tu }]. Ohne alles verschwindet der Knopf */
    hilfe({ tipp = null, erklaerung = null, mehr = [] }) {
      tippText = tipp;
      erklaere = erklaerung;
      $("tipp").hidden = !tipp;
      $("erklaerung").hidden = !erklaerung;
      $("hilfe").hidden = !tipp && !erklaerung && !mehr.length;
      for (const b of $("auswahl").querySelectorAll(".mehr")) b.remove();
      for (const m of mehr) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "mehr";
        b.textContent = m.text;
        b.addEventListener("click", () => (klappe(false), m.tu()));
        $("auswahl").append(b);
      }
    },
    /**
     * Geführter Anfang. Schritt: { text (HTML), ziel: () => Element, Rechteck {x, y, b, h} oder null (bekommt einen Ring),
     * fertig: () => Boolean (geht von selbst weiter, wenn das Kind es getan hat) oder weiter: "Beschriftung" (Knopf), start: () => void }
     * Das Versprechen endet mit true (durchgespielt) oder false (übersprungen).
     */
    fuehre(liste) {
      nr++;
      const meine = nr;
      return new Promise((fertig) => {
        schritte = { liste, i: -1, ende: (ganz) => (karteWeg(), fertig(ganz)) };
        weiter();
        const wache = setInterval(() => {
          if (meine !== nr || !schritte) return clearInterval(wache);
          if (schritte.liste[schritte.i].fertig?.()) weiter();
          else karteLage();
        }, 120);
        aus.signal.addEventListener("abort", () => clearInterval(wache));
      });
    },
    fuehrt: () => !!schritte,
    /** Einzelne Karte mit einem Knopf, zum Beispiel für eine Neuerung im Level. Das Versprechen endet beim Schließen */
    karte(html, { knopf = "Weiter" } = {}) {
      r.karteZu();
      zeigeKarte(html, { knopf });
      return new Promise((fertig) => (danach = fertig));
    },
    /** Offene Einführung, Tipp oder Karte von außen schließen (Levelwechsel) */
    karteZu: () => (schritte ? schritte.ende(false) : karteWeg()),
    /** Eigener Platz der Erklärkarte: tu(breite, höhe) → { x, y, b (Breite, wenn anders) } in Pixeln der Bühne oder null (dann sucht der Rahmen eine freie Ecke) */
    karteOrt(tu) {
      ort = tu;
    },
    /**
     * Ergebnis statt des Bedienfelds: { titel, text (HTML), knoepfe: [{ text, tu, haupt }] }, null räumt es weg.
     * Der Hauptknopf steht rechts und bekommt den Fokus. fest: true hält das Bedienfeld so hoch wie eben, dann springt die Bühne nicht.
     */
    ende(e) {
      if (e?.fest || fest) $("pult").style.minHeight = e?.fest ? $("pult").offsetHeight + "px" : "";
      fest = !!e?.fest;
      $("blatt").classList.toggle("fertig", !!e);
      $("ende").hidden = !e;
      if (e) {
        $("ende").innerHTML = `<h2>${e.titel}</h2><div class="worte">${e.text ?? ""}</div><div class="knoepfe"></div>`;
        let zuletzt = performance.now() - 150; // Doppeltipp: kein Level überspringen, nichts treffen, was gerade erst erschienen ist
        for (const k of e.knoepfe ?? []) {
          const b = document.createElement("button");
          b.type = "button";
          b.className = k.haupt ? "haupt" : "taste";
          b.textContent = k.text;
          b.addEventListener("click", (ev) => {
            if (ev.timeStamp - zuletzt < 500) return;
            zuletzt = ev.timeStamp;
            klang.tipp();
            k.tu();
          });
          $("ende").lastChild.append(b);
          if (k.haupt) b.focus({ preventScroll: true });
        }
      }
      gemessen();
    },
    /** Bleibt auf dem Gerät (Sammelhefte, Rekorde): kleine Werte, je Spiel ein Objekt */
    lies: () => speicher?.lies() ?? gemerkt,
    merke(neu) {
      gemerkt = { ...r.lies(), ...neu };
      speicher?.schreib(gemerkt);
    },
    beende() {
      nr++;
      schritte = null;
      aus.abort();
      waechter.disconnect();
      klang.beende();
      wurzel.innerHTML = "";
    },
  };

  function gemessen() {
    for (const tu of masse) tu();
    if (!$("karte").hidden) karteLage();
  }
  function weiter() {
    const s = schritte;
    if (!s) return;
    if (++s.i >= s.liste.length) return s.ende(true);
    const z = s.liste[s.i];
    z.start?.();
    if (schritte !== s) return;
    zeigeKarte(z.text, { knopf: z.weiter, da: s.i + 1, von: s.liste.length, skip: "Überspringen" });
  }
  function zeigeKarte(html, { knopf, da = 0, von = 0, skip }) {
    const k = $("karte"),
      w = $("karte-weiter");
    k.hidden = false;
    k.querySelector("p").innerHTML = html;
    k.querySelector(".schritte").innerHTML = Array.from({ length: von > 1 ? von : 0 }, (_, i) => `<i class="${i < da ? "da" : ""}"></i>`).join("");
    w.hidden = !knopf;
    w.textContent = knopf ?? "";
    $("skip").hidden = !skip || (!!knopf && da === von);
    karteLage(true);
    if (knopf) w.focus({ preventScroll: true });
  }
  function karteWeg() {
    schritte = null;
    $("karte").hidden = $("ring").hidden = true;
    danach?.();
    danach = null;
  }
  /** Karte in die Ecke der freien Bühne, in der sie das Ziel nicht verdeckt */
  let platz = "";
  function karteLage(neu) {
    const k = $("karte"),
      f = r.frei(),
      o = element.getBoundingClientRect(),
      z = schritte?.liste[schritte.i]?.ziel?.(),
      q = z?.getBoundingClientRect ? ((t) => ({ x: t.left - o.left, y: t.top - o.top, b: t.width, h: t.height }))(z.getBoundingClientRect()) : z;
    const breit = Math.min(f.b - 20, 24 * parseFloat(getComputedStyle($("blatt")).fontSize));
    k.style.width = breit + "px";
    const wunsch = ort?.(breit, k.offsetHeight);
    if (wunsch?.b) k.style.width = wunsch.b + "px";
    const h = k.offsetHeight,
      R = 10;
    const orte = [
      ["ro", f.x + f.b - breit - R, f.y + R],
      ["lo", f.x + R, f.y + R],
      ["mo", f.x + (f.b - breit) / 2, f.y + R],
      ["ru", f.x + f.b - breit - R, f.y + f.h - h - R],
      ["lu", f.x + R, f.y + f.h - h - R],
      ["mu", f.x + (f.b - breit) / 2, f.y + f.h - h - R],
    ].map(([n, x, y]) => {
      const flaeche = q && q.b ? Math.max(0, Math.min(x + breit, q.x + q.b + 12) - Math.max(x, q.x - 12)) * Math.max(0, Math.min(y + h, q.y + q.h + 12) - Math.max(y, q.y - 12)) : 0;
      return { n, x, y, w: flaeche - (!neu && n === platz ? 400 : 0) }; // bleibt stehen, solange es geht
    });
    const best = orte.reduce((a, b) => (b.w < a.w ? b : a));
    platz = best.n;
    Object.assign(k.style, wunsch ? { left: wunsch.x + "px", top: wunsch.y + "px" } : { left: best.x + "px", top: Math.max(f.y + 4, best.y) + "px" });
    const ring = $("ring");
    ring.hidden = !(q && q.b);
    if (!ring.hidden) Object.assign(ring.style, { left: q.x - 5 + "px", top: q.y - 5 + "px", width: q.b + 10 + "px", height: q.h + 10 + "px" });
  }

  // Kopfzeile
  $("zurueck").setAttribute("aria-label", hinaus.text);
  $("zurueck").title = hinaus.text;
  r.hoer($("zurueck"), "click", () => hinaus.tu());
  const zeigeTon = () => {
    $("ton").innerHTML = klang.stumm ? TON_AUS : TON_AN;
    $("ton").setAttribute("aria-label", klang.stumm ? "Ton einschalten" : "Ton ausschalten");
  };
  zeigeTon();
  r.hoer($("ton"), "click", () => {
    klang.stumm = !klang.stumm;
    zeigeTon();
    klang.tipp();
    ton?.(klang.stumm);
  });
  const klappe = (auf) => {
    $("auswahl").hidden = !auf;
    $("hilfe").setAttribute("aria-expanded", String(auf));
  };
  r.hoer($("hilfe"), "click", () => klappe($("auswahl").hidden));
  r.hoer(wurzel, "pointerdown", (e) => !e.target.closest("#rechtsoben") && klappe(false));
  r.hoer($("tipp"), "click", () => {
    klappe(false);
    schritte?.ende(false);
    melde.tipp?.();
    zeigeKarte(tippText, { knopf: "Weiter" });
  });
  r.hoer($("erklaerung"), "click", () => {
    klappe(false);
    schritte?.ende(false);
    erklaere?.();
  });
  r.hoer($("skip"), "click", () => schritte?.ende(false));
  r.hoer($("karte-weiter"), "click", () => (klang.tipp(), schritte ? weiter() : karteWeg()));
  r.hilfe({});
  const waechter = new ResizeObserver(gemessen);
  waechter.observe(element);
  waechter.observe($("pult"));
  return r;
}
