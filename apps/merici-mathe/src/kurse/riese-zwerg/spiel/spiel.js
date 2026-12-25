// Ablauf und Bedienung: Bögen in die Lücken setzen, loslaufen lassen, umbauen. Drei Läufe je Garten.
import { neueSaat } from "../../spielwerk/zufall.js";
import { KAPITEL } from "./level.js";
import { hindert, LAEUFE, laufe, lies, loesungen, wert, wirke, wuerfleGarten } from "./regeln.js";
import { auchHtml, bogenHtml, bogenWort, grenzeHtml, grundHtml, meter, rechnungHtml } from "./text.js";

const LOS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z"/></svg>Loslaufen',
  ERSTES = KAPITEL[0].level[0],
  ORDNUNG = ["", "ersten", "zweiten", "dritten"];

export function baueSpiel(r, s, w) {
  const { plan } = s;
  r.$("feld").innerHTML =
    `<div id="flaeche"><div id="vorrat" role="group" aria-label="Zauberbögen"></div><div id="kette" aria-live="polite"></div></div>
    <button id="los" class="haupt" type="button">${LOS}</button>`;
  const vorrat = r.$("vorrat"),
    kette = r.$("kette"),
    los = r.$("los"),
    bild = r.$("bild");
  let level = null,
    ort = {},
    garten = null,
    gartenNr = 0,
    platz = [], // je Lücke Nummer des Bogens im Vorrat oder null
    dran = 0, // Lücke, in die der nächste Bogen kommt
    laeufe = 0,
    bekannt = new Map(), // schon gelaufene Anfänge → Größen
    phase = "weg", // planen, laeuft, steht, gezeigt (nach „Lösung ansehen“), ende
    vorbei = false, // Garten gewonnen oder verloren
    nummer = 0, // laufende Abläufe erkennen daran, dass sie veraltet sind
    probe = null, // Einführung: { nur: Nummer des erlaubten Bogens }
    gemerkt = null, // eigener Garten, solange die Erklärung läuft: { garten, stand, lief }
    zug = null;

  const n = () => garten.stationen.length,
    texte = () => platz.map((b) => (b === null ? null : garten.boegen[b])),
    voll = () => platz.every((b) => b !== null),
    nochDa = (m) => m === nummer,
    bruch = () => !!garten.bruch,
    satz = (html, meldung) => r.satz(`<span>${html.replace(/^<span>(.*)<\/span>$/s, "$1")}</span>`, meldung),
    zeilen = (tu) => garten.start.map((_, k) => `<span class="zeile">${tu(k)}</span>`).join("");

  // ---- Anzeige
  function zeigeVorrat() {
    vorrat.dataset.n = garten.boegen.length;
    vorrat.innerHTML = garten.boegen
      .map((b, i) => `<button type="button" class="bogen" data-nr="${i}" aria-label="${bogenWort(b)}">${bogenHtml(b)}</button>`)
      .join("");
    frische();
  }
  function frische() {
    vorrat.querySelectorAll("button").forEach((e, i) => {
      const fort = platz.includes(i);
      e.classList.toggle("fort", fort);
      e.setAttribute("aria-pressed", String(fort));
      e.disabled = phase !== "planen" || (!!probe && probe.nur !== null && probe.nur !== i);
    });
    const planen = phase === "planen";
    vorrat.classList.toggle("weg", !planen);
    kette.classList.toggle("weg", planen);
    los.disabled = !(phase === "steht" || phase === "gezeigt" || (planen && voll() && !(probe && probe.fremd)));
    los.classList.toggle("weg", phase === "laeuft");
    const inhalt = phase === "gezeigt" ? "Neuer Garten" : phase !== "steht" ? LOS : laeufe < LAEUFE ? "Umbauen" : "Weiter";
    if (los.dataset.was !== inhalt) ((los.innerHTML = inhalt), (los.dataset.was = inhalt));
    r.zaehler(`Lauf ${Math.min(LAEUFE, laeufe + (planen ? 1 : 0))}<span class="lang">von</span><span class="kurz">/</span>${LAEUFE}`);
  }
  /** Schilder in der Planung: Größe am Start, Grenzen, Bögen, schon gelaufene Rechnungen */
  function planSchilder() {
    garten.start.forEach((t, k) =>
      s.schild("start" + k, meter(t, bruch()), () => plan.kopfOrt(k), { klasse: "groesse mathe" + (k ? " zweiter" : "") }),
    );
    garten.stationen.forEach((st, i) => s.schild("grenze" + i, grenzeHtml(st, bruch()), () => plan.stationOrt(i), { klasse: "grenze" }));
    zeigeBoegen();
  }
  function zeigeBoegen() {
    const t = texte();
    let vorher = garten.start.map(lies),
      reicht = true;
    for (let i = 0; i < n(); i++) {
      s.schild("bogen" + i, t[i] && bogenHtml(t[i]), () => plan.lueckeOrt(i), { klasse: "wirkung", anker: 0.5 });
      const g = reicht && t[i] ? bekannt.get(t.slice(0, i + 1).join(" ")) : null;
      s.schild("rechnung" + i, g && zeilen((k) => rechnungHtml(vorher[k], t[i], g[k], bruch())), () => plan.rechnungOrte(i), {
        klasse: "rechnung" + (garten.start[1] ? " zwei" : "") + (g?.some((h) => hindert(garten.stationen[i], h)) ? " halt" : ""),
        anker: 0.5,
        halten: true,
      });
      if (g) vorher = g;
      else reicht = false;
    }
  }
  function zeigeKette(schritte, offen = null) {
    kette.toggleAttribute("data-zwei", !!garten.start[1]);
    kette.innerHTML = schritte
      .map(
        (x, i) =>
          `<div class="glied${x.grund && i !== offen ? " halt" : ""}">${zeilen((k) =>
            rechnungHtml(x.vorher[k], x.bogen, offen === i ? null : x.groessen[k], bruch()),
          )}</div>`,
      )
      .join("");
  }

  // ---- Bauen
  const naechste = () => platz.indexOf(null);
  function geaendert(pop = -1) {
    plan.setze(texte(), pop);
    if (dran < 0 || platz[dran] !== null) dran = naechste();
    plan.markiere(dran);
    zeigeBoegen();
    frische();
  }
  function lege(nr, luecke) {
    if (phase !== "planen" || luecke < 0 || luecke >= n()) return;
    const von = platz.indexOf(nr);
    if (von === luecke) return;
    if (von >= 0) platz[von] = platz[luecke]; // tauschen
    platz[luecke] = nr;
    if (von >= 0) plan.setze(platz.map(() => null));
    dran = naechste();
    r.klang.klack();
    aufgabe();
    geaendert(luecke);
  }
  function nimm(luecke) {
    if (phase !== "planen" || platz[luecke] === null || (probe && probe.nur !== null)) return;
    platz[luecke] = null;
    dran = luecke;
    r.klang.tipp();
    aufgabe();
    geaendert();
  }
  const aufgabe = () => satz(probe ? ERSTES.text : level.text);

  // ---- Laufen
  async function laufen(folge, zeigen = false) {
    const m = nummer,
      e = laufe(garten, folge);
    s.alleSchilderWeg();
    zeigeKette([]);
    frische();
    satz(zeigen ? "So wäre es gegangen." : "Tippe auf den Garten, dann geht es schneller.");
    eilig = false;
    s.tempo(1);
    if (!zeigen) await plan.naeher(0.4);
    if (!nochDa(m)) return null;
    await s.blende(() => s.beginne(garten.start));
    if (!nochDa(m)) return null;
    const groesse = (hs) =>
      hs?.length
        ? garten.start.forEach((_, k) =>
            s.schild("groesse" + k, meter(hs[k], bruch()), s.kopf(k), { klasse: "groesse mathe" + (k ? " zweiter" : ""), halten: true }),
          )
        : garten.start.forEach((_, k) => s.schild("groesse" + k, null));
    groesse(garten.start);
    for (let i = 0; i < e.schritte.length; i++) {
      const x = e.schritte[i],
        anfang = folge.slice(0, i + 1).join(" ");
      s.tempo(eilig ? 2.8 : bekannt.has(anfang) && i < e.schritte.length - 1 ? 2.2 : 1.15);
      s.schild("bogen", bogenHtml(x.bogen), s.bogenSchild, { klasse: "wirkung gross", anker: 0.5 });
      await s.zumBogen();
      if (!nochDa(m)) return null;
      zeigeKette(e.schritte.slice(0, i + 1), i);
      groesse(null);
      s.schild("grenze", null);
      await s.wandle(x.groessen.map(wert));
      if (!nochDa(m)) return null;
      s.schild("bogen", null);
      bekannt.set(anfang, x.groessen);
      groesse(x.groessen);
      zeigeKette(e.schritte.slice(0, i + 1).map((y, k) => (k === i ? { ...y, grund: null } : y)));
      const kommt = s.zurStation(garten.stationen[i]);
      s.schild("grenze", grenzeHtml(garten.stationen[i], bruch()), s.stationSchild, { klasse: "grenze", halten: true });
      await kommt;
      if (!nochDa(m)) return null;
      const an = garten.start.map((_, k) => k);
      if (x.grund) {
        for (const k of an) {
          if (k < x.wer) await s.nimm(k);
          else if (k === x.wer) await s.scheitere(k, x.grund);
          if (!nochDa(m)) return null;
        }
        if (garten.stationen[i][0] !== "kirsche") {
          zeigeKette(e.schritte.slice(0, i + 1));
          return e;
        }
        zeigeKette(e.schritte.slice(0, i + 1));
      } else {
        if (["mauer", "teich"].includes(garten.stationen[i][0])) s.schild("grenze", null); // sonst springt er hinter das Schild
        await Promise.all(an.map((k) => s.nimm(k)));
        if (!nochDa(m)) return null;
      }
      if (i < n() - 1) s.weiter();
    }
    s.schild("grenze", null);
    await s.insZiel(e.ziel);
    return nochDa(m) ? e : null;
  }
  let eilig = false;

  /** Die erste Fehlstelle zuerst: Wer die Kirsche verpasst und danach stecken bleibt, muss beides wissen */
  function warum(e) {
    const i = e.verpasst ?? e.halt,
      x = e.schritte[i],
      wer = garten.start[1] ? (x.wer ? "kleine" : "große") : "",
      grund = grundHtml(garten.stationen[i], x.groessen[x.wer], x.grund, wer, bruch());
    if (e.halt === null || e.halt === i) return grund;
    const y = e.schritte[e.halt];
    return `${grund} ${auchHtml(garten.stationen[e.halt], y.groessen[y.wer], y.grund, bruch())}`;
  }
  async function laufLos() {
    if (phase === "gezeigt") return neuerGarten();
    if (phase === "steht") return laeufe < LAEUFE ? umbauen() : verloren();
    if (phase !== "planen" || !voll() || los.disabled) return;
    if (laeufe >= LAEUFE) return verloren();
    if (probe) probe = null;
    laeufe++;
    phase = "laeuft";
    zug = null;
    const folge = texte();
    if (!laufe(garten, folge).ziel) laeufe < LAEUFE ? merkeStand() : schliesseAb(false); // gleich, sonst rettet Verlassen mitten im Lauf
    const e = await laufen(folge);
    if (!e) return;
    merkeGroessen(e);
    if (e.ziel) return gewonnen();
    r.klang.schade();
    r.melde.versuch?.();
    phase = "steht";
    satz(warum(e), true);
    frische();
    if (r.wurzel.activeElement === null) los.focus({ preventScroll: true });
  }
  function umbauen() {
    const bisher = r.$("satz").innerHTML;
    nummer++;
    s.raeume();
    phase = "planen";
    dran = naechste();
    s.zurPlanung(garten, texte(), dran);
    planSchilder();
    satz(bisher, true);
    frische();
  }
  function gewonnen() {
    phase = "ende";
    vorbei = true;
    schliesseAb(true);
    const heft = r.lies(),
      best = Math.min(laeufe, heft.best?.[level.id] ?? 9);
    let text =
      laeufe === 1
        ? "<p>Alles beim ersten Lauf richtig geplant.</p>"
        : `<p>Geschafft im ${ORDNUNG[laeufe]} Lauf. Bestwert: ${best === 1 ? "1 Lauf" : best + "&nbsp;Läufe"}.</p>`;
    if (level.zufall) {
      const serie = (heft.serie ?? 0) + 1,
        rekord = Math.max(serie, heft.rekord ?? 0);
      r.merke({ serie, rekord });
      text += `<p>${serie === 1 ? "1 Garten" : serie + " Gärten"} in Folge geschafft. Rekord: ${rekord}.</p>`;
    }
    r.merke({ best: { ...heft.best, [level.id]: best } });
    r.melde.geschafft?.();
    r.ende({
      titel: garten.start[1] ? "Beide sind am Ziel" : "Am Ziel",
      text,
      fest: true,
      knoepfe: level.zufall
        ? [{ text: "Neuer Garten", haupt: true, tu: neuerGarten }]
        : [
            { text: "Anderer Garten", tu: neuerGarten },
            { text: ort.letztes ? "Zur Übersicht" : "Weiter", haupt: true, tu: () => r.melde.weiter?.() },
          ],
    });
  }
  function verloren() {
    phase = "ende";
    vorbei = true;
    r.ende({
      titel: "Alle drei Läufe verbraucht",
      text: "<p>Der nächste Garten hat andere Bögen und Hindernisse.</p>",
      fest: true,
      knoepfe: [
        { text: "Lösung ansehen", tu: () => void zeigeLoesung() },
        { text: "Neuer Garten", haupt: true, tu: neuerGarten },
      ],
    });
  }
  async function zeigeLoesung() {
    nummer++;
    s.raeume();
    r.ende(null);
    phase = "laeuft";
    if (!(await laufen(loesungen(garten)[0], true))) return;
    phase = "gezeigt"; // die Rechnungen bleiben stehen
    satz("So wäre es gegangen. Der nächste Garten hat andere Bögen.", true);
    frische();
    los.focus({ preventScroll: true });
  }
  function merkeGroessen(e) {
    const alle = e.schritte.flatMap((x) => x.groessen),
      { riese, zwerg } = r.lies();
    let [g, k] = [riese ?? alle[0], zwerg ?? alle[0]];
    for (const h of alle) {
      if (wert(h) > wert(g)) g = h;
      if (wert(h) < wert(k)) k = h;
    }
    r.merke({ riese: g, zwerg: k });
  }

  // ---- Gärten
  function stelleAuf(g, stand = null) {
    nummer++;
    s.raeume();
    garten = g;
    platz = stand?.platz ?? g.stationen.map(() => null);
    laeufe = stand?.laeufe ?? 0;
    bekannt = stand?.bekannt ?? new Map();
    dran = naechste();
    phase = "planen";
    vorbei = false;
    zug = null;
    r.ende(null);
    zeigeVorrat();
    zeigeKette([]);
    aufgabe();
    s.zurPlanung(garten, texte(), dran);
    planSchilder();
  }
  const festerGarten = (l, i) => ({ ...l.gaerten[i % l.gaerten.length], bruch: l.bruch });
  /** Angefangener Garten und verbrauchte Läufe: Wer das Level verlässt, macht dort weiter */
  const merkeStand = () => r.merke({ offen: { ...r.lies().offen, [level.id]: { nr: gartenNr, saat: garten.saat, laeufe } } });
  /** Der Garten ist verbraucht, auch wenn das Kind jetzt geht: Beim nächsten Mal kommt ein anderer */
  function schliesseAb(sieg) {
    const { offen, garten: nr } = r.lies();
    r.merke({ offen: { ...offen, [level.id]: null } });
    if (!level.zufall) r.merke({ garten: { ...nr, [level.id]: (gartenNr + 1) % level.gaerten.length } });
    else if (!sieg) r.merke({ serie: 0 });
  }
  function neuerGarten() {
    const { offen, garten: nr } = r.lies(),
      da = offen?.[level.id],
      stand = da ? { laeufe: da.laeufe } : null;
    if (level.zufall) {
      stelleAuf(wuerfleGarten(da?.saat ?? neueSaat(), level.erzeuge), stand);
      if (!da) merkeStand();
    } else {
      gartenNr = (nr?.[level.id] ?? 0) % level.gaerten.length;
      stelleAuf(festerGarten(level, gartenNr), da?.nr === gartenNr ? stand : null);
    }
  }

  // ---- Einführung, immer mit dem ersten Garten
  /** Rechteck um die Knöpfe des Vorrats, der Kasten selbst ist auf manchen Geräten viel größer */
  function alleBoegen() {
    const o = r.$("blatt").getBoundingClientRect(),
      a = vorrat.firstElementChild.getBoundingClientRect(),
      b = vorrat.lastElementChild.getBoundingClientRect();
    return { x: a.left - o.left, y: a.top - o.top, b: b.right - a.left, h: b.bottom - a.top };
  }
  async function erklaere() {
    const eigen = level.id === ERSTES.id && gartenNr === 0 && !laeufe && !probe?.fremd;
    if (!probe && !eigen && !vorbei) gemerkt = { garten, stand: { platz: [...platz], laeufe, bekannt }, lief: phase === "laeuft" };
    probe = { nur: garten.boegen.length, fremd: !eigen };
    stelleAuf(festerGarten(ERSTES, 0));
    const m = nummer,
      mal3 = garten.boegen.indexOf("*3"),
      mal3Html = bogenHtml("*3"),
      [mauer, loch] = garten.stationen,
      start = lies(garten.start[0]),
      sechs = `<span class="mathe">${rechnungHtml(start, "*3", wirke(start, "*3"), true)}</span>`,
      M = (t) => `<span class="mathe">${meter(t, true)}</span>`;
    probe.nur = 99;
    frische();
    await r.fuehre([
      {
        text: `Der Wichtel ist ${M(start)} groß. Über die Mauer kommt er ab ${M(mauer[1])}, durch das Loch passt er nur bis ${M(loch[1])}.`,
        ziel: () => plan.stationFlaeche(0),
        weiter: "Weiter",
      },
      {
        text: `Zauberbögen ändern seine Größe. Für die Mauer muss er wachsen. Tippe auf ${mal3Html} oder zieh den Bogen in die erste Lücke.`,
        ziel: () => vorrat.children[mal3],
        fertig: () => platz[0] !== null,
        start: () => probe && ((probe.nur = mal3), frische()),
      },
      {
        text: `${sechs}<br>So groß ist er jetzt. Welcher Bogen macht ihn klein genug für das Loch?`,
        ziel: alleBoegen,
        fertig: () => voll() || phase !== "planen",
        start: () => probe && ((probe.nur = null), frische()),
      },
      eigen
        ? {
            text: "Lass ihn loslaufen. Für jeden Garten hast du drei Läufe, danach kommt ein neuer.",
            ziel: () => los,
            fertig: () => phase !== "planen",
          }
        : {
            text: "Mit „Loslaufen“ geht es los. Für jeden Garten hast du drei Läufe, danach kommt ein neuer.",
            ziel: () => los,
            weiter: "Alles klar",
          },
    ]);
    if (!nochDa(m)) return;
    const war = probe;
    probe = null;
    if (war?.fremd) {
      const g = gemerkt;
      gemerkt = null;
      if (!g) return neuerGarten();
      stelleAuf(g.garten, g.stand);
      if (g.lief) {
        laeufe--; // der unterbrochene Lauf beginnt noch einmal und zählt nur einmal
        void laufLos();
      } else if (laeufe >= LAEUFE) verloren();
    } else frische();
  }
  function groessenbuch() {
    const { riese, zwerg } = r.lies(),
      m = (h) => `<span class="mathe">${meter(h, false)}</span>`;
    void r.karte(
      riese
        ? `Dein größter Wichtel war ${m(riese)} groß, dein kleinster ${m(zwerg)}.`
        : "Hier stehen nach dem ersten Lauf dein größter und dein kleinster Wichtel.",
    );
  }

  // ---- Finger: Bögen aus dem Vorrat und aus dem Garten tippen oder ziehen
  function beginneZug(e, nr, luecke) {
    if (zug || phase !== "planen") return;
    zug = { id: e.pointerId, nr, luecke, x: e.clientX, y: e.clientY, geist: null };
  }
  r.hoer(vorrat, "pointerdown", (e) => {
    const k = e.target.closest(".bogen");
    if (k && !k.disabled) beginneZug(e, +k.dataset.nr, -1);
  });
  r.hoer(bild, "pointerdown", (e) => {
    if (phase === "laeuft") return ((eilig = true), s.tempo(2.8));
    const q = bild.getBoundingClientRect(),
      i = phase === "planen" ? plan.lueckeBei(e.clientX - q.left, e.clientY - q.top) : -1;
    if (i >= 0) beginneZug(e, platz[i], i);
  });
  r.hoer(window, "pointermove", (e) => {
    if (!zug || zug.id !== e.pointerId || zug.nr === null) return;
    if (probe && probe.nur !== null && zug.luecke >= 0) return;
    if (!zug.geist) {
      if (Math.hypot(e.clientX - zug.x, e.clientY - zug.y) < 9) return;
      zug.geist = document.createElement("div");
      zug.geist.className = "geist";
      zug.geist.innerHTML = bogenHtml(garten.boegen[zug.nr]);
      r.$("blatt").append(zug.geist);
    }
    const q = bild.getBoundingClientRect(),
      x = e.clientX - q.left,
      y = e.clientY - q.top;
    zug.geist.style.transform = `translate(${x}px, ${y}px) translate(-50%, -70%)`;
    const ueber = plan.lueckeBei(x, y, 1.4);
    if (ueber !== zug.ueber) plan.markiere((zug.ueber = ueber) >= 0 ? ueber : dran);
  });
  const loslassen = (e, abbruch) => {
    if (!zug || zug.id !== e.pointerId) return;
    const z = zug;
    zug = null;
    z.geist?.remove();
    if (phase !== "planen") return;
    plan.markiere(dran);
    if (abbruch) return;
    if (z.geist) {
      const q = bild.getBoundingClientRect(),
        i = plan.lueckeBei(e.clientX - q.left, e.clientY - q.top, 1.4);
      if (i >= 0) return lege(z.nr, i);
      if (z.luecke >= 0) nimm(z.luecke);
      gezogen = performance.now();
      return;
    }
    if (z.luecke < 0) return; // Tippen im Vorrat macht „click“, auch mit der Tastatur
    if (z.nr !== null) return nimm(z.luecke);
    dran = z.luecke;
    r.klang.tipp();
    plan.markiere(dran);
  };
  let gezogen = -1000;
  r.hoer(window, "pointerup", (e) => loslassen(e, false));
  r.hoer(window, "pointercancel", (e) => loslassen(e, true));
  let getippt = { nr: -1, t: 0 };
  r.hoer(vorrat, "click", (e) => {
    const k = e.target.closest(".bogen");
    if (!k || k.disabled || performance.now() - gezogen < 80) return;
    const nr = +k.dataset.nr,
      da = platz.indexOf(nr);
    if (getippt.nr === nr && performance.now() - getippt.t < 350) return; // Doppeltipp
    getippt = { nr, t: performance.now() };
    if (da >= 0) return nimm(da);
    if (dran < 0) return satz("Alle Lücken sind besetzt. Tippe im Garten auf einen Bogen, um ihn wegzunehmen.", true);
    lege(nr, dran);
  });
  let geklickt = -1000;
  r.hoer(los, "click", () => {
    if (performance.now() - geklickt < 450) return;
    geklickt = performance.now();
    void laufLos();
  });

  // Karten liegen auf der Aufgabenzeile und der Wiese davor, nie auf dem Garten
  r.karteOrt((breit, hoch) => {
    const o = r.$("blatt").getBoundingClientRect(),
      p = r.$("pult").getBoundingClientRect(),
      B = o.width,
      quer = B > o.height;
    if (p.height > o.height * 0.8) return { x: p.left - o.left + 6, y: p.top - o.top + 6, b: p.width - 12 };
    if (quer) return { x: (B - breit) / 2, y: p.top - o.top - hoch - 10 };
    return { x: (B - breit) / 2, y: vorrat.getBoundingClientRect().top - o.top - hoch - 8 };
  });

  const spiel = {
    starte(l, o = {}) {
      nummer++;
      r.karteZu();
      probe = gemerkt = null;
      level = l;
      ort = o;
      r.titel(l.name, o.nummer);
      r.hilfe({ tipp: l.tipp, erklaerung: () => void erklaere(), mehr: [{ text: "Größenbuch", tu: groessenbuch }] });
      neuerGarten();
      if (o.erklaeren) return void erklaere();
      if (l.neu && !r.lies().neu?.[l.id]) {
        r.merke({ neu: { ...r.lies().neu, [l.id]: 1 } });
        void r.karte(l.neu);
      }
    },
    beende() {
      nummer++;
      phase = "weg";
      s.beende();
    },
    // Nur für Prüfungen im Browser
    probe: {
      stand: () => ({
        level: level?.id,
        phase,
        laeufe,
        vorbei,
        platz: [...platz],
        dran,
        folge: texte(),
        gartenNr,
        probe: !!probe,
        n: n(),
        ...s.lage(),
      }),
      raffer: (x) => w.raffer(x),
      garten: () => garten,
      loesung: () => loesungen(garten)[0],
      flaeche: (i) => plan.flaeche(i),
      nimmGarten: (g) => stelleAuf(g),
      zeichnet: () => ({ ...w.renderer.info.render, ...w.renderer.info.memory }),
      kamera: (b) => w.zeige(b),
      lege: (folge) =>
        folge.forEach((t, i) =>
          lege(
            garten.boegen.findIndex((b, k) => b === t && !platz.slice(0, i).includes(k)),
            i,
          ),
        ),
      async loese() {
        for (let i = 0; i < n(); i++) if (platz[i] !== null) nimm(i);
        spiel.probe.lege(loesungen(garten)[0]);
        await w.warte(0.3);
        await laufLos();
      },
    },
  };
  return spiel;
}
