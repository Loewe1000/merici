// Ablauf und Bedienung der Murmelbahn
import { FARBEN, ZM } from "./szene.js";
import { groesstesX0, kurventeile, lauf, optionen, R, STUFE, term, TYPEN, uebergaenge, wert } from "./bahn.js";
import { PROBEBAHN } from "./level.js";
import { baueKurve } from "./kurve.js";
import { pausiert } from "../../spielwerk/pause.js";
import { standText } from "../../spielwerk/stand.js";
import { plane, tipp } from "./tipps.js";
import { einlegen } from "./loeser.js";
import { zufallsbahn } from "./zufall.js";
import { fx, heft, minus, NAMEN, plus, satz, v as vari, X0, zahl } from "./satz.js";

const STERN = '<path d="M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.1L12 17.9l-6.3 3.5L7 14.3l-5.2-5 7.1-.9z"/>';
const BILD = {
  gerade: "M10 14 70 40",
  parabel: "M12 6C28 62 52 62 68 6",
  sinus: "M6 27C18 -1 28 -1 40 27S62 55 74 27",
  exp: "M12 5C18 40 36 44 70 46",
  tangente: "M10 12 70 44",
};
const TON = { an: "M4 9v6h4l5 4V5L8 9zM16.500 8.500a5 5 0 0 1 0 7M19 6a8.500 8.500 0 0 1 0 12", aus: "M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6" };
const svg = (d) => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`,
  komma = (w) => zahl(w);

const LEITER = [523, 587, 659, 784, 880, 1047, 1175, 1319];

/** Einführung schon gesehen oder übersprungen, seit die Seite offen ist */
let erklaert = false;

/**
 * Das Spiel in seinem Gerüst (index.js). `melde`: tipp (Stufe 1 bis 3), versuch, geschafft, weiter.
 * Gibt { starte(bahn, { nummer, letztes, erklaeren }), beende(), probe } zurück.
 */
export function baueSpiel({ wurzel, $, s, klang, karte, hinaus, melde, melden, merkeTon }) {
  const ende = new AbortController(),
    { signal } = ende;
  // L = Bahn auf dem Brett. teile[i].n = fester Platz des Namens (0 f, 1 g, 2 h). wahl: Index in teile, -2 = angebaute Rampe, -1 = nichts.
  // dran = gerade verstellte Zahl. ort = Level, das der Kurs geöffnet hat
  let L = PROBEBAHN,
    ort = { bahn: PROBEBAHN, nummer: 0, letztes: false },
    teile = [],
    tang = null,
    wahl = -1,
    dran = null,
    rollt = null,
    blind = false,
    versuche = 0,
    letzter = null,
    ergebnis = false,
    neuesTeil = null,
    uebung = null,
    tippNr = 0, // Stufe des Tipps, die das Kind zu diesem Bau zuletzt offen hatte (0, 1, 2)
    tippOffen = false;
  let bildnr = 0,
    waechter = null,
    raffer = 1;

  // ---- Brett: Teile, Griffe, kurze Namen ----
  const farbe = (t) => (t.typ === "fest" ? FARBEN.fest : FARBEN[nameVon(t)]),
    nameVon = (t) => (t.typ === "fest" ? "f" : t.typ === "tangente" ? "g" : NAMEN[t.n]);
  const alleTeile = () => [...(L.kurve ? kurventeile(L.kurve, tang) : []), ...teile].map((t) => Object.assign(t, { farbe: farbe(t) }));
  const gewaehlt = () => (wahl === -2 ? 1 : wahl >= 0 ? wahl + (L.kurve ? 2 : 0) : -1);
  const frei = () => !rollt && !ergebnis;
  /** Wert, der auf dieser Bahn feststeht */
  const fest = (wer) => !!L.sperre?.[teile[wahl]?.typ]?.includes(wer);
  /** Der Hauptknopf wechselt an derselben Stelle seine Bedeutung: danach kurz keine Tipps, sonst löst ein Doppeltipp zwei Dinge aus */
  let sperrBis = 0;
  const sperre = () => {
    sperrBis = performance.now() + 500;
  };
  function zeichne() {
    const t = alleTeile(),
      i = frei() ? gewaehlt() : -1,
      sicht = !blind || !!rollt || ergebnis,
      marken = s.zeigeTeile(t, i, dran, sicht, !frei());
    [0, 1].forEach((k) => s.setzeGriff(k, frei() && sicht && t[i] && !uebung ? t[i] : null));
    beschrifte(t, marken, sicht);
  }
  let texte = [];
  function beschrifte(t, marken, sicht) {
    const h = [],
      einh = s.einheit();
    texte = [];
    const neu = (x, y, html, cls, f) => {
      texte.push([x, y]);
      h.push(`<div class="mathe ${cls}" style="--f:${f}">${html}</div>`);
    };
    if (sicht && !rollt) {
      const g = t[gewaehlt()],
        F = g?.farbe.text;
      for (const m of marken)
        if (m.art !== "platz")
          neu(
            m.x,
            m.y,
            m.art === "punkt"
              ? vari(m.w)
              : m.art === "x0"
                ? X0
                : m.art === "ort"
                  ? `(0<span class="op">|</span>${zahl(m.w)})`
                  : m.art === "mal"
                    ? `<span class="op">·</span>${zahl(m.w)}`
                    : zahl(m.w, m.art === "bruch" ? "bruch" : ""),
            "marke",
            F,
          );
      const proben = t
        .flatMap((q, i) =>
          Array.from({ length: 81 }, (_, k) => {
            const x = q.von + ((q.bis - q.von) * k) / 80;
            return [i, x, wert(q, x)];
          }),
        )
        .filter((p) => p[2] > -0.4 && p[2] < 9.4);
      if (L.kurve) for (let x = tang.x0; x <= 8; x += 0.1) proben.push([-1, x, L.kurve.f(x)]);
      letzter?.weg.forEach(([x, y], i) => {
        if (i % 4 === 0) proben.push([-1, x, y]);
      }); // Namen auch neben die Punktspur
      const belegt = [
        ...L.sterne.map(([x, y]) => [x, y, 0.75]),
        [...L.start, 0.8],
        ...(letzter?.alle ? [[...letzter.weg.at(-1).slice(0, 2), 0.9]] : []),
        ...marken.map((m) => [m.x, m.y, 0.65]),
        ...s.griffe.filter((q) => q.ort).map((q) => [...q.ort, 0.65]),
      ];
      const guete = (x, y, i) => {
        let w = 0;
        for (const [a, b, r] of belegt) {
          const d = Math.hypot(a - x, b - y);
          if (d < r) w += 6 * (r - d) + 2;
        }
        for (const [k, a, b] of proben) {
          const d = Math.hypot(a - x, b - y);
          if (d < 0.36) w += k === i ? 3 : 1.5;
        }
        if (x > -1.35 && x < 0.3) w += 3;
        if (g?.typ === "parabel" && Math.abs(x - g.p.d) < 0.4) w += 2;
        if (y < 0.35) w += 4;
        return w;
      };
      t.forEach((q, i) => {
        // Name neben die Kurve, wo Platz ist
        let best = null,
          bw = 1e9;
        for (const [k, x, y] of proben)
          if (k === i)
            for (const ab of [0.52, -0.52]) {
              const st = (wert(q, x + 0.01) - y) / 0.01,
                l = Math.hypot(1, st),
                a = x - (ab * st) / l,
                u = y + ab / l;
              if (u < 0.35 || u > 9 || Math.abs(a) > 7.8) continue;
              const w = guete(a, u, i) + (ab < 0 ? 0.4 : 0) + Math.abs(x - (q.von + q.bis) / 2) * 0.05;
              if (w < bw) {
                bw = w;
                best = [a, u];
              }
            }
        if (best) {
          neu(...best, vari(nameVon(q)), "name", q.farbe.text);
          belegt.push([...best, 0.7]);
        }
      });
      // Neuer Funktionstyp: ein Satz am neuen Teil (auf dem Handy über der Formel, siehe text())
      if (neuesTeil && g && !klein() && !tippOffen) {
        const rem = parseFloat(getComputedStyle($("los")).fontSize) / 1.3,
          b = Math.min(7.4, (21 * rem) / einh),
          ho = (5.4 * rem) / einh;
        let best = null,
          bw = 1e9;
        for (let x = -8.2 + b / 2; x <= 8.2 - b / 2; x += 0.4)
          for (let y = ho / 2 + 0.3; y <= 9.2 - ho / 2; y += 0.4) {
            const ab = (a, c) => Math.hypot(Math.max(0, Math.abs(a - x) - b / 2), Math.max(0, Math.abs(c - y) - ho / 2));
            let w = Math.abs(x) < b / 2 + 0.7 ? 0.8 : 0,
              nah = 9;
            for (const [a, c, r] of belegt) if (ab(a, c) < r * 0.8) w += 5;
            for (const [k, a, c] of proben) {
              const d = ab(a, c);
              if (d < 0.3) w += 1.2;
              if (t[k] === g) nah = Math.min(nah, d);
            }
            w += nah * 0.8;
            if (w < bw) {
              bw = w;
              best = [x, y];
            }
          }
        neu(...best, neuesTeil, "neuheit", F);
      }
    }
    $("schilder").style.setProperty("--e", einh + "px");
    $("schilder").innerHTML = h.join("");
    setzeTexte();
  }
  const klein = () => s.einheit() < 30,
    flach = () => innerWidth > innerHeight && innerHeight <= 500; // Handy, Handy quer (Bedienfeld rechts)
  /** Was an der Naht des gewählten Teils los ist, nur mit Zahlen. Leer, wenn dort nichts aneinanderstößt */
  function naht() {
    if (blind || uebung || !frei()) return "";
    const t = alleTeile(),
      i = gewaehlt(),
      n = uebergaenge(t)
        .filter((n) => n.l === i || n.r === i)
        .sort((a, b) => a.glatt - b.glatt)[0];
    if (!n) return "";
    const A = vari(nameVon(t[n.l])),
      B = vari(nameVon(t[n.r])),
      rund = (w) => zahl(Math.round(w * 10) / 10),
      ort = `Bei ${vari("x")}${op("=")}${zahl(n.x)}`;
    if (n.glatt) return `Das Holzstück verbindet ${A} und ${B} glatt.`;
    if (Math.abs(n.stufe) > STUFE) return `${ort} liegt ${B} um ${rund(Math.abs(n.stufe))} ${n.stufe > 0 ? "höher" : "tiefer"} als ${A}.`;
    return `${ort} hat ${A} die Steigung ${rund(n.sl)}, ${B} ${rund(n.sr)}.`;
  }
  function setzeTexte() {
    const k = $("schilder").children;
    texte.forEach(([x, y], i) => {
      const [a, b] = s.schirmJetzt(x, y);
      k[i].style.transform = `translate(-50%,-50%) translate(${a.toFixed(1)}px,${b.toFixed(1)}px)`;
    });
  }
  function zaehler(n) {
    $("zaehler").innerHTML = L.sterne.map((_, i) => `<svg viewBox="0 0 24 24" class="${i < n ? "an" : ""}">${STERN}</svg>`).join("");
    $("zaehler").setAttribute("aria-label", `${n} von ${L.sterne.length} Sternen`);
  }

  // ---- Bedienfeld ----
  const PFEIL = { auf: "M12 7l7 10H5z", ab: "M12 17 5 7h14z", re: "M17 12 7 19V5z", li: "M7 12 17 5v14z" };
  /** Verstellbare Zahl in der Formel. Nur die angetippte zeigt ihre Tasten: ▲▼ macht den Wert größer oder kleiner, ◀▶ verschiebt am Graphen */
  const ohneKlammer = (k) => (typeof k === "string" ? k.replace(/[()]/g, "") : k);
  function stell(html, wer, was, seit = false) {
    if (fest(wer)) return `<span>${html}</span>`;
    const da = dran === wer && frei(),
      taste = (r, p, l) =>
        `<button data-dreh="${wer}" data-r="${r}" aria-label="${was}: ${l}"><svg viewBox="0 0 24 24"><path d="${PFEIL[p]}"/></svg></button>`;
    const tasten = !da
      ? ""
      : seit
        ? `<span class="paar">${taste(-1, "li", "nach links")}${taste(1, "re", "nach rechts")}</span>`
        : `<span class="oben">${taste(1, "auf", "größer")}</span><span class="unten">${taste(-1, "ab", "kleiner")}</span>`;
    return `<span class="stell${da ? " an" : ""}"><button class="wert" data-zahl="${wer}" aria-label="${was}" aria-pressed="${da}">${html}</button>${tasten}</span>`;
  }
  const op = (z) => `<span class="op">${z}</span>`,
    WAS = { m: "Steigung", b: "Höhe auf der y-Achse", a: "Streckfaktor", d: "Verschiebung zur Seite", e: "Verschiebung nach oben" };
  const bereich = (von, bis) => `<div class="formel fuer"><span>für</span>${von}${op("≤")}${vari("x")}${bis ? op("≤") + bis : ""}</div>`;
  const teilKnopf = (typ, neu, wen, name, f) =>
    `<button class="teil${neu ? " neu" : ""}${!neu && wen === wahl ? " an" : ""}" style="--f:${f ?? "#8a6a45"}" data-${neu ? "neu" : "wahl"}="${neu ? typ : wen}" ${neu ? "" : `aria-pressed="${wen === wahl}"`} aria-label="${typ === "tangente" ? "Rampe" : TYPEN[typ].name}${neu ? " einlegen" : ` ${name}`}"><svg viewBox="0 0 80 52"><path d="${BILD[typ]}"/></svg><span>${neu ? TYPEN[typ].name : vari(name)}</span></button>`;
  function tisch() {
    const fokus = wurzel.activeElement?.dataset ?? {},
      F = $("tisch");
    if (!ergebnis) F.style.minHeight = "";
    else if (!F.classList.contains("fertig")) F.style.minHeight = F.offsetHeight + "px"; // Schlussansicht so hoch wie der Bau, damit das Brett stehen bleibt
    F.classList.toggle("fertig", ergebnis);
    F.classList.toggle("laeuft", !!rollt);
    if (ergebnis) return erfolg();
    const vorrat = Object.entries(L.vorrat).flatMap(([typ, n]) => Array.from({ length: n - teile.filter((t) => t.typ === typ).length }, () => typ)),
      anzahl = vorrat.length + teile.length + (L.kurve ? 1 : 0);
    const nurEins = anzahl === 1 && !vorrat.length;
    $("regal").hidden = nurEins; // eine einzige, schon gelegte Rampe braucht keinen Vorrat
    $("regal").innerHTML = nurEins
      ? ""
      : (L.kurve ? teilKnopf("tangente", false, -2, "g", FARBEN.g.text) : "") +
        teile
          .map((t, i) => [t.n, teilKnopf(t.typ, false, i, NAMEN[t.n], farbe(t).text)])
          .sort((a, b) => a[0] - b[0])
          .map((q) => q[1])
          .join("") +
        vorrat.map((typ) => teilKnopf(typ, true)).join("");
    let h = "",
      f = "#5a4a38";
    // f und f′ bleiben hochkant auch bei einem anderen Teil stehen, sonst ändert sich die Höhe und das Brett springt
    const gegeben = L.kurve
      ? `<div class="gegeben${wahl === -2 ? "" : " nebenbei"}" style="--f:${FARBEN.fest.text}"><span><b>${fx("f")}</b>${L.kurve.text}<small>für ${vari("x")}${op("≤")}${X0}</small></span>${L.ohneAbleitung ? "" : `<span><b>${vari("f")}<sup>′</sup>(${vari("x")})${op("=")}</b>${L.kurve.ab}</span>`}</div>`
      : "";
    if (wahl === -2) {
      f = FARBEN.g.text;
      h =
        gegeben +
        `<div class="formel">${fx("g")}${stell(zahl(tang.m, "bruch"), "tm", "Steigung")}${op("·")}(${vari("x")}${stell(minus(tang.x0), "x0", "Stelle x₀", true)})${plus(L.kurve.f(tang.x0))}</div>` +
        bereich(X0, stell(zahl(tang.bis), "bis", "rechtes Ende", true));
    } else if (teile[wahl]) {
      const t = teile[wahl],
        p = t.p;
      f = farbe(t).text;
      h =
        gegeben +
        `<div class="formel">${fx(NAMEN[t.n])}` +
        // Feste Null in der Klammer (Scheitel auf der y-Achse): nur x² statt (x − 0)²
        (fest("d") && !p.d
          ? term(t)
              .map(ohneKlammer)
              .filter((k) => k.p !== "d")
          : term(t)
        )
          .map((k) =>
            typeof k === "string"
              ? k
              : k.art === "minus"
                ? stell(minus(p[k.p]), k.p, WAS.d, true)
                : k.art === "plus"
                  ? stell(plus(p[k.p]), k.p, WAS[k.p])
                  : stell(zahl(p[k.p], k.als), k.p, k.p === "b" ? "Basis" : WAS[k.p]),
          )
          .join("") +
        "</div>" +
        bereich(stell(zahl(t.von), "von", "linkes Ende", true), stell(zahl(t.bis), "bis", "rechtes Ende", true)) +
        (anzahl > 1
          ? `<button class="taste" id="muell" aria-label="${NAMEN[t.n]} vom Brett nehmen">${svg("M5 7h14M10 4h4M7 7l1 13h8l1-13")}</button>`
          : "");
    } else h = `<div class="leise">${teile.length ? "Tippe auf ein Bauteil, um es einzulegen oder zu verstellen." : "Tippe auf ein Bauteil."}</div>`;
    $("term").innerHTML = h;
    $("term").style.setProperty("--f", f);
    text();
    passeFormel();
    $("los").className = rollt ? "stopp" : alleTeile().length ? "" : "leer";
    $("los").innerHTML = rollt
      ? '<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>Stopp'
      : '<svg viewBox="0 0 24 24"><path d="M7 4.500v15l13-7.500z"/></svg>Rollen';
    $("vorschau").hidden = !blind;
    const wieder = fokus.dreh ? `[data-dreh="${fokus.dreh}"][data-r="${fokus.r}"]` : fokus.zahl ? `[data-zahl="${fokus.zahl}"]` : null;
    if (wieder) $("term").querySelector(wieder)?.focus({ preventScroll: true });
    else if (fokus.neu || fokus.wahl) $("regal").querySelector(".an")?.focus({ preventScroll: true });
  }
  /** Eine Zeile Text für alles: Aufgabe, danach das Ergebnis des letzten Laufs (bis wieder etwas verstellt wird) */
  function text() {
    const m = letzter && !letzter.alt && !rollt ? letzter.text : null;
    $("satz").innerHTML = uebung
      ? ""
      : (m ?? (blind ? "Ohne Vorschau. Die Rampen erscheinen erst beim Rollen." : neuesTeil && klein() ? neuesTeil : naht() || satz(L.text)));
    $("satz").classList.toggle("meldung", !!m && !uebung);
  }
  function erfolg() {
    const ta =
      L.kurve && Math.abs(L.kurve.s(tang.x0) - tang.m) < 0.01
        ? `${vari("g")} ist die Tangente an ${vari("f")} bei ${X0}${op("=")}${zahl(tang.x0)}.`
        : "";
    $("regal").hidden = true;
    $("satz").classList.remove("meldung");
    $("satz").innerHTML =
      `Alle ${L.sterne.length} Sterne im ${versuche === 1 ? "ersten" : versuche + "."} Versuch${blind ? ", ganz ohne Vorschau" : ""}.`;
    $("vorschau").hidden = true;
    $("term").innerHTML = `<div class="heft">${alleTeile()
      .map((t) => `<span style="--f:${t.farbe.text}">${fx(nameVon(t))}${t.typ === "fest" ? L.kurve.text : heft(t)}</span>`)
      .join(
        "",
      )}</div>${ta ? `<p>${ta}</p>` : ""}<div class="leiser"><button class="taste" id="umbauen">Umbauen</button>${blind ? "" : '<button class="taste" id="ohne">Noch einmal ohne Vorschau</button>'}</div>`;
    $("los").className = "";
    $("los").textContent = L.zufall ? "Neue Zufallsbahn" : ort.letztes ? "Zur Übersicht" : "Nächste Bahn";
    $("los").focus({ preventScroll: true });
  }
  /** Formel so groß wie möglich: quer alles in einer Zeile, hochkant zwei feste Zeilen */
  function passeFormel() {
    const t = $("term");
    let g = innerWidth > innerHeight ? 2.15 : 2.3;
    do {
      t.style.setProperty("--g", `calc(${g} * var(--rem))`);
      g -= 0.08;
    } while (g > 1.2 && ragtRaus(t));
  }
  const ragtRaus = (t) => {
    const r = t.getBoundingClientRect();
    return [...t.querySelectorAll(".formel > *, .gegeben > *, #muell")].some((e) => {
      const q = e.getBoundingClientRect();
      return q.width && (q.left < r.left - 1 || q.right > r.right + 1);
    });
  };

  // ---- Verstellen ----
  const klemme = (w, a, b, st) => Math.min(b, Math.max(a, Math.round(w / st) * st));
  /** Nach jeder Änderung: Meldung weg, Spur des letzten Laufs bleibt blass stehen, damit man vergleichen kann */
  function geaendert() {
    if (letzter && !letzter.alt) {
      letzter.alt = true;
      s.spur(letzter.weg, undefined, true);
    }
    neuesTeil = null;
    tippNeu();
    zeichne();
    tisch();
    if (uebung) schritt();
  }
  /** Lauf abbrechen und wieder bauen. Abgebrochene Läufe zählen nicht als Versuch */
  function stopp() {
    halteAn();
    zeichne();
    tisch();
  }
  function halteAn() {
    if (!rollt) return;
    rollt = null;
    sperre();
    klang.ruhe();
    s.spur(null);
    s.zeigeSterne();
    parke();
    zaehler(0);
  }
  function drehe(wer, r) {
    if (!frei() || fest(wer) || (uebung && !darf(`${wer}${r > 0 ? "+" : "-"}`))) return;
    const teil = wahl === -2 ? tang : teile[wahl],
      vorher = JSON.stringify(teil);
    if (wer === "x0") setzeP(tang.x0 + r);
    else if (wer === "tm") tang.m = klemme(tang.m + r * 0.25, -4, 4, 0.25);
    else if (wahl === -2) {
      if (wer === "bis") tang.bis = klemme(tang.bis + r * 0.5, tang.x0 + 0.5, 8, 0.5);
    } else {
      const t = teile[wahl];
      if (!t) return;
      if (wer === "von") t.von = klemme(t.von + r * 0.5, -8, t.bis - 0.5, 0.5);
      else if (wer === "bis") t.bis = klemme(t.bis + r * 0.5, t.von + 0.5, 8, 0.5);
      else {
        const [st, a, b] = TYPEN[t.typ].p[wer];
        t.p[wer] = Math.round(klemme(t.p[wer] + r * st, a, b, st) * 1000) / 1000;
        if (wer === "a" && t.p.a === 0) t.p.a = r * st;
        if (t.typ === "exp" && wer === "b" && t.p.b === 1) t.p.b = 1 + r * st; // Basis 1 wäre nur eine waagerechte Gerade
      }
    }
    if (JSON.stringify(teil) === vorher) return; // schon an der Grenze
    klang.pling(300 + r * 40, 0.05, 0.05, "triangle");
    geaendert();
  }
  const xMin = () => Math.ceil(L.start[0] + 1); // P liegt rechts vom Start, sonst würde die Nahtstelle nie befahren
  /** P auf eine ganze Stelle setzen, das rechte Ende weicht aus */
  function setzeP(x) {
    tang.x0 = klemme(x, xMin(), groesstesX0(L.kurve, L.bisP), 1);
    tang.bis = Math.max(tang.bis, tang.x0 + 0.5);
  }
  const ersteZahl = () => {
    if (wahl === -2) return "tm";
    const t = teile[wahl];
    return t ? ([{ gerade: "m", parabel: "d", sinus: "e", exp: "b" }[t.typ], ...Object.keys(t.p)].find((p) => !fest(p)) ?? null) : null;
  };
  function waehle(w) {
    wahl = w;
    dran = ersteZahl();
    neuesTeil = null;
  }

  const NEU = {
    gerade: "An den weißen Kugeln ziehst du die Enden der Rampe.",
    parabel: `Neu: Parabel. Die Zahlen hinter dem Malpunkt bestimmen, wo ihr Scheitel ${vari("S")} liegt.`,
    sinus: "Neu: Sinuskurve. Sie schwingt um die gestrichelte Mittellinie.",
    exp: "Neu: Exponentialkurve. Sie kommt der gestrichelten Linie immer näher.",
    tangente: "Neu: Rampe an einer Kurve. Nur ohne Knick rollt die Murmel glatt weiter.",
    knick: `Ohne Knick heißt, die Rampe hat bei ${vari("P")} dieselbe Steigung wie ${vari("f")}.`,
    naht: "Passen zwei Enden ungefähr zusammen, verbindet sie ein Stück Holz.",
  };
  function lege(bahn) {
    halteAn();
    tippNeu();
    ergebnis = false;
    letzter = null;
    L = bahn.kurve ? { ...bahn, kurve: baueKurve(bahn.kurve) } : bahn;
    teile = (L.anfang ?? []).map((t, i) => ({ ...structuredClone(t), n: i }));
    tang = L.kurve ? { ...L.anfangT } : null;
    waehle(L.kurve ? -2 : teile.length ? 0 : -1);
    versuche = 0;
    neuesTeil = NEU[L.notiz] && (L.kurve || L.notiz === "gerade" || teile.some((t) => t.typ === L.notiz)) ? NEU[L.notiz] : null;
    sperre();
    aufbauen();
  }
  /** Alles nach L, teile, tang neu hinstellen */
  function aufbauen() {
    $("name").textContent = uebung || L.zufall ? L.name : `${ort.nummer}. ${L.name}`;
    $("tipp").hidden = $("erklaerung").hidden = !!uebung;
    $("hilfe").disabled = !!uebung && !melden;
    s.richter.position.set(L.start[0], L.start[1], ZM);
    s.setzeSterne(L.sterne);
    s.zeigeSterne(letzter?.getroffen);
    s.spur(letzter?.weg, undefined, letzter?.alt);
    parke();
    zaehler(letzter?.getroffen.length ?? 0);
    tisch();
    passe();
  }
  const parke = () => s.murmel.position.set(L.start[0], L.start[1] + 0.12, ZM);

  // ---- Rollen und Auswerten ----
  function starte() {
    if (uebung && !darf("los")) return;
    const e = lauf(alleTeile(), L.start, L.sterne, optionen(L.schub, L.kurve, tang));
    letzter = null;
    neuesTeil = null;
    if (uebung) karte.weg();
    tippZu();
    sperre();
    rollt = { e, zeit: 0, i: 0, k: 0, n: 0 };
    s.zeigeSterne();
    s.spur(null);
    zaehler(0);
    zeichne();
    tisch();
    klang.pling(200, 0.12, 0.2, "triangle");
  }
  /** Ein bis zwei Sätze mit Zahlen: wie viele Sterne, und woran es beim ersten verpassten lag */
  function urteil(e) {
    const n = e.geholt.length,
      S = L.sterne.length,
      alle = alleTeile(),
      kopf = `${n} von ${S} Sternen.`,
      z = (w) => zahl(Math.round(w * 2) / 2);
    const teilName = (t) => `die ${t.typ === "gerade" || t.typ === "tangente" ? "Rampe" : "Kurve"}${alle.length > 1 ? ` ${vari(nameVon(t))}` : ""}`;
    if (e.ende === "knick") {
      const soll = L.kurve.s(tang.x0),
        knick = `${kopf} Knick bei ${X0}${op("=")}${zahl(tang.x0)}.`;
      if (Math.abs(soll * 4 - Math.round(soll * 4)) > 0.01)
        return `${knick} Die Steigung von ${vari("f")} lässt sich hier nicht genau einstellen. Suche eine andere Stelle für ${vari("P")}.`;
      return L.ohneAbleitung
        ? `${knick} Deine Rampe hat dort eine andere Steigung als ${vari("f")}.`
        : `${knick} ${vari("f")} hat dort die Steigung ${zahl(soll, "bruch")}, deine Rampe ${zahl(tang.m, "bruch")}.`;
    }
    const [ax, ay] = L.start,
      drueber = n ? null : alle.find((t) => t.von <= ax && t.bis >= ax && wert(t, ax) > ay - 0.1);
    if (drueber) return `${kopf} Bei ${vari("x")}${op("=")}${zahl(ax)} liegt ${teilName(drueber)} über der Murmel. Dort muss sie tiefer liegen.`;
    if (e.ab === null) return `${kopf} Die Murmel trifft keine Rampe.`;
    if (!n && Math.abs(e.ab - ax) > 0.5 && L.sterne.every(([sx]) => (sx - ax) * (e.ab - ax) < 0))
      return `${kopf} Die Murmel rollt nach ${e.ab < ax ? "links" : "rechts"} weg.`;
    let best = null;
    L.sterne.forEach(([sx, sy], i) => {
      if (e.geholt.some((g) => g.i === i)) return; // Wo zieht die Murmel am verpassten Stern vorbei?
      let q = null;
      e.weg.forEach(([x, y, auf], k) => {
        if (Math.abs(x - sx) < 0.12 && (!q || Math.abs(y - sy) < Math.abs(q.d))) q = { k, d: y - sy, auf, i };
      });
      if (q && Math.abs(q.d) >= 0.4 && Math.abs(q.d) <= 3.2 && (!best || q.k < best.k)) best = q;
    });
    if (best) {
      const [sx, sy] = L.sterne[best.i],
        ort = `Am Stern (${zahl(sx)}${op("|")}${zahl(sy)})`,
        t = alle[best.auf],
        d = t ? wert(t, sx) - sy : 0;
      // Die feste Kurve kann niemand verstellen: Dann liegt P zu weit rechts
      if (t?.typ === "fest") return `${kopf} ${ort} rollt die Murmel noch auf ${vari("f")}. Setze ${vari("P")} weiter nach links.`;
      if (Math.abs(d) >= 0.1 && d * best.d > 0) {
        // rollt: Abstand des Graphen, den man am Brett ablesen kann
        const genau = Math.abs(d * 100 - Math.round(d * 100)) < 1e-6,
          um = genau ? zahl(Math.abs(d)) : `etwa ${zahl(Math.round(Math.abs(d) * 10) / 10)}`;
        // Ohne Knick stimmt die Steigung schon, dann hilft nur eine andere Stelle
        if (t.typ === "tangente")
          return `${kopf} Kein Knick, aber am Stern (${zahl(sx)}${op("|")}${zahl(sy)}) liegt ${teilName(t)} um ${um} zu ${d < 0 ? "tief" : "hoch"}. Verschiebe ${vari("P")}.`;
        return `${kopf} ${ort} liegt ${teilName(t)} um ${um} zu ${d < 0 ? "tief" : "hoch"}.`;
      }
      // Fliegt die Murmel über einen Stern, unter dem ein eigenes Teil liegt, dann geht es um dieses Teil
      const unten = best.auf < 0 && best.d > 0 ? teile.find((q) => q.von <= sx && q.bis >= sx && Math.abs(wert(q, sx) - sy) <= 1.5) : null;
      if (unten) {
        const tief = sy - wert(unten, sx);
        return tief >= 0.5
          ? `${kopf} ${ort} liegt ${teilName(unten)} um ${tief * 4 === Math.round(tief * 4) ? "" : "etwa "}${zahl(tief * 4 === Math.round(tief * 4) ? tief : Math.round(tief * 10) / 10)} zu tief.`
          : `${kopf} ${ort} fliegt die Murmel über ${teilName(unten)} hinweg.`;
      }
      return `${kopf} ${ort} ${best.auf < 0 ? "fliegt" : "rollt"} die Murmel etwa ${z(Math.max(0.5, Math.abs(best.d)))} zu ${best.d < 0 ? "tief" : "hoch"}.`;
    }
    if (e.ende === "liegt") return `${kopf} Die Murmel bleibt bei ${vari("x")}${op("=")}${z(e.ab)} liegen.`;
    if (e.ende === "pendelt") return `${kopf} Die Murmel pendelt aus.`;
    // Fällt sie knapp neben einem Teil hinunter, das sie nie berührt hat?
    const flug = e.weg.slice(e.weg.findLastIndex((w) => w[2] >= 0) + 1);
    for (const [i, t] of alle.entries()) {
      if (t.typ === "fest" || e.weg.some((w) => w[2] === i)) continue;
      const neben = (x, seite) =>
        flug.some(([wx, wy], k) => k && wy < wert(t, x) && flug[k - 1][1] >= wert(t, x) && (x - wx) * seite > 0 && (x - wx) * seite < 3);
      if (neben(t.von, 1)) return `${kopf} Die Murmel fällt links an ${vari(nameVon(t))} vorbei.`;
      if (neben(t.bis, -1)) return `${kopf} Die Murmel fällt rechts an ${vari(nameVon(t))} vorbei.`;
    }
    return `${kopf} Die Murmel verlässt die Bahn bei ${vari("x")}${op("=")}${z(e.ab)}.`;
  }
  function fertig() {
    const { e } = rollt;
    rollt = null;
    versuche++;
    sperre();
    klang.ruhe();
    s.spur(e.weg);
    letzter = { weg: e.weg, getroffen: e.geholt.map((g) => g.i), alt: false, alle: e.alle, text: e.alle ? "" : urteil(e) };
    if (!e.alle) {
      if (!uebung) melde.versuch?.();
      klang.pling(180, 0.3, 0.1, "triangle");
      s.zeigeSterne(letzter.getroffen);
      parke();
      zeichne();
      tisch();
      if (uebung) schritt();
      return;
    }
    s.feiern(uebung ? 2 : 4);
    [523, 659, 784, 1047].forEach((f, k) => setTimeout(() => klang.pling(f, 0.5, 0.18), k * 120));
    if (uebung) {
      zeichne();
      tisch();
      schritt();
      return;
    }
    melde.geschafft?.();
    [0, 1, 2].forEach((k) => setTimeout(() => s.funken(-5 + k * 5, 6, 1.5, 60, 6, [0xf25f4c, 0xffc83d, 0x4fc3a1, 0x5b8def, 0xff8fa3], 6), k * 180));
    ergebnis = true;
    zeichne();
    tisch();
  }

  // ---- Einführung: eine feste Bahn zum Mitmachen ----
  const HALB = '−<span class="br"><span>1</span><span>2</span></span>',
    q = (x) => $("tisch").querySelector(x);
  const taste = (wer, r) => q(`[data-dreh="${wer}"][data-r="${r}"]`) ?? q(`[data-zahl="${wer}"]`);
  const pfeil = (p) => `<svg class="zeichen" viewBox="0 0 24 24"><path d="${PFEIL[p]}"/></svg>`;
  const SCHRITTE = [
    {
      text: `Die Murmel soll alle drei Sterne in einem Lauf treffen. Tippe <span class="eng">auf ${pfeil("ab")},</span> bis die Steigung ${HALB} ist.`,
      darf: ["m-"],
      ziel: () => taste("m", -1),
      bis: () => teile[0].p.m === -0.5,
    },
    {
      text: `Die hintere Zahl ist die Höhe auf der <span class="eng">y-Achse.</span> Tippe sie an, <span class="eng">dann ${pfeil("auf")}.</span>`,
      darf: ["b+", "zahl:b"],
      ziel: () => taste("b", 1),
      bis: () => teile[0].p.b === 2,
    },
    { text: "Lass die Murmel rollen.", darf: ["los"], ziel: () => $("los"), bis: () => letzter && !letzter.alt },
    {
      text: () =>
        teile[0].p.b === 3
          ? "Rolle noch einmal."
          : `Kein Stern, denn die Murmel rollt zu tief. Das macht nichts. Der Stern auf der <span class="eng">y-Achse</span> hängt bei 3. Schiebe die Rampe <span class="eng">mit ${pfeil("auf")}</span> dorthin.`,
      darf: () => (teile[0].p.b === 3 ? ["los"] : ["b+", "zahl:b"]),
      ziel: () => (teile[0].p.b === 3 ? $("los") : taste("b", 1)),
      bis: () => letzter?.alle,
    },
    {
      text: "Alle Sterne in einem Lauf, damit ist eine Bahn geschafft. Oft gibt es mehrere Wege, und jeder zählt.",
      darf: [],
      ziel: () => null,
      bis: () => false,
      ende: true,
    },
  ];
  const wertVon = (w) => (typeof w === "function" ? w() : w),
    darf = (a) => wertVon(SCHRITTE[uebung.i].darf).includes(a);
  /** Keine Karte liegt am Handy über der Kopfzeile: Zurück, „?“ und Ton bleiben frei */
  const unterKopf = () => $("kopfzeile").getBoundingClientRect().bottom + (flach() ? 4 : 6);
  const kartenOrt = () => {
    const [x, y] = s.schirm(1.1, 9.2),
      [r] = s.schirm(8.2, 0),
      b = Math.min(r - x, Math.max(300, innerWidth * 0.3));
    if (flach()) return [8, unterKopf(), innerWidth - $("tisch").offsetWidth - 24];
    return klein() && innerWidth < innerHeight ? [8, null, innerWidth - 16, $("term").getBoundingClientRect().top - 2] : [r - b, y, b];
  };
  function schritt() {
    if (!uebung || rollt) return;
    while (SCHRITTE[uebung.i].bis()) uebung.i++;
    const z = SCHRITTE[uebung.i];
    karte.zeige({
      text: wertVon(z.text),
      schritt: uebung.i + 1,
      von: SCHRITTE.length,
      ziel: z.ziel,
      skip: beende,
      tu: beende,
      weiter: z.ende ? (uebung.vorher ? "Zurück zur Bahn" : "Los geht’s") : null,
      ort: () => (klein() && !flach() && innerWidth < innerHeight ? tippOrt(undefined, true) : kartenOrt()),
    });
  }
  /** vorher = Zustand der laufenden Bahn (bei „?“), damit der Bau erhalten bleibt */
  function erklaere(vorher) {
    uebung = { i: 0, vorher };
    L = PROBEBAHN;
    teile = L.anfang.map((t) => ({ ...structuredClone(t), n: 0 }));
    tang = null;
    ergebnis = false;
    letzter = null;
    blind = false;
    waehle(0);
    versuche = 0;
    aufbauen();
    schritt();
  }
  function beende() {
    const v = uebung.vorher;
    erklaert = true;
    halteAn();
    uebung = null;
    karte.weg();
    s.feiern(0);
    if (!v) return lege(ort.bahn);
    ({ L, teile, tang, wahl, dran, blind, versuche, letzter, ergebnis } = v);
    sperre();
    aufbauen();
    zeichne();
  }

  // ---- Tipps in Stufen (tipps.js): Rat zur Bahn, Blick auf den jetzigen Bau, ein Teil der Lösung ----
  const bau = () => ({ teile, tang: L.kurve ? tang : null });
  function tippZu() {
    if (!tippOffen) return;
    tippOffen = false;
    karte.weg();
    if (neuesTeil) zeichne(); // der Satz am neuen Teil hat der Karte Platz gemacht
  }
  /** Der Bau ist ein anderer: Ein offener Tipp gilt nicht mehr, der nächste beginnt wieder vorn */
  function tippNeu() {
    tippNr = 0;
    tippZu();
  }
  function zeigeTipp(n) {
    const t = n && tipp(L, bau(), n + 1),
      seit = performance.now();
    if (!ergebnis) tippNr = n;
    tippOffen = true;
    melde.tipp?.(n + 1);
    // Das gemeinte Teil auswählen und die Zahl antippen: Dann sieht man am Graphen, was sie bedeutet, und kann sie gleich verstellen
    if (t && t.teil !== null) {
      const w = t.teil === "g" ? -2 : t.teil;
      if (w !== wahl) waehle(w);
      if (t.zahl) dran = t.teil === "g" && t.zahl === "m" ? "tm" : t.zahl;
      tisch();
    }
    zeichne();
    karte.zeige({
      text: t ? t.text : satz(L.tipp),
      schritt: n + 1,
      von: ergebnis || t?.los ? 0 : 3,
      ort: () => tippOrt(t?.ort, !!t?.los),
      ziel: () => (t?.los ? $("los") : t?.ort ? feld(t.ort) : null),
      mehr: n < 2 && !ergebnis && !t?.los ? "Noch ein Tipp" : "",
      skip() {
        if (performance.now() - seit < 350) return; // ein Doppeltipp überspringt keine Stufe
        klang.pling(520, 0.06, 0.06);
        zeigeTipp(n + 1);
      },
      weiter: "Alles klar",
      tu: tippZu,
    });
    if (!n && !ergebnis) setTimeout(() => tippOffen && !rollt && !ergebnis && plane(L, bau()), 80); // schon einmal rechnen, dann ist die nächste Stufe sofort da
  }
  /** Ein Feld des Bretts in Bildpunkten, für den Ring */
  const feld = ([x, y]) => {
    const g = Math.max(26, 0.95 * s.einheit()),
      [a, b] = s.schirm(x, y);
    return { x: a - g / 2, y: b - g / 2, b: g, h: g };
  };
  /** Platz der Tippkarte: dort, wo sie am wenigsten vom Brett verdeckt. Handy: volle Breite, unten vor dem Bedienfeld oder oben */
  let ecke = 0;
  function tippOrt(marke, amKnopf = false) {
    const std = kartenOrt(),
      k = $("karte"),
      schmal = std[1] === null || flach();
    k.style.width = std[2] + "px";
    const b = k.offsetWidth, // die Karte hat eine Mindestbreite
      h = k.offsetHeight,
      [l, o] = s.schirm(-8.2, 9.2),
      [r, u] = s.schirm(8.2, 0.1),
      m = (l + r - b) / 2,
      drin = ([a, c], [x, y], rand) => {
        const [p, q] = s.schirm(a, c);
        return p > x - rand && p < x + b + rand && q > y - rand && q < y + h + rand;
      },
      last = (platz) => {
        const e = s.einheit();
        let w = marke && drin(marke, platz, feld(marke).b / 2 + 7) ? 200 : 0; // der Ring bleibt frei
        for (const st of L.sterne) if (drin(st, platz, 0.4 * e)) w += 6;
        if (drin(L.start, platz, 0.4 * e)) w += 4;
        if (!blind)
          for (const t of alleTeile())
            for (let j = 0; j <= 20; j++) {
              const x = t.von + ((t.bis - t.von) * j) / 20;
              if (drin([x, wert(t, x)], platz, 6)) w += 0.6;
            }
        return w;
      };
    const orte = schmal
        ? [flach() ? [8, innerHeight - h - 6] : [8, std[3] - h], [8, unterKopf()], ...(flach() || amKnopf ? [] : [[8, innerHeight - h - 8]])]
        : [[r - b, o], [l, o], [m, o], [r - b, u - h], [l, u - h], [m, u - h], [m, $("tisch").getBoundingClientRect().top - h - 10], ...[0.15, 0.3, 0.4, 0.6, 0.7, 0.85].flatMap((z) => [[l + (r - b - l) * z, o], [l + (r - b - l) * z, u - h]])], // zuletzt Plätze dazwischen: Oft liegt dort kein Stern
      lasten = orte.map((p, i) => last(p) - (i === ecke ? 3 : 0) - (i ? 0 : 0.5) + (schmal ? (i === 2 ? 4 : 0) : i === 6 ? 30 : i > 6 ? 0.5 : 0)); // Handy: auf dem Bedienfeld, wenn das Brett sonst verdeckt ist, nie über der Kopfzeile. Sonst: unter dem Brett nur im Notfall. Bleibt stehen, solange es geht
    ecke = lasten.indexOf(Math.min(...lasten));
    return [...orte[ecke], std[2]];
  }
  let letzt = 0;
  let stand = 0; // so lange stand die Uhr schon (Melde-Dialog)
  function takt(ms) {
    if (pausiert()) {
      stand += ms - letzt || 0;
      letzt = ms;
      s.bild(0, (ms - stand) / 1000, !!rollt); // nur zeichnen, falls sich das Fenster ändert
      return void (bildnr = requestAnimationFrame(takt));
    }
    const dt = Math.min(0.05, (ms - letzt) / 1000 || 0);
    letzt = ms;
    if (rollt) {
      const { e } = rollt,
        tempo = 1.1; // immer gleich schnell: Eine Zeitlupe vor dem letzten Stern würde verraten, ob es klappt
      rollt.zeit += dt * tempo * raffer;
      const j = Math.min(e.weg.length - 1, rollt.zeit * 120),
        a = e.weg[Math.floor(j)],
        b = e.weg[Math.min(e.weg.length - 1, Math.floor(j) + 1)],
        q = j % 1;
      const x = a[0] + (b[0] - a[0]) * q,
        y = a[1] + (b[1] - a[1]) * q,
        m = s.murmel;
      m.rotation.z -= (x - m.position.x) / R;
      m.position.set(x, y, ZM);
      s.spur(e.weg, j);
      const v = Math.hypot(b[0] - a[0], b[1] - a[1]) * 120;
      klang.rollen(a[2] >= 0 ? v : 0);
      while (rollt.i < e.geholt.length && e.geholt[rollt.i].t <= rollt.zeit) {
        const g = e.geholt[rollt.i++],
          [sx, sy] = L.sterne[g.i];
        s.holeStern(g.i);
        s.funken(sx, sy, ZM + 0.3, 26, 3.6);
        klang.pling(LEITER[rollt.n], 0.5, 0.2);
        zaehler(++rollt.n);
      }
      while (rollt.k < e.stoss.length && e.stoss[rollt.k].t <= rollt.zeit) {
        const k = e.stoss[rollt.k++];
        if (k.hart > 1.6) {
          s.funken(k.x, k.y - R, ZM + 0.2, Math.min(14, 3 + k.hart * 1.5), 1.6, [0xffffff, 0xffe2a0]);
          klang.pling(110 + 12 * k.hart, 0.12, Math.min(0.2, k.hart * 0.03), "triangle");
        }
      }
      if (rollt.zeit * 120 >= e.weg.length - 1) fertig();
    }
    if (s.bild(dt, (ms - stand) / 1000, !!rollt) && !rollt) setzeTexte();
    bildnr = requestAnimationFrame(takt);
  }
  /** Bahnname immer in einer Zeile: auf dem Handy so klein wie nötig */
  function passeName() {
    const h = $("name"),
      k = $("kopf"),
      kopf = $("kopfzeile");
    h.style.fontSize = "";
    let g = parseFloat(getComputedStyle(h).fontSize);
    while (g > 11 && (h.scrollWidth > h.clientWidth + 0.5 || k.scrollWidth > k.clientWidth + 0.5 || kopf.scrollWidth > kopf.clientWidth + 0.5))
      h.style.fontSize = (g -= 0.5) + "px";
  }
  function passe() {
    passeName();
    passeFormel();
    const kopf = $("kopfzeile").offsetHeight + 14;
    flach()
      ? s.groesse(innerWidth, innerHeight, 4, kopf - 4, $("tisch").offsetWidth + 10)
      : s.groesse(innerWidth, innerHeight, $("tisch").offsetHeight + 10, kopf);
    s.ordne();
    zeichne();
    if (letzter) s.spur(letzter.weg, undefined, letzter.alt);
    karte.lage();
  }
  let hoehe = 0;
  waechter = new ResizeObserver(() => {
    const h = $("tisch").offsetHeight;
    if (h !== hoehe) {
      hoehe = h;
      passe();
    }
  });
  waechter.observe($("tisch"));
  window.addEventListener(
    "resize",
    () => {
      $("tisch").style.minHeight = "";
      passe();
    },
    { signal },
  );

  // ---- Bedienung: Tippen, gedrückt halten, Enden ziehen ----
  let halt;
  const los = () => {
    clearTimeout(halt);
    halt = null;
  };
  $("term").addEventListener("pointerdown", (ev) => {
    const b = ev.target.closest("[data-dreh]");
    if (!b) return;
    ev.preventDefault();
    const { dreh, r } = b.dataset;
    drehe(dreh, +r);
    if (uebung) return;
    const noch = () => {
      drehe(dreh, +r);
      halt = setTimeout(noch, 85);
    };
    los();
    halt = setTimeout(noch, 380);
  });
  for (const e of ["pointerup", "pointercancel", "blur"]) window.addEventListener(e, los, { signal });
  $("term").addEventListener("click", (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    const d = b.dataset;
    if (d.dreh && ev.detail === 0) drehe(d.dreh, +d.r);
    else if (d.zahl) {
      if (uebung && !darf("zahl:" + d.zahl)) return;
      halteAn();
      dran = d.zahl;
      zeichne();
      tisch();
      if (uebung) schritt();
    } // Antippen im Lauf hält die Murmel an
    else if (b.id === "muell" && frei()) {
      teile.splice(wahl, 1);
      waehle(teile.length ? teile.length - 1 : L.kurve ? -2 : -1);
      geaendert();
    } else if (b.id === "umbauen") {
      ergebnis = false;
      sperre();
      letzter.alt = true;
      letzter.getroffen = [];
      s.spur(letzter.weg, undefined, true);
      s.zeigeSterne();
      parke();
      zaehler(0);
      tippNeu();
      zeichne();
      tisch();
    } else if (b.id === "ohne") {
      blind = true;
      nochmal();
    }
  });
  $("regal").addEventListener("click", (ev) => {
    const b = ev.target.closest("button");
    if (!b || rollt || uebung) return;
    if (b.dataset.neu) {
      const typ = b.dataset.neu,
        n = NAMEN.findIndex((_, i) => i >= (L.kurve ? 2 : 0) && !teile.some((t) => t.n === i));
      teile.push({ ...einlegen(L, teile, typ), n });
      waehle(teile.length - 1);
      const hinweis = L.notiz === typ && typ !== "gerade" ? NEU[typ] : L.notiz === "naht" ? NEU.naht : null;
      klang.pling(392, 0.15, 0.12, "triangle");
      geaendert();
      neuesTeil = hinweis;
      if (hinweis) {
        zeichne();
        text();
      }
      return;
    }
    waehle(+b.dataset.wahl);
    zeichne();
    tisch();
  });
  let zieht = null;
  $("bild").addEventListener("pointerdown", (ev) => {
    if (!frei() || uebung) return;
    const t = alleTeile(),
      [wx, wy] = s.welt(ev.clientX, ev.clientY),
      E = s.einheit();
    let best = 40;
    s.griffe.forEach((g, k) => {
      if (g.ort) {
        const d = Math.hypot(g.ort[0] - wx, g.ort[1] - wy) * E;
        if (d < best) {
          best = d;
          zieht = k;
        }
      }
    });
    if (zieht !== null) {
      dran = wahl === -2 && zieht === 0 ? "x0" : zieht ? "bis" : "von";
      $("bild").setPointerCapture(ev.pointerId);
      zeichne();
      tisch();
      return;
    }
    if (blind) return;
    let bi = null,
      bd = 0.6;
    t.forEach((q, i) => {
      if (q.typ !== "fest" && wx > q.von && wx < q.bis) {
        const d = Math.abs(wert(q, wx) - wy);
        if (d < bd) {
          bd = d;
          bi = i;
        }
      }
    });
    if (bi !== null) {
      const w = L.kurve ? (bi === 1 ? -2 : bi - 2) : bi;
      if (w !== wahl) {
        waehle(w);
        zeichne();
        tisch();
      }
    }
  });
  $("bild").addEventListener("pointermove", (ev) => {
    if (zieht === null || !frei()) return;
    const [wx] = s.welt(ev.clientX, ev.clientY),
      t = wahl === -2 ? tang : teile[wahl];
    if (!t) return;
    const k = wahl === -2 && zieht === 0 ? "x0" : zieht ? "bis" : "von",
      links = wahl === -2 ? tang.x0 : t.von;
    if (k === "x0") {
      const alt = tang.x0;
      setzeP(wx);
      if (tang.x0 !== alt) geaendert();
      return;
    }
    const n = k === "bis" ? klemme(wx, links + 0.5, 8, 0.5) : klemme(wx, -8, t.bis - 0.5, 0.5);
    if (n === t[k]) return;
    t[k] = n;
    geaendert();
  });
  for (const e of ["pointerup", "pointercancel"])
    $("bild").addEventListener(e, () => {
      zieht = null;
    });
  const nochmal = () => lege(ort.bahn.zufall ? { ...L, kurve: ort.bahn.kurve } : ort.bahn);
  const weiter = () => {
    blind = false;
    if (!L.zufall) return melde.weiter?.();
    ort.bahn = zufallsbahn(ort.bahn);
    lege(ort.bahn);
  };
  $("los").onclick = (ev) => {
    if (ev.timeStamp < sperrBis) return;
    if (ergebnis) weiter();
    else if (rollt) {
      if (uebung) return;
      stopp();
    } else starte();
  };
  $("zurueck").onclick = () => hinaus.tu();
  $("vorschau").onclick = () => {
    if (rollt) return;
    blind = false;
    zeichne();
    tisch();
  };
  // „?“ öffnet eine kleine Auswahl: Tipp zu dieser Bahn oder die Einführung noch einmal
  const auswahl = (auf) => {
    $("auswahl").hidden = !auf;
    $("hilfe").setAttribute("aria-expanded", String(auf));
  };
  $("hilfe").onclick = () => auswahl($("auswahl").hidden);
  $("blatt").addEventListener(
    "pointerdown",
    (ev) => {
      if (!ev.target.closest("#auswahl, #hilfe")) auswahl(false);
    },
    true,
  );
  $("tipp").onclick = () => {
    auswahl(false);
    if (rollt) stopp();
    zeigeTipp(ergebnis ? 0 : tippNr);
  };
  $("erklaerung").onclick = () => {
    auswahl(false);
    halteAn();
    tippZu();
    erklaere({ L, teile, tang, wahl, dran, blind, versuche, letzter, ergebnis });
  };
  $("fehler").hidden = !melden;
  $("fehler").onclick = () => {
    auswahl(false);
    melden({
      stand: () => {
        const b = bau(), rund = (x) => (typeof x === "number" ? Math.round(x * 1000) / 1000 : x);
        return standText([
          ["Level", $("name")], ["Sterne", $("zaehler").getAttribute("aria-label") ?? ""], ["Hinweis", $("satz")], ["Bedienfeld", $("term")],
          ["Lage", [rollt && "Murmel rollt", uebung && "Einführung", tippOffen && `Tipp ${tippNr + 1} offen`, ergebnis && "Ergebnis offen", `Versuche ${versuche}`].filter(Boolean).join(", ")],
          ["Bahn", JSON.stringify(b, (k, x) => (k === "farbe" ? undefined : rund(x))), 700],
        ]);
      },
      zurueck: () => $("hilfe").focus({ preventScroll: true }),
    });
  };
  const zeigeTon = () => {
    $("ton").innerHTML = svg(TON[klang.stumm ? "aus" : "an"]);
    $("ton").setAttribute("aria-label", klang.stumm ? "Ton einschalten" : "Ton ausschalten");
  };
  $("ton").onclick = () => {
    klang.stumm = !klang.stumm;
    klang.ruhe();
    klang.pling(660);
    zeigeTon();
    merkeTon?.(klang.stumm);
  };
  zeigeTon();
  // Am Rechner: Pfeiltasten verstellen die gewählte Zahl
  window.addEventListener(
    "keydown",
    (ev) => {
      const r = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[ev.key];
      if (r && dran && frei() && !ev.altKey && !ev.ctrlKey && !ev.metaKey) {
        ev.preventDefault();
        drehe(dran, r);
      }
    },
    { signal },
  );

  bildnr = requestAnimationFrame(takt);
  return {
    starte(bahn, { nummer = 0, letztes = false, erklaeren = false } = {}) {
      if (uebung) {
        uebung = null;
      }
      tippZu();
      karte.weg();
      auswahl(false);
      blind = false;
      ort = { bahn: bahn.zufall ? zufallsbahn(bahn) : bahn, nummer, letztes };
      if (erklaeren && !erklaert) erklaere(null);
      else lege(ort.bahn);
    },
    beende() {
      cancelAnimationFrame(bildnr);
      ende.abort();
      waechter.disconnect();
      los();
    },
    /** nur für Prüfungen im Browser */
    probe: {
      raffer: (n) => {
        raffer = n;
      },
      loese() {
        teile = structuredClone(L.loesung ?? []).map((t, i) => ({ ...t, n: i + (L.kurve ? 2 : 0) }));
        if (L.kurve) tang = { ...L.loesungT };
        waehle(L.kurve ? -2 : 0);
        geaendert();
      },
      baue({ teile: neu = [], tang: rampe }) {
        teile = neu.map((t, i) => ({ ...t, n: i + (L.kurve ? 2 : 0) }));
        if (rampe) tang = { ...rampe };
        waehle(L.kurve ? -2 : 0);
        geaendert();
      },
      bau: () => structuredClone(bau()),
      tipp: (n) => tipp(L, bau(), n),
      stand: () => ({ id: L.id, rollt: !!rollt, ergebnis, uebung: uebung?.i ?? null, versuche, text: $("satz").textContent, sterne: L.sterne }),
    },
  };
}
