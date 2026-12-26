// Ablauf und Bedienung: Welt vorab drehen, Fahrplan zeichnen, fahren, nachbessern.
import { formel, mit, zahl } from "../../spielwerk/satz.js";
import { neueSaat } from "../../spielwerk/zufall.js";
import { baueBlatt } from "./blatt.js";
import { baueRad } from "./rad.js";
import { KAPITEL } from "./level.js";
import * as R from "./regeln.js";
import { tipp } from "./tipps.js";

const TEMPO = 1.75, // Sekunden der Fahrt je Sekunde
  STERN = '<svg class="st" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.200l3 6.300 6.900.9-5 4.800 1.200 6.900L12 17.800l-6.100 3.300 ' +
    '1.200-6.900-5-4.800 6.900-.9z"/></svg>',
  MAUS = '<svg class="ms" viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="7" r="4.500"/><circle cx="18" cy="7" r="4.500"/><circle ' +
    'cx="12" cy="14" r="7.500"/><g><circle cx="9.300" cy="12.500" r="1.200"/><circle cx="14.700" cy="12.500" r="1.200"/><circle cx="12" cy="17" ' +
    'r="1.500"/></g></svg>',
  KORB = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6.500 7l1 13h9l1-13M10 11v5.500M14 11v5.500"/></svg>';
const KRAEHE = '<svg viewBox="0 0 32 32" aria-hidden="true"><g fill="#4b4e64">' +
    '<path d="M12 7l1-5 3 4 3-4 1 5z"/><circle cx="16" cy="17" r="11.500"/></g>' +
    '<circle cx="11.500" cy="15" r="4" fill="#fff"/><circle cx="20.500" cy="15" r="4" fill="#fff"/>' +
    '<circle cx="12.300" cy="15.300" r="2" fill="#1d1a26"/>' +
    '<circle cx="19.700" cy="15.300" r="2" fill="#1d1a26"/><path d="M12.500 19h7L16 26z" fill="#f0a63a"/></svg>';
const m = (x) => mit(zahl(Math.round(x * 10) / 10), "m"),
  punkt = ([t, h]) => formel(`(${t} | ${h})`),
  sterne = (n) => (n === 1 ? "1 Stern" : `${n} Sterne`),
  zehntel = (t) => zahl(Math.round(t * 10) / 10);

