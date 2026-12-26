// Ablauf und Bedienung: Türme aufstellen, ablegen, zusehen, einen Turm versetzen.
import { zahl } from "../../spielwerk/satz.js";
import { neueSaat } from "../../spielwerk/zufall.js";
import { neueNacht } from "./erzeuger.js";
import { KAPITEL } from "./level.js";
import { FANG, FELD, KURZ, abstand, bestes, fahrt, gleich, kette, rat, warum } from "./regeln.js";

const FLASCHE = '<svg class="flasche" viewBox="0 0 24 24" aria-hidden="true">'
    + '<path d="M10 1.5h4v2h-.6v4.2c2.3.9 3.6 2.5 3.6 5V21a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-8.3c0-2.5 1.3-4.1 3.6-5V3.5H10z"/></svg>',
  ZIRKEL = '<svg class="zirkelbild" viewBox="0 0 24 24" aria-hidden="true">'
    + '<path d="M12 5.5L6 21M12 5.5L18 21M8.3 15h7.4"/><circle cx="12" cy="4" r="2"/></svg>',
  PFEIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M12.5 5.5L19 12l-6.5 6.5"/></svg>',
  TURM = '<svg viewBox="0 0 24 30" aria-hidden="true"><path d="M9 10h6l2.5 17h-11z"/><path class="oben" d="M12 1l5 5H7zM8 6h8v4H8z"/></svg>',
  NAME = ["Rot", "Gelb", "Blau"];
const f = (k) => `<b class="f${k}">${NAME[k]}</b>`,
  flaschen = (n) => (n === 1 ? "1 Flasche" : `${n} Flaschen`),
  alle = (n) => Array.from({ length: n }, (_, i) => i),
  kaestchen = (l) => `${zahl(Math.round(l * 100) / 100)}`;

