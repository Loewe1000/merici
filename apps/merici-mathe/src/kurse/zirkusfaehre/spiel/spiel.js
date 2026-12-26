// Ablauf und Bedienung: Kisten auf die Rampen, einsteigen lassen, Glocke läuten.
import { neueSaat } from "../../spielwerk/zufall.js";
import { KAPITEL } from "./level.js";
import {
  EINHEIT,
  PLAETZE,
  anBord,
  baueLage,
  beginn,
  besteFahrt,
  einsteigen,
  festgefahren,
  grenze,
  grenzeDanach,
  knappsterZug,
  lagebild,
  letzteGelegenheit,
  naechsteGrenze,
  verboten,
  zuege,
} from "./regeln.js";
import { baueSkala } from "./skala.js";
import { mit, rechnungHtml, schoen } from "./text.js";
import { tipp } from "./tipps.js";

const GLOCKE =
  '<svg viewBox="0 0 24 24" aria-hidden="true">' +
  '<path d="M12 3a1.6 1.6 0 0 0-1.6 1.7C7.7 5.4 6.5 7.8 6.5 11v4L4.6 17.4V18.4h14.8V17.4L17.5 15v-4c0-3.2-1.2-5.6-3.9-6.3' +
  'A1.6 1.6 0 0 0 12 3zM9.8 19.6a2.2 2.2 0 0 0 4.4 0z"/></svg>';
const SEITEN = ["links", "rechts"];
const FEST = '<span class="fest">Von den Kisten am Steg passt keine mehr.</span>';
const tiere = (n) => (n === 1 ? "1 Tier" : `${n} Tiere`);

