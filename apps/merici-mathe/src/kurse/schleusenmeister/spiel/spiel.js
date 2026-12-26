// Ablauf und Bedienung des Schleusenmeisters
import { KAPITEL } from "./level.js";
import { breite, laufe, levelfahrt, loese, naechste, neueFahrt, verlauf, zufallsfahrt } from "./regeln.js";
import { tipp as rechneTipp } from "./tipps.js";
import { auf2, baueSchilder, genau2, TOR, WORT } from "./schilder.js";
import { bruch, formel, mit } from "../../spielwerk/satz.js";
import { neueSaat } from "../../spielwerk/zufall.js";

const ERSTES = KAPITEL[0].level[0];
const dm = (h) => (genau2(h) ? "" : "etwa ") + mit(Math.round(h * 100) / 100, "dm");
const namen = (l) => l.map((t) => TOR[t]).join(", ");
const mal = (n, wort, viele) => `${n} ${n === 1 ? wort : viele}`;

export function baueSpiel(r, s) {
  const { $, klang, melde } = r;
  $("feld").innerHTML = `
    <div id="reihe"><span aria-hidden="true">Reihenfolge</span><div id="folge" role="group" aria-label="Reihenfolge der Tore"></div></div>
    <div id="tasten">
      <button type="button" class="taste" id="leeren">Leeren</button>
      <button type="button" class="haupt" id="los">Laufen lassen</button>
    </div>`;

  let L = ERSTES,
    ort = {},
    lage = null, // { schleusen, laeufe, endlos?, ziel? }
    fahrt = null, // regeln.js
    folge = [], // je Öffnung ein Tor oder null
    gelaufen = [], // { name, hoehe }: Folgen, die in dieser Schleuse nicht gepasst haben
    gesehen = new Set(), // Rechnungen dieser Schleuse, die schon zu sehen waren
    linien = [], // Wasserstände des letzten Laufs { i, h }
    phase = "leer", // plan | lauf | wechsel | ende
    dran = -1, // laufende Öffnung
    nr = 0, // Laufnummer: ältere Abläufe hören auf
    gemeldet = false,
    letztesEnde = null, // zum Wiederherstellen nach einer Erklärung
    frei = null, // während der Einführung geht nur ein Griff: Tornummer, "los" oder "nichts"
    geparkt = null,
    fuehrung = 0,
    wunsch = false,
    tipp = { t: -1, zeit: -1e9 }, // letztes angetipptes Tor
    hinweis = null, // offener Tipp der Stufe 2 oder 3 (tipps.js)
    tipphoehe = null, // Höhe der größten Tippkarte dieser Schleuse, damit der Kanal beim nächsten Tipp stehen bleibt
    kartenhoehe = 0; // während der Einführung bleibt hochkant so viel Platz für die Karte

  const klein = matchMedia("(orientation: portrait) and (max-width: 560px), (orientation: landscape) and (max-height: 500px)");
  const k = () => lage.schleusen[Math.min(fahrt.nr, lage.schleusen.length - 1)];
  /** Schleuse n für die Szene. mehr: dahinter kommt noch eine */
  const ort3d = (n) => {
    const c = lage.schleusen[n];
    return { k: c, saat: c.h.reduce((a, h) => a * 17 + h, 7) % 9973, mehr: !!lage.endlos || n < lage.schleusen.length - 1 };
  };
  /** Die zwei Schleusen nach Nummer n, man sieht sie am Ende des Kanals. Ohne Ende wächst die Fahrt mit */
  function dahinter(n) {
    if (lage.endlos) while (lage.schleusen.length < n + 3) naechste(lage);
    return [n + 1, n + 2].filter((i) => i < lage.schleusen.length).map(ort3d);
  }

  const schilder = baueSchilder(r, s, { klein, waehle });

  // Hochkant steht die Erklärkarte über dem Kanal, der dafür nach unten rückt, am Handy quer auf dem Bedienfeld.
  // Sonst stehen Tipps oben zwischen Titel und Zähler, damit alle Tore zu sehen und anzutippen sind.
  const quer = matchMedia("(orientation: landscape) and (max-height: 500px)"),
    hoch = matchMedia("(orientation: portrait)");
  /** Kleines Handy hochkant: Dort ist über dem Kanal kein Platz für eine Karte */
  const winzig = () => hoch.matches && $("blatt").clientHeight < 640;
  /** Freie Breite zwischen Titel und Zähler */
  const oberplatz = () => $("rechtsoben").getBoundingClientRect().left - $("kopf").getBoundingClientRect().right - 24;
  /** Auf schmalen Tablets hat die flache Karte mehr Zeilen, der Kanal rückt etwas nach unten */
  const oberluft = () => (oberplatz() < 480 ? 36 : oberplatz() < 580 ? 14 : 0);
  r.karteOrt((b, h) => {
    const f = r.frei(),
      q = $("pult").getBoundingClientRect(),
      o = $("blatt").getBoundingClientRect(),
      oben = !hoch.matches && !quer.matches && !r.fuehrt();
    $("karte").classList.toggle("oben", oben);
    if (oben) {
      const a = $("kopf").getBoundingClientRect(),
        platz = oberplatz(),
        breit = Math.min(platz, 1.5 * b);
      s.luft(oberluft());
      return { x: a.right - o.left + 12 + (platz - breit) / 2, y: a.top - o.top, b: breit };
    }
    if (winzig()) s.luft(0);
    else s.luft(hoch.matches ? Math.max(kartenhoehe || tippRaum(), h) + 6 : 0);
    if (winzig() && !r.fuehrt()) { // Tipps über das Bedienfeld, der Kanal bleibt groß
      $("karte").style.width = q.width + "px";
      return { x: q.left - o.left, y: q.bottom - o.top - $("karte").offsetHeight, b: q.width };
    }
    if (hoch.matches) return { x: (f.b - b) / 2, y: f.y + 2, fest: !winzig() }; // der Kanal macht dort Platz
    return quer.matches ? { x: q.left - o.left, y: q.top - o.top, b: q.width } : null;
  });
  s.w.jeBild(() => $("karte").hidden && s.luft(hoch.matches && kartenhoehe && !winzig() ? kartenhoehe + 6 : 0));
  /** Höhe der größten Karte, damit die Bühne in der Einführung stehen bleibt */
  function messeKarten(texte) {
    const karte = $("karte").cloneNode(true),
      em = parseFloat(getComputedStyle($("blatt")).fontSize);
    Object.assign(karte.style, { visibility: "hidden", width: Math.min(r.frei().b - 20, 24 * em) + "px" });
    karte.hidden = false;
    karte.querySelector("#karte-weiter").hidden = false;
    karte.querySelector("#karte-weiter").textContent = "Weiter";
    $("blatt").append(karte);
    const h = texte.map((x) => ((karte.querySelector("p").innerHTML = x), karte.offsetHeight));
    karte.remove();
    return Math.max(...h);
  }

  // ---------- Tipps ----------
  const wartet = () =>
    phase === "ende"
      ? "Diese Fahrt ist zu Ende. Beginne neu und öffne den Tipp dann noch einmal."
      : "Gerade läuft das Wasser. Öffne den Tipp danach noch einmal.";
  const stufe = (n) => ({
    text() {
      hinweis = phase === "plan" ? rechneTipp(lage, fahrt, n, gescheitert()) : { art: "warte", text: wartet() };
      return hinweis.text;
    },
    ziel() {
      if (hinweis?.becken === undefined) return null;
      if (!quer.matches) s.luft(hoch.matches ? (winzig() ? 0 : tippRaum() + 6) : oberluft()); // erst rückt der Kanal, dann kommt der Ring
      return s.beckenrechteck(hinweis.becken);
    },
    zu: () => (hinweis = null),
  });
  /** Folgen, die in dieser Schleuse schon danebengingen */
  const gescheitert = () => gelaufen.map((g) => g.name.split(",").map(Number));
  /** Höhe der größten Karte, die in dieser Schleuse noch kommen kann, auch nach Fehlversuchen */
  const tippRaum = () => {
    if (phase !== "plan" || !fahrt) return 0;
    if (tipphoehe !== null) return tipphoehe;
    const alle = [[], gescheitert(), [loese(k())]].flatMap((g) => [2, 3].map((n) => rechneTipp(lage, fahrt, n, g).text));
    return (tipphoehe = messeKarten([L.tipp, ...alle]));
  };
  /** Es geht weiter: Der offene Tipp gilt nicht mehr */
  const tippZu = () => hinweis && r.karteZu();
  r.beiMass(() => (tipphoehe = null));
  /** Jede Schleuse ist eine neue Aufgabe: Die Tipps beginnen wieder bei Stufe 1 (der Rahmen merkt es am geänderten Text) */
  const tippsVonVorn = () =>
    r.hilfe({
      tipp: [L.tipp + " ".repeat((fahrt?.nr ?? 0) % 2), stufe(2), stufe(3)],
      erklaerung: einfuehrung,
      mehr: [{ text: L.zufall ? "Neue Lage" : "Neu beginnen", tu: vonVorn }],
    });

  // ---------- Anzeige ----------
  const zielsatz = () =>
    `Bring das Wasser beim Boot auf ${WORT[k().ziel.art]} ${mit(k().ziel.h, "dm")}.` + (neuling() ? " Tippe die Tore in deiner Reihenfolge an." : "");
  /** erste Schleuse im ersten Level, noch kein Lauf: Dort steht dabei, wie es geht, und die Tore winken */
  const neuling = () => lage === ERSTES && !fahrt.nr && !gelaufen.length;
  const TROPFEN =
    '<svg class="tropfen" viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M12 2.5c4 5.2 6.6 8.5 6.6 12a6.6 6.6 0 0 1-13.2 0c0-3.5 2.6-6.8 6.6-12z"/></svg>';
  function zeige() {
    if (!fahrt) return;
    const da = Math.min(fahrt.nr + 1, lage.schleusen.length),
      von = '<span class="lang-text">von</span><span class="kurz-text">/</span>',
      n = lage.endlos ? (fahrt.nr < lage.ziel ? von + lage.ziel : "") : von + lage.schleusen.length;
    r.zaehler(
      `<span class="lang-text">Schleuse&nbsp;</span>${lage.endlos ? fahrt.nr + 1 : da}${n}` +
        `<span class="vorrat" aria-label="noch ${mal(fahrt.laeufe, "Lauf", "Läufe")}">${TROPFEN}${fahrt.laeufe}` +
        `<span class="lang-text">&nbsp;${fahrt.laeufe === 1 ? "Lauf" : "Läufe"}</span></span>`,
    );
    const plan = phase === "plan",
      voll = folge.filter((t) => t !== null).length;
    $("folge").innerHTML = folge
      .map(
        (t, i) =>
          `<button type="button" data-i="${i}" class="platz ${t === null ? "leer" : ""} ${i === dran ? "dran" : ""}" ` +
          `${plan && frei === null ? "" : "disabled"} ` +
          `aria-label="${i + 1}. Stelle: ${t === null ? "noch frei, wähle oben ein Tor" : "Tor " + TOR[t] + ", antippen zum Entfernen"}">` +
          `<small>${i + 1}.</small>${t === null ? "" : TOR[t]}</button>`,
      )
      .join("");
    $("leeren").disabled = !plan || !voll || frei !== null;
    const los = $("los"),
      leer = plan && !voll && frei === null; // matt, antwortet aber auf Antippen
    los.disabled = !leer && (!plan || !voll || !!schonGelaufen() || (frei !== null && frei !== "los"));
    los.classList.toggle("matt", leer);
    leer ? los.setAttribute("aria-disabled", "true") : los.removeAttribute("aria-disabled");
    schilder.marken(plan ? folge : [], leer && neuling());
    schilder.tore().forEach((b, t) => (b.disabled = !plan || (frei !== null && frei !== t)));
    schilder.laeuft(!plan);
  }

  // ---------- Folge festlegen ----------
  const zug = () => folge.filter((t) => t !== null);
  const schonGelaufen = () => gelaufen.find((g) => g.name === zug().join());
  /** Tor, das zweimal direkt hintereinander dran wäre, oder null */
  const doppelt = () => zug().find((t, i, l) => t === l[i - 1]) ?? null;
  const zweimal = (t) => `Die Becken an Tor ${TOR[t]} stehen dann schon gleich hoch. Wähle ein anderes Tor.`;
  function waehle(t, zeit = performance.now()) {
    if (phase !== "plan" || (frei !== null && frei !== t)) return;
    const flott = tipp.t === t && zeit - tipp.zeit < 350; // Doppeltipp
    tipp = { t, zeit };
    if (flott) return;
    const i = folge.indexOf(null);
    if (i < 0) {
      klang.schade();
      return r.satz(`Alle ${folge.length} Stellen sind belegt. Tippe unten auf ein Tor, um es herauszunehmen.`, true);
    }
    folge[i] = t;
    if (doppelt() !== null) {
      folge[i] = null;
      klang.schade();
      return r.satz(zweimal(t), true);
    }
    klang.klack();
    geaendert();
    fliege(t, i);
  }
  /** Der Buchstabe wandert vom Tor an seine Stelle in der Reihenfolge */
  function fliege(t, i) {
    const ziel = $("folge").children[i];
    if (s.w.ruhig || !ziel?.animate) return;
    const a = schilder.tore()[t].getBoundingClientRect(),
      z = ziel.getBoundingClientRect(),
      o = $("blatt").getBoundingClientRect(),
      e = ziel.cloneNode(true),
      weg = `translate(${a.left + a.width / 2 - z.left - z.width / 2}px, ${a.top + a.height / 2 - z.top - z.height / 2}px)`;
    e.classList.add("fliegt");
    e.tabIndex = -1;
    e.setAttribute("aria-hidden", "true");
    Object.assign(e.style, { left: z.left - o.left + "px", top: z.top - o.top + "px", width: z.width + "px", height: z.height + "px" });
    $("blatt").append(e);
    ziel.classList.add("wartet");
    e.animate([{ transform: weg + " scale(0.8)" }, { transform: "none" }], { duration: 340, easing: "cubic-bezier(0.3, 0, 0.2, 1)" }).finished.finally(() => {
      e.remove();
      ziel.classList.remove("wartet");
    });
  }
  /** Das Kind tippt unten auf eine freie Stelle oder auf „Laufen lassen“, ohne ein Tor gewählt zu haben */
  function zeigeTore() {
    klang.tipp();
    r.satz("Tippe zuerst im Bild auf ein Tor. Das Tor, das du zuerst antippst, geht zuerst auf.", true);
    schilder.winke();
  }
  function geaendert() {
    const da = schonGelaufen(),
      t = doppelt();
    if (da) r.satz(`${namen(zug())} brachte das Boot schon auf ${dm(da.hoehe)}.`, true);
    else if (t !== null) r.satz(zweimal(t), true);
    else r.satz(zielsatz());
    zeige();
  }
  function leere() {
    folge = folge.map(() => null);
    tipp.t = -1;
    klang.tipp();
    geaendert();
  }

  // ---------- Ablauf ----------
  function starte(level, neuOrt = {}) {
    L = level;
    ort = neuOrt;
    fuehrung++;
    geparkt = null;
    frei = null;
    wunsch = false;
    kartenhoehe = 0;
    r.karteZu();
    r.titel(L.name, ort.nummer);
    beginne();
    if (ort.erklaeren) void einfuehrung();
    else if (L.neu && !r.lies()[L.neu]) void erklaere(L.neu);
  }
  function vonVorn() {
    if (geparkt) return r.karteZu();
    beginne();
  }
  const anlauf = () => r.lies().anlauf?.[L.id] ?? 0;
  /** Von der ersten Schleuse an. Sobald ein Lauf verbraucht ist, gibt es beim nächsten Mal neue Höhen: Merken statt Rechnen hilft nicht */
  function beginne() {
    lage = L.zufall ? zufallsfahrt(neueSaat(), L.laeufe, L.ziel) : levelfahrt(L, anlauf());
    fahrt = neueFahrt(lage);
    gemeldet = false;
    aufstellen();
  }
  function aufstellen() {
    nr++;
    s.w.stopp();
    s.ruhe();
    r.ende(null);
    letztesEnde = null;
    linien = [];
    dran = -1;
    const n = Math.min(fahrt.nr, lage.schleusen.length - 1);
    s.kanal(ort3d(n), dahinter(n));
    schilder.baue(k());
    bereit();
  }
  function bereit() {
    folge = Array.from({ length: k().n }, () => null);
    gelaufen = [];
    gesehen = new Set();
    tipphoehe = null;
    tippZu();
    tippsVonVorn();
    phase = "plan";
    r.satz(zielsatz());
    zeige();
    if (wunsch) void einfuehrung();
  }
  function rechnung(vor, t) {
    const a = breite(k(), t),
      b = breite(k(), t + 1),
      teil = (n, h) => (n > 1 ? `${n} · ` : "") + auf2(h),
      m = (a * vor[t] + b * vor[t + 1]) / (a + b),
      ungenau = !genau2(m) || !genau2(vor[t]) || !genau2(vor[t + 1]);
    const wert = `<span class="op">${ungenau ? "≈" : "="}</span>${auf2(m)}`;
    return `${bruch(`${teil(a, vor[t])} + ${teil(b, vor[t + 1])}`, a + b)}<span class="wert">${wert}</span>`;
  }
  /** Ein Tor nach dem anderen. Neue Rechnungen bleiben gut eine Sekunde stehen, schon gesehene laufen schnell durch */
  async function fliesse(l, hoehen, meine, { eile = 1, ruhig = false } = {}) {
    const boot = k().boot;
    for (let i = 0; i < l.length; i++) {
      dran = i;
      zeige();
      const vor = hoehen[i],
        nach = hoehen[i + 1],
        t = l[i],
        was = t + ":" + vor.join(),
        neu = ruhig || !gesehen.has(was),
        tempo = neu ? eile : 1.7;
      schilder.rechnung(t, rechnung(vor, t));
      schilder.still(t);
      klang.klack();
      const diff = Math.abs(vor[t] - vor[t + 1]);
      if (diff) klang.rausch({ dauer: 0.7 + diff * 0.03, staerke: 0.1 + diff * 0.014, von: 1500, bis: 380, nach: 0.12 / tempo });
      await s.oeffne(t, nach, { eile: tempo, halt: neu ? 1.1 : 0.3, ruhig: schilder.fertig });
      if (meine !== nr) return false;
      gesehen.add(was);
      schilder.zahlen(nach);
      schilder.rechnung(null);
      klang.ton(300 + nach[boot] * 22, { dauer: 0.12, staerke: 0.06, art: "triangle" });
    }
    dran = -1;
    return true;
  }
  async function lasse() {
    if (phase !== "plan" || schonGelaufen() || (frei !== null && frei !== "los")) return;
    const l = zug();
    if (!l.length) return zeigeTore();
    if (doppelt() !== null) return (klang.schade(), r.satz(zweimal(doppelt()), true));
    const meine = ++nr,
      geuebt = frei !== null, // der Lauf in der Einführung kostet nichts
      e = laufe(lage, fahrt, l),
      c = k();
    tippZu();
    phase = "lauf";
    folge = Array.from({ length: c.n }, (_, i) => l[i] ?? null);
    linien = [];
    s.linien([]);
    schilder.baue(c);
    if (!geuebt && !lage.endlos && !fahrt.verbraucht) r.merke({ anlauf: { ...r.lies().anlauf, [L.id]: anlauf() + 1 } });
    if (!geuebt && !e.dazu) fahrt = { ...fahrt, laeufe: fahrt.laeufe - 1 };
    r.satz("Das Wasser gleicht sich aus.");
    if (!(await fliesse(l, e.hoehen, meine, { eile: geuebt ? 0.85 : fahrt.verbraucht < 2 ? 1 : 1.3 }))) return;
    if (!e.passt) gelaufen.push({ name: l.join(), hoehe: e.hoehe });
    if (geuebt) return daneben(e, c, meine);
    fahrt = e.fahrt;
    if (e.passt) {
      zeigeStand(fahrt.nr - 1);
      klang.fang(4 + Math.min(4, fahrt.nr));
      if (e.aus) return beende(e, c, meine);
      r.satz(`${dm(e.hoehe)} am Boot. Das Tor geht auf.${e.dazu ? " Dieser Lauf kostet nichts." : ""}`, true);
      return weiterfahren(meine);
    }
    if (e.aus) return beende(e, c, meine);
    await daneben(e, c, meine);
  }
  /** Das Boot fährt durch das Tor in die nächste Schleuse */
  async function weiterfahren(meine) {
    phase = "wechsel";
    schilder.weg();
    klang.rausch({ dauer: 2.4, staerke: 0.07, von: 700, bis: 300, nach: 0.35 });
    await s.weiter(dahinter(fahrt.nr));
    if (meine !== nr) return;
    linien = [];
    schilder.baue(k());
    bereit();
  }
  /** Zähler, während das Boot noch in der eben geschafften Schleuse liegt */
  function zeigeStand(da) {
    const echt = fahrt;
    fahrt = { ...echt, nr: da };
    zeige();
    fahrt = echt;
  }
  /** knapp: ohne die Höhe, die am Handy schon an der Linie steht */
  function woran(e, c, knapp = false) {
    const d = dm(Math.abs(e.hoehe - c.ziel.h)),
      zuHoch = e.hoehe > c.ziel.h;
    if (knapp) return c.ziel.art === "min" ? `Es fehlen ${d}.` : `Das ist ${d} zu ${zuHoch ? "hoch" : "tief"}.`;
    if (c.ziel.art === "min") return `Das Boot liegt bei ${dm(e.hoehe)}, es fehlen ${d}.`;
    return `Das Boot liegt bei ${dm(e.hoehe)}, das ist ${d} zu ${zuHoch ? "hoch" : "tief"}.`;
  }
  /** Stände, die im letzten Lauf neu entstanden sind */
  const staende = (e, c) =>
    c.h.flatMap((h0, i) =>
      [...new Set(e.hoehen.map((h) => Math.round(h[i] * 1e6) / 1e6))].filter((h) => Math.abs(h - h0) > 1e-5).map((h) => ({ i, h })),
    );
  async function daneben(e, c, meine) {
    klang.schade();
    s.otter.stimmung("traurig");
    r.satz(woran(e, c), true);
    zeige();
    await s.w.warte(0.9);
    if (meine !== nr) return;
    schilder.zahlen(null);
    await s.zurueck(c.h, 0.55);
    if (meine !== nr) return;
    linien = staende(e, c);
    s.linien(linien);
    schilder.baue(c, linien);
    tippZu();
    phase = "plan";
    if (frei === null && gelaufen.length === 1) r.satz(woran(e, c, klein.matches) + " Tippe unten auf ein Tor, um es herauszunehmen.", true);
    zeige();
    if (wunsch) void einfuehrung();
  }
  async function beende(e, c, meine) {
    const gut = e.aus === "geschafft";
    tippZu();
    phase = "ende";
    if (gut) {
      if (!gemeldet) melde.geschafft?.();
      gemeldet = true;
      klang.jubel();
      r.satz(`${dm(e.hoehe)} am Boot. Das Tor geht auf.`, true);
      void s.jubel();
      merkeRekord();
      await s.w.warte(1.2);
    } else {
      if (e.aus === "verloren") melde.versuch?.();
      else merkeRekord();
      if (e.passt) s.otter.stimmung("ruhig");
      else {
        klang.schade();
        s.otter.stimmung("traurig");
        const h = s.hoehen();
        linien = staende(e, c).filter((l) => Math.abs(l.h - h[l.i]) > 1e-5);
        s.linien(linien);
        schilder.baue(c, linien);
        schilder.zahlen(h);
      }
      r.satz(e.passt ? `${dm(e.hoehe)} am Boot, das passt.` : woran(e, c), true);
      zeigeStand(e.passt ? fahrt.nr - 1 : fahrt.nr);
      await s.w.warte(1.3);
    }
    if (meine !== nr) return;
    letztesEnde = ergebnis(e, c);
    r.ende(letztesEnde);
    if (wunsch) void einfuehrung();
  }
  function merkeRekord() {
    if (lage.endlos && fahrt.nr > (r.lies().rekord ?? 0)) r.merke({ rekord: fahrt.nr });
  }
  function ergebnis(e, c) {
    const weiter = { text: ort.letztes ? "Zur Übersicht" : "Weiter", tu: () => melde.weiter?.() },
      nochmal = { text: "Noch einmal", tu: beginne },
      neueLage = { text: "Neue Lage", tu: beginne, haupt: true },
      loesung = e.passt || e.gezeigt ? [] : [{ text: "Lösung ansehen", tu: () => void zeigeLoesung(e, c) }],
      grund = e.passt || e.gezeigt ? "" : woran(e, c) + " ",
      n = lage.schleusen.length,
      rekord = `Rekord: ${mal(r.lies().rekord ?? fahrt.nr, "Schleuse", "Schleusen")}.`;
    if (e.aus === "geschafft" && lage.endlos)
      return fahrt.laeufe
        ? {
            titel: `${lage.ziel} Schleusen geschafft`,
            text: `Du hast noch ${mal(fahrt.laeufe, "Lauf", "Läufe")}. Wie weit kommst du damit? ${rekord}`,
            knoepfe: [weiter, { ...neueLage, haupt: false }, { text: "Weiterfahren", tu: () => void fahreWeiter(), haupt: true }],
            fest: true,
          }
        : { titel: `${lage.ziel} Schleusen geschafft`, text: "Dein letzter Lauf hat gereicht.", knoepfe: [weiter, neueLage], fest: true };
    if (e.aus === "geschafft")
      return {
        titel: "Freie Fahrt",
        text:
          fahrt.verbraucht === n
            ? `${n} Schleusen mit ${n} Läufen. Weniger geht nicht.`
            : `${n} Schleusen mit ${fahrt.verbraucht} Läufen. Bestwert: ${n} Läufe.`,
        knoepfe: [nochmal, { ...weiter, haupt: true }],
        fest: true,
      };
    if (e.aus === "leer")
      return {
        titel: `${fahrt.nr} Schleusen geschafft`,
        text: `${grund}Es ist kein Lauf mehr übrig. ${rekord}`,
        knoepfe: [weiter, ...loesung, neueLage],
        fest: true,
      };
    return {
      titel: "Kein Lauf mehr übrig",
      text: `${grund}Geschafft: ${fahrt.nr} von ${lage.endlos ? lage.ziel : n} Schleusen. Beim nächsten Mal steht das Wasser anders.`,
      knoepfe: [...loesung, lage.endlos ? neueLage : { ...nochmal, haupt: true }],
      fest: true,
    };
  }
  /** Nach einer Niederlage: eine Reihenfolge, die gepasst hätte. Die nächste Fahrt hat andere Höhen */
  async function zeigeLoesung(e, c) {
    const meine = ++nr,
      l = loese(c);
    tippZu();
    r.ende(null);
    letztesEnde = null;
    phase = "schau";
    linien = [];
    s.linien([]);
    schilder.baue(c);
    s.otter.stimmung("ruhig");
    folge = Array.from({ length: c.n }, (_, i) => l[i] ?? null);
    r.satz("So hätte es gepasst.");
    zeige();
    await s.zurueck(c.h, 0.4);
    const hoehen = verlauf(c, l);
    if (meine !== nr || !(await fliesse(l, hoehen, meine, { ruhig: true }))) return;
    phase = "ende";
    zeige();
    r.satz(`${dm(hoehen.at(-1)[c.boot])} am Boot. So hätte es gepasst.`);
    await s.w.warte(1);
    if (meine !== nr) return;
    letztesEnde = ergebnis({ ...e, gezeigt: true }, c);
    r.ende(letztesEnde);
    if (wunsch) void einfuehrung();
  }
  /** Zufallslevel: nach dem Ziel mit dem Rest der Läufe weiter */
  function fahreWeiter() {
    const meine = ++nr;
    tippZu();
    r.ende(null);
    letztesEnde = null;
    phase = "wechsel";
    r.satz("Weiter zur nächsten Schleuse.");
    folge = folge.map(() => null);
    zeige();
    return weiterfahren(meine);
  }

  // ---------- Erklärungen ----------
  /** Zum Mitmachen in der ersten Schleuse. Danach geht es weiter, wo man war */
  async function einfuehrung() {
    wunsch = phase === "lauf" || phase === "wechsel" || phase === "schau";
    if (wunsch) return;
    const meine = ++fuehrung;
    if (lage !== ERSTES || fahrt.verbraucht || linien.length || phase !== "plan" || geparkt) {
      geparkt ??= { lage, fahrt, folge, gelaufen, linien, gemeldet, ende: letztesEnde };
      lage = ERSTES;
      fahrt = neueFahrt(lage);
      aufstellen();
    }
    folge = folge.map(() => null);
    frei = "nichts";
    zeige();
    const nur = (was) => () => ((frei = was), zeige()),
      warte = (f) =>
        new Promise((fertig) => {
          const t = setInterval(() => (meine !== fuehrung || f()) && (clearInterval(t), fertig()), 60);
        });
    const schritte = [
      {
        text:
          `Das Boot liegt bei ${mit(2, "dm")}. ` +
          `Das Tor hinter ihm geht auf, sobald das Wasser im grünen Bereich steht: bei mindestens ${mit(8, "dm")}.`,
        ziel: () => s.beckenrechteck(1),
        weiter: "Weiter",
      },
      {
        text: "Du legst fest, welches Tor zuerst aufgeht. Tippe auf Tor A.",
        ziel: () => schilder.tore()[0],
        start: nur(0),
        fertig: () => folge[0] === 0,
      },
      {
        text: "Tor A steht jetzt an erster Stelle. Tippe auf Tor B, es geht danach auf.",
        ziel: () => schilder.tore()[1],
        start: nur(1),
        fertig: () => folge[1] === 1,
      },
      {
        text: "Lass das Wasser laufen. An einem offenen Tor steigen und fallen beide Becken auf den Mittelwert, bei 12 und 2 also auf 7.",
        ziel: () => $("los"),
        start: nur("los"),
        fertig: () => phase === "lauf",
      },
    ];
    const danach = [
      {
        text: `${mit("7,5", "dm")} reichen nicht. Die gestrichelten Linien zeigen, wie hoch das Wasser stand.`,
        ziel: () => s.beckenrechteck(1),
        weiter: "Weiter",
      },
      {
        text:
          `Für ${ERSTES.schleusen.length} Schleusen hast du ${ERSTES.laeufe} Läufe. ` +
          "Reichen sie nicht, beginnst du von vorn. Rechne also vorher nach.",
        ziel: () => $("zaehler"),
        weiter: "Los geht es",
      },
    ];
    kartenhoehe = messeKarten([...schritte, ...danach].map((x) => x.text));
    if (await r.fuehre(schritte)) {
      await warte(() => phase === "plan");
      if (meine !== fuehrung) return;
      frei = "nichts";
      zeige();
      await r.fuehre(danach);
    }
    if (meine !== fuehrung) return;
    kartenhoehe = 0;
    frei = null;
    if (geparkt) wiederher();
    else zeige();
  }
  function wiederher() {
    const g = geparkt;
    geparkt = null;
    ({ lage, fahrt, gemeldet } = g);
    const echt = fahrt;
    if (g.ende && echt.nr && !echt.hier) fahrt = { ...echt, nr: echt.nr - 1 }; // zuletzt geschafft: Das Boot liegt noch in dieser Schleuse
    aufstellen();
    ({ folge, gelaufen, linien } = g);
    s.linien(linien);
    schilder.baue(k(), linien);
    fahrt = echt;
    if (g.ende) ((phase = "ende"), (letztesEnde = g.ende), r.ende(g.ende));
    zeige();
  }
  async function erklaere(was) {
    r.merke({ [was]: true });
    if (was === "breit")
      await r.karte(
        `Dieses Becken ist so breit wie zwei. Darum zählt seine Höhe beim Mittelwert doppelt.<br>` +
          `Breit ${mit(9, "dm")}, schmal ${mit(3, "dm")}:<br>` +
          formel(`${bruch("2 · 9 + 3", "3")}<span class="op">=</span>7`),
        { knopf: "Los geht es" },
      );
    else await r.karte("Passt es beim ersten Lauf, kostet er nichts. So kannst du immer weiterfahren.", { knopf: "Los geht es" });
  }

  // ---------- Eingaben ----------
  r.hoer($("los"), "click", () => void lasse());
  r.hoer($("leeren"), "click", () => phase === "plan" && frei === null && leere());
  // Auch das Tor selbst ist zu treffen, nicht nur sein Knopf
  r.hoer($("bild"), "click", (e) => {
    if (phase !== "plan") return;
    const q = $("bild").getBoundingClientRect(),
      t = schilder.torBei(e.clientX - q.left, e.clientY - q.top);
    if (t !== null) waehle(t, e.timeStamp);
  });
  // Öffnung antippen: herausnehmen. Auf eine andere ziehen: tauschen
  let griff = null, // { i, x, y, b (Element), zieht }
    gezogen = -1e9;
  const platz = (e) => e.target.closest?.(".platz");
  const greifbar = (b) => b && phase === "plan" && frei === null && folge[+b.dataset.i] !== null;
  r.hoer($("folge"), "click", (e) => {
    const b = platz(e);
    if (b && phase === "plan" && frei === null && folge[+b.dataset.i] === null) return zeigeTore();
    if (!greifbar(b) || e.timeStamp - gezogen < 80) return;
    folge[+b.dataset.i] = null;
    tipp.t = -1;
    klang.tipp();
    geaendert();
  });
  r.hoer($("folge"), "pointerdown", (e) => {
    const b = platz(e);
    if (greifbar(b) && !griff) griff = { i: +b.dataset.i, x: e.clientX, y: e.clientY, b, id: e.pointerId, zieht: false };
  });
  const unter = (e) =>
    [...$("folge").children].findIndex((p) => {
      const q = p.getBoundingClientRect();
      return p !== griff.b && e.clientX > q.left && e.clientX < q.right && e.clientY > q.top - 20 && e.clientY < q.bottom + 20;
    });
  r.hoer(window, "pointermove", (e) => {
    if (!griff || e.pointerId !== griff.id) return;
    const x = e.clientX - griff.x,
      y = e.clientY - griff.y;
    griff.zieht ||= Math.hypot(x, y) > 9;
    if (!griff.zieht) return;
    griff.b.classList.add("gezogen");
    griff.b.style.transform = `translate(${x}px, ${y}px)`;
    const j = unter(e);
    [...$("folge").children].forEach((p, i) => p.classList.toggle("ablage", i === j));
  });
  const lasseLos = (e) => {
    if (!griff || e.pointerId !== griff.id) return;
    const j = griff.zieht && e.type === "pointerup" && phase === "plan" ? unter(e) : -1,
      { i, zieht } = griff;
    griff = null;
    if (!zieht) return;
    gezogen = e.timeStamp;
    if (j >= 0) {
      [folge[i], folge[j]] = [folge[j], folge[i]];
      klang.klack();
      geaendert();
    } else zeige();
  };
  r.hoer(window, "pointerup", lasseLos);
  r.hoer(window, "pointercancel", lasseLos);

  return {
    starte,
    beende() {
      nr++;
      fuehrung++;
    },
    probe: {
      stand: () => ({
        level: L.id,
        phase,
        nr: fahrt?.nr,
        laeufe: fahrt?.laeufe,
        verbraucht: fahrt?.verbraucht,
        folge: folge.join(),
        schon: !!schonGelaufen(),
        anlauf: anlauf(),
        ziel: lage?.ziel,
        fuehrt: r.fuehrt(),
        kanal: k(),
        hoehen: s.hoehen(),
      }),
      raffer: s.w.raffer,
      loesung: () => loese(k()),
      async loese() {
        const warte = (f) =>
          new Promise((fertig) => {
            const t = setInterval(() => f() && (clearInterval(t), fertig()), 30);
          });
        while (phase !== "ende") {
          await warte(() => phase === "plan" || phase === "ende");
          if (phase === "ende") break;
          if (folge.some((t) => t !== null)) $("leeren").click();
          for (const t of loese(k())) schilder.tore()[t].click();
          $("los").click();
          await warte(() => phase !== "lauf");
        }
      },
    },
  };
}
