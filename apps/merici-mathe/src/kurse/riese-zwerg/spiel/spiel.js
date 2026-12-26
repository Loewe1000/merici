// Ablauf und Bedienung: Vor jedem Hindernis einen Bogen wählen und loslaufen lassen. Offen ist immer nur eine Rechnung, alles davor
// steht oben in der Leiste. Drei Fehlversuche je Garten, eine Etappe zurück kostet nichts.
import { baueSchreibweise } from "../../spielwerk/schreibweise.js";
import { op } from "../../spielwerk/satz.js";
import { neueSaat } from "../../spielwerk/zufall.js";
import { KAPITEL } from "./level.js";
import { lage, laufe, lies, loesungen, passende, sackgassen, VERSUCHE, wert, wuerfleGarten } from "./regeln.js";
import { bogenHtml, bogenWort, grenzeHtml, grundHtml, hindernisHtml, meter, rechnungHtml, tippHinHtml, tippTeilHtml } from "./text.js";
import { schauHin, zeigTeil } from "./tipps.js";

const GLEICH = op("="),
  LOS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z"/></svg>Loslaufen',
  ERSTES = KAPITEL[0].level[0];

export function baueSpiel(r, s, w, optionen) {
  const schrift = baueSchreibweise(r, optionen, neuBeschriftet);
  r.$("feld").innerHTML =
    `<div id="vorrat" role="group" aria-label="Zauberbögen"></div>
    <div id="tasten"><button id="etappe" class="taste" type="button">Etappe zurück</button><button id="los" class="haupt" type="button">${LOS}</button></div>`;
  const vorrat = r.$("vorrat"),
    los = r.$("los"),
    etappe = r.$("etappe"),
    bild = r.$("bild"),
    leiste = document.createElement("div");
  leiste.id = "weg";
  leiste.setAttribute("aria-live", "polite");
  r.$("schilder").after(leiste);
  let level = null,
    ort = {},
    garten = null,
    aufgebaut = false, // der Garten steht vollständig da
    gartenNr = 0,
    folge = [], // Bögen, durch die er schon gegangen ist
    wahl = null, // Nummer des Bogens vor dem nächsten Hindernis
    offen = null, // Schritt, dessen Ergebnis noch nicht zu sehen ist
    fehler = 0,
    raus = {}, // je Stelle (Folge als Text) die Bögen, die dort nicht gehen
    verraten = new Set(), // Stellen, an denen Tippstufe 3 schon etwas verraten hat
    phase = "weg", // planen, laeuft, steht (nach einem Fehlversuch), gezeigt (nach „Lösung ansehen“), ende
    vorbei = false, // Garten gewonnen oder verloren
    nummer = 0, // laufende Abläufe erkennen daran, dass sie veraltet sind
    probe = null, // Einführung: { nur: Nummer des erlaubten Bogens }
    gemerkt = null, // eigener Garten, solange die Erklärung läuft
    zug = null,
    gesagt = () => {},
    gekettet = () => {};

  const n = () => garten.stationen.length,
    hier = (f = folge) => f.join(" "),
    nummern = () => {
      // welche Knöpfe schon verbraucht sind (gleich beschriftete einzeln)
      const aus = [];
      for (const b of folge) aus.push(garten.boegen.findIndex((x, i) => x === b && !aus.includes(i)));
      return aus;
    },
    gesperrt = () => raus[hier()] ?? [],
    kannZurueck = () => level.zufall || level.gaerten.some((g) => sackgassen(g).length > 0),
    nochDa = (m) => m === nummer,
    wie = () => ({ bruch: garten.bruch, unecht: schrift.art() === "unecht" }),
    /** text: HTML oder Funktion dafür, wenn Größen darin stehen */
    satz = (text, meldung) => {
      gesagt = () => r.satz(`<span>${typeof text === "function" ? text() : text}</span>`, meldung);
      gesagt();
    },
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
    const fort = nummern(),
      nicht = gesperrt(),
      planen = phase === "planen";
    vorrat.querySelectorAll("button").forEach((e, i) => {
      e.classList.toggle("fort", fort.includes(i));
      e.classList.toggle("nicht", !fort.includes(i) && nicht.includes(garten.boegen[i]));
      e.classList.toggle("wahl", wahl === i);
      e.setAttribute("aria-pressed", String(wahl === i));
      e.disabled = !planen || fort.includes(i) || nicht.includes(garten.boegen[i]) || (!!probe && probe.nur !== null && probe.nur !== i);
    });
    vorrat.classList.toggle("ruht", !planen);
    los.disabled = !(phase === "steht" || phase === "gezeigt" || (planen && wahl !== null && !probe?.warte));
    const inhalt = phase === "gezeigt" ? "Neuer Garten" : phase !== "steht" ? LOS : fehler < VERSUCHE ? "Noch einmal" : "Weiter";
    if (los.dataset.was !== inhalt) ((los.innerHTML = inhalt), (los.dataset.was = inhalt));
    etappe.hidden = !kannZurueck() || !!probe;
    etappe.disabled = !((planen || (phase === "steht" && fehler < VERSUCHE)) && folge.length);
    r.zaehler(`<span class="lang">Fehlversuche</span><span class="kurz">Fehler&nbsp;</span>${fehler}<span class="lang">von</span><span class="kurz">/</span>${VERSUCHE}`);
  }
  /** Leiste oben: je Hindernis die Rechnung und die Grenze. Fertige Rechnungen bleiben stehen */
  function zeigeLeiste() {
    gekettet = zeigeLeiste;
    const { schritte } = laufe(garten, folge),
      hs = lage(garten, folge).hs,
      text = offen?.bogen ?? (wahl === null ? null : garten.boegen[wahl]),
      nun = Math.min(folge.length, n() - 1);
    leiste.dataset.n = n();
    leiste.dataset.wichtel = garten.start.length;
    leiste.innerHTML = garten.stationen
      .map((st, i) => {
        const x = schritte[i] ?? (offen?.fertig && i === folge.length ? offen : null),
          rechnung = x
            ? zeilen((k) => rechnungHtml(x.vorher[k], x.bogen, x.groessen[k], wie()))
            : i !== folge.length
              ? ""
              : zeilen((k) => (text ? `${rechnungHtml(hs[k], text, null, wie())} <span class="mathe eng">${GLEICH}<i>?</i></span>` : `<span class="mathe">${meter(hs[k], wie())}</span>`)),
          art = x?.grund ? " halt" : schritte[i] ? " fertig" : i === nun && phase !== "ende" ? " nun" : "";
        return `<div class="zelle${art}"><div class="rechnung">${rechnung}</div><div class="grenzwort">${hindernisHtml(st, wie())}</div></div>`;
      })
      .join("");
  }
  /** Schilder im Garten: Größe über dem Kopf, Grenze am Hindernis, Rechenzeichen im Bogen */
  function zeigeSchilder() {
    const i = Math.min(folge.length, n() - 1),
      hs = offen?.fertig ? offen.groessen : lage(garten, folge).hs,
      wandelt = offen && !offen.fertig && offen.imBogen;
    garten.start.forEach((_, k) =>
      s.schild("groesse" + k, wandelt ? null : () => meter(hs[k], wie()), s.kopf(k), { klasse: "groesse mathe" + (k ? " zweiter" : ""), halten: true }),
    );
    if (!garten.start[1]) s.schild("groesse1", null);
    const amZiel = folge.length === n();
    s.schild("grenze", amZiel ? null : () => grenzeHtml(garten.stationen[i], wie()), s.grenzeOrt, { klasse: "grenze", anker: 0, halten: true });
    const text = offen ? (offen.imBogen ? null : offen.bogen) : wahl === null ? null : garten.boegen[wahl];
    s.schild("bogen", text && (() => bogenHtml(text)), s.bogenOrt, { klasse: "wirkung", anker: 0.5, halten: true, drueber: s.bogenOben });
  }
  const zeigeAlles = () => (zeigeLeiste(), zeigeSchilder(), frische());

  // ---- Bogen wählen
  const aufgabe = () => satz(probe ? ERSTES.text : level.text);
  function waehle(nr) {
    if (phase !== "planen") return;
    wahl = wahl === nr ? null : nr;
    if (wahl === null) s.waehle(null);
    else {
      const x = laufe(garten, [...folge, garten.boegen[wahl]]).schritte.at(-1);
      s.waehle(x.bogen, { ...x, groessen: x.groessen.map(wert) });
    }
    r.klang.klack();
    aufgabe();
    zeigeAlles();
  }

  // ---- Laufen
  s.bei.zauber = () => offen && ((offen.imBogen = true), zeigeSchilder());
  s.bei.fertig = () => offen && ((offen.fertig = true), zeigeLeiste(), zeigeSchilder());
  /** Durch den Bogen und weiter. → Schritt oder null (abgebrochen) */
  async function geh(text) {
    const m = nummer,
      x = laufe(garten, [...folge, text]).schritte.at(-1);
    offen = { ...x };
    wahl = null;
    phase = "laeuft";
    zeigeAlles();
    await s.geh(text, { ...x, groessen: x.groessen.map(wert) });
    if (!nochDa(m)) return null;
    if (!x.grund) {
      folge.push(text);
      offen = null;
    }
    merkeGroessen(x.groessen);
    return x;
  }
  async function laufLos() {
    if (phase === "gezeigt") return neuerGarten();
    if (phase === "steht") return fehler < VERSUCHE ? nochmal() : verloren();
    if (phase !== "planen" || wahl === null || los.disabled) return;
    if (!probe) r.karteZu();
    const text = garten.boegen[wahl],
      { schritte, ziel } = laufe(garten, [...folge, text]),
      klappt = !schritte.at(-1).grund;
    if (!klappt) {
      fehler++;
      (raus[hier()] ??= []).push(text);
      if (fehler < VERSUCHE) merkeStand();
      else ((vorbei = true), schliesseAb(false)); // gleich, sonst rettet Verlassen oder die Erklärung mitten im Lauf
    } else if (!ziel) merkeStand([...folge, text]);
    satz("Tippe auf den Garten, dann geht es schneller.");
    const x = await geh(text);
    if (!x) return;
    if (klappt) {
      if (ziel) return gewonnen();
      phase = "planen";
      aufgabe();
      hilfe();
      return zeigeAlles();
    }
    r.klang.schade();
    r.melde.versuch?.();
    phase = "steht";
    satz(() => warum(x), true);
    frische();
    if (r.wurzel.activeElement === null) los.focus({ preventScroll: true });
  }
  /** Passt hier keiner der übrigen Bögen mehr? */
  const nichtsMehr = () => {
    const nicht = gesperrt();
    return !passende(garten, folge).some((b) => !nicht.includes(b));
  };
  function warum(x) {
    const wer = garten.start[1] ? (x.wer ? "kleine" : "große") : "",
      grund = grundHtml(garten.stationen[folge.length], x.groessen[x.wer], x.grund, wer, wie());
    if (fehler >= VERSUCHE) return `${grund} Das war der dritte Fehlversuch.`;
    return nichtsMehr() && folge.length ? `${grund} Hier passt kein anderer Bogen. Geh eine Etappe zurück.` : grund;
  }
  async function nochmal() {
    const m = nummer;
    phase = "laeuft";
    offen = null;
    frische();
    s.schild("groesse0", null);
    s.schild("groesse1", null);
    await s.nochmal();
    if (!nochDa(m)) return false;
    phase = "planen";
    if (!(nichtsMehr() && folge.length)) aufgabe();
    zeigeAlles();
    return true;
  }
  async function zurueck() {
    if (etappe.disabled) return;
    if (phase === "steht" && !(await nochmal())) return;
    const m = nummer,
      sackgasse = nichtsMehr(),
      letzter = folge.pop();
    // Führt der Bogen nachweislich nicht weiter, wird er dort gestrichen
    if (sackgasse && raus[hier([...folge, letzter])]?.length) (raus[hier()] ??= []).push(letzter);
    wahl = null;
    phase = "laeuft";
    merkeStand();
    s.waehle(null);
    s.schild("groesse0", null);
    s.schild("groesse1", null);
    s.schild("bogen", null);
    s.schild("grenze", null);
    zeigeLeiste();
    frische();
    aufgabe();
    await s.zurueck();
    if (!nochDa(m)) return;
    phase = "planen";
    hilfe();
    zeigeAlles();
  }
  function gewonnen() {
    phase = "ende";
    vorbei = true;
    schliesseAb(true);
    zeigeAlles();
    const heft = r.lies(),
      best = Math.min(fehler + 1, heft.best?.[level.id] ?? 9),
      zahl = (x) => (x === 0 ? "kein Fehlversuch" : x === 1 ? "1 Fehlversuch" : x + "&nbsp;Fehlversuche");
    let text = fehler === 0 ? "<p>Ohne einen Fehlversuch geschafft.</p>" : `<p>Geschafft mit ${zahl(fehler).replace("Fehlversuche", "Fehlversuchen")}. Bestwert: ${zahl(best - 1)}.</p>`;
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
      titel: "Drei Fehlversuche",
      text: "<p>Der nächste Garten hat andere Bögen und Hindernisse.</p>",
      fest: true,
      knoepfe: [
        { text: "Lösung ansehen", tu: () => void zeigeLoesung() },
        { text: "Neuer Garten", haupt: true, tu: neuerGarten },
      ],
    });
  }
  async function zeigeLoesung() {
    const m = ++nummer;
    r.ende(null);
    folge = [];
    offen = wahl = null;
    raus = {};
    s.zeige(garten);
    satz("So wäre es gegangen.");
    for (const b of loesungen(garten)[0]) if (!(await geh(b)) || !nochDa(m)) return;
    phase = "gezeigt"; // die Rechnungen bleiben stehen
    satz("So wäre es gegangen. Der nächste Garten hat andere Bögen.", true);
    zeigeAlles();
    los.focus({ preventScroll: true });
  }
  function merkeGroessen(alle) {
    const { riese, zwerg } = r.lies();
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
    aufgebaut = false;
    s.raeume();
    garten = g;
    folge = gueltig(g, stand?.folge);
    fehler = Math.min(VERSUCHE - 1, stand?.fehler ?? 0);
    raus = stand?.raus ?? {};
    verraten = stand?.verraten ?? new Set();
    offen = wahl = null;
    phase = "planen";
    vorbei = false;
    zug = null;
    r.ende(null);
    hilfe();
    zeigeVorrat();
    aufgabe();
    zeigeLeiste();
    messeLeiste(false);
    s.zeige(garten, folge);
    aufgebaut = true;
    zeigeAlles();
  }
  /** Gemerkte Bögen nur, soweit sie in diesem Garten wirklich so gehen */
  function gueltig(g, gemerkte) {
    const aus = [],
      da = [...g.boegen];
    for (const b of Array.isArray(gemerkte) ? gemerkte : []) {
      if (!da.includes(b) || aus.length >= g.stationen.length - 1 || laufe(g, [...aus, b]).halt !== null) break;
      da.splice(da.indexOf(b), 1);
      aus.push(b);
    }
    return aus;
  }
  /** Die Leiste behält im ganzen Garten ihre Höhe: so hoch wie mit der höchsten Rechnung */
  const messeLeiste = (gleich) => {
    const f = r.frei(),
      probe = document.createElement("div"),
      lang = garten.boegen.find((b) => b.includes("/")) ?? garten.boegen[0];
    leiste.style.top = f.y + "px";
    leiste.style.width = f.b + "px";
    probe.className = "rechnung";
    probe.innerHTML = zeilen(() => rechnungHtml([3, 2], lang, [3, 2], wie()));
    leiste.style.setProperty("--hoch", "0px");
    leiste.firstElementChild.prepend(probe);
    const h = probe.offsetHeight;
    probe.remove();
    leiste.style.setProperty("--hoch", h + "px");
    s.leiste(leiste.offsetHeight, gleich);
  };
  r.beiMass(() => aufgebaut && messeLeiste(true));
  const festerGarten = (l, i) => ({ ...l.gaerten[i % l.gaerten.length], bruch: l.bruch });
  /** Angefangener Garten, Fehlversuche und Weg bis hierher: Wer das Level verlässt, macht dort weiter */
  const merkeStand = (weg = folge) => {
    if (probe?.fremd) return;
    r.merke({ offen: { ...r.lies().offen, [level.id]: { nr: gartenNr, saat: garten.saat, laeufe: fehler, folge: [...weg], raus } } });
  };
  /** Der Garten ist verbraucht, auch wenn das Kind jetzt geht: Beim nächsten Mal kommt ein anderer */
  function schliesseAb(sieg) {
    if (probe?.fremd) return;
    const { offen, garten: nr } = r.lies();
    r.merke({ offen: { ...offen, [level.id]: null } });
    if (!level.zufall) r.merke({ garten: { ...nr, [level.id]: (gartenNr + 1) % level.gaerten.length } });
    else if (!sieg) r.merke({ serie: 0 });
  }
  function neuerGarten() {
    const { offen, garten: nr } = r.lies(),
      da = offen?.[level.id],
      stand = da ? { fehler: da.laeufe, folge: da.folge, raus: { ...da.raus } } : null;
    if (level.zufall) {
      let g = null;
      try {
        if (da) g = wuerfleGarten(da.saat, level.erzeuge);
      } catch {} // gemerkte Saat passt nicht mehr
      stelleAuf(g ?? wuerfleGarten(neueSaat(), level.erzeuge), g && stand);
      if (!g) merkeStand();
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
    const eigen = level.id === ERSTES.id && gartenNr === 0 && !folge.length && !fehler && phase === "planen" && !probe?.fremd;
    if (!probe && !eigen && !vorbei) gemerkt = { garten, stand: { folge: [...folge], fehler, raus, verraten } };
    if (phase === "laeuft" && gemerkt && offen && !offen.grund) gemerkt.stand.folge.push(offen.bogen); // der Gang war schon entschieden
    probe = { nur: 99, fremd: !eigen, warte: true };
    stelleAuf(festerGarten(ERSTES, 0));
    const m = nummer,
      mal3 = garten.boegen.indexOf("*3"),
      [mauer, loch] = garten.stationen,
      start = lies(garten.start[0]),
      M = (t) => `<span class="mathe">${meter(t, wie())}</span>`,
      frage = `<span class="mathe">${rechnungHtml(start, "*3", null, wie())} ${GLEICH} ?</span>`;
    let weiter = await r.fuehre([
      {
        text: `Der Wichtel ist ${M(start)} groß. Über die Mauer kommt er erst ab ${M(mauer[1])}.`,
        ziel: () => s.hindernis(),
        weiter: "Weiter",
      },
      {
        text: `Zauberbögen ändern seine Größe. Für die Mauer muss er wachsen. Tippe auf ${bogenHtml("*3")}.`,
        ziel: () => vorrat.children[mal3],
        fertig: () => wahl === mal3,
        start: () => probe && ((probe.nur = mal3), frische()),
      },
      {
        text: `${frage}<br>Rechne im Kopf, bevor er losläuft. Das Ergebnis siehst du erst im Bogen.`,
        ziel: () => los,
        fertig: () => phase !== "planen",
        start: () => probe && ((probe.nur = 99), (probe.warte = false), frische()),
      },
    ]);
    if (!nochDa(m)) return;
    if (weiter) {
      while (nochDa(m) && phase === "laeuft") await new Promise((o) => setTimeout(o, 80));
      if (!nochDa(m)) return;
      weiter = await r.fuehre([
        {
          text: `Was du gerechnet hast, bleibt oben stehen. Durch das Loch passt er nur bis ${M(loch[1])}. Diesen Bogen wählst du selbst.`,
          ziel: () => leiste.firstElementChild,
          fertig: () => wahl !== null || phase !== "planen",
          start: () => probe && ((probe.nur = null), (probe.warte = true), frische()),
        },
        {
          text: "Kommt er nicht vorbei, ist das ein Fehlversuch. Oben rechts wird mitgezählt. Beim dritten bekommst du einen neuen Garten.",
          ziel: () => r.$("zaehler"),
          weiter: "Alles klar",
        },
      ]);
      if (!nochDa(m)) return;
    }
    const war = probe;
    probe = null;
    if (war?.fremd) {
      const g = gemerkt;
      gemerkt = null;
      if (!g) return neuerGarten();
      stelleAuf(g.garten, g.stand);
    } else frische();
  }
  function groessenbuch() {
    const { riese, zwerg } = r.lies(),
      m = (h) => `<span class="mathe">${meter(h, { ...wie(), bruch: false })}</span>`;
    void r.karte(
      riese
        ? `Dein größter Wichtel war ${m(riese)} groß, dein kleinster ${m(zwerg)}.`
        : "Hier stehen nach dem ersten Lauf dein größter und dein kleinster Wichtel.",
    );
  }

  // ---- Finger: Bogen antippen oder in den Garten ziehen
  r.hoer(vorrat, "pointerdown", (e) => {
    const k = e.target.closest(".bogen");
    if (k && !k.disabled && !zug && phase === "planen") zug = { id: e.pointerId, nr: +k.dataset.nr, x: e.clientX, y: e.clientY, geist: null };
  });
  r.hoer(bild, "pointerdown", () => phase === "laeuft" && s.eile());
  r.hoer(window, "pointermove", (e) => {
    if (!zug || zug.id !== e.pointerId) return;
    if (!zug.geist) {
      if (Math.hypot(e.clientX - zug.x, e.clientY - zug.y) < 9) return;
      zug.geist = document.createElement("div");
      zug.geist.className = "geist";
      zug.geist.innerHTML = bogenHtml(garten.boegen[zug.nr]);
      r.$("blatt").append(zug.geist);
    }
    const q = bild.getBoundingClientRect();
    zug.geist.style.transform = `translate(${e.clientX - q.left}px, ${e.clientY - q.top}px) translate(-50%, -70%)`;
  });
  const loslassen = (e, abbruch) => {
    if (!zug || zug.id !== e.pointerId) return;
    const z = zug;
    zug = null;
    z.geist?.remove();
    if (phase !== "planen" || abbruch || !z.geist) return; // Tippen macht „click“, auch mit der Tastatur
    gezogen = performance.now();
    const f = r.frei(),
      q = bild.getBoundingClientRect(),
      y = e.clientY - q.top;
    if (y < f.y + f.h && e.clientX - q.left < f.x + f.b && wahl !== z.nr) waehle(z.nr);
  };
  let gezogen = -1000;
  r.hoer(window, "pointerup", (e) => loslassen(e, false));
  r.hoer(window, "pointercancel", (e) => loslassen(e, true));
  let getippt = { nr: -1, t: 0 };
  r.hoer(vorrat, "click", (e) => {
    const k = e.target.closest(".bogen");
    if (!k || k.disabled || performance.now() - gezogen < 80) return;
    const nr = +k.dataset.nr;
    if (getippt.nr === nr && performance.now() - getippt.t < 350) return; // Doppeltipp
    getippt = { nr, t: performance.now() };
    waehle(nr);
  });
  let geklickt = -1000;
  const einmal = (tu) => () => {
    if (performance.now() - geklickt < 450) return;
    geklickt = performance.now();
    void tu();
  };
  r.hoer(los, "click", einmal(laufLos));
  r.hoer(etappe, "click", einmal(zurueck));

  // Karten liegen auf der Aufgabenzeile und der Wiese davor, möglichst neben Wichtel, Bogen und Schild
  let platz = 0;
  r.karteOrt((breit, hoch) => {
    const o = r.$("blatt").getBoundingClientRect(),
      p = r.$("pult").getBoundingClientRect(),
      B = o.width;
    if (p.height > o.height * 0.8) return { x: p.left - o.left + 6, y: p.top - o.top + 6, b: p.width - 12 };
    const y = vorrat.getBoundingClientRect().top - o.top - hoch - 8,
      oben = leiste.offsetTop + leiste.offsetHeight + 8,
      orte = [[(B - breit) / 2, y], [10, y], [B - breit - 10, y], [10, oben], [B - breit - 10, oben]],
      deckt = orte.map(([x, y], i) => {
        const teile = s.wichtig().map((q) => Math.max(0, Math.min(x + breit, q.x + q.b) - Math.max(x, q.x)) * Math.max(0, Math.min(y + hoch, q.y + q.h) - Math.max(y, q.y)));
        return teile.reduce((a, b) => a + b, 0) - (i === platz ? 400 : 0); // bleibt liegen, solange es geht
      });
    platz = deckt.indexOf(Math.min(...deckt));
    return { x: orte[platz][0], y: orte[platz][1] };
  });

  /** Tipps: erst der Rat des Levels, dann der Blick auf diese Stelle, zuletzt ein Teil der Lösung */
  const tipps = () => [
    `${level.tipp}<!--${hier()}-->`, // An jeder neuen Stelle beginnt der Rahmen wieder bei Stufe 1, sonst wäre Stufe 3 sofort verbraucht
    { text: () => tippHinHtml(schauHin(garten, folge), wie()), ziel: () => (phase === "planen" ? s.hindernis() : null) },
    {
      text: () => {
        const t = zeigTeil(garten, folge, [...verraten].filter((x) => x !== hier()).length);
        if (t.art === "nimm" || t.art === "nicht") verraten.add(hier());
        return tippTeilHtml(t, wie());
      },
    },
  ];
  const hilfe = () =>
    r.hilfe({ tipp: tipps(), erklaerung: () => void erklaere(), mehr: [{ text: "Größenbuch", tu: groessenbuch }, ...schrift.mehr(!!garten.bruch)] });
  function neuBeschriftet() {
    s.neuBeschriftet();
    gekettet();
    gesagt();
    hilfe();
  }

  const spiel = {
    starte(l, o = {}) {
      nummer++;
      r.karteZu();
      probe = gemerkt = null;
      level = l;
      ort = o;
      r.titel(l.name, o.nummer);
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
      stand: () => ({ level: level?.id, phase, fehler, vorbei, wahl, folge: [...folge], gartenNr, probe: !!probe, n: n(), ...s.lage() }),
      raffer: (x) => w.raffer(x),
      garten: () => garten,
      loesung: () => loesungen(garten)[0],
      nimmGarten: (g, stand) => stelleAuf(g, stand),
      zeichnet: () => ({ ...w.renderer.info.render, ...w.renderer.info.memory, programme: w.renderer.info.programs.length }),
      async loese() {
        for (let i = 0; phase === "laeuft" && i < 100; i++) await w.warte(0.1);
        if (phase === "steht" && fehler < VERSUCHE) await nochmal();
        if (phase !== "planen" || !loesungen(garten, folge).length) neuerGarten();
        if (!loesungen(garten, folge).length) stelleAuf(garten);
        for (const b of loesungen(garten, folge)[0].slice(folge.length)) {
          const nr = garten.boegen.findIndex((x, i) => x === b && !nummern().includes(i));
          if (wahl !== nr) waehle(nr);
          await laufLos();
        }
      },
    },
  };
  return spiel;
}