export function baueSpiel(r, b, w) {
  let level = null,
    ort = {},
    saat = 0,
    lage = null,
    st = null,
    abfahrten = [], // Stand vor jeder Fahrt, für „noch einmal“
    phase = "weg", // bauen, fahrt, gabel, ende
    lauf = 0,
    versuche = 0,
    gemeldet = false,
    misst = false, // Zirkel in der Hand
    zug = null, // laufende Fingerbewegung
    wahl = null, // wartet an der Gabelung
    pfeile = [],
    nur = null, // Einführung: nur diese Insel
    probe = null, // eigene Partie, solange die Erklärung läuft
    best = null, // Bestwert dieser Nacht
    danach = null, // im Ergebnis: Stand, bei dem es weitergeht
    tippPunkte = [], // Ringe des letzten Tipps, sie bleiben bis zur Abfahrt
    tippFahrt = -1, // für diese Fahrt gelten die Tipps
    wiederZeichnen = null;

  const nochDa = (m) => m === lauf,
    melde = (was) => !probe && r.melde[was]?.(),
    plan = () => lage.fahrten[st.nr],
    anzahl = () => (plan().art === "kette" ? 1 : plan().tuerme),
    fest = (k) => k < (plan().fest?.length ?? 0),
    kopie = (s) => ({ ...s, tuerme: [...s.tuerme], frei: [...s.frei] }),
    bestwert = () => (best ??= bestes(lage).wert);

  // ---------- Bedienfeld
  r.$("feld").innerHTML = `<div id="tuerme"></div><button type="button" class="taste" id="zirkel"></button>
    <button type="button" class="haupt" id="los">Ablegen</button>`;
  const los = r.$("los"),
    zirkel = r.$("zirkel");

  const zeigeZaehler = () => r.zaehler(`${FLASCHE}<span>${st.geholt > lage.ziel ? st.geholt : `${st.geholt} von ${lage.ziel}`}</span>`);
  function aufgabe() {
    const p = plan();
    if (st.nr === 0) return lage.text ?? level.text;
    const offen = Math.max(0, lage.ziel - st.geholt),
      schon = `${flaschen(st.geholt)} an Bord, es ${offen === 1 ? "fehlt" : "fehlen"} noch ${offen}. `;
    if (p.art === "kette")
      return schon + (st.tuerme[0] === null ? "Stell den Turm für die Kette auf."
        : st.p ? "Die Kette liegt. Leg ab oder zieh sie an eine andere Stelle."
          : "Zieh die Kette vom Turm dorthin, wo das Boot losfahren soll.");
    return schon + "Setz genau einen Turm auf eine andere Insel.";
  }
  const umgesetzt = () => st.tuerme.every((i) => i !== null) && st.tuerme.filter((i, k) => i !== st.vorher[k]).length === 1;
  function bereit() {
    if (st.tuerme.some((i) => i === null)) return false;
    if (plan().art === "kette") return !!st.p && !!kette(lage, st.tuerme[0], st.p, st.frei);
    return !plan().umsetzen || umgesetzt();
  }
  function zeigePult() {
    r.$("tuerme").innerHTML = alle(anzahl()).map((k) => `<span class="peg p${k} ${st.tuerme[k] === null ? "" : "da"}">${TURM}</span>`).join("");
    zirkel.hidden = !lage.zirkel;
    zirkel.innerHTML = `${ZIRKEL}<span class="lang">Zirkel</span><b>${st.zirkel}</b>`;
    zirkel.setAttribute("aria-label", `Zirkel, noch ${st.zirkel} Mal`);
    zirkel.classList.toggle("an", misst);
    zirkel.disabled = phase !== "bauen" || !st.zirkel;
    los.disabled = phase !== "bauen" || !bereit();
    r.$("blatt").classList.toggle("faehrt", phase === "fahrt" || phase === "gabel");
    r.$("blatt").classList.toggle("gabel", phase === "gabel");
  }
  function legZirkel(an) {
    misst = an && st.zirkel > 0;
    st.stich = null;
    b.zirkelWeg();
    zeigePult();
    if (phase === "bauen") r.satz(misst ? messSatz() : aufgabe());
  }
  const messSatz = () => (st.weite ? "Ziehe eine neue Weite auf. Ein Tipp schlägt einen Kreis mit derselben Weite wie eben."
    : "Ziehe von einer Flasche zu einer Insel. Dann schlägt der Zirkel einen Kreis.");

  // ---------- Partie
  function beginne(neu = saat) {
    saat = neu;
    lauf++;
    w.stopp();
    lage = level.zufall ? neueNacht(saat) : level;
    best = null;
    gemeldet = false;
    r.ende(null);
    b.baue(lage);
    r.titel(level.name, ort.nummer);
    tippFahrt = -1;
    abfahrten = [];
    vonVorn(null);
  }
  /** neuer Versuch, die Türme der ersten Fahrt bleiben stehen */
  function vonVorn(tuerme = abfahrten[0]?.tuerme ?? null) {
    abfahrten = [];
    st = { nr: 0, tuerme: tuerme ?? alle(lage.fahrten[0].tuerme).map(() => null), frei: alle(lage.flaschen.length), geholt: 0,
      zirkel: lage.zirkel ?? 0, kreise: [], vorher: null, p: null, weite: 0, stich: null };
    if (plan().fest) plan().fest.forEach((i, k) => (st.tuerme[k] = i));
    gemeldet = false;
    planen();
  }
  /** Über „?“: Vor der ersten Abfahrt gehen nur die Türme weg, sonst beginnt ein neuer Versuch */
  function neuBeginnen() {
    r.karteZu();
    if (probe) return;
    const { zirkel: z, kreise, weite, richtung } = st,
      messen = phase === "bauen" && st.nr === 0;
    if (!messen && phase !== "ende") versuche++, melde("versuch");
    vonVorn(null);
    if (messen) (Object.assign(st, { zirkel: z, kreise, weite, richtung })), planen();
  }
  /** Türme und Boot nach dem Stand hinstellen, Kind ist dran */
  function planen(heim = true) {
    lauf++;
    w.stopp();
    phase = "bauen";
    zug = null;
    misst = false;
    wiederZeichnen = null;
    pfeileWeg();
    r.ende(null);
    b.munter();
    b.fuehreNach([]);
    b.loescheZeichnung();
    b.loescheKreise();
    b.zirkelWeg();
    b.ketteWeg();
    for (const k of st.kreise) b.kreis(k.M, k.rad);
    b.verblasse();
    b.zeigFlaschen(st.frei);
    b.lade(st.geholt);
    if (heim) void b.heim();
    if (tippFahrt !== st.nr) hilfe();
    b.merke(tippPunkte);
    alle(3).forEach((k) => b.stellTurm(k, st.tuerme[k] ?? null));
    if (st.p) b.ketteAn(lage.inseln[st.tuerme[0]], st.p);
    zeigeZaehler();
    zeigePult();
    r.satz(aufgabe());
  }

  // ---------- Türme setzen
  function setz(k, i) {
    const p = plan();
    if (p.art === "kette") (st.p = null), b.ketteWeg();
    if (i !== null) st.weg = null;
    st.tuerme[k] = i;
    if (i === null) r.klang.ton(330, { dauer: 0.12, bis: 220, art: "triangle", staerke: 0.1 });
    else r.klang.klack(), r.klang.ton([392, 494, 587][k], { dauer: 0.5, staerke: 0.07, nach: 0.08 });
    void b.setzTurm(k, i);
    zeigePult();
    r.satz(aufgabe());
  }
  /** Zwischen zwei Fahrten wechselt nur ein Turm die Insel: Den anderen stellt das Spiel zurück */
  function nurEiner(k) {
    if (!plan().umsetzen) return;
    st.tuerme.forEach((i, j) => {
      if (j === k || i === st.vorher[j]) return;
      st.tuerme[j] = st.vorher[j];
      void b.setzTurm(j, st.vorher[j]);
    });
  }
  function tippeTurm(k) {
    if (fest(k)) return r.satz(`${f(k)} steht fest. Stell nur ${alle(anzahl()).filter((i) => !fest(i)).map(f).join(" und ")} auf.`, true);
    nurEiner(k);
    setz(k, null);
  }
  function tippeInsel(i) {
    const k = st.tuerme.indexOf(null);
    if (k < 0) return r.satz(anzahl() === 1 ? "Der Turm steht schon. Tippe ihn an, um ihn wegzunehmen."
      : "Alle Türme stehen. Tippe einen Turm an, um ihn wegzunehmen.", true);
    if (plan().umsetzen && st.vorher[k] === i) nurEiner(k);
    setz(k, i);
  }
  function setzKette(q) {
    const M = lage.inseln[st.tuerme[0]];
    if ([...lage.inseln, ...lage.felsen].some((l) => gleich(l, q))) return r.satz("Dort ist Land. Das Boot braucht Wasser zum Losfahren.", true);
    if (abstand(M, q) < KURZ) return r.satz("So kurz ist die Kette zu knapp, das Boot hängt am Ufer fest.", true);
    if (!kette(lage, st.tuerme[0], q, st.frei)) return r.satz("Dort kommt das Boot nicht an.", true);
    st.p = q;
    b.ketteAn(M, q);
    r.klang.klack();
    zeigePult();
    r.satz(aufgabe());
  }

  // ---------- Zirkel
  async function schlage(M, rad, q) {
    const m = lauf;
    st.zirkel--;
    st.kreise = [...st.kreise, { M, rad }];
    st.weite = rad;
    st.richtung = [q[0] - M[0], q[1] - M[1]];
    st.stich = null;
    zug = null;
    if (!st.zirkel) misst = false;
    zeigePult();
    r.klang.rausch({ dauer: 0.75, staerke: 0.05, von: 2600, bis: 1900, guete: 4 });
    r.satz(misst ? messSatz() : aufgabe());
    await b.schlag(M, rad, q);
    if (nochDa(m) && misst) zeigePult();
  }

  // ---------- Finger auf dem Meer
  const runde = (q) => [Math.max(0, Math.min(FELD.b, Math.round(q[0]))), Math.max(0, Math.min(FELD.h, Math.round(q[1])))],
    naechsteInsel = (q, weit = 0.95) => {
      const d = lage.inseln.map((i) => abstand(i, q)),
        i = d.indexOf(Math.min(...d));
      return d[i] <= weit ? i : -1;
    };
  const bild = r.$("bild");
  r.hoer(bild, "pointerdown", (e) => {
    if (!e.isPrimary || zug) return;
    const q = b.gitter(e),
      px = [e.clientX, e.clientY];
    if (phase === "gabel" && wahl) return void wahl.tippe(q);
    if (phase !== "bauen") return;
    try { bild.setPointerCapture(e.pointerId); } catch { /* künstliche Zeiger beim Prüfen */ }
    if (misst) {
      const M = st.stich ?? runde(q);
      zug = { art: "zirkel", M, q: runde(q), px };
      b.zirkelAn(M, zug.q);
      return;
    }
    const nah = st.tuerme.map((i) => (i === null ? 9 : b.zumTurm(q, i))),
      k = nah.indexOf(Math.min(...nah));
    if (nah[k] < 0.52 && !nur) zug = { art: plan().art === "kette" ? "kette" : "turm", k, px, bewegt: false };
    else zug = { art: "insel", i: naechsteInsel(q), von: q, px };
  });
  r.hoer(bild, "pointermove", (e) => {
    if (!zug || !e.isPrimary) return;
    // Ein Finger wackelt beim Tippen: Erst ab 24 Pixeln ist es ein Ziehen
    if (!zug.bewegt && Math.hypot(e.clientX - zug.px[0], e.clientY - zug.px[1]) < 24) return;
    zug.bewegt = true;
    const q = b.gitter(e);
    if (zug.art === "zirkel") {
      const g = runde(q);
      if (!gleich(g, zug.q)) (zug.q = g), b.zirkelAn(zug.M, g), r.klang.ton(700 + 40 * abstand(g, zug.M), { dauer: 0.03, staerke: 0.02 });
      return;
    }
    if (zug.art === "turm" && !fest(zug.k)) {
      b.greif(zug.k, q);
      const i = naechsteInsel(q);
      b.hebe(i >= 0 && !st.tuerme.some((x, j) => x === i && j !== zug.k) ? i : -1);
    } else if (zug.art === "kette") {
      const g = runde(q);
      if (!zug.q || !gleich(g, zug.q)) (zug.q = g), abstand(g, lage.inseln[st.tuerme[0]]) > 0.5 && b.ketteAn(lage.inseln[st.tuerme[0]], g);
    }
  });
  function losgelassen(e, abbruch) {
    if (!zug || !e.isPrimary) return;
    const z = zug,
      q = b.gitter(e);
    zug = null;
    b.hebe(-1);
    if (phase !== "bauen") return;
    if (z.art === "zirkel") {
      const weit = abstand(z.M, z.q);
      if (abbruch) return b.zirkelWeg();
      if (weit >= 0.9) return void schlage(z.M, weit, z.q);
      if (st.weite) return void schlage(z.M, st.weite, [z.M[0] + st.richtung[0], z.M[1] + st.richtung[1]]);
      st.stich = z.M;
      return r.satz("Hier sticht der Zirkel ein. Tippe jetzt auf den Punkt, durch den der Kreis gehen soll.");
    }
    if (abbruch) return void (z.art === "turm" && b.greif(z.k, null));
    if (z.art === "turm") {
      if (!z.bewegt) return tippeTurm(z.k);
      if (fest(z.k)) return tippeTurm(z.k);
      const i = naechsteInsel(q);
      if (i < 0 || st.tuerme.includes(i)) return void b.greif(z.k, null);
      nurEiner(z.k);
      if (st.tuerme.includes(i)) return void b.greif(z.k, null);
      return setz(z.k, i);
    }
    if (z.art === "kette") {
      if (!z.bewegt) return tippeTurm(0);
      if (abstand(runde(q), lage.inseln[st.tuerme[0]]) < 0.9) return void (st.p ? b.ketteAn(lage.inseln[st.tuerme[0]], st.p) : b.ketteWeg());
      setzKette(runde(q));
      if (st.p) b.ketteAn(lage.inseln[st.tuerme[0]], st.p);
      else b.ketteWeg();
      return;
    }
    if (plan().art === "kette" && st.tuerme[0] !== null) return setzKette(runde(z.bewegt ? q : z.von));
    if (z.i < 0 || (nur !== null && z.i !== nur) || st.tuerme.includes(z.i)) return;
    tippeInsel(z.i);
  }
  r.hoer(bild, "pointerup", (e) => losgelassen(e, false));
  r.hoer(bild, "pointercancel", (e) => losgelassen(e, true));
  r.hoer(zirkel, "click", () => {
    if (phase !== "bauen" || r.fuehrt()) return;
    r.klang.tipp();
    legZirkel(!misst);
  });
  r.hoer(los, "click", () => void legAb());

  // ---------- Fahrt
  function pfeileWeg() {
    for (const p of pfeile) p.weg();
    pfeile = [];
    wahl = null;
  }
  /** Das Boot wartet, bis das Kind eine Seite antippt */
  function waehle(g) {
    return new Promise((fertig) => {
      const richtung = g.wahl.map((t) => {
          const l = abstand(t.von, t.bis) || 1;
          return [(t.bis[0] - t.von[0]) / l, (t.bis[1] - t.von[1]) / l];
        }),
        nimm = (k) => {
          if (phase !== "gabel") return;
          pfeileWeg();
          r.klang.tipp();
          fertig(k);
        };
      wahl = {
        nimm,
        tippe: (q) => {
          const v = [q[0] - g.ort[0], q[1] - g.ort[1]];
          if (Math.hypot(...v) < 0.5) return;
          nimm(richtung.map((d) => d[0] * v[0] + d[1] * v[1]).reduce((a, x, i, l) => (x > l[a] ? i : a), 0));
        },
      };
      const da = [];
      pfeile = g.wahl.map((t, k) => {
        const s = b.schild(g.ort, `<i style="transform:rotate(${b.grad(richtung[k])}deg)">${PFEIL}</i>`, "pfeil", { art: "button" }),
          ort = pfeilOrt(g.ort, richtung[k], s.e.offsetWidth / 2, da);
        da.push(ort);
        b.ruecke(s, ort);
        s.e.setAttribute("aria-label", `Zwischen ${NAME[t.paar[0]]} und ${NAME[t.paar[1]]} weiter`);
        s.e.addEventListener("click", () => nimm(k));
        return s;
      });
    });
  }
  /** Platz für einen Pfeil: nah am Boot in Fahrtrichtung, aber nicht auf Flaschen, Türmen oder dem anderen Pfeil */
  function pfeilOrt(ort, d, rad, andere) {
    const K = b.kaestchen(),
      F = r.frei(),
      boot = b.schirm(ort),
      im = (q, hoehe) => ((p) => ({ x: p.x, y: p.y - hoehe * K }))(b.schirm(q)),
      zu = [...st.frei.map((i) => ({ p: im(lage.flaschen[i], 0.08), r: 0.42 * K, w: 5 })),
        ...st.tuerme.flatMap((i) => [0.1, 0.8].map((h) => ({ p: im(lage.inseln[i], h), r: 0.4 * K, w: 2 }))),
        { p: { x: boot.x, y: boot.y - 0.25 * K }, r: 0.62 * K, w: 5 },
        ...andere.map((q) => ({ p: b.schirm(q), r: rad + 6, w: 9 }))],
      nah = 0.75 + rad / K;
    let best = null;
    for (const weit of [0, 0.25, 0.5, 0.8, 1.1, 1.5]) for (const quer of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05]) {
      const q = [ort[0] + d[0] * (nah + weit) - d[1] * quer, ort[1] + d[1] * (nah + weit) + d[0] * quer],
        p = b.schirm(q),
        rand = Math.max(0, F.x + rad + 4 - p.x, p.x + rad + 4 - F.x - F.b, F.y + rad - p.y, p.y + rad + 4 - F.y - F.h),
        preis = weit * 0.35 + Math.abs(quer) * 0.5 + (rand / K) * 9
          + zu.reduce((s, x) => s + (x.w * Math.max(0, rad + x.r - Math.hypot(p.x - x.p.x, p.y - x.p.y))) / K, 0);
      if (!best || preis < best.preis - 1e-9) best = { preis, q };
    }
    return best.q;
  }
  const nimmFlasche = (i, erste) => {
    st.frei = st.frei.filter((x) => x !== i);
    st.geholt++;
    r.klang.fang(st.geholt - 1);
    r.klang.platsch();
    void b.hole(i, st.geholt);
    zeigeZaehler();
    return erste && r.fuehrt() ? w.warte(1.4) : undefined; // Einführung: Zeit, die beiden gleichen Zahlen zu lesen
  };
  /** Was auf einem Stück passiert: fangen oder knapp verfehlen */
  function halte(t) {
    const l = abstand(t.von, t.bis) || 1,
      d = [(t.bis[0] - t.von[0]) / l, (t.bis[1] - t.von[1]) / l],
      aus = t.fang.map((x, n) => ({ t: Math.max(0, x.t - (r.fuehrt() ? 0 : 0.12)), tu: () => nimmFlasche(x.i, !n) }));
    for (const i of st.frei) {
      const q = lage.flaschen[i],
        s = (q[0] - t.von[0]) * d[0] + (q[1] - t.von[1]) * d[1],
        quer = Math.abs((q[0] - t.von[0]) * d[1] - (q[1] - t.von[1]) * d[0]);
      // Verfehlt: Piet streckt sich vergeblich. Liegt die Flasche fast im Weg, drückt die Bugwelle sie zur Seite
      if (quer > FANG && quer < 0.85 && s > 0.2 && s < l - 0.1) aus.push({ t: Math.max(0, s - (quer < 0.45 ? 0.75 : 0.2)), tu: () => {
        const links = (q[0] - t.von[0]) * -d[1] + (q[1] - t.von[1]) * d[0] > 0 ? 1 : -1;
        if (quer < 0.45) b.schiebe(i, [-d[1] * links, d[0] * links], 0.62 - quer);
        b.streck();
        r.klang.ton(420, { dauer: 0.25, bis: 260, staerke: 0.05 });
      } });
    }
    return aus.sort((a, c) => a.t - c.t);
  }
  const TUCK = () => {
    for (let i = 0; i < 5; i++) r.klang.rausch({ dauer: 0.08, staerke: 0.05, von: 220, bis: 140, art: "lowpass", nach: i * 0.13 });
  };
  async function legAb() {
    if (phase !== "bauen" || !bereit()) return;
    const m = ++lauf,
      p = plan();
    w.stopp();
    if (!r.fuehrt()) r.karteZu();
    alle(3).forEach((k) => b.stellTurm(k, st.tuerme[k] ?? null));
    abfahrten[st.nr] = kopie(st);
    if (p.art === "kette") return kettenfahrt(m);
    const fa = fahrt(lage, st.tuerme, st.frei);
    if (!fa) {
      return r.satz(`${f(2)} ist überall näher. Zwischen ${f(0)} und ${f(1)} kommt das Boot nirgends hindurch.`, true);
    }
    aufbruch();
    r.satz(`Piet bleibt von ${f(0)} und ${f(1)} immer gleich weit weg.`);
    const tempo = versuche > 2 ? 3.6 : r.fuehrt() ? 2 : 2.7;
    await b.aussen(fa.teile[0].von);
    if (!nochDa(m)) return;
    b.fuehreNach([0, 1], { laengen: true });
    r.klang.glocke(740);
    const teile = [fa.teile[0]];
    let zweig = 0;
    await b.fahre(teile[0].von, teile[0].bis, { tempo, halte: halte(teile[0]) });
    if (!nochDa(m)) return;
    if (fa.gabel) {
      phase = "gabel";
      zeigePult();
      b.fuehreNach([0, 1, 2], { laengen: true });
      r.klang.glocke(988);
      r.satz("Alle drei Türme sind gleich weit weg. Tippe an, wohin Piet fahren soll.", true);
      zweig = await waehle(fa.gabel);
      if (!nochDa(m)) return;
      phase = "fahrt";
      zeigePult();
      const t = fa.gabel.wahl[zweig];
      teile.push(t);
      b.fuehreNach(t.paar, { laengen: true });
      r.satz(`Piet bleibt jetzt von ${f(t.paar[0])} und ${f(t.paar[1])} gleich weit weg.`);
      await b.fahre(t.von, t.bis, { tempo, halte: halte(t) });
      if (!nochDa(m)) return;
    }
    if (teile.at(-1).land) await stosse();
    if (!nochDa(m)) return;
    b.fuehreNach([]);
    fertig({ art: "tuerme", nr: st.nr, teile, zweig, gabel: fa.gabel?.ort ?? null, tuerme: [...st.tuerme] });
  }
  function aufbruch() {
    phase = "fahrt";
    misst = false;
    b.munter();
    b.merke((tippPunkte = []));
    b.loescheZeichnung();
    b.loescheKreise();
    st.kreise = [];
    b.zirkelWeg();
    if (st.nr === 0) b.verblasse(false);
    zeigePult();
    TUCK();
  }
  function stosse() {
    r.klang.wumms();
    r.klang.platsch();
    return b.lande();
  }
  async function kettenfahrt(m) {
    const M = lage.inseln[st.tuerme[0]],
      k = kette(lage, st.tuerme[0], st.p, st.frei);
    aufbruch();
    r.satz(`Die Kette ist ${kaestchen(k.r)} Kästchen lang. So weit bleibt Piet vom Turm weg.`);
    await b.aussen(st.p);
    if (!nochDa(m)) return;
    b.ketteWeg();
    b.fuehreNach([0], { laengen: true });
    const tempo = versuche > 2 ? 5.5 : 4.2,
      hin = k.fang.filter((x) => x.w >= 0).map((x) => ({ w: k.start + Math.max(0, x.w - 0.1 / k.r), tu: () => void nimmFlasche(x.i) })),
      her = k.fang.filter((x) => x.w < 0).map((x) => ({ w: k.start + x.w + 0.1 / k.r, tu: () => void nimmFlasche(x.i) }));
    await b.kreise(M, k.r, k.start, k.start + k.links, { tempo, halte: hin });
    if (!nochDa(m)) return;
    if (!k.rund) {
      await stosse();
      if (!nochDa(m)) return;
      b.munter();
      await b.kreise(M, k.r, k.start + k.links, k.start, { tempo: tempo * 1.7, spurAn: false });
      if (!nochDa(m)) return;
      b.trenneSpur();
      if (k.rechts > 0.02) await b.kreise(M, k.r, k.start, k.start - k.rechts, { tempo, halte: her });
      if (!nochDa(m)) return;
      await stosse();
      if (!nochDa(m)) return;
    }
    b.fuehreNach([]);
    fertig({ art: "kette", nr: st.nr, k, tuerme: [...st.tuerme] });
  }

  // ---------- Nach der Fahrt
  function fertig(fa) {
    if (nur !== null || r.fuehrt()) return void (phase = "ende"); // Einführung: geht dort weiter
    st.fahrten = [...(st.fahrten ?? []), fa];
    if (st.geholt >= lage.ziel) return geschafft(fa);
    if (st.nr + 1 >= lage.fahrten.length) return verfehlt(fa);
    // Ob das Ziel mit der nächsten Fahrt noch zu schaffen ist, sagt das Spiel erst am Ende
    const alt = st;
    st = { ...kopie(st), nr: st.nr + 1, vorher: [...st.tuerme], p: null, fahrten: alt.fahrten };
    if (plan().art === "kette") st.tuerme = [null];
    hilfe();
    b.neueFahrt();
    phase = "bauen";
    alle(3).forEach((k) => (st.tuerme[k] ?? null) === null && alt.tuerme[k] !== undefined && void b.setzTurm(k, null));
    void b.heim(false);
    zeigePult();
    r.satz(aufgabe());
    if (plan().art === "kette" && level.neu && !r.lies().kette) (r.merke({ kette: 1 }), void r.karte(level.neu, { knopf: "Alles klar" }));
  }
  /** Echte Konstruktion über dem Meer: Bögen, Mittelsenkrechte, rechter Winkel, gleiche Hälften */
  function zeichneWeg(fa) {
    const Z = b.zeichne;
    if (fa.art === "kette") {
      Z.kreis(fa.k.mitte, fa.k.r, { striche: 0 });
      Z.strecke(fa.k.mitte, lage.flaschen[fa.k.fang[0]?.i] ?? st.p, 0);
      return;
    }
    const T = fa.tuerme.map((i) => lage.inseln[i]);
    if (fa.gabel) {
      Z.kreis(fa.gabel, abstand(fa.gabel, T[0]));
      T.forEach((t, k) => Z.strecke(fa.gabel, t, k));
      Z.punkt(fa.gabel, 0.1);
      return;
    }
    const [A, B] = T,
      m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2],
      l = abstand(A, B),
      u = [(B[0] - A[0]) / l, (B[1] - A[1]) / l],
      n = [-u[1], u[0]],
      h = Math.max(0.9, Math.min(2.6, l * 0.42));
    Z.hell(A, m);
    Z.hell(m, B);
    for (const v of [-1, 1]) {
      const s = [m[0] + n[0] * h * v, m[1] + n[1] * h * v];
      if (s[0] < -0.6 || s[1] < -0.6 || s[0] > FELD.b + 0.6 || s[1] > FELD.h + 0.6) continue;
      Z.bogen(A, s);
      Z.bogen(B, s);
    }
    Z.linie(fa.teile[0].von, fa.teile[0].bis, 0xfff3d2, 0.03, 0.8);
    Z.rechterWinkel(m, u, n);
  }
  const merksatz = (fa) =>
    fa.art === "kette" ? "Alle Punkte auf diesem Kreis sind gleich weit vom Turm weg."
      : fa.gabel ? "Die Gabelung ist der Umkreismittelpunkt: Alle drei Türme sind gleich weit weg."
        : `Auf der Mittelsenkrechten ist jeder Punkt von ${f(0)} und ${f(1)} gleich weit weg.`;
  function geschafft(fa, still = false) {
    phase = "ende";
    if (!still) {
      r.klang.jubel();
      b.jubel();
      if (!gemeldet) melde("geschafft");
      gemeldet = true;
      if (level.zufall) r.merke({ naechte: (r.lies().naechte ?? 0) + 1 });
    }
    danach = abfahrten[0];
    zeichneWeg(fa);
    wiederZeichnen = () => geschafft(fa, true);
    const n = r.lies().naechte ?? 0;
    r.ende({
      titel: `${flaschen(st.geholt)} an Bord`,
      text: `<p>${merksatz(fa)}</p><p>${versuche ? `Geschafft im ${versuche + 1}. Versuch. ` : ""}${
        st.geholt >= bestwert() ? "Mehr geht in dieser Nacht nicht." : `Mit einer anderen Fahrt sind ${flaschen(bestwert())} möglich.`}${
        level.zufall && n > 1 ? ` Geschaffte Nächte: ${n}.` : ""}</p>`,
      knoepfe: [
        { text: "Noch einmal", tu: () => ((versuche = 0), vonVorn()) },
        level.zufall ? { text: "Neue Nacht", haupt: true, tu: () => beginne(neueSaat()) }
          : { text: ort.letztes ? "Zur Übersicht" : "Weiter", haupt: true, tu: () => r.melde.weiter?.() },
      ],
      fest: true,
    });
    zeigePult();
  }
  /** Der wirkliche Grund für eine Fahrt, mit Zahlen und im Bild */
  function grund(fa, kurz = false) {
    const Z = b.zeichne,
      vor = abfahrten[fa.nr],
      knapp = (a, c) => (!kurz && Math.abs(a - c) < 0.5 ? "Knapp vorbei. " : "");
    if (fa.art === "kette") {
      const M = fa.k.mitte,
        weg = fa.k.fang.map((x) => x.i),
        x = vor.frei.filter((i) => !weg.includes(i)).map((i) => ({ i, d: abstand(lage.flaschen[i], M) }))
          .sort((x, y) => Math.abs(x.d - fa.k.r) - Math.abs(y.d - fa.k.r))[0];
      if (!x) return "";
      const q = lage.flaschen[x.i];
      Z.ring(q);
      Z.strecke(M, q, 0, 0);
      Z.mass(M, q, 0);
      if (Math.abs(x.d - fa.k.r) <= FANG) return "Die markierte Flasche liegt auf dem Kreis, aber davor lag Land oder der Rand.";
      return `${knapp(x.d, fa.k.r)}Die Kette war ${kaestchen(fa.k.r)} Kästchen lang, `
        + `die markierte Flasche ist ${kaestchen(x.d)} Kästchen vom Turm weg.`;
    }
    const x = warum(lage, fa.tuerme, fa.zweig, vor.frei, lage.fahrten[fa.nr].fest?.length ?? 0);
    if (!x) return "";
    if (x.art === "seite") {
      Z.linie(x.teil.von, x.teil.bis, undefined, 0.035, 0.75);
      x.flaschen.forEach((i) => Z.ring(lage.flaschen[i]));
      const n = x.flaschen.length,
        dann = st.geholt + x.mehr;
      return `Auf der anderen Seite der Gabelung ${n === 1 ? "lag 1 Flasche" : `lagen ${n} Flaschen`}. ${
        lage.fahrten[1] ? "" : dann >= lage.ziel ? "Deine Türme passen schon." : `Damit wären es ${dann} gewesen.`}`;
    }
    if (x.art === "land") {
      Z.linie(x.teil.bis, x.teil.ganz, undefined, 0.035, 0.75);
      x.flaschen.forEach((i) => Z.ring(lage.flaschen[i]));
      const was = lage.inseln.some((q) => gleich(q, x.land)) ? "Eine Insel" : "Ein Felsen";
      return `${was} lag im Weg. Dahinter ginge es noch zu ${flaschen(x.flaschen.length)}.`;
    }
    const q = lage.flaschen[x.i],
      [i, j] = x.teil.paar;
    Z.ring(q);
    for (const k of [i, j]) {
      const T = lage.inseln[fa.tuerme[k]];
      Z.strecke(q, T, k, 0);
      Z.mass(q, T, k);
    }
    return `${knapp(x.a, x.b)}Die markierte Flasche ist ${kaestchen(x.a)} Kästchen von ${f(i)} weg und ${kaestchen(x.b)} von ${f(j)}. ${
      x.a < x.b ? f(i) : f(j)} steht ihr näher.`;
  }
  function verfehlt(fa, still = false) {
    phase = "ende";
    if (!still) {
      versuche++;
      melde("versuch");
      r.klang.schade();
      b.traurig();
    }
    wiederZeichnen = () => verfehlt(fa, true);
    // Lag es an der ersten Fahrt? Dann war das Ziel mit der zweiten nicht mehr zu schaffen
    const vor = abfahrten[1],
      drin = vor ? vor.geholt + bestes(lage, 1, vor.frei, vor.vorher).wert : 0,
      geht = drin >= lage.ziel;
    danach = geht ? vor : abfahrten[0];
    let text = "";
    if (vor && !geht) {
      text = `Nach Fahrt 1 waren höchstens ${flaschen(drin)} möglich. `;
      if (st.geholt === drin) {
        fa = st.fahrten[0];
        alle(3).forEach((k) => b.stellTurm(k, fa.tuerme[k] ?? null));
      }
    }
    r.ende({
      titel: `${st.geholt} von ${flaschen(lage.ziel)}`,
      text: `<p>${text}${grund(fa, !!text)}</p>`,
      fest: true,
      knoepfe: geht
        ? [{ text: "Von vorn", tu: () => vonVorn() }, { text: "Fahrt 2 noch einmal", haupt: true,
          tu: () => ((st = { ...kopie(vor), fahrten: st.fahrten.slice(0, 1) }), planen()) }]
        : [{ text: "Noch einmal", haupt: true, tu: () => vonVorn() }],
    });
    zeigePult();
  }

  // ---------- Einführung, immer in der ersten Nacht
  async function erklaere() {
    const erstes = KAPITEL[0].level[0];
    if (!probe && level.id !== erstes.id) {
      const da = phase === "bauen" ? st : phase === "ende" ? null : abfahrten[st.nr];
      probe = { level, ort, saat, stand: da ? kopie(da) : null, abfahrten };
      level = erstes;
    }
    beginne(1);
    if (probe) r.titel(level.name);
    const [ERSTE, ZWEITE] = [4, 0]; // Inseln der ersten Fahrt, sie bringt 2 Flaschen
    nur = ERSTE;
    const rund = (x) => (r.$("ring").style.borderRadius = x ? "" : "0.95rem"),
      m = level,
      gut = await r.fuehre([
        {
          text: "Piet fischt nachts Flaschenpost. Den Weg zeigen ihm zwei Leuchttürme. Stell den ersten auf diese Insel.",
          ziel: () => b.flaeche(lage.inseln[ERSTE], 0.62),
          fertig: () => st.tuerme[0] === ERSTE,
        },
        { text: "Stell den zweiten Turm auf diese Insel.", ziel: () => b.flaeche(lage.inseln[ZWEITE], 0.62),
          start: () => (nur = ZWEITE), fertig: () => st.tuerme[1] === ZWEITE },
        { text: "Lass Piet ablegen. Achte auf die beiden Strecken vom Boot zu den Türmen.", ziel: () => (phase === "bauen" ? los : null),
          start: () => ((nur = -1), rund(false)),
          fertig: () => phase === "ende" },
        { text: "Beide Strecken waren immer gleich lang. So fährt Piet: Er bleibt von beiden Türmen gleich weit weg.",
          start: () => zeichneWeg({ art: "tuerme",
          teile: [fahrt(lage, st.tuerme).teile[0]], gabel: null, tuerme: st.tuerme }), weiter: "Weiter" },
        { text: "Das waren 2 Flaschen. Für 3 brauchst du eine andere Insel. Tippe einen Turm an, um ihn wegzunehmen.", weiter: "Los geht es",
          start: () => ((nur = null), vonVorn([ERSTE, ZWEITE])) },
      ]);
    rund(true);
    if (level !== m && !probe) return;
    nur = null;
    if (probe) return zurueck();
    if (!gut && phase !== "bauen") vonVorn();
  }
  function zurueck() {
    const p = probe;
    probe = null;
    ({ level, ort } = p);
    beginne(p.saat);
    if (p.stand) (st = p.stand), (abfahrten = p.abfahrten), planen();
  }

  // ---------- Drehen des Geräts
  b.beiUmbau(() => {
    if (phase === "weg") return;
    lauf++;
    w.stopp();
    b.baue(lage);
    const zeig = wiederZeichnen;
    if (phase === "ende" && zeig) {
      b.zeigFlaschen(st.frei);
      b.lade(st.geholt);
      alle(3).forEach((k) => b.stellTurm(k, st.tuerme[k] ?? null));
      void b.heim();
      b.merke(tippPunkte);
      return zeig();
    }
    const unterwegs = phase !== "bauen" && abfahrten[st.nr];
    if (unterwegs) st = kopie(abfahrten[st.nr]);
    planen();
    if (unterwegs) r.satz("Beim Drehen ist Piet umgekehrt. Deine Türme stehen noch, leg wieder ab.", true);
  });

  /** Karte beim Bedienfeld statt über dem Meer */
  r.karteOrt((breite) => {
    const blatt = r.$("blatt"),
      B = blatt.clientWidth,
      H = blatt.clientHeight,
      p = r.$("pult"),
      k = r.$("karte"),
      o = blatt.getBoundingClientRect(),
      feld = r.$("feld").getBoundingClientRect(),
      unten = p.offsetTop + p.offsetHeight;
    if (B > H && H < 500) {
      k.style.width = p.offsetWidth + "px";
      return { x: p.offsetLeft, y: p.offsetTop, b: p.offsetWidth };
    }
    if (B < H) {
      k.style.width = p.offsetWidth + "px";
      const frei = feld.height ? feld.top - o.top - 4 : unten;
      return { x: p.offsetLeft, y: frei - k.offsetHeight, b: p.offsetWidth };
    }
    const b2 = Math.min(feld.left - o.left - p.offsetLeft - 16, 40 * parseFloat(getComputedStyle(blatt).fontSize)) || breite;
    k.style.width = b2 + "px";
    return { x: feld.left - o.left - b2 - 12, y: unten - k.offsetHeight, b: b2 };
  });

  // ---------- Tipps: Stufe 2 zeigt Flaschen, die zusammenpassen, Stufe 3 einen Teil der Aufstellung
  function tippe(stufe) {
    const s = phase === "bauen" ? st : phase === "ende" ? danach : null;
    if (!s) return phase === "gabel" ? "Zähle auf beiden Seiten die Flaschen, die genau auf dem Weg liegen."
      : "Sieh zu, welche Flaschen Piet erreicht und welche nicht.";
    const x = rat(lage, s);
    if (!x) return "Mit den übrigen Flaschen reicht es nicht mehr. Wähle über „?“ den Eintrag „Von vorn“.";
    const zwei = x.flaschen.length > 1,
      F = x.flaschen.map((i) => ({ q: lage.flaschen[i], rad: 0.46 })),
      zeig = (l) => b.merke((tippPunkte = l));
    if (x.r) {
      zeig(F);
      if (stufe === 2) return zwei ? "Die markierten Flaschen liegen auf demselben Kreis um eine Insel. Suche die Insel."
        : "Die markierte Flasche ist mit der Kette zu erreichen.";
      return `Die Kette muss ${kaestchen(x.r)} Kästchen lang sein. Suche die Insel, zu der das passt.`;
    }
    if (stufe === 2) {
      zeig(F);
      return zwei ? "Die markierten Flaschen liegen auf einem gemeinsamen Weg. Suche zwei Inseln, die zu beiden passen."
        : "Die markierte Flasche lohnt sich. Suche zwei Inseln, die gleich weit von ihr weg sind.";
    }
    if (x.bleibt !== undefined) {
      zeig(F);
      return `${f(x.bleibt)} kann stehen bleiben. Setz ${f(x.k)} so um, dass die ${
        zwei ? "markierten Flaschen auf dem Weg liegen" : "markierte Flasche auf dem Weg liegt"}.`;
    }
    zeig([...F, { q: lage.inseln[x.insel], rad: 0.8 }]);
    return `Stell ${f(x.k)} auf die markierte Insel. Miss von dort zu ${zwei ? "den markierten Flaschen" : "der markierten Flasche"}.`;
  }
  function hilfe() {
    tippFahrt = st.nr;
    b.merke((tippPunkte = []));
    r.hilfe({}); // neue Lage: wieder bei der ersten Stufe anfangen
    r.hilfe({
      tipp: [level.tipp, { text: () => tippe(2) }, { text: () => tippe(3) }],
      erklaerung: () => void erklaere(),
      mehr: [{ text: "Von vorn", tu: neuBeginnen }],
    });
  }

  const spiel = {
    starte(l, o = {}) {
      lauf++;
      w.stopp();
      probe = null;
      nur = null;
      r.karteZu();
      level = l;
      ort = o;
      versuche = 0;
      beginne(l.zufall ? neueSaat() : 1);
      if (o.erklaeren) void erklaere();
      else if (l.neu && lage.fahrten.at(-1).art !== "kette") {
        const schon = r.lies().neu ?? [];
        if (!schon.includes(l.id)) (r.merke({ neu: [...schon, l.id] }), void r.karte(l.neu, { knopf: "Alles klar" }));
      }
    },
    beende() {
      lauf++;
      phase = "weg";
      b.beende();
    },
    // nur für Prüfungen im Browser
    probe: {
      stand: () => ({ level: level?.id, phase, nr: st.nr, tuerme: [...st.tuerme], geholt: st.geholt, ziel: lage.ziel, zirkel: st.zirkel, misst,
        versuche, saat, hoch: b.hoch(),
        p: st.p, bereit: phase === "bauen" && bereit() }),
      raffer: (x) => w.raffer(x),
      lage: () => lage,
      schirm: (q) => b.schirm(q),
      kaestchen: () => b.kaestchen(),
      saat: (s) => beginne(s),
      zeichnet: () => ({ ...w.renderer.info.render, ...w.renderer.info.memory }),
      bestes: () => bestes(lage),
      /** eine Aufstellung fahren: Türme, Zweig oder Kettenpunkt */
      async fahre(tuerme, zweig = 0, p = null) {
        if (plan().art === "kette") {
          if (st.tuerme[0] !== null) tippeTurm(0);
          tippeInsel(tuerme[0]);
          setzKette(p);
        } else tuerme.forEach((i, k) => {
          if (st.tuerme[k] === i) return;
          if (st.tuerme[k] !== null) tippeTurm(k);
        }), tuerme.forEach((i) => st.tuerme.includes(i) || tippeInsel(i));
        const lief = legAb();
        while (phase === "fahrt" || phase === "gabel") {
          if (phase === "gabel" && wahl) wahl.nimm(zweig);
          await new Promise((o) => setTimeout(o, 30));
        }
        await lief;
      },
      async loese() {
        for (;;) {
          const z = bestes(lage, st.nr, st.frei, st.vorher).zuege[0];
          // bei zweien ist die Reihenfolge gleich, beim Umsetzen muss der stehende Turm seinen Platz behalten
          let t = z.tuerme;
          if (plan().umsetzen) t = st.vorher.map((v) => (t.includes(v) ? v : t.find((x) => !st.vorher.includes(x))));
          await spiel.probe.fahre(t, z.zweig, z.p);
          if (phase === "ende") return;
          await new Promise((o) => setTimeout(o, 60));
        }
      },
    },
  };
  return spiel;
}
