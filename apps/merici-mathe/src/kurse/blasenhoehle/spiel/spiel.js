// Ablauf und Bedienung: Zähler einstellen, zielen, loslassen, Folgen zeigen, Ergebnis.
import { formel } from "../../spielwerk/satz.js";
import { neueSaat } from "../../spielwerk/zufall.js";
import { THEMEN } from "./level.js";
import * as R from "./regeln.js";
import { baueRad } from "./rad.js";
import { kugelText, satz, tipp, zahl } from "./tipps.js";

const TAUSCH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h14l-4-4M20 16H6l4 4"/></svg>';
const leerForm = (k) => (typeof k === "number" ? "□/" + k : { z: "0,□", h: "0,□□", p: "□□%", d: "□,□" }[k]);
/** Brüche in Leveltexten (reiner Text) setzen */
const gesetzt = (text) => text.replace(/\d+\/\d+/g, zahl);
const viele = (n, eins, mehr) => `${n} ${n === 1 ? eins : mehr}`;

export function baueSpiel(r, sz) {
  const { $ } = r,
    { w } = sz;
  let level = null,
    lage = null,
    p = null,
    erst = {},
    raeder = [],
    phase = "aus",
    lauf = 0,
    winkel = 0,
    zielt = false,
    dran = 0,
    fertig = false,
    fuehrt = false,
    hinweis = null, // offener Tipp der Stufe 2 oder 3 (tipps.js)
    probeschuss = false, // Einführung: ein Fehlschuss zählt nicht
    daneben = null, // Zahl des letzten Probeschusses, wenn er nichts traf
    gestellt = new Map(), // Kugel → zuletzt eingestellte Ziffern
    statistik = null;

  // ---------- Bedienfeld ----------
  $("feld").innerHTML = `<div id="kugel"></div><button id="tausch" class="taste" type="button"></button>`;
  r.hoer($("tausch"), "click", () => {
    if (phase !== "zielen" || p.jetzt === p.danach) return;
    r.klang.klack();
    R.tausche(p);
    neueKugel();
    tippNachTausch();
  });
  const eingabe = () => {
    const x = raeder.map((d) => d.wert());
    return x.some((q) => q === null) ? null : x.reduce((a, q) => a * 10 + q, 0);
  };
  /** Zahl der Kugel mit den Lücken, die noch leer sind */
  const stand = () => {
    const z = eingabe();
    if (z !== null && z > 0) return R.formVon(p.jetzt, z);
    const x = raeder.map((d) => d.wert() ?? "□");
    return leerForm(p.jetzt).replace(/□/g, () => x.shift());
  };
  function neueKugel() {
    const k = p.jetzt,
      el = $("kugel"),
      ziffern = (von, bis) => Array.from({ length: bis - von + 1 }, (_, i) => von + i),
      alt = gestellt.get(k) ?? [],
      bei = () => {
        gestellt.set(
          k,
          raeder.map((d) => d.wert()),
        );
        sz.ladeText(stand());
        schilderWeg();
        zeigeBahn();
      };
    el.innerHTML = "";
    el.className = typeof k === "number" ? "" : "dezimal";
    if (typeof k === "number") {
      raeder = [baueRad(r, { werte: ziffern(1, R.hoechstens(k, p.bis)), quer: true, name: "Zähler", start: alt[0], bei })];
      el.append(raeder[0].el);
      el.insertAdjacentHTML("beforeend", `<span class="strich"></span><span>${k}</span>`);
    } else {
      let nr = 0;
      const rad = (name, von, bis) => baueRad(r, { werte: ziffern(von, bis), name, start: alt[nr++], bei });
      raeder = {
        z: () => [rad("Zehntel", 1, 9)],
        h: () => [rad("Zehntel", 0, 9), rad("Hundertstel", 0, 9)],
        p: () => [rad("Zehner", 0, 9), rad("Einer", 0, 9)],
        d: () => [rad("Einer", 0, 2), rad("Zehntel", 0, 9)],
      }[k]();
      const teile = leerForm(k).split(/(□)/).filter(Boolean);
      let i = 0;
      for (const t of teile) {
        if (t === "□") el.append(raeder[i++].el);
        else el.insertAdjacentHTML("beforeend", `<span>${t.replace("%", "\u202f%")}</span>`);
      }
    }
    for (const d of raeder) d.male();
    const t = $("tausch");
    t.innerHTML = `<span class="kopfzeile">${TAUSCH}Danach</span><span class="mathe"><span class="eng">${kugelText(p.danach)}</span></span>`;
    t.setAttribute("aria-label", "Tauschen, danach kommt " + leerForm(p.danach));
    t.disabled = p.jetzt === p.danach;
    sz.lade(stand());
    zeigeBahn();
  }
  r.beiMass(() => raeder.forEach((d) => d.male()));
  function zaehle() {
    const n = p.schuesse - p.verschossen;
    r.zaehler(`<i></i><span><span class="lang">Noch </span>${n}<span class="lang"> ${n === 1 ? "Schuss" : "Schüsse"}</span></span>`);
  }
  const sage = (html, meldung) => r.satz(`<span>${html}</span>`, meldung);

  // ---------- Schilder ----------
  let schilder = [],
    schildSeit = 0;
  /** Schild an der Stelle `ort` oder darunter, wo es keine hängende Zahl verdeckt */
  function schildAn(html, ort, art = "", dauer = 2.6) {
    const e = document.createElement("div"),
      m = sz.mass();
    e.className = "schild " + art;
    e.innerHTML = html;
    $("schilder").append(e);
    const f = r.frei(),
      b = e.offsetWidth / 2 + 6,
      h = e.offsetHeight / 2,
      x = Math.max(f.x + b, Math.min(f.x + f.b - b, sz.schirm(ort).x)),
      blasen = p.feld.flatMap((q, i) => (q ? [sz.schirm(R.ort(i))] : [])),
      tief = sz.schirm({ x: 0, y: sz.kanone().y + 0.75 }).y - h;
    let y = Math.max(f.y + h, sz.schirm(ort).y);
    while (y < tief && blasen.some((q) => Math.abs(q.x - x) < b + m * 0.42 && Math.abs(q.y - y) < h + m * 0.46)) y += 4;
    Object.assign(e.style, { left: x + "px", top: Math.min(y, tief) + "px" });
    schilder.push(e);
    schildSeit = performance.now();
    const meine = lauf;
    void w.warte(dauer).then(() => {
      if (meine !== lauf || !schilder.includes(e)) return;
      schilder = schilder.filter((q) => q !== e);
      e.classList.add("weg");
      setTimeout(() => e.remove(), 400);
      zeigeBahn();
    });
  }
  const mitte = (plaetze) => {
    const o = plaetze.map(R.ort),
      m = (a) => o.reduce((x, q) => x + q[a], 0) / o.length;
    return { x: m("x"), y: m("y") };
  };
  const schilderWeg = () => {
    schilder.forEach((e) => e.remove());
    schilder = [];
  };

  // ---------- Zielen ----------
  function zeigeBahn() {
    sz.ziele(winkel);
    if (phase !== "zielen" || (!zielt && schilder.length)) return sz.linie(null);
    sz.linie(R.bahn(p.feld, p.reihen, winkel), !zielt);
  }
  /** Winkel zum Zeiger, null = unterhalb der Kanone (Abbruch) */
  function winkelZu(e) {
    const q = w.aufEbene(e, 0, [0, 0, 1]),
      k = sz.kanone();
    if (!q || q.y < k.y + 0.45) return null;
    return Math.max(-R.SCHRAEG, Math.min(R.SCHRAEG, Math.atan2(q.x - k.x, q.y - k.y)));
  }
  r.hoer($("bild"), "pointerdown", (e) => {
    if (phase !== "zielen" || zielt || (e.button ?? 0) > 0) return;
    zielt = true;
    dran = e.pointerId;
    schilderWeg();
    $("bild").setPointerCapture(e.pointerId);
    const a = winkelZu(e);
    if (a !== null) winkel = a;
    zeigeBahn();
  });
  r.hoer($("bild"), "pointermove", (e) => {
    if (phase !== "zielen" || (zielt && e.pointerId !== dran) || (!zielt && e.pointerType !== "mouse")) return;
    const a = winkelZu(e);
    if (a === null) return zielt && sz.linie(null);
    winkel = a;
    if (!zielt && performance.now() - schildSeit > 1200) schilderWeg();
    zeigeBahn();
  });
  r.hoer($("bild"), "pointerup", (e) => {
    if (!zielt || e.pointerId !== dran) return;
    zielt = false;
    const a = winkelZu(e);
    if (a === null || phase !== "zielen") return zeigeBahn();
    winkel = a;
    void schuss();
  });
  r.hoer($("bild"), "pointercancel", () => {
    zielt = false;
    if (p) zeigeBahn();
  });
  r.hoer($("blatt"), "keydown", (e) => {
    if (phase !== "zielen" || e.target.closest?.("button")) return;
    if (e.key === "Enter") return void schuss();
    const s = { a: -0.03, d: 0.03 }[e.key];
    if (s) ((winkel = Math.max(-R.SCHRAEG, Math.min(R.SCHRAEG, winkel + s))), zeigeBahn());
  });

  // ---------- Schuss ----------
  async function schuss() {
    const z = eingabe(),
      meine = lauf;
    if (!z) {
      raeder.forEach((d) => d.wert() === null && d.ruettle());
      zeigeBahn();
      return sage(
        typeof p.jetzt === "number"
          ? "Stell zuerst den Zähler ein."
          : z === 0
            ? "Null hängt nirgends. Stell eine andere Zahl ein."
            : "Stell zuerst alle Ziffern ein.",
        true,
      );
    }
    const b = R.bahn(p.feld, p.reihen, winkel);
    if (b.platz === null) return (zeigeBahn(), sage("So tief ist kein Platz mehr. Ziele auf eine höhere Stelle.", true));
    tippZu();
    phase = "fliegt";
    sz.linie(null);
    schilderWeg();
    const vorher = R.kopie(p),
      zug = R.schiesse(p, z, b.platz),
      grund = R.befund(p, zug, b.an),
      ort = R.ort(b.platz),
      klein = R.gekuerzt(zug.blase.wert),
      form = zug.blase.form,
      kugel = (k) => formel(`<span class="eng">${kugelText(k)}</span>`),
      tausch = zug.ersetzt ? ` ${kugel(zug.ersetzt)} trifft nichts mehr. Dafür kommt ${kugel(p.jetzt)}.` : "";
    const probe = probeschuss && !zug.geplatzt.length;
    if (!probe) zaehle();
    sz.ladeText(form); // das Rad kann noch laufen
    await sz.flieg(b);
    if (meine !== lauf) return;
    if (zug.geplatzt.length) {
      const formen = [...new Set([form, ...zug.geplatzt.map(([q]) => zug.weg[q].form)])],
        n = zug.geplatzt.length,
        m = zug.gestuerzt.length;
      statistik.kette = formen.length > (statistik.kette?.length ?? 1) ? formen : statistik.kette;
      statistik.gross = Math.max(statistik.gross, n + m);
      if (formen.length > 1) schildAn(formen.slice(0, 5).map(satz).join('<span class="op">=</span>'), mitte(zug.geplatzt.map(([q]) => q)), "", 3);
      statistik.zuletzt = n;
      sage((m ? `${n} geplatzt, ${m} abgestürzt.` : `${n} geplatzt.`) + tausch, true);
      if (n + m >= 8)
        void w.warte(0.9).then(() => meine === lauf && schildAn(`${n + m} auf einen Schuss`, { x: 0, y: sz.kanone().y + 2 }, "zahl", 2));
      await sz.platze(zug.geplatzt, zug.gestuerzt);
      if (meine !== lauf) return;
    } else {
      if (grund.art !== "paar") statistik.fremd++;
      sz.verlegen(b.platz);
      const gleich = klein !== form;
      if (gleich) schildAn(`${satz(form)}<span class="op">=</span>${satz(klein)}`, { x: ort.x, y: ort.y - 0.98 });
      const meldung =
        {
          paar: () => "Jetzt hängen zwei gleich große Zahlen zusammen. Ab drei platzen sie.",
          woanders: () =>
            grund.gleich === form
              ? `Daneben hängt ${zahl(grund.nachbar)}. Gleich große Zahlen hängen an einer anderen Stelle.`
              : `${zahl(form)} ist so groß wie ${zahl(grund.gleich)}, hängt aber neben ${zahl(grund.nachbar)}.`,
          decke: () => `${zahl(klein)} hängt jetzt allein an der Decke.`,
          kleiner: () => `${zahl(klein)} ist kleiner als ${zahl(grund.nachbar)}. Darum platzt nichts.`,
          groesser: () => `${zahl(klein)} ist größer als ${zahl(grund.nachbar)}. Darum platzt nichts.`,
        }[grund.art]() + tausch;
      if (!probe) sage(meldung, true);
      if (probe) {
        // noch in der Einführung: die Blase kommt zurück, der Schuss zählt nicht
        daneben = form;
        kartenplatz(); // die Karte weicht auch dieser Blase aus
        await w.warte(1.8);
        if (meine !== lauf) return;
        schilderWeg();
        await sz.hole(b.platz);
        if (meine !== lauf) return;
        p = vorher;
        statistik = leereStatistik();
        phase = "zielen";
        return neueKugel();
      }
      await w.warte(0.15);
      if (meine !== lauf) return;
    }
    tippZu(); // „Gerade fliegt eine Blase“
    const aus = R.vorbei(p);
    if (aus) return void beendePartie(aus);
    phase = "zielen";
    neueKugel();
  }

  // ---------- Ergebnis ----------
  async function beendePartie(aus) {
    const meine = lauf,
      gewonnen = aus === "geraeumt";
    phase = "ende";
    sz.linie(null);
    if (gewonnen && !fertig) ((fertig = true), r.melde.geschafft?.());
    if (!gewonnen) r.melde.versuch?.();
    if (gewonnen) (await w.warte(0.9), meine === lauf && (await sz.feiere()));
    else await w.warte(1.9);
    if (meine !== lauf) return;
    schilderWeg();
    $("pult").style.minHeight = $("pult").offsetHeight + "px"; // die Bühne springt nicht
    const nochmal = { text: "Noch einmal", tu: () => beginne(false) },
      neueHoehle = { text: "Neue Höhle", tu: () => beginne(true) };
    if (gewonnen) {
      const best = R.loese(R.neuePartie(lage), { strahl: 16 })?.length,
        n = p.verschossen,
        rekord = r.lies().absturz ?? 0;
      if (statistik.gross > rekord) r.merke({ absturz: statistik.gross });
      const saetze = [
        `Du hast ${n} von ${p.schuesse} Schüssen gebraucht` + (best ? `, der Computer ${best === n ? "auch " : ""}${best}.` : "."),
        `Bester Schuss: ${statistik.gross} Blasen auf einmal` + (rekord && statistik.gross > rekord ? ", dein Rekord." : "."),
      ];
      if (statistik.kette) saetze.push(formel(statistik.kette.slice(0, 5).map(satz).join('<span class="op">=</span>')));
      r.ende({
        titel: "Die Höhle ist leer",
        text: saetze.map((s) => `<p>${s}</p>`).join(""),
        knoepfe: level.zufall
          ? [nochmal, { ...neueHoehle, haupt: true }]
          : [nochmal, { text: ort.letztes ? "Zur Übersicht" : "Weiter", haupt: true, tu: () => r.melde.weiter?.() }],
      });
    } else {
      const n = R.haengend(p),
        f = statistik.fremd,
        grund = f ? `${f === 1 ? "Einer passte" : f + "\u00a0passten"} zu keiner Nachbarzahl.` : "Suche Stellen, an denen mehr auf einmal abstürzt.";
      r.ende({
        titel: `Es ${n === 1 ? "hängt" : "hängen"} noch ${viele(n, "Blase", "Blasen")}`,
        text: `<p>${aus === "voll" ? "Die Blasen hängen bis vor die Kanone." : `Alle ${p.schuesse} Schüsse sind verbraucht.`} ${grund}</p>`,
        knoepfe: level.zufall ? [neueHoehle, { ...nochmal, haupt: true }] : [{ ...nochmal, haupt: true }],
      });
    }
  }

  // ---------- Tipps ----------
  /** Tipp zum jetzigen Stand. Die gemeinten Blasen sind umrandet, solange die Karte offen ist */
  const stufe = (nr) => ({
    text() {
      kartenplatz();
      hinweis = phase === "zielen" ? { ...tipp(p, nr), stufe: nr } : { art: "warte", text: wartet() };
      sz.markiere(hinweis.plaetze ?? [], nr === 3 ? hinweis.luecke : null);
      return hinweis.text;
    },
    zu() {
      if (hinweis) sz.markiere([]);
      hinweis = null;
    },
  });
  const wartet = () =>
    phase === "ende"
      ? "Diese Partie ist zu Ende. Beginne neu und öffne den Tipp dann noch einmal."
      : "Gerade fliegt eine Blase. Öffne den Tipp danach noch einmal.";
  /** Es geht weiter: Der offene Tipp gilt nicht mehr */
  const tippZu = () => hinweis && r.karteZu();
  /** Hat der Tipp den Tausch verlangt, geht er mit dem nächsten Schritt weiter. Sonst passt er nicht mehr zur Blase in der Kanone */
  function tippNachTausch() {
    if (!hinweis?.zug?.tausch) return tippZu();
    hinweis = { ...tipp(p, hinweis.stufe, undefined, { ...hinweis.zug, tausch: false }), stufe: hinweis.stufe };
    $("karte").querySelector("p").innerHTML = hinweis.text;
  }
  const vonVorn = (neueLage) => (r.fuehre([]), beginne(neueLage));

  // ---------- Beginn ----------
  let ort = {};
  const leereStatistik = () => ({ fremd: 0, gross: 0, zuletzt: 0, kette: null });
  function beginne(neueLage) {
    lauf++;
    schilderWeg();
    r.ende(null);
    $("pult").style.minHeight = "";
    if (neueLage || !lage) lage = level.zufall ? R.erzeuge(erst.saat ?? neueSaat(), THEMEN) : level;
    erst = {};
    fertig = false;
    zielt = false;
    winkel = 0.3; // nicht zufällig schon auf die beste Stelle
    statistik = leereStatistik();
    gestellt.clear();
    fuehrungAus();
    p = R.neuePartie(lage);
    phase = "zielen";
    sz.neu(p.reihen);
    sz.haenge(p.feld);
    neueKugel();
    zaehle();
    sage(level.zufall ? `Räume die Höhle mit höchstens ${p.schuesse} Schüssen.` : gesetzt(level.text));
  }
  function fuehrungAus() {
    fuehrt = probeschuss = false;
    daneben = null;
    $("blatt").classList.remove("drehen");
    sz.markiere([]);
  }
  /** Platz der Erklärkarte: Höhe des Bedienfelds und die Mitte zwischen Blasen und Kanone (spiel.css) */
  function kartenplatz() {
    if (!p) return;
    const tief = p.feld.reduce((y, b, q) => (b ? Math.min(y, R.ort(q).y) : y), 0) - 0.5,
      k = sz.kanone().y + 0.55;
    $("blatt").style.setProperty("--pulth", $("pult").offsetHeight + "px");
    $("blatt").style.setProperty("--mitte", (sz.schirm({ x: 0, y: tief }).y + sz.schirm({ x: 0, y: k }).y) / 2 + "px");
  }
  r.beiMass(kartenplatz);
  /** Beim allerersten Mal spielt das Kind den ersten Schuss selbst. Mitten in einer Partie nur Karten, der Stand bleibt. */
  async function fuehre() {
    const meine = lauf,
      halb = zahl("1/2"),
      frei = "Der Schuss zählt nicht.",
      regel = "Triff sie mit einer gleich großen Zahl. Sind es mit deiner Blase mindestens drei, platzen alle.";
    kartenplatz();
    if (level.id !== "blasen-1" || phase !== "zielen" || p.verschossen || p.jetzt !== 4) {
      fuehrungAus();
      await r.fuehre([
        { text: "In den Blasen schlafen Tiere. " + regel, weiter: "Weiter" },
        { text: "Dreh am Rad, bis deine Zahl genauso groß ist wie die Zahl, die du treffen willst.", weiter: "Weiter" },
        {
          text: "Halte den Finger auf die Höhle. Die Punkte zeigen den Weg, der Ring den Platz. Beim Loslassen fliegt die Blase.",
          weiter: "Weiter",
        },
        { text: "Unter „Danach“ liegt die nächste Blase. Tippst du darauf, werden beide getauscht.", weiter: "Los" },
      ]);
      return;
    }
    const drin = () => meine === lauf,
      drehen = (an) => $("blatt").classList.toggle("drehen", an),
      halbe = () => p.feld.flatMap((b, q) => (b?.wert === R.GANZ / 2 && b.tier !== 5 ? [q] : [])),
      zielen = {
        text: `Halte den Finger auf die Höhle. Die Punkte zeigen den Weg. Der Ring muss eine ${halb} berühren. Dann lass los.`,
        start() {
          drehen(false);
          sz.markiere(halbe());
          probeschuss = true;
          daneben = null;
        },
        fertig() {
          if (!drin()) return true;
          if (daneben) {
            const stellen = R.wertVon(daneben) !== R.GANZ / 2,
              text = !stellen
                ? `Der Zähler stimmt, aber die Blase hängt nicht an einer ${halb}. ${frei} Ziele so, dass der Ring eine ${halb} berührt.`
                : `${zahl(daneben)} ist nicht so groß wie ${halb}. ${frei} Stell den Zähler wieder auf 2 und ziele auf eine ${halb}.`;
            liste.splice(liste.indexOf(this) + 1, 0, { ...zielen, text, start: () => (zielen.start(), drehen(stellen)) });
            return true;
          }
          if (eingabe() === 2 && raeder[0].ruht()) drehen(false); // Zähler stimmt: Bahn frei
          return p.verschossen > 0 && phase === "zielen";
        },
      },
      liste = [
        { text: "In den Blasen schlafen Tiere. " + regel, weiter: "Weiter", start: () => sz.markiere(halbe()) },
        {
          text: `In der Kanone liegen Viertel. Wie viele Viertel sind so groß wie ${halb}? Dreh am Rad.`,
          ziel: () => $("kugel"),
          start: () => drehen(true),
          fertig: () => !drin() || (eingabe() === 2 && raeder[0].ruht()),
        },
        zielen,
        {
          get text() {
            const n = statistik.zuletzt;
            return `Mit deiner Blase waren es ${n} gleich große Zahlen. Räume jetzt die Höhle. Oben steht, wie viele Schüsse du noch hast.`;
          },
          weiter: "Los",
          start() {
            probeschuss = false;
            drehen(false);
            sz.markiere([]);
          },
          ziel: () => (drin() ? $("zaehler") : null),
        },
      ];
    fuehrt = true;
    await r.fuehre(liste);
    if (drin()) fuehrungAus();
  }

  const spiel = {
    starte(neu, wo = {}) {
      level = neu;
      ort = wo;
      lage = null;
      r.fuehre([]); // laufende Einführung beenden
      r.titel(level.name, ort.nummer);
      r.hilfe({
        tipp: [gesetzt(level.tipp), stufe(2), stufe(3)],
        erklaerung: fuehre,
        mehr: [
          { text: "Neu beginnen", tu: () => vonVorn(false) },
          ...(level.zufall ? [{ text: "Neue Höhle", tu: () => vonVorn(true) }] : []),
        ],
      });
      if (level.saat && level.zufall) erst = { saat: level.saat };
      beginne(true);
      if (ort.erklaeren) void fuehre();
    },
    beende() {
      lauf++;
      phase = "aus";
      schilderWeg();
    },
    probe: {
      stand: () => ({
        level: level?.id,
        phase,
        haengt: p ? R.haengend(p) : 0,
        verschossen: p?.verschossen,
        schuesse: p?.schuesse,
        jetzt: p?.jetzt,
        danach: p?.danach,
        eingabe: raeder.length ? eingabe() : null,
        fuehrt,
        zuletzt: statistik?.zuletzt,
      }),
      raffer: (x) => w.raffer(x),
      zuege: () => R.loese(p),
      /** Punkt auf dem Bildschirm, auf den man für diesen Winkel tippt */
      tippOrt: (a) => {
        const k = sz.kanone(),
          l = Math.min(3, 2.9 / Math.max(0.01, Math.abs(Math.sin(a))));
        return sz.schirm({ x: k.x + Math.sin(a) * l, y: k.y + Math.cos(a) * l });
      },
      stelle(z) {
        const st = raeder.length === 1 ? [z] : [Math.floor(z / 10), z % 10];
        raeder.forEach((d, i) => d.stelle(st[i]));
      },
      /** neue Zufallslage zu einer Saat */
      saat(x) {
        erst = { saat: x };
        beginne(true);
      },
      async loese(hoechstens = 99) {
        for (let i = 0; i < hoechstens && phase !== "ende"; i++) {
          while (phase === "fliegt") await w.warte(0.05);
          if (phase !== "zielen") break;
          const zug = R.loese(p, { strahl: 8, fein: 60 })?.[0];
          if (!zug) return false;
          if (zug.tausch) $("tausch").click();
          spiel.probe.stelle(zug.z);
          winkel = zug.winkel;
          zeigeBahn();
          await schuss();
        }
        return phase === "ende";
      },
      sz,
      R,
      partie: () => p,
    },
  };
  return spiel;
}
