// Ablauf und Bedienung der Affenbrücke
import { mit } from "../../spielwerk/satz.js";
import { neueSaat } from "../../spielwerk/zufall.js";
import { KAPITEL } from "./level.js";
import * as R from "./regeln.js";
import { denke, rat, RING } from "./tipps.js";
import { fein, grad, laenge, m, mal, schwenkergebnis } from "./texte.js";
import { zufallslage } from "./zufallslage.js";

const ERSTES = KAPITEL[0].level[0],
  KARTEN = {
    hilfslinie:
      "Ab jetzt siehst du keine Bögen mehr, bevor du baust. Eine Hilfslinie zeigt dir den Bogen für einen Stab. " +
      "Du hast zwei. „Neu bauen“ bringt sie nicht zurück, erst wenn der Affe gelaufen ist, kommt eine dazu.",
    nest: "Das Wespennest sperrt jeden Stab, der den roten Kreis berührt. Über so einen Stab klettert der Affe nicht. Die Brücke hält trotzdem.",
    winkel:
      "Grüne Stäbe haben einen festen Winkel zur Kante. Einer allein genügt. " +
      "Ein Seil schließt das Dreieck. Zwei Seiten und der Winkel dazwischen legen es fest (sws).",
    tele:
      "Teleskopstäbe haben einen festen Winkel, aber keine feste Länge. Nimm zwei. " +
      "Sie wachsen, bis sie sich treffen, höchstens auf 10\u202fm (wsw).",
  };
const BANANE =
    '<svg class="banane" viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M4.2 4.6c.9 7.6 6 12.6 14.9 12.2 1 0 1.3 1.4.4 1.9C11 23 1.7 17.8 2.5 5.2c.1-1 1.5-1.3 1.7-.6z"/></svg>',
  ZIRKEL =
    '<svg class="zirkel" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5.5 6.5 19M12 5.5 17.5 19M12 5.5V2.5M4 15.5c4.5 4 11.5 4 16 0"/>' +
    '<circle cx="12" cy="5.5" r="1.8"/></svg>';

