// Ablauf und Bedienung: Falz wählen, falten, lochen, aufklappen, erklären. Regeln in regeln.js, Bild in szene.js, papier.js und zeichnung.js.
import { zahl } from "../../spielwerk/satz.js";
import { neueSaat } from "../../spielwerk/zufall.js";
import {
  N,
  abstand,
  bestwert,
  bewerte,
  erzeuge,
  falte,
  falteBlatt,
  flach,
  gleich,
  grund,
  kannFalten,
  kannZurueck,
  kaestchen,
  lagen,
  leuchtet,
  linien,
  loche,
  neuePartie,
  nr,
  pack,
  seite,
  spiegle,
  weg,
  zurueck,
} from "./regeln.js";
import { NAME, achsen, belegt, formelbild, masse } from "./symmetrie.js";
import { mathe, tipp } from "./tipps.js";
import {
  FARBE,
  RUECKEN,
  maleAchsen,
  maleFalz,
  maleFehler,
  maleHinweis,
  maleKreuz,
  maleLinie,
  maleMass,
  malePaar,
  malePunkt,
  maleRing,
  maleSpitze,
  maleStapel,
} from "./zeichnung.js";

const WORT = { s: "Senkrecht falten", w: "Waagerecht falten", d: "Schräg falten, steigend", a: "Schräg falten, fallend" },
  STRICH = { s: "M14 3v22", w: "M3 14h22", d: "M4 24L24 4", a: "M4 4L24 24" },
  bild = (innen) => `<svg viewBox="0 0 28 28" aria-hidden="true">${innen}</svg>`,
  LOCHER = bild('<circle cx="14" cy="14" r="9"/><circle class="voll" cx="14" cy="14" r="3"/>'),
  STIFT = bild('<path d="M5 23l1.6-6L18.8 4.8a2.2 2.2 0 0 1 3.1 0l1.3 1.3a2.2 2.2 0 0 1 0 3.1L11 21.4z M16.4 7.2l4.4 4.4"/>'),
  ZURUECK = bild('<path d="M10 6L4.5 11.5L10 17M5 11.5h11a6 6 0 0 1 0 12h-4"/>');
const SPERRE = 900; // ms
const buch = (b) => `<i class="v">${b}</i>`,
  mehr = (n, eins, viele) => `${n} ${n === 1 ? eins : viele}`,
  einmal = (tu) => {
    let da = false;
    return () => void (da || ((da = true), tu()));
  };

