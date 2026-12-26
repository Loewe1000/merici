// Ablauf und Bedienung der Inselkanone
import { MINUS, op, zahl } from "../../spielwerk/satz.js";
import { neueSaat, wuerfel } from "../../spielwerk/zufall.js";
import { KAPITEL } from "./level.js";
import * as R from "./regeln.js";
import { genaue, tipp } from "./tipps.js";

/** Übungsschuss der Einführung: feste Karten, die Orte der Piratin stehen fest */
const UEBUNG = { level: { ...KAPITEL[0].level[0] }, lage: { ziel: 3500, karten: [3, 9, 5, 1, 7, 0, 2, 4, 6, 8] }, sie: [2, 1, 0, 4, 3] };

export function baueSpiel(r, s) {
  const { $, klang, melde } = r,
    { w } = s;
  $("feld").innerHTML = `
    <div id="links">
      <div id="vorrat"><small>Kann noch kommen</small><div role="img"></div></div>
      <div id="rechnung" class="rechnung weg"></div>
    </div>
    <div id="tat">
      <div><button class="taste weg" id="rest" type="button">Rest legen</button><button class="haupt weg" id="los" type="button"></button></div>
      <button class="taste" id="zeig" type="button" hidden>Bereich zeigen</button>
    </div>`;

  // L = gespieltes Level (im Zufallslevel ausgewürfelt), auftrag = was der Kurs geöffnet hat
  let L = UEBUNG.level,
    auftrag = null,
    ort = {},
    lauf = 0, // steigt bei jedem Neuanfang: Abläufe von vorher merken daran, dass sie veraltet sind
    saat = 0,
    nr = 0,
    punkte = [0, 0],
    phase = "",
    lage = null,
    niederlagen = 0, // verlorene Partien nacheinander in diesem Level
    ich = null,
    sie = null,
    k = 0,
    karte = null, // Karte vor den Kisten
    sieOrt = 0,
    selbst = false, // die letzten Karten legen sich von selbst
    zeigt = false, // Bereich auf Wunsch, gilt für den ganzen Schuss
    genannt = new Set(), // Karten dieses Schusses, für die der Tipp die Kiste schon verraten hat
    uebung = null, // { zaehlt, nur } während der Einführung
    nahe = Infinity; // bester eigener Schuss dieser Partie

  let tastatur = false; // wer mit Tasten spielt, bekommt den nächsten Knopf in den Fokus
  const n = () => L.stellen,
    ende = () => 10 ** L.stellen,
    text = (z) => zahl(z),
    gegnerin = () => Math.max(1, L.gegnerin - (niederlagen >= 2 ? 1 : 0)), // nach zwei Niederlagen etwas leichter
    rest = () => lage.karten.slice(k + 1),
    offenVorrat = () => lage.karten.slice(k + (phase === "legen" || phase === "zieht" ? 1 : 0));

  // ---------- Schilder ----------
  const schild = (klasse) => {
    const e = document.createElement("div");
    e.className = klasse;
    e.hidden = true;
    $("schilder").append(e);
    return e;
  };
  const bojen = Array.from({ length: 11 }, () => schild("boje")),
    zielschild = schild("ziel"),
    bereich = schild("bereich"),
    einschlag = [schild("einschlag"), schild("einschlag rot")],
    haischild = schild("bord");
  haischild.textContent = "Über Bord";
  const flaechen = Array.from({ length: 8 }, (_, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "flaeche";
    b.addEventListener("click", () => legen(i));
    $("schilder").append(b);
    return b;
  });
  const setze = (e, x, y) => {
    const t = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    if (e.style.transform !== t) e.style.transform = t;
  };
  /** Schild an x (Mitte, oder links/rechts davon), bleibt im Bild, außer es ist lose */
  function haenge(e, x, y, seite = 0, lose = false) {
    const b = e.offsetWidth,
      B = r.frei().b,
      l = seite === 0 ? x - b / 2 : seite < 0 ? x - b - 6 : x + 6;
    setze(e, lose ? l : Math.max(4, Math.min(B - b - 4, l)), y);
  }
  let schuesse = [null, null]; // { a } Einschläge, die gerade ein Schild haben
  function ordne() {
    const z = s.zeile(),
      y = s.unter(0, z.schilder).y;
    bojen.forEach((e, i) => !e.hidden && haenge(e, s.unter(i / 10, 0).x, y - e.offsetHeight / 2, 0, s.gezoomt()));
    if (!zielschild.hidden) {
      // neben dem Schiff auf dem Wasser, darüber stünden die Kisten der Piratin
      const q = s.schiff(),
        rechts = q.x + q.b + zielschild.offsetWidth + 10 < r.frei().b;
      haenge(zielschild, rechts ? q.x + q.b + 4 : q.x - 4, q.y + q.h * 0.42 - zielschild.offsetHeight / 2, rechts ? 1 : -1);
    }
    if (!bereich.hidden) {
      const { l, r: re } = s.bandOrt(),
        b = bereich.offsetWidth,
        y0 = l.y - bereich.offsetHeight / 2;
      const innen = re.x - l.x > b + 20;
      bereich.classList.toggle("neben", !innen);
      const gold = s.unter(lage.ziel / ende(), 0).x,
        quer = gold > l.x + 2 && gold < l.x + b + 18 && gold + b + 18 < re.x; // Schrift nicht auf den goldenen Strich
      if (innen) setze(bereich, quer ? gold + 10 : l.x + 10, y0);
      else haenge(bereich, re.x + b + 14 < r.frei().b ? re.x : l.x, y0, re.x + b + 14 < r.frei().b ? 1 : -1);
    }
    if (!haischild.hidden) {
      const q = s.hai();
      haenge(haischild, q.x + q.b / 2, q.y + q.h - haischild.offsetHeight);
    }
    einschlag.forEach((e, i) => {
      if (e.hidden) return;
      const q = s.unter(schuesse[i] / ende(), i ? z.sie : z.wir);
      haenge(e, q.x, q.y - e.offsetHeight / 2, schuesse[i] < lage.ziel ? -1 : 1);
    });
  }
  function ordneFlaechen() {
    flaechen.forEach((b, i) => {
      b.hidden = i > n();
      if (b.hidden) return;
      const q = i === n() ? s.hai() : s.kiste(i),
        t = `left:${q.x.toFixed(0)}px;top:${q.y.toFixed(0)}px;width:${q.b.toFixed(0)}px;height:${q.h.toFixed(0)}px`;
      if (b.dataset.t !== t) b.style.cssText = b.dataset.t = t;
    });
  }
  /** Welche Bojenschilder passen nebeneinander? Zur Not nur ein Teil davon. */
  function beschrifte() {
    const em = parseFloat(getComputedStyle(bojen[0]).fontSize);
    s.setzeZeilen(em * 1.15, em * 1.35);
    bojen.forEach((e, i) => {
      e.textContent = text((i * ende()) / 10);
      e.hidden = !L.schilder.includes(i);
    });
    const links = (i) => {
      const b = bojen[i].offsetWidth; // am Rand rückt das Schild ins Bild, siehe haenge
      return Math.max(4, Math.min(r.frei().b - b - 4, s.unter(i / 10, 0).x - b / 2));
    };
    const auswahl = [bojen.map((_, i) => i), [0, 2, 4, 6, 8, 10], [0, 2, 4, 6, 10], [0, 5, 10]]; // bei wenig Platz weniger Schilder
    for (const wahl of auswahl) {
      const da = L.schilder.filter((i) => wahl.includes(i) || L.schilder.length < 11);
      bojen.forEach((e, i) => (e.hidden = !da.includes(i)));
      const passt = da.every((i, q) => q === 0 || links(da[q - 1]) + bojen[da[q - 1]].offsetWidth + 8 < links(i));
      if (passt) break;
    }
  }
  w.jeBild(() => {
    if (!lage) return;
    ordne();
    if (phase === "legen") ordneFlaechen();
  });
  r.beiMass(() => {
    if (!lage) return;
    beschrifte();
    ordneFlaechen();
    ordne();
  });

  // ---------- Bedienfeld ----------
  function vorrat() {
    const offen = offenVorrat();
    $("vorrat").lastElementChild.innerHTML = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
      .map((z) => `<i class="${offen.includes(z) ? "" : "da"}">${z}</i>`)
      .join("");
    $("vorrat").lastElementChild.setAttribute("aria-label", `Es können noch kommen: ${[...offen].sort().join(", ")}`);
  }
  const knopf = (id, beschriftung) => {
    $(id).classList.toggle("weg", !beschriftung);
    $(id).disabled = !beschriftung;
    if (beschriftung && $(id).textContent !== beschriftung) $(id).textContent = beschriftung;
  };
  function knoepfe() {
    const legt = phase === "legen" || phase === "fliegt" || phase === "zieht",
      hinten = legt && !selbst && R.nurNochHinten(ich) && R.frei(ich).length > 1 && !uebung;
    knopf("rest", hinten ? "Rest legen" : "");
    $("zeig").hidden = L.streifen !== "wunsch" || k > n();
    $("zeig").disabled = !legt;
    $("zeig").classList.toggle("an", zeigt);
    $("zeig").setAttribute("aria-pressed", String(zeigt));
    knopf("los", phase === "feuer" ? "Feuern" : phase === "ergebnis" ? "Nächstes Schiff" : "");
    $("vorrat").classList.toggle("weg", k > n());
    $("rechnung").classList.toggle("weg", k <= n());
    const darf = phase === "legen" && !selbst ? erlaubt() : [];
    flaechen.forEach((b, i) => {
      b.disabled = !darf.includes(i);
      if (darf.includes(i)) b.setAttribute("aria-label", `Die ${lage.karten[k]} ${i === n() ? "dem Hai geben" : R.bei(i, n()) + " ablegen"}`);
    });
    haischild.hidden = !legt || ich.weg !== null;
    s.raender(darf);
  }
  function stand() {
    r.zaehler(
      uebung && !uebung.zaehlt
        ? "Probeschuss"
        : `<span class="wir"><span class="lang">Du </span>${punkte[0]}</span>:` +
            `<span class="sie">${punkte[1]}<span class="lang"> Piratin</span></span>`,
    );
  }
  /** Blauer Streifen: wo die eigene Kugel noch landen kann. mit = Legung zur Vorschau beim Ziehen */
  function streifen(mit = ich) {
    if (!(L.streifen === "immer" || zeigt) || k > n()) {
      s.streifen(null);
      bereich.hidden = true;
      return;
    }
    const [a, b] = R.bereich(mit, mit === ich ? offenVorrat().concat(phase === "legen" || phase === "zieht" ? lage.karten[k] : []) : rest());
    s.streifen([a / ende(), b / ende()]);
    bereich.hidden = false;
    bereich.textContent = `Möglich: ${text(a)} bis ${text(b)}`;
  }

  // ---------- Ein Schuss ----------
  const erlaubt = () => (uebung?.nur !== undefined ? [uebung.nur] : R.frei(ich)),
    schnell = () => selbst || R.nurNochHinten(ich);
  function raeume() {
    s.raeume();
    zielschild.hidden = bereich.hidden = haischild.hidden = true;
    einschlag.forEach((e) => (e.hidden = true));
    karte = griff = null;
    selbst = zeigt = false;
  }
  /** Neuer Schuss. angefangen = { ich, sie, k, zeigt, genannt }: denselben Schuss mit den schon gelegten Karten fortsetzen */
  async function beginne(angefangen = null) {
    const p = ++lauf;
    raeume();
    r.ende(null);
    lage = uebung ? UEBUNG.lage : R.lage(L, saat, nr);
    ({ ich, sie, k, zeigt, genannt } = angefangen ?? { ich: R.leer(n()), sie: R.leer(n()), k: 0, zeigt: false, genannt: new Set() });
    neueTipps();
    phase = "kommt";
    s.richte(
      Array.from({ length: n() }, (_, i) => R.name(i, n())),
      Math.ceil(gegnerin()),
    );
    [ich, sie].forEach((l, seite) => l.platz.forEach((z, i) => z !== null && s.liegt(seite, i, z)));
    s.boote(punkte);
    r.satz(L.text);
    stand();
    vorrat();
    knoepfe();
    beschrifte();
    ordneFlaechen();
    ordne();
    await s.schiffKommt(lage.ziel / ende(), nr ? 0.7 : 1.1);
    if (p !== lauf) return;
    klang.glocke(660);
    zielschild.textContent = text(lage.ziel);
    zielschild.hidden = !L.nummer;
    ordne();
    if (uebung) s.gruss();
    void naechste();
  }
  /** Wohin legt die Piratin Karte q? Eigener Würfel je Karte: Wer den Schuss unterbricht, trifft danach auf dieselbe Piratin */
  const ihrZug = (l, q, andere) =>
    R.spielweise(gegnerin())(l, lage.karten[q], lage.karten.slice(q + 1), lage.ziel, wuerfel(saat * 7 + nr * 77 + q * 1013).zahl, andere);
  async function naechste() {
    const p = lauf;
    if (k > n()) return bereitZumFeuern();
    const z = lage.karten[k],
      flott = schnell();
    phase = "zieht";
    vorrat();
    streifen();
    knoepfe();
    karte = await s.zieh(z, flott ? 0.12 : 0.24);
    if (p !== lauf) return;
    sieOrt = uebung ? UEBUNG.sie[k] : ihrZug(sie, k, ich);
    phase = "legen";
    knoepfe();
    const f = R.frei(ich);
    if (f.length === 1) return legen(f[0], true);
    if (selbst) return legen(R.faustregel(ich, z, rest(), lage.ziel), true);
  }
  async function legen(wohin, vonSelbst = false) {
    if (phase !== "legen" || (!vonSelbst && (selbst || !erlaubt().includes(wohin)))) return;
    const p = lauf,
      z = lage.karten[k],
      flott = schnell(),
      gelegt = karte,
      ihrOrt = sieOrt;
    griff = karte = null;
    if (gemeint) r.karteZu(); // der Tipp galt für diese Karte
    phase = "fliegt";
    ich = R.lege(ich, wohin, z);
    sie = R.lege(sie, ihrOrt, z);
    k++;
    neueTipps();
    knoepfe();
    if (wohin < n()) streifen();
    void w.warte(flott ? 0.02 : 0.12).then(() => p === lauf && s.sieLegt(z, ihrOrt, flott ? 0.24 : 0.36));
    await s.lege(gelegt, wohin, flott ? 0.15 : 0.26);
    if (p !== lauf) return;
    if (wohin < n()) klang.klack();
    if (L.streifen === "immer" && wohin < 2) {
      const [a, b] = R.bereich(ich, offenVorrat());
      if (a <= lage.ziel && lage.ziel <= b) {
        klang.fang(wohin * 2);
        s.jubelKurz(wohin);
      }
    }
    void naechste();
  }
  function restLegen() {
    if (selbst) return;
    klang.tipp();
    selbst = true;
    knoepfe();
    if (phase === "legen") void legen(R.faustregel(ich, lage.karten[k], rest(), lage.ziel), true);
  }
  async function bereitZumFeuern() {
    const p = lauf;
    phase = "voll";
    streifen();
    knoepfe();
    await w.warte(0.3); // die letzte Karte der Piratin landet noch
    if (p !== lauf) return;
    phase = "feuer";
    $("rechnung").innerHTML = rechnung(false);
    r.satz("Alle Karten liegen. Wer ist näher am Schiff?");
    knoepfe();
    if (tastatur) $("los").focus({ preventScroll: true });
  }
  async function feuern() {
    if (phase !== "feuer") return;
    const p = lauf,
      a = R.zahlVon(ich),
      b = R.zahlVon(sie),
      sieger = R.wertung(ich, sie, lage.ziel);
    phase = "schuss";
    knoepfe();
    streifen();
    await s.lunte();
    if (p !== lauf) return;
    if (a === b) await s.zusammenstoss();
    else {
      void w.warte(0.5).then(() => p === lauf && s.fahre([a / ende(), b / ende(), lage.ziel / ende()], 0.8));
      const einer = async (seite, z, pause) => {
        await w.warte(pause);
        if (p !== lauf) return null;
        return s.schuss(seite, z / ende(), () => {
          schuesse[seite] = z;
          einschlag[seite].textContent = text(z);
          einschlag[seite].hidden = false;
          ordne();
        });
      };
      const kugeln = await Promise.all([einer(0, a, nr ? 0.5 : 0.9), einer(1, b, 0)]);
      if (p !== lauf) return;
      await w.warte(0.35);
      if (p !== lauf) return;
      if (sieger) {
        const seite = sieger > 0 ? 0 : 1;
        await s.treffer(kugeln[seite]);
        if (p !== lauf) return;
        await w.warte(0.45);
        if (p !== lauf) return;
        void s.fahre(null, 0.6);
        s.freue(seite);
        if (seite === 0) klang.jubel();
        else klang.schade();
        await s.teil(seite, punkte[seite]);
        if (p !== lauf) return;
        punkte[seite]++;
      } else await s.fahre(null, 0.6);
    }
    if (p !== lauf) return;
    zielschild.hidden = false;
    nahe = Math.min(nahe, R.abstand(ich, lage.ziel));
    stand();
    if (Math.max(...punkte) >= R.SIEGE) return fertig();
    phase = "ergebnis";
    $("rechnung").innerHTML = rechnung();
    r.satz(
      sieger > 0
        ? "Du triffst und bekommst den Rumpf für dein Boot."
        : sieger < 0
          ? `Die Piratin trifft. ${warum()}`
          : `Beide sind ${text(R.abstand(ich, lage.ziel))} entfernt. Niemand bekommt ein Teil.`,
      true,
    );
    knoepfe();
    if (tastatur) $("los").focus({ preventScroll: true });
  }
  /** Beide Zahlen, nach dem Schuss mit ihrem Abstand zum Schiff */
  const rechnung = (ganz = true) =>
    [
      ["wir", "Du", R.zahlVon(ich)],
      ["sie", "Piratin", R.zahlVon(sie)],
    ]
      .map(([wer, name, z]) => {
        const auf = Math.max(z, lage.ziel),
          ab = Math.min(z, lage.ziel);
        return `<p><b class="${wer}">${name}</b><span class="mathe">${
          ganz ? `<span class="eng">${text(auf)}${op(MINUS)}${text(ab)}</span> <span class="eng">${op("=")}${text(auf - ab)}</span>` : text(z)
        }</span></p>`;
      })
      .join("");
  /** Was hätte geholfen? Nur Wahres, und nur, was beim Legen schon zu sehen war. */
  function warum() {
    const d = R.abstand(ich, lage.ziel),
      u = R.ursache(ich, sie, lage.karten, lage.ziel),
      ort = (i) => R.bei(i, n());
    if (u.art === "nah") return `Du warst nah am Besten, was diese Karten hergeben: ${text(u.best)} Abstand.`;
    if (u.art === "tausch") {
      const wo = `Mit der ${u.y} ${ort(u.a)} und der ${u.x} ${ort(u.b)}`;
      if (!u.d) return `${wo} hättest du genau getroffen.`;
      return `${wo} wärst du nur ${text(u.d)} entfernt gewesen.${u.d > u.ihr ? " Die Piratin wäre trotzdem näher." : ""}`;
    }
    if (u.art === "stelle") {
      const weit = `${u.ueber ? "mehr als" : "mindestens"} ${text(u.d)} daneben.`;
      if (u.zuletzt) return `Die ${u.z} kam zuletzt und musste zu den ${R.WORTE[n() - 1 - u.i]}. Damit lagst du ${weit}`;
      return `Mit der ${u.z} ${ort(u.i)} lagst du schon ${weit}${u.hinten ? " Weiter hinten hätte sie weniger geschadet." : ""}`;
    }
    return `Mit diesen Karten waren ${text(u.best)} möglich, du liegst ${text(d)} daneben.`;
  }
  function weiter() {
    const p = lauf;
    if (phase !== "ergebnis") return;
    phase = "faehrt";
    knoepfe();
    einschlag.forEach((e) => (e.hidden = true));
    zielschild.hidden = true;
    nr++;
    if (uebung) return uebungVorbei();
    void s.schiffFaehrt(0.45).then(() => p === lauf && beginne());
  }

  // ---------- Tipp zum jetzigen Stand (tipps.js) ----------
  let gemeint = null;
  const stufe = (s2) => ({
    text() {
      gemeint = null;
      if (uebung || phase === "kommt" || phase === "fliegt" || phase === "faehrt") return "Warte auf die nächste Karte und öffne den Tipp dann noch einmal.";
      if (phase === "legen" || phase === "zieht") {
        const da = { ich, sie, z: lage.karten[k], rest: rest(), ziel: lage.ziel, nummer: L.nummer, entscheidet: punkte[1] === R.SIEGE - 1 };
        if (R.frei(ich).length > 1) gemeint = tipp(da, s2, !genannt.has(k) && genannt.size >= genaue(n()));
        if (gemeint?.art === "zug") genannt.add(k);
        return gemeint?.text ?? "Für die letzte Karte ist nur noch ein Platz frei.";
      }
      if (phase === "voll" || phase === "feuer") return "Alle Karten liegen. Vergleiche, wie weit beide Zahlen vom Schiff entfernt sind, und feuere.";
      return "Dieser Schuss ist vorbei. Beim nächsten Schiff hilft dir der Tipp wieder.";
    },
    ziel() {
      const o = gemeint?.ring ?? null;
      return o === null ? null : o === "schiff" ? s.schiff() : o.map((i) => (i === n() ? s.hai() : s.kiste(i))).reduce(umfasst);
    },
    zu: () => (gemeint = null),
  });
  const umfasst = (a, b) => {
    const x = Math.min(a.x, b.x),
      y = Math.min(a.y, b.y);
    return { x, y, b: Math.max(a.x + a.b, b.x + b.b) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
  };
  // Stufe 1 gilt für das ganze Level. Nach jeder Karte beginnt der Tipp deshalb wieder beim Blick auf die Lage
  let gelesen = false, // Stufe 1 dieses Levels
    vonVorn = true;
  function neueTipps() {
    vonVorn = true;
    r.hilfe({}); // der Rahmen vergisst damit, wie weit die Stufen schon offen waren
    r.hilfe({ tipp: [auftrag.tipp, stufe(2), stufe(3)], erklaerung: () => erklaere(false) });
  }
  r.hoer($("tipp"), "click", () => {
    if (vonVorn && gelesen) $("skip").click();
    vonVorn = false;
    gelesen = true;
  });
  // Karten für Erklärung und Tipp liegen auf der Wiese unter den eigenen Kisten, so bleiben Schilder und „Kann noch kommen“ frei
  r.karteOrt((breit) => {
    if (!lage) return null;
    const p = $("pult"),
      kante = $("blatt").getBoundingClientRect(),
      em = parseFloat(getComputedStyle($("blatt")).fontSize),
      oben = (e) => e.getBoundingClientRect().top - kante.top,
      hochkant = kante.height > kante.width,
      an = $("karte");
    if (!hochkant && kante.height <= 500) {
      const q = p.getBoundingClientRect();
      an.style.width = q.width - 8 + "px";
      return { x: q.left - kante.left + 4, y: Math.min(oben($("links")) + $("links").offsetHeight + 2, kante.height - an.offsetHeight - 6), b: q.width - 8 };
    }
    const b = hochkant ? kante.width - 1.2 * em : Math.min(breit * 1.3, kante.width * 0.43),
      grenze = hochkant && kante.width <= 560 ? oben($("links")) - 2 : oben(p) - 0.4 * em, // am Handy ist die Wiese zu schmal, dort liegt die Karte auch auf der Aufgabe
      q = s.kiste(0);
    an.style.width = b + "px"; // die Höhe hängt an der Breite
    return { x: 0.6 * em, y: Math.min(q.y + q.h + 0.5 * em, grenze - an.offsetHeight), b };
  });

  // ---------- Partie ----------
  function fertig() {
    phase = "ende";
    knoepfe();
    const sieg = punkte[0] > punkte[1],
      zufall = !!auftrag.zufall;
    s.feier(sieg ? 0 : 1);
    niederlagen = sieg ? 0 : niederlagen + 1;
    if (sieg) {
      const alt = r.lies().rekord?.[L.id],
        rekord = !zufall && (alt === undefined || nahe < alt);
      if (rekord) r.merke({ rekord: { ...r.lies().rekord, [L.id]: nahe } });
      melde.geschafft?.();
      const bester = nahe ? `Dein bester Schuss lag ${text(nahe)} neben dem Schiff.` : "Dein bester Schuss hat genau getroffen.";
      r.ende({
        titel: `Gewonnen, ${punkte[0]} zu ${punkte[1]}. Dein Boot ist fertig.`,
        text: `<div class="rechnung">${rechnung()}</div>${bester}${zufall || rekord || alt === undefined ? "" : ` Dein Rekord hier: ${text(alt)}.`}`,
        knoepfe: zufall
          ? [
              { text: "Zur Übersicht", tu: () => melde.weiter?.() },
              { text: "Neue Lage", tu: neuePartie, haupt: true },
            ]
          : [
              { text: "Noch einmal", tu: neuePartie },
              { text: ort.letztes ? "Zur Übersicht" : "Weiter", tu: () => melde.weiter?.(), haupt: true },
            ],
      });
    } else {
      melde.versuch?.();
      const leichter = niederlagen === 2 && L.gegnerin > 1 ? " Ab jetzt spielt sie etwas leichter." : "";
      r.ende({
        titel: `Die Piratin gewinnt ${punkte[1]} zu ${punkte[0]}`,
        text: `<div class="rechnung">${rechnung()}</div>${warum()}${leichter}`,
        knoepfe: [...(zufall ? [{ text: "Neue Lage", tu: neuePartie }] : []), { text: "Noch einmal", tu: () => partie(), haupt: true }],
      });
    }
  }
  function neuePartie() {
    if (auftrag.zufall) L = { ...R.zufallslevel(auftrag, neueSaat()), streifen: "nie", nummer: false };
    partie();
  }
  /** Die ausgesuchten Karten gibt es nur beim allerersten Öffnen, sonst könnte man sie sich merken */
  function ersteSaat() {
    const { gesehen = [] } = r.lies();
    if (auftrag.zufall || gesehen.includes(L.id)) return neueSaat();
    r.merke({ gesehen: [...gesehen, L.id] });
    return L.saat;
  }
  /** Neue Partie im selben Level. Die Kartenfolge ist jedes Mal neu, die Schiffe liegen gleich. */
  function partie(neue = neueSaat()) {
    saat = neue;
    nr = 0;
    punkte = [0, 0];
    nahe = Infinity;
    void beginne();
  }

  // ---------- Einführung ----------
  let vorher = null; // { L, stand }: Partie, die für die Erklärung unterbrochen wurde
  /** Alles, um die Partie nach der Erklärung genau dort fortzusetzen. Sonst wäre „?“ ein Weg, schlechte Karten loszuwerden. */
  function halte() {
    if (phase === "ende") return null; // danach beginnt eine neue Partie
    const vorbei = phase === "ergebnis" || phase === "faehrt"; // bei „faehrt“ zählt nr schon den nächsten Schuss
    return { saat, nr: nr + (phase === "ergebnis" ? 1 : 0), punkte: [...punkte], nahe, schuss: vorbei ? null : { ich, sie, k, zeigt, genannt } };
  }
  function erklaere(zaehlt) {
    vorher ??= { L, stand: zaehlt ? null : halte() };
    L = UEBUNG.level;
    uebung = { zaehlt };
    punkte = [0, 0];
    nr = 0;
    uebung.nur = -1; // bis zum ersten eigenen Zug ist nichts zu legen
    void beginne();
    const darf = (i) => () => {
      uebung.nur = i;
      knoepfe();
    };
    const u = uebung;
    void r
      .fuehre([
        {
          text: `Du spielst gegen die Piratin. Ihr bekommt dieselben Karten. Wessen Zahl näher an ${text(UEBUNG.lage.ziel)} liegt, der trifft.`,
          ziel: () => (phase === "legen" ? s.schiff() : null),
          weiter: "Weiter",
        },
        { text: "Die 3 passt zu den Tausendern (T). Tippe auf die erste Kiste.", ziel: () => s.kiste(0), start: darf(0), fertig: () => k > 0 },
        {
          text: "Die 9 passt schlecht. Eine Karte je Schuss darfst du dem Hai geben.",
          ziel: s.hai,
          start: darf(4),
          fertig: () => k > 1,
        },
        {
          text: "Lege den Rest selbst. Der blaue Streifen zeigt, wo deine Kugel landen kann.",
          ziel: () => umfasst(s.kiste(1), s.kiste(3)),
          start: darf(undefined),
          fertig: () => phase === "feuer",
        },
        {
          text: "Auch die Piratin ist fertig. Feuere, dann siehst du beide Abstände zum Schiff.",
          ziel: () => $("los"),
          fertig: () => phase !== "feuer",
        },
      ])
      .then((ganz) => {
        if (uebung !== u) return;
        if (ganz) return void (uebung.nur = undefined);
        // Übersprungen: gleich mit dem Level beginnen
        uebungVorbei();
      });
  }
  function uebungVorbei() {
    const { L: alt, stand } = vorher,
      mit = uebung.zaehlt && alt.stellen === UEBUNG.level.stellen && punkte[0] > 0;
    uebung = vorher = null;
    L = alt;
    if (stand) {
      ({ saat, nr, punkte, nahe } = stand);
      return void beginne(stand.schuss);
    }
    if (!mit) return auftrag.zufall ? neuePartie() : partie(ersteSaat());
    saat = ersteSaat();
    nahe = Infinity;
    nr = 1;
    void beginne();
  }

  // ---------- Ziehen ----------
  let griff = null; // { x, y, zieht, ueber }
  const drin = (q, x, y, m = 0) => x > q.x - m && x < q.x + q.b + m && y > q.y - m && y < q.y + q.h + m,
    punkt = (e) => {
      const q = $("blatt").getBoundingClientRect();
      return [e.clientX - q.left, e.clientY - q.top];
    };
  r.hoer($("blatt"), "pointerdown", (e) => {
    if (phase !== "legen" || selbst || !karte || griff || e.target.closest("#pult, header, #karte")) return;
    if (drin(s.karteOrt(), ...punkt(e), 12)) griff = { x: e.clientX, y: e.clientY, id: e.pointerId, zieht: false, ueber: null };
  });
  r.hoer(window, "pointermove", (e) => {
    if (!griff || griff.id !== e.pointerId) return;
    if (!griff.zieht && Math.hypot(e.clientX - griff.x, e.clientY - griff.y) < 8) return;
    griff.zieht = true;
    s.fuehre(karte, e);
    const [x, y] = punkt(e),
      ueber = erlaubt().find((i) => drin(i === n() ? s.hai() : s.kiste(i), x, y, 4)) ?? null;
    if (ueber === griff.ueber) return;
    griff.ueber = ueber;
    s.raender(erlaubt(), ueber);
    if (L.streifen === "immer") streifen(ueber === null ? ich : R.lege(ich, ueber, lage.karten[k]));
  });
  const lass = (e) => {
    if (!griff || griff.id !== e.pointerId) return;
    const g = griff;
    griff = null;
    if (!g.zieht) return;
    if (g.ueber !== null && e.type === "pointerup") return void legen(g.ueber);
    void s.zurueck(karte);
    s.raender(erlaubt());
    streifen();
  };
  r.hoer(window, "pointerup", lass);
  r.hoer(window, "pointercancel", lass);
  r.hoer(window, "keydown", () => (tastatur = true));
  r.hoer(window, "pointerdown", () => (tastatur = false));
  r.hoer($("rest"), "click", restLegen);
  r.hoer($("zeig"), "click", () => {
    zeigt = !zeigt;
    klang.tipp();
    streifen();
    knoepfe();
  });
  r.hoer($("los"), "click", () => (phase === "feuer" ? void feuern() : weiter()));

  // ---------- Nach außen ----------
  function starte(level, neuerOrt = {}) {
    auftrag = level;
    ort = neuerOrt;
    uebung = vorher = null;
    niederlagen = 0;
    phase = "";
    L = level.zufall ? { ...R.zufallslevel(level, neueSaat()), streifen: "nie", nummer: false } : level;
    r.titel(level.name, ort.nummer);
    gelesen = false;
    if (ort.erklaeren) erklaere(true);
    else partie(ersteSaat());
  }
  const probe = {
    stand: () => ({
      level: L.id,
      phase,
      nr,
      punkte: [...punkte],
      stellen: n(),
      ziel: lage?.ziel,
      karte: phase === "legen" ? lage.karten[k] : null,
      k,
      ich,
      sie,
      form: s.form(),
      uebung: !!uebung,
      sieOrt, // Ort, den die Piratin für die Karte vor den Kisten gewählt hat
    }),
    raffer: w.raffer,
    kiste: (i) => (i === n() ? s.hai() : s.kiste(i)),
    karteOrt: s.karteOrt,
    /** Beste Orte für die Karten dieses Schusses (das Kind kennt sie nicht) */
    loesung: () => R.besteLegung(lage.karten.slice(0, n() + 1), lage.ziel, n()).orte,
    /** Spielt über die Knöpfe bis zum Sieg */
    async loese() {
      const p0 = auftrag;
      for (let i = 0; i < 20000 && auftrag === p0; i++) {
        if (r.fuehrt()) $("skip").click();
        else if (phase === "legen" && !selbst) flaechen[probe.loesung()[k]].click();
        else if (phase === "feuer" || phase === "ergebnis") $("los").click();
        else if (phase === "ende") {
          if (punkte[0] > punkte[1]) return true;
          $("ende").querySelector(".haupt").click();
        }
        await new Promise((f) => setTimeout(f, 30));
      }
      return false;
    },
    s,
  };
  return {
    starte,
    beende() {
      lauf++;
      lage = null;
    },
    probe,
  };
}
