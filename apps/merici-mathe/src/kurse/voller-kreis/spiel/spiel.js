// Ablauf und Bedienung: Ecke wählen, an eine Blüte legen, Rudi zieht, Ergebnis mit Rückblick.
import { formel, MINUS } from "../../spielwerk/satz.js";
import { neueSaat, wuerfel } from "../../spielwerk/zufall.js";
import { baueAlbum, bild, packe } from "./album.js";
import { PAARE } from "./form.js";
import { baueNotiz } from "./notiz.js";
import * as R from "./regeln.js";
import { bruch, tippFuer } from "./tipps.js";
import { GLEICH, NAME, REGEL, tippLage, tippZug } from "./worte.js";
import { rand, schriftFuer, skizze, zeichneTeil } from "./zeichnung.js";

const BLUME = '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M12 12C7 9 8 2.5 12 2.5S17 9 12 12C17.500 9.500 22 13 21 17S14 17 12 12C10 17 4 20.500 3 17S6.500 9.500 12 12Z"/></svg>';
/** Formel mit Gradzeichen, das nah an der Zahl steht */
const winkel = (html) => formel(html.replaceAll("°", '<span class="grad">°</span>')),
  grad = (x) => winkel(x + "°"),
  gesetzt = (text) => text.replace(/\d+°/g, winkel),
  /** Text eines Tipps: Die offene Rechnung steht in einer eigenen Zeile */
  tippText = (text) => {
    const [worte, rechnung] = text.split("\n");
    return gesetzt(worte) + (rechnung ? "<br>" + winkel(rechnung.replaceAll(" − ", op(MINUS)).replaceAll(" : ", op(":"))) : "");
  },
  op = (z) => `<span class="op">${z}</span>`,
  SPAETER = "Dieses Teil kommt erst nach Rudis Zug in die Auslage.";
/** Rechnung zu einer unbeschrifteten Ecke, "" wenn nichts zu rechnen war */
function rechenweg(t, e) {
  const q = R.rechnung(t, e);
  if (!q || q.gleich) return "";
  const summe = [q.von, ...q.minus].map((x) => x + "°").join(op(MINUS));
  return winkel((q.durch ? (q.minus.length ? `(${summe})` : summe) + op(":") + q.durch : summe) + op("=") + q.w + "°");
}

