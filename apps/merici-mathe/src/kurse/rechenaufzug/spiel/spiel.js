// Ablauf des Rechenaufzugs: Term legen, abfahren, zusehen, Ergebnis. Regeln in regeln.js, Bilder in szene.js.
import { neueSaat, wuerfel } from "../../spielwerk/zufall.js";
import { baueEingabe, setzeZeichen } from "./eingabe.js";
import { GASTARTEN } from "./figuren.js";
import { PROBE } from "./level.js";
import {
  bericht,
  bestwert,
  fahrt,
  lies,
  luecke,
  neuAb,
  sackgasse,
  schreibe,
  seiten,
  vorhersage,
  zahlwort,
  zufallslage,
} from "./regeln.js";
import { tipp } from "./tipps.js";

const FELD = `
  <ol id="buch" aria-label="Fahrten"></ol>
  <div id="stapel">
    <div id="bauen">
      <div id="term" role="group" aria-label="Dein Term"></div>
      <div id="tasten"></div>
      <div class="reihe" id="unten">
        <button class="taste rund" id="zurueckloesche" type="button" aria-label="Zeichen löschen">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5h11v14H9l-6-7zM12 9.5l5 5M17 9.5l-5 5"/></svg></button>
        <button class="taste" id="leeren" type="button">Leeren</button>
        <button class="taste" id="zuvor" type="button" hidden></button>
        <button class="haupt" id="los" type="button">Abfahrt</button>
      </div>
    </div>
    <div id="fahrt">
      <div id="rechnung" class="mathe" aria-live="polite"></div>
      <div class="reihe" id="danach"><button class="taste" id="vonvorn" type="button">Von vorn</button>
        <button class="haupt" id="naechste" type="button">Nächste Fahrt</button></div>
    </div>
  </div>`;
const ZURUECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5v5h5M5.6 10a7.5 7.5 0 1 1-1 5.5"/></svg>';
const zeilenkern = (f, i) =>
  `<b>${i + 1}</b><span class="mathe eng">${f.term.map(setzeZeichen).join("")}</span>` +
  `<em>${f.mit.length ? mal(f.mit.length, "Gast", "Gäste") : "niemand"}</em>`;
const halteText = (f) => `<small>Halt auf ${f.halte.join(", ")}</small>`;
const TAFEL = `<p>Wo hält der Aufzug?</p><div class="zahlen"></div><button class="haupt" type="button">Fertig</button>`;
const folge = (halte) => [...new Set(halte)].sort().join();
const RUHE = 400; // so lange zählt nach dem Wechsel kein Tipp auf die untere Reihe (Doppeltipp)
const mal = (n, eins, viele) => `${n} ${n === 1 ? eins : viele}`;

