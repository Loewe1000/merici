// Ablauf und Bedienung: Netz wählen, vier Pfosten stecken, fangen. Regeln in regeln.js, Bild in szene.js und zeichnung.js.
import { neueSaat } from "../../spielwerk/zufall.js";
import {
  ECKE, FADEN, NETZE, alsPunkt, erzeuge, fertig, gleichLang, grundText, keinViereck, neuePartie, ordne, parallel, pfeil, rechterWinkel, schritte,
    wirf,
} from "./regeln.js";
import { gehtNoch } from "./loeser.js";
import { baueZeichnung } from "./zeichnung.js";

// Sinnbilder der Netze, bewusst gedreht: Ein Quadrat bleibt auch schräg ein Quadrat
const FORM = {
  quadrat: [[13, 5], [43, 13], [35, 43], [5, 35]],
  rechteck: [[10, 4], [46, 21], [38, 38], [2, 21]],
  raute: [[24, 3], [38, 24], [24, 45], [10, 24]],
  parallelogramm: [[15, 9], [46, 13], [33, 39], [2, 35]],
  drachen: [[24, 3], [42, 14], [24, 47], [6, 14]],
  trapez: [[14, 11], [31, 8], [46, 34], [3, 41]],
};
function sinnbild(art) {
  const e = FORM[art],
    bei = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t].map((z) => z.toFixed(1)),
    fach = [];
  for (const t of [0.25, 0.5, 0.75]) fach.push(`M${bei(e[0], e[1], t)}L${bei(e[3], e[2], t)}`, `M${bei(e[1], e[2], t)}L${bei(e[0], e[3], t)}`);
  return `<svg viewBox="0 0 48 48" aria-hidden="true"><path class="fach" d="${fach.join("")}"/><path class="umriss" d="M${e.join("L")}Z"/></svg>`;
}
const SPULE = '<svg viewBox="0 0 20 20" aria-hidden="true"><path class="garn" d="M5 6h10v8H5z"/><path class="holz" d="M3 3.5h14v2.6H3zM3 13.9h14v2.6H3z"/></svg>',
  WURM = '<svg viewBox="0 0 20 24" aria-hidden="true"><circle class="bauch" cx="10" cy="16" r="6.4"/><circle class="kopf" cx="10" cy="7.6" r="5"/><circle class="auge" cx="8" cy="7.4" r="1.5"/><circle class="auge" cx="12" cy="7.4" r="1.5"/></svg>';
const mal = (n) => (n === 1 ? "einmal" : n === 2 ? "zweimal" : "dreimal");
/** Doppelt getippt zählt einmal, sonst überspringt „Weiter“ ein Level */
const einmal = (tu) => { let da = false; return () => void (da || ((da = true), tu())); };

