// Rahmen für ein Lernspiel: Shadow DOM, Kopfzeile, Bedienfeld, Erklärkarte, Ergebnis. Kennt keine Regeln und keine Szene.
import "../term-transporter/spiel/schriften.css";
import grund from "./stil.css?inline";
import { baueKlang } from "./klang.js";
import { standText } from "./stand.js";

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
      <div id="auswahl" style="width: max-content" hidden><button id="tipp" type="button">Tipp</button><button id="erklaerung" type="button">Erklärung</button><button id="fehler" type="button" style="white-space: nowrap" hidden>Fehler melden</button></div>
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
 * optionen: wie bei starteSpiel (index.d.ts): hinaus, stumm, ton, melde, melden, speicher. css: Stil des Spiels (?inline), kommt nach dem Grundstil.
 */
export async function baueRahmen(element, optionen, css = "") {
  const { hinaus, stumm = false, ton, melde = {}, melden: fehlerMelden, speicher } = optionen;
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
    tipps = [], // Stufen des Tipps
    tippNr = 0, // so weit hat das Kind sie schon geöffnet
    tippJetzt = null, // offene Stufe
    erklaere = null,
    lose = false, // Ergebnis darf eine eigene Höhe haben
    lange = [], // Texte, für die über dem Bedienfeld von Anfang an Platz sein soll
    satzHoch = 0, // höchster Text dieses Levels: So viel Platz behält die Zeile
    pultHoch = 0, // Höhe des Bedienfelds in diesem Level, ohne Ergebnis und offene Karte
    karteHoch = 0, // dasselbe, solange eine Karte offen ist
    seit = 0, // Beginn des Levels
    neuesLevel = true, // Höhe steht noch nicht fest
    platzFeld = null, // so viel lässt die Bühne unten frei: folgt der Höhe des Bedienfelds sanft. null = genau seine Höhe
    fahrt = null, // laufende Bewegung dorthin: { bild, ziel }
    warFest = false,
    breite = 0,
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
    /** Freies Rechteck der Bühne in Pixeln: das Bild ohne Kopfzeile und Bedienfeld. Was darin liegt, verdeckt das Bedienfeld nie */
    frei() {
      const B = element.clientWidth,
        H = element.clientHeight,
        p = $("pult"),
        q = p.getBoundingClientRect(),
        o = element.getBoundingClientRect(),
        oben = $("kopf").getBoundingClientRect().bottom - o.top + 6;
      if (p.hidden || !q.width) return { x: 0, y: oben, b: B, h: H - oben };
      if (seitlich(q, o)) return { x: 0, y: oben, b: q.left - o.left, h: H - oben };
      return { x: 0, y: oben, b: B, h: q.bottom - (platzFeld ?? q.height) - o.top - oben };
    },
    /** Die längsten Rückmeldungen des Spiels (HTML): Ihr Platz ist von Anfang an frei, sonst wird das Bedienfeld mitten im Level höher und die Bühne rückt nach */
    langeTexte(liste) {
      lange = liste;
    },
    /** Name des Levels, davor seine Nummer. Ein offener Tipp aus dem Level davor geht dabei zu */
    titel(name, nummer) {
      if (!schritte && !$("karte").hidden) r.karteZu();
      neuesLevel = true;
      seit = performance.now();
      vonVorn();
      requestAnimationFrame(() => {
        neuesLevel = false; // bis hierhin hat das Spiel sein Bedienfeld gebaut
        if (aus.signal.aborted) return;
        halteSatz();
        gemessen();
      });
      const neu = (nummer ? nummer + ". " : "") + name;
      if (neu !== $("name").textContent) tippNr = 0;
      $("name").textContent = neu;
    },
    /** kurzer Stand oben rechts, zum Beispiel „Fahrt 2“ */
    zaehler(html = "") {
      if ($("zaehler").innerHTML !== html) $("zaehler").innerHTML = html;
    },
    /**
     * Zeile über dem Bedienfeld. meldung = Rückmeldung (fett), sonst Aufgabe (leise).
     * Ihr Platz wächst im Level höchstens und schrumpft nie.
     */
    satz(html, meldung = false) {
      const vorher = $("pult").offsetHeight;
      $("satz").innerHTML = html;
      $("satz").classList.toggle("meldung", meldung);
      halteSatz();
      const mehr = $("pult").offsetHeight - vorher;
      if (mehr || !vorher || element.clientWidth !== breite) gemessen(); // sonst hat sich nichts verschoben
    },
    /**
     * Hinter dem Fragezeichen: Tipp (HTML oder Liste von Stufen), Einführung (Funktion) und eigene Einträge mehr: [{ text, tu }], zuletzt immer „Fehler melden“. Ohne alles verschwindet der Knopf.
     * Stufen vom allgemeinen Rat bis zum Teil der Lösung, jede ein Text, eine Funktion (sieht beim Öffnen auf den Stand des Spiels) oder
     * { text, ziel: () => Element oder Rechteck (bekommt einen Ring), zu: () => void (Karte geht zu) }. Das Kind holt sie einzeln.
     */
    hilfe({ tipp = null, erklaerung = null, mehr = [] }) {
      const neu = [tipp ?? []].flat();
      if (neu.length !== tipps.length || neu.some((x, i) => typeof x === "string" && x !== tipps[i])) tippNr = 0;
      tipps = neu;
      erklaere = erklaerung;
      $("tipp").hidden = !tipps.length;
      $("erklaerung").hidden = !erklaerung;
      $("hilfe").hidden = !fehlerMelden && !tipps.length && !erklaerung && !mehr.length;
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
    /** Eigener Platz der Erklärkarte: tu(breite, höhe) → { x, y, b (Breite, wenn anders), fest (bleibt auch auf kleinen Schirmen dort, die Bühne macht Platz) } in Pixeln der Bühne oder null (dann sucht der Rahmen eine freie Ecke) */
    karteOrt(tu) {
      ort = tu;
    },
    /**
     * Ergebnis statt des Bedienfelds: { titel, text (HTML), knoepfe: [{ text, tu, haupt }] }, null räumt es weg.
     * Der Hauptknopf steht rechts und bekommt den Fokus. Das Bedienfeld bleibt mindestens so hoch wie eben, damit die Bühne nicht springt; fest: false hebt das auf.
     * Braucht das Ergebnis mehr, rückt die Bühne sanft nach und danach wieder zurück.
     */
    ende(e) {
      lose = e?.fest === false;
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
      halt();
      aus.abort();
      waechter.disconnect();
      klang.beende();
      wurzel.innerHTML = "";
    },
  };

  /** Bedienfeld an der rechten Seite statt unten? */
  const seitlich = (q, o) => q.left - o.left > o.width * 0.3 && q.height > o.height * 0.6;
  /** Handy hochkant: So viele Zeilen Text bekommen höchstens festen Platz, die Bühne braucht den Rest. Sonst gilt, was das Spiel vorgibt */
  const zeilen = () => (element.clientWidth > 560 || element.clientWidth > element.clientHeight ? 0 : element.clientHeight < 640 ? 2 : 3);
  /** Alle Höhen vergessen: neues Level oder anderes Fenster */
  function vonVorn() {
    satzHoch = pultHoch = karteHoch = 0;
    platzFeld = null;
    halt();
    $("pult").style.minHeight = $("satz").style.minHeight = "";
  }
  /** Das Spiel hält in der Textzeile gerade Platz für seine Karte frei (--kartenplatz in seinem Stil) */
  const fest = () => !!getComputedStyle($("satz")).getPropertyValue("--kartenplatz").trim();
  /** Der Text behält den Platz des längsten bisherigen */
  function halteSatz() {
    const s = $("satz"),
      n = zeilen();
    if (!s.offsetHeight) return;
    s.style.minHeight = "";
    if (fest()) return;
    s.style.flex = "none"; // manche Spiele strecken die Zeile: Hier zählt nur, was der Text selbst braucht
    const wunsch = parseFloat(getComputedStyle(s).minHeight) || 0; // aus dem Stil des Spiels
    if (n) s.style.minHeight = "0";
    /** Höhe des Textes, am Handy lange Texte etwas kleiner */
    const messe = () => {
      s.classList.remove("dicht");
      const zeile = parseFloat(getComputedStyle(s).lineHeight);
      if (n && s.offsetHeight > (n + 0.6) * zeile) s.classList.add("dicht");
      return Math.max(s.offsetHeight, n ? Math.min(wunsch, n * zeile) : 0);
    };
    if (!satzHoch && lange.length) {
      const jetzt = [...s.childNodes], fett = s.classList.contains("meldung");
      s.classList.add("meldung");
      for (const t of lange) (s.innerHTML = t), (satzHoch = Math.max(satzHoch, messe()));
      s.classList.toggle("meldung", fett);
      s.replaceChildren(...jetzt);
    }
    satzHoch = Math.max(satzHoch, messe());
    s.style.flex = "";
    s.style.minHeight = satzHoch + "px";
  }
  /**
   * Das Bedienfeld behält im Level seine größte bisherige Höhe. Ergebnis und Karten dürfen höher sein, danach geht es auf seine Höhe zurück.
   * Die Bühne erfährt jede Änderung und rückt sanft nach: Das Bedienfeld liegt nie auf etwas, das man zum Spielen braucht.
   */
  function haltePult() {
    const p = $("pult"),
      fertig = !$("ende").hidden,
      gehalten = fest(),
      karte = gehalten || !$("karte").hidden;
    if (warFest && !gehalten) halteSatz();
    warFest = gehalten;
    if (neuesLevel && !fertig) return;
    p.style.minHeight = "";
    const h = p.offsetHeight;
    if (!h || seitlich(p.getBoundingClientRect(), element.getBoundingClientRect())) return void (platzFeld = null); // versteckt oder an der Seite
    if (!karte) karteHoch = 0;
    if (!fertig && !karte) pultHoch = Math.max(pultHoch, h);
    else if (karte && (!pultHoch || Math.abs(h - pultHoch) <= 90)) karteHoch = Math.max(karteHoch, h, pultHoch);
    const eigen = karte && pultHoch && Math.abs(h - pultHoch) > 90; // Karte im Bedienfeld
    if (!eigen && !gehalten && !(fertig && lose)) p.style.minHeight = (karte && !fertig ? karteHoch : pultHoch) + "px";
    ruecke(p.offsetHeight);
  }
  /** Bühne an die Höhe des Bedienfelds angleichen: am Anfang des Levels sofort, sonst in einer sanften Bewegung */
  function ruecke(hoehe) {
    if (fahrt?.ziel === hoehe) return;
    halt();
    if (platzFeld === null || performance.now() - seit < 300 || matchMedia("(prefers-reduced-motion: reduce)").matches) return void (platzFeld = hoehe);
    const von = platzFeld,
      los = performance.now();
    if (Math.abs(hoehe - von) < 1) return void (platzFeld = hoehe);
    const schritt = () => {
      const k = Math.min(1, (performance.now() - los) / 350);
      platzFeld = von + (hoehe - von) * k * k * (3 - 2 * k);
      if (k < 1) fahrt.bild = requestAnimationFrame(schritt);
      else fahrt = null;
      melden();
    };
    fahrt = { ziel: hoehe, bild: requestAnimationFrame(schritt) };
  }
  function halt() {
    if (fahrt) cancelAnimationFrame(fahrt.bild);
    fahrt = null;
  }
  function melden() {
    for (const tu of masse) tu();
    if (!$("karte").hidden) karteLage();
  }
  /** Anderes Fenster, anderer Umbruch: neu anfangen */
  function neuesFenster() {
    if (element.clientWidth === breite) return;
    breite = element.clientWidth;
    vonVorn();
    halteSatz();
  }
  function gemessen() {
    neuesFenster();
    haltePult();
    melden();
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
    $("skip").textContent = skip ?? "";
    $("skip").hidden = !skip || (!!knopf && da === von);
    haltePult(); // beim Wechsel der Karten war sie kurz weg
    karteLage(true);
    if (knopf) w.focus({ preventScroll: true });
  }
  function zeigeTipp(n) {
    tippNr = Math.min(n, tipps.length - 1);
    const s = tipps[tippNr],
      stufe = typeof s === "object" ? s : { text: s };
    melde.tipp?.(tippNr + 1);
    tippJetzt = stufe;
    zeigeKarte(typeof stufe.text === "function" ? stufe.text() : stufe.text, {
      knopf: tipps.length > 1 ? "Alles klar" : "Weiter",
      da: tippNr + 1,
      von: tipps.length,
      skip: "Noch ein Tipp",
    });
  }
  function karteWeg() {
    schritte = null;
    const offen = tippJetzt;
    tippJetzt = null;
    offen?.zu?.();
    $("karte").hidden = $("ring").hidden = true;
    haltePult();
    danach?.();
    danach = null;
  }
  /** Karte in die Ecke der freien Bühne, in der sie das Ziel nicht verdeckt */
  let platz = "";
  function karteLage(neu) {
    const k = $("karte"),
      f = r.frei(),
      o = element.getBoundingClientRect(),
      z = (schritte ? schritte.liste[schritte.i] : tippJetzt)?.ziel?.(),
      q = z?.getBoundingClientRect ? ((t) => ({ x: t.left - o.left, y: t.top - o.top, b: t.width, h: t.height }))(z.getBoundingClientRect()) : z;
    const breit = Math.min(f.b - 20, 24 * parseFloat(getComputedStyle($("blatt")).fontSize));
    k.style.width = breit + "px";
    const wunsch = ort?.(breit, k.offsetHeight);
    if (wunsch?.b) k.style.width = wunsch.b + "px";
    const h = k.offsetHeight,
      R = 10;
    /** Fläche, die eine Karte an diesem Platz von einem Rechteck verdeckt */
    const ueber = (x, y, b, hoch, t, rand = 0) =>
      Math.max(0, Math.min(x + b, t.x + t.b + rand) - Math.max(x, t.x - rand)) * Math.max(0, Math.min(y + hoch, t.y + t.h + rand) - Math.max(y, t.y - rand));
    const orte = [
      ["ro", f.x + f.b - breit - R, f.y + R],
      ["lo", f.x + R, f.y + R],
      ["mo", f.x + (f.b - breit) / 2, f.y + R],
      ["ru", f.x + f.b - breit - R, f.y + f.h - h - R],
      ["lu", f.x + R, f.y + f.h - h - R],
      ["mu", f.x + (f.b - breit) / 2, f.y + f.h - h - R],
    ].map(([n, x, y]) => {
      const flaeche = q && q.b ? ueber(x, y, breit, h, q, 12) : 0;
      return { n, x, y, w: flaeche - (!neu && n === platz ? 400 : 0) }; // bleibt stehen, solange es geht
    });
    const best = orte.reduce((a, b) => (b.w < a.w ? b : a));
    platz = best.n;
    // Der Wunschplatz des Spiels liegt auf dem Ziel (kleiner Schirm): lieber darüber oder in eine freie Ecke
    if (wunsch && !wunsch.fest && q?.b && ueber(wunsch.x, wunsch.y, k.offsetWidth, h, q) > 0) {
      const b = k.offsetWidth,
        frei = [{ x: wunsch.x, y: q.y - h - 14 }, { x: wunsch.x, y: f.y + 4 }, { x: wunsch.x, y: o.height - h - 6 }].find((p) => p.y >= f.y && !ueber(p.x, p.y, b, h, q, 4));
      if (frei) Object.assign(wunsch, frei);
    }
    const da = wunsch ? { left: wunsch.x + "px", top: wunsch.y + "px" } : { left: best.x + "px", top: Math.max(f.y + 4, best.y) + "px" };
    Object.assign(k.style, da);
    if (!wunsch?.fest) lagUeberFeld();

    /** Kleiner Schirm hochkant: Eine Karte über der halben Bühne oder über ihrem Ziel legt sich lieber auf das Bedienfeld, wenn man dort gerade nichts braucht */
    function lagUeberFeld() {
      const p = $("pult").getBoundingClientRect(),
        feld = { x: p.left - o.left, y: p.top - o.top, b: p.width, h: p.height },
        lesen = !schritte || !!schritte.liste[schritte.i].weiter;
      if (o.width > 560 || o.height < o.width || !p.height || k.parentElement !== $("blatt") || (q?.b ? ueber(q.x, q.y, q.b, q.h, feld) > 0 : !lesen)) return;
      const x = parseFloat(da.left), y = parseFloat(da.top), b = k.offsetWidth,
        last = (x, y, b, hoch) => ueber(x, y, b, hoch, f) + (q?.b ? 4 * ueber(x, y, b, hoch, q, 6) : 0),
        jetzt = last(x, y, b, k.offsetHeight);
      if (jetzt < 0.4 * f.b * f.h && !(q?.b && ueber(x, y, b, k.offsetHeight, q) > 0)) return;
      const breite = k.style.width;
      k.style.width = feld.b + "px";
      const hoch = k.offsetHeight, oben = feld.y + feld.h - hoch;
      if (last(feld.x, oben, feld.b, hoch) < 0.6 * jetzt) Object.assign(k.style, { left: feld.x + "px", top: oben + "px" });
      else k.style.width = breite;
    }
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
    if (auf) {
      $("auswahl").append($("fehler")); // auch hinter den Einträgen, die Spiele selbst anhängen
      let erster = true;
      for (const b of $("auswahl").children) if (!b.hidden) (b.style.borderTop = erster ? "0" : ""), (erster = false);
    }
    $("auswahl").hidden = !auf;
    $("hilfe").setAttribute("aria-expanded", String(auf));
  };
  r.hoer($("hilfe"), "click", () => klappe($("auswahl").hidden));
  r.hoer(wurzel, "pointerdown", (e) => !e.target.closest("#rechtsoben") && klappe(false));
  r.hoer($("tipp"), "click", () => {
    klappe(false);
    r.karteZu();
    zeigeTipp(tippNr);
  });
  r.hoer($("erklaerung"), "click", () => {
    klappe(false);
    schritte?.ende(false);
    erklaere?.();
  });
  $("fehler").hidden = !fehlerMelden;
  r.hoer($("fehler"), "click", () => {
    klappe(false);
    fehlerMelden({
      stand: () =>
        standText([
          ["Level", $("name")],
          ["Anzeige", $("zaehler")],
          ["Aufgabe", $("satz")],
          [tippJetzt ? `Tipp ${tippNr + 1} von ${tipps.length}` : schritte ? `Einführung ${schritte.i + 1} von ${schritte.liste.length}` : "Karte", $("karte")],
          ["Ergebnis", $("ende")],
          ["Bedienfeld", $("feld"), 450],
          ["Schilder", $("schilder")],
        ]),
      zurueck: () => $("hilfe").focus({ preventScroll: true }),
    });
  });
  r.hoer($("skip"), "click", () => (schritte ? schritte.ende(false) : tippJetzt && (klang.tipp(), karteWeg(), zeigeTipp(tippNr + 1))));
  r.hoer($("karte-weiter"), "click", () => (klang.tipp(), schritte ? weiter() : karteWeg()));
  r.hilfe({});
  if (import.meta.env?.DEV) element.frei = r.frei;
  $("blatt").style.boxShadow = "0 0 0 5rem " + getComputedStyle($("blatt")).backgroundColor; // Streifen neben der Kamera am Handy quer (stil.css)
  const waechter = new ResizeObserver(gemessen);
  waechter.observe(element);
  waechter.observe($("pult"));
  return r;
}
