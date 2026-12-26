// Ablauf und Bedienung der Containerflut
import { farbtext } from "./modelle.js";
import { KAPITEL } from "./level.js";
import {
  anDenKai,
  ergebnis,
  falle,
  fehlerzug,
  folienGrund,
  geladen,
  hoeheZu,
  inhalt,
  keinPlatz,
  leer,
  lege,
  loese,
  luecken,
  neuePartie,
  oberflaeche,
  plan,
  sicherLeer,
  vorgabe,
  zufallslage,
  zugebaut,
} from "./regeln.js";
import { gilt, tipp } from "./tipps.js";
import { formel, mit } from "../../spielwerk/satz.js";
import { neueSaat } from "../../spielwerk/zufall.js";

const HEBER = 2; // so oft darf der Kran ein Paket zurückholen
const ERSTES = KAPITEL[0].level[0];
const PFEIL = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const DREHEN = PFEIL("M4 11a8 8 0 0 1 14-4l2 2M20 4v5h-5M20 13a8 8 0 0 1-14 4l-2-2M4 20v-5h5");
const AUF = PFEIL("M5 15l7-7 7 7"),
  AB = PFEIL("M5 9l7 7 7-7");
const rad = (id, wort) => `
  <div class="rad ${id}" role="group" aria-label="${wort}">
    <button type="button" id="${id}-auf" aria-label="${wort} größer">${AUF}</button>
    <output id="${id}"></output>
    <button type="button" id="${id}-ab" aria-label="${wort} kleiner">${AB}</button>
    <small>${wort}</small>
  </div>`;
const FELD = `
  <div id="schlange"></div>
  <div id="folie" hidden><span>Folie</span><i><b></b></i><output></output></div>
  <div id="formel" class="mathe"><span id="v"></span><span>=</span>${rad("lang", "Länge")}<span>·</span>${rad("breit", "Breite")}<span>·</span>
    <div class="rad hoch"><output id="hoch"></output><small>Höhe</small></div></div>
  <div id="tasten">
    <button type="button" class="taste" id="drehen" aria-label="Drehen">${DREHEN}<span>Drehen</span></button>
    <button type="button" class="taste" id="heben">${PFEIL("M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3")}<span></span></button>
    <button type="button" class="haupt" id="los">Ablassen</button>
  </div>`;