export function baueSpiel(r, s) {
  const { $, klang, melde } = r,
    zeichne = baueZeichnung(r, s.schirm);
  $("feld").innerHTML = `<div id="netze" role="group" aria-label="Netze"></div><p id="laub" hidden></p>
    <div id="tasten"><span id="faden" role="img"></span><button id="leeren" class="taste" type="button">Leeren</button>
    <button id="fertig" class="taste" type="button" hidden>Fertig</button><button id="fangen" class="haupt" type="button">Fangen</button></div>`;
  let level = null,
    ort = {},
    lage = null,
    pa = null,
    punkte = [], // { nr, ort } in der Reihenfolge des Steckens
    nummer = 0,
    wahl = -1,
    laeuft = false,
    partie = 0,
    lauf = 0, // veraltete Abläufe merken an der Nummer, dass sie aufhören sollen
    imGlas = 0,
    geschafft = false,
    vorbei = false,
    fehlwurf = { form: 0, igel: 0 },
    zieht = null, // Pfosten unter dem Finger
    nurHier = null, // Einführung: { netz } nur dieses Netz, { punkte } nur diese Pfosten, { fangen } nur der Knopf
    verloren = "", // Satz, sobald feststeht, dass die letzten Netze nicht mehr reichen
    neustartAb = 0, // „Leeren“ wird zu „Neustart“: ein Doppeltipp soll die Partie nicht löschen
    raffer = 1;

  const ecken = () => ordne(punkte.map((p) => p.ort)),
    nrBei = (p) => punkte.findIndex((q) => q.ort[0] === p[0] && q.ort[1] === p[1]),
    igelBei = (p) => pa.igel.find((g) => !g.versteckt && g.ort[0] === p[0] && g.ort[1] === p[1]),
    belegt = () => [...pa.wuermer.filter((v) => !v.weg).map((v) => v.ort), ...pa.igel.filter((g) => !g.versteckt).map((g) => g.ort)],
    ziel = () => lage.ziel,
    /** Mit Faltern dabei sind es Tiere */
    wuermchen = (n) => `${n} ${lage.pfeile?.length > 1 ? (n === 1 ? "Tier" : "Tiere") : "Würmchen"}`;

  // ------------------------------------------------------------ Anzeige
  function grundsatz() {
    if (wahl >= 0) return r.satz(`<b>${NETZE[pa.netze[wahl].art].name}</b> ${NETZE[pa.netze[wahl].art].regel}`);
    const rest = pa.wuermer.length - pa.gefangen;
    if (geschafft) return r.satz(`Das Ziel ist erreicht. ${rest === 1 ? `${wuermchen(1)} fliegt` : `${wuermchen(rest)} fliegen`} noch.`);
    if (verloren) return r.satz(verloren);
    r.satz(level.zufall ? `Fange mindestens ${wuermchen(ziel())}.` : level.text);
  }
  function zeigeStand() {
    r.zaehler(`${WURM}<b>${imGlas}</b><span class="ziel">Ziel ${ziel()}</span>`);
    $("zaehler").setAttribute("aria-label", `${imGlas} gefangen, Ziel ${ziel()}`);
  }
  function zeigeFaden() {
    $("faden").innerHTML = `<span class="wort">Faden</span>` + Array.from({ length: FADEN },
      (_, i) => `<i class="${i < pa.faden ? "" : "leer"}">${SPULE}</i>`).join("");
    $("faden").setAttribute("aria-label", `Faden für noch ${pa.faden} Fehlwürfe`);
  }
  function zeigeNetze() {
    $("netze").innerHTML = "";
    $("blatt").classList.toggle("viele", pa.netze.length > 3); // am Handy quer dann zwei Reihen
    pa.netze.forEach((n, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "netz" + (i === wahl ? " an" : "") + (n.fang !== null ? " weg" : "");
      b.disabled = n.fang !== null;
      b.setAttribute("aria-pressed", String(i === wahl));
      b.setAttribute("aria-label", NETZE[n.art].name + (n.fang !== null ? `, ${n.fang} gefangen` : ""));
      b.innerHTML = `${sinnbild(n.art)}<span class="wort">${NETZE[n.art].name}</span>${n.fang !== null ? `<em>${n.fang}</em>` : ""}`;
      b.addEventListener("click", () => waehle(i));
      $("netze").append(b);
    });
  }
  function zeigeTasten() {
    const e = punkte.length === 4 && !keinViereck(punkte.map((p) => p.ort));
    $("fangen").disabled = laeuft || !e || wahl < 0;
    const neustart = !punkte.length && !geschafft && !nurHier && (pa.zug > 0 || pa.faden < FADEN);
    if (neustart && $("leeren").textContent !== "Neustart") neustartAb = performance.now() + 700;
    $("leeren").textContent = neustart ? "Neustart" : "Leeren";
    $("leeren").disabled = laeuft || (!punkte.length && !neustart);
    $("fertig").hidden = !geschafft || vorbei;
    $("fertig").disabled = laeuft;
  }
  function zeigePfosten() {
    const e = ecken(),
      liste = e.map((p) => punkte[nrBei(p)]),
      viereck = punkte.length === 4 && !keinViereck(e);
    s.pfosten(liste, viereck);
    zeichne.pfosten(liste.map((p, i) => ({ name: ECKE[i], ort: p.ort })), zieht ? liste.findIndex((p) => p.nr === zieht.nr) : -1, belegt());
    zeigeTasten();
  }
  /** Ein Tierchen je Schwarm trägt den Pfeil: das mit dem meisten Platz drum herum */
  function zeigePfeile() {
    if (!lage.pfeile || vorbei) return zeichne.pfeile([]);
    const frei = pa.wuermer.filter((v) => !v.weg),
      voll = belegt(),
      liste = [];
    lage.pfeile.forEach((_, art) => {
      const p = pfeil(pa, art);
      let best = null;
      for (const v of frei.filter((x) => x.s === art)) {
        const nach = [v.ort[0] + p[0], v.ort[1] + p[1]], knick = [nach[0], v.ort[1]];
        let enge = [v.ort, nach, knick].reduce((e, q) => e + (q[0] ? 0 : 3) + (q[1] ? 0 : 5), 0); // auf den Achsen schlecht zu sehen
        for (const q of voll)
          if (q !== v.ort) for (const [z, g] of [[nach, 3], [knick, 1], [[(v.ort[0] + nach[0]) / 2, (v.ort[1] + nach[1]) / 2], 2]]) enge += g / (0.2
            + (q[0] - z[0]) ** 2 + (q[1] - z[1]) ** 2);
        for (const o of liste) enge += 6 / (0.3 + Math.hypot(o.nach[0] - nach[0], o.nach[1] - nach[1]));
        if (!best || enge < best.enge) best = { enge, von: v.ort, nach, art };
      }
      if (best) liste.push(best);
    });
    zeichne.pfeile(liste);
  }
  const fehlerWeg = () => (zeichne.fehler(null), zeichne.figur(null));

  // ------------------------------------------------------------ Handeln
  function waehle(i) {
    if (laeuft || vorbei || pa.netze[i].fang !== null) return;
    if (nurHier?.netz !== undefined && nurHier.netz !== i) return;
    klang.tipp();
    wahl = wahl === i && !nurHier ? -1 : i;
    fehlerWeg();
    zeigeNetze();
    zeigeTasten();
    viereckHinweis() || grundsatz();
  }
  /** Vier Pfosten, aber kein Viereck: gleich sagen, warum. Das kostet nichts */
  function viereckHinweis() {
    const k = punkte.length === 4 && keinViereck(punkte.map((p) => p.ort));
    if (!k) return false;
    if (k.art === "reihe") r.satz(`${k.punkte.slice(0, 2).map(alsPunkt).join(", ")} und ${alsPunkt(k.punkte[2])} liegen auf einer Geraden. So entsteht kein Viereck.`, true);
    else r.satz(`Der Pfosten bei ${alsPunkt(k.punkte[0])} steht zu weit innen. So bekommt das Netz eine Delle.`, true);
    return true;
  }
  function stecke(p) {
    punkte.push({ nr: nummer++, ort: p, seit: performance.now() });
    klang.ton(330 + punkte.length * 70, { dauer: 0.12, staerke: 0.1, art: "triangle" });
    klang.klack();
  }
  function geaendert() {
    fehlerWeg();
    zeigePfosten();
    if (!zieht) viereckHinweis() || (punkte.length === 4 && wahl < 0 ? r.satz("Wähle jetzt das Netz, das zu deinem Viereck passt.") : grundsatz());
  }
  function zuPunkt(e) {
    const g = s.gitter(e);
    if (!g) return null;
    const [X, Y] = lage.feld, p = g.map(Math.round);
    if (g[0] < -0.75 || g[1] < -0.75 || g[0] > X + 0.75 || g[1] > Y + 0.75) return null;
    return [Math.min(X, Math.max(0, p[0])), Math.min(Y, Math.max(0, p[1]))].map((z) => z + 0);
  }
  r.hoer($("bild"), "pointerdown", (e) => {
    if (laeuft || vorbei || zieht || e.button > 0) return;
    const p = zuPunkt(e);
    if (!p) return;
    const da = punkte[nrBei(p)]; // der nächste Gitterpunkt entscheidet, sonst greift man am Handy den Nachbarn
    if (nurHier) {
      if (da || !fehlt()) return;
      if (!nurHier.punkte.some((q) => String(q) === String(p))) {
        nurHier.hilf = true;
        klang.tipp();
        return r.satz(`Das ist der Punkt ${alsPunkt(p)}. Gesucht ist ${alsPunkt(fehlt())}.`, true);
      }
      stecke(p);
      if (!fehlt() && nurHier.dann) nurHier = { punkte: nurHier.dann }; // gleich weiter, die Karte folgt erst einen Moment später
      return geaendert();
    }
    if (da) zieht = { nr: da.nr, neu: false, bewegt: false, id: e.pointerId };
    else {
      if (igelBei(p)) return klang.tipp(), r.satz(`Bei ${alsPunkt(p)} schläft ein Igel. Dort kann kein Pfosten stehen.`, true);
      if (punkte.length === 4) return r.satz("Alle vier Pfosten stehen. Ziehe einen weiter oder tippe ihn an, um ihn wegzunehmen.", true);
      stecke(p);
      zieht = { nr: punkte.at(-1).nr, neu: true, bewegt: false, id: e.pointerId };
    }
    try {
      $("bild").setPointerCapture(e.pointerId);
    } catch {
      // künstliche Ereignisse haben keinen Zeiger
    }
    geaendert();
  });
  r.hoer($("bild"), "pointermove", (e) => {
    if (!zieht || e.pointerId !== zieht.id) return;
    const p = zuPunkt(e), q = punkte.find((x) => x.nr === zieht.nr);
    if (!p || !q || (p[0] === q.ort[0] && p[1] === q.ort[1]) || nrBei(p) >= 0 || igelBei(p)) return;
    q.ort = p;
    zieht.bewegt = true;
    klang.ton(520, { dauer: 0.04, staerke: 0.05, art: "triangle" });
    geaendert();
  });
  const los = (e) => {
    if (!zieht || e.pointerId !== zieht.id) return;
    const { nr, neu, bewegt } = zieht;
    zieht = null;
    const frisch = performance.now() - (punkte.find((p) => p.nr === nr)?.seit ?? 0) < 350; // Doppeltipp beim Stecken
    if (!neu && !bewegt && !frisch && e.type === "pointerup") {
      punkte = punkte.filter((p) => p.nr !== nr); // Tipp auf einen Pfosten nimmt ihn weg
      klang.tipp();
    }
    geaendert();
  };
  r.hoer($("bild"), "pointerup", los);
  r.hoer($("bild"), "pointercancel", los);
  r.hoer($("leeren"), "click", () => {
    if (laeuft || nurHier) return;
    if (!punkte.length) {
      if (performance.now() < neustartAb) return;
      klang.tipp();
      return beginne(lage);
    }
    klang.tipp();
    punkte = [];
    geaendert();
  });
  r.hoer($("fangen"), "click", () => void fange());
  r.hoer($("fertig"), "click", () => !laeuft && (klang.tipp(), beendePartie()));

  /** Zeichen an der Figur: gleiche Seiten, Parallelen, rechte Winkel */
  function zeichen(e) {
    const gleich = [0, 0, 0, 0], par = [0, 0, 0, 0], vorwaerts = [true, true, false, false];
    let n = 0;
    for (let i = 0; i < 4; i++) {
      if (gleich[i]) continue;
      const mit = [0, 1, 2, 3].filter((j) => gleichLang(e, i, j));
      if (mit.length > 1) (n++, mit.forEach((j) => (gleich[j] = n)));
    }
    const rechte = [0, 1, 2, 3].filter((i) => rechterWinkel(e, i));
    if (rechte.length < 4) [0, 1].forEach((i) => parallel(e, i, i + 2) && (par[i] = par[i + 2] = i + 1));
    // Alle vier Seiten gleich: Parallelen wegen der Übersicht weglassen
    if (n === 1 && gleich.every(Boolean)) par.fill(0);
    return { gleich: par.some(Boolean) ? [0, 0, 0, 0] : gleich, parallel: par, vorwaerts, rechte };
  }

  async function fange() {
    if (laeuft || vorbei || $("fangen").disabled) return;
    if (nurHier && !nurHier.fangen) return;
    const meine = ++lauf, weg = () => meine !== lauf;
    laeuft = true;
    const art = pa.netze[wahl].art,
      vorher = pa.wuermer.map((v) => v.ort),
      zuege = lage.pfeile ? pa.wuermer.filter((v) => !v.weg).map((v) => ({ nr: v.nr, p: pfeil(pa, v.s) })) : [],
      e = wirf(pa, wahl, punkte.map((p) => p.ort));
    zeigeTasten();
    fehlerWeg();
    if (e.art === "form") {
      zeichne.pfosten([]);
      klang.wusch();
      await s.spanne(e.ecken, 0.3);
      if (weg()) return;
      fehlwurf.form++;
      klang.ton(500, { dauer: 0.12, bis: 260, art: "triangle" });
      [0, 1, 2, 3].forEach((i) => klang.ton(1200 + 260 * (i % 2), { dauer: 0.07, staerke: 0.05, nach: 0.25 + i * 0.09 }));
      await s.verheddere(e.ecken);
      if (weg()) return;
      zeigeFaden();
      zeigePfosten();
      zeichne.fehler(e.grund.seiten.map((x) => x.map((i) => e.ecken[i])), e.grund.art === "winkel" ? e.ecken[e.grund.ecke] : null);
      r.satz(grundText(e.grund, e.ecken), true);
    } else if (e.art === "igel") {
      zeichne.pfosten([]);
      klang.wusch();
      await s.spanne(e.ecken, 0.3);
      if (weg()) return;
      fehlwurf.igel++;
      const g = e.igel[0];
      klang.ton(700, { dauer: 0.18, bis: 950, art: "square", staerke: 0.05 });
      klang.rausch({ dauer: 0.35, staerke: 0.22, von: 2600, bis: 500, nach: 0.3 });
      await s.wecke(pa.igel.indexOf(g), g.ort);
      if (weg()) return;
      zeigeFaden();
      zeigePfosten();
      r.satz(`Der Igel bei ${alsPunkt(g.ort)} liegt ${e.rand ? "auf dem Rand des Netzes" : "im Netz"}. Er wacht auf und reißt ein Loch hinein.`,
        true);
    } else {
      if (zuege.length) {
        klang.rausch({ dauer: 0.7, staerke: 0.07, von: 900, bis: 2600 });
        zeichne.pfeile([]);
        await s.ziehe(zuege.map(({ nr, p }) => ({ nr, nach: [vorher[nr][0] + p[0], vorher[nr][1] + p[1]] })), 0.75);
        if (weg()) return;
      }
      klang.wusch();
      await s.spanne(e.ecken, 0.38);
      if (weg()) return;
      zeichne.pfosten([]);
      zeichne.figur(e.ecken, NETZE[e.figur].name, zeichen(e.ecken));
      [0, 1, 2].forEach((i) => klang.ton(392 * 2 ** (i * 0.33), { dauer: 0.16, staerke: 0.05, nach: i * 0.05 }));
      await s.w.warte(0.75);
      if (weg()) return;
      zeichne.figur(null);
      punkte = [];
      await s.fange(e.ecken, e.nummern, () => (klang.wumms(), klang.rausch({ dauer: 0.25, staerke: 0.16, von: 1800, bis: 400 })), (i) => {
        imGlas++;
        klang.fang(i);
        zeigeStand();
      });
      if (weg()) return;
      s.pfosten([], false);
      wahl = -1;
      const auch = e.figur !== art ? ` ${NETZE[e.figur].ein[0].toUpperCase() + NETZE[e.figur].ein.slice(1)} ist auch ${NETZE[art].ein}.` : "",
        n = e.nummern.length,
        zug = lage.pfeile?.length > 1 ? "zogen die Schwärme weiter" : zuege.length ? `zog der Schwarm ${schritte(zuege[0].p)} weiter` : "";
      let satz = n ? `${wuermchen(n)} gefangen.` : "Im Netz war nichts.";
      if (zug && e.vorher > n && (geschafft || pa.gefangen < ziel()))
        satz += ` Vorher ${e.vorher === 1 ? "saß" : "saßen"} dort ${e.vorher}, dann ${zug}.`;
      else if (zug && !n) satz += ` Vor dem Fang ${zug}.`;
      else if (n) satz += auch;
      if (!geschafft && pa.gefangen >= ziel()) {
        geschafft = true;
        melde.geschafft?.();
        klang.jubel();
        satz += " Das Ziel ist erreicht.";
      }
      r.satz(satz, true);
      zeigeNetze();
      zeigePfeile();
      zeigePfosten();
    }
    laeuft = false;
    zeigeTasten();
    if (e.art === "fang" && !geschafft && !fertig(pa)) void pruefeAussicht();
    if (fertig(pa)) {
      await s.w.warte(e.art === "fang" ? 0.7 : 1.6);
      if (!weg()) beendePartie();
    }
  }

  /** Sagt ehrlich, wenn die letzten ein oder zwei Netze nicht mehr reichen. Rechnet erst, wenn das Bild wieder steht */
  async function pruefeAussicht() {
    const meine = lauf, offen = pa.netze.filter((n) => n.fang === null).length;
    if (verloren || offen > 2) return;
    await new Promise((gut) => setTimeout(gut, 60));
    if (meine !== lauf || vorbei || gehtNoch(pa)) return;
    verloren = `Mit ${offen > 1 ? "den letzten beiden Netzen" : "dem letzten Netz"} ist das Ziel nicht mehr zu schaffen.`;
    if (wahl < 0 && !punkte.length) r.satz(`${$("satz").innerHTML} ${verloren}`, true);
  }

  function beendePartie() {
    if (vorbei) return;
    fuehrungWeg();
    r.hilfe({}); // im Ergebnis gibt es nichts zu erklären
    vorbei = true;
    lauf++;
    laeuft = false;
    punkte = [];
    s.pfosten([], false);
    zeichne.leer();
    zeigeTasten();
    const alle = pa.wuermer.length, n = pa.gefangen;
    const nochmal = { text: "Noch einmal", tu: () => beginne(lage) },
      weiter = { text: ort.letztes ? "Zur Übersicht" : "Weiter", tu: einmal(() => melde.weiter?.()) };
    if (geschafft) {
      s.feier();
      const alt = r.lies();
      let text = n === alle ? `Alle ${wuermchen(alle)} waren im Glas. Nun fliegen sie wieder frei.`
        : `${n} von ${wuermchen(alle).replace("Tiere", "Tieren")} waren im Glas. Bestwert: ${alle}`;
      if (level.zufall) {
        const volle = (alt.volle ?? 0) + (n === alle ? 1 : 0);
        r.merke({ volle });
        if (volle) text += `<br>Nächte, in denen du alle gefangen hast: ${volle}`;
        r.ende({ titel: "Geschafft", text, knoepfe: [weiter, nochmal, { text: "Neue Lage", haupt: true, tu: () => beginne(wuerfle()) }] });
      } else {
        const bisher = alt.rekord?.[level.id] ?? 0;
        r.merke({ rekord: { ...alt.rekord, [level.id]: Math.max(bisher, n) } });
        if (bisher > n) text += `<br>Dein Rekord: ${bisher}`;
        r.ende({ titel: "Geschafft", text, knoepfe: [nochmal, { ...weiter, haupt: true }] });
      }
    } else {
      melde.versuch?.();
      klang.schade();
      const gruende = [];
      if (fehlwurf.form) gruende.push(`${mal(fehlwurf.form)} passte das Viereck nicht zum Netz`);
      if (fehlwurf.igel) gruende.push(`${mal(fehlwurf.igel)} lag ein Igel im Netz`);
      const warum = gruende.join(" und "),
        wenig = pa.netze.filter((q) => q.fang !== null).sort((a, b) => a.fang - b.fang)[0];
      const text = pa.faden <= 0
        ? `Der Faden ist aufgebraucht: ${warum}.`
        : `Dir ${ziel() - n === 1 ? "fehlt" : "fehlen"} ${wuermchen(ziel() - n)} bis zum Ziel. ${wenig.fang
          ? `Im ${NETZE[wenig.art].netz} ${wenig.fang === 1 ? "war" : "waren"} nur ${wenig.fang}.` : `Das ${NETZE[wenig.art].netz} blieb leer.`}`;
      const knoepfe = [{ ...nochmal, haupt: true }];
      if (level.zufall) knoepfe.unshift({ text: "Neue Lage", tu: () => beginne(wuerfle()) });
      r.ende({ titel: `${wuermchen(n)} im Glas`, text, knoepfe });
    }
  }

  // ------------------------------------------------------------ Beginn
  const wuerfle = () => erzeuge(neueSaat(), level.wuerfel);
  /** Eine laufende Führung oder offene Karte wegräumen, auch beim Levelwechsel mittendrin */
  function fuehrungWeg() {
    $("skip").click(); // beendet r.fuehre
    $("karte").hidden = $("ring").hidden = $("auswahl").hidden = true;
    $("hilfe").setAttribute("aria-expanded", "false");
    nurHier = null;
    s.platz(null);
  }
  function beginne(neu) {
    lauf++;
    partie++;
    lage = neu;
    pa = neuePartie(lage);
    Object.assign(fehlwurf, { form: 0, igel: 0 });
    punkte = [];
    wahl = -1;
    laeuft = vorbei = geschafft = false;
    zieht = null;
    verloren = "";
    imGlas = 0;
    fuehrungWeg();
    r.hilfe({ tipp: level.tipp, erklaerung: () => void einfuehrung() });
    r.ende(null);
    $("laub").hidden = !lage.versteckt;
    if (lage.versteckt) $("laub").innerHTML = `<span>Igel im Laub</span><span class="mathe">${lage.versteckt.map((p) => `<span>${alsPunkt(p)}</span>`).join(" ")}</span>`;
    zeigeStand();
    zeigeFaden();
    zeigeNetze();
    grundsatz();
    zeichne.leer();
    s.baue({ feld: lage.feld, wuermer: pa.wuermer, igel: pa.igel });
    zeichne.achsen(lage.feld);
    zeigePfosten();
    zeigePfeile();
  }
  r.beiMass(() => zeichne.neu());

  const mathe = (p) => `<span class="mathe">${alsPunkt(p)}</span>`,
    fehlt = () => nurHier?.punkte?.find((p) => nrBei(p) < 0);
  /** Einführung im ersten Level: Das Kind fängt mit dem Rechtecknetz die erste Gruppe */
  async function einfuehrung() {
    if (level.id !== "netze-1" || pa.zug || pa.faden < FADEN) return erklaerung(); // eine begonnene Partie bleibt stehen
    beginne(level.lage);
    const m = level.lage.muster[0].ecken,
      meine = partie,
      kasten = (p) => {
        const q = s.schirm(p), g = Math.min(25, 0.4 * (s.schirm([1, 0]).x - s.schirm([0, 0]).x)); // halbe Seite des Rings
        return { x: q.x - g, y: q.y - g, b: 2 * g, h: 2 * g };
      },
      liste = [
        { text: "Auf den Gitterpunkten sitzen Würmchen. Fange sie mit deinen Netzen und lass die Igel schlafen.", weiter: "Weiter" },
        { text: "Wähle zuerst ein Netz. Nimm das Rechteck.", ziel: () => $("netze").children[0], start: () => (nurHier = { netz: 0 }),
          fertig: () => wahl === 0 },
        { text: `Stecke einen Pfosten bei ${mathe(m[0])}. Die erste Zahl zählt nach rechts, die zweite nach oben.`,
          ziel: () => kasten(m[0]), start: () => (nurHier = { punkte: [m[0]], dann: m }), fertig: () => punkte.length > 0 },
        // Hier liest das Kind selbst, der Ring hilft erst nach einem falschen Punkt
        { text: `Jetzt die anderen drei Pfosten: ${mathe(m[1])}, ${mathe(m[2])} und ${mathe(m[3])}.`,
          ziel: () => (nurHier?.hilf && fehlt() ? kasten(fehlt()) : null), start: () => (nurHier = { punkte: m }), fertig: () => punkte.length > 3 },
        { text: "Das Rechteck ist fertig, alle Winkel sind rechte Winkel. Jetzt fangen.", ziel: () => $("fangen"),
          start: () => (nurHier = { fangen: true }), fertig: () => pa.zug > 0 && !laeuft },
        { text: "Jedes Netz geht nur einmal. Passt das Viereck nicht oder liegt ein Igel darin, kostet das Faden.", weiter: "Weiterspielen" },
      ];
    karteFrei(true);
    await r.fuehre(liste);
    if (partie !== meine || vorbei) return;
    nurHier = null;
    karteFrei(false);
    zeigeTasten();
    if (!laeuft) grundsatz();
  }
  /** Platz für die Erklärkarte neben oder über dem Feld. Am Handy quer steht sie im Bedienfeld (spiel.css) */
  function karteFrei(auf) {
    const rem = parseFloat(getComputedStyle($("blatt")).fontSize);
    s.platz(auf && !matchMedia("(orientation: landscape) and (max-height: 500px)").matches ? { b: 24 * rem + 16, h: 9.6 * rem } : null);
    zeichne.neu();
  }
  // Der Tipp kommt aus dem Rahmen: Platz machen, solange die Karte offen ist
  r.hoer($("tipp"), "click", () => karteFrei(true));
  r.hoer($("karte-weiter"), "click", () => $("karte").hidden && karteFrei(false));
  /** Erklärung der späteren Level: kurz, ohne die Partie anzufassen */
  async function erklaerung() {
    const p = lage.pfeile, meine = partie;
    karteFrei(true);
    await r.fuehre([
      { text: "Wähle ein Netz und stecke vier Pfosten. Ein Pfosten lässt sich ziehen, ein Tipp darauf nimmt ihn weg.", ziel: () => $("netze"),
        weiter: "Weiter" },
      ...(p ? [{ text: `Drückst du auf Fangen, fliegt ${p.length > 1 ? "jeder Schwarm" : "der Schwarm"} zuerst um seinen Pfeil weiter. Erst dann schnappt das Netz zu.`, weiter: "Weiter" },
        { text: "Alle Tiere einer Art fliegen gleich weit wie das mit dem Pfeil. Beim nächsten Fang geht es zurück.", weiter: "Weiter" }] : []),
      ...(lage.versteckt ? [{ text: "Einige Igel schlafen unter Laub. Ihre Koordinaten stehen im Bedienfeld.", ziel: () => $("laub"),
        weiter: "Weiter" }] : []),
      { text: "Passt das Viereck nicht zum Netz oder liegt ein Igel darin, kostet das eine Rolle Faden.", ziel: () => $("faden"),
        weiter: "Weiterspielen" },
    ]);
    if (partie === meine && !vorbei && $("karte").hidden) karteFrei(false);
  }

  function starte(neu, neuOrt = {}) {
    level = neu;
    ort = neuOrt;
    r.titel(level.name, ort.nummer);
    beginne(level.zufall ? wuerfle() : level.lage);
    if (ort.erklaeren) void einfuehrung();
  }

  const probe = {
    stand: () => ({
      level: level?.id, phase: vorbei ? "ende" : laeuft ? "laeuft" : "bereit", gefangen: pa?.gefangen, imGlas, ziel: lage?.ziel, faden: pa?.faden,
        zug: pa?.zug,
      geschafft, wahl, punkte: punkte.map((p) => p.ort), feld: lage?.feld, satz: $("satz").textContent, fuehrt: r.fuehrt(), raffer,
    }),
    raffer: (x) => s.w.raffer((raffer = x)),
    lage: () => lage,
    bei: (p) => s.schirm(p),
    stecke(art, liste) {
      const i = pa.netze.findIndex((n) => n.art === art && n.fang === null);
      if (wahl !== i) waehle(i);
      punkte = [];
      liste.forEach(stecke);
      geaendert();
    },
    fange,
    /** Kamera nah an einen Ausschnitt setzen: Mitte in Gitterkoordinaten, halbe Breite */
    nah: (x, y, g) => (s.w.kamera.near = 1) && s.w.zeige({ min: [x - g, 0, -y * 1.305 - g * 0.6], max: [x + g, 0.2, -y * 1.305 + g * 0.6],
      richtung: [0, 0.766, 0.643], rand: 0 }),
    szene: s,
    async loese() {
      const meine = lage;
      while (!vorbei && lage === meine) {
        const m = lage.muster[pa.zug];
        probe.stecke(m.art, m.ecken);
        await fange();
      }
      return probe.stand();
    },
  };
  return { starte, probe, beende: () => void lauf++ };
}
