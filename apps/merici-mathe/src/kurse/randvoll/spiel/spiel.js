// Ablauf und Bedienung: Kelle gießen, Kelle an den Haken hängen. Rechnen tut regeln.js, zeigen szene.js.
import { neueSaat } from "../../spielwerk/zufall.js";
import { bruchTeil, gruppe, teil } from "./kreide.js";
import * as R from "./regeln.js";
import { krugnamen, rat, tipp } from "./tipps.js";
import { kelleHtml, liter, mitBruch, nennerUeber, satz, verloren as warum } from "./worte.js";

const KRUG = '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M8 3h7M9 3v3c-3 2-4 4-4 7.5S7 21 9 21h5c2 0 4-4 4-7.5S17 8 14 6V3M17.6 9.5c3-.6 4 5-.2 6.5"/></svg>',
  KELLE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 3c-1.6-.6-2.6.4-2.6 2v7M4.5 12h11c0 5-2 8-5.5 8s-5.5-3-5.5-8z"/></svg>';

export function baueSpiel(r, szene) {
  const { $, klang, melde } = r;
  $("feld").hidden = true; // gespielt wird nur auf der Bühne
  let level = null,
    ort = {},
    abend = null, // Daten des Levels, beim Zufall die gezogene Lage
    p = null,
    quelle = "kelle", // was gegossen wird: "kelle" oder "haken"
    laeuft = false,
    phase = "leer", // spielt, gewonnen, verloren
    nr = 0, // Laufnummer: Abläufe eines alten Abends hören auf
    reihe = 0, // volle Krüge nacheinander
    zuletzt = -1e9, // Zeit des letzten Zugs gegen Doppeltipps
    beraten = -1, // so viele Züge waren gemacht, als zuletzt ein berechneter Tipp aufging
    offen = null; // offener Tipp der Stufe 2 oder 3: schreibt seinen Text neu, wenn die Krüge nach dem Drehen anders stehen

  // ---------- Abend ----------
  function starte(l, o = {}) {
    level = l;
    ort = o;
    r.titel(l.name, l.zufall ? 0 : o.nummer);
    abend = l.zufall ? R.zufallsabend(neueSaat()) : l;
    beginne(o.erklaeren);
  }
  const fassteil = (f) => (f === 1 ? ["1"] : [teil(R.kelle(f))]);
  function beginne(einfuehrung = false) {
    nr++;
    r.karteZu();
    r.ende(null);
    p = R.neuePartie(abend);
    quelle = "kelle";
    laeuft = false;
    phase = "spielt";
    reihe = 0;
    $("blatt").classList.remove("giesst");
    szene.decke({
      kruege: p.kruege.map((k, i) => ({ fasst: k.fasst, fassteil: fassteil(abend.kruege[i]) })),
      kellen: R.sichtbar(p), haken: p.mitHaken, nebel: p.sicht < 2,
    });
    p.kruege.forEach((_, i) => szene.schreibe(i, tafel([])));
    const text = level.zufall ? `Mach ${p.ziel} Krüge genau voll, bevor die ${p.folge.length} Kellen aufgebraucht sind.` : level.text;
    r.satz(text);
    tippsAb(1);
    male();
    if (einfuehrung) return void fuehrung();
    const gesehen = r.lies().gesehen ?? [];
    if (level.neu && !gesehen.includes(level.id)) {
      r.merke({ gesehen: [...gesehen, level.id] });
      void r.karte(level.neu, { knopf: "Los" });
    }
  }

  // ---------- Tipps ----------
  /** Stufe 2 oder 3 zum jetzigen Stand, das Gemeinte bekommt einen Ring */
  function stufe(n) {
    let t = null;
    const stufe = {
      text() {
        beraten = p.zuege.length;
        offen = () => ($("karte").querySelector("p").innerHTML = stufe.text());
        t = phase === "verloren" ? { text: "Diese Partie ist vorbei. Beginne neu und öffne den Tipp dann noch einmal.", ziel: null }
          : tipp(p, n, krugnamen(szene.orte()), quelle);
        return t.text;
      },
      // Erst die richtige Kelle wählen, dann den Krug
      ziel: () => (t && t.ziel !== null && phase === "spielt" ? szene.rechteck(t.von && t.von !== quelle ? t.von : t.ziel) : null),
      zu: () => (offen = null),
    };
    return stufe;
  }
  /** Stufen ab der genannten. Der Rahmen zählt nur neu, wenn sich die Liste ändert, darum kommt erst eine leere */
  function tippsAb(n) {
    beraten = -1;
    const rest = { erklaerung: () => void fuehrung(), mehr: [{ text: "Neu beginnen", tu: () => beginne() }] };
    r.hilfe(rest);
    r.hilfe({ ...rest, tipp: [mitBruch(level.tipp), stufe(2), stufe(3)].slice(n - 1) });
  }
  // Nach dem nächsten Zug beginnt der Tipp wieder mit dem Blick auf die Lage
  r.hoer($("hilfe"), "click", () => beraten >= 0 && beraten !== p.zuege.length && tippsAb(2));

  function male() {
    r.zaehler(`<span class="paar" role="text" aria-label="${p.voll} von ${p.ziel} Krügen voll">${KRUG}${p.voll} von ${p.ziel}</span>` +
      `<span class="paar" role="text" aria-label="noch ${R.rest(p)} Kellen">${KELLE}${R.rest(p)}</span>`);
    $("zaehler").classList.toggle("knapp", phase === "spielt" && R.rest(p) <= 3);
    szene.waehle(quelle);
  }
  /** Was mit Kreide auf dem Krug steht. voll: Fassungsvermögen, wenn der Krug gerade voll geworden ist */
  function tafel(kellen, voll = 0) {
    const { glieder, summe } = R.anschrieb(kellen, abend.summe), teile = glieder.map(gruppe);
    if (kellen.length < 2 || (!summe && !voll)) return { teile, summe: null };
    const s = gruppe(kellen), g = R.gekuerzt(voll), ganz = g.n === 1 ? String(g.z) : bruchTeil(g);
    return { teile, summe: voll && JSON.stringify(s) !== JSON.stringify(ganz) ? [s, "=", ganz] : [s], voll: !!voll };
  }

  // ---------- Züge ----------
  const nachgerueckt = () => R.sichtbar(p)[p.sicht] ?? null; // Kelle, die jetzt ganz rechts dazukommt
  /** Stand nach einem Zug. Verloren ist auch, wenn das Ziel schon drei Züge lang nicht mehr zu schaffen ist */
  function urteil() {
    const aus = R.pruefeZiel(p), s = R.stand(p), stand = s === "laeuft" && aus ? "verloren" : s;
    if (stand !== "laeuft") phase = stand;
    return stand;
  }
  /** Während eines Zugs: Einführung zurücknehmen, einzelne Karten schließen */
  function sperre(ja) {
    laeuft = ja;
    if (ja && !r.fuehrt()) r.karteZu();
    $("blatt").classList.toggle("giesst", ja);
  }
  async function giesse(i) {
    if (laeuft || phase !== "spielt") return;
    const meine = nr, vomHaken = quelle === "haken", e = R.giesse(p, i, vomHaken);
    if (!e) return;
    sperre(true);
    if (!R.dran(p) && p.haken) quelle = "haken";
    else if (vomHaken) quelle = "kelle";
    if (e.art === "voll") reihe++;
    else reihe = 0;
    const stand = urteil();
    szene.baerin.schau(i / Math.max(1, p.kruege.length - 1));
    await szene.giesse(i, vomHaken, vomHaken ? null : nachgerueckt());
    if (meine !== nr) return;
    if (e.art === "ueber") {
      r.satz(satz.ueber(e), true);
      male();
      szene.schreibe(i, { teile: tafel(e.kellen).teile, summe: null });
      const n = nennerUeber(e);
      await szene.platzt(i, { summe: e.summe, zuviel: R.alsBruch(e.summe - e.fasst, n),
        schichten: e.kellen.map((k) => ({ w: k.w, farbe: szene.saft(k.n), bruch: R.alsBruch(k.w, n) })) });
      if (stand === "verloren") await szene.schnittWeg(2.6);
    } else {
      const t = tafel(e.kellen, e.art === "voll" ? e.fasst : 0);
      r.satz(e.art === "voll" ? satz.voll(e) : satz.gegossen(e, abend.summe), true);
      if (t.summe) await szene.rechne(i, t);
      else szene.schreibe(i, t);
      if (meine !== nr) return;
      male();
      if (e.art === "voll") await szene.voll(i, reihe);
    }
    if (meine !== nr) return;
    if (stand === "gewonnen") return gewonnen(meine);
    if (stand === "verloren") return verloren(meine);
    sperre(false);
    if (!R.dran(p) && p.haken && !vomHaken) r.satz(`${$("satz").innerHTML} ${satz.letzteHaengt(p.haken)}`, true);
  }
  async function haenge() {
    if (laeuft || phase !== "spielt") return;
    if (p.haken) return r.satz(satz.hakenVoll(), true);
    const k = R.dran(p), meine = nr;
    if (!R.haenge(p)) return;
    sperre(true);
    if (!R.dran(p)) quelle = "haken";
    r.satz(satz.haengt(k), true);
    const stand = urteil();
    male();
    await szene.haenge(nachgerueckt());
    if (meine !== nr) return;
    if (stand === "verloren") return verloren(meine);
    sperre(false);
  }
  function waehle(was) {
    if (laeuft || phase !== "spielt" || was === quelle || !(was === "haken" ? p.haken : R.dran(p))) return;
    quelle = was;
    klang.tipp();
    szene.waehle(was);
    r.satz(was === "haken" ? satz.vomHaken(p.haken) : satz.vonSchiene(R.dran(p)), true);
    if (offen) r.ende(null); // misst neu: Der Ring rückt von der Kelle zum Krug
  }

  // ---------- Ende ----------
  const kellenWort = (n) => (n === 1 ? "eine Kelle" : `${n} Kellen`);
  async function gewonnen(meine) {
    $("blatt").classList.remove("giesst");
    r.karteZu();
    szene.feier();
    klang.jubel();
    melde.geschafft?.();
    await szene.w.warte(0.9);
    if (meine !== nr) return;
    const best = R.bestwert(abend, 150000), n = p.i, worte = [], rekorde = r.lies().rekord ?? {}, alt = rekorde[level.id];
    let s = `Du hast ${n} von ${p.folge.length} Kellen gebraucht.`;
    if (best) s += n <= best ? " Mit weniger geht es nicht." : ` Bestwert: ${best}.`;
    worte.push(s);
    if (level.zufall) {
      const abende = (r.lies().abende ?? 0) + 1;
      r.merke({ abende });
      if (abende > 1) worte.push(`Das war dein ${abende}. geschaffter Zufallsabend.`);
    } else {
      if (alt === undefined || n < alt) r.merke({ rekord: { ...rekorde, [level.id]: n } });
      if (alt !== undefined && n < alt) worte.push(`Bisher waren es ${alt}.`);
      else if (alt !== undefined && alt < n) worte.push(`Dein Rekord: ${alt}.`);
    }
    if (p.kaputt) worte.push(p.kaputt === 1 ? "Ein Krug ist dabei zersprungen." : `${p.kaputt} Krüge sind dabei zersprungen.`);
    const weiter = { text: ort.letztes ? "Zur Übersicht" : "Weiter", tu: () => melde.weiter?.() };
    r.ende({
      titel: `${p.ziel} Krüge sind genau voll`, text: worte.join(" "), fest: true,
      knoepfe: level.zufall ? [weiter, { text: "Neue Lage", tu: neueLage, haupt: true }]
        : [{ text: "Noch einmal", tu: () => beginne() }, { ...weiter, haupt: true }],
    });
  }
  async function verloren(meine) {
    $("blatt").classList.remove("giesst");
    r.karteZu();
    szene.trist();
    klang.schade();
    melde.versuch?.();
    await szene.w.warte(0.6);
    if (meine !== nr) return;
    r.ende({
      titel: `${p.voll} von ${p.ziel} Krügen voll`, text: warum(p).join(" "), fest: true,
      knoepfe: [...(level.zufall ? [{ text: "Neue Lage", tu: neueLage }] : []), { text: "Noch einmal", tu: () => beginne(), haupt: true }],
    });
  }
  function neueLage() {
    abend = R.zufallsabend(neueSaat(), abend.art);
    beginne();
  }

  // ---------- Geführter Anfang ----------
  // Am Handy liegt die Karte auf dem Bedienfeld, sonst verdeckt sie Krüge oder Kellen
  r.karteOrt(() => {
    const B = $("blatt").clientWidth, H = $("blatt").clientHeight, q = $("pult").getBoundingClientRect(), o = $("blatt").getBoundingClientRect();
    if (H < 470 && B > H) return { x: q.left - o.left, y: 6, b: q.width };
    if (B < H) {
      $("karte").style.width = q.width + "px"; // erst dann stimmt die Höhe
      return { x: q.left - o.left, y: Math.min(q.top, q.bottom - $("karte").offsetHeight) - o.top, b: q.width };
    }
    return null;
  });
  function fuehrung() {
    if (phase !== "spielt") return;
    const meine = nr, alt = () => meine !== nr, frei = () => alt() || !laeuft;
    if (level.id !== "krug-1" || p.zuege.length) return kurz();
    const erster = () => p.kruege.findIndex((k) => k.inhalt.length), inhalt = () => Math.max(...p.kruege.map(R.fuellung));
    return r.fuehre([
      { text: "In jeden Krug passt genau 1 Liter Saft. Mach 4 Krüge genau voll, bevor die Kellen aufgebraucht sind.", ziel: () => szene.rechteck(1),
        weiter: "Weiter" },
      { text: `In der Kelle ist ${liter(kelleHtml(p.folge[0]))}. Tippe auf einen Krug, dann wird sie hineingegossen.`,
        ziel: () => szene.rechteck("kelle"), fertig: () => alt() || (p.i > 0 && frei()) },
      { text: `Die Kreide schreibt mit. Gieße die nächste Kelle, ${liter(kelleHtml(p.folge[1]))}, in denselben Krug.`,
        ziel: () => szene.rechteck(Math.max(0, erster())), fertig: () => alt() || (p.i > 1 && frei()) },
      {
        get text() {
          return inhalt() === 90
            ? `Jetzt sind ${liter(kelleHtml(R.kelle("3/4")))} drin. Wie viel fehlt bis 1 Liter? Sieh dir die Kelle an und gieße.`
            : `Auf den Krügen steht, was schon drin ist. Überlege, wohin ${liter(kelleHtml(p.folge[2]))} gut passt, und gieße.`;
        },
        ziel: () => szene.rechteck("kelle"), fertig: () => alt() || (p.i > 2 && frei()),
      },
      { text: "Rechts hängen schon die nächsten Kellen. Plane mit ihnen. Kommt zu viel in einen Krug, zerspringt er und der Saft ist weg.",
        ziel: () => szene.rechteck("naechste"), weiter: "Los" },
    ]);
  }
  /** Mitten im Spiel oder in einem anderen Level: nur erinnern */
  const kurz = () => r.fuehre([
    { text: "Tippe auf einen Krug, dann wird die Kelle hineingegossen. Oben am Krug steht, wie viel er fasst.", ziel: () => szene.rechteck("kelle"),
      weiter: "Weiter" },
    { text: "Ein Krug zählt, wenn er genau voll ist. Kommt zu viel hinein, zerspringt er und der Saft ist weg.", ziel: () => szene.rechteck(0),
      weiter: "Weiter" },
    ...(p.mitHaken ? [{
      text: "Am Haken darf eine Kelle warten. Tippe auf den leeren Haken, um sie aufzuhängen, und später auf die Kelle, um sie zu gießen.",
      ziel: () => szene.rechteck("haken"), weiter: "Weiter",
    }] : []),
    { text: "Rechts siehst du, welche Kellen als Nächstes kommen. Oben steht, wie viele noch übrig sind.", ziel: () => szene.rechteck("naechste"),
      weiter: "Weiter" },
  ]);

  // ---------- Finger ----------
  let zug = null;
  function tu(ziel, zeit) {
    if (phase !== "spielt" && !laeuft) return;
    if (laeuft) return void (phase === "verloren" && zeit - zuletzt > 900 && szene.schnittZu());
    if (!ziel || zeit - zuletzt < 350) return;
    if (ziel.art === "krug") (zuletzt = zeit), void giesse(ziel.i);
    else if (ziel.art === "kelle") waehle("kelle");
    else if (p.haken) waehle(quelle === "haken" ? "kelle" : "haken");
    else (zuletzt = zeit), void haenge();
  }
  // Beim Drehen im Ergebnis gilt die festgehaltene Höhe des Bedienfelds nicht mehr
  let breite = 0;
  r.beiMass(() => {
    const b = $("blatt").clientWidth;
    if (b !== breite) $("pult").style.minHeight = "", offen?.();
    breite = b;
  });
  r.hoer($("bild"), "pointerdown", (e) => {
    if (!e.isPrimary || !p) return;
    const t = szene.unter(e), was = t?.art === "kelle" ? "kelle" : t?.art === "haken" && p.haken ? "haken" : null;
    zug = { x: e.clientX, y: e.clientY, was, los: false, id: e.pointerId };
  });
  r.hoer(window, "pointermove", (e) => {
    if (!zug || e.pointerId !== zug.id) {
      if (e.pointerType === "mouse" && e.target === r.wurzel.host && p) $("bild").style.cursor = !laeuft && phase === "spielt" && szene.unter(e)
        ? "pointer" : "";
      return;
    }
    if (!zug.los) {
      if (!zug.was || laeuft || phase !== "spielt" || Math.hypot(e.clientX - zug.x, e.clientY - zug.y) < 10) return;
      zug.los = true;
      quelle = zug.was;
      szene.waehle(quelle);
    }
    const t = szene.unterZug(e), i = t?.art === "krug" ? t.i : -1;
    szene.ziele(i);
    szene.ziehe(zug.was, e, i);
  });
  function fertig(e, abbruch) {
    if (!zug || e.pointerId !== zug.id) return;
    const z = zug;
    zug = null;
    if (!z.los) {
      if (!abbruch && Math.hypot(e.clientX - z.x, e.clientY - z.y) < 24) tu(szene.unter(e), e.timeStamp);
      return;
    }
    szene.ziele(-1);
    const t = abbruch ? null : szene.unterZug(e);
    if (t?.art === "krug" && !laeuft) return (zuletzt = e.timeStamp), void giesse(t.i);
    if (t?.art === "haken" && z.was === "kelle" && !p.haken && p.mitHaken && !laeuft) return (zuletzt = e.timeStamp), void haenge();
    szene.lassLos(z.was);
  }
  r.hoer(window, "pointerup", (e) => fertig(e, false));
  r.hoer(window, "pointercancel", (e) => fertig(e, true));
  r.hoer(window, "keydown", (e) => {
    if (!p || e.repeat || e.metaKey || e.ctrlKey || e.altKey || !$("karte").hidden) return;
    const i = Number(e.key) - 1;
    if (i >= 0 && i < p.kruege.length) tu({ art: "krug", i }, e.timeStamp);
    else if (e.key.toLowerCase() === "h" && p.mitHaken) tu({ art: "haken" }, e.timeStamp);
  });

  // ---------- Prüfungen ----------
  const probe = {
    stand: () => ({
      level: level.id, phase, laeuft, quelle, voll: p.voll, kaputt: p.kaputt, ziel: p.ziel, i: p.i, rest: R.rest(p), haken: p.haken?.text ?? null,
        dran: R.dran(p)?.text ?? null,
      kruege: p.kruege.map((k) => k.inhalt.map((x) => x.text).join("+")), satz: $("satz").textContent, fuehrt: r.fuehrt(), ende: !$("ende").hidden,
    }),
    raffer: (x) => szene.w.raffer(x),
    punkt: (was) => szene.punkt(was),
    /** Bild einer Figur groß: "baerin" oder "dachs" */
    nah(wer, laune) {
      const f = szene[wer], q = f.g.position, s = f.g.scale.x;
      if (laune) f.laune(laune, 99);
      szene.w.zeige({ min: [q.x - 1.9, q.y, q.z], max: [q.x + 1.9, q.y + f.hoehe * s, q.z], richtung: [0, 0.1, 1] });
    },
    zug: () => R.plane(p, { breite: 200 }).zuege[0],
    /** ein Zug über dieselben Wege wie das Kind */
    async spiele(z) {
      if (z.haken) return haenge();
      if (z.vomHaken !== (quelle === "haken")) waehle(z.vomHaken ? "haken" : "kelle");
      await giesse(z.krug);
    },
    /** tut, was Tippstufe 3 rät */
    async schritt() {
      const { zug: z } = rat(p);
      if (z) await probe.spiele(z);
    },
    async loese(schritte = 99) {
      const meine = nr;
      while (phase === "spielt" && meine === nr && schritte-- > 0) await probe.spiele(R.plane(p, { breite: 200 }).zuege[0]);
      return phase;
    },
  };
  return { starte, beende: () => void nr++, probe };
}
