// Ablauf und Bedienung: Anlage bauen, 1000 Koffer durchlaufen lassen, abrechnen, nachbessern.
import { formel, zahl } from "../../spielwerk/satz.js";
import { neueSaat } from "../../spielwerk/zufall.js";
import { KAPITEL } from "./level.js";
import { KOFFER, bestes, enden, erlaubt, fracht, grund, istHund, laeufe, leer, nimm, plaetze, rechne, schluessel, setze, sichtbar,
  tageVon } from "./regeln.js";
import { baueTafel, ergaenze } from "./tafel.js";
import { tipp } from "./tipps.js";
import { NAMEN, TUT, abrechnung, mitVorzeichen, taler, woran } from "./worte.js";
import { TON } from "./figuren.js";
import { aushang, neueLage } from "./zufallslage.js";

const MUENZE = '<svg class="muenze" viewBox="0 0 24 24" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="9.5"/><circle class="innen" cx="12" cy="12" r="6"/></svg>',
  WECHSEL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4L4 8l4 4M4 8h15M16 12l4 4-4 4M20 16H5"/></svg>';

export function baueSpiel(r, b, w, bilder) {
  let level = null,
    ort = {},
    saat = 1,
    lage = null, // Angaben des Levels oder des Zufallstags
    tage = [],
    nr = 0, // heutiger Tag
    anlage = leer(),
    phase = "weg", // bauen, lauf, tag (Tag ist abgerechnet), ende
    lauf = 0,
    hand = null, // Hund, der gerade hingestellt werden soll
    zug = null, // Fingerbewegung mit einem Hund
    ergebnisse = [], // Taler je Tag
    anlagen = [], // Anlage je Tag
    bekannt = [], // je Tag: Tafeln, die ein Lauf schon gezeigt hat
    notizen = [], // je Tag: Tafeln des Kindes
    merkK = null, // geheime Käsezahl, wie das Kind sie notiert hat
    versuche = 0,
    frachtNr = 0, // so oft ist in diesem Level schon ein neues Schiff gekommen
    uebrig = 1, // Läufe, die es mit dieser Fracht noch gibt
    erneut = false, // „Noch einmal“ nach dem Sieg: beliebig viele Läufe
    offenbart = false, // Die Fracht ist erledigt: Auch die geheime Käsezahl steht jetzt da
    bereit = 0, // Vorher zählt kein Tipp auf „Start“ (Doppeltipp auf „Tag 2“)
    gemeldet = false,
    probe = null, // eigene Partie, solange die Erklärung läuft
    einfuehrung = false,
    einfNr = 0, // Laufnummer der Einführung: Ein alter Ablauf erkennt daran, dass er vorbei ist
    laufEnde = null, // Versprechen des Laufs, auf den die Einführung wartet
    schnell = 0, // so oft lief dieses Level schon
    tippHund = null,
    letztes = null; // Ergebnis noch einmal zeigen, nach dem Drehen

  const tag = () => (offenbart ? { ...tage[nr], geheim: false } : tage[nr]),
    nochDa = (m) => m === lauf,
    melde = (was) => !probe && r.melde[was]?.(),
    summe = () => ergebnisse.reduce((s, x) => s + (x ?? 0), 0),
    mehrere = () => tage.length > 1;

  // ---------- Bedienfeld
  r.$("feld").innerHTML = `<div id="links"><div id="hunde"></div><div id="tasten" hidden></div></div><div id="tafel"></div>
    <button type="button" class="haupt" id="los">Start</button>`;
  const los = r.$("los"),
    schilder = r.$("schilder"),
    neuesSchild = (klasse, art = "div") => {
      const e = document.createElement(art);
      e.className = "schild " + klasse;
      if (art === "button") e.type = "button";
      schilder.append(e);
      return e;
    },
    preise = neuesSchild("preise"),
    zielSchild = neuesSchild("ziel"),
    astSchild = {},
    endSchild = {},
    naseSchild = {};
  for (const p of ["b", "s", "bb", "bs", "sb", "ss"]) {
    astSchild[p] = neuesSchild("ast");
    astSchild[p].textContent = TUT[p.at(-1)];
    endSchild[p] = neuesSchild("ende", "button");
    endSchild[p].dataset.p = p;
    r.hoer(endSchild[p], "click", () => doppelt("ende" + p) || tippeEnde(p));
  }
  for (const p of ["b", "s"]) naseSchild[p] = neuesSchild("nase");
  const tafel = baueTafel(r, r.$("tafel"), r.$("tasten"), { darf: () => phase === "bauen", geaendert: notiert });

  function zeigeHunde() {
    r.$("hunde").innerHTML = Object.entries(lage.hunde).map(([n, [p, q]]) => {
      const da = Object.values(anlage).includes(n);
      return `<button type="button" class="hund ${da ? "da" : ""} ${hand === n ? "an" : ""}" data-h="${n}"
        aria-label="${NAMEN[n]}, bellt bei ${p} Prozent der Käsekoffer und bei ${q} Prozent der anderen">
        <img src="${bilder[n]}" alt="" draggable="false"><b>${NAMEN[n]}</b><span class="bei">bellt bei</span>
        <span class="q kf"><i>Käse</i><em>${zahl(p)}\u202f%</em></span><span class="q af"><i>andere</i><em>${zahl(q)}\u202f%</em></span></button>`;
    }).join("");
  }
  const zeigeZaehler = (stand = summe()) =>
    r.zaehler(`${mehrere() ? `<span class="tagzahl">Tag ${nr + 1}<span class="lang"> von ${tage.length}</span></span>`
      : ""}${MUENZE}<span><b>${formel(zahl(stand))}</b><span class="lang"> von ${formel(zahl(lage.ziel))}</span></span>`);
  function zeigePreise() {
    const t = tag(),
      z = [["Käse gefunden", t.lohn, "gefunden"], ["Koffer öffnen", -t.auf, "öffnen"]];
    if (t.zwei && t.nase) z.push(["2. Hund, je Koffer", -t.nase, "2. Hund"]);
    if (t.strafe) z.push(["Käse entwischt", -t.strafe, "entwischt"]);
    const vorher = nr ? tage[nr - 1] : frachtNr && !level.zufall ? tageVon(fracht(level, frachtNr - 1))[0] : null;
    preise.innerHTML = `<p class="kopfzeile">${mehrere() ? `<span class="kurz">Tag ${nr + 1}: </span>` : ""}<b>${t.geheim ? "?"
      : zahl(t.kaese)}</b> von ${zahl(KOFFER)} Koffern<br> mit Käse</p>${
      z.map(([n, x, kurz], i) => `<p class="${i === 1 && vorher && vorher.auf !== t.auf ? "neu"
        : ""}"><span class="lang">${n}</span><span class="kurz">${kurz}</span><b>${mitVorzeichen(x)}</b></p>`).join("")}`;
    preise.classList.toggle("wechsel", !!vorher && !t.geheim && vorher.kaese !== t.kaese);
  }
  /** Tafeln: Aushang von gestern, dann je Hund eine */
  function zeigeTafeln(zeig) {
    const t = tag(),
      l = [],
      an = nr < anlagen.length && phase !== "bauen" ? anlagen[nr] : anlage,
      N = notizen[nr],
      g = aushang(lage, t),
      heute = mehrere() ? `Tag ${nr + 1}` : "Heute";
    if (!g && t.geheim && nr > 0) {
      // Was ein früherer Tag über die Käsezahl verrät: am liebsten einer, an dem der Ast des ersten Hundes offen war
      const l0 = anlagen.slice(0, nr).map((a, d) => ({ d, h: a[""], x: bekannt[d][a[""]] })).filter((y) => y.x),
        y = l0.find((q) => q.x.bk !== null || q.x.sk !== null) ?? l0.at(-1),
        n = (N["frueher"] ??= {});
      if (merkK !== null) n.K = merkK;
      else delete n.K;
      if (y) l.push({ id: "frueher", titel: `Tag ${y.d + 1}: ${NAMEN[y.h]} am Anfang`, kurz: NAMEN[y.h], bild: bilder[y.h], marke: `Tag ${y.d + 1}`, geheim: true,
        schreibbar: phase === "bauen", notiz: n, fest: { ...y.x, N: KOFFER } });
    }
    if (g) {
      const n = (N["gestern"] ??= {});
      if (merkK !== null) n.K = merkK;
      else delete n.K;
      l.push({ id: "gestern", titel: `Gestern: ${NAMEN[g.hund]} am Anfang`, kurz: NAMEN[g.hund], bild: bilder[g.hund], marke: "gestern", geheim: true,
        schreibbar: phase === "bauen", laeuft: phase === "lauf", notiz: n,
        fest: { bk: g.bk, ba: g.ba, b: g.b, s: g.s, N: KOFFER, K: offenbart ? t.kaese : null } });
    }
    if (!istHund(an[""])) l.length || l.push({ id: "leer", titel: `${heute}: noch kein Hund`, kurz: "", bild: "",
      fest: { K: t.geheim ? null : t.kaese, A: t.geheim ? null : KOFFER - t.kaese, N: KOFFER }, notiz: {}, schreibbar: false });
    else {
      for (const p of ["", "b", "s"]) {
        if (!istHund(an[p])) continue;
        const id = schluessel(an, p),
          n = (N[id] ??= {}),
          fest = { ...(bekannt[nr][id] ?? {}) };
        let folge = {};
        if (p === "") {
          fest.N = KOFFER;
          if (!t.geheim) (fest.K = t.kaese), (fest.A = KOFFER - t.kaese);
          else if (merkK !== null) n.K = merkK;
          else delete n.K;
        } else {
          const vor = ergaenze(((x) => ({ ...x.notiz, ...x.fest }))(l.find((x) => x.id === an[""])));
          folge = { K: vor[p + "k"] ?? null, A: vor[p + "a"] ?? null, N: vor[p] ?? null };
        }
        l.push({ id, titel: `${heute}: ${NAMEN[an[p]]} ${p ? `bei „${TUT[p]}“` : "am Anfang"}`, kurz: NAMEN[an[p]], bild: bilder[an[p]], fest, folge, notiz: n, schreibbar: phase === "bauen",
          laeuft: phase === "lauf", geheim: p === "" && t.geheim });
      }
    }
    tafel.blaetter(l, zeig);
  }
  function notiert(blatt, feld) {
    if (feld === "K") merkK = blatt.notiz.K ?? null; // gilt für alle Tafeln am Anfang des Bands
    zeigeTafeln();
  }

  // ---------- Schilder in der Halle
  function schilderInhalt() {
    const fertig = phase === "tag" || phase === "ende",
      an = fertig ? anlagen[nr] : anlage,
      alle = plaetze(an),
      aus = fertig ? rechne(tag(), an) : null,
      sicht = fertig ? sichtbar(tag(), an) : null;
    for (const [p, e] of Object.entries(endSchild)) {
      const da = alle.includes(p) && !istHund(an[p]) && phase !== "weg";
      e.hidden = !da || phase === "lauf";
      if (!da) continue;
      e.disabled = phase !== "bauen";
      if (fertig) {
        const a = aus.aeste.find((x) => x.platz === p),
          vor = sicht[schluessel(an, p.slice(0, -1))],
          x = abrechnung(a, vor[p.at(-1) + "k"] === null);
        e.className = `schild ende fertig ${x.gut}`;
        e.innerHTML = x.oben + `<span class="geld">${x.unten}</span>`;
      } else {
        const auf = an[p] === "auf";
        e.className = `schild ende ${auf ? "auf" : "zu"}`;
        e.innerHTML = `${WECHSEL}<span>${auf ? "aufmachen" : "durchlassen"}</span>`;
        e.setAttribute("aria-label", `Ast ${p.split("").map((c) => TUT[c]).join(", ")}: ${auf ? "aufmachen" : "durchlassen"}. Antippen wechselt.`);
      }
    }
    for (const [p, e] of Object.entries(astSchild)) e.hidden = !alle.includes(p) || phase === "weg";
    for (const [p, e] of Object.entries(naseSchild)) {
      const h = aus?.hunde.find((x) => x.platz === p);
      e.hidden = !h;
      if (h) e.innerHTML = `<span class="lang">Schnuppern </span><b class="mathe">${mitVorzeichen(-h.kosten)}</b>`;
    }
  }
  const mitte = (e, p, hoch = 0.5) => (e.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, ${-hoch * 100}%)`);
  function schilderOrt() {
    if (phase === "weg" || !b.mass()) return;
    const f = r.frei();
    for (const [p, e] of Object.entries(endSchild)) {
      if (e.hidden) continue;
      const q = b.orte.ende(p),
        x = Math.min(q.x, f.x + f.b - e.offsetWidth - 6);
      e.style.transform = `translate(${x.toFixed(1)}px, ${q.y.toFixed(1)}px) translate(0, -50%)`;
    }
    for (const [p, e] of Object.entries(astSchild)) if (!e.hidden) mitte(e, b.orte.ast(p));
    for (const [p, e] of Object.entries(naseSchild)) if (!e.hidden) mitte(e, b.orte.nase(p));
    const z = b.kasseRing();
    zielSchild.innerHTML = `Ziel <b class="mathe">${zahl(lage.ziel)}</b>`;
    zielSchild.style.transform = `translate(${z.x + 6}px, ${z.y}px) translate(0, -50%)`;
    if (preise.parentNode === schilder) preise.style.transform = `translate(${f.x + 10}px, ${f.y + 6}px)`;
  }
  function zeigeAlles(zeigTafel) {
    zeigeHunde();
    zeigeTafeln(zeigTafel);
    zeigePreise();
    zeigeZaehler();
    schilderInhalt();
    schilderOrt();
    los.disabled = !(phase === "tag" || (phase === "bauen" && istHund(anlage[""])));
    if (einfuehrung && !(anlage[""] === "mimi" && anlage.b === "auf"
      && anlage.s === "zu")) los.disabled = true; // Die Deutung danach gehört zu dieser Anlage
    los.innerHTML = phase === "tag" ? `Tag ${nr + 2}` : `Start<small>${rest()}</small>`;
    r.$("blatt").classList.toggle("laeuft", phase === "lauf");
    r.$("blatt").classList.toggle("bauen", phase === "bauen");
  }
  /** steht auf dem Startknopf: so viele Läufe bleiben */
  function rest() {
    if (einfuehrung) return "Probelauf";
    if (erneut) return mehrere() ? `Tag ${nr + 1} von ${tage.length}` : "ohne Wertung";
    const mit = uebrig + (phase === "lauf"), // Der laufende zählt noch mit, damit die Schrift nicht mitten im Lauf wechselt
      erste = mehrere() && mit > (level.mehr ?? 1);
    return erste ? `Tag ${nr + 1} von ${tage.length}` : mit === 1 ? "letzter Lauf" : `noch ${mit} Läufe`;
  }
  function aufgabe() {
    if (hand) return `${NAMEN[hand]} wartet. Tippe auf ein leuchtendes Kissen.`;
    if (mehrere() && (nr > 0 || ergebnisse.some((x) => x !== null))) return `Tag ${nr + 1}: ${tag().geheim ? "gleich viel Käse wie bisher"
      : `${formel(zahl(tag().kaese))} Käsekoffer`}. In der Kasse sind ${taler(summe())}, das Ziel sind ${formel(zahl(lage.ziel))}.`;
    if (!frachtNr || erneut) return lage.text;
    return `Neue Fracht. ${lage.text.split(/(?<=\.) /).find((x) => x.includes(`${lage.ziel} Taler`))}`;
  }

  // ---------- Partie
  function beginne(neu = saat, schiff = 0) {
    saat = neu;
    lauf++;
    w.stopp();
    frachtNr = schiff;
    lage = level.zufall ? zufallstag(saat) : fracht(level, schiff);
    tage = tageVon(lage);
    uebrig = laeufe(level);
    erneut = offenbart = false;
    gemeldet = false;
    schnell = 0;
    merkK = null;
    bekannt = tage.map(() => ({}));
    notizen = tage.map(() => ({}));
    anlagen = [];
    anlage = lage.steht ? setze(tage[0], leer(), "", lage.steht) : leer();
    r.ende(null);
    r.$("blatt").classList.toggle("viele", !!lage.zwei && !!tage[0].geheim);
    b.baue(!!lage.zwei);
    if (!schiff) r.titel(level.name, ort.nummer);
    hilfe();
    vonVorn();
  }
  /** Alle Läufe verbraucht: Das nächste Schiff bringt anders viel Käse */
  function neueFracht() {
    r.klang.ton(98, { dauer: 0.7, staerke: 0.12, bis: 92, art: "sawtooth" }); // Schiffshorn
    if (!level.zufall) return beginne(saat, frachtNr + 1);
    versuche = 0;
    beginne(neueSaat());
  }
  function zufallstag(s) {
    const l = neueLage(s);
    return { ...l, text: `${l.geheim ? "Heute ist genauso viel Käse unterwegs wie gestern. " : ""}Bring mindestens ${l.ziel} Taler in die Kasse.` };
  }
  /** neuer Versuch: Die Anlage und alles, was schon in den Tafeln steht, bleibt */
  function vonVorn() {
    ergebnisse = tage.map(() => null);
    offenbart = false;
    nr = 0;
    if (anlagen[0]) anlage = anlagen[0];
    planen(true);
  }
  function planen(kasseSofort = false) {
    lauf++;
    w.stopp();
    phase = "bauen";
    bereit = performance.now() + 450;
    hand = zug = letztes = null;
    r.ende(null);
    b.markiere([]);
    b.leereBaender();
    b.stelle(anlage, kasseSofort);
    b.kasse(summe() / lage.ziel, kasseSofort);
    r.satz(aufgabe());
    const raetsel = tag().geheim && merkK === null && (nr ? "frueher" : aushang(lage, tag()) && "gestern");
    zeigeAlles(raetsel || (istHund(anlage[""]) ? anlage[""] : aushang(lage, tag()) ? "gestern" : "leer"));
  }
  function neuBeginnen() {
    einfNr++;
    einfuehrung = false;
    r.karteZu();
    if (probe) return zurueck();
    if (phase === "ende" && gemeldet) erneut = true;
    else if (phase !== "bauen" || nr) {
      if (phase !== "ende") (versuche++, melde("versuch"));
      // Bei mehreren Tagen sind die ersten schon bekannt: Dann geht es mit einer neuen Fracht los
      if (!erneut && (mehrere() || !uebrig)) return neueFracht();
    }
    anlagen = [];
    anlage = lage.steht ? setze(tage[0], leer(), "", lage.steht) : leer();
    vonVorn();
  }

  // ---------- Anlage bauen
  function geaendert(neu, zeig) {
    if (neu === anlage) return;
    anlage = neu;
    b.stelle(anlage);
    // Solange die Käsezahl fehlt, bleibt die Tafel vorn, aus der sie folgt
    zeigeAlles(tag().geheim && merkK === null && ["gestern", "frueher"].includes(tafel.vorn()) ? undefined : zeig);
    r.satz(aufgabe());
  }
  /** Zweiter Tipp eines Doppeltipps auf dasselbe */
  let zuletzt = { was: "", t: 0 };
  function doppelt(was) {
    const t = performance.now(),
      ja = zuletzt.was === was && t - zuletzt.t < 300;
    zuletzt = { was, t };
    return ja;
  }
  function tippeEnde(p) {
    if (phase !== "bauen") return;
    if (hand && p.length === 1 && erlaubt(tag(), anlage, p, hand)) return stellHin(p, hand);
    const auf = anlage[p] !== "auf";
    r.klang[auf ? "platsch" : "klack"]();
    geaendert(setze(tag(), anlage, p, auf ? "auf" : "zu"));
  }
  const freiePlaetze = (h) => ["", "b", "s"].filter((p) => anlage[p] !== h && erlaubt(tag(), anlage, p, h));
  function nimmInDieHand(h) {
    hand = h;
    b.markiere(h ? freiePlaetze(h) : []);
    r.$("blatt").classList.toggle("hand", !!h);
    zeigeHunde();
    r.satz(aufgabe());
  }
  function stellHin(p, h) {
    nimmInDieHand(null);
    if (!erlaubt(tag(), anlage, p, h)) return;
    r.klang.ton(TON[h], { dauer: 0.12, staerke: 0.12, bis: TON[h] * 0.7, art: "sawtooth" });
    r.klang.klack();
    const neu = setze(tag(), anlage, p, h);
    geaendert(neu, schluessel(neu, p));
    b.belle(h);
  }
  function schickWeg(p) {
    nimmInDieHand(null);
    r.klang.ton(330, { dauer: 0.12, bis: 220, art: "triangle", staerke: 0.1 });
    geaendert(nimm(anlage, p));
  }
  function tippeKarte(h) {
    if (phase !== "bauen") return;
    tafel.schliesse();
    if (hand === h) return nimmInDieHand(null);
    const steht = Object.keys(anlage).find((p) => anlage[p] === h);
    // Nur ein Platz kommt infrage: gleich hinstellen
    if (!tag().zwei || !istHund(anlage[""])) return steht === "" ? (lage.steht ? undefined : schickWeg("")) : stellHin("", h);
    r.klang.tipp();
    nimmInDieHand(h);
  }
  function naechster(x, y, h, weit) {
    let best = null;
    for (const p of freiePlaetze(h)) {
      const q = b.orte.podest(p),
        d = Math.hypot(q.x - x, q.y - 18 - y);
      if (d < weit && (!best || d < best.d)) best = { p, d };
    }
    return best?.p ?? null;
  }
  const stelle = (e) => ((o) => [e.clientX - o.left, e.clientY - o.top])(r.$("blatt").getBoundingClientRect());

  // Ziehen: von der Karte oder vom Kissen
  function beginneZug(e, h, von) {
    zug = { h, von, x0: e.clientX, y0: e.clientY, id: e.pointerId, bewegt: false, geist: null };
  }
  r.hoer(r.$("hunde"), "pointerdown", (e) => {
    const k = e.target.closest(".hund");
    if (!k || phase !== "bauen" || !e.isPrimary) return;
    tafel.schliesse();
    beginneZug(e, k.dataset.h, "karte");
  });
  r.hoer(r.$("hunde"), "click", (e) => {
    // Tastatur: Klick ohne Zeiger
    const k = e.target.closest(".hund");
    if (k && e.detail === 0) tippeKarte(k.dataset.h);
  });
  r.hoer(r.$("bild"), "pointerdown", (e) => {
    if (phase !== "bauen" || !e.isPrimary || zug) return;
    const [x, y] = stelle(e),
      E = b.einheit();
    if (hand) {
      const p = naechster(x, y, hand, Math.max(60, E * 1.7));
      if (p !== null) return stellHin(p, hand);
      return nimmInDieHand(null);
    }
    for (const p of plaetze(anlage)) {
      if (!istHund(anlage[p])) continue;
      const q = b.orte.hund(p);
      if (Math.hypot(q.x - x, (q.y - y) * 0.9) < Math.max(30, E * 0.95)) return lage.steht ? undefined : beginneZug(e, anlage[p], "platz");
    }
    let best = null;
    for (const p of enden(anlage)) {
      const q = b.orte.krake(p),
        d = Math.hypot(q.x - x, q.y - y);
      if (d < Math.max(34, E * 1.15) && (!best || d < best.d)) best = { p, d };
    }
    if (best) return void (doppelt("ende" + best.p) || tippeEnde(best.p));
    if (tag().zwei || !istHund(anlage[""])) {
      for (const p of ["", "b", "s"]) {
        if (istHund(anlage[p]) || !(p === "" || istHund(anlage[""]))) continue;
        const q = b.orte.podest(p);
        if (Math.hypot(q.x - x, q.y - y) < Math.max(34, E)) return r.satz("Zieh einen Hund aus dem Bedienfeld auf das Kissen.", true);
      }
    }
  });
  r.hoer(window, "pointermove", (e) => {
    if (!zug || e.pointerId !== zug.id) return;
    // Ein Finger wackelt beim Tippen: Erst ab 24 Pixeln ist es ein Ziehen
    if (!zug.bewegt && Math.hypot(e.clientX - zug.x0, e.clientY - zug.y0) < 24) return;
    if (!zug.bewegt) {
      zug.bewegt = true;
      nimmInDieHand(zug.h);
      zug.geist = neuesSchild("geist");
      zug.geist.innerHTML = `<img src="${bilder[zug.h]}" alt="">`;
    }
    const [x, y] = stelle(e);
    zug.geist.style.transform = `translate(${x}px, ${y}px) translate(-50%, -72%)`;
  });
  function lass(e, abbruch) {
    if (!zug || e.pointerId !== zug.id) return;
    const z = zug;
    zug = null;
    z.geist?.remove();
    if (phase !== "bauen") return;
    if (!z.bewegt) {
      if (abbruch) return;
      if (doppelt(z.h)) return;
      return z.von === "karte" ? tippeKarte(z.h) : tippePlatz(z.h);
    }
    const [x, y] = stelle(e),
      p = abbruch ? null : naechster(x, y, z.h, Math.max(80, b.einheit() * 2)),
      steht = Object.keys(anlage).find((q) => anlage[q] === z.h);
    nimmInDieHand(null);
    if (p !== null) return stellHin(p, z.h);
    if (z.von === "platz" && !abbruch && steht !== undefined) {
      const q = b.orte.podest(steht);
      if (Math.hypot(q.x - x, q.y - y) > Math.max(90, b.einheit() * 2.2)) schickWeg(steht);
    }
  }
  r.hoer(window, "pointerup", (e) => lass(e, false));
  r.hoer(window, "pointercancel", (e) => lass(e, true));
  /** Ein Hund auf dem Kissen wird angetippt: Er geht nach Hause */
  function tippePlatz(h) {
    const p = Object.keys(anlage).find((q) => anlage[q] === h);
    if (p !== undefined) schickWeg(p);
  }
  r.hoer(los, "click", () => {
    if (performance.now() < bereit) return;
    if (phase === "tag") return naechsterTag();
    laufEnde = start();
  });

  // ---------- Lauf
  async function start() {
    if (phase !== "bauen" || !istHund(anlage[""]) || (einfuehrung && los.disabled)) return;
    const m = ++lauf,
      t = tag(),
      an = { ...anlage },
      e = rechne(t, an);
    tafel.schliesse();
    nimmInDieHand(null);
    if (!einfuehrung) r.karteZu();
    phase = "lauf";
    if (!einfuehrung && !erneut) uebrig--;
    anlagen[nr] = an;
    schnell++;
    const vorher = summe() - (ergebnisse[nr] ?? 0),
      klassen = e.aeste.flatMap((x) => [{ platz: x.platz, auf: x.art === "auf", kaese: true, n: x.k },
        { platz: x.platz, auf: x.art === "auf", kaese: false, n: x.a }]).filter((k) => k.n > 0),
      wert = klassen.map((k) => (k.auf ? (k.kaese ? k.n * t.lohn : 0) - k.n * t.auf : k.kaese ? -k.n * t.strafe : 0)),
      durch = {};
    let malen = 0;
    zeigeAlles(an[""]);
    r.satz(t.geheim ? "Die Weichen zählen mit. In ungeöffnete Koffer sieht niemand hinein." : "Die Tafel zählt mit, was durch die Halle läuft.");
    r.klang.rausch({ dauer: 5.5 / tempo(), staerke: 0.05, von: 130, bis: 170, art: "lowpass" });
    /** Zwischenstand der Kasse und der Tafeln */
    const zeig = () => {
      let s = vorher;
      klassen.forEach((k, i) => (s += wert[i] * (durch["ende|" + i] ?? 0)));
      for (const h of e.hunde) if (h.platz) klassen.forEach((k, i) => k.platz[0] === h.platz
        && (s -= k.n * t.nase * (durch[h.platz + "|" + i] ?? 0)));
      zeigeZaehler(Math.round(s));
      b.kasse(s / lage.ziel);
      const sicht = sichtbar(t, an);
      for (const h of e.hunde) {
        const id = schluessel(an, h.platz),
          q = { bk: 0, ba: 0, sk: 0, sa: 0 };
        klassen.forEach((k, i) => {
          if (k.platz.length > h.platz.length && k.platz.startsWith(h.platz)) q[k.platz[h.platz.length] + (k.kaese ? "k"
            : "a")] += k.n * (durch[h.platz + "|" + i] ?? 0);
        });
        const x = { b: Math.round(q.bk + q.ba), s: Math.round(q.sk + q.sa) };
        for (const f of ["bk", "ba", "sk", "sa"]) x[f] = sicht[id][f] === null ? null : Math.round(q[f]);
        bekannt[nr][id] = x;
      }
      zeigeTafeln(tafel.vorn());
    };
    let gebell = 0;
    await b.starte(klassen, {
      tempo: tempo(), geheim: t.geheim, saat: nr * 7 + 3,
      tu(x) {
        if (x.art === "hund") {
          durch[x.platz + "|" + x.klasse] = x.anteil;
          const jetzt = w.zeit();
          if (x.bellt && !x.still && jetzt - gebell > 0.13 * tempo()) {
            gebell = jetzt;
            const f = TON[x.hund];
            r.klang.ton(f * 1.1, { dauer: 0.09, staerke: 0.07, bis: f * 0.65, art: "sawtooth" });
          }
        } else {
          durch["ende|" + x.klasse] = x.anteil;
          if (x.art === "auf" && !x.still) {
            if (x.kaese) r.klang.fang(Math.min(9, Math.floor(x.anteil * 10)));
            else if (Math.random() < 0.4) r.klang.rausch({ dauer: 0.12, staerke: 0.05, von: 700, bis: 300 });
          }
        }
        if (x.still ? false : ++malen % 4 === 0 || klassen.every((_, i) => durch["ende|" + i] === 1)) zeig();
      },
    });
    if (!nochDa(m)) return;
    bekannt[nr] = { ...bekannt[nr], ...sichtbar(t, an) };
    ergebnisse[nr] = e.summe;
    abgerechnet(e);
  }
  const tempo = () => (einfuehrung ? 0.95 : schnell > 3 ? 1.6 : schnell > 1 ? 1.3 : 1.08);

  function abgerechnet(e) {
    bereit = performance.now() + 300;
    b.kasse(summe() / lage.ziel);
    if (einfuehrung) return void ((phase = "ende"), zeigeAlles());
    b.freu(e.summe > 0);
    const offen = ergebnisse.findIndex((x) => x === null);
    if (offen >= 0) {
      phase = "tag";
      zeigeAlles();
      if (e.summe > 0) r.klang.glocke(660);
      else r.klang.schade();
      return tagSatz();
    }
    phase = "ende";
    zeigeAlles();
    if (summe() >= lage.ziel) geschafft();
    else verfehlt();
  }
  const tagSatz = () => r.satz(`Tag ${nr + 1} bringt ${taler(ergebnisse[nr])}. In der Kasse sind ${taler(summe())}, das Ziel sind ${
    formel(zahl(lage.ziel))}.`, true);
  function naechsterTag() {
    nr++;
    const vorige = anlage;
    anlage = anlagen[nr] ?? vorige;
    planen();
  }
  const bestwert = () => tage.reduce((s, t) => s + bestes(t).wert, 0);
  const tageszeile = () => (mehrere() ? `<p class="tage">${ergebnisse.map((x,
    i) => `<span>Tag ${i + 1} <b class="mathe">${zahl(x)}</b></span>`).join("")}</p>` : "");
  /** Die Fracht ist erledigt: alles zeigen, auch was geheim war */
  function offenbare() {
    offenbart = true;
    bekannt = bekannt.map((x, d) => ({ ...x, ...sichtbar({ ...tage[d], geheim: false }, anlagen[d]) }));
    zeigeAlles();
  }
  function geschafft(still = false) {
    letztes = () => geschafft(true);
    const S = summe(),
      B = bestwert();
    offenbare();
    if (!still) {
      r.klang.jubel();
      void b.muenzen([0xf0b93a, 0xffd970, 0xd9a441]);
      if (!gemeldet) melde("geschafft");
      if (level.zufall && !gemeldet) {
        const serie = versuche ? 0 : (r.lies().serie ?? 0) + 1;
        r.merke({ serie, rekord: Math.max(serie, r.lies().rekord ?? 0), tage: (r.lies().tage ?? 0) + 1 });
      }
      gemeldet = true;
    }
    const s = r.lies(),
      serie = level.zufall ? (s.serie > 1 ? ` ${s.serie} Tage in Folge gleich im ersten Versuch.` : ` Geschaffte Tage: ${s.tage}.`) : "";
    r.ende({
      titel: `${taler(S)} in der Kasse`,
      text: `${tageszeile()}<p>${erneut ? "" : versuche ? `Geschafft im ${versuche + 1}. Versuch. ` : "Gleich im ersten Versuch. "}${
        S >= B ? "Mehr ist nicht zu holen." : `Möglich sind ${taler(B)}.`}${
        tage[0].geheim ? ` Es waren ${formel(zahl(tage[0].kaese))} Käsekoffer.` : ""}${serie}</p>`,
      knoepfe: [
        { text: "Noch einmal", tu: () => ((erneut = true), (merkK = tage[0].geheim ? tage[0].kaese : null), vonVorn()) },
        level.zufall ? { text: "Neuer Tag", haupt: true, tu: () => ((versuche = 0), beginne(neueSaat())) }
          : { text: ort.letztes ? "Zur Übersicht" : "Weiter", haupt: true, tu: () => r.melde.weiter?.() },
      ],
    });
  }
  function verfehlt(still = false) {
    letztes = () => verfehlt(true);
    if (!still) {
      versuche++;
      melde("versuch");
      r.klang.schade();
      if (level.zufall && !erneut) r.merke({ serie: 0 });
    }
    // Der Tag, an dem am meisten liegen geblieben ist. Reichen die Wiederholungen noch?
    const luecke = tage.map((t, i) => bestes(t).wert - ergebnisse[i]),
      d = luecke.indexOf(Math.max(...luecke)),
      drin = summe() + [...luecke].sort((x, y) => y - x).slice(0, uebrig).reduce((x, y) => x + y, 0) >= lage.ziel,
      weiter = erneut || (uebrig > 0 && drin),
      fehlt = lage.ziel - summe();
    if (d !== nr) zeigeTag(d);
    if (!weiter) offenbare();
    const schluss = !weiter ? (uebrig ? ` ${uebrig === 1 ? "Ein neuer Tag holt" : "Zwei neue Tage holen"} das nicht mehr auf.` : level.zufall
      ? " Morgen kommt ein neues Schiff." : " Das Schiff legt ab, das nächste bringt andere Fracht.")
      : erneut || mehrere() ? "" : uebrig === 1 ? " Du hast noch einen Lauf mit dieser Fracht." : ` Du hast noch ${uebrig} Läufe mit dieser Fracht.`;
    r.ende({
      titel: `Es fehlen ${taler(fehlt)}`,
      text: `${tageszeile()}<p>${mehrere() ? `An Tag ${d + 1} hast du am meisten verschenkt. ` : ""}${
        woran(tag(), anlagen[d], grund(tage[d], anlagen[d]))}${schluss}</p>`,
      knoepfe: !weiter ? [{ text: level.zufall ? "Neuer Tag" : "Neue Fracht", haupt: true, tu: neueFracht }]
        : mehrere() ? [erneut ? { text: "Von vorn", tu: () => vonVorn() } : { text: "Neue Fracht", tu: neueFracht },
          { text: `Tag ${d + 1} noch einmal`, haupt: true, tu: () => wiederhole(d) }]
          : [{ text: "Umbauen", haupt: true, tu: () => vonVorn() }],
    });
  }
  /** Halle so zeigen, wie sie an diesem Tag abgerechnet wurde */
  function zeigeTag(d) {
    nr = d;
    anlage = anlagen[d];
    b.leereBaender();
    b.stelle(anlage);
    zeigeAlles(anlage[""]);
  }
  function wiederhole(d) {
    nr = d;
    anlage = anlagen[d];
    ergebnisse[d] = null;
    planen();
  }

  // ---------- Einführung, immer am ersten Tag
  async function erklaere() {
    const erstes = KAPITEL[0].level[0];
    if (!probe && level.id !== erstes.id) {
      probe = { level, ort, saat, versuche, phase, letztes, sicher: { lage, tage, nr, anlage, anlagen, ergebnisse, bekannt, notizen, merkK, schnell,
        frachtNr, uebrig, erneut, offenbart, gemeldet } };
      level = erstes;
    }
    beginne(1);
    if (probe) r.titel(level.name);
    const meine = ++einfNr,
      karte = (h) => () => r.$("hunde").querySelector(`[data-h="${h}"]`);
    einfuehrung = true;
    zeigeAlles();
    const weiter = () => phase !== "bauen";
    const gut = await r.fuehre([
      {
        text: "In 100 von 1000 Koffern steckt Schmuggelkäse. Mimi bellt bei jedem Käsekoffer, " +
          "aber auch bei jedem zweiten anderen. Stell sie ans Band.",
        ziel: karte("mimi"),
        fertig: () => anlage[""] === "mimi",
      },
      { text: "Bellt Mimi, rollt der Koffer nach hinten. Dort soll die Krake aufmachen. Tippe auf das Schild.", ziel: () => endSchild.b,
        fertig: () => anlage.b === "auf" || weiter() },
      { text: "Bei wie vielen der 900 anderen Koffer bellt Mimi? Rechne es vorher aus, tippe das Feld an und schreib die Zahl hinein.",
        ziel: () => (tafel.offen() ? null : tafel.zelle("ba")),
        fertig: () => (!tafel.offen() && notizen[0].mimi?.ba !== undefined) || weiter() },
      { text: "Starte das Band. Jeder Koffer, den du siehst, steht für 10.", ziel: () => los, fertig: weiter },
    ]);
    if (meine !== einfNr) return;
    if (gut) {
      // Der Lauf hat die Bühne für sich, danach kommt die Deutung
      await laufEnde;
      if (meine !== einfNr) return;
      await r.karte("Alle 100 Käse gefunden und trotzdem 100 Taler Verlust: Die Krake hat 450 Koffer umsonst aufgemacht. "
        + "Finde eine bessere Anlage. Du hast zwei Läufe, danach kommt ein Schiff mit anderer Fracht.",
        { knopf: "Los geht es" });
      if (meine !== einfNr) return;
    }
    einfuehrung = false;
    if (probe) return zurueck();
    if (gut || phase !== "bauen") {
      anlagen = [];
      anlage = leer();
      vonVorn();
    } else zeigeAlles();
  }
  function zurueck() {
    const p = probe;
    probe = null;
    ({ level, ort, saat, versuche } = p);
    ({ lage, tage, nr, anlage, anlagen, ergebnisse, bekannt, notizen, merkK, schnell, frachtNr, uebrig, erneut, offenbart, gemeldet } = p.sicher);
    lauf++;
    w.stopp();
    r.$("blatt").classList.toggle("viele", !!lage.zwei && !!tage[0].geheim);
    b.baue(!!lage.zwei);
    r.titel(level.name, ort.nummer);
    hilfe();
    // Wer mitten im Lauf nachgesehen hat, hat diesen Lauf verbraucht
    if (p.phase === "lauf" && !erneut && !uebrig) return neueFracht();
    planen(true);
    if (p.phase !== "tag" && p.phase !== "ende") return;
    phase = p.phase;
    b.stelle(anlagen[nr], true);
    zeigeAlles();
    if (phase === "tag") tagSatz();
    p.letztes?.();
  }

  // ---------- Tipps
  function tippe(stufe) {
    if (phase === "lauf") return "Sieh zu, wie sich die Koffer auf die Äste verteilen.";
    if (phase !== "bauen") return phase === "tag" ? "Der Tag ist vorbei. Mit dem Knopf beginnt der nächste."
      : "Baue die Anlage um, dann gibt es hier neue Tipps.";
    const t = tag(),
      B = tage.map((x) => bestes(x).wert),
      luft = bestwert() - lage.ziel,
      x = tipp(stufe, { tag: t, anlage, noetig: mehrere() ? B[nr] - luft / 2 : lage.ziel, gestern: aushang(lage, t), kennt: merkK === t.kaese,
        spaeter: nr > 0 });
    tippHund = x.ring;
    return x.text;
  }
  const tippZiel = () => {
    if (!tippHund || phase !== "bauen") return null;
    if (tippHund.hund) return r.$("hunde").querySelector(`[data-h="${tippHund.hund}"]`);
    if (tippHund.feld) return tafel.vorn() === "gestern" || tippHund.feld === "K" ? tafel.zelle(tippHund.feld) : null;
    if (tippHund.kissen) {
      const q = b.orte.podest(tippHund.platz),
        E = b.einheit();
      return { x: q.x - E * 0.75, y: q.y - E * 0.6, b: E * 1.5, h: E * 1.2 };
    }
    if (istHund(anlage[tippHund.platz])) {
      const q = b.orte.hund(tippHund.platz),
        E = b.einheit();
      return { x: q.x - E * 0.8, y: q.y - E, b: E * 1.6, h: E * 2 };
    }
    return endSchild[tippHund.platz];
  };
  function hilfe() {
    r.hilfe({}); // neue Lage: wieder bei der ersten Stufe anfangen
    r.hilfe({
      tipp: [level.tipp, { text: () => tippe(2), ziel: tippZiel }, { text: () => tippe(3), ziel: tippZiel }],
      erklaerung: () => void erklaere(),
      mehr: [{ text: "Von vorn", tu: neuBeginnen }],
    });
  }

  // In der Einführung liegt die Karte unten, wo die Halle leer ist
  r.karteOrt((b0) => {
    if (!einfuehrung) return null;
    const f = r.frei(),
      breit = f.b > 1000 ? f.b * 0.72 : b0,
      k = r.$("karte");
    k.style.width = breit + "px";
    const h = k.offsetHeight;
    return { x: f.b > 700 ? f.x + f.b - breit - 14 : f.x + (f.b - breit) / 2, y: f.y + f.h - h - 8, b: breit };
  });
  // Am Handy steht der Aushang im Bedienfeld, sonst verdeckt er das halbe Band
  const handy = matchMedia("(orientation: portrait) and (max-width: 560px), (orientation: landscape) and (max-height: 500px)");
  r.beiMass(() => {
    const wo = handy.matches ? r.$("pult") : schilder;
    if (preise.parentNode !== wo) wo.prepend(preise);
    schilderOrt();
  });
  const ab = w.jeBild(() => schilderOrt()); // Die Kamera steht meist, aber beim Umbau wandern die Plätze
  b.beiUmbau(() => {
    if (phase === "weg") return;
    if (phase === "lauf") return zeigeAlles(tafel.vorn()); // Der Lauf geht in der neuen Halle an derselben Stelle weiter
    b.stelle(phase === "bauen" ? anlage : anlagen[nr], true);
    b.kasse(summe() / lage.ziel, true);
    zeigeAlles();
    letztes?.();
  });

  const spiel = {
    starte(l, o = {}) {
      lauf++;
      einfNr++;
      w.stopp();
      probe = null;
      einfuehrung = false;
      r.karteZu();
      level = l;
      ort = o;
      versuche = 0;
      beginne(l.zufall ? neueSaat() : 1);
      if (o.erklaeren) void erklaere();
      else if (l.neu) {
        const schon = r.lies().neu ?? [];
        if (!schon.includes(l.id)) (r.merke({ neu: [...schon, l.id] }), void r.karte(l.neu, { knopf: "Alles klar" }));
      }
    },
    beende() {
      lauf++;
      phase = "weg";
      ab();
    },
    // nur für Prüfungen im Browser
    probe: {
      stand: () => ({ level: level?.id, phase, nr, anlage: { ...anlage }, ergebnisse: [...ergebnisse], summe: summe(), ziel: lage.ziel, versuche, frachtNr, uebrig, erneut,
        saat, hand, merkK, vorn: tafel.vorn() }),
      raffer: (x) => w.raffer(x),
      lage: () => lage,
      saat: (s) => beginne(s),
      tippe,
      bestes: () => bestes(tag()).anlage,
      ort: (art, p) => b.orte[art](p),
      baue: (an) => {
        for (const p of ["", "b", "s"]) if (istHund(an[p])) stellHin(p, an[p]);
        for (const p of ["b", "s"]) if (!istHund(an[p]) && istHund(anlage[p])) schickWeg(p);
        for (const p of enden(anlage)) if (anlage[p] !== (an[p] ?? "zu")) tippeEnde(p);
      },
      start,
      zeichnet: () => ({ ...w.renderer.info.render, ...w.renderer.info.memory }),
      async loese() {
        for (let i = 0; i < 9; i++) {
          if (phase === "tag") naechsterTag();
          spiel.probe.baue(bestes(tag()).anlage);
          await start();
          if (phase === "ende") return;
        }
      },
    },
  };
  return spiel;
}
