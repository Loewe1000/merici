// Ablauf und Bedienung: Platz antippen, Frieda fliegt hin, rechtzeitig zurück zur Höhle.
import { formel, mit, zahl } from "../../spielwerk/satz.js";
import { neueSaat } from "../../spielwerk/zufall.js";
import { KAPITEL } from "./level.js";
import { HAKEN, baueKraft, terme } from "./kraft.js";
import {
  HOEHLE, abend, aussicht, baueKarte, beginn, bestes, falterZurueck, fliege, heimwege, nachbarn, restDerNacht, wendepunkt, wo, zufallsLevel,
} from "./regeln.js";
import { rat } from "./tipps.js";

const FALTER =
  '<svg class="falter" viewBox="0 0 24 24" aria-hidden="true">' +
  '<path d="M12 10C10 5 5 3 2 5c0 5 3 8 9 8-4 0-6 2-5 5 3 2 5 0 6-4 1 4 3 6 6 4 1-3-1-5-5-5 6 0 9-3 9-8-3-2-8 0-10 5z"/></svg>';
/** Längen und Rechnungen in Fließtexten in der Schrift der Schilder, Anzahlen wie „5 Falter“ nicht */
const setze = (t) => t.replace(/\d+(,\d+)?( k?m\b)?( [+−=] \d+(,\d+)?( k?m\b)?)*/g,
  (x) => (/\D/.test(x) ? formel(x.replace(/ (k?m)\b/g, "\u202f$1")) : x));
const km = (d) => formel(mit(d / 100, "km")),
  gross = (t) => t[0].toUpperCase() + t.slice(1),
  /** so weit kommt sie, bevor ihr die Augen zufallen */
  teilDesWegs = (f) => Math.max(0.12, Math.min(0.9, f.vorher / f.d)),
  stueck = (n) => (n === 1 ? "1 Falter" : `${n} Falter`),
  sind = (n) => (n === 1 ? "ist" : "sind"),
  NAECHTE = ["", "einer Nacht", "zwei Nächten", "drei Nächten"];
/** Kraft minus alle Strecken: 3 − 0,4 − 0,8 + 0,5 = 1,9 km übrig */
const rechnung = (kraft, flug, rest) =>
  `<p class="rechnung mathe">${terme(kraft, flug)} <span><i>=</i>${mit(rest / 100, "km")}<small>übrig</small></span></p>`;