export function baueSpiel(r, s) {
  const { $, klang, melde } = r;
  $("blatt").classList.add("seite");
  $("feld").innerHTML = FELD;
  const tafel = document.createElement("div"); // Haltestellen antippen am Handy, dort sind die Etagen zu klein
  Object.assign(tafel, { id: "tafel", hidden: true, innerHTML: TAFEL });
  $("blatt").append(tafel);
  const kuerknopf = document.createElement("button");
  Object.assign(kuerknopf, { id: "kuer", type: "button", hidden: true, textContent: "Goldener Koffer" });
  $("auswahl").append(kuerknopf);
  let level = null,
    ort = {},
    lage = null,
    wartend = [],
    fahrten = [],
    marken = new Set(),
    phase = "leer",
    nr = 0,
    probe = false,
    arten = GASTARTEN,
    versuche = 0,
    gold = 0,
    bekannt = new Set(), // schon gefahrene Haltfolgen, dafür gibt es keinen Koffer mehr
    gefahren = "", // dieser Term hat eben nichts gebracht, unverändert fährt er nicht noch einmal
    echt = null, // Stand des Levels, solange die Einführung läuft
    ruheBis = 0;
  const eingabe = baueEingabe(r, () => {
    if (phase !== "bauen") return;
    aufgabe();
    zeigeZuvor();
  });
  const an = (n) => n === nr;

  function setzePhase(p) {
    if (gemeint) r.karteZu(); // der Tipp galt für den Stand davor
    phase = p;
    neuAufTipp = null;
    $("feld").dataset.phase = p;
    eingabe.sperre(p !== "bauen");
    $("los").disabled = p !== "bauen";
    if (p !== "bauen") tafel.hidden = true;
  }
  let neuAufTipp = null; // diese Fahrt soll laut Tipp neu gelegt werden, ihr Knopf steht bis zur nächsten Phase da
  /** Ohne Fahrtenbuch (hochkant, Handy): bei leerer Zeile lässt sich die letzte Fahrt zurücknehmen */
  function zeigeZuvor() {
    const da = !probe && fahrten.length > 0 && (neuAufTipp !== null || !eingabe.term().length);
    $("zuvor").hidden = !da;
    $("zuvor").textContent = `Fahrt ${(neuAufTipp ?? fahrten.length - 1) + 1} neu`;
    $("unten").classList.toggle("mitzuvor", da);
  }
  const sichtbar = (e) => (e && e.offsetWidth && getComputedStyle(e).visibility !== "hidden" ? e : null);
  /** Knopf, mit dem sich Fahrt i jetzt neu legen lässt. In der Phase nach der Fahrt wird dafür „Von vorn“ umbenannt */
  function knopfFuer(i) {
    if (phase === "verloren") return $("naechste");
    neuAufTipp = i;
    if (phase === "da") {
      if (i) $("vonvorn").textContent = `Fahrt ${i + 1} neu`;
      return $("vonvorn");
    }
    zeigeZuvor();
    return sichtbar($("zuvor")) ?? $("buch").querySelector(`[data-fahrt="${i}"]`);
  }
  /** Tipp zum jetzigen Stand (tipps.js). Solange die Karte offen ist, sind die gemeinten Gäste am Haus hervorgehoben */
  let gemeint = null;
  const stufe = (nummer) => ({
    text() {
      gemeint = null;
      if (phase === "fahrt") return "Der Aufzug fährt gerade. Öffne den Tipp danach noch einmal.";
      if (!["bauen", "da", "verloren"].includes(phase)) return "Alle Gäste sitzen im Bus.";
      gemeint = tipp(lage, fahrten.map((f) => f.mit), nummer, phase === "bauen" ? eingabe.term() : []);
      s.hebeHervor(gemeint.gaeste);
      if (gemeint.neu === undefined || nummer < 3) return gemeint.text;
      const k = (gemeint.knopf = knopfFuer(gemeint.neu));
      return `${gemeint.warum} ${k.dataset.fahrt ? `Tippe auf die Zeile von Fahrt ${gemeint.neu + 1}, dann legst du sie neu.` : `Tippe auf „${k.textContent}“.`}`;
    },
    ziel() {
      if (!gemeint) return null;
      const { neu, knopf, halt, gaeste } = gemeint;
      if (knopf) return sichtbar(typeof knopf === "string" ? $(knopf) : knopf);
      if (neu !== undefined) return null;
      if (halt !== undefined) return s.etage(halt);
      return gaeste.length === 1 ? s.rechteck(gaeste[0]) : null;
    },
    zu() {
      gemeint = null;
      s.hebeHervor([]);
    },
  });
  // Am Handy liegt der Blick auf die Lage unten auf den Tasten, sonst verdeckt er die Gäste, um die es geht
  r.karteOrt(() => {
    if (!gemeint?.gaeste.length || gemeint.knopf || gemeint.halt !== undefined || !s.klein()) return null;
    const p = $("pult").getBoundingClientRect(),
      o = $("blatt").getBoundingClientRect(),
      breit = p.width - 12;
    $("karte").style.width = breit + "px"; // die Höhe hängt an der Breite
    return { x: p.left - o.left + 6, y: p.bottom - o.top - $("karte").offsetHeight - 6, b: breit };
  });
  // Stufe 1 gilt für das ganze Level. Nach jeder Fahrt beginnt der Tipp deshalb wieder beim Blick auf die Lage
  let gelesen = false, // Stufe 1 dieses Levels
    vonVorn = true;
  r.hoer($("tipp"), "click", () => {
    if (vonVorn && gelesen) $("skip").click();
    vonVorn = false;
    gelesen = true;
  });
  function neueTipps() {
    vonVorn = true;
    r.hilfe({}); // der Rahmen vergisst damit, wie weit die Stufen schon offen waren
  }
  function hilfe() {
    r.hilfe({ tipp: probe ? null : [level.tipp, stufe(2), stufe(3)], erklaerung: () => einfuehren() });
    kuerknopf.hidden = probe || !(level.kuer || r.lies().kuer);
  }
  function aufgabe() {
    $("satz").classList.remove("lang");
    if (probe) return r.satz("Hole beide Gäste mit einer Fahrt ab.");
    const rest = lage.fahrten - fahrten.length;
    r.satz(fahrten.length ? `Noch ${mal(wartend.length, "Gast", "Gäste")}, noch ${mal(rest, "Fahrt", "Fahrten")}.` : level.text);
  }
  function buch() {
    const dabei = phase === "bauen" || phase === "fahrt" ? 1 : 0;
    r.zaehler(probe ? "" : `<span class="wort">Fahrt</span>${Math.min(fahrten.length + dabei, lage.fahrten)} von ${lage.fahrten}`);
    $("buch").innerHTML = Array.from({ length: lage.fahrten }, (_, i) => {
      const f = fahrten[i];
      if (!f) return `<li class="${i === fahrten.length && phase !== "da" ? "jetzt" : ""}"><b>${i + 1}</b><span class="linie"></span></li>`;
      if (probe || !["bauen", "da", "verloren"].includes(phase)) return `<li>${zeilenkern(f, i)}</li>`;
      return `<li><button type="button" data-fahrt="${i}" aria-label="Fahrt ${i + 1} neu legen">${zeilenkern(f, i)}${ZURUECK}</button></li>`;
    }).join("");
  }

  /** Dieselbe Lage von vorn; neueWelt baut Haus und Figuren neu */
  function neuePartie(neueWelt = true) {
    const n = ++nr;
    r.ende(null);
    $("pult").style.minHeight = "";
    wartend = [...lage.gaeste];
    gold = 0;
    if (neueWelt) bekannt = new Set();
    else verdiene(fahrten);
    fahrten = [];
    s.tempo(1);
    if (neueWelt) s.neueLage(lage, seiten(lage), arten);
    else s.setze(wartend, 0);
    eingabe.neu(lage);
    baue();
    return n;
  }
  /** Zurück zum Termlegen. alt = Term, der stehen bleibt; umsonst: er hat eben nichts gebracht */
  function baue(alt = [], umsonst = false) {
    gefahren = umsonst ? schreibe(alt) : "";
    marken = new Set();
    s.zeigeMarken([]);
    s.zeigeSpur([]);
    s.traurig([]);
    setzePhase("bauen");
    eingabe.setze(alt);
    aufgabe();
    buch();
    zeigeZuvor();
    neueTipps();
    hilfe();
  }
  /** Ein schon verdienter Koffer darf nach dem Zurücknehmen noch einmal verdient werden */
  const verdiene = (weg) => weg.filter((f) => f.koffer).forEach((f) => bekannt.delete(folge(f.halte)));
  /** Fahrt i und alles danach zurücknehmen und neu legen */
  function zurueckZu(i, { leer = false, umsonst = false } = {}) {
    const alt = fahrten[i].term;
    verdiene(fahrten.slice(i));
    fahrten = fahrten.slice(0, i);
    gold = fahrten.filter((f) => f.koffer).length;
    wartend = lage.gaeste.filter((g) => !fahrten.some((f) => f.mit.includes(g)));
    ruheBis = performance.now() + RUHE;
    s.setze(wartend, gold);
    baue(leer ? [] : alt, umsonst);
  }

  function abfahrt() {
    if (phase !== "bauen" || performance.now() < ruheBis) return;
    const term = eingabe.term(),
      l = luecke(term);
    if (l) {
      klang.ton(233, { dauer: 0.18, staerke: 0.09, art: "triangle" });
      eingabe.zeigeLuecke(l.stelle);
      return r.satz(l.text, true);
    }
    if (schreibe(term) === gefahren) {
      klang.ton(233, { dauer: 0.18, staerke: 0.09, art: "triangle" });
      return r.satz("Diese Rechnung bist du gerade gefahren. Ändere sie zuerst.", true);
    }
    klang.klack();
    void fahre(term);
  }

  // Rechnung Zeile für Zeile; unterstrichen ist, was gerade gerechnet wird
  function zeile(term, { bei = -1, ergebnis = -1 } = {}) {
    let h = "";
    term.forEach((t, i) => {
      if (i === bei - 1) h += "<u>";
      h += i === ergebnis ? `<b class="erg">${t}</b>` : setzeZeichen(t);
      if (i === bei + 1) h += "</u>";
    });
    return h;
  }
  function zeigeRechnung(f, bis, markiert) {
    const zeilen = [];
    for (let i = 0; i <= bis; i++) {
      const st = f.schritte[i],
        vor = f.schritte[i - 1],
        term = st ? st.term : [f.schritte[i - 1].wert];
      const stellen = { bei: st && (i < bis || markiert) ? st.bei : -1, ergebnis: vor ? (vor.stelle ?? 0) : -1 };
      zeilen.push(`<div><span class="gl">${i ? "=" : ""}</span><span class="t">${zeile(term, stellen)}</span></div>`);
    }
    const R = $("rechnung");
    R.innerHTML = zeilen.join("");
    R.style.fontSize = "";
    const br = Math.max(...[...R.children].map((z) => z.lastChild.offsetWidth + z.firstChild.offsetWidth)),
      platz = R.clientWidth - 4;
    if (br > platz) R.style.fontSize = (platz / br) * 0.98 + "em";
  }

  async function fahre(term) {
    const n = nr,
      vorher = [...marken],
      stand = { ...lage, gaeste: wartend },
      f = fahrt(stand, term);
    setzePhase("fahrt");
    aufgabe();
    buch();
    s.tempo(fahrten.length || versuche ? 0.82 : 1);
    s.zeigeSpur([]);
    zeigeRechnung(f, 0, true);
    await s.w.warte(0.35);
    for (let i = 0; i < f.schritte.length; i++) {
      if (!an(n)) return;
      const st = f.schritte[i],
        teil = `${st.a} ${st.z} ${st.b}`;
      zeigeRechnung(f, i, true);
      if (f.fehler && i === f.schritte.length - 1) {
        await s.panne(f.fehler === "null" ? "rest" : f.fehler);
        break;
      }
      await s.fahre(st.wert);
      if (!an(n)) return;
      zeigeRechnung(f, i + 1, false);
      await s.halt(st.wert, teil, i);
      if (!an(n)) return;
      if (f.geist === st.wert) {
        await s.spuk(st.wert);
        break;
      }
      const wartetHier = wartend.includes(st.wert) && f.halte.indexOf(st.wert) === i;
      if (wartetHier) await s.steigeEin(st.wert);
      else await s.w.warte(0.3);
      if (!an(n)) return;
    }
    if (!an(n)) return;
    await s.zumBus();
    if (!an(n)) return;
    const ziel = new Set(f.halte),
      stimmt = !f.fehler && f.geist === null && vorher.length === ziel.size && vorher.every((e) => ziel.has(e)),
      koffer = stimmt && !probe && f.gaeste.length > 0 && !bekannt.has(folge(f.halte));
    let dazu = vorhersage(vorher, f);
    if (koffer) dazu = "Vorhersage richtig, ein goldener Koffer.";
    else if (stimmt) dazu = f.gaeste.length ? "Diese Halte kanntest du schon, darum kein Koffer." : "Ohne Gast gibt es keinen Koffer.";
    if (!f.fehler && f.geist === null) bekannt.add(folge(f.halte));
    if (koffer) {
      gold++;
      await s.goldRegen();
      if (!an(n)) return;
    }
    const offen = wartend;
    fahrten.push({ term, mit: f.gaeste, halte: f.halte, koffer });
    wartend = wartend.filter((g) => !f.gaeste.includes(g));
    if (probe) {
      phase = "probeende";
      return buch();
    }
    if (!wartend.length) return gewonnen(dazu);
    s.traurig(f.gaeste.length ? [] : wartend);
    const aus = fahrten.length >= lage.fahrten;
    if (!aus) {
      setzePhase("da");
      return meldung([bericht(stand, f), dazu], "Nächste Fahrt", true);
    }
    melde.versuch?.();
    versuche++;
    klang.schade();
    // Reichte die letzte Fahrt von Anfang an nicht, führt nur eine frühere weiter
    const zu = lage.fahrten > 1 && sackgasse(lage, offen, 1);
    verloren([
      bericht(stand, f, !!(zu || dazu)),
      dazu,
      zu ||
        (dazu
          ? ""
          : lage.fahrten > 1
            ? "Das war die letzte Fahrt."
            : wartend.length === lage.gaeste.length
              ? "Alle warten noch."
              : wartend.length === 1
                ? "Es wartet noch jemand."
                : `Es warten noch ${zahlwort(wartend.length).toLowerCase()}.`),
    ]);
  }
  let schluss = []; // Sätze nach der letzten Fahrt, die Einführung kann sie unterbrechen
  function verloren(saetze) {
    schluss = saetze;
    setzePhase("verloren");
    const ab = neuAb(
        lage,
        fahrten.map((f) => f.mit),
      ),
      letzte = fahrten.length - 1;
    meldung(
      saetze,
      lage.fahrten === 1 ? "Noch einmal" : ab === letzte ? "Letzte Fahrt neu" : ab ? `Ab Fahrt ${ab + 1} neu` : "Von vorn",
      lage.fahrten > 1 && ab > 0,
    );
  }
  function meldung(saetze, knopf, vonvorn) {
    const text = saetze.filter(Boolean).join(" ");
    r.satz(text, true);
    $("satz").classList.toggle("lang", text.length > 70); // am Handy kleiner, damit das Bedienfeld gleich hoch bleibt
    $("naechste").textContent = knopf;
    $("vonvorn").hidden = !vonvorn;
    $("vonvorn").textContent = "Von vorn";
    buch();
    neueTipps();
    hilfe();
    $("naechste").focus({ preventScroll: true });
  }

  function weiter() {
    if (phase !== "da" && phase !== "verloren") return;
    klang.tipp();
    const letzte = fahrten[fahrten.length - 1];
    if (phase === "da") {
      ruheBis = performance.now() + RUHE;
      return letzte.mit.length ? baue() : baue(letzte.term, true);
    }
    const ab = neuAb(
      lage,
      fahrten.map((f) => f.mit),
    );
    if (ab === fahrten.length - 1) zurueckZu(ab, { umsonst: true });
    else zurueckZu(ab, { leer: true });
  }

  async function gewonnen(dazu = "") {
    const n = nr,
      zahl = fahrten.length,
      best = bestwert(lage).n;
    phase = "ende";
    buch();
    melde.geschafft?.();
    klang.jubel();
    const alt = r.lies(),
      vorBest = level.zufall ? undefined : alt.best?.[level.id],
      vorGold = (!level.zufall && alt.gold?.[level.id]) || 0;
    if (!level.zufall)
      r.merke({
        best: { ...alt.best, [level.id]: Math.min(zahl, vorBest ?? 99) },
        gold: { ...alt.gold, [level.id]: Math.max(gold, vorGold) },
      });
    await s.schlussbild();
    if (!an(n)) return;
    $("pult").style.minHeight = $("pult").offsetHeight + "px"; // das Bedienfeld bleibt gleich hoch, die Bühne springt nicht
    let los = false;
    /** Erst fährt der Bus ab, dann geht es weiter */
    const abreise = (danach) => async () => {
      if (los) return;
      los = true;
      await s.busAb();
      if (an(n)) danach();
    };
    const nochmal = { text: "Noch einmal", tu: () => neuePartie() },
      hinaus = { text: ort.letztes ? "Zur Übersicht" : "Weiter", tu: abreise(() => melde.weiter?.()) };
    const preis = gold === 1 ? "Ein goldener Koffer für eine richtige Vorhersage." : `${zahlwort(gold)} goldene Koffer für richtige Vorhersagen.`;
    const rekord = [
      vorBest < zahl ? mal(vorBest, "Fahrt", "Fahrten") : "",
      vorGold > gold ? mal(vorGold, "goldener Koffer", "goldene Koffer") : "",
    ].filter(Boolean);
    r.ende({
      titel: "Alle Gäste sitzen im Bus.",
      text:
        `<p>${mal(zahl, "Fahrt", "Fahrten")}${zahl === best ? ", weniger geht nicht." : `. Es geht auch mit ${best}.`}</p>` +
        `<ol class="buch">${fahrten.map((f, i) => `<li>${zeilenkern(f, i)}${halteText(f)}</li>`).join("")}</ol>` +
        (gold ? `<p>${preis}</p>` : dazu ? `<p>${dazu}</p>` : "") +
        (rekord.length ? `<p>Dein Rekord: ${rekord.join(" und ")}.</p>` : ""),
      knoepfe: level.zufall
        ? [
            hinaus,
            ...(zahl > best ? [nochmal] : []),
            {
              text: "Neue Lage",
              haupt: true,
              tu: abreise(() => {
                wuerfleLage();
                neuePartie();
              }),
            },
          ]
        : [nochmal, { ...hinaus, haupt: true }],
    });
  }

  function wuerfleLage() {
    const saat = level.zufall ? neueSaat() : [...level.id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7);
    lage = level.zufall ? zufallslage(saat) : level;
    arten = wuerfel(saat).mische(GASTARTEN);
    versuche = 0;
  }

  /** Einführung auf einer eigenen Lage: Das Kind legt den ersten Term selbst. Danach geht das Level dort weiter, wo es war. */
  async function einfuehren(frisch = false) {
    if (!probe)
      echt = frisch
        ? { lage, arten, fahrten: [], gold: 0, phase: "bauen", term: [], bekannt }
        : { lage, arten, fahrten, gold, phase, term: eingabe.term(), bekannt };
    probe = true;
    lage = PROBE;
    arten = GASTARTEN;
    s.platzOben(true);
    const n = neuePartie();
    $("los").disabled = true;
    const halte = () => {
      const t = eingabe.term();
      return luecke(t) ? "" : fahrt(PROBE, t).halte.join();
    };
    await r.fuehre([
      { text: "Auf Etage 5 und auf Etage 9 warten Gäste. Der Aufzug fährt so, wie du rechnest.", ziel: () => s.rechteck(5), weiter: "Weiter" },
      {
        text: "Er hält bei jedem Ergebnis. 5 ist 2 + 3. Tippe auf 2, dann + und 3.",
        ziel: () => $("tasten"),
        start: () => eingabe.nur([2, "+", 3]),
        fertig: () => halte() === "5",
      },
      {
        text: "Von 5 bis 9 fehlen 4. Tippe auf + und 4.",
        ziel: () => $("tasten"),
        start: () => eingabe.nur(["+", 4]),
        fertig: () => halte() === "5,9",
      },
      {
        text: "Zuerst 2 + 3, dann + 4. Schick den Aufzug los.",
        ziel: () => $("los"),
        start: () => {
          eingabe.nur([]);
          $("los").disabled = false;
        },
        fertig: () => phase !== "bauen",
      },
      { text: "Schau, wo er hält, und lies die Rechnung mit.", ziel: () => $("rechnung"), fertig: () => phase === "probeende" },
      { text: "Beide Gäste sind im Bus. Jede Zahlenkarte gilt je Fahrt nur einmal.", weiter: "Level beginnen" },
    ]);
    if (nr !== n) return; // inzwischen ein anderes Level
    s.platzOben(false);
    probe = false;
    ({ lage, arten } = echt);
    neuePartie();
    if (echt.phase !== "ende" && echt.fahrten.length + echt.term.length) {
      ({ fahrten, gold, bekannt } = echt);
      wartend = lage.gaeste.filter((g) => !fahrten.some((f) => f.mit.includes(g)));
      s.setze(wartend, gold);
      const letzte = fahrten[fahrten.length - 1];
      if (echt.phase === "da") baue(letzte.mit.length ? [] : letzte.term, !letzte.mit.length);
      else baue(echt.phase === "verloren" ? [] : echt.term);
      if (echt.phase === "verloren") return verloren(schluss);
    }
    kuer();
  }
  /** Man darf die Halte vorhersagen: einmal von selbst, danach über das Fragezeichen */
  function kuer(immer = false) {
    if (!immer && (!level.kuer || r.lies().kuer)) return;
    const n = nr;
    s.platzOben(true, 0.4);
    void r
      .fuehre([
        {
          text: `So bekommst du einen goldenen Koffer: ${s.klein() ? "Tippe vor der Abfahrt auf das Haus und wähle" : "Tippe vor der Abfahrt am Haus an"}, wo der Aufzug halten wird. Stimmen alle Halte und fährt ein Gast mit, gehört der Koffer dir.`,
          ziel: () => s.leiste(),
          weiter: "Weiter",
        },
      ])
      .then(() => {
        if (!r.lies().kuer) r.merke({ kuer: true });
        if (nr === n) s.platzOben(false, 0.5);
      });
  }
  r.hoer(kuerknopf, "click", () => {
    $("hilfe").click(); // klappt das Menü zu
    if (!r.fuehrt()) kuer(true);
  });

  // Haltestellen am Haus antippen: aufsetzen, schieben, loslassen
  let finger = null;
  r.hoer($("bild"), "pointerdown", (e) => {
    if (phase !== "bauen" || probe) return;
    const et = s.etageBei(e);
    if (et === null) return;
    if (s.klein()) return tafel.hidden ? zeigeTafel() : void (tafel.hidden = true);
    finger = e.pointerId;
    s.zeigeFinger(et);
  });
  r.hoer(window, "pointermove", (e) => {
    if (e.pointerId === finger) s.zeigeFinger(s.etageBei(e));
  });
  const los = (e) => {
    if (e.pointerId !== finger) return;
    finger = null;
    s.zeigeFinger(null);
    const et = e.type === "pointerup" && phase === "bauen" ? s.etageBei(e) : null;
    if (et !== null) markiere(et);
  };
  function markiere(et) {
    marken.has(et) ? marken.delete(et) : marken.add(et);
    klang.ton(marken.has(et) ? 700 : 440, { dauer: 0.12, staerke: 0.08 });
    s.zeigeMarken(marken);
  }
  /** Am Handy: große Knöpfe wie im Aufzug statt winziger Etagen */
  let tafelAb = 0;
  function zeigeTafel() {
    klang.tipp();
    tafelAb = performance.now() + RUHE; // der Klick zum selben Tipp landet sonst schon auf der Tafel
    tafel.querySelector(".zahlen").innerHTML = Array.from(
      { length: lage.etagen + 1 },
      (_, e) => `<button type="button" data-e="${e}" aria-pressed="${marken.has(e)}">${e}</button>`,
    ).join("");
    tafel.hidden = false;
    const f = r.frei();
    tafel.classList.remove("flach");
    tafel.classList.toggle("flach", tafel.offsetHeight > f.h); // kleines Handy: weniger Reihen, sonst läge sie über Kopfzeile oder Rechnung
    Object.assign(tafel.style, { left: f.x + f.b / 2 + "px", top: Math.max(f.y + tafel.offsetHeight / 2, f.y + f.h / 2) + "px" });
  }
  r.hoer(tafel, "click", (e) => {
    const b = e.target.closest("button");
    if (!b || performance.now() < tafelAb) return;
    if (!b.dataset.e) return void (klang.tipp(), (tafel.hidden = true));
    markiere(Number(b.dataset.e));
    b.setAttribute("aria-pressed", String(marken.has(Number(b.dataset.e))));
  });
  r.beiMass(() => (tafel.hidden = true));
  r.hoer(window, "pointerup", los);
  r.hoer(window, "pointercancel", los);

  // Doppeltipp auf „Nächste Fahrt“: Der zweite Tipp trifft sonst schon die Knöpfe zum Termlegen
  r.hoer(
    $("unten"),
    "click",
    (e) => {
      if (performance.now() < ruheBis) e.stopPropagation();
    },
    { capture: true },
  );
  r.hoer($("zuvor"), "click", () => {
    klang.tipp();
    if (neuAufTipp === null) zurueckZu(fahrten.length - 1);
    else zurueckZu(neuAufTipp, { leer: true });
  });
  r.hoer($("buch"), "click", (e) => {
    const b = e.target.closest("[data-fahrt]");
    if (!b) return;
    klang.tipp();
    zurueckZu(Number(b.dataset.fahrt));
  });
  r.hoer($("los"), "click", abfahrt);
  r.hoer($("naechste"), "click", weiter);
  r.hoer($("vonvorn"), "click", () => {
    klang.tipp();
    if (phase === "da") (melde.versuch?.(), versuche++);
    if (neuAufTipp) zurueckZu(neuAufTipp, { leer: true });
    else neuePartie(false);
  });
  r.hoer(window, "keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || phase !== "bauen") return;
    if (e.key === "Enter" && !r.wurzel.activeElement) return $("los").disabled || abfahrt();
    if (!eingabe.taste(e.key)) return;
    e.preventDefault();
    r.wurzel.activeElement?.blur(); // sonst löst Enter den zuletzt benutzten Knopf aus statt der Abfahrt
  });

  const spiel = {
    starte(l, o = {}) {
      nr++;
      r.ende(null);
      r.karteZu(); // offene Einführung oder Tipp
      level = l;
      ort = o;
      probe = false;
      gelesen = false;
      s.platzOben(false);
      wuerfleLage();
      r.titel(l.name, o.nummer);
      tafel.hidden = true;
      if (o.erklaeren) return void einfuehren(true);
      neuePartie();
      kuer();
    },
    beende() {
      nr++;
      phase = "leer";
    },
    probe: {
      stand: () => ({
        level: level?.id,
        phase,
        probe,
        fahrt: fahrten.length,
        fahrten: lage?.fahrten,
        wartend: [...wartend],
        term: schreibe(eingabe.term()),
        marken: [...marken],
        gold,
        ruhe: performance.now() < ruheBis,
        karten: lage?.karten,
        gaeste: lage?.gaeste,
        geister: lage?.geister,
      }),
      raffer: (x) => s.w.raffer(x),
      ort: (e) => s.ort(e),
      lege: (text) => eingabe.setze(lies(text)),
      info: () => ({ ...s.w.renderer.info.render }),
      massstab: () => s.w.massstab([0, 5, 0]),
      loese,
    },
  };
  /** Spielt über die Knöpfe bis zum Sieg */
  async function loese() {
    const warte = (f) =>
        new Promise((ok) => {
          const t = setInterval(() => f() && (clearInterval(t), ok()), 30);
        }),
      n = () => fahrten.length;
    if (r.fuehrt()) $("skip").click();
    while (phase !== "ende") {
      await warte(() => phase === "bauen" || phase === "da" || phase === "verloren");
      if (phase !== "bauen") $("naechste").click();
      const uebrig = lage.fahrten - fahrten.length;
      if (sackgasse(lage, wartend, uebrig)) zurueckZu(neuAb(lage, [...fahrten.map((f) => f.mit), []]) || 0, { leer: true });
      await warte(() => performance.now() >= ruheBis);
      const term = lies(bestwert({ ...lage, gaeste: wartend }).terme[0]);
      eingabe.setze([]);
      for (const t of term) [...$("tasten").querySelectorAll("button")].find((b) => b.dataset.t === String(t)).click();
      const vor = n();
      $("los").click();
      await warte(() => n() > vor);
    }
    await warte(() => !$("ende").hidden);
  }
  return spiel;
}