export function baueSpiel(r, s) {
  const { $, klang, melde } = r;
  $("feld").innerHTML = `<div id="werkzeug" role="group" aria-label="Werkzeug"><div id="falze"></div><div id="spitzes"></div></div>
    <div id="tasten"><button id="rueck" class="taste" type="button"></button><button id="auf" class="taste" type="button">Aufklappen</button>
    <button id="los" class="haupt" type="button">Lochen</button></div>`;
  let level = null,
    ort = {},
    lage = null,
    pa = null,
    werkzeug = "locher", // „s“, „w“, „d“, „a“, „stift“ oder „locher“
    linie = null, // gewählter Falz
    ring = null, // gewähltes Kästchen
    kreuze = [], // Bleistift: Plätze auf der Matte, drittes Feld: Dort lag ein Stern
    merkhilfe = false, // in diesem Level schon ein Zeichen gesetzt oder daran erinnert
    gezeigt = null, // offener Tipp: { ringe, falz }
    wartet = 0, // Stufe eines Tipps, der während einer Bewegung geöffnet wurde
    neuAb = 0, // ab dann nimmt „Von vorn“ Tipps an, wenn es gerade erst an die Stelle von „Zurück“ getreten ist
    laeuft = false,
    vorbei = false,
    geschafft = false,
    lauf = 0, // veraltete Abläufe merken an der Nummer, dass sie aufhören sollen
    partie = 0,
    sperre = 0, // ein Doppeltipp löst nie zwei Züge aus
    nurHier = null, // Einführung: { werkzeug, linie, zelle } erlaubt nur diesen Schritt
    zieht = null,
    farbe = 0,
    versuche = 0,
    raffer = 1;

  /** Ein Kind in der Zeile, damit sie sich als Ganzes ausrichten lässt */
  const satz = (html, meldung) => r.satz(html && `<span>${html}</span>`, meldung);
  const falzArt = () => "swda".includes(werkzeug),
    rest = () => lage.drucke - pa.drucke.length,
    offen = () => pa.packs.length === 1,
    hell = () => leuchtet(lage), // Leuchttisch: Man sieht alle Lagen
    mitStift = () => !hell() && level.id !== "falz-1", // im ersten Level zeigt die Einführung alles Nötige
    selbe = (a, b) => a && b && a[0] === b[0] && a[1] === b[1];

  // ------------------------------------------------------------ Anzeige
  function zeigeStand() {
    r.zaehler(
      `<span class="wort">Drucke</span>${Array.from({ length: lage.drucke }, (_, i) => `<i class="punkt${i < rest() ? "" : " weg"}"></i>`).join("")}`,
    );
    $("zaehler").setAttribute("aria-label", `Noch ${mehr(rest(), "Druck", "Drucke")}`);
  }
  function zeigeWerkzeug() {
    const frei = lage.falze - pa.packs.length + 1;
    $("falze").innerHTML = "";
    const knopf = (was, wort, innen, wohin, aus, schrift = "") => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "geraet" + (schrift ? " mit" : "") + (werkzeug === was ? " an" : "");
      b.dataset.was = was;
      b.title = wort;
      b.setAttribute("aria-label", wort);
      b.setAttribute("aria-pressed", String(werkzeug === was));
      b.innerHTML = innen + (schrift && `<span>${schrift}</span>`);
      b.disabled = aus;
      b.addEventListener("click", () => waehle(was));
      wohin.append(b);
    };
    for (const a of lage.arten)
      knopf(
        a,
        WORT[a],
        bild(`<rect x="4" y="4" width="20" height="20" rx="1.5"/><path class="falz" d="${STRICH[a]}"/>`),
        $("falze"),
        vorbei || !frei || !rest(),
      );
    const t = document.createElement("span");
    t.className = "wort";
    t.innerHTML = `<span>noch ${mehr(frei, "Falz", "Falze")}</span>${hell() ? `<span>${pa.zurueck} Mal zurück</span>` : ""}`;
    $("falze").append(t);
    $("spitzes").innerHTML = "";
    if (mitStift()) knopf("stift", "Bleistift: Kreuze zum Merken", STIFT, $("spitzes"), vorbei, "Kreuze");
    knopf("locher", "Locher: Kästchen zum Lochen wählen", LOCHER, $("spitzes"), vorbei || !rest(), "Locher");
  }
  function zeigeTasten() {
    const zu = vorbei,
      neu = !kannZurueck(pa) && (pa.drucke.length > 0 || pa.packs.length > 1);
    $("rueck").innerHTML = neu ? "Von vorn" : `${ZURUECK}<span>Zurück</span>`;
    $("rueck").setAttribute("aria-label", neu ? "Von vorn" : "Letzten Falz wieder öffnen");
    $("rueck").disabled = zu || !!nurHier || (neu && performance.now() < neuAb) || (!neu && !kannZurueck(pa));
    const fertig = offen() ? "Fertig" : "Aufklappen",
      letzt = !rest() && !falzArt();
    $("auf").textContent = fertig;
    $("auf").style.visibility = letzt || !pa.drucke.length ? "hidden" : "";
    $("rueck").style.visibility = neu || pa.packs.length > 1 ? "" : "hidden";
    $("auf").disabled = zu || !!nurHier || !pa.drucke.length;
    $("los").textContent = falzArt() ? "Falten" : letzt ? fertig : "Lochen";
    $("los").disabled = zu || (nurHier && !nurHier.los) || (falzArt() ? !linie : letzt ? false : !ring);
  }
  function zeigeBlatt() {
    const p = pack(pa);
    s.zeichne((g) => {
      if (hell() && !laeuft && p.falze.length) stapel(p).forEach((x) => maleStapel(g, x));
      if (gezeigt?.falz && !linie) maleFalz(g, gezeigt.falz, falte(p, gezeigt.falz).falze.at(-1).klappt, s.papier.stuecke(p), NAME[p.falze.length]);
      if (linie) maleFalz(g, linie, falte(p, linie).falze.at(-1).klappt, s.papier.stuecke(p), NAME[p.falze.length]);
      kreuze.forEach((k) => maleKreuz(g, k));
      gezeigt?.ringe.forEach((q) => maleHinweis(g, q));
      if (ring) maleRing(g, ring);
    });
  }
  /** Wo mindestens zwei Dinge genau aufeinanderliegen: { q, n (Kleckse), stern } */
  function stapel(p) {
    const da = new Map(),
      bei = (k) => p.wo[nr(k)],
      ganz = (k) => !pa.loecher.has(nr(k));
    for (const k of lage.kleckse.filter(ganz)) {
      const x = da.get(nr(bei(k))) ?? { q: bei(k), n: 0, stern: false };
      x.n++;
      da.set(nr(x.q), x);
    }
    for (const k of lage.sterne.filter(ganz)) if (da.has(nr(bei(k)))) da.get(nr(bei(k))).stern = true;
    return [...da.values()].filter((x) => x.n > 1 || x.stern);
  }
  function alles() {
    zeigeStand();
    zeigeWerkzeug();
    zeigeTasten();
    zeigeBlatt();
  }
  const falzText = ({ art, c }) =>
    art === "s" ? `Falz zwischen Spalte ${c} und ${c + 1}.` : art === "w" ? `Falz zwischen Zeile ${c} und ${c + 1}.` : "Schräger Falz.";
  function grundsatz() {
    if (falzArt())
      return satz(
        linie
          ? `${falzText(linie)} Der getönte Teil wird umgeklappt.`
          : `Tippe auf die Linie, an der du ${werkzeug === "s" ? "senkrecht" : werkzeug === "w" ? "waagerecht" : "schräg"} falten willst.`,
      );
    if (werkzeug === "stift") return satz("Tippe Kleckse und Sterne an. Die Zeichen bleiben auf ihrem Platz, auch wenn du faltest.");
    if (!rest()) return satz(offen() ? "Alle Drucke sind verbraucht." : "Alle Drucke sind verbraucht. Klappe das Blatt auf.");
    if (ring) return satz(`Lochen bei ${mathe(ring)}, durch alle Lagen.`);
    if (pa.packs.length === 1 && !pa.drucke.length)
      return satz(
        level.zufall
          ? `Loche alle ${lage.kleckse.length} Kleckse weg, mit höchstens ${mehr(lage.drucke, "Druck", "Drucken")}. Die Sterne bleiben heil.`
          : level.text,
      );
    if (hell() && kannZurueck(pa))
      return satz(kannFalten(pa) ? "Du siehst alle Lagen. Loche, falte weiter oder geh zurück." : "Du siehst alle Lagen. Loche oder geh zurück.");
    if (hell() && pa.packs.length > 1 && !pa.seitFalz)
      return satz(`Dieser Falz lässt sich nicht mehr öffnen. Loche${kannFalten(pa) ? ", falte weiter" : ""} oder beginne von vorn.`);
    satz(kannFalten(pa) ? "Tippe ein Kästchen zum Lochen an oder falte weiter." : "Tippe das Kästchen an, das du lochen willst.");
  }

  // ------------------------------------------------------------ Handeln
  function waehle(was) {
    if (laeuft || vorbei || (nurHier && nurHier.werkzeug !== was)) return;
    klang.tipp();
    werkzeug = werkzeug === was && was !== "locher" && !nurHier ? "locher" : was;
    linie = null;
    if (werkzeug !== "locher") ring = null;
    alles();
    grundsatz();
  }
  function naechste(p) {
    let best = null;
    for (const f of linien(pack(pa), [werkzeug])) {
      const a = Math.abs(seite(f, p));
      if (!best || a < best.a) best = { f, a };
    }
    return best?.f ?? null;
  }
  function tippe(e, neu) {
    const p = s.zelle(e);
    if (!p || p[0] < -0.2 || p[1] < -0.2 || p[0] > 9.2 || p[1] > 9.2) return false;
    const q = p.map((z) => Math.min(N, Math.max(1, Math.round(z))));
    if (falzArt()) {
      const f = naechste(p);
      if (!f || (linie && gleich(f, linie))) return true;
      if (nurHier && !nurHier.linie) return true;
      linie = f;
      klang.ton(430, { dauer: 0.05, staerke: 0.05, art: "triangle" });
      if (nurHier?.linie && !gleich(f, nurHier.linie)) nurHier.falsch(f);
      else grundsatz();
    } else if (werkzeug === "stift") {
      if (!neu) return true;
      const da = kreuze.findIndex((k) => selbe(k, q)),
        l = lagen(pack(pa), q);
      if (da >= 0) kreuze.splice(da, 1);
      else kreuze.push([...q, l.length === 1 && selbe(kaestchen(l[0]), q) && lage.sterne.some((x) => selbe(x, q))]); // nur, was offen daliegt
      merkhilfe = true;
      klang.rausch({ dauer: 0.09, staerke: 0.12, von: 3200 });
    } else {
      if (!rest() || selbe(ring, q)) return true;
      if (nurHier && !nurHier.zelle) return true;
      const l = lagen(pack(pa), q);
      if (!l.length) return false;
      if (l.every((i) => pa.loecher.has(i))) {
        if (neu) satz(`Bei ${mathe(q)} ist schon ein Loch.`, true);
        return true;
      }
      if (nurHier?.zelle && !selbe(q, nurHier.zelle)) {
        nurHier.hilf = true;
        if (neu) satz(`Das ist ${mathe(q)}. Gesucht ist ${mathe(nurHier.zelle)}.`, true);
        return true;
      }
      ring = q;
      s.schauZu(q);
      klang.ton(560, { dauer: 0.06, staerke: 0.06, art: "triangle" });
      grundsatz();
    }
    zeigeTasten();
    zeigeBlatt();
    return true;
  }
  r.hoer($("bild"), "pointerdown", (e) => {
    if (laeuft || vorbei || zieht !== null || e.button > 0) return;
    if (!tippe(e, true)) return;
    zieht = e.pointerId;
    try {
      $("bild").setPointerCapture(e.pointerId);
    } catch {
      // künstliche Ereignisse haben keinen Zeiger
    }
  });
  r.hoer($("bild"), "pointermove", (e) => zieht === e.pointerId && !laeuft && !vorbei && tippe(e, false));
  for (const art of ["pointerup", "pointercancel"]) r.hoer($("bild"), art, (e) => zieht === e.pointerId && (zieht = null));
  const knopf = (id, tu) =>
    r.hoer($(id), "click", (e) => {
      if (e.timeStamp < sperre) return;
      sperre = e.timeStamp + 450;
      void tu();
    });
  knopf("los", () => (falzArt() ? faltet() : !rest() ? klappeAuf() : locht()));
  knopf("auf", () => klappeAuf());
  knopf("rueck", () => {
    if (laeuft || vorbei || nurHier) return;
    klang.tipp();
    return kannZurueck(pa) ? oeffne() : vonVorn();
  });
  /** Auf dem Leuchttisch hat man schon gesehen, was die Falze bewirken: Das zählt als Versuch */
  function vonVorn() {
    if (hell() && (pa.packs.length > 1 || pa.drucke.length || pa.zurueck < lage.zurueck)) melde.versuch?.();
    beginne(lage);
  }

  /** Beginn eines Zuges: Bedienung zu. Gibt eine Prüfung zurück, ob der Ablauf veraltet ist */
  function beginn() {
    const meine = ++lauf;
    if (!r.fuehrt() && !$("karte").hidden) r.karteZu(); // ein offener Tipp gilt nur für den Stand davor
    laeuft = true; // die Knöpfe sehen weiter aus wie eben, nehmen aber nichts an
    zieht = null;
    return () => meine !== lauf;
  }
  function rascheln(dauer) {
    klang.rausch({ dauer, staerke: 0.13, von: 1500, bis: 4200, guete: 0.6 });
    klang.rausch({ dauer: 0.12, staerke: 0.16, von: 900, art: "lowpass", nach: dauer * 0.92 });
  }
  async function faltet() {
    if (laeuft || vorbei || !linie) return;
    const f = linie,
      vor = pack(pa);
    if (!falteBlatt(pa, f)) return;
    linie = ring = null;
    const veraltet = beginn();
    zeigeBlatt();
    rascheln(0.75);
    await s.falte(vor, pack(pa), hell() ? 1 : 0.8);
    if (veraltet()) return;
    klang.klack();
    ruht();
    werkzeug = "locher";
    alles();
    grundsatz();
    if (mitStift() && !merkhilfe && lage.kleckse.some((k) => !pa.loecher.has(nr(k)) && lagen(pack(pa), pack(pa).wo[nr(k)]).length > 1)) {
      merkhilfe = true;
      satz("Tipp zum Merken: Markiere Kleckse mit „Kreuze“, bevor du sie zudeckst.");
    }
  }
  async function oeffne() {
    const nach = pack(pa);
    zurueck(pa);
    linie = ring = null;
    const veraltet = beginn();
    zeigeBlatt();
    rascheln(0.5);
    await s.klappeAuf(pack(pa), nach, 0.55);
    if (veraltet()) return;
    ruht();
    // Wer schnell zwei Falze öffnen will, soll nicht das ganze Blatt zurücksetzen
    neuAb = performance.now() + SPERRE;
    const meine = lauf; // jeder neue Zug zeigt die Tasten am Ende selbst
    setTimeout(() => meine === lauf && zeigeTasten(), SPERRE + 20);
    alles();
    grundsatz();
  }
  async function locht() {
    if (laeuft || vorbei || !ring || !rest()) return;
    const q = ring,
      n = lagen(pack(pa), q).filter((i) => !pa.loecher.has(i)).length;
    if (!loche(pa, q)) return;
    const veraltet = beginn();
    ring = null;
    zeigeBlatt();
    klang.wusch();
    await s.loche(
      q,
      Array.from({ length: Math.max(1, n) }, (_, i) => (i % 2 ? RUECKEN[farbe][0] : "#fdf7e6")),
      () => {
        if (veraltet()) return;
        klang.wumms();
        klang.klack();
        maleSeiten();
        zeigeStand();
      },
      pa.drucke.length > 1 ? 1.25 : 1,
    );
    if (veraltet()) return;
    ruht();
    if (!rest()) werkzeug = "locher";
    alles();
    if (rest()) satz(`Gelocht bei ${mathe(q)}, durch ${mehr(n, "Lage", "Lagen")}. Noch ${mehr(rest(), "Druck", "Drucke")}.`);
    else grundsatz();
  }
  const maleSeiten = (knicke = []) => s.papier.male({ ...lage, loecher: pa.loecher, knicke, ruecken: RUECKEN[farbe], licht: hell() });

  // ------------------------------------------------------------ Aufklappen und Ergebnis
  async function klappeAuf() {
    if (laeuft || vorbei || !pa.drucke.length) return;
    fuehrungWeg();
    ring = linie = null;
    const veraltet = beginn(),
      oben = pa.packs.length - 1,
      t = versuche ? 0.75 : 1;
    satz("");
    s.zeichne(null);
    s.locher.schau(-1, -0.2);
    for (let i = oben; i > 0; i--) {
      rascheln(0.8 * t);
      await s.klappeAuf(pa.packs[i - 1], pa.packs[i], 0.95 * t);
      if (veraltet()) return;
      await s.w.warte(0.12);
      if (veraltet()) return;
    }
    const e = bewerte(pa),
      knicke = s.papier.knicke(pack(pa));
    maleSeiten(knicke.flat());
    if (hell()) void s.w.lauf(0.3, (k) => s.papier.durchlicht(1 - k));
    vorbei = true;
    r.karteZu(); // ein Tipp, der erst beim Aufklappen geöffnet wurde
    r.hilfe({});
    await (e.geschafft ? gewonnen(knicke, veraltet) : daneben(e, knicke, veraltet));
  }
  async function gewonnen(knicke, veraltet) {
    geschafft = true;
    melde.geschafft?.();
    klang.jubel();
    s.stimmung(1);
    const { paare: pp, achsen: ax, z } = formelbild(pa, knicke),
      n = pa.drucke.length,
      best = lage.best ?? bestwert(lage).drucke;
    lage.sterne.forEach((p) => s.sterne(p));
    const male = (bis) =>
      s.zeichne((g) => {
        maleAchsen(g, ax.slice(0, bis));
        pp.slice(0, bis).forEach((p, i) => p && malePaar(g, p, FARBE[NAME[i]], i ? ["Q", "Q′"] : ["P", "P′"]));
        if (z && bis > ax.length) malePunkt(g, "Z", z.p, "#26323a", z.ort);
      });
    for (let i = 1; i <= ax.length + (z ? 1 : 0); i++) {
      male(i);
      klang.fang(i + 1);
      await s.w.warte(0.55);
      if (veraltet()) return;
    }
    await s.w.warte(0.7);
    if (veraltet()) return;
    const alt = r.lies(),
      eintrag = { id: level.id, l: [...pa.loecher], f: farbe },
      reihe = (alt.fenster ?? []).filter((x) => level.zufall || x.id !== level.id);
    r.merke({ fenster: [eintrag, ...reihe].slice(0, 9), ...(level.zufall ? { blaetter: (alt.blaetter ?? 0) + 1 } : {}) });
    const p = pp[0],
      worte = [
        `${mehr(n, "Druck", "Drucke")}, ${mehr(pa.loecher.size, "Loch", "Löcher")}. ` +
          (n > best ? `Es geht auch mit ${mehr(best, "Druck", "Drucken")}.` : "Weniger geht nicht."),
      ];
    if (z) worte.push(`Das Lochbild ist punktsymmetrisch zu ${buch("Z")}.`);
    else if (p)
      worte.push(
        `${buch("P")} und ${buch("P′")} liegen gleich weit von ${buch("g")} entfernt` +
          (p.f.art === "s" || p.f.art === "w" ? `: je ${zahl(abstand(p.f, p.a))} Kästchen.` : "."),
      );
    if (level.zufall) worte.push(`Geschaffte Blätter: ${alt.blaetter ? alt.blaetter + 1 : 1}`);
    const nochmal = { text: "Noch einmal", tu: () => beginne(lage) },
      weiter = { text: ort.letztes ? "Zur Übersicht" : "Weiter", tu: einmal(() => melde.weiter?.()) };
    r.ende({
      titel: "Geschafft",
      text: worte.join("<br>"),
      fest: true,
      knoepfe: level.zufall
        ? [weiter, nochmal, { text: "Neues Blatt", haupt: true, tu: () => beginne(wuerfle()) }]
        : [nochmal, { ...weiter, haupt: true }],
    });
    await s.zumFenster([...pa.loecher], reihe, RUECKEN);
  }
  async function daneben(e, knicke, veraltet) {
    melde.versuch?.();
    versuche++;
    s.stimmung(-0.8);
    klang.schade();
    const g = grund(pa),
      hier = belegt(pa, knicke, true),
      ax = achsen(knicke, hier),
      fehler = [...e.kaputt.map((k) => k.stern), ...e.uebrig],
      spuren = (g.art === "getroffen" ? [g.stern, g.klecks] : [g.k, g.stern]).filter(Boolean).map((p) => weg(pa, nr(p), g.druck?.stufe));
    // Falz verfehlt: beide Strecken bis zum Falz mit ihren Längen
    const fuss = (p) => spiegle(pack(pa).falze[g.falz], p).map((z, i) => (z + p[i]) / 2),
      strecken =
        g.art === "abstand"
          ? masse(
              [
                { a: g.k, b: fuss(g.k), t: zahl(g.a) },
                { a: g.m, b: fuss(g.m), t: zahl(g.b) },
              ],
              hier,
            )
          : [];
    const maleSpur = (b, spur) =>
      spur.forEach((p, i) => {
        if (!i || selbe(p, spur[i - 1])) return;
        maleLinie(b, spur[i - 1], p, "#fffdf4", 0.13);
        maleLinie(b, spur[i - 1], p, FARBE.falsch, 0.06, [0.17, 0.13]);
        maleSpitze(b, spur[i - 1], p, FARBE.falsch);
      });
    const male = (bis, ganz) =>
      s.zeichne((b) => {
        maleAchsen(b, ax);
        fehler.slice(0, bis).forEach((p) => maleFehler(b, p));
        if (ganz && strecken.length) strecken.forEach((m) => maleMass(b, m));
        else if (ganz) spuren.forEach((spur) => maleSpur(b, spur));
      });
    for (let i = 1; i <= fehler.length; i++) {
      male(i, false);
      klang.ton(300 - i * 12, { dauer: 0.12, staerke: 0.07, art: "triangle" });
      await s.w.warte(0.16);
      if (veraltet()) return;
    }
    await s.w.warte(0.3);
    if (veraltet()) return;
    male(fehler.length, true);
    const titel = [
      e.kaputt.length ? `${mehr(e.kaputt.length, "Stern hat", "Sterne haben")} ein Loch` : "",
      e.uebrig.length ? `${mehr(e.uebrig.length, "Klecks ist", "Kleckse sind")} noch da` : "",
    ]
      .filter(Boolean)
      .join(", ");
    const knoepfe = [{ text: "Noch einmal", haupt: true, tu: () => beginne(lage) }];
    if (level.zufall) knoepfe.unshift({ text: "Neues Blatt", tu: () => beginne(wuerfle()) });
    r.ende({ titel, text: worte(g), knoepfe, fest: true });
  }
  /** Warum es nicht gereicht hat, am selben Fehler, der eingezeichnet ist */
  function worte({ art, k, m, q, a, b, falz, stern, klecks, druck }) {
    /** Was lag auf wem? Wer liegen geblieben ist, steht hinten */
    const auf = (kl, platz) =>
      selbe(stern, platz)
        ? `Der Klecks ${mathe(kl)} lag nach dem Falten auf dem Stern ${mathe(stern)}.`
        : selbe(kl, platz)
          ? `Der Stern ${mathe(stern)} lag nach dem Falten auf dem Klecks ${mathe(kl)}.`
          : `Der Klecks ${mathe(kl)} und der Stern ${mathe(stern)} lagen nach dem Falten beide bei ${mathe(platz)}.`;
    if (art === "getroffen") {
      if (klecks) return `${auf(klecks, druck.q)} Der Druck ging durch beide.`;
      if (druck.durch.length < 2) return `Der Druck bei ${mathe(druck.q)} traf den Stern${selbe(stern, druck.q) ? "" : ` ${mathe(stern)}`}.`;
      return selbe(stern, druck.q)
        ? `Der Druck bei ${mathe(stern)} ging durch ${druck.durch.length} Lagen. In einer davon liegt der Stern.`
        : `Der Stern ${mathe(stern)} lag nach dem Falten bei ${mathe(druck.q)}. Dort ging ein Druck durch ${druck.durch.length} Lagen.`;
    }
    if (art === "abstand") {
      const schraeg = "da".includes(pack(pa).falze[falz].art);
      return (
        `${schraeg ? "Schräg gezählt ist der" : "Der"} Klecks ${mathe(k)} ${schraeg ? "" : "ist "}${zahl(a)} Kästchen ` +
        `vom Falz ${buch(NAME[falz])} entfernt, der Klecks ${mathe(m)} ${b < a ? "nur" : "aber"} ${zahl(b)}. So liegen sie nicht aufeinander.`
      );
    }
    if (art === "frueh") return `Als bei ${mathe(q)} gelocht wurde, lag der Klecks ${mathe(k)} noch nicht dort.`;
    if (art === "verdeckt") return `${auf(k, q)} Ein Druck hätte beide getroffen.`;
    return selbe(k, q)
      ? `Den Klecks ${mathe(k)} hat kein Druck getroffen.`
      : `Der Klecks ${mathe(k)} lag nach dem Falten bei ${mathe(q)}. Dort ging kein Druck durch.`;
  }

  // ------------------------------------------------------------ Beginn
  function wuerfle() {
    const n = r.lies().blaetter ?? 0,
      v = level.wuerfel,
      i = n < v.length ? n : 1 + Math.floor(Math.random() * (v.length - 1));
    return erzeuge(neueSaat(), v[i]);
  }
  function fuehrungWeg() {
    nurHier = null;
    r.karteZu();
  }
  function beginne(neu) {
    lauf++;
    partie++;
    s.w.stopp();
    if (neu !== lage) versuche = 0;
    if (neu !== lage || geschafft) kreuze = []; // dasselbe Blatt noch einmal: Die Kreuze bleiben
    geschafft = false;
    lage = neu;
    pa = neuePartie(lage);
    linie = ring = zieht = null;
    werkzeug = "locher";
    laeuft = vorbei = false;
    fuehrungWeg();
    r.ende(null);
    r.hilfe({
      tipp: [stufe(1), stufe(2), stufe(3)],
      erklaerung: () => void einfuehrung(),
      mehr: [{ text: "Von vorn", tu: () => !vorbei && vonVorn() }],
    });
    s.neu({ ...lage, loecher: pa.loecher, knicke: [], ruecken: RUECKEN[farbe], licht: hell() }, flach());
    alles();
    grundsatz();
  }

  /** Stufe 2 und 3 des Tipps: aus dem Stand beim Öffnen, dazu Marken auf dem Blatt */
  const stufe = (n) => ({
    text() {
      if (laeuft || vorbei) {
        wartet = n;
        return "Warte, bis sich nichts mehr bewegt.";
      }
      const t = tipp(pa, n);
      if (n === 1) return t.schritt.art === "verloren" ? t.text : level.tipp; // ein allgemeiner Rat hilft dann nicht mehr
      gezeigt = t;
      zeigeBlatt();
      return t.text;
    },
    zu() {
      wartet = 0;
      gezeigt = null;
      if (!vorbei && !laeuft) zeigeBlatt();
    },
  });

  /** Ende eines Zuges: Bedienung wieder frei, ein wartender Tipp bekommt seinen Text */
  function ruht() {
    laeuft = false;
    const n = wartet;
    wartet = 0;
    if (n) $("karte").querySelector("p").innerHTML = stufe(n).text();
  }

  /** Einführung im ersten Level: Das Kind faltet und locht das erste Paar selbst */
  async function einfuehrung() {
    if (level.id === "falz-2") return kreuzeZeigen();
    if (level.id !== "falz-1") return erklaerung();
    beginne(lage);
    const meine = partie,
      [a, b, c] = lage.kleckse,
      f = { art: "s", c: (a[0] + b[0] - 1) / 2 },
      weit = (g, p) => zahl(abstand(g, p));
    const kasten = (p) => {
      const q = s.schirm(p),
        g = Math.abs(s.schirm([p[0] + 0.5, p[1]]).x - q.x);
      return { x: q.x - g, y: q.y - g, b: 2 * g, h: 2 * g };
    };
    await r.fuehre([
      {
        text: "4 Kleckse, aber nur 2 Drucke. Ein Druck geht durch alle Lagen, darum wird gefaltet. Wähle den senkrechten Falz.",
        ziel: () => $("falze").querySelector("button"),
        start: () => (nurHier = { werkzeug: "s" }),
        fertig: () => werkzeug === "s",
      },
      {
        text: `Die Kleckse ${mathe(a)} und ${mathe(b)} sollen aufeinanderliegen. Tippe auf die Linie genau in der Mitte zwischen ihnen.`,
        start: () =>
          (nurHier = {
            linie: f,
            falsch: (g) => satz(`Von ${mathe(a)} bis zum Falz sind es ${weit(g, a)} Kästchen, von ${mathe(b)} aus ${weit(g, b)}.`, true),
          }),
        fertig: () => linie && gleich(linie, f) && zieht === null,
      },
      {
        text: `Von beiden Klecksen sind es ${weit(f, a)} Kästchen bis zum Falz. Jetzt falten.`,
        ziel: () => $("los"),
        start: () => ((nurHier = { los: true }), zeigeTasten()),
        fertig: () => pa.packs.length > 1 && !laeuft,
      },
      {
        text: `Der Klecks ${mathe(a)} liegt jetzt auf ${mathe(b)}, beide sind verdeckt. Tippe dort auf das Papier und loche.`,
        ziel: () => (ring ? $("los") : nurHier?.hilf ? kasten(b) : null),
        start: () => ((nurHier = { zelle: b, los: true }), zeigeTasten()),
        fertig: () => pa.drucke.length > 0 && !laeuft,
      },
      {
        text: `Der Klecks ${mathe(c)} ist auch umgeklappt. Auf welchem Kästchen liegt er jetzt? Loche dort mit dem letzten Druck.`,
        weiter: "Weiterspielen",
        start: () => ((nurHier = null), zeigeTasten()),
        fertig: () => zieht === null && !!ring, // der erste Tipp auf das Papier schließt die Karte
      },
    ]);
    if (partie !== meine || vorbei) return;
    nurHier = null;
    zeigeTasten();
    if (!laeuft) grundsatz();
  }
  /** Level 2: Das Kind setzt selbst ein Kreuz, faltet und sieht, dass es liegen bleibt */
  async function kreuzeZeigen() {
    kreuze = [];
    beginne(lage);
    const meine = partie;
    await r.fuehre([
      {
        text: "Beim Falten werden Kleckse zugedeckt. Mit Kreuzen merkst du dir, wo sie sind. Wähle „Kreuze“.",
        ziel: () => $("spitzes").querySelector("button"),
        start: () => (nurHier = { werkzeug: "stift" }),
        fertig: () => werkzeug === "stift",
      },
      {
        text: "Tippe auf einen Klecks und setze dort ein Kreuz. Tippst du noch einmal, ist es wieder weg.",
        start: () => (nurHier = { kreuz: true }),
        fertig: () => zieht === null && kreuze.some((k) => lage.kleckse.some((p) => selbe(p, k))),
      },
      {
        text: "Setze weitere Kreuze, wenn du magst. Wähle dann einen Falz und falte.",
        ziel: () => $("falze"),
        start: () => ((nurHier = null), zeigeTasten()),
        fertig: () => pa.packs.length > 1 && !laeuft,
      },
      {
        text: "Das Papier hat sich bewegt, deine Kreuze sind auf ihrem Platz geblieben. So weißt du, was zugedeckt ist.",
        weiter: "Weiterspielen",
      },
    ]);
    if (partie !== meine || vorbei) return;
    nurHier = null;
    zeigeTasten();
    if (!laeuft) grundsatz();
  }
  /** Erklärung der späteren Level, ohne die Partie anzufassen */
  const erklaerung = () =>
    r.fuehre([
      { text: "Wähle eine Falzrichtung und tippe auf eine Linie. Der kleinere Teil klappt um.", ziel: () => $("falze"), weiter: "Weiter" },
      ...(hell() ? [{ text: "Der Leuchttisch zeigt alle Lagen. Eine Zahl sagt, wie viele Kleckse dort aufeinanderliegen.", weiter: "Weiter" }] : []),
      { text: "Ein Druck geht durch alle Lagen. Lochen kannst du vor, zwischen und nach den Falzen.", ziel: () => $("spitzes"), weiter: "Weiter" },
      ...(mitStift()
        ? [
            {
              text: "Mit Kreuzen merkst du dir Kleckse, mit kleinen Sternen, wo du nicht lochen darfst. Sie bleiben auf ihrem Platz.",
              ziel: () => $("spitzes"),
              weiter: "Weiter",
            },
          ]
        : []),
      {
        text: hell()
          ? `Zurück öffnet den letzten Falz, solange danach nicht gelocht wurde. Auf diesem Blatt geht das ${lage.zurueck} Mal.`
          : "Zurück öffnet den letzten Falz, solange danach nicht gelocht wurde. So kannst du nachsehen.",
        ziel: () => (hell() ? $("falze").querySelector(".wort") : $("rueck")),
        weiter: "Weiterspielen",
      },
    ]);
  // Was neu ist, einmal je Kind. Der zweite Eintrag steht im Spielstand
  const NEU = {
    "falz-4": ["Neu: ein Leuchttisch. Du siehst jetzt durch alle Lagen. Einen Falz öffnest du höchstens 2 Mal wieder.", "licht"],
    "falz-7": ["Neu: schräge Falze. Sie laufen durch die Ecken der Kästchen. Ein Kästchen auf dem Falz bleibt an seinem Platz.", "falz-7"],
  };

  // ------------------------------------------------------------ Platz für Karten
  const quer = () => matchMedia("(orientation: landscape) and (max-height: 500px)").matches,
    hoch = () => matchMedia("(orientation: portrait)").matches;
  // Hochkant und am Handy steht die Karte im Bedienfeld anstelle der Zeile, deren Platz dafür reicht (spiel.css). Sonst links neben der Matte: Die Zahlen am Rand bleiben frei
  const BREIT = 20; // Karte im Querformat, in rem
  r.karteOrt(() => {
    const f = r.frei();
    if (!quer() && !hoch()) return { x: f.x + 12, y: f.y + 10, b: BREIT * rem() };
    const p = $("pult").getBoundingClientRect(),
      o = $("blatt").getBoundingClientRect();
    return { x: p.left - o.left + 5, y: p.top - o.top + 5, b: p.width - 10 };
  });
  const rem = () => parseFloat(getComputedStyle($("blatt")).fontSize) / 1.1;
  const wache = new MutationObserver(() => {
    const zu = $("karte").hidden;
    $("blatt").classList.toggle("im-pult", !zu && (hoch() || quer()));
    s.karte(!zu && !hoch() && !quer() ? BREIT * rem() - 22 : 0);
  });
  wache.observe($("karte"), { attributes: true, attributeFilter: ["hidden"] });

  function starte(neu, neuOrt = {}) {
    level = neu;
    ort = neuOrt;
    const kapitel = { "falz-1": 0, "falz-2": 0, "falz-3": 0, "falz-4": 1, "falz-5": 1, "falz-6": 1 };
    farbe = level.zufall ? Math.floor(Math.random() * RUECKEN.length) : (kapitel[level.id] ?? 2);
    r.titel(level.name, ort.nummer);
    kreuze = [];
    merkhilfe = false;
    versuche = 0;
    beginne(level.zufall ? wuerfle() : level.lage);
    if (ort.erklaeren) return void einfuehrung();
    const gesehen = r.lies().gesehen ?? [];
    if (level.id === "falz-2" && !gesehen.includes("kreuze")) {
      r.merke({ gesehen: [...gesehen, "kreuze"] });
      return void kreuzeZeigen();
    }
    const [neues, merke] = NEU[level.id] ?? [];
    if (neues && !gesehen.includes(merke)) {
      r.merke({ gesehen: [...gesehen, merke] });
      void r.karte(neues);
    }
  }

  const probe = {
    stand: () => ({
      level: level?.id,
      phase: vorbei ? ($("ende").hidden ? "zeigt" : "ende") : laeuft ? "laeuft" : "bereit",
      werkzeug,
      linie,
      ring,
      drucke: pa?.drucke.length,
      rest: lage && rest(),
      falze: pa?.packs.length - 1,
      kreuze: kreuze.length,
      zurueck: pa && hell() ? pa.zurueck : null,
      satz: $("satz").textContent,
      fuehrt: r.fuehrt(),
      fenster: s.amFenster(),
      raffer,
    }),
    raffer: (x) => s.w.raffer((raffer = x)),
    lage: () => lage,
    bei: (p) => s.schirm(p),
    szene: s,
    plan: () => {
      const b = bestwert(lage);
      return { falze: b.falze.map(({ art, c }) => ({ art, c })), plan: b.plan };
    },
    async falte(f) {
      werkzeug = f.art;
      linie = f;
      alles();
      grundsatz();
      await faltet();
    },
    zeigeFalz(f) {
      werkzeug = f.art;
      linie = f;
      alles();
      grundsatz();
    },
    async loche(q) {
      werkzeug = "locher";
      ring = q;
      alles();
      await locht();
    },
    auf: klappeAuf,
    zurueck: oeffne,
    tipp: (n) => {
      const t0 = performance.now(),
        t = tipp(pa, n);
      return { ...t, ms: performance.now() - t0 };
    },
    async loese() {
      const b = bestwert(lage);
      for (let i = 0; i <= b.falze.length; i++) {
        if (i) await probe.falte({ art: b.falze[i - 1].art, c: b.falze[i - 1].c });
        for (const d of b.plan.filter((x) => x.stufe === i)) await probe.loche(d.q);
      }
      await klappeAuf();
      return probe.stand();
    },
  };
  return { starte, probe, beende: () => (lauf++, wache.disconnect()) };
}
