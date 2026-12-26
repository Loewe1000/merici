// Ablauf und Bedienung: Stein wählen, anlegen oder passen, der Maulwurf antwortet, am Ende fällt die Schlange.
import { baueSchreibweise } from "../../spielwerk/schreibweise.js";
import { neueSaat } from "../../spielwerk/zufall.js";
import { aufSteinen, termeVon } from "./leveldaten.js";
import * as R from "./regeln.js";
import { feinste, gesprochen, groesse, istHoch, satzHtml, term } from "./schrift.js";
import { setzeBrueche, setzeThema, wert } from "./thema.js";
import * as W from "./worte.js";

const STEIN = '<svg viewBox="0 0 12 22" aria-hidden="true"><rect x="1" y="1" width="10" height="20" rx="2.5"/><path d="M2 11H10"/></svg>',
  KOPF = '<svg class="kurz" viewBox="0 0 24 24" aria-hidden="true"><circle cx="7.5" cy="11" r="4.2"/>' +
    '<circle cx="16.5" cy="11" r="4.2"/>' +
    '<path d="M11.4 10.4q.6-.6 1.2 0M9.5 18.5q2.5 1.6 5 0"/></svg>';

export function baueSpiel(r, sz, thema, optionen = {}) {
  const { $ } = r,
    { w, er } = sz;
  let level = null,
    ort = {},
    lage = null, // Steine der Partie
    p = null, // laufende Partie (regeln.js)
    phase = "aus", // ich | zieht | er | steht | faellt | ende
    lauf = 0,
    plaetze = [], // Nummern in der Hand, null: Lücke
    wahl = null, // gewählter Stein
    zug = null, // laufendes Ziehen mit dem Finger
    nurStein = null, // Einführung: Diese Steine dürfen gewählt werden
    fehlt = [], // Terme auf der Tafel
    erHand = [],
    zugTipp = null, // { nr, … } genannter Zug, einmal je Partie
    getippt = 0,
    erst = null, // Saat aus der Prüfung
    kurz = false, // Umformungen ohne die Schritte, die man inzwischen im Kopf macht
    terme = []; // alles, was im Level auf Steinen stehen kann, auch in den nächsten Partien. So bleibt das Bedienfeld gleich hoch
  const brueche = thema.brueche ? baueSchreibweise(r, optionen, neuBeschriftet) : null;
  const wieOft = new Map(); // so oft wurde ein Level schon gespielt: Jede weitere Partie hat andere Zahlen
  $("feld").innerHTML = '<div id="hand" role="group" aria-label="Deine Steine"></div><button id="passen" type="button">Passen</button>';
  $("schilder").innerHTML = '<div id="sagt" hidden></div>' +
    '<button id="lupe" class="taste" type="button" hidden>Seine Steine</button><div id="blick" hidden></div>';
  const ziele = R.SEITEN.map((seite) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "ziel";
    b.hidden = true;
    b.setAttribute("aria-label", `an Ende ${W.ENDE[seite]} anlegen`);
    r.hoer(b, "click", (e) => e.detail === 0 && wahl !== null && void lege(wahl, seite));
    const schild = document.createElement("button");
    schild.type = "button";
    schild.className = "ende";
    schild.hidden = true;
    r.hoer(schild, "click", (e) => e.detail === 0 && aufsEnde(seite));
    $("schilder").append(b, schild);
    return { seite, b, schild };
  });

  const winzig = () => $("blatt").clientHeight < 500 || $("blatt").clientWidth < 560;
  /** Am Handy stehen die beiden offenen Enden zusätzlich groß über dem Bedienfeld */
  function stelleEnden() {
    const an = !!p && winzig() && ["ich", "zieht", "er"].includes(phase),
      f = r.frei(),
      pult = mass($("pult")),
      // nach dem Drehen kann das Bedienfeld höher sein, als die Bühne weiß
      unten = pult.b < f.b ? f.y + f.h : Math.min(f.y + f.h, pult.oben);
    for (const { seite, schild } of ziele) {
      schild.hidden = !an;
      if (!an) continue;
      const t = R.ende(p, seite);
      schild.innerHTML = `${W.schild(seite)}${term(t)}`;
      schild.setAttribute("aria-label", `Ende ${W.ENDE[seite]}: ${gesprochen(t)}`);
      schild.classList.toggle("an", phase === "ich" && wahl !== null);
    }
    if (!an) return;
    // A links, B rechts. Läge ein Schild dann auf dem freien Platz des anderen Endes, tauschen beide die Seiten.
    const x = (schild, links) => (links ? f.x + 6 : f.x + f.b - 6 - schild.offsetWidth),
      deckt = (z, links, anderer) => {
        const q = sz.platzRect(anderer.seite),
          l = x(z.schild, links);
        return Math.max(0, Math.min(l + z.schild.offsetWidth, q.x + q.b) - Math.max(l, q.x))
          * Math.max(0, Math.min(unten, q.y + q.h) - Math.max(unten - 48, q.y));
      },
      flaeche = (tausch) => ziele.reduce((n, z, i) => n + deckt(z, (z.seite === "links") !== tausch, ziele[1 - i]), 0),
      tausch = flaeche(false) > 0 && flaeche(true) < flaeche(false);
    for (const { seite, schild } of ziele)
      Object.assign(schild.style, { left: x(schild, (seite === "links") !== tausch) + "px", top: unten - 48 + "px" });
  }

  /**
   * Zeile über den Steinen. Passt sie nicht in den freigehaltenen Platz, kommt die kürzere Fassung, dann kleinere Schrift.
   * So wächst das Bedienfeld nie, egal wie lang die Terme sind und in welchem Browser. → Nummer der genommenen Fassung, −1: keine passt
   */
  function sage(fassungen, meldung = true) {
    const s = $("satz"),
      alt = s.style.minHeight,
      liste = [fassungen].flat();
    liste.push(...[0.94, 0.88, 0.82, 0.76].map((g) => `<span style="font-size:${g}em">${liste.at(-1)}</span>`));
    s.classList.toggle("meldung", meldung);
    s.style.minHeight = "";
    const platz = Math.max(parseFloat(getComputedStyle(s).minHeight), parseFloat(alt) || 0) + 0.5;
    Object.assign(s.style, { minHeight: "0", flex: "none" });
    const nr = liste.findIndex((x) => {
      s.innerHTML = x;
      return s.offsetHeight <= platz;
    });
    Object.assign(s.style, { minHeight: alt, flex: "" });
    r.satz(liste.at(nr), meldung);
    return nr;
  }
  /** Meldung in der langen und in der kurzen Fassung. In Leveln mit kurz gibt es nur die kurze */
  const berichte = (f) => sage(kurz ? [f(true)] : [f(false), f(true)]);

  // ---------- Hand ----------
  const steinInnen = (s) => s.map((t) => `<span class="h">${term(t)}</span>`).join("");
  function zeichneHand() {
    const dran = phase === "ich";
    $("hand").innerHTML = plaetze.map((i) =>
      i === null ? '<i class="luecke"></i>'
        : `<button type="button" class="stein${i === wahl ? " an" : ""}" data-stein="${i}" aria-pressed="${i === wahl}" ` +
          `aria-label="${p.steine[i].map(gesprochen).join(", ")}">${steinInnen(p.steine[i])}</button>`).join("");
    $("feld").classList.toggle("warten", !dran);
    knopf();
    passeHand();
  }
  function knopf() {
    const steht = phase === "steht";
    $("passen").textContent = steht || phase === "faellt" ? "Umstoßen" : "Passen";
    $("passen").classList.toggle("los", steht || phase === "faellt");
    $("feld").classList.toggle("stoss", steht || phase === "faellt");
    $("passen").style.visibility = phase === "faellt" ? "hidden" : "";
    $("passen").disabled = !(phase === "ich" || steht) || !!nurStein;
  }
  /**
   * Spalten und Schriftgröße passend zum Platz. Die Hälften liegen nebeneinander wie auf dem Tisch, nur am Handy übereinander.
   * Kurze Terme passen quer in eine Reihe, für lange sind es zwei (level.reihen, sonst zwei bei kurz).
   * Die Höhe ist in beiden Fällen von Anfang an frei, ebenso Platz für zwei gezogene Steine: Kommt einer dazu, rührt sich kein anderer.
   */
  function passeHand() {
    const H = $("hand");
    if (!H.offsetWidth || !plaetze.length) return;
    const n = Math.max(plaetze.length, lage.ich.length + 2),
      eng = winzig(),
      quer = $("blatt").clientWidth > $("blatt").clientHeight,
      reihe = quer && !eng && (level.reihen ?? (kurz ? 2 : 1)) === 1,
      drei = !quer && !eng;
    const ordne = (drei) => {
      // lange Terme brauchen die Breite dringender als den Platz für den zweiten gezogenen Stein
      const zahl = level.lang && quer && !eng ? Math.max(plaetze.length, Math.min(8, n)) : n,
        zeilen = drei || (eng && quer) ? 3 : 2,
        soll = reihe ? zahl : Math.max(3, eng && !quer && !drei ? 4 : 3, Math.ceil((eng ? plaetze.length : zahl) / zeilen));
      H.classList.toggle("drei", drei);
      H.style.setProperty("--spalten", soll);
      H.classList.toggle("eine", reihe);
      H.classList.toggle("lang", !!level.lang);
    };
    ordne(drei);
    let hoch = eng;
    if (eng && hatHohe()) {
      // Brüche nebeneinander brauchen Breite: hochkant dafür drei Zeilen zu drei Steinen
      const ueber = kleinste(H, true, terme);
      if (!quer) ordne(true);
      hoch = ueber >= kleinste(H, false, terme);
      if (hoch) ordne(drei);
    }
    if (kachel(plaetze.find((i) => i !== null))) passeSteine(H, hoch, [...lage.ich, ...lage.rest].flatMap((s) => (typeof s === "string" ? s.split("|") : s)));
  }
  const hatHohe = () => terme.some(istHoch),
    stelle = (e, hoch) => e.querySelectorAll(".stein").forEach((s) => s.classList.toggle("hoch", hoch)),
    // lange Terme dürfen näher an den Rand
    px = (t, x, hoch) => groesse(t, x.offsetWidth * (level.lang ? 1.06 : 1), x.offsetHeight, hoch ? 0.78 : 0.56);
  /** kleinste Schrift dieser Terme, wenn die Hälften übereinander (hoch) oder nebeneinander liegen */
  function kleinste(e, hoch, dieser) {
    stelle(e, hoch);
    const feld = e.querySelector(".stein .h");
    return feld ? Math.min(...dieser.map((t) => px(t, feld, hoch) * feinste(t))) : 0;
  }
  /**
   * In einer Partie sind die Schriften höchstens 1,3-mal so groß wie die kleinste. hoch: Die Hälften liegen übereinander.
   * dabei: alle Terme, die noch dazukommen können. So ändert ein gezogener Stein die Schrift der anderen nicht
   */
  function passeSteine(e, hoch, dabei) {
    stelle(e, hoch);
    const alle = [...e.querySelectorAll(".stein")].flatMap((s) => [...s.children].map((x, i) => [x, px(p.steine[+s.dataset.stein][i], x, hoch)])),
      grenze = 1.3 * Math.min(...dabei.map((t) => px(t, alle[0][0], hoch)));
    for (const [x, g] of alle) x.style.fontSize = Math.min(g, grenze).toFixed(1) + "px";
  }
  const kachel = (i) => $("hand").querySelector(`[data-stein="${i}"]`);
  /** Mitte und Breite eines Elements in Pixeln der Bühne */
  function mass(e) {
    const q = e.getBoundingClientRect(),
      o = $("blatt").getBoundingClientRect();
    return { x: q.left - o.left + q.width / 2, y: q.top - o.top + q.height / 2, b: q.width, oben: q.top - o.top };
  }
  const handOrt = (i) => mass(kachel(i) ?? $("hand"));
  function waehle(i) {
    if (i !== null && nurStein && !nurStein.includes(i)) return;
    if (i !== wahl) r.klang.tipp();
    wahl = i;
    for (const b of $("hand").querySelectorAll(".stein")) {
      const an = +b.dataset.stein === i;
      b.classList.toggle("an", an);
      b.setAttribute("aria-pressed", an);
    }
    zeigeZiele();
  }
  function zeigeZiele(nah = null) {
    const an = phase === "ich" && wahl !== null;
    sz.plaetze(an, nah);
    for (const z of ziele) z.b.hidden = !an;
    stelleEnden();
  }
  w.jeBild(() => {
    if (!p || phase === "aus") return;
    if (!ziele[0].b.hidden)
      for (const z of ziele) {
        const q = sz.platzRect(z.seite);
        Object.assign(z.b.style, { left: q.x + q.b / 2 + "px", top: q.y + q.h / 2 + "px", width: q.b + "px", height: q.h + "px" });
      }
    if (!$("sagt").hidden) {
      const q = sz.kopfOrt(),
        oben = r.frei().y + $("sagt").offsetHeight + 4;
      Object.assign($("sagt").style, { left: q.x + "px", top: Math.max(oben, q.y) + "px" });
    }
  });

  // ---------- Zeiger ----------
  const punkt = (e) => {
    const o = $("blatt").getBoundingClientRect();
    return { x: e.clientX - o.left, y: e.clientY - o.top };
  };
  /** nächster freier Platz unter dem Finger, mit Spielraum rundherum */
  function platzBei({ x, y }, luft) {
    let best = null;
    for (const seite of R.SEITEN) {
      const q = sz.platzRect(seite),
        d = Math.hypot(Math.max(0, Math.abs(x - q.x - q.b / 2) - q.b / 2), Math.max(0, Math.abs(y - q.y - q.h / 2) - q.h / 2));
      if (d < luft && (!best || d < best.d)) best = { seite, d };
    }
    return best?.seite ?? null;
  }
  const schildBei = ({ x, y }) => ziele.find(({ schild: s }) => !s.hidden && Math.abs(x - s.offsetLeft - s.offsetWidth / 2) < s.offsetWidth / 2 + 6
    && Math.abs(y - s.offsetTop - s.offsetHeight / 2) < s.offsetHeight / 2 + 6)?.seite ?? null;
  function aufsEnde(seite) {
    if (phase !== "ich") return;
    if (wahl !== null) void lege(wahl, seite);
    else if (!nurStein) sage("Wähle zuerst unten einen Stein, dann tippe auf ein Ende.");
  }
  /** Die offene Hälfte selbst zählt auch als Ziel */
  function endeBei({ x, y }) {
    return R.SEITEN.find((s) => {
      const q = sz.endeRect(s);
      return x > q.x - 6 && x < q.x + q.b + 6 && y > q.y - 6 && y < q.y + q.h + 6;
    }) ?? null;
  }
  r.hoer($("blatt"), "pointerdown", (e) => {
    if ((e.button ?? 0) > 0) return;
    getippt++;
    if (!$("blick").hidden && !e.target.closest("#lupe")) return void ($("blick").hidden = true);
    const s = e.target.closest?.("#hand .stein");
    if (s) {
      const i = +s.dataset.stein,
        war = wahl === i;
      waehle(i);
      if (wahl !== i) return;
      zug = { id: e.pointerId, i, war, ...punkt(e), geist: null };
      try {
        $("blatt").setPointerCapture(e.pointerId);
      } catch {
        // Zeiger schon wieder weg
      }
      return;
    }
    if (e.target !== $("bild") && !e.target.closest?.(".ziel, .ende")) return;
    if (phase === "steht") return void stosse();
    if (phase !== "ich") return;
    const q = punkt(e),
      seite = schildBei(q) ?? endeBei(q) ?? platzBei(q, 40);
    if (seite) aufsEnde(seite);
  });
  r.hoer($("blatt"), "pointermove", (e) => {
    if (!zug || e.pointerId !== zug.id) return;
    const q = punkt(e);
    if (!zug.geist) {
      if (Math.hypot(q.x - zug.x, q.y - zug.y) < 24) return;
      const s = kachel(zug.i);
      if (!s) return void (zug = null);
      const g = s.cloneNode(true);
      g.id = "geist";
      g.classList.remove("an");
      Object.assign(g.style, { width: s.offsetWidth + "px", height: s.offsetHeight + "px" });
      $("blatt").append(g);
      s.classList.add("zieht");
      zug.geist = g;
    }
    Object.assign(zug.geist.style, { left: q.x + "px", top: q.y + "px" });
    if (phase === "ich") sz.plaetze(true, schildBei(q) ?? platzBei({ x: q.x, y: q.y - 14 }, 60));
  });
  function lasseLos(e, abbruch) {
    if (!zug || (e && e.pointerId !== zug.id)) return;
    const z = zug,
      q = e ? punkt(e) : null;
    zug = null;
    kachel(z.i)?.classList.remove("zieht");
    if (!z.geist) return void (z.war && !abbruch && waehle(null));
    const b = z.geist.offsetWidth;
    z.geist.remove();
    const seite = !abbruch && phase === "ich" ? (schildBei(q) ?? platzBei({ x: q.x, y: q.y - 14 }, 60) ?? endeBei(q)) : null;
    if (seite) void lege(z.i, seite, { x: q.x, y: q.y - 8, b, gezogen: true });
    else zeigeZiele();
  }
  r.hoer($("blatt"), "pointerup", (e) => lasseLos(e, false));
  r.hoer($("blatt"), "pointercancel", (e) => lasseLos(e, true));
  r.hoer($("hand"), "click", (e) => {
    const s = e.target.closest(".stein");
    if (e.detail === 0 && s) waehle(wahl === +s.dataset.stein ? null : +s.dataset.stein); // Tastatur
  });
  let zuletzt = 0;
  r.hoer($("passen"), "click", (e) => {
    if (e.timeStamp - zuletzt < 500) return;
    zuletzt = e.timeStamp;
    if (phase === "steht") void stosse();
    else void passe();
  });

  // ---------- Seine Steine oder die Tafel groß, wenn sie im Bild zu klein sind ----------
  function stelleLupe() {
    const terme = level && !level.verdeckt && p ? p.hand.er.flatMap((i) => p.steine[i]) : [],
      klein = terme.length && ["ich", "zieht", "er"].includes(phase) && Math.min(...terme.map(sz.halterSchrift)) < (winzig() ? 14 : 16.5);
    const tafel = !!level?.verdeckt && fehlt.length > 0 && winzig() && ["ich", "zieht", "er"].includes(phase); // am Handy ist sie zu klein
    $("lupe").hidden = !klein && !tafel;
    $("lupe").textContent = tafel ? "Tafel" : "Seine Steine";
    $("lupe").classList.toggle("schiefer", tafel);
    if (!klein && !tafel) return void ($("blick").hidden = true);
    const q = sz.tafelRect(),
      f = r.frei(),
      oben = tafel ? q.y + q.h / 2 : sz.halterRect().y - 24, // seine Steine bleiben frei
      halb = $("lupe").offsetWidth / 2 + 6;
    Object.assign($("lupe").style, { left: Math.min(f.x + f.b - halb, q.x + q.b / 2) + "px", top: Math.max(f.y + 24, oben) + "px" });
  }
  r.hoer($("lupe"), "click", () => {
    r.klang.tipp();
    const b = $("blick");
    b.hidden = !b.hidden;
    if (b.hidden) return;
    b.innerHTML = level.verdeckt ? `<p>Der Maulwurf hat nichts für:</p>${fehlt.map((t) => `<span class="fehlt">${term(t)}</span>`).join("")}`
      : `<p>Seine Steine</p>${p.hand.er.map((i) => `<span class="stein" data-stein="${i}">${steinInnen(p.steine[i])}</span>`).join("")}`;
    const f = r.frei();
    Object.assign(b.style, { top: f.y + 4 + "px", left: f.x + 8 + "px", width: f.b - 16 + "px" });
    b.classList.toggle("breit", hatHohe() && $("blatt").clientHeight > $("blatt").clientWidth);
    if (level.verdeckt) return;
    const seine = p.hand.er.flatMap((i) => p.steine[i]);
    passeSteine(b, kleinste(b, true, seine) >= kleinste(b, false, seine), seine);
  });
  // Beim Drehen des Geräts zuerst die Hand ordnen: Danach misst der Rahmen, wie hoch das Bedienfeld ist
  r.hoer(window, "resize", () => p && phase !== "aus" && passeHand());
  r.beiMass(() => {
    if (!p) return;
    passeHand();
    stelleLupe();
    stelleEnden();
  });

  // ---------- Stand ----------
  function zaehle() {
    const wer = phase === "ich" || phase === "zieht" ? "ich" : phase === "er" ? "er" : "";
    const teil = (s, sagt, name) =>
      `<span class="seite${wer === s ? " dran" : ""}" aria-label="${sagt} noch ${p.hand[s].length} Steine">` +
      `${name} ${STEIN}<b>${p.hand[s].length}</b></span>`;
    r.zaehler(teil("ich", "Du hast", "Du") + teil("er", "Der Maulwurf hat", `<span class="lang">Maulwurf</span>${KOPF}`));
  }
  function setzePhase(neu) {
    phase = neu;
    $("feld").classList.toggle("warten", neu !== "ich");
    knopf();
    zeigeZiele();
    zaehle();
    stelleLupe();
  }
  /** Zeit zum Lesen, ein Tippen geht sofort weiter */
  async function lies(s) {
    const t = getippt,
      ende = w.zeit() + s;
    while (w.zeit() < ende && t === getippt) await w.warte(0.04);
  }

  // ---------- Züge des Kindes ----------
  async function lege(i, seite, von = null) {
    if (phase !== "ich" || !p.hand.ich.includes(i)) return;
    if (nurStein && seite !== "rechts") return;
    const meine = lauf,
      start = von ?? handOrt(i),
      an = R.ende(p, seite),
      e = R.lege(p, i, seite);
    setzePhase("zieht");
    wahl = null;
    if (e.ok) {
      plaetze[plaetze.indexOf(i)] = null;
      zeichneHand();
      zaehle();
      const ganz = p.reihe[seite === "links" ? 0 : p.reihe.length - 1];
      er.schau(0, -0.5);
      await sz.lege(i, seite, ganz.dreh, start, wert(an));
      if (meine !== lauf) return;
      berichte((k) => W.naht(an, p.steine[i][e.haelfte], k));
      await lies(p.fertig ? 0.9 : 1.25);
      if (meine !== lauf) return;
      return weiter(meine);
    }
    kachel(i)?.classList.add("weg");
    er.schau(0, -0.5);
    await sz.daneben(i, seite, start, () => handOrt(i));
    if (meine !== lauf) return;
    zeichneHand();
    r.klang.schade();
    er.laune("froh");
    berichte((k) => W.daneben(seite, an, p.steine[i], e.gezogen !== null, k));
    return folge(e, meine);
  }
  /** Nach einem Irrtum: ein Stein vom Rest kommt in die Hand, ohne Rest ist der Maulwurf dran */
  async function folge({ gezogen }, meine) {
    if (gezogen !== null) {
      const frei = plaetze.indexOf(null);
      if (frei >= 0) plaetze[frei] = gezogen;
      else plaetze.push(gezogen);
      zeichneHand();
      kachel(gezogen).classList.add("weg");
      await sz.zieh(gezogen, p.rest.length, () => handOrt(gezogen));
      if (meine !== lauf) return;
      kachel(gezogen)?.classList.remove("weg");
      r.klang.klack();
      er.laune("ruhig");
      return setzePhase("ich");
    }
    await lies(2.4);
    if (meine !== lauf) return;
    er.laune("ruhig");
    weiter(meine);
  }
  async function passe() {
    if (phase !== "ich" || nurStein) return;
    const meine = lauf,
      e = R.passe(p);
    waehle(null);
    setzePhase("zieht");
    r.klang.ton(230, { dauer: 0.12, staerke: 0.14, bis: 180, art: "triangle" });
    if (e.verpasst) {
      sage(W.verpasst(e.verpasst.seite, e.gezogen !== null));
      er.laune("froh");
      return folge(e, meine);
    }
    sage("Stimmt, keiner deiner Steine passt an ein Ende.");
    await lies(1.2);
    if (meine === lauf) weiter(meine);
  }
  function weiter(meine) {
    if (p.fertig) return void (p.fertig.sieger === "ich" ? sieg(meine) : verloren(meine));
    if (p.dran === "er") return void erZug(meine);
    setzePhase("ich");
  }

  // ---------- Zug des Maulwurfs ----------
  async function erZug(meine) {
    setzePhase("er");
    er.laune("denkt");
    er.schau(-0.3, -0.7);
    await w.warte(0.32);
    er.schau(0.35, -0.7);
    await w.warte(0.3);
    if (meine !== lauf) return;
    const z = R.maulwurfZug(p, level.maulwurf, level.saat ?? lage.saat);
    if (!z) {
      const enden = R.SEITEN.map((s) => R.ende(p, s));
      R.passe(p);
      fehlt = R.tafelTerme(p.verlauf);
      sz.tafel(fehlt.slice(0, 6));
      sage(W.erPasst(enden));
      er.laune("aerger");
      er.schau(0, 0.2);
      $("sagt").textContent = "Ich passe";
      $("sagt").hidden = false;
      r.klang.ton(196, { dauer: 0.2, staerke: 0.14, bis: 150, art: "triangle" });
      await lies(1.5);
      if (meine !== lauf) return;
      $("sagt").hidden = true;
      er.laune("ruhig");
      return weiter(meine);
    }
    const an = R.ende(p, z.seite),
      e = R.lege(p, z.i, z.seite);
    er.laune("ruhig");
    er.schau(0, -0.8);
    await sz.lege(z.i, z.seite, p.reihe[z.seite === "links" ? 0 : p.reihe.length - 1].dreh, null, wert(an));
    if (meine !== lauf) return;
    zaehle();
    berichte((k) => W.erLegt(z.seite, an, p.steine[z.i][e.haelfte], k));
    er.schau(0, -0.2);
    if (p.fertig) await lies(1.3);
    if (meine === lauf) weiter(meine);
  }

  // ---------- Ergebnis ----------
  const noch = () => ({ text: "Noch einmal", tu: () => void beginne() }),
    naechste = () => ({ text: ort.letztes ? "Zur Übersicht" : "Weiter", tu: () => r.melde.weiter?.(), haupt: true }),
    neueLage = () => ({ text: "Neue Steine", tu: () => void beginne(), haupt: true });
  async function sieg(meine) {
    r.melde.geschafft?.();
    let mehr = "";
    const sauber = !p.verlauf.some((v) => v.wer === "ich" && (v.art === "fehler" || v.verpasst));
    if (sauber) mehr = " Du hast keinen Zug übersehen und nie falsch angelegt.";
    if (level.zufall) {
      const serie = (r.lies().serie ?? 0) + 1,
        rekord = Math.max(serie, r.lies().rekord ?? 0);
      r.merke({ serie, rekord });
      if (serie > 1) mehr = ` Das war Sieg ${serie} in Folge${rekord > serie ? `, dein Rekord ist ${rekord}` : ""}.`;
    }
    const text = W.siegText(p) + mehr;
    setzePhase("faellt");
    r.karteZu();
    sage(W.siegText(p));
    r.klang.jubel();
    er.laune("staunt");
    er.schau(0, 0);
    await lies(1.4);
    if (meine !== lauf) return;
    await sz.stelleAuf();
    if (meine !== lauf) return;
    sage("Er hat dir die Schlange aufgestellt. Stoß sie um.");
    setzePhase("steht");
    fertigText = text;
  }
  let fertigText = "";
  async function stosse() {
    if (phase !== "steht") return;
    const meine = lauf,
      ab = getippt;
    setzePhase("faellt");
    sage(W.siegText(p));
    await sz.stosse(() => (getippt > ab + 1 ? 3 : 1));
    if (meine !== lauf) return;
    phase = "ende";
    zaehle();
    r.ende({ titel: "Gewonnen", text: fertigText, knoepfe: level.zufall ? [neueLage()] : [noch(), naechste()] });
  }
  async function verloren(meine) {
    setzePhase("ende");
    r.karteZu();
    r.melde.versuch?.();
    if (level.zufall) r.merke({ serie: 0 });
    er.laune("froh");
    er.schau(0, 0.3);
    er.huepf();
    sage(W.verlustText(p));
    r.klang.schade();
    await lies(1.7);
    if (meine !== lauf) return;
    const e = R.rueckblick(p);
    r.ende({
      titel: "Der Maulwurf gewinnt",
      text: W.verlustText(p) + " " + W.rueckblickText(e, p.steine),
      knoepfe: [level.zufall ? neueLage() : { ...noch(), haupt: true }],
    });
    er.laune("ruhig");
    if (level.verdeckt) await sz.decke(true);
    if (!e || meine !== lauf) return;
    if (level.verdeckt) sz.tafel(R.tafelTerme(p.verlauf.slice(0, e.k)).slice(0, 6)); // was das Kind damals wissen konnte
    await sz.zurueck(e.vor, { erHand });
    if (meine !== lauf || !e.besser) return;
    const q = R.kopie(e.vor),
      f = r.frei(),
      an = R.ende(q, e.besser.seite);
    R.lege(q, e.besser.i, e.besser.seite);
    await sz.lege(e.besser.i, e.besser.seite, q.reihe[e.besser.seite === "links" ? 0 : q.reihe.length - 1].dreh,
      { x: f.x + f.b / 2, y: f.y + f.h, b: 120 }, wert(an));
    if (meine === lauf) sz.betone(e.besser.i);
  }

  // ---------- Beginn ----------
  /** Beim nächsten Mal passen die Steine genauso aneinander, sehen aber anders aus. Das steht dabei */
  const aufgabe = () => (lage === level.lage || level.zufall ? level.text : "Jetzt mit anderen Zahlen. " + (lage.text ?? level.text));
  /** gleiche: diese Steine noch einmal (nur für Prüfungen), sonst die nächste Partie des Levels */
  async function beginne(gleiche = null, sofort = false) {
    const meine = ++lauf;
    w.stopp();
    sz.stopp();
    lasseLos(null, true);
    r.ende(null);
    if (r.fuehrt()) r.karteZu(); // die Einführung gehört zur Partie davor
    $("sagt").hidden = $("blick").hidden = true;
    const mal = wieOft.get(level.id) ?? 0;
    if (gleiche) lage = gleiche;
    else if (level.zufall) {
      const saat = erst ?? neueSaat();
      lage = { ...R.zufallsLage(level, level.formen, saat), saat: (saat % 9973) + 1 };
    } else lage = mal ? R.andereZahlen(level.lage, level.saetze, mal) : level.lage;
    if (!gleiche) wieOft.set(level.id, mal + 1);
    erst = null;
    p = R.neuePartie(lage);
    plaetze = [...p.hand.ich];
    erHand = [...p.hand.er];
    wahl = null;
    nurStein = null;
    fehlt = [];
    zugTipp = null;
    r.hilfe({}); // neue Partie: Die Tipps fangen wieder vorn an
    r.hilfe(hilfe());
    setzePhase("zieht");
    zeichneHand();
    sage(satzHtml(aufgabe()), false);
    er.laune("ruhig");
    er.schau(0, -0.3);
    const nr = ort.nummer ?? 1;
    await sz.neu(p, { verdeckt: level.verdeckt, wertVon: (i, h) => wert(p.steine[i][h]), bild: thema.bild?.(nr) ?? [] }, sofort);
    if (meine !== lauf) return;
    setzePhase("ich");
  }

  // ---------- Hilfe ----------
  function hilfe() {
    const dran = (f) => () => (phase === "ich" ? f() : "Warte, bis du dran bist, dann hilft dieser Tipp."),
      enden = () => R.SEITEN.map((s) => R.ende(p, s));
    return {
      tipp: [
        satzHtml((brueche?.art() === "unecht" && level.tippUnecht) || level.tipp),
        {
          text: dran(() => W.tippLage(...enden())),
        },
        {
          text: dran(() => {
            const nr = p.verlauf.length;
            if (zugTipp && zugTipp.nr !== nr) return W.tippVerbraucht(...enden());
            const rat = zugTipp?.rat ?? R.rat(p, !level.verdeckt);
            zugTipp = { nr, rat };
            return W.tippZug(rat, rat.zug && p.steine[rat.zug.i]);
          }),
          ziel: () => (phase === "ich" && zugTipp?.nr === p.verlauf.length && zugTipp.rat.zug ? kachel(zugTipp.rat.zug.i) : null),
        },
      ],
      erklaerung: () => void fuehre(),
      mehr: [{ text: "Neu beginnen", tu: () => (r.karteZu(), void beginne()) }, ...(brueche?.mehr(termeVon(level)) ?? [])],
    };
  }
  /** Brüche über 1 in der anderen Schreibweise: Die Partie läuft weiter, nur die Beschriftung wechselt */
  function neuBeschriftet() {
    setzeBrueche(brueche.art());
    r.hilfe(hilfe());
    sz.beschrifte(p.steine);
    if (level.verdeckt) sz.tafel(fehlt.slice(0, 6));
    $("blick").hidden = true;
    zeichneHand();
    stelleEnden();
    if (phase !== "ende") sage(satzHtml(aufgabe()), false);
  }
  const wenn = async (f) => {
    while (!f()) await new Promise((o) => setTimeout(o, 60));
  };
  async function fuehre() {
    /** Karte geht von selbst weiter, wenn das Kind einfach weiterspielt: nach so vielen Zügen, seine mitgezählt */
    const spielt = (zuege) => {
      const ab = p.verlauf.length;
      return () => p.verlauf.length > ab + zuege;
    };
    const passen = { text: "Passt keiner deiner Steine, tippe auf „Passen“. " +
        "Irrst du dich dabei oder legst du falsch an, ziehst du einen Stein dazu.",
        ziel: () => $("passen"), weiter: "Weiter" },
      stand = { text: "Wer zuerst alle Steine los ist, gewinnt. " +
        "Kann keiner mehr legen, gewinnt, wer weniger hat. Hier steht, wie viele es noch sind.",
        ziel: () => $("zaehler"), weiter: "Los" };
    if (level.id !== thema.einfuehrung?.level || lage !== level.lage || p.verlauf.length || ["ende", "steht", "faellt"].includes(phase)) {
      await r.fuehre([
        { text: `Leg an Ende ${W.schild("links")} oder ${W.schild("rechts")} der Schlange an, ${W.passend()}. ` +
            "Wähle unten einen Stein und tippe auf das Ende, oder zieh ihn hin.",
          ziel: () => $("hand"), weiter: "Weiter", fertig: spielt(1) },
        { ...passen, fertig: spielt(3) },
        { ...stand, fertig: spielt(5) },
      ]);
      return;
    }
    const meine = lauf,
      drin = () => meine === lauf;
    const an = R.ende(p, "rechts"),
      gut = R.zuege(p, "ich").filter((z) => z.seite === "rechts").map((z) => z.i),
      passt = p.steine[gut[0]][R.haelfte(p, gut[0], "rechts")];
    nurStein = gut;
    knopf();
    await wenn(() => !drin() || phase === "ich");
    if (!drin()) return;
    const ganz = await r.fuehre([
      { text: `Beim Domino legt man an, was zusammenpasst. Hier passt zusammen, ${W.passend()}.`, ziel: () => sz.steinRect(0),
        weiter: "Weiter" },
      { text: `An Ende ${W.schild("rechts")} steht ${term(an)}. ${thema.einfuehrung.grund()}<br>` +
          `${W.naht(an, passt, false)}<br>Wähle einen Stein mit ${term(passt)}.`,
        ziel: () => (wahl === null ? kachel(gut[0]) : null), fertig: () => !drin() || nurStein?.includes(wahl) || p.verlauf.length > 0 },
      { text: `Tippe auf den freien Platz ${W.schild("rechts")}, oder zieh den Stein dorthin.`, ziel: () => sz.platzRect("rechts"),
        fertig: () => !drin()
        || p.verlauf.length > 0 },
    ]);
    if (!drin()) return;
    nurStein = null;
    knopf();
    if (!ganz) return;
    await wenn(() => !drin() || (phase === "ich" && p.verlauf.length > 1));
    if (drin()) await r.fuehre([{ ...passen, fertig: spielt(1) }, { ...stand, fertig: spielt(3) }]);
  }
  // Karten an der Stelle, an der sie Enden, freie Plätze, Schlange und seine Steine am wenigsten verdecken.
  // Am Handy hochkant liegen sie über der Zeile im Bedienfeld, direkt über der Hand: Dort steht nichts, was man gerade braucht
  r.karteOrt((b) => {
    if (!p || phase === "aus") return null;
    const f = r.frei(),
      ganz = f.b < 560,
      hoehe = (breite) => {
        $("karte").style.width = breite + "px";
        return $("karte").offsetHeight;
      };
    if (ganz && $("hand").offsetHeight && $("blatt").clientHeight > 500) {
      const y = mass($("hand")).y - $("hand").offsetHeight / 2 - hoehe(f.b - 16) - 10;
      // die beiden Enden rücken so lange über die Karte
      $("blatt").style.setProperty("--hoch", Math.min(0, y - f.y - f.h) + "px");
      return { x: f.x + 8, y, b: f.b - 16 };
    }
    const wichtig = [...R.SEITEN.flatMap((s) => [{ ...sz.endeRect(s), g: 12 }, { ...sz.platzRect(s), g: 8 }]),
        { ...sz.halterRect(), g: level.verdeckt ? 0.3 : 2 }],
      ueber = (von, lang, qVon, qLang) => Math.max(0, Math.min(von + lang, qVon + qLang) - Math.max(von, qVon));
    let best = null;
    // erst schmal, dann breit und dafür flacher
    const breiten = ganz ? [f.b - 16] : [Math.max(b, Math.min(f.b * 0.55, 640)), Math.max(f.b * 0.76, Math.min(f.b - 16, 860))];
    for (const [n, breite] of breiten.entries()) {
      const h = hoehe(breite);
      for (const [k, x] of [f.x + (f.b - breite) / 2, f.x + 8, f.x + f.b - breite - 8].entries())
        for (const [oben, y] of [f.y + f.h - h - 4, f.y + 6].entries()) {
          const deckt = wichtig.reduce((s, q) => s + q.g * ueber(x, breite, q.x, q.b) * ueber(y, h, q.y, q.h), k + n * 50 + oben * 900);
          if (!best || deckt < best.deckt) best = { x, y, b: breite, deckt };
        }
    }
    hoehe(best.b);
    return best;
  });

  const spiel = {
    starte(neu, wo = {}) {
      setzeThema(thema); // erst hier: Beim Wechsel zwischen zwei Domino-Spielen kann das alte noch laden
      if (brueche) setzeBrueche(brueche.art());
      level = neu;
      ort = wo;
      kurz = !!level.kurz;
      terme = aufSteinen(level);
      $("pult").classList.toggle("hohe", hatHohe());
      r.karteZu();
      sage(satzHtml(level.text), false); // vor dem Titel: Ab da misst der Rahmen, ob das Bedienfeld wächst
      r.titel(level.name, ort.nummer);
      r.hilfe(hilfe());
      void beginne();
      if (ort.erklaeren) void fuehre();
      else if (level.karte) void r.karte(W.karte(level.karte), { knopf: "Los" });
    },
    beende() {
      lauf++;
      phase = "aus";
    },
    probe: {
      stand: () => ({ level: level?.id, phase, ich: p?.hand.ich.length, er: p?.hand.er.length, reihe: p?.reihe.length, rest: p?.rest.length,
        dran: p?.dran,
        fertig: p?.fertig, wahl, plaetze: [...plaetze], verlauf: p?.verlauf.length, szene: sz.zahl(), fehlt, kannIch: phase === "ich"
          ? R.zuege(p).length : null }),
      raffer: (x) => w.raffer(x),
      saat(n) {
        erst = n;
        void beginne();
      },
      zug: () => R.bester(p)[0] ?? null,
      /** ein Stein, der an diese Seite nicht passt */
      falsch: () => p.hand.ich.flatMap((i) => R.SEITEN.map((seite) => ({ i, seite }))).find((z) => R.haelfte(p, z.i, z.seite) < 0) ?? null,
      waehle: (i) => waehle(i),
      platz: (seite) => sz.platzRect(seite),
      kachel: (i) => handOrt(i),
      lege: (i, seite) => lege(i, seite),
      passe: () => passe(),
      stosse: () => stosse(),
      /** spielt bis zum Sieg über dieselben Wege wie das Kind. bis: nur so viele eigene Züge */
      async loese(bis = 99) {
        r.karteZu();
        let n = 0;
        for (let k = 0; k < 3000; k++) {
          if (phase === "ich") {
            if (n++ >= bis) return false;
            const z = R.bester(p)[0];
            if (z) await lege(z.i, z.seite);
            else await passe();
          } else if (phase === "steht") {
            if (bis < 99) return false;
            await stosse();
          } else if (phase === "ende" && !$("ende").hidden) {
            if (p.fertig?.sieger === "ich") return true;
            await beginne(lage);
          }
          await w.warte(0.05);
        }
        return false;
      },
      /** lässt das Kind schlecht spielen, bis die Partie verloren ist */
      async verliere() {
        r.karteZu();
        for (let k = 0; k < 3000 && !(phase === "ende"); k++) {
          if (phase === "ich") {
            const z = R.bester(p).at(-1);
            if (z) await lege(z.i, z.seite);
            else await passe();
          } else if (phase === "steht") return false;
          await w.warte(0.05);
        }
        return p.fertig?.sieger === "er";
      },
      sz,
      teile: { R, W, sage },
    },
  };
  return spiel;
}