export function baueSpiel(r, sz) {
  const { $ } = r,
    { w } = sz;
  $("feld").innerHTML =
    '<table id="tabelle" hidden></table><div id="rad"></div>' +
    `<div id="tun"><span id="frei"></span><button id="loeschen" class="taste" type="button" aria-label="Punkt löschen" ` +
      `disabled>${KORB}</button><button id="los" class="haupt" type="button">Los</button></div>`;
  let level = null,
    stufe = 1,
    ort = {},
    lage = null,
    phase = "aus", // plan | fahrt | unfall | ende
    lauf = 0,
    fahrten = 0,
    unfaelle = 0,
    saat = 1,
    gezaehlt = null, // Saat des zuletzt gezählten Turms
    fertig = false,
    f = null, // laufende Fahrt { plan, erg, folge, t, schnell }
    lehre = false, // geführter Anfang: Fehlfahrt zählt nicht
    gesperrt = false, // Los erst im letzten Schritt des Anfangs
    offenerTipp = null, // Stufe 2 oder 3, solange die Karte offen ist (tipps.js)
    getippt = false, // Stufe 2 oder 3 war offen, seit sich der Plan zuletzt geändert hat
    tippNr = 0,
    frisch = false, // nach einer Fahrt, bis das Kind wieder etwas tut
    gedreht = 0;

  const blatt = baueBlatt(r, {
      aendert,
      voll: () => sage(`Du hast schon ${lage.punkte} Punkte. Zieh einen davon an die neue Stelle oder lösche einen.`, true),
      fest: () => sage(`Start ${punkt([0, 0])} und Landung ${punkt([R.ENDE, 0])} stehen fest.`, true),
    }),
    rad = baueRad(r, $("rad"), (t) => {
      if (phase !== "plan") return;
      gedreht = Math.max(gedreht, t);
      raeumeAuf();
      sz.zeit(t, false);
    });
  const sage = (html, meldung = false) => r.satz(html, meldung),
    setz = (text) => text.replace(/(\d+) (m|s)\b/g, (_, x, e) => mit(x, e)); // Einheiten brechen nicht um

  // ---------- Maße ----------
  /** Welt links, Papier rechts, beide mit derselben Höhenachse */
  function miss() {
    if (!lage) return;
    const F = r.frei(),
      eng = F.b < 560 || F.h < 420,
      px = F.h / 9.7,
      rand = eng ? 5 : 14,
      achse = eng ? 27 : 50,
      mindest = sz.mindest() * px;
    let papier = achse + (eng ? 12 : 26) + R.ENDE * Math.min(px * 0.9, 88);
    papier = Math.max(Math.min(papier, F.b - rand - mindest), F.b * 0.5);
    const welt = F.b - rand - papier;
    sz.stelle(welt, rand + papier);
    const a = sz.achse(),
      links = Math.round(F.b - rand - papier),
      x0 = links + achse;
    blatt.masse({ x0, y0: a.y0, sx: (papier - achse - (eng ? 12 : 26)) / R.ENDE, sy: a.px, links, rechts: F.b - rand, oben: F.y + (eng ? 2 : 4),
      unten: F.y + F.h - (eng ? 4 : 10), eng, ballonX: a.x0 });
  }
  r.beiMass(miss);
  r.karteOrt((b, h) => {
    const q = blatt.feld();
    if (!q) return null;
    $("karte").classList.toggle("klein", q.eng);
    if (q.eng) { // am Handy im Bedienfeld statt über dem Papier
      const a = $("pult").getBoundingClientRect(),
        o = $("blatt").getBoundingClientRect();
      let y = a.top - o.top;
      if (offenerTipp?.ring === "tabelle") { // die Tabelle bleibt frei: Karte darunter, sonst darüber
        $("karte").style.width = a.width + "px";
        const t = $("tabelle").getBoundingClientRect(),
          hoch = $("karte").offsetHeight;
        y = t.bottom + 8 + hoch < o.bottom ? t.bottom - o.top + 8 : t.top - o.top - hoch - 8;
      }
      return { x: a.left - o.left, y, b: a.width };
    }
    const breit = Math.min(q.rechts - 12, 400, q.rechts - q.x0 - 10),
      x = q.rechts - breit - 6,
      y = Math.max(q.oben + 4, Math.min(q.unten - h - 4, q.y0 - h - 14));
    if (r.fuehrt()) return { x, y, b: breit };
    // Die Ecke, in der am wenigsten vom Graphen verdeckt ist: der Punkt vom Tipp, die eigenen Punkte, dann die Linie
    const plan = R.fahrplan(blatt.punkte()),
      linie = Array.from({ length: 49 }, (_, i) => [i / 4, R.hoehe(plan, i / 4)]),
      dabei = (liste, e, rand) => liste.filter((s) => {
        const p = blatt.ort(...s);
        return p.x > e.x - rand && p.x < e.x + breit + rand && p.y > e.y - rand && p.y < e.y + h + rand;
      }).length,
      last = (e) => dabei(offenerTipp?.punkt ? [offenerTipp.punkt] : [], e, 30) * 1000 + dabei(blatt.punkte(), e, 24) * 100 + dabei(linie, e, 4);
    return [[x, y], [x, q.oben + 4], [q.x0 + 10, q.oben + 4], [q.x0 + 10, y]]
      .map(([ex, ey]) => ({ x: ex, y: ey, b: breit }))
      .reduce((a, e) => (last(e) < last(a) ? e : a));
  });

  /** Platz für die Karte im Bedienfeld freihalten (Handy) */
  const platzFuerKarte = (ja) => $("blatt").classList.toggle("lehrt", ja);

  // ---------- Tipps ----------
  const stufeN = (n) => ({
    text() {
      offenerTipp = null;
      if (phase === "ende") return "Diese Fahrt ist geschafft. Im nächsten Level hilft dir der Tipp wieder.";
      if (phase !== "plan") return "Der Ballon ist gerade unterwegs. Öffne den Tipp nach der Fahrt noch einmal.";
      offenerTipp = tipp(lage, blatt.punkte(), n, { m, punkt });
      getippt = true;
      return offenerTipp.text;
    },
    ziel() {
      const o = offenerTipp;
      if (!o) return null;
      if (o.punkt) return kasten(...o.punkt);
      if (o.fenster) return sz.fenster(o.fenster);
      return o.ring ? $(o.ring) : null;
    },
    zu: () => (offenerTipp = null),
  });
  /** Nach jeder Änderung am Plan beginnen die Tipps wieder bei Stufe 1 (der Rahmen merkt es am geänderten Text) */
  function menue() {
    getippt = false;
    r.hilfe({
      tipp: [setz(level.tipp) + " ".repeat(++tippNr % 2), stufeN(2), stufeN(3)],
      erklaerung,
      mehr: [{ text: "Neu beginnen", tu: () => (r.karteZu(), beginne({ lage: true, zaehlt: phase !== "ende" })) }],
    });
  }
  function planNeu() {
    if (offenerTipp) r.karteZu(); // der Tipp galt für den Plan davor
    if (getippt) menue();
  }

  // ---------- Plan ----------
  function aufgabe() {
    if (!level.zufall) return setz(level.text);
    return setz(`Hol ${lage.ziel} Sterne und lande heil.${lage.maus ? " Triff nach dem ersten Stern auch die Maus." : ""}` +
      (lage.kraehen.some((k) => k.tabelle) ? " Die graue Krähe steht nur in der Tabelle." : ""));
  }
  function zaehle(da = 0, maus = false) {
    r.zaehler(`${STERN}<span>${da}<i> von </i>${lage.ziel}</span>${lage.maus ? MAUS.replace('"ms"', `"ms${maus ? " da" : ""}"`) : ""}`);
  }
  function knoepfe() {
    const n = lage.punkte - blatt.punkte().length,
      steil = R.zuSteil(R.fahrplan(blatt.punkte())).length > 0;
    $("frei").innerHTML = `<b>Fahrt ${phase === "plan" ? fahrten + 1 : fahrten}</b>` +
      `<span>${n === 1 ? "noch 1 Punkt" : n ? `noch ${n} Punkte` : "kein Punkt mehr"}</span>`;
    $("loeschen").disabled = phase !== "plan" || !blatt.gewaehlt();
    $("los").disabled = phase === "plan" ? steil || gesperrt : phase !== "fahrt" || !!f?.schnell;
    $("los").textContent = phase === "fahrt" ? "Schneller" : "Los";
  }
  function raeumeAuf() {
    if (!frisch) return;
    frisch = false;
    sz.ohneGeist();
    sz.neueFahrt();
    zaehle();
  }
  /** kurzer Satz zum Stück links vom Punkt oder zu einem zu steilen Stück */
  function aendert(art) {
    if (phase !== "plan") return;
    if (art !== "wahl") planNeu();
    if (frisch) {
      raeumeAuf();
      sz.zeit(rad.zeit(), false);
    }
    const l = R.fahrplan(blatt.punkte()),
      steil = R.zuSteil(l)[0],
      p = blatt.gewaehlt();
    if (art === "neu") r.klang.ton(620, { dauer: 0.08, staerke: 0.07, art: "triangle" });
    knoepfe();
    if (steil)
      return sage(`Von ${punkt(steil.von)} bis ${punkt(steil.bis)} sind es ${mit(Math.abs(steil.dh), "m")} in ${mit(steil.dt, "s")}. Der Ballon ` +
        `schafft höchstens ${mit(2, "m")} je Sekunde.`, true);
    if (!p) return sage(aufgabe());
    const a = l[l.findIndex((q) => q[0] === p[0]) - 1],
      dt = p[0] - a[0],
      dh = p[1] - a[1],
      was = dh ? `${dh > 0 ? "steigt" : "sinkt"} der Ballon ${mit(Math.abs(dh), "m")} in ${mit(dt, "s")}`
        : `wartet der Ballon ${mit(dt, "s")} in ${mit(p[1], "m")} Höhe`;
    sage(`Von ${punkt(a)} bis ${punkt(p)} ${was}.`);
  }
  r.hoer($("loeschen"), "click", () => (r.klang.tipp(), blatt.loesche()));
  r.hoer($("los"), "click", () => {
    if (phase === "fahrt" && f && f.t > 1.2) { // ein Doppeltipp auf Los zählt nur einmal
      f.schnell = true;
      knoepfe();
    } else if (phase === "plan" && !gesperrt) void fahre();
  });
  r.hoer($("blatt"), "keydown", (e) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (d && blatt.gewaehlt()) (e.preventDefault(), blatt.ruecke(...d));
    if (e.key === "Delete" || e.key === "Backspace") blatt.loesche();
  });

  // ---------- Fahrt ----------
  function fahre() {
    const plan = R.fahrplan(blatt.punkte());
    if (R.zuSteil(plan).length) return;
    planNeu();
    raeumeAuf();
    frisch = false;
    const erg = R.fahre(lage, plan),
      folge = [...erg.sterne.map((s, i) => ({ t: s.t, tu: () => fange(s, i + 1) })),
        ...(erg.maus ? [{ t: erg.maus.t, tu: schenke }] : [])].sort((a, b) => a.t - b.t);
    const wo = erg.treffer && R.unfallStelle(lage, plan, erg.treffer);
    phase = "fahrt";
    fahrten++;
    f = { plan, erg, wo, folge, t: 0, schnell: false, da: 0, maus: false, ende: wo?.t ?? R.ENDE };
    rad.offen(false);
    blatt.offen(false);
    blatt.spur(null);
    sz.neueFahrt();
    zaehle();
    knoepfe();
    sage(aufgabe());
    r.klang.rausch({ dauer: 0.9, staerke: 0.16, von: 400, bis: 1500 });
  }
  function fange(s, n) {
    f.da = n;
    r.klang.fang(n);
    void sz.nimm(s.nr);
    zaehle(f.da, f.maus);
  }
  function schenke() {
    f.maus = true;
    r.klang.glocke(1046);
    void sz.schenke();
    zaehle(f.da, true);
  }
  const abmelden = w.jeBild((dt) => {
    if (phase !== "fahrt" || !f) return;
    f.t = Math.min(f.ende, f.t + dt * TEMPO * (f.schnell ? 3 : 1));
    const h = R.hoehe(f.plan, f.t);
    sz.zeit(f.t, true);
    sz.hoehe(h);
    rad.zeige(f.t);
    blatt.licht(f.t, h, blatt.feld().ballonX);
    while (f.folge.length && f.folge[0].t <= f.t + 1e-9) f.folge.shift().tu();
    if (f.t >= f.ende) void angekommen();
  });
  async function angekommen() {
    const meine = lauf,
      { erg, plan, wo } = f;
    if (erg.treffer) {
      phase = "unfall";
      knoepfe();
      const T = erg.treffer;
      blatt.spur({ plan, bis: wo.t, sterne: erg.sterne, treffer: wo });
      blatt.licht(null);
      r.klang.ton(1700, { dauer: 1.2, staerke: 0.07, bis: 260, art: "sawtooth", nach: 0.2 });
      r.klang.klack();
      sage(unfallText(lage.kraehen[T.kraehe], wo), true);
      await sz.pikst(T.kraehe);
      if (meine !== lauf) return;
      unfaelle++;
      sz.zurueck(unfaelle, wo.h);
      if (!lehre) r.melde.versuch?.();
      return planen();
    }
    r.klang.klack();
    blatt.licht(null);
    blatt.spur({ plan, bis: R.ENDE, sterne: erg.sterne, treffer: null });
    if (erg.geschafft) return geschafft(meine, erg);
    phase = "unfall";
    knoepfe();
    const fehlt = erg.sterne.length < lage.ziel ? knappster(erg, plan) : null;
    sage(fehlt ? knappText(erg, fehlt) : mausText(erg), true);
    r.klang.schade();
    await w.warte(0.5);
    if (meine !== lauf) return;
    if (stufe > 1) {
      // ab hier nicht mehr zeigen, wann der Stern zu holen war: Welt zurück auf 0
      await w.lauf(0.6, (k) => {
        sz.zeit(R.ENDE * (1 - k), false);
        rad.zeige(R.ENDE * (1 - k));
      });
      if (meine !== lauf) return;
    } else if (fehlt) {
      // Welt und Graph zeigen die Stelle, an der der Stern am nächsten war
      await w.lauf(0.7, (k) => {
        const t = R.ENDE + (fehlt.t - R.ENDE) * k;
        sz.zeit(t, true);
        rad.zeige(t);
      });
      if (meine !== lauf) return;
      sz.geist(fehlt.h);
      blatt.spur({ plan, bis: R.ENDE, sterne: erg.sterne, treffer: null, knapp: fehlt });
    }
    if (!lehre) r.melde.versuch?.();
    planen();
  }
  /** wieder zeichnen, der Plan bleibt stehen */
  function planen() {
    phase = "plan";
    f = null;
    frisch = true;
    rad.offen(true);
    blatt.offen(true);
    knoepfe();
    lehre = false;
  }
  function unfallText(k, { t, h, kh }) {
    const r1 = (x) => Math.round(x * 10) / 10,
      genau = Math.abs(r1(h) - r1(kh)) < 1 ? 10 : 100, // gerundet darf nie „1 m“ herauskommen
      hoch = (x) => mit(zahl(Math.round(x * genau) / genau), "m"),
      wann = `Bei Sekunde ${zehntel(t)}`;
    if (k.tabelle) return `${wann} war der Ballon ${hoch(h)} hoch, zu nah an der grauen Krähe. Ihre Höhe steht in der Tabelle.`;
    if (stufe > 1) return `${wann} war der Ballon ${hoch(h)} hoch. Das war weniger als ${m(1)} von der Krähe weg.`;
    return (Math.abs(h - kh) < 0.05 ? `${wann} waren Ballon und Krähe beide ${hoch(h)} hoch. `
      : `${wann} war der Ballon ${hoch(h)} hoch und die Krähe ${hoch(kh)}. `) +
      (lehre ? `Setz einen Punkt dazu, damit der Ballon ${m(1)} Abstand hält.` : `Er braucht mindestens ${m(1)} Abstand.`);
  }
  const mausText = (erg) => `Sterne hast du genug, aber die Maus hat keinen bekommen. Nach Sekunde ${zehntel(erg.sterne[0].t)} wart ihr nie ` +
    `gleich hoch.`;
  /** der am knappsten verpasste Stern: { s, b: Höhen des Ballons bei offenem Fenster, t, h: nächste Stelle } */
  function knappster(erg, plan) {
    return lage.sterne
      .filter((_, nr) => !erg.sterne.some((q) => q.nr === nr))
      .map((s) => {
        const t = [s.von, s.bis, ...plan.map((q) => q[0]).filter((x) => x > s.von && x < s.bis)].reduce(
          (a, b) => (Math.abs(R.hoehe(plan, b) - s.h) < Math.abs(R.hoehe(plan, a) - s.h) ? b : a));
        return { s, b: R.dabei(plan, s), t, h: R.hoehe(plan, t) };
      })
      .sort((a, b) => Math.abs(a.h - a.s.h) - Math.abs(b.h - b.s.h))[0];
  }
  function knappText(erg, { s, b, h }) {
    const [u, o] = b.map((x) => m(x)),
      da = erg.sterne.length;
    if (stufe > 1) {
      const gleich = lage.sterne.filter((q) => q.h === s.h).sort((x, y) => x.von - y.von),
        fenster = gleich.length > 1 ? `Beim ${gleich.indexOf(s) + 1}. Öffnen des Fensters in ${m(s.h)} Höhe` : `Am offenen Fenster in ${m(s.h)} Höhe`;
      return `${da} von ${lage.ziel} Sternen. ${fenster} war der Ballon mindestens ${m(Math.abs(h - s.h))} zu ${h > s.h ? "hoch" : "tief"}.`;
    }
    return `${da} von ${lage.ziel} Sternen. Das Fenster in ${m(s.h)} Höhe war von Sekunde ${s.von} bis ${s.bis} offen, der Ballon war da ` +
      `${u === o ? u : `${u} bis ${o}`} hoch.`;
  }
  async function geschafft(meine, erg) {
    phase = "ende";
    lehre = false;
    knoepfe();
    sz.feiere(!w.ruhig);
    r.klang.jubel();
    if (!fertig) ((fertig = true), r.melde.geschafft?.());
    await w.warte(0.9);
    if (meine !== lauf) return;
    const best = lage.best ?? (lage.best = R.loese(lage)?.sterne ?? lage.ziel),
      n = erg.sterne.length,
      stand = r.lies(),
      saetze = [`Du hast ${sterne(n)} geholt${fahrten === 1 ? ", gleich auf der ersten Fahrt" : `, auf Fahrt ${fahrten}`}.`];
    if (lage.sterne.length > 1) saetze.push(n >= best ? (n < lage.sterne.length ? `Mehr als ${best} gehen auf keiner Fahrt.` : "Das sind alle.")
      : `Es gibt auch eine Fahrt mit ${best} Sternen.`);
    if (!level.zufall) {
      const alt = stand.rekord?.[level.id];
      if (!alt || fahrten < alt) r.merke({ rekord: { ...stand.rekord, [level.id]: fahrten } });
      if (alt && fahrten < alt) saetze.push("Das ist dein neuer Rekord.");
      if (alt < fahrten) saetze.push(`Dein Rekord steht bei Fahrt ${alt}.`);
    } else if (gezaehlt !== saat) { // jeder Turm zählt einmal
      gezaehlt = saat;
      const tuerme = (stand.tuerme ?? 0) + 1,
        erste = (stand.erste ?? 0) + (fahrten === 1 ? 1 : 0);
      r.merke({ tuerme, erste });
      if (tuerme > 1) saetze.push(`Das war dein ${tuerme}. Turm.`);
      if (tuerme > 1 && erste) saetze.push(`${erste === 1 ? "Einen Turm" : `${erste} Türme`} hast du auf der ersten Fahrt geschafft.`);
    }
    // Fehlt noch ein Stern, geht es mit dem Plan weiter, sonst von vorn
    const nochmal = { text: "Noch einmal", tu: () => beginne(n < best ? { lage: true, punkte: true, zaehlt: true } : { lage: true }) };
    r.ende({
      titel: "Heil gelandet",
      text: saetze.join(" "),
      fest: true,
      knoepfe: level.zufall ? [nochmal, { text: "Neuer Turm", tu: () => ((saat = neueSaat()), beginne()), haupt: true }]
        : [nochmal, { text: ort.letztes ? "Zur Übersicht" : "Weiter", tu: () => r.melde.weiter?.(), haupt: true }],
    });
  }

  // ---------- Beginn ----------
  function zeigeTabelle() {
    const k = lage.kraehen.find((q) => q.tabelle),
      T = $("tabelle");
    T.hidden = !k;
    $("feld").classList.toggle("mit", !!k);
    if (!k) return void (T.innerHTML = "");
    const l = R.tabelle(k.weg),
      wer = `<th class="wer" rowspan="2"><div>${KRAEHE}<span>Graue<br>Krähe</span></div></th>`,
      zeile = (name, i) => `<tr>${i ? "" : wer}<th>${name}</th>${l.map((p) => `<td>${zahl(p[i])}</td>`).join("")}</tr>`;
    T.innerHTML = zeile("Zeit in s", 0) + zeile("Höhe in m", 1);
  }
  /** lage: derselbe Turm noch einmal. punkte: der Plan bleibt stehen. zaehlt: die Fahrten zählen weiter */
  function beginne({ lage: gleich = false, punkte = false, zaehlt = false } = {}) {
    lauf++;
    w.stopp();
    rad.halt();
    lehre = gesperrt = frisch = false;
    f = null;
    unfaelle = gedreht = 0;
    if (!zaehlt) fahrten = 0;
    if (!zaehlt && !(level.zufall && gleich)) fertig = false;
    const alt = punkte ? blatt.punkte() : [];
    if (!gleich || !lage) lage = R.lageAus(level, saat);
    platzFuerKarte(false);
    r.ende(null);
    phase = "plan";
    blatt.licht(null);
    blatt.spur(null);
    blatt.lade(alt, lage.punkte);
    blatt.offen(true);
    rad.offen(true);
    rad.zeige(0);
    zeigeTabelle();
    sz.baue(lage);
    sz.rekord(level.zufall ? null : r.lies().rekord?.[level.id] ?? null);
    sz.zeit(0, false);
    zaehle();
    knoepfe();
    if (offenerTipp) r.karteZu();
    menue();
    sage(aufgabe());
    miss();
  }
  const NEU = {
    tabelle: "Die graue Krähe zeigt sich beim Drehen nicht. In der Tabelle steht, wann sie wo ist. Dazwischen bewegt sie sich gleichmäßig.",
    maus: "Die Maus wartet auf Post. Sei nach deinem ersten Stern einmal genau so hoch wie sie. Deine Sterne behältst du alle.",
  };
  function neuerung() {
    const gesehen = r.lies().gesehen ?? {},
      was = ["maus", "tabelle"].find((k) => !gesehen[k] && (k === "maus" ? lage.maus : lage.kraehen.some((q) => q.tabelle)));
    if (!was) return;
    r.merke({ gesehen: { ...gesehen, [was]: true } });
    const meine = lauf;
    platzFuerKarte(true);
    void r.karte(NEU[was]).then(() => {
      if (meine !== lauf) return;
      platzFuerKarte(false);
      if (phase === "plan") neuerung();
    });
  }

  // ---------- Erklärung ----------
  const radOrt = () => $("rad");
  async function anfang() {
    lehre = gesperrt = true;
    blatt.offen(false);
    platzFuerKarte(true);
    knoepfe();
    const meine = lauf,
      hat = (t, h) => blatt.punkte().some((p) => p[0] === t && p[1] === h);
    const ganz = await r.fuehre([
      { text: "Der Ballon hängt am Seil und fährt nur hoch und runter. Dreh am Uhrrad, bis eine Krähe kommt.", ziel: radOrt,
        fertig: () => rad.ruht() && rad.zeit() >= 4 },
      { text: `Seit Sekunde 4 sitzt sie in ${m(4)} Höhe. Dein Ballon wartet noch unten. Dreh weiter, bis ein Fenster aufgeht.`, ziel: radOrt,
        fertig: () => rad.ruht() && rad.zeit() >= 6 },
      { text: `Bei Sekunde 6 geht es auf, in ${m(6)} Höhe. Tippe im Graphen auf ${punkt([6, 6])}.`, ziel: () => kasten(6, 6),
        start: () => blatt.offen(true),        fertig: () => !blatt.zieht() && hat(6, 6) },
      { text: "Diese Linie ist jetzt dein Fahrplan. Drück auf Los und sieh zu.", ziel: () => $("los"), start: () => ((gesperrt = false), knoepfe()),
        fertig: () => fahrten > 0 },
    ]);
    if (ganz || meine !== lauf) return;
    lehre = gesperrt = false;
    if (phase === "plan") blatt.offen(true);
    platzFuerKarte(false);
    knoepfe();
  }
  const kasten = (t, h) => {
    const p = blatt.ort(t, h);
    return { x: p.x - 14, y: p.y - 14, b: 28, h: 28 };
  };
  function erklaerung() {
    if (level.id === "ballon-1") {
      beginne({ lage: true });
      return void anfang();
    }
    if (phase !== "plan") { // eine Fahrt wird abgebrochen und zählt nicht
      if (phase === "fahrt") fahrten--;
      beginne({ lage: true, punkte: true, zaehlt: phase !== "ende" });
    }
    const meine = lauf;
    platzFuerKarte(true);
    const n = blatt.punkte().length;
    gedreht = 0;
    void r.fuehre([
      { text: "Dreh am Uhrrad. Nur die Welt läuft vor, dein Ballon wartet. So siehst du, wann eine Krähe am Seil sitzt und wann ein Fenster " +
        "offen ist.", ziel: radOrt, fertig: () => rad.ruht() && gedreht >= 3 },
      ...(n ? [] : [{ text: "Tippe in den Graphen, um einen Punkt zu setzen. Nach rechts geht die Zeit, nach oben die Höhe.",
        fertig: () => !blatt.zieht() && blatt.punkte().length > 0 }]),
      { text: "Punkte kannst du ziehen. Tippst du einen an, kannst du ihn mit dem Papierkorb löschen.",
        ziel: () => $("loeschen"), weiter: "Weiter" },
      { text: `Einen Stern bekommst du, wenn der Ballon bei offenem Fenster auf seiner Höhe ist. Zur Krähe braucht er ${m(1)} Abstand. Er ` +
        `schafft höchstens ${m(2)} je Sekunde.`, weiter: "Weiter" },
    ]).then(() => meine === lauf && platzFuerKarte(false));
  }

  function starte(neu, wo = {}) {
    r.karteZu();
    level = neu;
    stufe = KAPITEL.findIndex((k) => k.level.some((l) => l.id === level.id)) + 1;
    ort = wo;
    if (level.zufall) saat = neueSaat();
    r.titel(level.name, ort.nummer);
    beginne();
    if (ort.erklaeren) void anfang();
    else neuerung();
  }

  return {
    starte,
    beende() {
      lauf++;
      abmelden();
      rad.halt();
    },
    probe: {
      w,
      stand: () => ({ level: level?.id, phase, t: f?.t ?? rad.zeit(), fahrten, stufe, sterne: f?.da ?? 0, ziel: lage?.ziel, punkte: blatt.punkte(),
        satz: $("satz").textContent, saat }),
      raffer: (x) => w.raffer(x),
      lage: () => lage,
      ort: (t, h) => blatt.ort(t, h),
      feld: () => blatt.feld(),
      tippe: (t, h) => blatt.tippe(t, h),
      tipp: () => offenerTipp,
      dreh: (t) => (rad.halt(), rad.zeige(t), raeumeAuf(), sz.zeit(t, false)),
      nah: (min, max, richtung = [0, 0, 1]) => void w.zeige({ min, max, richtung, rand: 10 }),
      setzeSaat(s) {
        saat = s;
        beginne();
      },
      async loese() {
        r.karteZu();
        if (phase === "ende") beginne();
        const best = R.loese(lage);
        for (const p of blatt.punkte()) blatt.tippe(...p), blatt.loesche();
        for (const p of best.plan) blatt.tippe(...p);
        $("los").click();
        const meine = lauf;
        while (meine === lauf && $("ende").hidden) await new Promise((z) => setTimeout(z, 60));
      },
    },
  };
}