export function baueSpiel(r, sz) {
  const { $ } = r,
    { w } = sz;
  let level = null,
    ort = {},
    lage = null,
    p = null,
    phase = "aus", // ich | zieht | rudi | ende
    lauf = 0,
    wahl = null, // { platz, ecke }
    zug = null, // laufendes Ziehen
    verlauf = [],
    fertig = false,
    erst = {},
    lektion = null, // Einführung: nur dieser Zug zählt { platz, ecke, b }. notiz: Es geht um die Notiz, legen kommt danach
    bunt = false, // gleich lange Seiten farbig: erst in Leveln, in denen es Figuren mit solchen Seiten gibt
    hinweis = null, // vom Tipp gezeigt, bis zum nächsten Zug: { b, plaetze, ecke }
    tippOffen = 0, // Stufe des offenen Tipps
    tippWartet = false, // der offene Tipp sagt nur, dass Rudi dran ist
    verraten = [], // Ecken, die ein Tipp gezeigt hat (tipps.js). Im Rätsel zählen alle Versuche zusammen
    gemerkt = null; // Tipp auf ein Teil, bevor das Kind dran war: { teil, i, ecke }
  const auslage = $("auslage"),
    album = baueAlbum(r),
    rest = [0, 1, 2].map(() => schild("rest")),
    wem = [0, 1, 2].map(() => schild("wem"));
  function schild(art) {
    const e = document.createElement("div");
    e.className = art;
    e.hidden = true;
    $("schilder").append(e);
    return e;
  }

  let eigenes = []; // Meldung zum letzten eigenen Zug, bleibt stehen, bis das Kind wieder tippt. Dahinter nur die Rechnung
  const sage = (html, meldung) => r.satz(`<span>${html}</span>`, meldung);
  /** Erste Fassung, die in die im Stil reservierten Zeilen passt, sonst die letzte. So wächst das Bedienfeld nicht */
  function sagePassend(fassungen) {
    const e = $("satz"),
      stil = getComputedStyle(e),
      hoch = parseFloat(stil.lineHeight) * stil.getPropertyValue("--zeilen") + 4,
      probe = e.cloneNode();
    Object.assign(probe.style, { position: "absolute", visibility: "hidden", minHeight: 0, width: e.clientWidth + "px" });
    probe.classList.add("meldung");
    e.after(probe);
    const passt = fassungen.find((f) => ((probe.innerHTML = f), probe.offsetHeight <= hoch));
    probe.remove();
    r.satz(passt ?? fassungen.at(-1), true);
  }
  /** Rudis Zug unter oder neben der eigenen Rechnung. Reicht der Platz nicht, wird die eigene kürzer oder entfällt */
  const sageRudi = (html) => sagePassend([...eigenes.map((mein) => `<span class="meins">${mein}</span> <span>${html}</span>`), `<span>${html}</span>`]);

  // ---------- Auslage ----------
  let schrift = 20;
  const male = (t, b, h, s, ecke, zeig, notizen) => zeichneTeil(t, b, h, s, ecke, bunt, zeig, notizen),
    /** Teil auf Platz i. Der letzte Platz gehört dem Teil, das als Nächstes kommt */
    teilAn = (i) => (i === p.auslage.length ? p.naechstes : p.auslage[i]),
    feldVon = (i) => auslage.children[i].querySelector(".skizze"),
    punkteIn = (i) => skizze(teilAn(i), feldVon(i).clientWidth, feldVon(i).clientHeight, rand(schrift)),
    notiz = baueNotiz(r, {
      mitte: () => (wahl ? platzOrt(wahl.platz).x : 0),
      geaendert: () => wahl && zeichnePlatz(wahl.platz),
    });
  r.beiMass(notiz.lage);
  /** Notieren kann man, sobald eine Ecke ohne Zahl gewählt ist. Im ersten Level erst, wenn das Kind Notizen kennt */
  function stelleNotiz() {
    const t = phase === "ich" && wahl && teilAn(wahl.platz),
      geht = t && !t.zeigt.includes(wahl.ecke) && (lektion ? lektion.notiz : level.id !== "voll-1" || r.lies().notiz);
    notiz.fuer(geht ? t : null, wahl?.ecke);
  }
  /** Ein Teil in seinen Platz zeichnen, darunter sein Name. Die Schriftgröße kommt vom Platz, damit Zahlen überall gleich groß sind */
  function zeichnePlatz(i, neu = false) {
    const e = auslage.children[i],
      t = p.auslage[i];
    if (!e) return;
    if (i === p.auslage.length) return zeichneNaechstes(e, neu);
    const zeig = !!hinweis?.plaetze.includes(i),
      klassen = { leer: !t, an: wahl?.platz === i, neu, hinweis: zeig };
    e.className = ["platz", ...Object.keys(klassen).filter((k) => klassen[k])].join(" ");
    if (!t || !e.clientWidth) return void (e.innerHTML = "");
    schrift = schriftFuer(e.clientWidth, e.clientHeight * 0.88);
    e.innerHTML = `<div class="skizze"></div><span class="name">${NAME[t.art]}</span>`;
    fuelleFeld(i, t, zeig ? hinweis.ecke : -1);
  }
  /** Skizze mit einem Knopf je Ecke */
  function fuelleFeld(i, t, zeig) {
    const feld = feldVon(i),
      b = feld.clientWidth,
      h = feld.clientHeight,
      punkte = punkteIn(i),
      mein = notiz.an(t);
    feld.innerHTML =
      male(t, b, h, schrift, wahl?.platz === i ? wahl.ecke : -1, zeig, mein) +
      punkte
        .map(([x, y], k) => {
          const m = [punkte.reduce((s, q) => s + q[0], 0) / punkte.length, punkte.reduce((s, q) => s + q[1], 0) / punkte.length],
            l = Math.hypot(m[0] - x, m[1] - y) || 1,
            q = [x + ((m[0] - x) / l) * 20, y + ((m[1] - y) / l) * 20],
            text = `${NAME[t.art]}, Ecke ${k + 1}, ${t.zeigt.includes(k) ? t.w[k] + " Grad" : mein[k] ? `Notiz ${mein[k]} Grad` : "ohne Angabe"}`;
          return `<button class="ecke" type="button" data-ecke="${k}" aria-label="${text}"
            style="left:${q[0].toFixed(0)}px;top:${q[1].toFixed(0)}px"></button>`;
        })
        .join("");
  }
  /** Das Teil, das nach Rudis Zug dazukommt: Winkel notieren geht, nehmen noch nicht */
  function zeichneNaechstes(e, neu) {
    const i = p.auslage.length;
    e.className = "platz naechstes" + (wahl?.platz === i ? " an" : "") + (neu ? " neu" : "");
    e.innerHTML = `<span class="gleich">Als Nächstes</span><div class="skizze"></div><span class="name">${NAME[p.naechstes.art]}</span>`;
    if (feldVon(i).clientHeight) fuelleFeld(i, p.naechstes, -1);
  }
  /** Neue Teile zeigen. Das angekündigte rutscht aus seinem Platz in die Auslage, erst danach erscheint das übernächste */
  function fuelleNach(neu, kommt) {
    const von = kommt && auslage.children[p.auslage.length].getBoundingClientRect(),
      nr = p.auslage.indexOf(kommt);
    zeichneAuslage([...neu.filter((i) => i !== nr), p.auslage.length]);
    if (!kommt || nr < 0 || w.ruhig) return;
    const e = auslage.children[nr],
      q = e.getBoundingClientRect();
    e.style.zIndex = 2;
    const lauf = feldVon(nr).animate([{ transform: `translate(${von.left - q.left}px, ${von.top - q.top}px)` }, { transform: "none" }],
      { duration: 380, easing: "ease-in-out" });
    lauf.onfinish = () => (e.style.zIndex = "");
    e.lastChild.animate([{ opacity: 0 }, { opacity: 0, offset: 0.7 }, { opacity: 1 }], { duration: 480 }); // der Name erst, wenn das Teil da ist
  }
  function zeichneAuslage(neu = []) {
    const n = p.auslage.length + (p.naechstes ? 1 : 0);
    if (auslage.children.length !== n) auslage.innerHTML = '<div class="platz"></div>'.repeat(n);
    auslage.className = (["", "", "", "", "vier", "fuenf", "sechs"][n] ?? "") + (phase === "ich" ? "" : " warten");
    for (let i = 0; i < n; i++) zeichnePlatz(i, neu.includes(i));
  }
  const setzePhase = (neu) => ((phase = neu), auslage.classList.toggle("warten", neu !== "ich"));
  /** Nächste Ecke des Teils zum Zeiger */
  function eckeBei(i, x, y) {
    const q = feldVon(i).getBoundingClientRect(),
      l = punkteIn(i).map(([a, b]) => Math.hypot(a - (x - q.left), b - (y - q.top)));
    return l.indexOf(Math.min(...l));
  }
  function waehle(platz, ecke, still = false) {
    if (phase !== "ich" || !teilAn(platz)) return;
    const alt = wahl;
    wahl = { platz, ecke };
    stelleNotiz();
    if (alt && alt.platz !== platz) zeichnePlatz(alt.platz);
    zeichnePlatz(platz);
    r.klang.tipp();
    const t = teilAn(platz);
    if (!lektion && !still)
      sage(gesetzt(!t.zeigt.includes(ecke) ? REGEL[t.art] : t === p.naechstes ? SPAETER : "Tippe auf die Blüte, in die diese Ecke soll."));
  }
  /** Mitte des Platzes in Pixeln der Bühne */
  function platzOrt(i) {
    const q = auslage.children[i].getBoundingClientRect(),
      o = $("bild").getBoundingClientRect();
    return { x: q.left + q.width / 2 - o.left, y: q.top + q.height / 2 - o.top };
  }

  r.hoer(auslage, "pointerdown", (e) => {
    if (zug || (e.button ?? 0) > 0) return;
    const el = e.target.closest(".platz"),
      i = [...auslage.children].indexOf(el);
    // Tipp während Rudis Zug: gilt, sobald das Kind dran ist, wenn das Teil dann noch da ist
    const spaeter = (phase === "zieht" || phase === "rudi") && (verlauf.length > 2 || !ort.erklaeren);
    if (spaeter && p.auslage[i]) gemerkt = { teil: p.auslage[i], i, ecke: eckeBei(i, e.clientX, e.clientY) };
    if (phase !== "ich") return;
    if (i < 0 || !teilAn(i)) return;
    zug = { id: e.pointerId, platz: i, ecke: eckeBei(i, e.clientX, e.clientY), x: e.clientX, y: e.clientY, geist: null, ueber: -1 };
    auslage.setPointerCapture(e.pointerId);
    waehle(i, zug.ecke);
  });
  r.hoer(auslage, "pointermove", (e) => {
    if (!zug || e.pointerId !== zug.id) return;
    if (!zug.geist && Math.hypot(e.clientX - zug.x, e.clientY - zug.y) < 9) return;
    if (phase !== "ich") return ziehEnde();
    if (zug.platz === p.auslage.length || lektion?.notiz) return;
    const o = $("bild").getBoundingClientRect(),
      el = auslage.children[zug.platz];
    if (!zug.geist) {
      const g = document.createElement("div");
      g.id = "geist";
      const t = p.auslage[zug.platz];
      g.innerHTML = male(t, el.firstElementChild.clientWidth, el.firstElementChild.clientHeight, schrift, zug.ecke, -1, notiz.an(t));
      $("blatt").append(g);
      zug.geist = g;
      zug.punkt = punkteIn(zug.platz)[zug.ecke];
      el.firstElementChild.style.opacity = 0.25;
    }
    // Die gewählte Ecke liegt knapp über dem Finger
    const hoch = e.pointerType === "mouse" ? 0 : 34,
      x = e.clientX - o.left,
      y = e.clientY - o.top - hoch;
    zug.geist.style.transform = `translate(${x - zug.punkt[0]}px, ${y - zug.punkt[1]}px)`;
    const b = ziel(x, y);
    if (b !== zug.ueber) betone((zug.ueber = b));
  });
  /** Ring einer Blüte blau. Ohne eigenen Wunsch bleibt der des Tipps */
  const betone = (b) => sz.betone(b < 0 ? (hinweis?.b ?? -1) : b);
  function ziehEnde() {
    const z = zug;
    zug = null;
    z?.geist?.remove();
    betone(-1);
    if (z?.geist && p.auslage[z.platz]) zeichnePlatz(z.platz);
    return z;
  }
  r.hoer(auslage, "pointerup", (e) => {
    if (!zug || e.pointerId !== zug.id) return;
    const z = ziehEnde();
    if (z.geist && z.ueber >= 0) void legeAn(z.ueber);
  });
  r.hoer(auslage, "pointercancel", ziehEnde);
  // Tastatur: Ecke mit Enter, Blüte mit 1, 2 oder 3
  r.hoer(auslage, "click", (e) => {
    const b = e.target.closest(".ecke");
    if (b && e.detail === 0) waehle([...auslage.children].indexOf(b.parentNode), +b.dataset.ecke);
  });
  r.hoer($("blatt"), "keydown", (e) => {
    if (notiz.druecke(e.key)) return e.preventDefault();
    if (["1", "2", "3"].includes(e.key)) void legeAn(+e.key - 1);
  });
  /** offene Blüte unter dem Punkt */
  function ziel(x, y) {
    const b = sz.trifft(x, y);
    return b >= 0 && !p.blueten[b].wem ? b : -1;
  }
  r.hoer($("bild"), "pointerdown", (e) => {
    if (phase !== "ich" || (e.button ?? 0) > 0) return;
    const o = $("bild").getBoundingClientRect(),
      b = ziel(e.clientX - o.left, e.clientY - o.top);
    if (b < 0) return;
    if (!wahl) return void (lektion || sage("Wähle zuerst unten eine Ecke aus.", true));
    void legeAn(b);
  });

  // ---------- Schilder und Zähler ----------
  function stelleSchilder() {
    if (!p) return;
    p.blueten.forEach((b, i) => {
      const o = sz.zahlOrt(i),
        m = sz.mitte(i),
        R0 = sz.radius();
      Object.assign(rest[i].style, { left: o.x + "px", top: o.y + "px" });
      rest[i].classList.toggle("knapp", sz.knapp(i));
      Object.assign(wem[i].style, { left: m.x + "px", top: m.y + R0 * 1.12 + "px" });
    });
  }
  function zeigeRest(i, frei = p.blueten[i].frei, von = p.blueten[i].wem) {
    rest[i].hidden = !!von || !frei;
    rest[i].classList.remove("weg");
    rest[i].textContent = frei + "°";
    wem[i].hidden = !von || !!lage.allein;
    wem[i].className = "wem " + (von ?? "");
    wem[i].textContent = von === "rudi" ? "Rudi" : "Du";
    stelleSchilder();
  }
  let mass = "";
  r.beiMass(() => {
    if (!p) return;
    const neu = [auslage.clientWidth, auslage.clientHeight].join(); // jede neue Meldung löst das hier auch aus
    if (neu !== mass && phase !== "ende") {
      mass = neu;
      if (zug) ziehEnde();
      zeichneAuslage();
    }
    stelleSchilder();
  });
  function zaehle() {
    if (lage.allein) return r.zaehler(`<span>${p.gebraucht} von ${lage.allein}<span class="lang"> Teilen</span></span>`);
    const zwei = (n) => [0, 1].map((i) => BLUME.replace("<svg", `<svg class="${i < n ? "voll" : ""}"`)).join("");
    r.zaehler(
      `<span class="lang"><span class="ich">Du ${zwei(p.punkte.ich)}</span><span class="er">${zwei(p.punkte.rudi)} Rudi</span></span>` +
        `<span class="kurz">Du ${p.punkte.ich} : ${p.punkte.rudi} Rudi</span>`,
    );
  }
  /** Größe des gerade gelegten Winkels, kurz neben der Blüte */
  function legeSchild(i, text) {
    const e = schild("lege"),
      m = sz.mitte(i);
    e.hidden = false;
    e.textContent = text;
    Object.assign(e.style, { left: m.x + "px", top: m.y + "px" });
    void w.warte(0.9).then(() => e.classList.add("weg"));
    void w.lauf(2.6, () => {}, undefined, 0, true).then(() => e.remove()); // Spieluhr: steht im Melde-Dialog still, endet auch nach einem Levelwechsel
  }

  // ---------- Züge ----------
  /** gemeinsamer Teil beider Züge, nachdem das Blatt an der Blüte ist */
  async function wirke(m, z, meine) {
    const { b, art } = z;
    if (art === "klemmt") {
      r.klang.klack();
      await sz.klemmt(m, b);
      if (meine !== lauf) return false;
      zeichnePlatz(z.platz, true);
      return true;
    }
    r.klang.ton([523, 587, 659, 784, 880, 988, 1175][z.teil.farbe], { dauer: 0.5, staerke: 0.1, art: "triangle" });
    legeSchild(b, z.w + "°");
    rest[b].classList.add("weg");
    if (art === "welkt") {
      await sz.sitzt(m, b, z.rest);
      if (meine !== lauf) return false;
      rest[b].textContent = z.rest + "°";
      rest[b].classList.remove("weg");
      await w.warte(0.8);
      if (meine !== lauf) return false;
      rest[b].classList.add("weg");
      r.klang.ton(330, { dauer: 0.6, bis: 165, art: "triangle", staerke: 0.1 });
      await sz.welke(b, p.blueten[b]);
    } else {
      await sz.sitzt(m, b, z.frei);
      if (meine !== lauf) return false;
      if (art === "zu") {
        zaehle();
        if (z.wer === "ich") r.klang.jubel();
        else r.klang.schade();
        zeigeRest(b);
        await sz.schliesse(b, z.wer);
      }
    }
    if (meine !== lauf) return false;
    zeigeRest(b);
    return true;
  }
  const blattInfo = (z) => ({ w: z.w, farbe: z.teil.farbe, teil: z.teil, ecke: z.ecke });

  async function legeAn(b) {
    if (phase !== "ich" || !wahl || !p.blueten[b] || p.blueten[b].wem) return;
    if (lektion && (wahl.platz !== lektion.platz || wahl.ecke !== lektion.ecke || b !== lektion.b)) return;
    if (wahl.platz === p.auslage.length) return void sage(SPAETER, true);
    const { platz, ecke } = wahl,
      meine = lauf,
      von = platzOrt(platz),
      vor = R.kopie(p),
      erkl = !!lektion;
    setzePhase("zieht");
    wahl = null;
    if (tippOffen) r.karteZu();
    stelleNotiz();
    zeige(null);
    const z = R.lege(p, "ich", platz, ecke, b),
      notiert = notiz.buch.lies(z.teil)[ecke];
    if (notiert !== undefined && notiert !== z.w) {
      z.falsch = notiert; // steht nicht mehr da, die richtige Zahl schreibt das Kind selbst hin
      notiz.buch.streiche(z.teil, ecke);
    }
    verlauf.push({ vor, zug: z });
    if (lage.allein) zaehle();
    auslage.children[platz].className = "platz leer";
    auslage.children[platz].innerHTML = "";
    r.klang.wusch();
    sz.rudi.schau(-0.7, 0.2);
    const m = await sz.fliege(blattInfo(z), von, b);
    if (meine !== lauf) return;
    const rechnen = rechenweg(z.teil, z.ecke);
    eigenes = [meldung(z), rechnen && rechnen + "."].filter(Boolean);
    if (z.falsch) {
      const falsch = `Deine Notiz ${grad(z.falsch)} stimmt nicht${rechnen ? "." : `, es sind ${grad(z.w)}.`}`;
      sagePassend([
        falsch + " " + eigenes[0],
        `${rechnen || "Diese Ecke ist " + grad(z.w) + " groß"}, nicht ${grad(z.falsch)}.`,
      ].map((x) => `<span>${x}</span>`));
    } else sage(eigenes[0] + (erkl ? " Jetzt ist Rudi dran." : ""), true);
    if (!(await wirke(m, z, meine))) return;
    const s = R.sieger(p);
    if (s) return void beendePartie(s);
    if (lage.allein) return dran();
    await rudiZieht(meine);
  }
  function meldung(z) {
    const weg = rechenweg(z.teil, z.ecke),
      dazu = weg ? weg + ". " : "";
    if (z.art === "zu") return (lage.allein ? "Die Blüte ist voll." : "Die Blüte ist voll und gehört dir.") + (weg ? " " + weg + "." : "");
    if (z.art === "klemmt") return dazu + `${weg ? "Das passt" : grad(z.w) + " passen"} nicht in ${grad(z.vorher)}.`;
    if (z.art === "welkt") return `Für ${grad(z.rest)} gibt es keine Ecke. Die neuen Blätter fallen ab.`;
    return dazu + `Es bleiben ${grad(z.frei)}.`;
  }
  async function rudiZieht(meine) {
    setzePhase("rudi");
    const z0 = R.rudisZug(p);
    sz.rudi.laune("denkt");
    sz.rudi.schau(-0.6, -0.9);
    await w.warte(0.45);
    if (meine !== lauf) return;
    if (z0) {
      const vor = R.kopie(p),
        teil = p.auslage[z0.platz],
        von = platzOrt(z0.platz);
      // zeigt kurz, welche Ecke er nimmt
      wahl = { platz: z0.platz, ecke: z0.ecke };
      zeichnePlatz(z0.platz);
      await w.warte(0.3);
      if (meine !== lauf) return;
      const z = R.lege(p, "rudi", z0.platz, z0.ecke, z0.b);
      verlauf.push({ vor, zug: z });
      const m = await sz.rudiHolt({ ...blattInfo(z), teil }, von, z.b, () => {
        if (meine !== lauf) return;
        wahl = null;
        zeichnePlatz(z.platz);
      });
      if (meine !== lauf) return;
      void sz.rudiHeim();
      if (z.art === "zu") {
        const weg = rechenweg(z.teil, z.ecke);
        sageRudi(`Rudi macht die Blüte mit ${grad(z.w)} voll.${weg ? " " + weg + "." : ""}`);
        sz.rudi.laune("froh");
      } else if (z.art === "welkt") sageRudi(`Rudi lässt nur ${grad(z.rest)} frei. Die neuen Blätter fallen ab. Du bist dran.`);
      else sageRudi(`Rudi legt ${grad(z.w)} an. Du bist dran.`);
      if (!(await wirke(m, z, meine))) return;
      const s = R.sieger(p);
      if (s) return void beendePartie(s);
    } else sageRudi("Für Rudi passt kein Teil. Du bist dran.");
    const kommt = p.naechstes;
    let neu = R.fuelleAuf(p);
    if (!R.zuege(p).length) {
      R.tausche(p);
      neu = p.auslage.map((_, i) => i);
      sage("Kein Teil passte mehr. Hier sind neue, du bist dran.", true);
    }
    fuelleNach(neu, kommt);
    dran();
  }
  function dran() {
    setzePhase("ich");
    if (tippWartet) r.karteZu();
    stelleHilfe();
    sz.rudi.laune("ruhig");
    sz.rudi.schau(-0.3, 0);
    const g = gemerkt;
    gemerkt = null;
    if (g && p.auslage[g.i] === g.teil) waehle(g.i, g.ecke, true); // Rudis Zug bleibt zu lesen
  }

  // ---------- Ergebnis ----------
  async function beendePartie(wer) {
    const meine = lauf,
      gewonnen = wer === "ich";
    setzePhase("ende");
    if (gewonnen) {
      if (!fertig) ((fertig = true), r.melde.geschafft?.());
      for (const b of p.blueten) if (b.wem === "ich") album.dazu(packe(b));
      sz.rudi.laune(lage.allein ? "froh" : "staunt");
      await (lage.allein && !w.ruhig ? sz.huepfe(2) : w.warte(0.7));
    } else {
      r.melde.versuch?.();
      sz.rudi.laune(lage.allein ? "ruhig" : "froh");
      await (lage.allein || w.ruhig ? w.warte(0.7) : sz.huepfe(3));
    }
    if (meine !== lauf) return;
    const nochmal = { text: "Noch einmal", tu: () => beginne(false) },
      neueLage = { text: "Neue Lage", tu: () => beginne(true) },
      weiter = { text: ort.letztes ? "Zur Übersicht" : "Weiter", tu: () => r.melde.weiter?.() },
      { titel, text } = gewonnen ? siegText() : lage.allein ? knappText() : rueckblick();
    r.ende({
      titel,
      text,
      fest: true,
      knoepfe: gewonnen
        ? level.zufall
          ? [nochmal, { ...neueLage, haupt: true }]
          : [nochmal, { ...weiter, haupt: true }]
        : level.zufall
          ? [neueLage, { ...nochmal, haupt: true }]
          : [{ ...nochmal, haupt: true }],
    });
  }
  const klein = (n = 2) => Math.round(Math.min(110, $("pult").offsetHeight * 0.42, ($("pult").clientWidth * 0.46) / n));
  function siegText() {
    const meine = verlauf.filter((v) => v.zug.wer === "ich" && v.zug.art !== "klemmt"),
      selbst = meine.filter((v) => !v.zug.teil.zeigt.includes(v.zug.ecke)).length,
      bilder = p.blueten.filter((b) => b.wem === "ich").map((b, _, l) => bild(packe(b), klein(l.length))),
      saetze = [
        lage.allein ? `Du hast ${p.gebraucht} Teile gebraucht.` : `Du hast ${meine.length} Teile angelegt.`,
        selbst ? `Bei ${selbst === 1 ? "einem" : selbst} davon stand der Winkel nicht da.` : "",
      ];
    if (lage.allein) {
      const best = R.loese(R.neuePartie(lage))?.length;
      if (best && best < lage.allein) saetze.push(best < p.gebraucht ? `Es geht auch mit ${best}.` : "Weniger geht nicht.");
    }
    if (level.zufall) {
      const serie = (r.lies().serie ?? 0) + 1,
        rekord = r.lies().rekord ?? 0;
      r.merke({ serie, rekord: Math.max(serie, rekord) });
      if (serie > 1) saetze.push(`Das war Sieg ${serie} in Folge${rekord > serie ? `, dein Rekord ist ${rekord}` : ""}.`);
    }
    return {
      titel: lage.allein ? "Alle drei Blüten sind voll" : `Du gewinnst ${p.punkte.ich} zu ${p.punkte.rudi}`,
      text: `<div class="blueten">${bilder.join("")}</div><div><p>${saetze.filter(Boolean).join(" ")}</p></div>`,
    };
  }
  const teilBild = (t, ecke) => {
    const h = klein() * 1.1;
    return `<figure>${male(t, Math.round(h * 1.45), Math.round(h), schriftFuer(h * 1.45, h), ecke)}<figcaption>${NAME[t.art]}</figcaption></figure>`;
  };
  /** Nach einer Niederlage: die Blüte steht wieder so da wie vor Rudis Zug, daneben das Teil mit der Rechnung */
  function rueckblick() {
    if (level.zufall) r.merke({ serie: 0 });
    const titel = `Rudi gewinnt ${p.punkte.rudi} zu ${p.punkte.ich}`,
      e = R.entscheidend(verlauf);
    if (!e) return { titel, text: "<div><p>Diesmal gab es keinen sicheren Zug mehr. Versuch, früher eine Blüte voll zu machen.</p></div>" };
    const { rudi, ich } = e,
      davor = verlauf[e.nr + 1].vor.blueten[rudi.b],
      weg = rechenweg(rudi.teil, rudi.ecke);
    sz.setze(rudi.b, davor);
    sz.betone(rudi.b);
    zeigeRest(rudi.b, davor.frei, null);
    const s1 = e.selbst
        ? `Im blauen Ring waren schon vor deinem Zug ${grad(davor.frei)} frei. Du hättest ihn selbst voll machen können.`
        : `Im blauen Ring waren nach deinen ${grad(ich.w)} noch ${grad(davor.frei)} frei. Genau so groß ist diese Ecke.`,
      s2 = weg || (rudi.teil.zeigt.includes(rudi.ecke) ? "" : GLEICH[rudi.teil.art] + ".");
    return { titel, text: `${teilBild(rudi.teil, rudi.ecke)}<div><p>${s1}</p>${s2 ? `<p>${s2}</p>` : ""}</div>` };
  }
  /** Rätsel nicht geschafft: ab welchem Teil es nicht mehr ging und warum schon Schluss ist */
  function knappText() {
    const zahl = ["", "ein", "zwei", "drei"],
      offen = p.blueten.filter((b) => !b.wem).length,
      uebrig = lage.allein - p.gebraucht,
      gross = (t) => t[0].toUpperCase() + t.slice(1),
      titel = offen === 1 ? "Eine Blüte ist noch offen" : `${gross(zahl[offen])} Blüten sind noch offen`;
    const nr = bruch(p, verlauf).nr - 1,
      z = verlauf[nr].zug,
      saetze = [];
    if (z.art === "klemmt") saetze.push(`Bei deinem ${nr + 1}. Teil passten ${grad(z.w)} nicht in ${grad(z.vorher)}. Danach ging es nicht mehr auf.`);
    else if (!nr) saetze.push(`Schon nach deinem ersten Teil mit ${grad(z.w)} ging es nicht mehr auf.`);
    else if (verlauf.slice(0, nr).some((v) => v.zug.art === "klemmt"))
      saetze.push(`Nach deinem ${nr + 1}. Teil mit ${grad(z.w)} ging es nicht mehr auf.`);
    else saetze.push(`Bis zu deinem ${nr}. Teil war alles gut. Mit den ${grad(z.w)} danach ging es nicht mehr auf.`);
    if (uebrig > 0 && uebrig < offen)
      saetze.push(uebrig === 1 ? `Ein Teil hättest du noch, das reicht nicht für ${zahl[offen]} Blüten.`
        : `${gross(zahl[uebrig])} Teile hättest du noch, das reicht nicht für ${zahl[offen]} Blüten.`);
    else if (uebrig > 0) saetze.push("Von den übrigen Teilen passt keines mehr.");
    return { titel, text: `${teilBild(z.teil, z.ecke)}<div>${saetze.map((t) => `<p>${t}</p>`).join("")}</div>` };
  }

  // ---------- Beginn ----------
  function beginne(neueLage) {
    lauf++;
    w.stopp();
    ziehEnde();
    album.zu();
    for (const e of $("schilder").querySelectorAll(".lege")) e.remove();
    r.ende(null);
    $("pult").style.minHeight = "";
    if (neueLage || !lage) {
      lage = level.zufall ? R.zufallsLage(level, erst.saat ?? neueSaat()) : level;
      notiz.buch.leere();
      verraten = [];
    }
    if (!lage.allein) verraten = [];
    erst = {};
    fertig = false;
    wahl = null;
    stelleNotiz();
    lektion = null;
    verlauf = [];
    eigenes = [];
    p = R.neuePartie(lage);
    const arten = [...(lage.arten ?? []), ...p.auslage.map((t) => t.art)];
    bunt = arten.some((a) => PAARE[a] && a !== "rechteck");
    hinweis = gemerkt = null;
    sz.neu(p.blueten);
    sz.betone(-1);
    phase = "ich";
    zeichneAuslage([0, 1, 2, 3, 4, 5]);
    p.blueten.forEach((_, i) => zeigeRest(i));
    zaehle();
    stelleHilfe();
    sage(lage.allein && !notiz.buch.leer() ? `Deine Notizen stehen noch da. Höchstens ${lage.allein} Teile.` : gesetzt(level.text));
  }
  // ---------- Tipps ----------
  /** Blüte, Plätze und Ecke bleiben hervorgehoben, bis das Kind gelegt hat. Ecke -1: nur die Plätze */
  function zeige(neu) {
    const alt = hinweis;
    hinweis = neu;
    betone(-1);
    for (const i of new Set([alt, neu].flatMap((x) => x?.plaetze ?? []))) if (p.auslage[i]) zeichnePlatz(i);
  }
  function tippStufe(nr) {
    tippOffen = nr;
    if (phase === "ende") return "Die Partie ist zu Ende.";
    const t = phase === "ich" && tippFuer(p, verlauf, verraten);
    tippWartet = !t;
    if (!t) return "Gerade ist Rudi dran. Öffne den Tipp danach noch einmal.";
    const zug = nr === 3 && t.art !== "aus";
    if (zug && !t.satt && !verraten.includes(t.kennung)) verraten.push(t.kennung);
    if (zug && !t.satt) zeige({ b: t.b, plaetze: [t.platz], ecke: t.ecke });
    else if (zug) zeige({ b: t.b, plaetze: t.paar ?? (["raetsel", "heikel"].includes(t.art) ? [t.platz] : []), ecke: -1 });
    else zeige(["aus", "heikel"].includes(t.art) ? null : { b: t.b, plaetze: [], ecke: -1 });
    return tippText(nr < 3 ? tippLage(t) : tippZug(t, p.auslage));
  }
  /** Zu jedem Zug gibt es neue Tipps, wieder ab Stufe 1 */
  function stelleHilfe() {
    r.hilfe({});
    r.hilfe({
      tipp: [
        gesetzt(level.tipp),
        ...[2, 3].map((nr) => ({ text: () => tippStufe(nr), zu: () => ((tippOffen = 0), (tippWartet = false)) })),
      ],
      erklaerung: () => void fuehre(),
      mehr: [
        { text: "Neu beginnen", tu: () => (r.karteZu(), beginne(false)) },
        { text: "Deine Blüten", tu: () => album.zeige() },
      ],
    });
  }

  /** Beim allerersten Mal macht das Kind die erste Blüte selbst voll, dann zieht Rudi */
  async function fuehre() {
    const meine = lauf,
      drin = () => meine === lauf;
    if (level.id !== "voll-1" || phase !== "ich" || verlauf.length) {
      await r.fuehre([
        { text: `Eine Blüte ist voll, wenn die Winkel um ihre Mitte zusammen ${grad(360)} groß sind. ` +
            `Die Zahl in der Lücke sagt, wie viel noch frei ist.`, weiter: "Weiter" },
        { text: "Tippe unten auf eine Ecke und dann auf eine Blüte. Du kannst das Teil auch hinziehen.", weiter: "Weiter" },
        { text: `Die Teile sind nur Skizzen, Messen hilft nicht. Rechne die leeren Winkel aus. ` +
            (level.id === "voll-1" ? "" : "Mit „Notiz“ schreibst du sie an die Ecke. ") +
            (bunt ? "Gleich lange Seiten haben dieselbe Farbe." : `Kleiner als ${grad(R.KLEINSTER)} ist keine Ecke.`),
          weiter: "Weiter" },
        lage.allein
          ? { text: `Jedes Teil gibt es nur einmal. Nach ${lage.allein} Teilen müssen alle drei Blüten voll sein.`, weiter: "Los" }
          : { text: "Wer eine Blüte genau voll macht, bekommt sie. Wer zuerst zwei hat, gewinnt. " +
              (lage.voraus ? "Das Teil unter „Als Nächstes“ kommt nach Rudis Zug dazu." : "Neue Teile kommen erst nach Rudis Zug."), weiter: "Los" },
      ]);
      return;
    }
    const teil = p.auslage[0],
      ecke = teil.w.indexOf(80),
      rechteck = (i) => {
        const m = sz.mitte(i),
          q = sz.radius() * 1.08;
        return { x: m.x - q, y: m.y - q, b: 2 * q, h: 2 * q };
      };
    lektion = { platz: 0, ecke, b: 0 };
    const ganz = await r.fuehre([
      {
        text: `In dieser Blüte sind noch ${grad(80)} frei. Passt eine Ecke genau hinein, ist die Blüte voll und gehört dir.`,
        ziel: () => rechteck(0),
        weiter: "Weiter",
      },
      {
        text: `Dieses Dreieck ist nur eine Skizze, ein Winkel fehlt. ` +
          `Alle drei sind zusammen ${grad(180)} groß. Tippe auf die Ecke mit ${grad(80)}.`,
        ziel: () => auslage.children[0],
        fertig: () => !drin() || (wahl?.platz === 0 && wahl.ecke === ecke),
      },
      { text: "Tippe jetzt auf die Blüte. Oder zieh das Dreieck hin.", ziel: () => rechteck(0), fertig: () => !drin() || verlauf.length > 0 },
    ]);
    if (!drin()) return;
    lektion = null;
    if (!ganz) return;
    // Rudis Zug ohne Karte davor, die Bühne bleibt frei
    while (drin() && !(phase === "ich" && verlauf.length > 1)) await new Promise((f) => setTimeout(f, 80));
    if (!drin()) return;
    await w.warte(0.5);
    if (drin() && phase === "ich" && !wahl)
      await r.fuehre([
        {
          text: "Auch Rudi macht Blüten voll. Lass keine Lücke, in die eine Ecke aus der Auslage genau passt. Wer zuerst zwei Blüten hat, gewinnt.",
          ziel: () => (drin() ? $("zaehler") : null),
          weiter: "Los",
        },
      ]);
  }
  /** Die erste Notiz schreibt das Kind geführt, danach kennt es den Knopf */
  async function fuehreNotiz() {
    if (r.lies().notiz || level.id === "voll-1" || phase !== "ich" || verlauf.length) return;
    const meine = lauf,
      frei = (t) => t.w.findIndex((_, e) => R.rechnung(t, e)?.minus),
      platz = p.auslage.findIndex((t) => frei(t) >= 0);
    if (platz < 0) return;
    const teil = p.auslage[platz],
      ecke = frei(teil),
      drin = () => meine === lauf,
      steht = () => notiz.buch.lies(teil)[ecke],
      schluss = {
        weiter: "Los",
        start() {
          const richtig = steht() === teil.w[ecke];
          schluss.text = `${richtig ? "Das stimmt" : "Rechne noch einmal nach"}:<br>${rechenweg(teil, ecke)}<br>` +
            "Notizen bleiben stehen, auch beim nächsten Versuch. Ob sie stimmen, siehst du sonst erst beim Anlegen.";
          if (!richtig) notiz.buch.streiche(teil, ecke);
        },
      };
    lektion = { platz, ecke, b: -1, notiz: true };
    await r.fuehre([
      { text: "Du musst dir die Winkel nicht merken. Tippe auf die Ecke ohne Zahl.",
        ziel: () => auslage.children[platz], fertig: () => !drin() || (wahl?.platz === platz && wahl.ecke === ecke) },
      { text: `${gesetzt(REGEL[teil.art])} Rechne die Ecke aus, tippe auf „Notiz“ und schreib die Zahl hin.`,
        ziel: () => (notiz.feld.hidden ? auslage.children[platz] : notiz.feld), fertig: () => !drin() || steht() !== undefined },
      schluss,
    ]);
    r.merke({ notiz: true });
    if (!drin()) return;
    lektion = null;
    stelleNotiz();
    if (wahl) zeichnePlatz(wahl.platz);
  }
  async function neuerung() {
    const meine = lauf;
    await zeigeNeues();
    if (meine === lauf) await fuehreNotiz();
  }
  async function zeigeNeues() {
    if (!level.karte) return;
    const teile = level.bild ?? [],
      b = Math.min(teile.length > 1 ? 180 : 226, Math.floor(($("pult").clientWidth - 62) / teile.length)), // zwei passen am Handy nebeneinander
      h = Math.round(b * (teile.length > 1 ? 0.66 : 0.58)),
      bilder = teile.map((t) => `<figure>${male(t, b, h, 15)}<figcaption>${NAME[t.art]}</figcaption></figure>`).join("");
    await r.karte(gesetzt(level.karte) + (bilder ? `<span class="skizzen">${bilder}</span>` : ""), { knopf: "Los" });
  }
  /** Platz auf der Bühne, der die Blüte i frei lässt */
  function neben(i, b, h) {
    const f = r.frei(),
      m = sz.mitte(i),
      q = sz.radius() * 1.2,
      breit = Math.min(b, f.b - 16),
      schnitt = (a, lang, mitte) => Math.max(0, Math.min(a + lang, mitte + q) - Math.max(a, mitte - q)),
      deckt = ([x, y]) => schnitt(x, breit, m.x) * schnitt(y, h, m.y),
      orte = [f.y + f.h - h - 6, f.y + 4].flatMap((y) => [f.x + f.b - breit - 8, f.x + 8].map((x) => [x, y])),
      [x, y] = orte.reduce((a, c) => (deckt(c) < deckt(a) ? c : a));
    return { x, y, b: breit };
  }
  // Erklärkarte: liegt auf der Auslage, damit Blüten und Rudi zu sehen sind. Nur wenn das Kind dort tippen soll, über der Bühne
  r.karteOrt((b, h) => {
    const f = r.frei(),
      art = sz.aufbau();
    if (p && tippOffen && hinweis && (art === "breit" || tippOffen === 3)) return neben(hinweis.b, b, h);
    if (art === "breit" || !p) return null;
    if (lektion?.notiz) {
      // oben, denn die Tasten liegen unten auf der Bühne
      const breit = Math.min(f.b - 12, 480);
      return { x: f.x + (f.b - breit) / 2, y: f.y + 2, b: breit };
    }
    if (!lektion) {
      const o = $("blatt").getBoundingClientRect(),
        q = $("pult").getBoundingClientRect(),
        breit = Math.min(q.width - 12, 560),
        k = $("karte");
      k.style.width = breit + "px"; // schmaler als vorgeschlagen, darum neu messen
      return { x: q.left - o.left + (q.width - breit) / 2, y: q.bottom - o.top - k.offsetHeight - 6, b: breit };
    }
    const breit = Math.min(f.b - 16, art === "hoch" ? 460 : b);
    return art === "hoch"
      ? { x: f.x + (f.b - breit) / 2, y: f.y + f.h - h - 6, b: breit }
      : { x: f.x + f.b - breit - 8, y: f.y + f.h - h - 6, b: breit };
  });

  const spiel = {
    starte(neu, wo = {}) {
      level = neu;
      ort = wo;
      lage = null;
      r.karteZu();
      r.titel(level.name, ort.nummer);
      beginne(true);
      if (ort.erklaeren) void fuehre();
      else void neuerung();
    },
    beende() {
      lauf++;
      phase = "aus";
    },
    probe: {
      stand: () => ({
        level: level?.id,
        phase,
        zuege: verlauf.length,
        ich: p?.punkte.ich,
        rudi: p?.punkte.rudi,
        gebraucht: p?.gebraucht,
        frei: p?.blueten.map((b) => (b.wem ? b.wem : b.frei)),
        auslage: p?.auslage.map((t) => (t ? t.art + " " + t.w.map((x, i) => (t.zeigt.includes(i) ? x : `(${x})`)).join(",") : null)),
        wahl,
        hinweis,
        bunt,
        verraten: verraten.length,
        notizen: p?.auslage.map((t) => (t ? notiz.buch.lies(t) : null)),
      }),
      raffer: (x) => w.raffer(x),
      /** Mitte einer Ecke zum Antippen, in Pixeln der Seite */
      eckeOrt(i, k) {
        const q = auslage.children[i].querySelectorAll(".ecke")[k].getBoundingClientRect();
        return { x: q.left + q.width / 2, y: q.top + q.height / 2 };
      },
      blueteOrt: (i) => sz.mitte(i),
      zug: (art = "plant", saat = verlauf.length) => (lage.allein && art === "plant" ? R.loese(p)?.[0] : R.KINDER[art](p, wuerfel(saat + 9))),
      saat(x) {
        erst = { saat: x };
        beginne(true);
      },
      async spiele(art = "plant", versuch = 0) {
        for (;;) {
          while (phase === "zieht" || phase === "rudi") await w.warte(0.05);
          if (phase !== "ich") return R.sieger(p);
          const z = spiel.probe.zug(art, verlauf.length + versuch * 31);
          waehle(z.platz, z.ecke);
          await legeAn(z.b);
        }
      },
      async loese() {
        r.karteZu();
        for (let i = 0; i < 6; i++) {
          if ((await spiel.probe.spiele("plant", i)) === "ich") return true;
          await w.warte(4);
          beginne(false);
        }
        return false;
      },
      partie: () => p,
      tipp: () => tippFuer(p, verlauf, verraten),
      sz,
    },
  };
  return spiel;
}