export function baueSpiel(r, b, w) {
  const kraft = baueKraft(r, w);
  let level = null,
    ort = {},
    saat = 0,
    karte = null,
    st = null,
    vorNacht = null, // Stand am Abend, für „noch einmal“
    phase = "weg", // wahl, fliegt, morgen, ende
    lauf = 0,
    versuche = 0,
    erklaerung = 0,
    gemeldet = false,
    beerenOffen = false, // Frieda ist unterwegs zu Beeren, die im Fahrtenbuch noch fehlen
    best = null,
    tipp = null, // offene Tippstufe 2 oder 3: { ort }
    probe = null; // eigene Partie, solange die Erklärung auf der ersten Karte läuft

  const beerenDazu = () => {
    if (beerenOffen) kraft.beeren(st);
    beerenOffen = false;
  };
  const nochDa = (m) => m === lauf,
    melde = (was) => !probe && r.melde[was]?.(), // in der Erklärung zählt nichts
    aufgabe = () =>
      level.zufall
        ? `Bring ${karte.naechte > 1 ? `in ${NAECHTE[karte.naechte]} ` : ""}mindestens ${karte.ziel} Falter heim. ` +
          `Frieda hat ${karte.naechte > 1 ? "jede Nacht " : ""}Kraft für ${km(karte.kraft)}.`
        : setze(level.text),
    bestwert = () => (best ??= bestes(karte, beginn(karte), karte.naechte).falter);

  // ---------- Anzeige
  function zeigeZaehler(daheim = st.daheim) {
    r.zaehler(`${FALTER}<span>${daheim} von ${karte.ziel}<span class="lang"> daheim</span></span>`);
  }
  const beutelSatz = (n = st.beutel) =>
    (karte.naechte > 1 ? `Nacht ${st.nacht} von ${karte.naechte}. ` : "") + (n ? `Im Beutel ${sind(n)} ${stueck(n)}.` : "Der Beutel ist leer.");
  function zeigeWahl() {
    const nb = phase === "wahl" ? nachbarn(karte, st.ort) : [];
    b.erreichbar(nb.map((x) => ({ ort: x.ort, weg: x.weg, name: `${wo(karte.orte[x.ort].platz, "zu")}, ${zahl(x.d / 100)} km` })));
  }
  /** Müdigkeit und Morgenrot nur grob, damit man den Rest nicht ablesen kann */
  function stimmung(dauer = 0) {
    const weg = st.flug.reduce((s, f) => s + f.d, 0) / karte.kraft;
    b.muede(Math.min(1, Math.floor((1 - st.rest / karte.kraft) * 4) / 3));
    void b.himmel(Math.min(0.75, weg * 0.6), dauer);
  }
  function stelleHin() {
    const schlaeft = st.phase === "schlaeft",
      f = st.flug.at(-1);
    b.stelle({ falter: schlaeft ? falterZurueck(karte, vorNacht) : st.falter, beeren: st.beeren, flug: st.flug, ort: st.ort, beutel: st.beutel });
    stimmung();
    if (schlaeft) b.liege(f.weg, f.von, teilDesWegs(f));
    zeigeZaehler();
    zeigeWahl();
  }
  const baueWelt = () => {
    // Am Handy fällt „km“ weg, wenn kein Schild in Metern dabei ist (spiel.css)
    const schild = (d) => `${zahl(d / 100)}<span class="km">\u202fkm</span>`;
    r.$("blatt").classList.toggle("gemischt", karte.wege.some((x) => x.meter));
    karte.wege.forEach((x) => (x.text = x.meter ? mit(x.d * 10, "m") : schild(x.d)));
    karte.orte.forEach((o) => o.beere && (o.text = `+${schild(o.beere)}`));
    b.baue(karte, level.zufall ? saat : level.id.charCodeAt(7));
  };
  b.beiUmbau(() => {
    // Gerät gedreht: Karte neu legen, ein laufender Flug gilt als beendet
    if (phase === "weg") return;
    lauf++;
    w.stopp();
    baueWelt();
    stelleHin();
    kraft.zeige(st);
    beerenDazu();
    if (phase === "fliegt") phase = "wahl";
    if (st.phase !== "unterwegs" && phase === "wahl") return void (st.phase === "daheim" ? morgens() : eingeschlafen());
    zeigeWahl();
  });

  // ---------- Partie
  function beginne(neu = saat) {
    saat = neu;
    lauf++;
    w.stopp();
    const l = level.zufall ? { ...zufallsLevel(saat), anzeige: level.anzeige } : level;
    phase = "weg"; // bis die neue Karte steht, darf nichts die alte mit dem neuen Stand mischen
    karte = baueKarte(l);
    vorNacht = st = beginn(karte);
    best = null;
    gemeldet = false;
    kraft.art(l.anzeige, karte.kraft, (i) => karte.orte[i].platz, (weg) => b.dran(weg));
    r.ende(null);
    phase = "wahl";
    baueWelt();
    nacht(st);
    r.titel(level.name, ort.nummer);
  }
  function vonVorn() {
    gemeldet = false;
    nacht(beginn(karte));
  }
  /** Abend: Stand hinstellen, Aufgabe zeigen */
  function nacht(stand) {
    lauf++;
    w.stopp();
    vorNacht = stand;
    st = stand;
    phase = "wahl";
    r.ende(null);
    beerenOffen = false;
    kraft.nacht(st);
    stelleHin();
    r.satz(st.nacht === 1 ? aufgabe()
      : `Nacht ${st.nacht}: Noch ${stueck(Math.max(0, karte.ziel - st.daheim))} bis zum Ziel. Frieda hat wieder volle Kraft.`);
  }

  async function flieg(ziel) {
    if (phase !== "wahl" || ziel === st.ort) return;
    const nb = nachbarn(karte, st.ort).find((x) => x.ort === ziel);
    if (!nb) {
      r.satz(`Von hier führt kein Weg direkt ${wo(karte.orte[ziel].platz, "zu")}.`, true);
      return;
    }
    const m = lauf,
      alt = st,
      n = fliege(karte, st, ziel),
      f = n.flug.at(-1),
      schlaeft = n.phase === "schlaeft",
      dauer = 0.45 + Math.min(1.2, nb.d / 100) * 0.55;
    phase = "fliegt";
    st = n;
    tippErledigt();
    zeigeWahl();
    r.klang.wusch();
    for (let i = 0; i < 4; i++) r.klang.rausch({ dauer: 0.09, staerke: 0.05, von: 700, bis: 300, nach: 0.1 + i * dauer * 0.22 });
    kraft.flug(alt, n, dauer);
    beerenOffen = !!f.plus && !schlaeft && ziel !== HOEHLE;
    const weg = n.flug.reduce((s, x) => s + x.d, 0) / karte.kraft;
    void b.himmel(Math.min(0.75, weg * 0.6), dauer);
    await b.flieg(nb.weg, alt.ort, { teil: schlaeft ? teilDesWegs(f) : 1, dauer: schlaeft ? dauer * 0.9 : dauer });
    if (!nochDa(m)) return;
    if (schlaeft) return schlafe(m, alt);
    b.muede(Math.min(1, Math.floor((1 - st.rest / karte.kraft) * 4) / 3));
    if (ziel === HOEHLE) return heim(m, alt);
    if (f.fang) {
      await b.fange(ziel, alt.beutel, (x) => (r.klang.fang(x - 1), r.satz(beutelSatz(x))));
    } else if (f.plus) {
      r.klang.platsch();
      await b.nasche(ziel);
      if (!nochDa(m)) return;
      beerenDazu();
      r.satz(`Die Beeren geben ${km(f.plus)} Kraft dazu. ${st.beutel ? `Im Beutel ${sind(st.beutel)} ${stueck(st.beutel)}.` : ""}`);
    }
    if (!nochDa(m)) return;
    phase = "wahl";
    zeigeWahl();
  }

  async function heim(m, alt) {
    const n = st.gebracht;
    r.klang.glocke(660);
    if (n) await b.fuettere(n, (x) => (r.klang.fang(alt.daheim + x - 1), zeigeZaehler(alt.daheim + x)));
    if (nochDa(m)) morgens();
  }
  const uebrig = () => rechnung(karte.kraft, st.flug, st.rest);
  const falschAufZettel = (z) =>
    `Auf dem Zettel stand nach ` +
    `${z.was === "beeren" ? "den Beeren" : `dem Flug ${wo(karte.orte[z.ort].platz, "zu")}`} ${km(z.stand)}, es waren ${km(z.war)}.`;
  /** Stufe 3: Der Zettel wird erst am Morgen verglichen */
  function zettelSatz() {
    const u = kraft.urteil();
    if (!u) return "";
    if (u.falsch) return `<p>${falschAufZettel(u.falsch)}</p>`;
    if (u.leer === u.alle) return "<p>Dein Zettel ist leer geblieben.</p>";
    if (u.leer) return `<p>Dein Zettel stimmt, ${u.leer === 1 ? "ein Feld ist leer" : `${u.leer} Felder sind leer`}.</p>`;
    return `<p class="gut">${HAKEN}Auf deinem Zettel stimmt jede Zahl.</p>`;
  }
  /** Zurück in der Höhle: nächste Nacht oder Ergebnis. still: Ergebnis nur wieder zeigen, es ist schon gemeldet */
  function morgens(still = false) {
    if (probe) return zurueck();
    const letzte = st.nacht >= karte.naechte,
      genug = st.daheim >= karte.ziel;
    phase = "morgen";
    zeigeZaehler();
    if (!letzte) {
      const folgt = abend(karte, st),
        drin = st.daheim + bestes(karte, folgt, karte.naechte - st.nacht).falter;
      if (drin < karte.ziel) return verfehlt(`Mehr als ${drin} werden es bis zum Schluss nicht mehr. Das Ziel ist ${karte.ziel}.`, still);
      return r.ende({
        titel: st.gebracht ? `Nacht ${st.nacht}: ${stueck(st.gebracht)} geholt` : `Nacht ${st.nacht}: kein Falter`,
        text: uebrig() + zettelSatz(),
        fest: true,
        knoepfe: [{ text: "Nächste Nacht", haupt: true, tu: () => nacht(folgt) }],
      });
    }
    if (!genug) {
      const offen = karte.ziel - st.daheim,
        rest = st.rest >= 40 ? `, und ${km(st.rest)} Kraft blieben ungenutzt` : "";
      return verfehlt(`Es ${offen === 1 ? "fehlt" : "fehlen"} ${stueck(offen)}${rest}.`, still);
    }
    phase = "ende";
    let rekord = r.lies()[level.id] ?? 0;
    if (!still) {
      r.klang.jubel();
      b.jubel();
      if (!gemeldet) melde("geschafft");
      gemeldet = true;
      rekord = level.zufall ? rekord + 1 : Math.max(rekord, st.daheim);
      r.merke({ [level.id]: rekord });
    }
    r.ende({
      titel: `${stueck(st.daheim)} sind daheim`,
      text:
        uebrig() +
        `<p>${st.daheim >= bestwert() ? "Mehr geht auf dieser Karte nicht." : `Bestwert dieser Karte: ${stueck(bestwert())}.`}${
          level.zufall ? ` Geschaffte Karten: ${rekord}.` : ""
        }</p>` +
        zettelSatz(),
      fest: true,
      knoepfe: [
        { text: "Noch einmal", tu: vonVorn },
        level.zufall
          ? { text: "Neue Karte", haupt: true, tu: () => (tippsAb(1), beginne(neueSaat())) }
          : { text: ort.letztes ? "Zur Übersicht" : "Weiter", haupt: true, tu: () => r.melde.weiter?.() },
      ],
    });
  }
  /** Knopf nach einem Fehlversuch: nur die Nacht wiederholen, wenn das Ziel dann noch zu schaffen ist */
  function nochmal() {
    const ganz = karte.naechte === 1 || vorNacht.nacht === 1,
      geht = !ganz && vorNacht.daheim + bestes(karte, vorNacht, karte.naechte - vorNacht.nacht + 1).falter >= karte.ziel,
      vor = vorNacht;
    return geht
      ? [
          { text: "Von vorn", tu: vonVorn },
          { text: `Nacht ${vor.nacht} noch einmal`, haupt: true, tu: () => nacht(vor) },
        ]
      : [{ text: "Noch einmal", haupt: true, tu: vonVorn }];
  }
  function verfehlt(grund, still) {
    phase = "ende";
    if (!still) {
      versuche++;
      melde("versuch");
      r.klang.schade();
    }
    r.ende({ titel: `${stueck(st.daheim)} ${sind(st.daheim)} daheim`, text: `${uebrig()}<p>${grund}</p>${zettelSatz()}`, fest: true,
      knoepfe: nochmal() });
  }

  async function schlafe(m) {
    r.satz("Frieda fallen die Augen zu.", true);
    r.klang.ton(330, { dauer: 0.7, bis: 130, art: "triangle", staerke: 0.16 });
    await b.schlafe();
    if (!nochDa(m)) return;
    r.klang.rausch({ dauer: 0.7, staerke: 0.1, von: 160, bis: 320, art: "lowpass" });
    if (st.verloren) {
      for (let i = 0; i < Math.min(5, st.verloren); i++)
        r.klang.ton(1100 + i * 90, { dauer: 0.1, staerke: 0.05, nach: 0.15 + i * 0.12, art: "triangle" });
      await b.flucht(falterZurueck(karte, vorNacht));
    }
    if (nochDa(m)) eingeschlafen();
  }
  /** höchstens zwei Aussagen: was fehlte und die eine Ursache */
  function eingeschlafen(still = false) {
    if (probe) return zurueck();
    phase = "ende";
    if (!still) {
      versuche++;
      melde("versuch");
    }
    const f = st.flug.at(-1);
    r.ende({
      titel: st.verloren ? "Eingeschlafen, der Fang ist weg" : "Eingeschlafen",
      text:
        rechnung(karte.kraft, st.flug.slice(0, -1), f.vorher) +
        `<p>${gross(wo(karte.orte[f.nach].platz, "zu"))} sind es ${km(f.d)}, es fehlten ${km(st.fehlt)}.</p><p>${ursache()}</p>`,
      fest: true,
      knoepfe: nochmal(),
    });
  }
  function ursache() {
    const { gut, schlecht } = wendepunkt(karte, vorNacht)(st.flug),
      z = kraft.urteil()?.falsch;
    if (z && z.stand > z.war) return falschAufZettel(z); // hielt den Rest für größer, als er war
    if (schlecht.phase === "unterwegs")
      return `Schon ${wo(karte.orte[schlecht.ort].platz)} war es zu spät: ${km(schlecht.rest)} übrig, ` +
        `heim mindestens ${km(heimwege(karte)[schlecht.ort])}.`;
    return `${gross(wo(karte.orte[gut.ort].platz, "von"))} aus hätte es bis zur Höhle noch gereicht.`;
  }

  // ---------- Einführung: immer auf der ersten Karte
  async function erklaere() {
    const erstes = KAPITEL[0].level[0],
      eigen = !probe && level.id === erstes.id && st.nacht === 1 && !st.flug.length;
    beerenDazu();
    if (!eigen && !probe) probe = { level, ort, saat, st, vorNacht, gemeldet, kraft: kraft.sichere(),
      fertig: phase === "ende" || phase === "morgen" };
    if (!eigen) level = erstes;
    beginne(1);
    if (!eigen) r.titel(level.name);
    const m = ++erklaerung;
    await r.fuehre([
      {
        text: `Das ist Frieda. Sie hat Kraft für ${km(karte.kraft)}. An jedem Weg steht, wie viele Kilometer er lang ist.`,
        ziel: () => r.$("kraft"),
        weiter: "Weiter",
      },
      {
        text: "Hol den Falter bei der Laterne. Tippe auf den Platz.",
        ziel: () => (phase === "wahl" ? b.flaeche(1) : null),
        fertig: () => st.ort !== HOEHLE && phase === "wahl",
      },
      {
        text: "Wer unterwegs keine Kraft mehr hat, schläft ein und verliert den Fang. Rechne den Heimweg mit.",
        ziel: () => r.$("kraft"),
        weiter: "Weiter",
      },
      {
        text: `Hol weitere Falter und flieg dann zurück zur Höhle. Mindestens ${karte.ziel} sollen es werden.`,
        ziel: () => b.flaeche(HOEHLE),
        weiter: "Los geht es",
      },
    ]);
    if (m === erklaerung) zurueck();
  }
  /** nach der Erklärung zurück in die eigene Partie */
  function zurueck() {
    const p = probe;
    probe = null;
    if (!p) return;
    r.karteZu();
    ({ level, ort } = p);
    beginne(p.saat);
    nacht(p.vorNacht);
    gemeldet = p.gemeldet;
    if (!p.st.flug.length) return;
    st = p.st;
    kraft.lade(p.kraft);
    stelleHin();
    kraft.zeige(st);
    r.satz(beutelSatz());
    if (st.phase === "daheim") morgens(p.fertig);
    else if (st.phase === "schlaeft") eingeschlafen(p.fertig);
  }

  // ---------- Finger
  r.hoer(r.$("schilder"), "click", (e) => {
    const k = e.target.closest(".ort"),
      s = e.target.closest(".schild.nah");
    if (k) return void flieg(+k.dataset.ort);
    if (!s || phase !== "wahl") return;
    const x = karte.wege[+s.dataset.weg];
    if (x) void flieg(x.von === st.ort ? x.nach : x.von);
  });

  /** Stand, um den es in den Tipps geht: die laufende Nacht, am Morgen die nächste, nach einem Fehlversuch die, die man wiederholt */
  function tippStand() {
    if (st.phase === "unterwegs") return st;
    if (st.phase === "daheim" && st.nacht < karte.naechte) return abend(karte, st);
    return (aussicht(karte, vorNacht)?.falter ?? 0) >= karte.ziel ? vorNacht : beginn(karte);
  }
  let tippWeiter = false; // Stufe 2 oder 3 war offen: Nach dem nächsten Flug beginnt es wieder mit dem Blick auf die Lage
  const stufe = (n) => ({
    text() {
      const t = rat(karte, tippStand(), n);
      tipp = { ort: t.ort };
      tippWeiter = true;
      return setze(t.text);
    },
    ziel: () => (tipp?.ort === undefined || phase === "fliegt" ? null : b.flaeche(tipp.ort)),
    zu: () => (tipp = null),
  });
  /** Der Rahmen zählt die Stufen nur neu, wenn sich die Liste ändert, darum kommt erst eine leere */
  function tippsAb(ab) {
    tippWeiter = false;
    r.hilfe({});
    hilfe(ab);
  }
  /** Frieda fliegt los: Ein Tipp zu dieser Lage ist erledigt */
  function tippErledigt() {
    if (tipp) r.karteZu();
    if (tippWeiter) tippsAb(2);
  }
  function hilfe(ab = 1) {
    r.hilfe({
      tipp: [setze(level.tipp), stufe(2), stufe(3)].slice(ab - 1),
      erklaerung: () => void erklaere(),
      mehr: [{ text: "Von vorn", tu: () => (r.karteZu(), probe ? zurueck()
        : ((st.flug.length || st.nacht > 1) && phase !== "ende" && melde("versuch"), vonVorn())) }],
    });
  }
  /** Am Handy liegt die Karte über dem Bedienfeld, nicht über der Landkarte */
  r.karteOrt((breite) => {
    const B = r.$("blatt").clientWidth,
      H = r.$("blatt").clientHeight,
      p = r.$("pult"),
      q = r.frei();
    if (H < 500 && B > H) return { x: p.offsetLeft, y: p.offsetTop, b: p.offsetWidth };
    if (B < H) {
      const karte = r.$("karte"),
        unten = p.offsetTop + p.offsetHeight;
      karte.style.width = p.offsetWidth + "px"; // h gilt für die schmalere Karte
      const hoehe = karte.offsetHeight,
        y = r.$("blatt").dataset.anzeige === "rest" ? unten - hoehe : p.offsetTop + Math.max(0, (p.offsetHeight - hoehe) / 2);
      return { x: p.offsetLeft, y: Math.max(q.y, y), b: p.offsetWidth };
    }
    return r.fuehrt() ? { x: (B - breite) / 2 + B * 0.095, y: q.y + 4 } : null; // auf der ersten Karte zwischen Laterne und Zelt
  });

  const spiel = {
    starte(l, o = {}) {
      lauf++;
      w.stopp();
      probe = null;
      r.karteZu();
      level = l;
      ort = o;
      versuche = 0;
      tippsAb(1);
      beginne(l.zufall ? neueSaat() : 1);
      if (o.erklaeren) void erklaere();
      else if (l.neu && !r.lies()["neu-" + l.id]) (r.merke({ ["neu-" + l.id]: 1 }), void r.karte(l.neu, { knopf: "Alles klar" }));
    },
    beende() {
      lauf++;
      phase = "weg";
      kraft.beende();
      b.beende();
    },
    // Nur für Prüfungen im Browser
    probe: {
      stand: () => ({
        level: level?.id, phase, ort: st.ort, rest: st.rest, beutel: st.beutel, daheim: st.daheim, nacht: st.nacht, ziel: karte.ziel,
        naechte: karte.naechte, fluege: st.flug.length, versuche, saat, hoch: b.hoch(), zettel: kraft.inhalt(),
      }),
      raffer: (x) => w.raffer(x),
      zeichnet: () => ({ ...w.renderer.info.render, ...w.renderer.info.memory }),
      karte: () => karte,
      flaeche: (i) => b.flaeche(i),
      kaesten: () => b.kaesten(),
      wegmass: () => b.wegmass(),
      nah: (n) => b.nah(n),
      friedaFrei: () => b.verdeckt(),
      ganz: () => b.ganz(),
      saat: (s) => beginne(s),
      flieg,
      /** eine Nacht nach einer Liste von Orten */
      async runde(orte) {
        for (const o of orte) {
          await flieg(o);
          if (phase === "ende" || phase === "morgen") return;
        }
      },
      async loese() {
        for (;;) {
          const runde = bestes(karte, st, karte.naechte - st.nacht + 1).runden[0] ?? restDerNacht(karte, st).weg;
          await spiel.probe.runde(runde);
          if (phase !== "morgen") return;
          nacht(abend(karte, st));
        }
      },
    },
  };
  return spiel;
}