export function baueSpiel(r, s) {
  const { $, klang, melde } = r;
  $("blatt").classList.add("seite"); // quer steht das Bedienfeld rechts: Die Schlucht braucht Höhe
  $("feld").innerHTML = `<div id="kasten" role="group" aria-label="Stäbe im Kasten"></div>
    <div id="tasten"><button class="taste" id="linie" type="button"></button><button class="taste" id="tauschen" type="button">Tauschen</button>
      <button class="taste" id="neu" type="button">Neu bauen</button><button class="haupt" id="los" type="button">Schwenken</button></div>`;

  let L = ERSTES,
    ort = {},
    lage = null,
    p = null, // Bau (regeln.js)
    verlauf = [], // Bau nach jedem Zug
    kante = null, // gewählte Kante mit Endpunkten A und B
    sitz = { a: null, b: null }, // Stellen im Kasten
    zuletzt = "a",
    gezogen = new Set(), // Hilfslinien, die schon da sind
    phase = "leer", // bau, schwenk, lauf, ende
    nr = 0, // Laufnummer: ältere Abläufe hören auf
    fuehrung = 0,
    erlaubt = null, // Einführung: { stab: Stellen } oder { los: true } oder {}
    geparkt = null,
    wunsch = false,
    letztesEnde = null,
    runden = 0, // Läufe des Affen in diesem Level, danach geht es schneller
    hauptSeit = 0,
    gemeldet = false,
    startfrei = true, // kurz nach dem Schwenken nicht: Wer weitertippt, soll den Affen nicht losschicken
    konto = null, // je Schlucht, überlebt „Neu bauen“: { linien (noch da), gezogen, verloren, gelaufen, gezaehlt }
    best = 0,
    takt = 0, // mit jedem Zug beginnen die Tipps wieder bei Stufe 1
    gemeint = null; // was der offene Tipp meint: { kante, punkt, stab }

  s.klaenge(
    () => klang.rausch({ dauer: 0.25, staerke: 0.12, von: 500, bis: 1500 }),
    () => (
      klang.ton(150 + Math.random() * 40, { dauer: 0.07, staerke: 0.09, bis: 110, art: "triangle" }),
      klang.rausch({ dauer: 0.04, staerke: 0.05, von: 1500 })
    ),
    klang.platsch,
  );

  const stueck = (i) => (i === null ? null : R.stueck(lage.kasten[i])),
    gehalten = () => ["a", "b"].filter((e) => sitz[e] !== null),
    frei = () => phase === "bau",
    darf = (was) => frei() && (!erlaubt || erlaubt[was]);
  /** passt zusammen: zwei Stäbe, zwei Teleskopstäbe oder ein Winkelstab */
  const bereit = () => {
    const l = gehalten();
    return !!kante && (l.length === 2 || (l.length === 1 && stueck(sitz[l[0]]).art === "winkel"));
  };

  // ---------- Schilder über dem Spielfeld ----------
  // Die Einführung liegt als flache Karte unten über dem Fluss, damit Affe, Stäbe und Bögen zu sehen bleiben. Am Handy auch die übrigen Karten
  const klein = matchMedia("(orientation: portrait) and (max-width: 560px), (orientation: landscape) and (max-height: 500px)");
  r.karteOrt((b, h) => {
    const f = r.frei(),
      k = $("karte"),
      flach = r.fuehrt();
    k.classList.toggle("flach", flach);
    if (!flach) {
      if (!klein.matches) return null;
      const hoch = k.offsetHeight, // die Karte war eben vielleicht noch flach, dann stimmt h nicht
        unten = f.y + f.h - hoch - 4,
        o = gemeint?.punkt && kreisOrt(); // liegt der gemeinte Ort dort, kommt die Karte nach oben
      return { x: f.x + (f.b - b) / 2, y: o && o.y + o.h > unten ? f.y + 4 : unten };
    }
    const B = Math.min(f.b - 16, parseFloat(getComputedStyle($("blatt")).fontSize) * 40);
    k.style.width = B + "px";
    return { x: f.x + (f.b - B) / 2, y: f.y + f.h - k.offsetHeight - 6, b: B };
  });
  // ---------- Tipps ----------
  const kreis = document.createElement("i");
  kreis.id = "gemeint";
  kreis.hidden = true;
  $("blatt").append(kreis);
  /** Rechteck um den Ort, an dem das Gelenk landen soll */
  const kreisOrt = () => {
    const q = s.pixel(gemeint.punkt),
      g = RING * s.masstab();
    return { x: q.x - g, y: q.y - g, b: 2 * g, h: 2 * g };
  };
  s.w.jeBild(() => {
    if (!gemeint?.punkt) return;
    const o = kreisOrt();
    Object.assign(kreis.style, { left: o.x + "px", top: o.y + "px", width: o.b + "px", height: o.h + "px" });
  });
  function markiere(t) {
    gemeint = t;
    kreis.hidden = !t?.punkt;
    [...$("kasten").children].forEach((b, i) => b.classList.toggle("gemeint", !!t?.stab.includes(i)));
    for (const [n, q] of schilder) if (n[0] === "k") q.e.classList.toggle("gemeint", !!t && n === "k" + t.kante);
  }
  /** Tippstufe 2 oder 3 zum jetzigen Bau */
  function stufe(n) {
    return {
      text() {
        if (phase === "ende") return "Der Affe ist schon gelaufen. Beim nächsten Bau passen die Tipps wieder.";
        if (phase !== "bau") return "Warte, bis sich nichts mehr bewegt. Dann passt der Tipp zu deiner Brücke.";
        const t = rat(p, n, kante?.s ?? null);
        // Stufe 3 spricht vom orangen Ende: Die Farben sieht man erst an der gewählten Kante
        if (t.hilft && kante?.s !== t.kante) waehle(t.kante);
        markiere(t);
        return t.text;
      },
      ziel: () => (gemeint?.punkt ? kreisOrt() : null), // Die Karte weicht dem Kreis aus
      zu: () => markiere(null),
    };
  }
  /** Der Löser rechnet in kleinen Stücken nebenbei vor, sobald nach dem Zug wieder Ruhe ist */
  let denkt = 0;
  function denkeVor() {
    clearTimeout(denkt);
    const g = denke(R.kopie(p)),
      weiter = () => {
        const t = performance.now();
        while (performance.now() - t < 5) if (g.next().done) return;
        denkt = setTimeout(weiter, 30);
      };
    denkt = setTimeout(weiter, 900);
  }
  function hilfe() {
    takt++;
    denkeVor();
    r.hilfe({ tipp: [L.tipp + " ".repeat(takt % 2), stufe(2), stufe(3)], erklaerung: einfuehrung,
      mehr: L.zufall ? [{ text: "Neue Lage", tu: () => !geparkt && beginne(true) }] : [] });
  }
  const schilder = new Map(); // Name → { e, ort: () => [x, y] oder null, x, y }
  function schild(name, html, klasse, wo, knopf) {
    const e = document.createElement(knopf ? "button" : "span");
    if (knopf) {
      e.type = "button";
      e.addEventListener("click", knopf.tu);
      e.setAttribute("aria-label", knopf.name);
    }
    e.className = "schild " + klasse;
    e.innerHTML = `<b>${html}</b>`;
    $("schilder").append(e);
    schilder.get(name)?.e.remove();
    schilder.set(name, { e, wo });
  }
  function ohne(filter) {
    for (const [n, q] of schilder) if (filter(n)) (q.e.remove(), schilder.delete(n));
  }
  s.w.jeBild(() => {
    for (const q of schilder.values()) {
      const o = q.wo(),
        t = o ? s.pixel(o) : null,
        lage = t ? `translate(${t.x.toFixed(1)}px, ${t.y.toFixed(1)}px) translate(-50%, -50%)` : "";
      if (lage === q.alt) continue;
      q.alt = lage;
      q.e.style.transform = lage;
      q.e.style.visibility = lage ? "" : "hidden";
    }
  });
  const kurz = (x) => (x.art === "stab" ? m(x.l) : x.art === "winkel" ? `${m(x.l)}, ${grad(x.w)}` : grad(x.w));
  /** Stelle auf der Kante, an der das Schild keine Banane verdeckt */
  function platz(A, B) {
    const stoert = (t) =>
      Math.min(1.1, ...[...lage.bananen, ...lage.nester].map(([x, y]) => Math.hypot(A[0] + (B[0] - A[0]) * t - x, A[1] + (B[1] - A[1]) * t - y)));
    return [0.5, 0.4, 0.6, 0.3, 0.7, 0.24, 0.76].reduce((a, t) => (stoert(t) > stoert(a) + 0.05 ? t : a));
  }
  function zeigeSchilder() {
    ohne((n) => n !== "breite");
    // Während der Einführung liegt dort die Karte
    if (!schilder.has("breite")) schild("breite", m(lage.breite), "mass", () => (r.fuehrt() ? null : [lage.breite / 2, lage.fluss + 0.62]));
    if (phase !== "bau" && phase !== "schwenk") return;
    for (const k of phase === "bau" ? R.kanten(p) : []) {
      const [A, B] = [p.punkte[k.a], p.punkte[k.b]],
        an = kante?.s === k.s,
        t = platz(A, B);
      schild("k" + k.s, laenge(k.l), "kante" + (an ? " an" : ""), () => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t], {
        tu: () => waehle(k.s),
        name: `Kante mit ${String(Math.round(k.l * 10) / 10).replace(".", ",")} m wählen`,
      });
      schilder.get("k" + k.s).e.classList.toggle("gemeint", gemeint?.kante === k.s);
    }
    for (const e of gehalten())
      schild(
        "h" + e,
        kurz(stueck(sitz[e])),
        "halt " + e,
        () => s.haltepunkt(e, 0.55),
        phase === "bau" && { tu: () => nimm(e), name: "Zurück in den Kasten" },
      );
  }

  // ---------- Bedienfeld ----------
  const HOCH = 62, // Höhe eines Stabs mit 8 m im Kasten, wenn die Stäbe stehen
    LANG = 192; // seine Breite, wenn sie liegen
  /** Stäbe stehen im Kasten (hochkant und Handy) oder liegen (Bedienfeld an der Seite), immer im selben Maßstab */
  function stabbild(x, liegt) {
    const g = liegt ? LANG : HOCH,
      dick = liegt ? 12 : 9,
      l = ((x.l ?? 5) / 8) * g,
      [hell, tief] = { stab: ["#efb845", "#94601d"], winkel: ["#a5bd4e", "#4f6a1c"], tele: ["#c6d0d4", "#8f6a1f"] }[x.art],
      teile =
        x.art === "tele"
          ? [
              [0, 0.3, 1],
              [0.3, 0.58, 0.82],
              [0.58, 0.82, 0.66],
              [0.82, 1, 0.5],
            ]
          : [[0, 1, 1]],
      ringe = x.art === "tele" ? [0.3, 0.58, 0.82].map((t) => l * t) : Array.from({ length: x.l - 1 }, (_, i) => ((i + 1) / 8) * g),
      // u läuft am Stab entlang, v quer dazu
      kasten = (u, v, a, b, mehr) =>
        `<rect ${liegt ? `x="${u + 1}" y="${11 + v}" width="${a}" height="${b}"` : `x="${v}" y="${g + 1 - u - a}" width="${b}" height="${a}"`} ${mehr}/>`,
      bild =
        teile.map(([a, c, q]) => kasten(l * a, (-dick * q) / 2, l * (c - a), dick * q, `rx="1.5" fill="${hell}" stroke="${tief}"`)).join("") +
        ringe.map((u) => kasten(u - 1, -dick / 2 - 1.5, 2.2, dick + 3, `rx="1" fill="${tief}"`)).join(""),
      winkel = x.w === undefined ? "" : winkelbild(x.w, liegt);
    return liegt
      ? `<svg class="liegt" viewBox="0 0 ${LANG + 2} 22" aria-hidden="true">${bild}</svg>${winkel ? `<svg class="liegt klein" viewBox="0 0 44 22" aria-hidden="true">${winkel}</svg>` : ""}`
      : `<svg class="steht" viewBox="-22 0 44 ${HOCH + 2}" aria-hidden="true">${winkel}<g transform="translate(${winkel ? -13 : 0} 0)">${bild}</g></svg>`;
  }
  /** kleines Winkelzeichen neben dem Stab */
  function winkelbild(w, liegt) {
    const a = (w * Math.PI) / 180,
      cx = liegt ? (w > 95 ? 22 : 14) : w > 95 ? 0 : 2, // bleibt im Knopf, auch bei stumpfem Winkel
      cy = liegt ? 20 : HOCH - 2,
      [x, y] = [cx + Math.cos(a) * 17, cy - Math.sin(a) * 17],
      [u, v] = [cx + Math.cos(a) * 8, cy - Math.sin(a) * 8];
    return `<path class="wz" d="M${cx + 16} ${cy}H${cx}L${x.toFixed(1)} ${y.toFixed(1)}"/><path class="wb" d="M${cx + 8} ${cy}A8 8 0 0 0 ${u.toFixed(1)} ${v.toFixed(1)}"/>`;
  }
  function baueKasten() {
    $("kasten").innerHTML = lage.kasten
      .map((k, i) => {
        const x = R.stueck(k),
          name = x.art === "stab" ? `Stab ${x.l} m` : x.art === "winkel" ? `Winkelstab ${x.l} m, ${x.w}°` : `Teleskopstab ${x.w}°`;
        const text = (x.l ? `<span>${mit(x.l, "m")}</span>` : "") + (x.w ? `<span class="${x.l ? "w" : ""}">${x.w}°</span>` : "");
        return `<button type="button" class="stab ${x.art}" data-i="${i}" aria-label="${name}">${stabbild(x, false)}${stabbild(x, true)}<b>${text}</b></button>`;
      })
      .join("");
    $("kasten").classList.toggle(
      "mitwinkel",
      lage.kasten.some((k) => typeof k === "string"),
    );
    $("kasten").style.setProperty("--n", lage.kasten.length);
  }
  function zeige() {
    if (!p) return;
    const u = R.urteil(p),
      da = p.dreiecke.length > 0,
      schwenkbar = bereit(),
      gut = R.geschafft(p, u),
      hat = gehalten().length > 0;
    [...$("kasten").children].forEach((b, i) => {
      const e = sitz.a === i ? "a" : sitz.b === i ? "b" : "";
      b.classList.toggle("weg", !p.kasten.includes(i));
      b.classList.toggle("a", e === "a");
      b.classList.toggle("b", e === "b");
      b.setAttribute("aria-pressed", String(!!e));
      b.disabled = !frei() || !p.kasten.includes(i) || (!!erlaubt && !erlaubt.stab?.includes(i));
    });
    $("linie").hidden = !!L.immerBoegen && !geparkt;
    $("linie").innerHTML = `${ZIRKEL}<span class="lang">Hilfslinie</span> <b>${konto.linien}</b>`;
    $("linie").setAttribute("aria-label", `Hilfslinie zeigen, noch ${konto.linien}`);
    $("linie").disabled = !darf("linie") || !konto.linien || !naechsteLinie();
    $("tauschen").disabled = !darf("tausch") || !hat;
    $("neu").disabled = !frei() || !!erlaubt || (!verlauf.length && !hat);
    // Erst wenn der Lauf einen Sinn hat: ein Gelenk am Fels, oder kein Dreieck geht mehr auf
    const weiter = R.gehtWeiter(p),
      affe = !hat && da && (!weiter || p.punkte.some((q) => R.amFels(lage, q)));
    s.einladen(phase === "bau" && da && !kante && !gut && weiter ? R.kanten(p).map(mitPunkten) : []);
    $("los").textContent = affe ? "Affe starten" : "Schwenken";
    $("los").disabled = !darf("los") || !(affe ? startfrei : schwenkbar);
    $("los").classList.toggle("haupt", !affe || gut);
    $("los").classList.toggle("taste", affe && !gut);
    $("neu").classList.toggle("rat", !hat && (da || p.weg.length > 0) && !gut && !weiter);
    if (phase !== "lauf" && phase !== "schwenk") zaehle(u.bananen.length);
    zeigeSchilder();
  }
  const zaehle = (n) => r.zaehler(`${BANANE}<span class="${n >= lage.ziel ? "voll" : ""}">${n}<span class="von">/</span>${lage.ziel}</span>`);
  const ziel = () => `Komm auf den Fels rechts und hol mindestens ${mal(lage.ziel, "Banane", "Bananen")}.`;
  function frage() {
    const l = gehalten();
    if (!frei()) return;
    if (!kante) return r.satz(verlauf.length ? "Tippe eine Kante an, um weiterzubauen." : ziel());
    if (!l.length) return r.satz(verlauf.length ? `<span>Wähle zwei Stäbe für die Kante mit ${laenge(kante.l)}.</span>` : ziel());
    const x = stueck(sitz.a),
      y = stueck(sitz.b),
      eins = x ?? y;
    if (l.length === 1 && eins.art !== "winkel") return r.satz(`<span>Jetzt ein Stab für das ${x ? "blaue" : "orange"} Ende.</span>`);
    if (eins.art === "stab") return r.satz(`<span>Treffen sich ${m(x.l)} und ${m(y.l)} über der Kante mit ${laenge(kante.l)}? Und wo?</span>`);
    if (eins.art === "tele") return r.satz(`<span>Wo treffen sich ${grad(x.w)} und ${grad(y.w)} über der Kante mit ${laenge(kante.l)}?</span>`);
    r.satz(`<span>Der Stab sitzt am ${x ? "orangen" : "blauen"} Ende. „Tauschen“ setzt ihn ans andere.</span>`);
  }

  // ---------- Bauen ----------
  const mitPunkten = (k) => k && { ...k, A: p.punkte[k.a], B: p.punkte[k.b] };
  function halteAlles() {
    for (const e of ["a", "b"]) s.halte(e, stueck(sitz[e]));
  }
  function blende() {
    if (!L.immerBoegen || geparkt?.echt === false) return;
    s.raeumeSpuren();
    if (kante) for (const e of gehalten()) s.hilfslinie(e, stueck(sitz[e]), true);
  }
  function waehle(i) {
    if (!frei() || (erlaubt && !erlaubt.kante)) return;
    const k = mitPunkten(R.kanten(p).find((q) => q.s === i));
    if (!k) return;
    if (kante?.s === i && !gehalten().length) return;
    kante = k;
    klang.tipp();
    s.waehle(kante);
    halteAlles();
    blende();
    frage();
    zeige();
    blick(0.35);
  }
  /** Stück i an ein Ende, ohne Angabe ans nächste freie */
  function setze(i, ende) {
    if (!frei() || !p.kasten.includes(i) || (erlaubt && !erlaubt.stab?.includes(i))) return;
    for (const e of ["a", "b"])
      if (sitz[e] === i) {
        if (!ende || e === ende) return nimm(e);
        sitz[e] = null;
      }
    if (!kante) {
      const l = R.kanten(p);
      if (l.length > 1) {
        klang.schade();
        return r.satz("Tippe zuerst eine Kante an der Brücke an.", true);
      }
      kante = mitPunkten(l[0]);
      s.waehle(kante);
    }
    const art = R.stueck(lage.kasten[i]).art;
    for (const e of ["a", "b"]) if (sitz[e] !== null && (art === "winkel" || stueck(sitz[e]).art !== art)) sitz[e] = null;
    const e = ende ?? (sitz.a === null ? "a" : sitz.b === null ? "b" : zuletzt);
    sitz[e] = i;
    zuletzt = e;
    klang.klack();
    halteAlles();
    blende();
    frage();
    zeige();
    blick(0.35);
  }
  function nimm(e) {
    if (!frei() || erlaubt) return;
    sitz[e] = null;
    klang.tipp();
    halteAlles();
    blende();
    frage();
    zeige();
  }
  function tausche() {
    if (!darf("tausch") || !gehalten().length) return;
    [sitz.a, sitz.b] = [sitz.b, sitz.a];
    zuletzt = zuletzt === "a" ? "b" : "a";
    klang.klack();
    halteAlles();
    blende();
    frage();
    zeige();
  }
  const linienname = (e) => `${kante.s}:${e}:${lage.kasten[sitz[e]]}`;
  const naechsteLinie = () => (kante ? gehalten().find((e) => !gezogen.has(linienname(e))) : null);
  function hilfslinie() {
    const e = naechsteLinie();
    if (!darf("linie") || !e || !konto.linien) return;
    konto.linien--;
    konto.gezogen++;
    gezogen.add(linienname(e));
    klang.ton(620, { dauer: 0.35, staerke: 0.05, bis: 880 });
    s.hilfslinie(e, stueck(sitz[e]));
    zeige();
  }
  const blick = (dauer = 0) => s.zeige([...p.punkte, ...s.spitzen()], dauer);

  async function schwenke() {
    if (!darf("los") || !bereit()) return;
    clearTimeout(denkt); // während der Bewegung nicht rechnen
    if (!r.fuehrt()) r.karteZu();
    const mein = ++nr,
      k = kante,
      [x, y] = [stueck(sitz.a), stueck(sitz.b)],
      z = { s: k.s, a: sitz.a, b: sitz.b },
      e = R.baue(p, z);
    phase = "schwenk";
    if (!e.ok) konto.verloren++;
    verlauf.push(R.kopie(p));
    s.raeumeSpuren();
    zeige();
    klang.rausch({ dauer: 0.8, staerke: 0.1, von: 300, bis: 1100 });
    const unterwegs = { sss: "Die Stäbe schwenken aufeinander zu.", sws: "Der Stab schwenkt in seinen Winkel." };
    r.satz(`<span>${unterwegs[e.satz] ?? "Die Teleskopstäbe wachsen aufeinander zu."}</span>`);
    const text = schwenkergebnis(e, k.l, x, y);
    if (e.ok) {
      void s.zeige([...p.punkte], 0.7);
      await s.schliesse(e, p, {
        klack: () => {
          klang.klack();
          klang.glocke(660);
        },
        wachse: () => klang.rausch({ dauer: 0.5, staerke: 0.12, von: 700, bis: 2600 }),
      });
    } else {
      await s.verfehle(e, {
        zeig(A, B) {
          klang.schade();
          r.satz(text, true);
          if (e.fehlt > 0 && e.grund !== "weit") {
            s.luecke(A, B);
            schild("luecke", fein(e.fehlt), "luecke", () => [(A[0] + B[0]) / 2 + k.n[0] * 1.1, (A[1] + B[1]) / 2 + k.n[1] * 1.1]);
          }
        },
        los: () => ohne((n) => n[0] === "h" || n === "luecke"),
        halt: verlauf.filter((q) => q.weg.length).length > 1 ? 1 : 1.5,
      });
    }
    if (mein !== nr) return;
    sitz = { a: null, b: null };
    phase = "bau";
    hilfe();
    if (e.ok) {
      kante = null;
      gezogen.clear();
      s.raeumeBoegen();
      startfrei = false;
      void s.w.warte(0.9).then(() => mein === nr && phase === "bau" && (s.raeumeSpuren(), (startfrei = true), zeige()));
      nachDreieck(e, text);
    } else {
      s.raeumeSpuren();
      if (!R.gehtWeiter(p) && !R.geschafft(p)) (s.waehle((kante = null)), r.satz(`${text}<span>Kein Dreieck geht mehr auf.</span>`, true));
      else if (R.kanten(p).every((q) => q.s !== k.s)) s.waehle((kante = null));
    }
    zeige();
    blick(0.4);
    if (wunsch) void einfuehrung();
  }
  /** Bananen in Reichweite, Wespen, und was der neue Punkt bedeutet */
  function nachDreieck(e, text) {
    const u = R.urteil(p);
    s.zeigeReichweite(u.bananen);
    s.wespen(
      u.gesperrt.map((i) => {
        const g = p.stangen[i],
          n = lage.nester.find(([x, y, q]) => R.abstand([x, y], p.punkte[g.a], p.punkte[g.b]).d < q),
          [A, B] = [p.punkte[g.a], p.punkte[g.b]],
          { t } = R.abstand(n, A, B);
        return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
      }),
    );
    const [x, y] = e.punkt,
      jetzt = u.bananen.length,
      weiter = R.gehtWeiter(p),
      dann = weiter ? " Tippe eine Kante an." : "";
    if (R.geschafft(p, u)) {
      klang.fang(4);
      return r.satz(`<span>Die Brücke reicht bis zum Fels und ${jetzt === 1 ? "1 Banane ist" : jetzt + " Bananen sind"} in Reichweite.</span>`, true);
    }
    if (u.drueben >= 0)
      return r.satz(
        `<span>Die Brücke reicht bis zum Fels. In Reichweite: ${jetzt} von ${mal(lage.ziel, "Banane", "Bananen")}.${weiter ? " Du kannst weiterbauen." : ""}</span>`,
        true,
      );
    if (R.amFels(lage, e.punkt)) return r.satz(`<span>Das Gelenk sitzt am Fels, aber der Weg dorthin ist von Wespen gesperrt.${dann}</span>`, true);
    if (x >= lage.breite)
      return r.satz(`<span>Das Gelenk ist drüben, liegt aber ${m(Math.max(0.1, y - lage.oben))} über dem Fels.${dann}</span>`, true);
    if (!weiter)
      return r.satz(
        `<span>Bis zum Fels fehlen ${m(Math.max(0.1, lage.breite - Math.max(...p.punkte.map((q) => q[0]))))}, und kein Dreieck geht mehr auf.</span>`,
        true,
      );
    r.satz(`${text}<span>${dann}</span>`, true);
  }

  // ---------- Affe ----------
  async function affeLos() {
    if (!darf("los") || !p.dreiecke.length) return;
    r.karteZu();
    const mein = ++nr,
      u = R.urteil(p),
      gut = R.geschafft(p, u);
    phase = "lauf";
    kante = null;
    s.waehle(null);
    s.raeumeSpuren();
    s.raeumeBoegen();
    zeige();
    let n = 0;
    zaehle(0);
    r.satz("Der Affe hangelt los.");
    void s.zeige([...p.punkte], 0.4);
    const weg = R.weg(p, u);
    await s.hangle(weg, runden ? 8 : 6, () => (klang.fang(n * 2), zaehle(++n)));
    if (mein !== nr) return;
    runden++;
    konto.gelaufen = true;
    if (u.drueben >= 0) {
      if (gut) klang.jubel();
      else klang.schade();
      if (gut && !gemeldet) ((gemeldet = true), melde.geschafft?.());
      if (gut && L.zufall && !konto.gezaehlt) ((konto.gezaehlt = true), r.merke({ schluchten: (r.lies().schluchten ?? 0) + 1 }));
      await s.oben(p.punkte[u.drueben], gut);
    } else {
      await s.stuerze(p.punkte[u.weit]);
      klang.schade();
    }
    if (mein !== nr) return;
    if (!gut) melde.versuch?.();
    await s.w.warte(gut ? 0.5 : 0.35);
    if (mein !== nr) return;
    phase = "ende";
    letztesEnde = ergebnis(u, gut);
    r.ende(letztesEnde);
    zeige();
    if (wunsch) void einfuehrung();
  }
  function woran(u) {
    if (u.drueben >= 0) return `${u.bananen.length} von ${lage.ziel} nötigen Bananen ${u.bananen.length === 1 ? "war" : "waren"} in Reichweite.`;
    if (p.punkte.some((q) => R.amFels(lage, q))) return "Ein Gelenk sitzt am Fels, aber der Weg dorthin führt über einen Stab am Wespennest.";
    const drueber = p.punkte.filter((q) => q[0] >= lage.breite - 1e-6).sort((a, b) => a[1] - b[1])[0];
    if (drueber) return `Das Gelenk ist drüben, liegt aber ${m(Math.max(0.1, drueber[1] - lage.oben))} über dem Fels.`;
    return `Vom letzten Gelenk bis zum Fels fehlen ${m(Math.max(0.1, lage.breite - p.punkte[u.weit][0]))}.`;
  }
  /** Ab welchem Zug war das Ziel nicht mehr zu erreichen? */
  function rueckblick() {
    const i = verlauf.findIndex((q) => !R.loese(q, q.kasten.length));
    if (i < 0) return "Mit deinen übrigen Stäben wäre es noch gegangen.";
    if (!i) return "Schon nach deinem 1. Zug ging es nicht mehr.";
    return `Nach deinem ${i}. Zug wäre es noch gegangen.`;
  }
  /** Bau zurückholen, wie er vor dem Lauf war */
  function weiterbauen() {
    konto.gelaufen = false;
    aufstellen(p, verlauf);
  }
  function ergebnis(u, gut) {
    const nochmal = { text: "Noch einmal", tu: () => beginne() },
      weiter = { text: ort.letztes ? "Zur Übersicht" : "Weiter", tu: () => melde.weiter?.() },
      neu = { text: "Neue Lage", tu: () => beginne(true), haupt: true };
    if (!gut) {
      const geht = !!R.loese(p, p.kasten.length);
      return {
        titel: u.drueben >= 0 ? "Zu wenig Bananen" : "Nicht hinübergekommen",
        text: `${woran(u)} ${rueckblick()}`,
        knoepfe: geht
          ? [nochmal, { text: "Weiterbauen", tu: weiterbauen, haupt: true }]
          : [...(L.zufall ? [{ ...neu, haupt: false }] : []), { ...nochmal, haupt: true }],
        fest: true,
      };
    }
    const n = u.bananen.length,
      alle = lage.bananen.length,
      sauber = !konto.verloren && !konto.gezogen && !L.immerBoegen,
      womit = `mit ${lage.dreiecke === 3 ? "drei" : "zwei"} Dreiecken`,
      grenze = n === alle ? "" : best > n ? ` M${womit.slice(1)} gehen auch ${best}.` : n === best ? ` Mehr gehen ${womit} nicht.` : "";
    return {
      titel: "Drüben",
      text:
        `${n} von ${alle} Bananen, ${mal(p.kasten.length, "Stab", "Stäbe")} übrig.${grenze}` +
        (sauber ? " Kein Stab verloren, keine Hilfslinie gebraucht." : "") +
        (L.zufall ? ` Geschaffte Schluchten: ${r.lies().schluchten ?? 1}.` : ""),
      knoepfe: L.zufall ? [weiter, nochmal, neu] : [nochmal, { ...weiter, haupt: true }],
      fest: true,
    };
  }

  // ---------- Partie ----------
  function starte(level, neuOrt = {}) {
    L = level;
    ort = neuOrt;
    fuehrung++;
    geparkt = null;
    erlaubt = null;
    wunsch = false;
    runden = 0;
    r.karteZu();
    r.titel(L.name, ort.nummer);
    beginne(true);
    if (ort.erklaeren) void einfuehrung();
    else if (L.karte && !r.lies()[L.karte]) {
      r.merke({ [L.karte]: true });
      void r.karte(KARTEN[L.karte], { knopf: "Los geht es" });
    }
  }
  function beginne(neu = false) {
    if (neu || !lage) lage = L.zufall ? zufallslage(neueSaat()) : L.lage;
    if (neu) {
      best = L.best ?? R.bestwert(lage);
      konto = { linien: lage.boegen, gezogen: 0, verloren: 0, gelaufen: false, gezaehlt: false };
    }
    if (konto.gelaufen) ((konto.gelaufen = false), (konto.linien = Math.min(lage.boegen, konto.linien + 1)));
    gemeldet = false;
    aufstellen(R.neuerBau(lage), []);
  }
  function aufstellen(bau, alt) {
    nr++;
    s.w.stopp();
    r.ende(null);
    letztesEnde = null;
    p = bau;
    verlauf = alt;
    sitz = { a: null, b: null };
    gezogen = new Set();
    phase = "bau";
    startfrei = true;
    ohne(() => true);
    s.schlucht(lage);
    s.gleicheAb(p);
    s.zeigeReichweite(R.urteil(p).bananen);
    kante = p.dreiecke.length ? null : mitPunkten(R.kanten(p)[0]);
    s.waehle(kante);
    baueKasten();
    if (!r.fuehrt()) r.karteZu();
    hilfe();
    blick();
    frage();
    zeige();
  }
  function neuBauen() {
    if (!frei() || erlaubt) return;
    klang.tipp();
    if (p.dreiecke.length || p.weg.length) melde.versuch?.();
    beginne();
  }

  // ---------- Einführung ----------
  async function einfuehrung() {
    wunsch = phase === "schwenk" || phase === "lauf";
    if (wunsch) return;
    const meine = ++fuehrung;
    if (lage !== ERSTES.lage || verlauf.length || phase !== "bau") {
      geparkt ??= { L, lage, p, verlauf, ende: letztesEnde, best, gemeldet, konto: { ...konto } };
      L = ERSTES;
      lage = ERSTES.lage;
    }
    aufstellen(R.neuerBau(lage), []);
    const nur = (was) => () => ((erlaubt = was), zeige()),
      stelle = (i) => $("kasten").children[i],
      [f1, f2] = lage.kasten.map((l, i) => (l === 5 ? i : -1)).filter((i) => i >= 0);
    nur({})();
    const ganz = await r.fuehre([
      {
        text: `Bau dem Affen eine Brücke aus Dreiecken. Die Schlucht ist ${m(lage.breite)} breit.`,
        weiter: "Weiter",
      },
      {
        text: `Tippe einen Stab mit ${m(5)} an. Er kommt an das orange Ende.`,
        ziel: () => stelle(f1),
        start: nur({ stab: [f1] }),
        fertig: () => sitz.a !== null,
      },
      {
        text: `Tippe noch einen Stab mit ${m(5)} an. Er kommt an das blaue Ende.`,
        ziel: () => stelle(f2),
        start: nur({ stab: [f2] }),
        fertig: () => sitz.b !== null,
      },
      {
        text: "Wo sich die Bögen schneiden, treffen sich die Stäbe.",
        ziel: () => $("los"),
        start: nur({ los: true }),
        fertig: () => verlauf.length > 0 && phase === "bau",
      },
      {
        text: "Bau an einer neuen Kante weiter bis zum Fels. Eine Banane zählt, wenn ein Stab ihren Kreis berührt.",
        start: nur({}),
        weiter: "Los geht es",
      },
    ]);
    if (meine !== fuehrung) return;
    erlaubt = null;
    if (geparkt) wiederher();
    else {
      if (!ganz) frage();
      zeige();
    }
  }
  function wiederher() {
    const g = geparkt;
    geparkt = null;
    ({ L, lage, best, konto } = g);
    aufstellen(g.p, g.verlauf);
    gemeldet = g.gemeldet;
    if (g.ende) {
      phase = "ende";
      letztesEnde = g.ende;
      r.ende(g.ende);
      zeige();
    }
  }

  // ---------- Eingaben ----------
  r.hoer($("los"), "click", (e) => {
    // Ein Doppeltipp auf „Schwenken“ darf nicht gleich den Affen losschicken
    if (e.timeStamp - hauptSeit < 450) return;
    hauptSeit = e.timeStamp;
    if (gehalten().length) void schwenke();
    else void affeLos();
  });
  r.hoer($("tauschen"), "click", tausche);
  r.hoer($("neu"), "click", neuBauen);
  r.hoer($("linie"), "click", hilfslinie);
  r.hoer($("bild"), "pointerdown", (e) => {
    if (!frei()) return;
    const q = s.ebene(e);
    if (!q) return;
    const nah = R.kanten(p)
      .map((k) => ({ k, d: R.abstand(q, p.punkte[k.a], p.punkte[k.b]).d }))
      .sort((a, b) => a.d - b.d)[0];
    if (nah && nah.d * s.masstab() < 30) waehle(nah.k.s);
  });
  // Stab aus dem Kasten ziehen oder antippen
  let zug = null,
    gezogenUm = -1e9;
  r.hoer($("kasten"), "pointerdown", (e) => {
    const b = e.target.closest(".stab");
    if (b && !b.disabled && !zug) zug = { i: +b.dataset.i, id: e.pointerId, x: e.clientX, y: e.clientY, b, bild: null };
  });
  r.hoer(window, "pointermove", (e) => {
    if (!zug || e.pointerId !== zug.id) return;
    if (!zug.bild && Math.hypot(e.clientX - zug.x, e.clientY - zug.y) > 10) {
      zug.bild = zug.b.cloneNode(true);
      zug.bild.className += " zug";
      zug.bild.style.width = zug.b.offsetWidth + "px";
      $("blatt").append(zug.bild);
    }
    if (!zug.bild) return;
    const o = $("blatt").getBoundingClientRect();
    zug.bild.style.transform = `translate(${e.clientX - o.left}px, ${e.clientY - o.top}px) translate(-50%, -85%)`;
  });
  const lass = (e) => {
    if (!zug || e.pointerId !== zug.id) return;
    const { i, bild } = zug;
    zug = null;
    if (!bild) return;
    bild.remove();
    gezogenUm = e.timeStamp;
    const o = $("blatt").getBoundingClientRect(),
      f = r.frei(),
      [x, y] = [e.clientX - o.left, e.clientY - o.top];
    if (e.type !== "pointerup" || !frei() || x < f.x || x > f.x + f.b || y < f.y || y > f.y + f.h) return;
    // nächstes Ende der gewählten Kante, sonst einer freien
    const enden = R.kanten(p)
      .filter((k) => !kante || k.s === kante.s || !gehalten().length)
      .flatMap((k) => ["a", "b"].map((n) => ({ k, n, q: s.pixel(p.punkte[k[n]]) })))
      .map((z) => ({ ...z, d: Math.hypot(z.q.x - x, z.q.y - y) + (kante && z.k.s === kante.s ? 0 : 60) }))
      .sort((a, b) => a.d - b.d);
    const z = enden[0];
    if (!z) return;
    if (kante?.s !== z.k.s) waehle(z.k.s);
    setze(i, z.n);
  };
  r.hoer(window, "pointerup", lass);
  r.hoer(window, "pointercancel", lass);
  r.hoer($("kasten"), "click", (e) => {
    const b = e.target.closest(".stab");
    if (b && e.timeStamp - gezogenUm > 80) setze(+b.dataset.i);
  });

  return {
    starte,
    beende() {
      clearTimeout(denkt);
      nr++;
      fuehrung++;
    },
    probe: {
      stand: () => ({
        level: L.id,
        phase,
        sitz: { ...sitz },
        kante: kante?.s ?? null,
        dreiecke: p?.dreiecke.length,
        kasten: p?.kasten.length,
        weg: p?.weg.length,
        boegen: konto?.linien,
        bananen: p ? R.urteil(p).bananen.length : 0,
        gut: p ? R.geschafft(p) : false,
        zuege: verlauf.length,
        fuehrt: r.fuehrt(),
        lage,
      }),
      raffer: s.w.raffer,
      szene: s,
      rat: (n) => rat(p, n, kante?.s ?? null),
      loesung: () => R.loese(p),
      setze: (i, e) => setze(i, e),
      waehle: (i) => waehle(i),
      los: () => $("los").click(),
      async loese() {
        const warte = (f) =>
          new Promise((fertig) => {
            const t = setInterval(() => f() && (clearInterval(t), fertig()), 30);
          });
        await warte(() => phase === "bau");
        for (const z of R.loese(p) ?? []) {
          waehle(z.s);
          for (const e of ["a", "b"]) if (z[e] !== null) setze(z[e], e);
          hauptSeit = -1e9;
          $("los").click();
          await warte(() => phase === "bau");
        }
        await warte(() => !$("los").disabled);
        hauptSeit = -1e9;
        $("los").click();
        await warte(() => phase === "ende");
      },
    },
  };
}