export function baueSpiel(r, s) {
  const { $, klang, melde } = r;
  $("feld").innerHTML = FELD;
  $("blatt").classList.add("seite");
  const sicht = document.createElement("button");
  sicht.type = "button";
  sicht.id = "sicht";
  sicht.className = "taste";
  $("blatt").append(sicht);
  // am Handy ist die Kopfzeile zu schmal für den Stand, dann steht er unten auf der Bühne
  const ladung = document.createElement("div"),
    klein = matchMedia("(orientation: portrait) and (max-width: 560px), (orientation: landscape) and (max-height: 500px)");
  ladung.id = "ladung";
  ladung.hidden = true;
  $("blatt").append(ladung);
  const vonVorn = document.createElement("button");
  vonVorn.type = "button";
  vonVorn.textContent = "Schiff leeren";
  $("auswahl").append(vonVorn);

  let L = ERSTES,
    ort = {},
    lage = null, // { raum, pakete, rest, folie?, sicht, geist }
    p = null, // Partie (regeln.js)
    verlauf = [], // Partien vor jedem eigenen Zug
    heber = HEBER,
    f = { l: 1, b: 1 },
    platz = { x: 0, z: 0 },
    phase = "leer", // ankunft | wahl | faellt | ende
    nr = 0, // Laufnummer: ältere Abläufe hören auf
    gewertet = false,
    ragte = 0, // das letzte Paket am Kai stand so viele Meter über die Bordwand
    frei = null, // während der Einführung geht nur ein Griff: "breite" | "platz" | "los" | "nichts"
    geparkt = null, // Partie, die nach der Erklärung auf dem ersten Schiff weitergeht
    fuehrung = 0, // Laufnummer der Einführung
    hinweis = null, // offener Tipp der Stufe 2 oder 3 (tipps.js)
    davor = null, // Form und Platz, als er aufging
    wunsch = false; // Erklärung gewünscht, während noch ein Paket unterwegs ist

  const v = () => p.pakete[p.i];
  const hoehe = () => hoeheZu(v(), f.l, f.b);
  const passtInDenRaum = () => hoehe() !== null && hoehe() <= p.raum.h;

  // ---------- Anzeige ----------
  function zielText() {
    const voll = p.rest ? `Höchstens ${mit(p.rest, "m³")} dürfen leer bleiben.` : "Lade das Schiff randvoll.";
    return p.i === 0 && !L.zufall && !geparkt ? L.text.replace(/(\d+) (m[²³]?)(?![\wäöü])/g, (_, z, e) => mit(+z, e)) : voll;
  }
  const chip = (i, klasse = "") =>
    `<span class="chip ${klasse}" style="--f:${farbtext(s.FARBEN[i % s.FARBEN.length])}">${mit(p.pakete[i], "m³")}</span>`;
  function zeige() {
    if (!p) return;
    const dran = p.i < p.pakete.length,
      sichtbar = Math.min(p.pakete.length, p.i + 1 + lage.sicht),
      rest = p.pakete.length - sichtbar;
    $("schlange").innerHTML = !dran
      ? ""
      : `<div>${chip(p.i, "dran")}</div><div>` +
        (sichtbar > p.i + 1 ? "<em>danach</em>" : "<em>letztes Paket</em>") +
        Array.from({ length: sichtbar - p.i - 1 }, (_, i) => chip(p.i + 1 + i)).join("") +
        (rest ? `<em>+ ${rest}</em>` : "") +
        "</div>";
    const stand = `<span class="lang-text">Geladen&nbsp;</span>${geladen(p)} von ${mit(inhalt(p.raum), "m³")}`;
    r.zaehler(klein.matches ? "" : stand);
    ladung.innerHTML = stand;
    ladung.hidden = !klein.matches;
    $("folie").hidden = p.folieRest === null;
    if (p.folieRest !== null) {
      $("folie").querySelector("b").style.width = (100 * p.folieRest) / lage.folie + "%";
      $("folie").querySelector("output").innerHTML = mit(p.folieRest, "m²");
      s.folie(p.folieRest / lage.folie);
    }
    const wahl = phase === "wahl",
      darf = (was) => wahl && (!frei || frei === was);
    if (dran) {
      const h = hoehe();
      $("v").innerHTML = mit(v(), "m³");
      $("lang").innerHTML = mit(f.l, "m");
      $("breit").innerHTML = mit(f.b, "m");
      $("hoch").innerHTML = h === null ? "?" : mit(h, "m");
      $("hoch").classList.toggle("falsch", !passtInDenRaum());
    }
    $("lang-auf").disabled = !darf("lang") || f.l >= p.raum.l;
    $("lang-ab").disabled = !darf("lang") || f.l <= 1;
    $("breit-auf").disabled = !darf("breite") || f.b >= p.raum.b;
    $("breit-ab").disabled = !darf("breite") || f.b <= 1;
    $("drehen").disabled = !darf("drehen") || f.l === f.b || f.l > p.raum.b || f.b > p.raum.l;
    $("heben").disabled = !darf("heben") || !heber || !verlauf.length;
    $("heben").setAttribute("aria-label", `Letztes Paket zurückheben, noch ${heber} Mal`);
    $("heben").querySelector("span").innerHTML = `<span class="lang-text">Zurückheben&nbsp;</span>(${heber})`;
    $("los").disabled = !darf("los") || !passtInDenRaum();
    sicht.innerHTML = s.istPlan() ? "Schräg" : "Von oben";
    s.laden(geladen(p) / inhalt(p.raum));
    if (s.istPlan()) s.hoehenzahlen(plan(p));
  }
  function schatten() {
    const h = hoehe(),
      felder = [];
    for (let x = platz.x; x < platz.x + f.l; x++) for (let z = platz.z; z < platz.z + f.b; z++) felder.push([x, z, p.hoehen[x + z * p.raum.l]]);
    s.umriss(
      felder,
      { ...f, h: passtInDenRaum() ? h : null },
      platz.x,
      platz.z,
      lage.geist && passtInDenRaum() ? falle(p.hoehen, p.raum, { ...f, h }, platz.x, platz.z) : null,
    );
  }
  function anKran(gleich) {
    s.haenge({ ...f, h: passtInDenRaum() ? hoehe() : null }, p.i % s.FARBEN.length, v(), platz.x, platz.z, gleich);
    schatten();
  }
  function meldeForm() {
    const h = hoehe();
    if (h === null) r.satz(`${formel(`${v()} : (${f.l} · ${f.b})`)} ergibt keine ganze Zahl. Ändere Länge oder Breite.`, true);
    else if (h > p.raum.h) r.satz(`${mit(h, "m")} hoch ist zu viel. Der Laderaum ist nur ${mit(p.raum.h, "m")} hoch.`, true);
    else r.satz(zielText());
  }

  // ---------- Form und Platz ----------
  const klemme = (x, bis) => Math.max(0, Math.min(bis, x));
  let gemerkt = null; // angetippte Stelle, während das vorige Paket noch landet
  function setzePlatz(x, z) {
    if (phase !== "wahl" || (frei && frei !== "platz")) return;
    const n = { x: klemme(Math.round(x), p.raum.l - f.l), z: klemme(Math.round(z), p.raum.b - f.b) };
    if (n.x === platz.x && n.z === platz.z) return;
    platz = n;
    klang.ton(330, { dauer: 0.04, staerke: 0.04, art: "triangle" });
    s.haengeUm(platz.x, platz.z);
    schatten();
    tippPruefen();
  }
  /** Paket mit der Mitte auf u, so weit es die Wände zulassen */
  const mitteAuf = (u) => setzePlatz(u.x - f.l / 2, u.z - f.b / 2);
  function setzeForm(l, b) {
    if (phase !== "wahl") return;
    l = Math.max(1, Math.min(p.raum.l, l));
    b = Math.max(1, Math.min(p.raum.b, b));
    if (l === f.l && b === f.b) return;
    platz = { x: klemme(platz.x, p.raum.l - l), z: klemme(platz.z, p.raum.b - b) };
    f = { l, b };
    klang.tipp();
    anKran(true);
    meldeForm();
    zeige();
    tippPruefen();
  }

  // ---------- Tipps ----------
  /** Tipp zum Paket am Kran, zum Schiff und zu den nächsten Paketen, wie sie gerade sind */
  const stufe = (n) => ({
    text() {
      hinweis = phase === "wahl" ? tipp(p, f, platz, n, { verlauf, heber, sicht: lage.sicht }) : { art: "warte", text: wartet() };
      davor = { form: f, platz, h: hoehe() };
      return hinweis.text;
    },
    ziel() {
      if (!hinweis || phase !== "wahl") return null;
      const { ort: o, paket, knopf, art } = hinweis;
      if (o) return s.platzRechteck(o);
      if (paket !== undefined) return $("schlange").querySelectorAll(".chip")[paket - p.i] ?? null;
      return knopf ? $(knopf) : art === "form" ? $("hoch").parentElement : null;
    },
    zu: () => (hinweis = null),
  });
  function wartet() {
    if (phase === "ende")
      return heber && verlauf.length && ergebnis(p) === "verloren"
        ? "Das Schiff ist nicht voll geworden. Hebe Pakete zurück oder beginne neu."
        : "Diese Ladung ist fertig. Beginne neu und öffne den Tipp dann noch einmal.";
    return "Gerade ist ein Paket unterwegs. Öffne den Tipp danach noch einmal.";
  }
  /** Der Stand ändert sich: Der offene Tipp gilt nicht mehr */
  const tippZu = () => hinweis && r.karteZu();
  /** Form oder Platz sind anders als eben: Ist der offene Tipp damit erledigt oder überholt? */
  const tippPruefen = () => hinweis && !gilt(hinweis, p, f, platz, davor) && r.karteZu();

  // ---------- Ablauf ----------
  function starte(level, neuOrt = {}) {
    gemerkt = null;
    L = level;
    ort = neuOrt;
    fuehrung++;
    geparkt = frei = null;
    wunsch = false;
    s.plan(false);
    r.titel(L.name, ort.nummer);
    r.hilfe({ tipp: [L.tipp, stufe(2), stufe(3)], erklaerung: einfuehrung });
    lage = L.zufall ? zufallslage(neueSaat(), L.sicht) : L;
    void belade(true).then((da) => {
      if (!da) return;
      if (r.fuehrt()) return;
      if (ort.erklaeren) void einfuehrung();
      else if (lage.folie && !r.lies().folie) folieErklaeren();
    });
  }
  /** leeres Schiff mit derselben Fracht */
  async function belade(neu) {
    const meine = ++nr;
    tippZu();
    r.ende(null);
    if (r.fuehrt()) $("skip").click();
    p = neuePartie(lage);
    verlauf = [];
    heber = HEBER;
    gewertet = false;
    s.neuesSchiff(p.raum, { folie: !!lage.folie });
    s.masse(true);
    s.kapitaen.stimmung("ruhig");
    phase = "ankunft";
    f = vorgabe(v(), p.raum);
    platz = { x: 0, z: 0 };
    r.satz(zielText());
    zeige();
    s.zeigeAlles();
    if (neu) await s.ankunft();
    if (meine !== nr) return false;
    void naechstes(meine);
    return true;
  }
  /** nächstes Paket an den Kran, oder das Ende. Passt es in keiner Form mehr, bleibt es am Kai. */
  async function naechstes(meine) {
    for (;;) {
      const aus = ergebnis(p);
      if (aus) return beendePartie(aus === "geschafft");
      const { l, b } = vorgabe(v(), p.raum),
        grund = keinPlatz(p);
      f = { l, b };
      platz = { x: klemme(platz.x, p.raum.l - l), z: klemme(platz.z, p.raum.b - b) };
      if (!grund) {
        anKran(false);
        return bereit();
      }
      s.haenge({ ...f, h: hoehe() }, p.i % s.FARBEN.length, v(), platz.x, platz.z);
      zeige();
      r.satz(
        grund === "platz"
          ? `${mit(v(), "m³")} passen in keiner Form mehr hinein. Das Paket bleibt am Kai.`
          : `${folienText(p)} Das Paket bleibt am Kai.`,
        true,
      );
      s.kapitaen.stimmung("schreck");
      klang.schade();
      await s.w.warte(1.3);
      if (meine !== nr) return;
      await s.zumKai({ ...f, h: hoehe() });
      if (meine !== nr) return;
      p = anDenKai(p);
      ragte = 0;
      s.kapitaen.stimmung("ruhig");
      zeige();
    }
  }
  /** das Kind ist dran */
  function bereit() {
    phase = "wahl";
    if (hinweis?.art === "warte") r.karteZu();
    if (gemerkt) mitteAuf(gemerkt);
    gemerkt = null;
    zeige();
    if (wunsch) void einfuehrung();
  }
  /** Warum die Folie nicht mehr reicht. Oft gäbe es eine sparsame Form, nur passt sie nicht in die Lücken. */
  function folienText(q) {
    const { form, braucht, klein, einzige } = folienGrund(q),
      rest = mit(q.folieRest, "m²"),
      paket = mit(q.pakete[q.i], "m³");
    if (!klein) return `${rest} Folie reichen für ${paket} in keiner Form mehr.`;
    const mass = `${mit(form.l, "m")} · ${mit(form.b, "m")} · ${mit(form.h, "m")}`;
    return einzige
      ? `${paket} passen nur noch als ${mass} in die Lücke. Das braucht ${mit(braucht, "m²")} Folie, auf der Rolle sind ${rest}.`
      : `Für ${paket} braucht von den Formen, die noch passen, ${mass} am wenigsten Folie: ${mit(braucht, "m²")}. Auf der Rolle sind ${rest}.`;
  }
  async function lasse() {
    if ((frei && frei !== "los") || phase !== "wahl" || !passtInDenRaum()) return;
    const form = { ...f, h: hoehe() },
      zug = lege(p, form, platz.x, platz.z);
    if (zug.wo === "folie") {
      klang.schade();
      return r.satz(`Diese Form braucht ${mit(zug.braucht, "m²")} Folie. Auf der Rolle sind noch ${mit(p.folieRest, "m²")}.`, true);
    }
    const meine = ++nr;
    tippZu();
    phase = "faellt";
    if (s.istPlan()) s.plan(false);
    verlauf.push(p);
    s.lueckenWeg();
    zeige();
    if (zug.wo === "bord" && p.folieRest !== null) {
      await s.wickle();
      if (meine !== nr) return;
    }
    await s.senke(zug.y);
    if (meine !== nr) return;
    s.umrissWeg();
    if (zug.wo === "bord") {
      const zu = zug.partie.kisten.at(-1);
      s.stelle(zu);
      p = zug.partie;
      zeige();
      if (zug.luecke) {
        s.kapitaen.stimmung("schreck");
        klang.schade();
        r.satz(`Unter dem Paket bleiben ${mit(zug.luecke, "m³")} leer. Dort kommt nichts mehr hin.`, true);
        s.zeigeLuecken(luecken(p, true));
        await s.roentgen(1, 0.35, 0.25);
        await s.w.warte(1.2);
        if (meine !== nr) return;
        if (!ergebnis(p)) {
          s.lueckenWeg();
          void s.roentgen(0.35, 1, 0.25);
          s.kapitaen.stimmung("ruhig");
        }
      } else if (p.folieRest !== null) r.satz(folienRechnung(form), true);
      else r.satz(zielText());
    } else {
      s.ragt(form, zug.y, zug.ueber);
      s.kapitaen.stimmung("schreck");
      klang.schade();
      r.satz(`Das Paket ragt ${mit(zug.ueber, "m")} über die Bordwand. Es bleibt am Kai.`, true);
      await s.w.warte(1.3);
      if (meine !== nr) return;
      await s.zumKai(form);
      if (meine !== nr) return;
      s.kapitaen.stimmung("ruhig");
      p = zug.partie;
      ragte = zug.ueber;
      zeige();
    }
    await naechstes(meine);
  }
  const folienRechnung = ({ l, b, h }) =>
    `Folie für das letzte Paket:<br><span class="rechnung">` +
    `${formel(`<i class="v">O</i> = 2 · (${l} · ${b} + ${l} · ${h} + ${b} · ${h}) m²`)} ${formel(`= ${oberflaeche({ l, b, h })} m²`)}</span>`;

  function hebeZurueck() {
    if (!heber || !verlauf.length || (phase !== "wahl" && phase !== "ende")) return;
    const meine = ++nr,
      letzte = p.kisten.find((k) => k.nr === verlauf.at(-1).i),
      y = letzte?.y ?? p.raum.h;
    tippZu();
    p = verlauf.pop();
    heber--;
    r.ende(null);
    phase = "faellt";
    s.lueckenWeg();
    s.schildWeg("ragt");
    s.kapitaen.stimmung("ruhig");
    s.setze(
      p.kisten.map((k) => ({ ...k, farbe: k.nr % s.FARBEN.length })),
      p.kai.map((k) => ({ ...k, farbe: k.nr % s.FARBEN.length })),
    );
    if (letzte) ((f = { l: letzte.l, b: letzte.b }), (platz = { x: letzte.x, z: letzte.z }));
    else ((f = vorgabe(v(), p.raum)), (platz = { x: 0, z: 0 }));
    r.satz(zielText());
    anKran(true);
    zeige();
    void s.hebe(y).then(() => {
      if (meine === nr) bereit();
    });
  }

  /** wieder: nur das Ergebnis noch einmal zeigen, nach einer Erklärung */
  async function beendePartie(gut, wieder = false) {
    const meine = nr;
    phase = "ende";
    tippZu();
    if (r.fuehrt()) $("skip").click();
    s.umrissWeg();
    zeige();
    if (s.istPlan()) s.plan(false);
    if (gut) {
      s.kapitaen.stimmung("froh");
      s.masse(false);
      if (!wieder) {
        if (!gewertet) melde.geschafft?.();
        gewertet = true;
        klang.jubel();
        void s.abfahrt();
        await s.w.warte(1.7);
        if (meine !== nr) return;
      }
      const nochmal = { text: "Noch einmal", tu: () => void belade(true) },
        weiter = { text: ort.letztes ? "Zur Übersicht" : "Weiter", tu: () => melde.weiter?.(), haupt: !L.zufall };
      r.ende({
        titel: p.kai.length ? "Das Schiff legt ab" : "Randvoll",
        text: siegText(),
        knoepfe: L.zufall ? [weiter, { text: "Neue Lage", tu: () => starte(L, { ...ort, erklaeren: false }), haupt: true }] : [nochmal, weiter],
      });
      if (wunsch) void einfuehrung();
      return;
    }
    if (!wieder) melde.versuch?.();
    s.kapitaen.stimmung("traurig");
    const zu = zugebaut(p) > p.rest;
    if (zu || !ragte) {
      s.zeigeLuecken(luecken(p, zu));
      void s.roentgen(1, 0.16);
    }
    s.masse(false);
    const erlaubt = !p.rest
        ? ""
        : zu
          ? ` Erlaubt sind höchstens ${mit(p.rest, "m³")}.`
          : ` Am Kai stehen ${mit(sicherLeer(p), "m³")}, erlaubt sind höchstens ${mit(p.rest, "m³")}.`,
      { hilft, satz } = woran(),
      neu = { text: hilft ? "Schiff leeren" : "Noch einmal", tu: () => void belade(false), haupt: !hilft };
    r.ende({
      titel: p.rest ? "Zu viel bleibt leer" : "Nicht randvoll",
      text: `<p>${warum(zu, p.kai.at(-1))}${erlaubt}</p>${satz && `<p>${satz}</p>`}`,
      knoepfe: hilft ? [neu, { text: `Zurückheben (${heber})`, tu: hebeZurueck, haupt: true }] : [neu],
    });
    if (wunsch) void einfuehrung();
  }
  /** Reicht Zurückheben noch? Sonst sagen, seit welchem Paket das Schiff nicht mehr zu schaffen war. */
  function woran() {
    const staende = [...verlauf, p],
      zug = fehlerzug(staende),
      zurueck = zug === null ? 1 : staende.length - zug;
    if (zurueck <= heber) return { hilft: true, satz: "" };
    if (zurueck < 2 || !zug) return { hilft: false, satz: "" };
    const schon = `Schon nach dem ${staende[zug - 1].i + 1}. Paket`;
    return {
      hilft: false,
      satz: p.rest
        ? `${schon} mussten mehr als ${mit(p.rest, "m³")} leer bleiben.`
        : p.folieRest !== null
          ? `${schon} war das Schiff nicht mehr mit ${mit(lage.folie, "m²")} Folie randvoll zu laden.`
          : `${schon} war das Schiff nicht mehr randvoll zu laden.`,
    };
  }
  /** Grund für das Ende: zugebaut, zu hoch gestapelt, Folie alle oder kein Platz am Stück */
  function warum(zu, paket) {
    if (zu) return `${mit(zugebaut(p), "m³")} sind unter Paketen eingeschlossen. Dort kommt nichts mehr hin.`;
    const name = `Das Paket mit ${mit(paket.v, "m³")}`;
    if (ragte) return `${name} ragte ${mit(ragte, "m")} über die Bordwand und steht jetzt am Kai.`;
    if (keinPlatz({ ...p, i: paket.nr }) === "folie") return folienText({ ...p, i: paket.nr });
    return `Frei sind noch ${mit(leer(p), "m³")}, im Bild rot. ${name} passt trotzdem in keiner Form hinein.`;
  }
  function siegText() {
    const n = p.kisten.length;
    if (p.folieRest !== null) {
      const best = loese(neuePartie(lage))?.folie,
        da = lage.folie - p.folieRest,
        bester = !best ? "." : da <= best ? ", weniger geht nicht." : `. Bestwert: ${mit(best, "m²")}.`;
      return `${n} Pakete, keine Lücke. Du hast ${mit(da, "m²")} Folie gebraucht${bester}`;
    }
    if (!p.kai.length) return `Alle ${n} Pakete sind an Bord. ${mit(inhalt(p.raum), "m³")} ohne Lücke.`;
    const gehtVoll = loese(neuePartie({ ...lage, rest: 0 })) ? " Es geht auch randvoll." : "";
    return `${mit(geladen(p), "m³")} von ${mit(inhalt(p.raum), "m³")} sind geladen.${gehtVoll}`;
  }

  // ---------- Einführung ----------
  /** führt auf dem ersten Schiff durch das erste Paket; danach geht es im eigenen Level weiter, wo man war */
  async function einfuehrung() {
    wunsch = phase === "faellt" || phase === "ankunft";
    if (wunsch) return; // sobald das Paket liegt
    const meine = ++fuehrung,
      stand = { lage, p, verlauf, heber, ragte, f, platz, aus: phase === "ende" };
    if (geparkt || L !== ERSTES || p.i > 0 || phase !== "wahl") {
      geparkt ??= stand;
      lage = ERSTES;
      await belade(false);
      if (meine !== fuehrung) return;
    }
    f = { l: 3, b: 2 };
    platz = { x: 0, z: 0 };
    frei = "nichts";
    anKran(true);
    r.satz(zielText());
    const nur = (was) => () => ((frei = was), zeige());
    await fuehre("zug", [
      {
        text: `Am Kran hängen ${mit(6, "m³")}. Die Form bestimmst du. Stelle die Breite auf ${mit(1, "m")}.`,
        ziel: () => $("breit").parentElement,
        start: nur("breite"),
        fertig: () => f.b === 1,
      },
      {
        text: `Jetzt ist es ${mit(2, "m")} hoch, denn ${formel("3 · 1 · 2 = 6")}. Schiebe es im Laderaum ganz nach vorn.`,
        ziel: () => s.feldRechteck(),
        start: nur("platz"),
        fertig: () => platz.z === p.raum.b - f.b,
      },
      {
        text: "Der farbige Umriss zeigt, wo es landet. Lass es ab.",
        ziel: () => $("los"),
        start: nur("los"),
        fertig: () => p.i > 0 && phase === "wahl",
      },
      {
        text: `Als Nächstes kommen ${mit(8, "m³")}, dann ${mit(2, "m³")}. Zum Schluss soll nichts leer bleiben.`,
        ziel: () => $("schlange"),
        start: nur("nichts"),
        weiter: "Weiter",
      },
    ]);
    if (meine !== fuehrung) return;
    frei = null;
    if (geparkt) wiederher(geparkt);
    else zeige();
  }
  /** Am Handy steht die Karte im Bedienfeld, damit Kran und Laderaum frei bleiben. art: "zug" oder "lesen" */
  async function fuehre(art, schritte) {
    $("blatt").dataset.fuehrt = art;
    const meine = fuehrung,
      ende = r.fuehre(schritte);
    karteHin();
    await ende;
    if (meine !== fuehrung && r.fuehrt()) return; // schon die nächste Einführung
    delete $("blatt").dataset.fuehrt;
    karteHin();
  }
  function karteHin() {
    const ziel = $("blatt").dataset.fuehrt && klein.matches ? $("pult") : $("blatt"),
      k = $("karte");
    if (k.parentElement !== ziel) ziel === $("pult") ? ziel.prepend(k) : ziel.insertBefore(k, $("ring"));
    s.luft($("blatt").dataset.fuehrt && ziel === $("blatt") ? k.offsetHeight : 0);
  }
  function wiederher(m) {
    nr++;
    geparkt = null;
    r.ende(null);
    ({ lage, p, verlauf, heber, ragte } = m);
    s.neuesSchiff(p.raum, { folie: !!lage.folie });
    s.kapitaen.stimmung("ruhig");
    s.masse(true);
    s.setze(
      p.kisten.map((k) => ({ ...k, farbe: k.nr % s.FARBEN.length })),
      p.kai.map((k) => ({ ...k, farbe: k.nr % s.FARBEN.length })),
    );
    r.satz(zielText());
    if (m.aus) return void beendePartie(ergebnis(p) === "geschafft", true);
    ({ f, platz } = m);
    phase = "faellt";
    anKran(true);
    bereit();
    meldeForm();
  }
  async function folieErklaeren() {
    r.merke({ folie: true });
    const meine = ++fuehrung;
    frei = "nichts";
    zeige();
    await fuehre("lesen", [
      {
        text: "Kühlfracht wird rundum in Folie gepackt. Jedes Paket braucht so viel Folie, wie sein Oberflächeninhalt groß ist.",
        ziel: () => $("folie"),
        weiter: "Weiter",
      },
      {
        text:
          `Ein Würfel mit ${mit(8, "m³")} hat 6 Flächen zu je ${mit(4, "m²")}. Er braucht ${mit(24, "m²")} Folie. ` +
          `Andere Quader mit ${mit(8, "m³")} brauchen mehr.`,
        weiter: "Los geht es",
      },
    ]);
    if (meine !== fuehrung) return;
    frei = null;
    zeige();
  }

  // ---------- Eingaben ----------
  for (const [id, l, b] of [
    ["lang-auf", 1, 0],
    ["lang-ab", -1, 0],
    ["breit-auf", 0, 1],
    ["breit-ab", 0, -1],
  ])
    r.hoer($(id), "click", () => setzeForm(f.l + l, f.b + b));
  r.hoer($("drehen"), "click", () => setzeForm(f.b, f.l));
  r.hoer($("los"), "click", () => void lasse());
  r.hoer($("heben"), "click", hebeZurueck);
  r.hoer(vonVorn, "click", () => {
    $("hilfe").click();
    if (geparkt) $("skip").click();
    else if (phase !== "ankunft") void belade(false);
  });
  r.hoer(sicht, "click", () => {
    if (phase === "ende") return;
    klang.tipp();
    s.plan(!s.istPlan());
    zeige();
  });
  // Finger wandern beim Tippen ein Stück. Darum springt das Paket schon beim Berühren des Bodens dorthin und folgt dann dem Finger.
  const imUmriss = (u) => u.x >= platz.x && u.x < platz.x + f.l && u.z >= platz.z && u.z < platz.z + f.b;
  let zug = null;
  const bild = $("bild");
  r.hoer(bild, "pointerdown", (e) => {
    if (zug) return;
    const u = phase === "wahl" || phase === "faellt" ? s.unter(e) : null;
    if (phase === "faellt") gemerkt = u && !u.amKran ? u : gemerkt; // gilt für das nächste Paket
    else if (u && !u.amKran && !imUmriss(u)) mitteAuf(u);
    zug = { id: e.pointerId, u, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, von: { ...platz }, weit: false };
    try {
      bild.setPointerCapture(e.pointerId);
    } catch {
      /* Zeiger schon weg */
    }
  });
  r.hoer(bild, "pointermove", (e) => {
    if (!zug || e.pointerId !== zug.id) return;
    if (Math.hypot(e.clientX - zug.sx, e.clientY - zug.sy) > (zug.u ? 20 : 8)) zug.weit = true; // ein Tipp darf wackeln
    if (!zug.weit) return;
    if (zug.u) {
      const q = phase === "wahl" && s.ziehe(e, zug.u.ebene);
      if (q) setzePlatz(zug.von.x + q.x - zug.u.x, zug.von.z + q.z - zug.u.z);
    } else if (!s.istPlan()) s.dreh((zug.x - e.clientX) * 0.006, (e.clientY - zug.y) * 0.004);
    zug.x = e.clientX;
    zug.y = e.clientY;
  });
  const los = (e) => {
    if (!zug || e.pointerId !== zug.id) return;
    if (!zug.weit && zug.u && !zug.u.amKran && phase === "wahl" && e.type === "pointerup") mitteAuf(zug.u);
    zug = null;
  };
  r.hoer(bild, "pointerup", los);
  r.hoer(bild, "pointercancel", los);
  r.hoer(window, "keydown", (e) => {
    const t = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!t || phase !== "wahl") return;
    e.preventDefault();
    setzePlatz(platz.x + t[0], platz.z + t[1]);
  });
  r.beiMass(() => {
    karteHin();
    const q = r.frei();
    Object.assign(sicht.style, { left: q.x + 12 + "px", top: q.y + q.h - sicht.offsetHeight - 12 + "px" });
    Object.assign(ladung.style, { right: $("bild").clientWidth - q.x - q.b + 8 + "px", top: q.y + q.h - 38 + "px" });
    if (p) zeige();
    if (p && phase !== "leer") s.zeigeAlles();
  });

  const probe = {
    stand: () =>
      p && {
        level: L.id,
        phase,
        i: p.i,
        von: p.pakete.length,
        v: v(),
        geladen: geladen(p),
        kai: p.kai.length,
        folie: p.folieRest,
        heber,
        frei,
        f: { ...f },
        platz: { ...platz },
        hoehen: p.hoehen.join(""),
        lage: { raum: lage.raum, pakete: lage.pakete, folie: lage.folie },
      },
    raffer: (x) => s.w.raffer(x),
    szene: s,
    /** spielt das Level mit dem Löser über dieselben Wege wie das Kind */
    async loese(bis = Infinity) {
      if (r.fuehrt()) $("skip").click();
      const warteAuf = async (art) => {
        while (!art.includes(phase)) await new Promise((x) => setTimeout(x, 30));
      };
      await warteAuf(["wahl"]);
      while (frei) {
        if (r.fuehrt()) $("skip").click(); // die Karte zur Folie kommt erst nach dem Anlegen
        await new Promise((x) => setTimeout(x, 30));
      }
      const plan = loese(p);
      for (const z of plan.zuege) {
        await warteAuf(["wahl", "ende"]);
        if (phase === "ende" || p.i >= bis) break;
        if (!z) {
          setzeForm(p.raum.l, 1);
          continue;
        }
        setzeForm(z.l, z.b);
        setzePlatz(z.x, z.z);
        await s.w.warte(0.15);
        $("los").click();
      }
      if (bis === Infinity) while ($("ende").hidden) await new Promise((x) => setTimeout(x, 30));
      return phase;
    },
  };
  return { starte, beende: () => (nr++, fuehrung++, (phase = "leer")), probe };
}
