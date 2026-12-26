// Ablauf und Bedienung der Schleimquadrate
import { KAPITEL } from "./level.js";
import { levellabor, zufallslabor } from "./lage.js";
import { anfang, DRAUSSEN, festgefahren, laenge, loese, nachbarn, offen, PLOPPS, quadrat, schluessel, zug } from "./regeln.js";
import { baueSchilder } from "./schilder.js";
import { sackgasse, tipp as rechneTipp } from "./tipps.js";
import * as W from "./worte.js";
import { formel, zahl } from "../../spielwerk/satz.js";
import { neueSaat } from "../../spielwerk/zufall.js";

const ERSTES = KAPITEL[0].level[0],
  VERRATEN = 2; // so viele Züge nennt der Tipp je Partie höchstens

export function baueSpiel(r, s) {
  const { $, klang, melde } = r;
  $("feld").innerHTML = `
    <div id="tafel">
      <div id="skizze" hidden></div>
      <div id="zettel"><span class="leise">Merkzettel</span><div id="notizen"></div></div>
    </div>
    <div id="tasten">
      <button type="button" class="taste" id="zurueckzug">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6L4 11l5 5M4.5 11H14a5.5 5.5 0 0 1 0 11h-3"/></svg>Rückgängig</button>
      <button type="button" class="taste" id="neu">Neu beginnen</button>
    </div>`;

  let L = ERSTES,
    ort = {},
    lab = null,
    N = 0, // höchste Zugzahl
    saat = 1,
    satz = 0, // Nummer des Zahlensatzes in festen Leveln
    st = null,
    verlauf = [], // [{ e, vor (Stand davor) }]
    plopps = 0,
    verraten = [], // Stände, zu denen Stufe 3 schon einen Zug genannt hat
    notizen = [], // gerechnete Quadrate, jüngste zuerst
    phase = "leer", // plan | zug | ende
    nr = 0, // Laufnummer: ältere Abläufe hören auf
    fertig = null, // beendet den laufenden Zug ohne Bewegung (Drehen des Geräts)
    gewaehlt = null,
    warten = [], // Tipper während einer Bewegung
    letzter = { k: null, zeit: -1e9 },
    griff = null, // Finger auf einem Schleim: { k, x, y, war (war schon gewählt) }
    darf = null, // Einführung: darf(von, nach) mit nach = null beim Auswählen
    geparkt = null,
    gemeldet = false,
    hinweis = null;

  const schilder = baueSchilder(r, s);
  s.beiDrehung(() => {
    if (phase === "leer") return;
    nr++;
    s.w.stopp();
    s.ruhe();
    s.baue(lab, st, saat);
    schilder.baue(lab, st);
    s.robo().wach(phase === "ende" && !st.raus ? 3 : Math.min(2, plopps));
    const f = fertig;
    fertig = null;
    f?.();
    waehle(null);
  });

  // Die Karte liegt unten über dem Bedienfeld, am Handy quer rechts: Das Labor bleibt frei
  const quer = matchMedia("(orientation: landscape) and (max-height: 500px)");
  r.karteOrt(() => {
    const k = $("karte"),
      q = $("pult").getBoundingClientRect(),
      o = $("blatt").getBoundingClientRect();
    k.style.minHeight = q.height + "px";
    k.style.width = q.width + "px";
    return { x: q.left - o.left, y: quer.matches ? q.top - o.top : q.bottom - o.top - k.offsetHeight, b: q.width };
  });

  // ---------- Anzeige ----------
  const mitWeiten = (l) => ({
    ...l,
    spalten: l.spalten.map((x) => ({ ...x, weite: laenge(x.breite) })),
    aus: { ...l.aus, weite: laenge(l.aus.breite) },
    platten: l.platten.map((p) => ({ ...p, weite: laenge(p.seite) })),
  });
  const sage = (html) => r.satz(html, true);
  const aufgabe = () => r.satz(W.ziel(N, lab));
  function zeige() {
    if (!lab) return;
    const punkte = Array.from({ length: PLOPPS }, (_, i) => `<i class="${i < plopps ? "an" : ""}"></i>`).join("");
    r.zaehler(
      `<span class="zug"><small>Züge</small>${verlauf.length}/${N}</span>` +
        `<span class="plopps" role="img" aria-label="${plopps} von ${PLOPPS} Plopps"><small>Plopps</small><span>${punkte}</span></span>`,
    );
    const ruhig = phase === "plan" && !darf;
    $("zurueckzug").disabled = !ruhig || !verlauf.length;
    $("neu").disabled = !ruhig || !verlauf.length;
  }
  function merkzettel(b) {
    const t = W.quadratText(b);
    notizen = [t, ...notizen.filter((x) => x !== t)].slice(0, 6);
    zeigeNotizen();
  }
  function zeigeNotizen() {
    $("zettel").hidden = !notizen.length;
    $("notizen").innerHTML = notizen.map((t) => `<span>${t}</span>`).join("");
  }
  /** Quadrat plus Quadrat gleich Quadrat, maßstäblich */
  function skizziere(a, b, c) {
    $("tafel").classList.toggle("mitskizze", !!a);
    $("skizze").hidden = !a;
    if (!a) return;
    const q = (f) => {
      const l = Math.sqrt(f) * 0.36;
      return `<span class="q" style="width:${l}rem;height:${l}rem">${formel(zahl(f))}</span>`;
    };
    $("skizze").innerHTML = `${q(a)}<b class="mathe">+</b>${q(b)}<b class="mathe">=</b>${q(c)}`;
  }
  const nach = (k) => nachbarn(lab, k).map((n) => n.nach);
  function waehle(k) {
    gewaehlt = k;
    schilder.waehle(k, k === null ? 0 : st.f[k]);
    s.waehle(k);
    s.winke(k === null ? [] : nach(k).filter((n) => !darf || darf(k, n)));
  }

  // ---------- Eingabe ----------
  r.hoer($("bild"), "pointerdown", (ev) => {
    if (!ev.isPrimary || !lab) return;
    const k = s.kammerBei(ev);
    if (phase === "zug") {
      if (ev.timeStamp - letzter.zeit > 380 || k !== letzter.k) warten = [...warten, k].slice(-2);
      letzter = { k, zeit: ev.timeStamp };
      return;
    }
    const doppelt = k === letzter.k && ev.timeStamp - letzter.zeit < 380;
    letzter = { k, zeit: ev.timeStamp };
    if (doppelt || phase !== "plan") return;
    const war = gewaehlt === k && k !== null;
    if (!war) tippe(k);
    griff = null;
    if (gewaehlt === k && k !== null) {
      griff = { k, x: ev.clientX, y: ev.clientY, war };
      try {
        $("bild").setPointerCapture(ev.pointerId);
      } catch {
        /* nachgebaute Zeiger der Prüfungen haben keine Nummer */
      }
    }
  });
  const weit = () => Math.max(30, s.massstab() * 3.4);
  r.hoer($("bild"), "pointermove", (ev) => {
    if (!griff || phase !== "plan") return;
    const f = Math.max(24, weit()) * 5,
      g = (x) => Math.max(-0.3, Math.min(0.3, x / f));
    s.neige(griff.k, g(ev.clientX - griff.x), g(ev.clientY - griff.y));
  });
  const loslassen = (ev) => {
    if (!griff) return;
    const g = griff;
    griff = null;
    if (phase !== "plan") return;
    s.neige(g.k, 0, 0);
    if (ev.type === "pointercancel") return;
    const dx = ev.clientX - g.x,
      dy = ev.clientY - g.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > weit()) {
      const z = s.daneben(g.k, dx, dy, nach(g.k));
      if (z === null) return void (klang.schade(), sage("In diese Richtung ist eine Wand."));
      return void ziehe(g.k, z);
    }
    if (g.war) (waehle(null), aufgabe());
  };
  r.hoer($("bild"), "pointerup", loslassen);
  r.hoer($("bild"), "pointercancel", loslassen);

  function tippe(k) {
    if (phase !== "plan") return;
    if (k === null) {
      if (gewaehlt !== null) (waehle(null), aufgabe());
      return;
    }
    if (gewaehlt !== null && nach(gewaehlt).includes(k)) return void ziehe(gewaehlt, k);
    if (k >= 0 && st.f[k]) {
      if (darf && !darf(k, null)) return;
      klang.ton(300, { dauer: 0.12, staerke: 0.1, bis: 380 });
      waehle(k);
      return void r.satz(W.gewaehlt(st.f[k]));
    }
    if (darf) return;
    sage(gewaehlt === null ? "Tippe zuerst auf einen Schleim." : "Dorthin führt von hier kein Spalt.");
  }

  // ---------- Züge ----------
  /** Zug mit den Regeln, dazu die Farben: Der größere behält seine */
  function rechne(von, ziel) {
    const e = zug(lab, st, von, ziel);
    if (e.art !== "zug") return e;
    const farbe = [...st.farbe],
      wo = ziel < 0 ? lab.ort.length : ziel;
    if (!e.dazu || e.a > e.dazu) farbe[wo] = st.farbe[von];
    e.st.farbe = farbe;
    return e;
  }
  async function ziehe(von, ziel) {
    if (phase !== "plan" || (darf && !darf(von, ziel))) return;
    const e = rechne(von, ziel);
    if (e.art === "nichts") return;
    if (!r.fuehrt()) r.karteZu(); // ein offener Tipp gilt nur bis zum Zug
    skizziere(null);
    if (e.art === "zu") {
      klang.schade();
      return sage(W.torZu(lab, st));
    }
    if (verlauf.length >= N) {
      klang.schade();
      return sage(amEnde());
    }
    const meine = ++nr;
    waehle(null);
    phase = "zug";
    const vor = st;
    if (e.art === "steckt") {
      const geuebt = !!darf;
      if (!geuebt) plopps++;
      fertig = () => nachPlopp(e, geuebt);
      zeige();
      schilder.spalt(e.nr, "eng");
      r.satz(`${W.mitCm(W.seite(e.a))} steckt in ${W.mitCm(W.breite(e.breite))}.`, true);
      if (!geuebt) behalte();
      await s.stecke(von, ziel, laenge(e.breite), plopps > 1 ? 0.4 : 0.6);
      if (meine !== nr) return;
      return zuEnde();
    }
    st = e.st;
    verlauf.push({ e, vor });
    zeige();
    fertig = () => nachZug(e, vor);
    schilder.spalt(e.nr, "weg");
    if (ziel < 0) await s.hinaus(von);
    else if (e.dazu) {
      await s.verschmelze(von, ziel, e.a + e.dazu, () => (schilder.ohneZahl(von), schilder.ohneZahl(ziel)));
      if (meine !== nr) return;
      schilder.zahl(ziel, e.a + e.dazu);
    } else await s.bewege(von, ziel);
    if (meine !== nr) return;
    if (!e.dazu) schilder.zieh(von, ziel);
    schilder.spalt(-1, "");
    if (e.geraet !== null && ziel >= 0) {
      await s[lab.geraete[e.geraet].art === "pumpe" ? "pumpe" : "schneide"](e.geraet, ziel, e.danach);
      if (meine !== nr) return;
      schilder.zahl(ziel, e.danach);
    }
    if (e.platte !== null && ziel >= 0) {
      await s.raste(e.platte);
      if (meine !== nr) return;
      if (offen(lab, st)) await s.oeffneTor();
      if (meine !== nr) return;
    }
    zuEnde();
  }
  function zuEnde() {
    const f = fertig;
    fertig = null;
    f?.();
  }
  /** Tipper, die während der Bewegung kamen */
  function weiter() {
    const l = warten;
    warten = [];
    for (const k of l) if (phase === "plan") tippe(k);
  }
  function nachPlopp(e, geuebt) {
    schilder.spalt(-1, "");
    merkzettel(e.breite);
    s.robo().wach(Math.min(PLOPPS, plopps), true);
    if (plopps >= PLOPPS) return void alarm(e);
    phase = "plan";
    const uebrig = PLOPPS - plopps;
    sage(W.steckt(e) + (geuebt ? "" : uebrig === 1 ? " Noch ein Plopp und der Roboter ist wach." : ""));
    zeige();
    weiter();
  }
  function nachZug(e) {
    schilder.spalt(-1, "");
    schilder.stand(st);
    if (e.nach === DRAUSSEN) return gewonnen();
    phase = "plan";
    const q = quadrat(e.breite),
      knapp = e.a > q * 0.82;
    if (knapp) merkzettel(e.breite);
    let text;
    if (e.platte !== null) {
      const p = lab.platten[e.platte].seite,
        uebrig = lab.platten.filter((_, i) => !(st.an & (1 << i))).length;
      merkzettel(p);
      text = W.rastet(e, p, !uebrig, uebrig);
    } else if (e.geraet !== null) text = (lab.geraete[e.geraet].art === "pumpe" ? W.gepumpt : W.geschnitten)(e.a + e.dazu, e.danach);
    else if (e.nurFast !== null) {
      const p = lab.platten[e.nurFast].seite;
      merkzettel(p);
      text = W.zuKlein(e, p);
    } else if (e.dazu) text = W.vereint(e, e.a + e.dazu);
    else text = W.passtDurch(e, knapp);
    if (e.dazu) skizziere(e.a, e.dazu, e.a + e.dazu);
    const sack = sackgasse(lab, st, verlauf);
    // Den Zug, der es verdirbt, darf das Kind selbst bemerken. Danach sagt das Spiel es ihm
    if (sack && (sack.seit > 0 || festgefahren(lab, st))) text = W.sackgasse(sack);
    if (verlauf.length >= N) text = amEnde();
    sage(text);
    zeige();
    tippsVonVorn();
    weiter();
  }
  /** Alle Züge verbraucht: War der Weg nur zu lang oder schon vorher verloren? */
  function amEnde() {
    const sack = sackgasse(lab, st, verlauf);
    return sack ? W.sackgasse(sack) : W.aufgebraucht(N);
  }
  async function nimmZurueck() {
    if (phase !== "plan" || darf || !verlauf.length) return;
    r.karteZu();
    const meine = ++nr,
      { e, vor } = verlauf.pop();
    waehle(null);
    skizziere(null);
    phase = "zug";
    st = vor;
    fertig = () => {
      schilder.stand(st);
      phase = "plan";
      aufgabe();
      zeige();
      tippsVonVorn();
      weiter();
    };
    for (const k of [e.nach, e.von]) schilder.ohneZahl(k);
    zeige();
    await s.zurueck(e, vor);
    if (meine === nr) zuEnde();
  }

  // ---------- Ergebnis ----------
  const anlauf = () => r.lies().anlauf?.[L.id] ?? 0;
  /** Plopps und verratene Züge überstehen das Verlassen des Levels */
  function behalte() {
    if (!L.zufall && !geparkt) r.merke({ offen: { ...r.lies().offen, [L.id]: { satz, plopps, verraten } } });
  }
  /** Partie vorbei: Beim nächsten Mal sind es andere Zahlen */
  function naechsterSatz() {
    if (!L.zufall && satz === anlauf()) r.merke({ anlauf: { ...r.lies().anlauf, [L.id]: satz + 1 } });
  }
  const bestwert = () => loese(lab, start(), {}).length;
  function gewonnen() {
    phase = "ende";
    zeige();
    klang.jubel();
    if (!gemeldet) melde.geschafft?.();
    gemeldet = true;
    naechsterSatz();
    const best = bestwert(),
      n = verlauf.length,
      alt = r.lies().best?.[L.id];
    if (!L.zufall && (!alt || n < alt)) r.merke({ best: { ...r.lies().best, [L.id]: n } });
    const text =
      `Du hast ${W.zuege(n)} gebraucht, der Roboter hat ${W.plopps(plopps)} gehört. ` +
      (n === best ? "Weniger Züge gehen nicht." : `Am kürzesten geht es mit ${W.zuege(best)}.`);
    r.ende({
      titel: "Ein Schleim ist frei",
      text,
      knoepfe: L.zufall
        ? [
            { text: "Noch einmal", tu: () => beginne(true) },
            { text: "Neue Lage", tu: () => beginne(), haupt: true },
          ]
        : [
            { text: "Noch einmal", tu: () => beginne(true) },
            { text: ort.letztes ? "Zur Übersicht" : "Weiter", tu: () => melde.weiter?.(), haupt: true },
          ],
    });
  }
  async function alarm(e) {
    phase = "ende";
    zeige();
    melde.versuch?.();
    naechsterSatz();
    const meine = nr;
    sage(W.steckt(e));
    fertig = () => alarmtafel(e);
    await s.alarm();
    if (meine === nr) zuEnde();
  }
  function alarmtafel(e) {
    r.ende({
      titel: "Der Roboter ist wach",
      text: `Das war der dritte Plopp. ${W.steckt(e)}` + (L.zufall ? "" : " Der Roboter stellt alles zurück und ändert die Zahlen."),
      knoepfe: [{ text: L.zufall ? "Neue Lage" : "Noch einmal", tu: () => beginne(), haupt: true }],
    });
  }

  // ---------- Partie ----------
  const start = () => ({ ...anfang(lab), farbe: farben() });
  function farben() {
    const f = Array(lab.ort.length + 1).fill(0);
    lab.schleime.forEach((x, i) => (f[x.k] = i % 4));
    return f;
  }
  /** gleich: dieselben Zahlen noch einmal */
  function beginne(gleich = false) {
    if (!gleich || !lab) {
      if (L.zufall) {
        saat = neueSaat();
        const z = zufallslabor(saat);
        lab = mitWeiten(z.lab);
        N = z.zuege;
      } else {
        saat = 11 + L.zuege * 7 + L.raum.ort.length;
        satz = anlauf();
        lab = mitWeiten(levellabor(L, satz));
        N = L.zuege;
      }
    }
    const da = !gleich && !L.zufall && r.lies().offen?.[L.id],
      dort = da && da.satz === satz;
    plopps = dort ? da.plopps : 0;
    verraten = dort ? da.verraten : [];
    notizen = [];
    gemeldet = false;
    aufstellen(start());
  }
  function aufstellen(stand, schritte = []) {
    nr++;
    s.w.stopp();
    s.ruhe();
    fertig = null;
    warten = [];
    griff = null;
    st = stand;
    verlauf = schritte;
    r.ende(null);
    s.baue(lab, st, saat);
    schilder.baue(lab, st);
    s.robo().wach(Math.min(2, plopps));
    gewaehlt = null;
    phase = "plan";
    skizziere(null);
    zeigeNotizen();
    aufgabe();
    zeige();
    tippsVonVorn();
  }
  function nochmalVonVorn() {
    if (phase !== "plan" || darf || !verlauf.length) return;
    klang.tipp();
    // Plopps bleiben stehen, der Roboter hat sie schon gehört
    aufstellen(start());
  }
  r.hoer($("zurueckzug"), "click", () => void nimmZurueck());
  r.hoer($("neu"), "click", nochmalVonVorn);

  // ---------- Tipps ----------
  const stufe = (n) => ({
    text() {
      hinweis = null;
      if (phase !== "plan") return "Öffne den Tipp noch einmal, wenn die Schleime stillstehen.";
      const vorher = verlauf.map((v) => v.vor);
      hinweis = rechneTipp(lab, st, vorher, N, n);
      if (hinweis.wahl === undefined) return hinweis.text;
      waehle(hinweis.wahl);
      const k = schluessel(st);
      if (!verraten.includes(k)) {
        verraten = [...verraten, k];
        behalte();
      }
      return hinweis.text + (verraten.length >= VERRATEN ? " Weitere Züge nennt der Tipp in dieser Partie nicht." : "");
    },
    ziel() {
      const o = hinweis?.ort;
      if (!o) return null;
      if (o.art === "spalt") return schilder.rechteck(o.k);
      return s.punkte.ring(o.art === "platte" ? o.k : -1, true);
    },
    zu: () => (hinweis = null),
  });
  /** Nach jedem Zug beginnen die Tipps wieder bei Stufe 1. Sind genug Züge verraten, bleibt es bei zwei Stufen */
  function tippsVonVorn() {
    const drei = verraten.length < VERRATEN || verraten.includes(schluessel(st));
    r.hilfe({}); // andere Zahl an Stufen: Der Rahmen fängt von vorn an
    r.hilfe({ tipp: [L.tipp, stufe(2), ...(drei ? [stufe(3)] : [])], erklaerung: () => void einfuehrung() });
  }

  // ---------- Einführung ----------
  async function einfuehrung() {
    if (geparkt) return;
    if (phase === "zug") {
      // laufende Bewegung zu Ende denken
      warten = [];
      nr++;
      s.w.stopp();
      s.ruhe();
      zuEnde();
    }
    const fremd = L !== ERSTES || phase === "ende" || verlauf.length || plopps;
    geparkt = { L, lab, N, saat, satz, st, verlauf, plopps, verraten, notizen, phase, gemeldet };
    L = ERSTES;
    lab = mitWeiten(levellabor(ERSTES, 0));
    N = ERSTES.zuege;
    satz = 0;
    plopps = 0;
    verraten = [];
    notizen = [];
    let probiert = false;
    aufstellen(start());
    darf = () => false;
    zeige();
    const meine = geparkt;
    const ganz = await r.fuehre([
      {
        text:
          `Dieser Schleim will aus dem Labor. Seine Fläche ist ${W.mitCm2(W.flaeche(16))}, also ist seine Seite ` +
          ` ${W.mitCm(formel(W.wurzel(16) + " = 4"))} lang. Tippe ihn an.`,
        ziel: () => s.punkte.ring(0),
        start: () => (darf = (v, n) => v === 0 && n === null),
        fertig: () => gewaehlt === 0,
      },
      {
        text: `Der Spalt neben ihm ist nur ${W.mitCm(W.breite(3))} breit. Schick ihn trotzdem hindurch: Tippe auf die umrandete Kammer.`,
        ziel: () => s.punkte.ring(1),
        start: () => {
          darf = (v, n) => v === 0 && (n === null || n === 1);
          waehle(gewaehlt); // jetzt winkt die Kammer daneben
        },
        fertig: () => (phase === "zug" && (probiert = true), probiert && phase === "plan"),
      },
      {
        text:
          "4 ist größer als 3, also bleibt er stecken. Den Plopp hört der Wachroboter. " +
          "Beim dritten Plopp wacht er auf und die Flucht ist vorbei. Dieser hier zählt noch nicht.",
        ziel: () => s.punkte.robo(),
        start: () => (darf = () => false),
        weiter: "Weiter",
      },
      {
        text:
          `Das Tor geht auf, wenn ein Schleim die ${W.mitCm(W.breite(6))} breite Platte ganz bedeckt. ` +
          `Dafür müssen zwei verschmelzen: Tippe ${W.flaeche(16)} an, dann ${W.flaeche(20)}.`,
        ziel: () => s.punkte.ring(3, true),
        start: () => (darf = (v, n) => v === 0 && (n === null || n === 2)),
        fertig: () => phase === "plan" && st.f[2] === 36,
      },
      {
        text:
          `Die Flächen addieren sich, also ${formel("16 + 20 = 36")}. Die Seite ist jetzt ${formel(W.wurzel(36) + " = 6")} ` +
          `und nicht ${formel(W.wurzel(16) + " + " + W.wurzel(20))}. Bring ihn über die Platte ins Freie.`,
        ziel: () => s.punkte.ring(2),
        start: () => (darf = () => false),
        weiter: "Los",
      },
    ]);
    if (geparkt !== meine) return;
    darf = null;
    geparkt = null;
    if (!fremd) {
      // erstes Level: Es geht genau hier weiter
      if (ganz) return (aufgabe(), zeige(), void waehle(null));
      return beginne();
    }
    ({ L, lab, N, saat, satz, plopps, verraten, notizen, gemeldet } = meine);
    const { phase: p, st: stand, verlauf: v } = meine;
    if (p === "ende") return beginne(true);
    aufstellen(stand, v);
  }
  async function erklaere(was) {
    const meine = nr;
    await r.karte(W.KARTEN[was], { knopf: "Alles klar" });
    if (meine === nr || L.neu === was) r.merke({ [was]: true });
  }

  function starte(level, neuOrt = {}) {
    L = level;
    ort = neuOrt;
    geparkt = null;
    darf = null;
    r.karteZu();
    r.titel(L.name, ort.nummer);
    beginne();
    if (ort.erklaeren) void einfuehrung();
    else if (L.neu && !r.lies()[L.neu]) void erklaere(L.neu);
  }

  const probe = {
    stand: () => ({
      level: L.id,
      phase,
      zuege: verlauf.length,
      N,
      plopps,
      f: st?.f,
      raus: st?.raus,
      an: st?.an,
      gewaehlt,
      karte: !$("karte").hidden,
      ende: !$("ende").hidden,
      gemeldet,
    }),
    raffer: (x) => s.w.raffer(x),
    /** Mitte einer Kammer in Pixeln (-1 = draußen) */
    ort(k) {
      const q = s.punkte.kammer(k);
      return { x: q.x + q.b / 2, y: q.y + q.h / 2 };
    },
    weg: () => loese(lab, st, { grenze: N - verlauf.length }),
    labor: () => lab,
    zug: (v, n) => ziehe(v, n),
    zeige: (o) => s.w.zeige(o),
    plopp(n) {
      plopps = n;
      s.robo().wach(n);
      zeige();
    },
    async loese() {
      const warte = async (f) => {
        while (!f()) await new Promise((o) => setTimeout(o, 15));
      };
      r.karteZu();
      await warte(() => phase === "plan");
      for (let i = 0; i < 40 && phase !== "ende"; i++) {
        const w = loese(lab, st, { grenze: N - verlauf.length });
        if (!w) {
          await nimmZurueck();
          continue;
        }
        waehle(null);
        tippe(w[0][0]);
        tippe(w[0][1]);
        await warte(() => phase === "plan" || phase === "ende");
      }
      await warte(() => !$("ende").hidden);
    },
  };
  return {
    starte,
    beende() {
      nr++;
      phase = "leer";
    },
    probe,
  };
}