export function baueSpiel(r, b, w) {
  r.$("feld").innerHTML = `<div id="waage"><p id="erlaubt"></p><div id="skala"></div></div>
    <div id="tasten"><button id="los" class="haupt" type="button">Einsteigen</button
      ><button id="ablegen" class="taste" type="button">${GLOCKE}Ablegen</button></div>`;
  const skala = baueSkala(r.$("skala")),
    los = r.$("los"),
    ablegen = r.$("ablegen"),
    neu = document.createElement("button"); // hinter dem Fragezeichen
  Object.assign(neu, { type: "button", id: "neu", textContent: "Neu beginnen" });
  r.$("auswahl").append(neu);
  let level = null,
    ort = {},
    saat = 0,
    lage = null,
    st = null,
    rampe = { links: null, rechts: null }, // Platz am Steg, von dem die Kiste kommt
    gewaehlt = null,
    phase = "weg", // warten, laeuft, ende
    lauf = 0,
    trotzdem = false, // zweites Tippen auf Ablegen, obwohl das Ziel fehlt
    versuche = 0,
    probelauf = false, // Übungsschlange der Einführung
    letzte = null,
    verlauf = [], // alle Stände der Fahrt
    fest = false, // Ziel fehlt noch und jeder Zug kippt
    gemerkt = null, // eigene Fahrt, solange die Erklärung läuft
    zug = null; // Finger auf einer Kiste

  const klein = () => EINHEIT[lage.einheit].klein,
    nochDa = (m) => m === lauf;

  // ---- Anzeige
  function zeigePult() {
    const n = anBord(st),
      gesetzt = SEITEN.filter((s) => rampe[s] !== null).length,
      voll = gesetzt > 0,
      genug = n >= lage.ziel;
    if (phase === "warten") {
      // Es gilt immer die Grenze nach dem Einsteigen
      const l = lagebild(lage, st),
        d = grenzeDanach(lage, st, gesetzt),
        nachher = naechsteGrenze(lage, d.n);
      skala.setze({ grenze: d.wert, jetzt: l.grenze, einheit: klein(), zahlen: lage.skala === "zahlen", wert: l.r - l.l });
      const text =
        `Erlaubt${d.sinkt ? ` mit ${d.n} Tieren` : ""}: ${d.sinkt ? "" : "bis "}<b>${mit(d.wert, klein())}</b>` +
        (nachher ? `, ab ${nachher.ab} Tieren ${mit(nachher.wert, klein())}` : "");
      if (r.$("erlaubt").innerHTML !== text) r.$("erlaubt").innerHTML = text;
      fest = !probelauf && festgefahren(lage, st);
    }
    r.zaehler(genug ? `${n} Tiere<span class="lang">, Ziel ${lage.ziel}</span>` : `${n} von ${lage.ziel}<span class="lang"> Tieren</span>`);
    const frei = phase === "warten";
    los.disabled = !frei || !voll || (probelauf && n < 2 && (rampe.links === null || rampe.rechts === null));
    ablegen.disabled = !frei || !n || probelauf;
    const dran = (genug || fest) && !voll;
    los.className = dran ? "taste" : "haupt";
    ablegen.className = dran ? "haupt" : "taste";
    const inhalt = fest ? "Weiter" : `${GLOCKE}Ablegen`;
    if (ablegen.dataset.fest !== String(fest)) [ablegen.innerHTML, ablegen.dataset.fest] = [inhalt, String(fest)];
  }
  /** Wer ist wo? Kisten ohne Bewegung hinstellen */
  function stelleAuf() {
    b.baue(lage.einheit === "kg");
    SEITEN.forEach((s) => st[s].forEach((nr, i) => b.neu(nr, lage.kisten[nr], { art: "bord", s, i }, true)));
    st.steg.forEach((nr, p) => nr !== null && b.neu(nr, lage.kisten[nr], { art: "steg", p }, true));
    if (st.naechste < lage.kisten.length) b.neu(st.naechste, lage.kisten[st.naechste], { art: "schlange" }, true);
    zeigeLage();
  }
  function zeigeLage() {
    const l = lagebild(lage, st);
    b.neige(Math.max(-1.2, Math.min(1.2, (l.r - l.l) / l.grenze)));
    b.wellen(1 - l.grenze / lage.grenzen[0][1]);
    const eng = l.unterschied > 0.75 * l.grenze;
    b.stimmung(eng ? "bang" : "ruhig");
  }
  function waehle(nr) {
    gewaehlt = nr;
    b.waehle(nr);
    zeigePfeile();
  }
  /** Pfeile auf den Rampen. Solange ein Tipp offen ist, der die gewählte Kiste meint, nur auf seine Seiten */
  function zeigePfeile() {
    const { z, seiten } = gemeint ?? {},
      p = platzVon(gewaehlt);
    let auf = gewaehlt === null ? (seiten ?? []) : SEITEN;
    if (z && gewaehlt !== null && SEITEN.some((s) => z[s] === p)) auf = SEITEN.filter((s) => z[s] === p);
    b.zeigeRampen(Object.fromEntries(auf.map((s) => [s, true])));
  }

  /** Tipp zum jetzigen Stand (tipps.js). Solange die Karte offen ist, zeigen Pfeile auf die gemeinten Seiten */
  let gemeint = null;
  const stufe = (nummer) => ({
    text() {
      gemeint = null;
      if (probelauf) return "Spiele erst deine Fahrt weiter und öffne den Tipp dann noch einmal.";
      if (phase === "laeuft") return "Warte, bis alle an ihrem Platz sind, und öffne den Tipp dann noch einmal.";
      if (phase !== "warten") return "Diese Fahrt ist vorbei. Beginne neu und öffne den Tipp dann noch einmal.";
      gemeint = tipp(lage, st, nummer, verlauf, fest);
      const z = gemeint.z;
      if (z && SEITEN.every((s) => (z[s] ?? null) === rampe[s])) gemeint = { knopf: "los", text: "Dein Zug auf den Rampen passt und führt weiter. Lass einsteigen." };
      zeigePfeile();
      return gemeint.text;
    },
    ziel() {
      if (!gemeint) return null;
      if (gemeint.knopf) return r.$(gemeint.knopf);
      const f = (gemeint.kisten ?? []).map((nr) => b.flaeche(nr)).filter(Boolean);
      if (!f.length) return null;
      const x = Math.min(...f.map((q) => q.x)),
        y = Math.min(...f.map((q) => q.y));
      return { x, y, b: Math.max(...f.map((q) => q.x + q.b)) - x, h: Math.max(...f.map((q) => q.y + q.h)) - y };
    },
    zu() {
      gemeint = null;
      zeigePfeile();
    },
  });
  // Stufe 1 gilt für das ganze Level. Nach jedem Zug beginnt der Tipp deshalb wieder beim Blick auf die Lage
  let gelesen = false, // Stufe 1 dieses Levels
    vonVorn = true;
  function neueTipps() {
    vonVorn = true;
    r.hilfe({}); // der Rahmen vergisst damit, wie weit die Stufen schon offen waren
    r.hilfe({ tipp: [schoenerTipp(level.tipp), stufe(2), stufe(3)], erklaerung: () => void erklaere() });
  }
  r.hoer(r.$("tipp"), "click", () => {
    if (vonVorn && gelesen) r.$("skip").click();
    vonVorn = false;
    gelesen = true;
  });

  // ---- Züge
  const platzVon = (nr) => st.steg.indexOf(nr);
  const beweglich = () => st.steg.filter((n) => n !== null);
  function aufRampe(nr, s) {
    if (st[s].length >= PLAETZE) {
      r.satz(`${s === "links" ? "Links" : "Rechts"} sind alle ${PLAETZE} Plätze besetzt.`, true);
      return zurueck(nr);
    }
    const p = platzVon(nr),
      alt = rampe[s],
      andere = s === "links" ? "rechts" : "links";
    if (alt !== null && alt !== p) void b.setze(st.steg[alt], { art: "steg", p: alt });
    if (rampe[andere] === p) rampe[andere] = null;
    rampe[s] = p;
    waehle(null);
    trotzdem = false;
    void b.setze(nr, { art: "rampe", s }).then(() => r.klang.klack());
    zeigePult();
  }
  function zurueck(nr) {
    const p = platzVon(nr);
    for (const s of SEITEN) if (rampe[s] === p) rampe[s] = null;
    waehle(null);
    void b.setze(nr, { art: "steg", p });
    zeigePult();
  }

  async function steigEin() {
    if (phase !== "warten" || los.disabled) return;
    const z = { ...rampe };
    if (verboten(lage, st, z)) return;
    if (gemeint) r.karteZu(); // der Tipp galt für den Stand davor
    const m = lauf,
      davor = st,
      e = einsteigen(lage, st, z);
    phase = "laeuft";
    trotzdem = false;
    waehle(null);
    rampe = { links: null, rechts: null };
    letzte = { davor, zug: z, e };
    zeigePult();
    st = e.stand;
    verlauf.push(st);
    neueTipps();
    r.klang.wusch();
    await Promise.all(
      SEITEN.filter((s) => z[s] !== null).map((s) => b.setze(davor.steg[z[s]], { art: "bord", s, i: st[s].length - 1 }, { dauer: 0.5, bogen: 1.5 })),
    );
    if (!nochDa(m)) return;
    r.klang.wumms();
    if (e.gekippt) return kippt(m);
    zeigeLage();
    phase = "warten";
    zeigePult();
    ruecke(davor);
    const n = anBord(st),
      sank = e.grenze < grenze(lage, anBord(davor));
    r.satz(
      lage.skala === "zahlen" || probelauf
        ? rechnungHtml(e.rechnung, klein())
        : sank
          ? "Die Wellen werden höher. Lies den neuen Unterschied an der Skala ab."
          : "Lies den neuen Unterschied an der Skala ab.",
      true,
    );
    if (fest) r.satz(r.$("satz").innerHTML + FEST, true);
    if (sank) r.klang.rausch({ dauer: 0.9, staerke: 0.14, von: 300, bis: 700, art: "lowpass" });
    if (n >= lage.ziel && anBord(davor) < lage.ziel) r.klang.fang(4);
    if (!beweglich().length) r.satz("Alle Tiere sind an Bord. Du kannst ablegen.", true);
  }
  /** Schlange rückt nach: davor = Stand vor dem Zug */
  function ruecke(davor) {
    st.steg.forEach((nr, p) => {
      if (nr === null || nr === davor.steg[p]) return;
      if (b.kisten.has(nr)) void b.setze(nr, { art: "steg", p }, { dauer: 0.45, huepfer: 2 });
      else void b.neu(nr, lage.kisten[nr], { art: "steg", p }, false);
    });
    if (st.naechste < lage.kisten.length && !b.kisten.has(st.naechste)) void b.neu(st.naechste, lage.kisten[st.naechste], { art: "schlange" }, false);
  }

  async function kippt(m) {
    const l = letzte.e;
    skala.setze({ grenze: l.grenze, jetzt: l.grenze, wert: l.r - l.l });
    r.satz("Zu viel Unterschied. Die Fähre kippt.", true);
    await b.kippe(
      l.schwerer,
      () => nochDa(m),
      umgerechnet,
    );
    if (!nochDa(m)) return;
    versuche++;
    r.melde.versuch?.();
    phase = "ende";
    const passte = zuege(lage, letzte.davor).some((z) => !einsteigen(lage, letzte.davor, z).gekippt),
      hatte = anBord(letzte.davor);
    r.ende({
      titel: "Gekippt",
      text: `<p>${rechnungHtml(l.rechnung, klein())}</p><p>Erlaubt waren ${mit(l.grenze, klein())} Unterschied. ${
        passte
          ? "Ein anderer Zug hätte gepasst."
          : hatte >= lage.ziel
            ? "Hier passte kein Zug mehr, also besser vorher ablegen."
            : `Hier passte kein Zug mehr. ${gelegenheit()}`
      }</p>`,
      knoepfe: [{ text: "Noch einmal", haupt: true, tu: () => nochmal() }],
    });
  }

  /** Schild mit der Masse in der kleinen Einheit, darüber der Zettel */
  function umgerechnet(nr) {
    const k = lage.kisten[nr],
      gleich = k.text === `${k.m} ${klein()}`;
    b.beschrifte(nr, mit(k.m, klein()), gleich ? "" : schoen(k.text));
  }
  function gelegenheit() {
    const n = letzteGelegenheit(lage, verlauf);
    return n ? `Mit ${n} ${n === 1 ? "Tier" : "Tieren"} an Bord war das Ziel noch zu schaffen.` : "Schon der erste Zug führte in die Sackgasse.";
  }
  /** Kein Zug passt mehr und das Ziel fehlt: Grund mit Zahlen, ohne Überfahrt */
  function gibAuf() {
    const e = knappsterZug(lage, st);
    phase = "ende";
    waehle(null);
    for (const s of SEITEN) if (rampe[s] !== null) void b.setze(st.steg[rampe[s]], { art: "steg", p: rampe[s] });
    beweglich().forEach(umgerechnet);
    versuche++;
    r.melde.versuch?.();
    r.ende({
      titel: "Festgefahren",
      text: `<p>${rechnungHtml(e.rechnung, klein())}</p><p>Selbst der beste Zug kippt hier, erlaubt sind mit ${anBord(e.stand)} Tieren nur ${mit(
        e.grenze,
        klein(),
      )}. ${gelegenheit()}</p>`,
      knoepfe: [{ text: "Noch einmal", haupt: true, tu: () => nochmal() }],
    });
  }

  async function legAb() {
    if (phase !== "warten" || ablegen.disabled) return;
    if (fest) return gibAuf();
    const n = anBord(st),
      genug = n >= lage.ziel;
    if (!genug && !trotzdem && beweglich().length) {
      trotzdem = true;
      const da = `Erst ${n} von ${lage.ziel} Tieren ${n === 1 ? "ist" : "sind"} an Bord, und es passt noch etwas.`;
      r.satz(`${da} Tippe noch einmal, um trotzdem abzulegen.`, true);
      return;
    }
    if (gemeint) r.karteZu();
    const m = lauf;
    phase = "laeuft";
    for (const s of SEITEN) if (rampe[s] !== null) void b.setze(st.steg[rampe[s]], { art: "steg", p: rampe[s] });
    rampe = { links: null, rechts: null };
    waehle(null);
    zeigePult();
    r.satz(genug ? "Leinen los." : `Leinen los, mit ${tiere(n)}.`, true);
    await b.glockeLaeuten();
    if (!nochDa(m)) return;
    await b.fahre(() => nochDa(m), genug);
    if (!nochDa(m)) return;
    phase = "ende";
    const best = bestwert(),
      rekord = r.lies()[level.id] ?? 0;
    if (n > rekord) r.merke({ [level.id]: n });
    if (!genug) {
      versuche++;
      r.melde.versuch?.();
      r.ende({
        titel: `${tiere(n)} ${n === 1 ? "ist" : "sind"} drüben`,
        text: `<p>${lage.ziel} sollten es werden. Mit dieser Schlange sind bis zu ${best} möglich.</p>`,
        knoepfe: [{ text: "Noch einmal", haupt: true, tu: () => nochmal() }],
      });
      return;
    }
    r.melde.geschafft?.();
    const mehr = n >= best ? "Mehr geht mit dieser Schlange nicht." : `Bestwert dieser Schlange: ${best} Tiere.`,
      merk = level.zufall && n >= 8 ? (n > rekord ? ` Das ist dein neuer Rekord.` : ` Dein Rekord: ${rekord} Tiere.`) : "";
    r.ende({
      titel: `${tiere(n)} sind heil drüben`,
      text: `<p>${mehr}${merk}</p>`,
      knoepfe: level.zufall
        ? [
            { text: "Noch einmal", tu: () => nochmal() },
            { text: "Neue Lage", haupt: true, tu: () => beginne(neueSaat()) },
          ]
        : [
            { text: "Noch einmal", tu: () => nochmal() },
            { text: ort.letztes ? "Zur Übersicht" : "Weiter", haupt: true, tu: () => r.melde.weiter?.() },
          ],
    });
  }
  let best = null;
  const bestwert = () => (best ??= besteFahrt(lage).n);

  // ---- Partie
  function beginne(andere) {
    saat = andere;
    lage = baueLage(level, saat);
    best = null;
    probelauf = false;
    gemerkt = null;
    r.$("blatt").classList.remove("karte-unten");
    leg(beginn(lage));
    r.satz(level.text);
    r.titel(level.name, ort.nummer);
  }
  function leg(stand, bisher = [stand]) {
    lauf++;
    if (!r.fuehrt()) r.karteZu(); // ein offener Tipp galt für die Fahrt davor
    neueTipps();
    st = stand;
    verlauf = bisher;
    rampe = { links: null, rechts: null };
    gewaehlt = null;
    trotzdem = false;
    letzte = null;
    zug = null;
    phase = "warten";
    r.ende(null);
    stelleAuf();
    b.zeigeRampen({});
    zeigePult();
  }
  function nochmal() {
    leg(beginn(lage));
    r.satz(level.text);
  }
  /** Erklärung oder Tipp schließen. Eine laufende Erklärung merkt an der Laufnummer, dass sie vorbei ist. */
  function karteZu() {
    lauf++;
    r.karteZu();
  }

  // ---- Einführung: immer mit der ersten Schlange
  async function erklaere() {
    const eigen = level.id === KAPITEL[0].level[0].id;
    // Läuft schon eine Erklärung, bleibt die Fahrt von davor gemerkt
    if (!probelauf && phase !== "ende" && !st.gekippt && (!eigen || anBord(st))) gemerkt = { lage, st, best, verlauf };
    lage = baueLage(KAPITEL[0].level[0]);
    leg(beginn(lage));
    probelauf = true;
    zeigePult();
    r.satz(KAPITEL[0].level[0].text);
    const m = lauf,
      kommt = (p) => () => b.flaeche(st.steg[p] ?? -1),
      auf = (n) => SEITEN.filter((s) => rampe[s] !== null).length >= n || anBord(st) > 0;
    const unten = (an) => () => r.$("blatt").classList.toggle("karte-unten", an); // am Handy liegt die Karte auf der Skala statt auf der Fähre
    await r.fuehre([
      {
        text: "Diese Tiere wollen über den Fluss zum Zirkus. Auf jeder Kiste steht, wie viel sie wiegt.",
        ziel: kommt(0),
        weiter: "Weiter",
        start: unten(true),
      },
      {
        text: `Höchstens ${mit(400, "kg")} Unterschied sind erlaubt, ${mit(800, "kg")} allein sind zu viel. ` +
          `Tippe auf das Kamel, dann auf eine Seite.`,
        ziel: () => (gewaehlt === null ? b.flaeche(0) : b.rampenFlaeche("links")),
        fertig: () => auf(1),
      },
      {
        text: "Setze das Zebra auf die andere Seite. So steigen beide zugleich ein. Ziehen geht auch.",
        ziel: () =>
          gewaehlt === null
            ? b.flaeche(st.steg[rampe.links === 0 || rampe.rechts === 0 ? 1 : 0])
            : b.rampenFlaeche(rampe.links === null ? "links" : "rechts"),
        fertig: () => auf(2),
      },
      {
        text: `Der Unterschied ist dann<br>` +
          `${rechnungHtml({ plus: [{ text: "800 kg", m: 800 }], minus: [{ text: "600 kg", m: 600 }], unterschied: 200 }, "kg")}` +
          `<br>Tippe auf „Einsteigen“.`,
        ziel: () => los,
        fertig: () => anBord(st) >= 2 && phase === "warten",
      },
      {
        text: `Der Zeiger zeigt den Unterschied. Eine Kiste darf auch allein einsteigen oder stehen bleiben. ` +
          `Ab ${lage.ziel} Tieren kannst du ablegen.`,
        ziel: () => r.$("waage"),
        weiter: "Los geht es",
        start: unten(false),
      },
    ]);
    if (!nochDa(m)) return;
    unten(false)();
    probelauf = false;
    if (gemerkt) {
      const g = gemerkt;
      gemerkt = null;
      ({ lage, best } = g);
      leg(g.st, g.verlauf);
      r.satz(level.text + (fest ? FEST : ""));
      return;
    }
    if (!eigen) return beginne(saat);
    best = null;
    zeigePult();
    if (!anBord(st)) r.satz(level.text);
  }

  // ---- Finger
  const bild = r.$("bild");
  r.hoer(bild, "pointerdown", (e) => {
    if (phase !== "warten" || zug) return;
    const nr = b.kisteUnter(e, beweglich());
    if (nr === null && gewaehlt === null && b.kisteUnter(e, [st.naechste]) !== null)
      return r.satz("Diese Kiste ist erst an der Reihe, wenn vorne ein Platz frei wird.", true);
    zug = { id: e.pointerId, nr, x: e.clientX, y: e.clientY, zieht: false };
    bild.setPointerCapture?.(e.pointerId);
  });
  r.hoer(bild, "pointermove", (e) => {
    if (!zug || zug.id !== e.pointerId || zug.nr === null || phase !== "warten") return;
    if (!zug.zieht) {
      if (Math.hypot(e.clientX - zug.x, e.clientY - zug.y) < 9) return;
      zug.zieht = true;
      zug.ebene = b.trageEbene(zug.nr);
      waehle(zug.nr);
      b.waehle(null);
    }
    const p = w.strahl(e).ray.intersectPlane(zug.ebene, new w.THREE.Vector3());
    if (p) b.trage(zug.nr, p);
  });
  const rampeHinter = (e, nr) => {
    const q = bild.getBoundingClientRect(),
      x = e.clientX - q.left,
      y = e.clientY - q.top;
    if (gewaehlt === nr && y < b.flaeche(nr).y) return b.seiteUnter(e);
    return SEITEN.find((s) => ((f) => x > f.x && x < f.x + f.b && y > f.y && y < f.y + f.h)(b.rampenFlaeche(s))) ?? null;
  };
  const ende = (e, abbruch) => {
    if (!zug || zug.id !== e.pointerId) return;
    const z = zug;
    zug = null;
    if (phase !== "warten") return;
    if (z.zieht) {
      const s = abbruch ? null : b.seiteUnter(e);
      return s ? aufRampe(z.nr, s) : zurueck(z.nr);
    }
    if (abbruch) return;
    if (z.nr !== null) {
      // Köpfe am Steg ragen vor die Rampen: Ist schon eine Kiste gewählt, ist dort die Rampe gemeint
      const s = gewaehlt !== null && !SEITEN.some((x) => rampe[x] === platzVon(z.nr)) ? rampeHinter(e, z.nr) : null;
      if (s) return aufRampe(gewaehlt, s);
      r.klang.tipp();
      if (SEITEN.some((s) => rampe[s] === platzVon(z.nr))) return zurueck(z.nr);
      return waehle(gewaehlt === z.nr ? null : z.nr);
    }
    if (gewaehlt === null && b.glockeUnter(e)) return void legAb();
    const s = b.seiteUnter(e);
    if (!s) return waehle(null);
    if (gewaehlt !== null) return aufRampe(gewaehlt, s);
  };
  r.hoer(bild, "pointerup", (e) => ende(e, false));
  r.hoer(bild, "pointercancel", (e) => ende(e, true));
  r.hoer(los, "click", () => void steigEin());
  r.hoer(ablegen, "click", () => void legAb());
  r.hoer(neu, "click", () => {
    r.$("hilfe").click(); // klappt die Auswahl zu
    karteZu();
    if (anBord(st) && phase === "warten" && !probelauf) r.melde.versuch?.();
    beginne(saat);
  });
  r.beiMass(() => skala.miss());

  const spiel = {
    starte(l, o = {}) {
      karteZu();
      level = l;
      ort = o;
      versuche = 0;
      gelesen = false;
      beginne(l.zufall ? neueSaat() : 1);
      if (o.erklaeren) void erklaere();
    },
    beende() {
      lauf++;
      phase = "weg";
      b.beende();
    },
    // Nur für Prüfungen im Browser
    probe: {
      stand: () => ({
        level: level?.id,
        phase,
        an: anBord(st),
        ziel: lage.ziel,
        links: [...st.links],
        rechts: [...st.rechts],
        steg: [...st.steg],
        rampe: { ...rampe },
        naechste: st.naechste,
        unterschied: lagebild(lage, st).unterschied,
        gewaehlt,
        versuche,
        probelauf,
        saat,
        einheit: lage.einheit,
        gekippt: st.gekippt,
        fest,
      }),
      raffer: (x) => w.raffer(x),
      zeichnet: () => ({ ...w.renderer.info.render, ...w.renderer.info.memory }),
      kisten: () => lage.kisten,
      flaeche: (nr) => b.flaeche(nr),
      rampe: (s) => b.rampenFlaeche(s),
      saat: (s) => beginne(s),
      /** einen Zug legen: { links: Platz, rechts: Platz } */
      lege(z) {
        for (const s of SEITEN) if (z[s] != null) aufRampe(st.steg[z[s]], s);
      },
      steigEin,
      legAb,
      /** kippt mit dem nächsten Zug, der zu viel ist */
      async kippe() {
        const z = zuege(lage, st)
          .map((x) => ({ x, u: einsteigen(lage, st, x) }))
          .filter((x) => x.u.gekippt)
          .sort((p, q) => q.u.unterschied - p.u.unterschied)[0];
        spiel.probe.lege(z.x);
        await steigEin();
      },
      /** fährt sich fest: der längste Weg in eine Sackgasse */
      async fahreFest() {
        const suche = (x) =>
          festgefahren(lage, x)
            ? []
            : anBord(x) >= lage.ziel
              ? null
              : zuege(lage, x).reduce((lang, z) => {
                  const e = einsteigen(lage, x, z),
                    w = e.gekippt ? null : suche(e.stand);
                  return w && (!lang || w.length >= lang.length) ? [z, ...w] : lang;
                }, null);
        await spiel.probe.spiele(suche(st) ?? []);
      },
      async spiele(folge, bis = 99) {
        const m = lauf;
        for (const z of folge) {
          if (anBord(st) >= bis) break;
          spiel.probe.lege(z);
          await w.warte(0.6);
          if (!nochDa(m)) return false;
          await steigEin();
          await w.warte(0.6);
          if (!nochDa(m)) return false;
        }
        return true;
      },
      async loese(bis = lage.ziel) {
        if ((await spiel.probe.spiele(besteFahrt(lage, st).folge, bis)) && bis >= lage.ziel) await legAb();
      },
    },
  };
  return spiel;
}
/** Angaben im Tipp brechen nicht zwischen Zahl und Einheit um */
const schoenerTipp = (t) => t.replace(/\d+(?:,\d+)? k?[gt]\b/g, (x) => schoen(x));
