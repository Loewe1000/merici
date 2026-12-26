// Bühne: ein Garten in Metern, durch den der Wichtel von Etappe zu Etappe geht. Die Dinge stehen, nur die Kamera fährt mit und geht heraus und heran.
// Gerechnet wird das, indem die Gruppe `welt` um den Bildausschnitt verkleinert und verschoben wird (1 Bühneneinheit = S Meter).
// Vor jedem Gang steht der ganze Film fest (film.js), beim Abspielen wird nur noch zwischen seinen Bildern gemischt.
import * as THREE from "three";
import { baueWichtel } from "./figuren.js";
import { dreheFilm, HALTUNG } from "./film.js";
import { baueNatur, baueWeg } from "./natur.js";
import { baueBogen, baueFaehnchen, baueKirsche, baueLoch, baueMauer, baueTeich, baueZiel } from "./stationen.js";
import { BOGEN, etappen, MAUER, planBlick, rechts, WEG, winzig } from "./strecke.js";

const klemm = (x, a, b) => Math.max(a, Math.min(b, x)),
  LILA = [0xc7a7f2, 0xf4e9ff, 0x8a63c9, 0xf6d58a],
  BLICK = [-0.24, 0.27, 1], // von der Mitte zur Kamera
  HOCH = 2.35, // Höhe des Bilds in Bühneneinheiten
  TEMPO = 1.2,
  FAHNE = 0.42, // Höhe des Fähnchens an winzigen Hindernissen, in Wichtelgrößen
  UNTEN = -1e5; // Was noch nicht zu sehen sein soll, liegt tief unter der Wiese. So ist es schon gezeichnet, wenn es gebraucht wird

export function baueSzene(r, w) {
  const boden = new THREE.Mesh(
    new THREE.CircleGeometry(160, 48),
    new THREE.MeshStandardMaterial({ color: 0x93bd62, roughness: 1 }),
  );
  boden.rotation.x = -Math.PI / 2;
  boden.receiveShadow = true;
  boden.renderOrder = -2;
  w.szene.add(boden);
  const wichtel = [baueWichtel(0), baueWichtel(1)],
    buehne = new THREE.Group(), // wackelt, wenn ein Riese auftritt
    welt = new THREE.Group(),
    natur = baueNatur(),
    weg = baueWeg(0xf0dcb0),
    funken = baueFunken(260),
    schilder = new Map();
  buehne.add(welt);
  welt.add(natur.gruppe, weg.ding, funken.ding, ...wichtel.map((x) => x.ding));
  w.szene.add(buehne);

  // ---- Zustand
  let garten = null,
    folge = [],
    sicht = { b: 5, h: HOCH },
    leiste = 0, // so viel Platz oben gehört den Rechnungen
    strecke = [], // Etappen aus strecke.js
    bauten = [], // je Etappe { gruppe, bogen, teile }
    ziel = null,
    filme = [], // je gegangener Etappe ihr Film
    jetzt = null, // läuft gerade: { film, i, t, tempo, fertig }
    eilig = false,
    gewaehlt = null,
    vor = null; // schon vorbereitet, solange der Wichtel noch wartet: { text, strecke, plan } oder { text, film }
  const da = { kam: { l: 0, cx: 0, beben: 0, vl: 0, vo: 0 }, bogen: { x: 0, h: 1, hoch: 1, haut: 1 }, teile: {}, leute: [] };

  w.jeBild((dt, t) => {
    if (!garten) return;
    if (jetzt) spiele(dt);
    raeumeMuster();
    da.leute.forEach((p, k) => wichtel[k].tick(t, p));
    const S = Math.exp(da.kam.l);
    welt.scale.setScalar(1 / S);
    welt.position.x = -da.kam.cx / S;
    buehne.position.y = w.ruhig ? 0 : Math.abs(Math.sin(t * 28)) * 0.05 * da.kam.beben; // nur nach oben, sonst taucht der Weg in den Boden
    natur.jeBild(S);
    funken.jeBild(dt);
    faerbe(dt);
    stelleSchilder();
  });
  /** Haut des Bogens: blass, solange nichts gewählt ist */
  const VIOLETT = new THREE.Color(0xc9adf3),
    BLASS = new THREE.Color(0xf3ecfa);
  function faerbe(dt) {
    if (jetzt?.fertig) return;
    const b = bauten[strecke.length - 1]?.bogen;
    if (b) b.haut.material.color.lerp(gewaehlt ? VIOLETT : BLASS, 1 - Math.exp(-dt * 12));
  }

  // ---- Abspielen
  function spiele(dt) {
    const j = jetzt,
      vorher = j.t;
    j.t = klemm(j.t + dt * j.tempo * (j.tempo > 0 && eilig ? 2.3 : 1), 0, j.film.dauer);
    zeige(j.i, j.film, j.t);
    if (j.tempo > 0) for (const e of j.film.ereignisse) if (e.t > vorher && e.t <= j.t) hoere(e, j.i);
    if (j.fertig && (j.tempo > 0 ? j.t >= j.film.bereit : j.t <= 0)) {
      const f = j.fertig;
      j.fertig = null;
      if (j.tempo < 0) jetzt = null;
      f();
    }
    if (jetzt === j && j.t >= j.film.dauer) jetzt = null;
  }
  function zeige(i, film, t) {
    film.zeige(t, da);
    const b = bauten[i];
    b.bogen.ding.position.x = da.bogen.x;
    const g = da.bogen.h * BOGEN,
      breit = g / Math.sqrt(da.bogen.hoch);
    b.bogen.ding.scale.set(breit, g * da.bogen.hoch, breit);
    b.bogen.haut.material.opacity = 0.9 * da.bogen.haut;
    b.fahne?.scale.setScalar(Math.max(1e-6, FAHNE * da.bogen.h * film.fahne(da.bogen.h))); // verwandelt sich mit, sonst stünde neben dem Winzling ein Mast
    b.teile?.blaetter?.forEach((x, k) => (x.position.y = 0.05 + da.teile["a" + k]));
    if (b.teile?.frucht) {
      const f = b.teile.frucht,
        q = da.teile;
      f.position.set(q.fx, 1.12 + q.fy, q.fz);
      f.scale.setScalar(Math.max(0.001, q.fs));
      f.rotation.z = q.ast * 1.5;
      b.teile.ast.rotation.z = q.ast * 0.12;
    }
    einblenden(i, t >= film.einblenden);
    // Alles Vorige liegt beim Warten links neben dem Bild. Stünde der Riese oder sein Bogen gleich mitten darin, ist es dann fort
    b.gruppe.position.y = 0;
    for (let k = 0; k < i; k++) bauten[k].gruppe.position.y = t > 0 && film.imWeg[k] || filme.some((f, j) => j > k && j < i && f.imWeg[k]) ? UNTEN : 0;
  }
  /** der nächste Platz (oder das Ziel) und der Weg dorthin */
  let blende = "";
  function einblenden(i, an) {
    if (blende === i + "," + an) return;
    blende = i + "," + an;
    const naechster = strecke[i].danach?.ziel !== undefined ? ziel : bauten[i + 1]?.gruppe;
    if (naechster) naechster.position.y = an ? 0 : UNTEN;
    legeWeg(an ? i + 1 : i);
  }

  // ---- Klang und Funken
  const hell = (h, von, bis, hoch) => klemm(von * h ** -0.42, bis, hoch);
  function hoere(e, i) {
    const p = da.leute[e.k] ?? da.leute[0],
      k = r.klang,
      S = Math.exp(da.kam.l),
      gross = klemm(Math.log10(p.h / 2) / 2, 0, 1),
      wasser = [0xbfe6ea, 0x8fd0d8, 0xffffff],
      staub = (n, v) => !w.ruhig && funken.streue(p.x, 0.02 * p.h, p.z, [0xf7ead0, 0xe6d3a8], { n, v: v * S, s: 0.075 * S, g: 3 * S, hoch: 0.4 });
    if (e.art === "tritt") {
      k.ton(hell(p.h, 260, 45, 1500), { dauer: 0.07 + gross * 0.12, staerke: 0.05 + gross * 0.16, art: "triangle", bis: hell(p.h, 180, 35, 1100) });
      if (p.h >= 8) staub(4, 0.8);
    } else if (e.art === "zauber") {
      bei.zauber?.();
      k.glocke(e.auf ? 440 : 990);
      k.ton(e.auf ? 220 : 700, { dauer: e.dauer * 0.9, bis: e.auf ? 70 : 2100, staerke: 0.12, art: "triangle" });
      funken.streue(strecke[i].e.bogen, 0.9 * p.h, 0, LILA, { n: 34, v: 2.4 * S, s: 0.075 * S, g: 1.4 * S, hoch: 0.5, dauer: 0.9 });
    } else if (e.art === "fertig") bei.fertig?.();
    else if (e.art === "lande") {
      if (p.h >= 8) (k.wumms(), staub(14, 1.8));
      else k.ton(hell(p.h, 200, 60, 900), { dauer: 0.1, staerke: 0.1 * (e.stark ?? 1), art: "triangle" });
    } else if (e.art === "griff") k.ton(hell(p.h, 330, 70, 1300), { dauer: 0.06, staerke: 0.08, art: "triangle" });
    else if (e.art === "rutscht") k.rausch({ dauer: 0.3, staerke: 0.07, von: hell(p.h, 900, 200, 3000) });
    else if (e.art === "stoss") (p.h >= 8 ? k.wumms() : k.klack(), funken.streue(p.x + 0.12 * p.h, 0.95 * p.h, 0.1 * p.h, [0xf6d58a, 0xffffff, 0xd7cbb8], { n: 9, v: 1.1 * S, s: 0.06 * S, g: 3 * S }));
    else if (e.art === "rose") {
      k.ton(hell(p.h, 500, 90, 1600), { dauer: 0.09, staerke: 0.09, art: "sine" });
      const x = strecke[i].e.X + (e.i - 1) * 0.92 * strecke[i].e.U;
      funken.streue(x, 0.05 * strecke[i].e.U, 0.2 * strecke[i].e.U, wasser, { n: 6, v: 0.8 * S, s: 0.05 * S, g: 6 * S });
    } else if (e.art === "platsch") {
      k.platsch();
      funken.streue(p.x, 0.05 * p.h, 0.1 * p.h, wasser, { n: 26, v: (1.5 + e.stark) * S, s: 0.075 * S, g: 7 * S, dauer: 0.8 });
    } else if (e.art === "pflueckt") {
      k.fang(5);
      funken.streue(p.x, strecke[i].e.A, 0, [0xb3203c, 0xf6a5b0, 0x86b955], { n: 14, v: 1.4 * S, s: 0.065 * S, g: 6 * S });
    } else if (e.art === "ziel") {
      k.jubel();
      for (const x of [-0.8, 0.8])
        funken.streue(p.x + x * S, 1.7 * S, -0.2 * S, [0xc4374a, 0xf2c14e, 0x2f7f83, 0xfff6e6, 0x8a63c9], { n: 45, v: 2.6 * S, s: 0.085 * S, g: 2.8 * S, dauer: 1.9 });
    }
  }
  const bei = {};

  // ---- Schilder aus HTML, folgen Orten in der Welt
  function stelleSchilder() {
    const f = r.frei();
    for (const s of schilder.values()) {
      let p = s.oben ? s.drueber.ort() : s.ort();
      s.el.style.visibility = p ? "" : "hidden";
      s.da = null;
      if (!p) continue;
      if (!s.b) {
        s.b = s.el.offsetWidth;
        s.h = s.el.offsetHeight;
        // Zu breit für die Öffnung des Bogens: Dann steht es darüber. Das bleibt so, auch wenn die Kamera heranfährt
        s.oben = !!s.drueber && s.b > s.drueber.breit();
        s.el.classList.toggle("oben", s.oben);
        if (s.oben) p = s.drueber.ort();
      }
      // mehrere Orte zur Wahl: der erste, an dem kein früheres Schild verdeckt wird
      let wie = Infinity;
      for (const ort of [p].flat()) {
        const q = w.schirm(ort);
        let x = q.x - s.b / 2,
          y = q.y - s.h * (s.oben ? 1 : s.anker);
        if (s.halten) ((x = klemm(x, f.x + 4, f.x + f.b - s.b - 4)), (y = klemm(y, f.y + leiste + 2, f.y + f.h - s.h - 4)));
        const deckt = Array.isArray(p) ? verdeckt(s, x, y) : 0;
        if (deckt < wie) ((wie = deckt), (s.da = { x, y }));
        if (!wie) break;
      }
      s.el.style.transform = `translate(${s.da.x.toFixed(1)}px, ${s.da.y.toFixed(1)}px)`;
    }
  }
  function verdeckt(s, x, y) {
    let summe = 0;
    for (const a of schilder.values()) {
      if (a === s) break;
      if (!a.da) continue;
      const b = Math.min(x + s.b, a.da.x + a.b) - Math.max(x, a.da.x) + 4,
        h = Math.min(y + s.h, a.da.y + a.h) - Math.max(y, a.da.y) + 2;
      if (b > 0 && h > 0) summe += b * h;
    }
    return summe;
  }
  /** html(): so lässt sich das Schild in anderer Schreibweise neu beschriften; leer entfernt es. ort(): Punkt, null (unsichtbar) oder Punkte zur Wahl. anker: 0 = hängt unter dem Punkt, 1 = steht darüber. halten: bleibt im Bild. drueber: { breit(), ort() } für ein Schild, das in den Bogen gehört, aber breiter sein kann */
  function schild(id, html, ort, { klasse = "", anker = 1, halten = false, drueber = null } = {}) {
    let s = schilder.get(id);
    if (!html?.()) {
      s?.el.remove();
      schilder.delete(id);
      return;
    }
    if (!s) {
      s = { el: document.createElement("div") };
      r.$("schilder").append(s.el);
      schilder.set(id, s);
    }
    Object.assign(s, { html, ort, anker, halten, drueber, b: 0, h: 0, oben: false });
    s.el.className = "schild " + klasse;
    s.el.innerHTML = html();
    stelleSchilder();
  }
  function neuBeschriftet() {
    for (const s of schilder.values()) ((s.el.innerHTML = s.html()), (s.b = s.h = 0));
    stelleSchilder();
  }
  function alleSchilderWeg() {
    for (const s of schilder.values()) s.el.remove();
    schilder.clear();
  }
  // ---- Garten bauen
  /** Bühne an Fenster und Bedienfeld anpassen: Das Rechteck sicht füllt die freie Fläche genau aus */
  function miss() {
    const f = r.frei(),
      eng = Math.min(f.b, f.h) < 420,
      rand = [leiste + (eng ? 24 : 34), 4, eng ? 34 : 46, 4],
      B = Math.max(40, f.b - 8),
      H = Math.max(40, f.h - rand[0] - rand[2]);
    let b = (HOCH * B) / H;
    for (let i = 0; i < 5; i++) {
      void w.zeige({ min: [-b / 2, 0, 0], max: [b / 2, HOCH, 0], richtung: BLICK, rand });
      const l = w.schirm([-b / 2, 0, 0]),
        o = w.schirm([-b / 2, HOCH, 0]),
        q = w.schirm([b / 2, 0, 0]),
        o2 = w.schirm([b / 2, HOCH, 0]);
      b *= B / (Math.max(q.x, o2.x) - Math.min(l.x, o.x)) / (H / (Math.max(l.y, q.y) - Math.min(o.y, o2.y)));
      b = klemm(b, 1.2, 16);
    }
    return { b, h: HOCH, px: H / HOCH, tief: w.kamera.position.length() };
  }
  function leereWelt() {
    vergiss();
    for (const b of bauten) w.entsorge(b.gruppe);
    if (ziel) w.entsorge(ziel);
    bauten = [];
    ziel = null;
    blende = "";
  }
  /** Bogen und Hindernis einer Etappe. kam: Kamera, wenn es erscheint. Dann darf nichts davon schon ins Bild ragen → { gruppe, bogen, teile, fahne } */
  function baueEtappe(e, kam = null) {
    const gruppe = new THREE.Group(),
      bogen = baueBogen();
    bogen.haut.material.color.copy(BLASS);
    bogen.ding.position.x = e.bogen;
    bogen.ding.scale.setScalar(e.h * BOGEN);
    gruppe.add(bogen.ding);
    let ding,
      fahne = null,
      teile = null;
    if (e.art === "mauer") {
      // Nach hinten wird das Bild breiter: So schräg läuft sein rechter Rand vom Weg weg
      const schraeg = sicht.b / 2 / w.kamera.position.length() + 0.25,
        luft = kam ? (e.nah - kam.cx) / e.A - (sicht.b / 2) * (Math.exp(kam.l) / e.A) : 9;
      ding = baueMauer(e.A, klemm(luft / (schraeg + MAUER), 0.4, 3), schraeg + 0.06);
    }
    else if (e.art === "loch") ding = baueLoch(e.A);
    else {
      teile = e.art === "teich" ? baueTeich() : baueKirsche();
      ding = teile.ding;
    }
    ding.position.x = e.X;
    ding.scale.setScalar(e.U);
    gruppe.add(ding);
    if (e.art !== "mauer") {
      // Für einen Riesen ist es kaum zu sehen: Dann zeigt ein Fähnchen, wo es ist
      fahne = baueFaehnchen();
      fahne.position.set(e.X, 0, -1.9 * e.U);
      fahne.scale.setScalar(winzig(e, e.h) ? FAHNE * e.h : 1e-6);
      gruppe.add(fahne);
    }
    gruppe.traverse((d) => (d.frustumCulled = false)); // sonst käme es erst mitten im Lauf in den Grafikspeicher
    welt.add(gruppe);
    return { gruppe, bogen, teile, fahne };
  }
  /** bis: so viele Etappen sind schon zu sehen (ab 1) */
  function legeWeg(bis) {
    const h0 = strecke[0].e.h,
      punkte = [[strecke[0].e.x0 - 4000 * h0, WEG * h0]];
    let b = 0;
    for (let i = 0; i <= Math.min(bis, strecke.length - 1); i++) {
      const { e, neu, danach } = strecke[i],
        w = WEG * e.h;
      if (i) punkte.push([e.x0 - 0.6 * e.h, b]);
      punkte.push([e.x0 + 0.2 * e.h, w], [e.vorn, w]);
      b = Math.min(e.weg, (e.art === "loch" ? 0.7 : WEG) * e.h);
      punkte.push([e.nah + 0.1 * e.vor, b], [e.fern, b]);
      if (danach?.ziel !== undefined && bis > i) {
        punkte.push([danach.ziel - 0.85 * neu[0], b], [danach.ziel - 0.2 * neu[0], WEG * neu[0]]);
        b = WEG * neu[0];
      }
    }
    const [x] = punkte.at(-1);
    punkte.push([x + 9000 * b, b]);
    weg.lege(punkte);
  }
  /** Was darf wo wachsen? Auf dem Weg nichts, davor nur Kleines, in Hindernissen nichts */
  function frei(x, z, s) {
    let h = strecke[0].e.h;
    for (const { e, neu } of strecke) {
      if (x > e.vorn && neu) h = neu[0];
      else if (x > e.x0 - 0.6 * e.h) h = e.h;
      const qx = x - e.X;
      if (e.art === "mauer" ? Math.abs(qx - (e.berg ? Math.max(0, -0.85 * z) : z * Math.tan(MAUER))) < (e.berg ? 0.58 : 0.5) * e.A + 0.4 * s && z < e.A && z > -3.2 * e.A : Math.abs(qx) < (e.art === "teich" ? 1.85 : 1.25) * e.U + 0.4 * s && z < 1.1 * e.U && z > -1.75 * e.U - 0.4 * s) return true;
      if (Math.abs(x - e.bogen) < 0.8 * e.h && Math.abs(z) < 0.75 * e.h) return true;
    }
    if (amZiel(x, z)) return true;
    return z > 0 ? z < 0.6 * h || s > 0.36 * h : -z < 0.5 * h + 0.3 * s;
  }
  const amZiel = (x, z) => {
    const l = strecke.at(-1),
      h = l.neu?.[0];
    return l.danach?.ziel !== undefined && Math.abs(x - l.danach.ziel) < 0.8 * h && Math.abs(z) < 1.1 * h;
  };
  /** Wäre an dieser Stelle jetzt etwas zu sehen? Hinter dem Nebel und neben dem Bild nicht */
  function zuSehen(x, z, s) {
    const S = Math.exp(da.kam.l),
      D = w.kamera.position.length(),
      px = (x - da.kam.cx) / S,
      pz = z / S,
      ps = s / S;
    if (ps < 0.02) return false;
    const tief = D - pz,
      halb = ps > 1.2 ? 2.1 * ps : 1.4 * ps; // Hügel sind viel breiter als hoch und ragen auch nach vorn aus dem Nebel
    return tief > 0 && tief - halb < 3.6 * D && Math.abs(px + 0.24 * pz) < (sicht.b / 2) * (tief / D) * 1.12 + halb;
  }
  /** Pflanzen für alle Größen, in denen man diese Etappe sieht */
  function pflanze(i, x = strecke[i], sehen) {
    const { e, neu, danach } = x,
      blick = planBlick(e, sicht),
      gleich = [];
    let klein = e.h,
      gross = Math.max(e.h, blick.S),
      von = e.x0,
      bis = rechts(blick, sicht);
    if (neu) {
      klein = Math.min(e.h, neu[0]);
      gross = Math.max(gross, neu[0]);
      von = e.vorn;
      bis = danach.ziel !== undefined ? danach.ziel + 3 * neu[0] : rechts(planBlick(danach.e, sicht), sicht);
      if (danach.e) gross = Math.max(gross, planBlick(danach.e, sicht).S);
    }
    const n = Math.max(1, Math.ceil(Math.log(gross / klein) / Math.log(2.6)));
    for (let k = 0; k <= n; k++) {
      const h = klein * (gross / klein) ** (k / n);
      gleich.push({ h, von: von - 6 * h, bis: bis + 3 * h });
      if (gross / klein < 1.3) break;
    }
    natur.pflanze(gleich, 17 + i * 101 + (neu ? 50 : 0) + Math.round(e.h * 100), frei, sehen);
  }
  /** Der Gang x (Etappe mit neu und danach) als Film, dazu alles, was danach kommt. Es liegt noch unter der Wiese */
  function planeGang(x, kamera = null) {
    const film = dreheFilm({ ...x, sicht, kamera });
    if (x.danach.ziel === undefined) {
      const probe = film.behaelter();
      film.zeige(film.einblenden, probe);
      const naechste = baueEtappe(x.danach.e, probe.kam);
      naechste.gruppe.position.y = UNTEN;
      return { film, naechste };
    }
    const fahnen = baueZiel();
    fahnen.position.set(x.danach.ziel, UNTEN, 0);
    fahnen.scale.setScalar(x.neu[0]);
    fahnen.traverse((d) => (d.frustumCulled = false));
    welt.add(fahnen);
    return { film, fahnen };
  }
  function gehWeiter(i, { film, naechste, fahnen }) {
    filme[i] = film;
    if (naechste) bauten[i + 1] = naechste;
    else ziel = fahnen;
    return film;
  }
  /** Sobald ein Bogen gewählt ist, in Ruhe alles für den Gang vorbereiten. So ruckelt es beim Loslaufen nicht */
  function bereite(text, { groessen, grund, wer }) {
    if (gewaehlt !== text || jetzt?.fertig || vor?.text === text || !garten) return;
    vergiss();
    const i = strecke.length - 1;
    if (grund) return void (vor = { text, film: dreheFilm({ ...strecke[i], neu: groessen, grund, wer, danach: null, sicht }) });
    const neu = etappen(garten, [...folge, text], sicht);
    vor = { text, strecke: neu, plan: planeGang(neu[i]) };
  }
  function vergiss() {
    if (vor?.plan) w.entsorge(vor.plan.naechste?.gruppe ?? vor.plan.fahnen);
    vor = null;
  }
  /** Wartet an der offenen Etappe, ohne Bewegung */
  function steh() {
    const { e, hs } = strecke.at(-1),
      blick = planBlick(e, sicht);
    da.leute = hs.map((h, k) => ({ ...HALTUNG, h, x: e.x0 - k * 0.62 * hs[0], z: k * 0.34 * hs[0], gang: k }));
    Object.assign(da.kam, { l: Math.log(blick.S), cx: blick.cx, beben: 0, vl: 0, vo: 0 });
  }
  /** Alles neu aufbauen: Garten mit den schon gegangenen Bögen */
  function baue() {
    sicht = miss();
    leereWelt();
    natur.leere();
    jetzt = null;
    filme = [];
    strecke = etappen(garten, folge, sicht);
    wichtel.forEach((x, k) => (x.ding.visible = !!garten.start[k]));
    bauten[0] = baueEtappe(strecke[0].e);
    pflanze(0, strecke[0].neu ? { ...strecke[0], neu: null, danach: null } : strecke[0]);
    strecke.forEach((x, i) => {
      if (!x.neu) return;
      gehWeiter(i, planeGang(x));
      zeige(i, filme[i], filme[i].dauer);
      pflanze(i);
    });
    if (!filme[strecke.length - 1]) (steh(), legeWeg(strecke.length - 1));
  }
  function anpassen() {
    for (const s of schilder.values()) s.b = s.h = 0;
    if (!garten) return void (sicht = miss());
    const neu = miss();
    if (Math.abs(neu.b - sicht.b) < 0.01) return;
    // Fenster gedreht oder verschoben: alles für den neuen Ausschnitt, ein laufender Gang geht an derselben Stelle weiter
    const j = jetzt,
      i = j?.i,
      war = j ? j.t / j.film.dauer : 0,
      scheitert = letzter;
    baue();
    if (scheitert) dreheScheitern(scheitert);
    if (!j) return void (scheitert && zeige(strecke.length - 1, filme[strecke.length - 1], 1e9));
    jetzt = { ...j, film: filme[i], t: war * filme[i].dauer };
    zeige(i, filme[i], jetzt.t);
  }
  r.beiMass(anpassen);
  let letzter = null; // gescheiterter Gang, der noch zu sehen ist: { neu, grund, wer }
  function dreheScheitern(x, kamera = null, film = null) {
    const i = strecke.length - 1;
    letzter = x;
    return (filme[i] = film ?? dreheFilm({ ...strecke[i], ...x, danach: null, sicht, kamera }));
  }
  const ab = (i, film, tempo, t) =>
    new Promise((fertig) => {
      eilig = false;
      jetzt = { i, film, t, tempo, fertig };
    });

  const s = {
    schild,
    alleSchilderWeg,
    neuBeschriftet,
    bei,
    /** Platz für die Rechnungen oben im Bild, in Pixeln */
    leiste(h, gleich) {
      const anders = Math.abs(h - leiste) > 1;
      leiste = h;
      if (anders && gleich) anpassen();
    },
    /** Garten zeigen. schon: Bögen, durch die er schon gegangen ist */
    zeige(g, schon = []) {
      garten = g;
      folge = [...schon];
      letzter = gewaehlt = null;
      baue();
      vorab();
    },
    /** schritt: was dieser Bogen bewirkt, wie bei geh() */
    waehle(text, schritt) {
      gewaehlt = text;
      if (text) setTimeout(() => bereite(text, schritt), 40); // erst den Knopf zeigen, dann rechnen
    },
    /** Er geht durch den Bogen. schritt: { groessen in Metern, grund, wer }. Endet, wenn er am nächsten Platz steht oder gescheitert ist */
    geh(text, { groessen, grund, wer }) {
      const i = strecke.length - 1,
        kamera = jetzt ? { ...da.kam } : null;
      const fertig = vor?.text === text ? vor : null;
      if (fertig) vor = null;
      else vergiss();
      // fährt die Kamera noch, muss der Film mitten in ihrer Bewegung beginnen
      if (grund) return ab(i, dreheScheitern({ neu: groessen, grund, wer }, kamera, kamera ? null : fertig?.film), TEMPO, 0);
      letzter = null;
      folge.push(text);
      strecke = fertig?.strecke ?? etappen(garten, folge, sicht);
      blende = "";
      const plan = fertig?.plan ?? planeGang(strecke[i], kamera);
      if (fertig && kamera) plan.film = dreheFilm({ ...strecke[i], sicht, kamera });
      const film = gehWeiter(i, plan);
      pflanze(i, strecke[i], zuSehen);
      zeige(i, film, 0);
      return ab(i, film, TEMPO, 0).then(() => (gewaehlt = null));
    },
    /** nach einem Fehlversuch zurück vor den Bogen */
    async nochmal() {
      const i = strecke.length - 1;
      if (!letzter) return;
      await ab(i, filme[i], -3.6, jetzt?.t ?? filme[i].dauer);
      letzter = gewaehlt = null;
      filme.length = i;
      steh();
    },
    /** eine Etappe zurück */
    async zurueck() {
      const i = strecke.length - 2;
      if (i < 0) return;
      vergiss();
      gewaehlt = null;
      await ab(i, filme[i], -3.6, filme[i].dauer);
      folge.length = i;
      if (bauten[i + 1]) w.entsorge(bauten[i + 1].gruppe);
      bauten.length = i + 1;
      filme.length = i;
      strecke = etappen(garten, folge, sicht);
      blende = "";
      steh();
      legeWeg(i);
    },
    eile() {
      eilig = true;
    },
    // ---- Orte für Schilder, in Bühneneinheiten
    kopf: (k) => () => {
      const p = da.leute[k];
      return p && ort(p.x, p.y + 1.07 * p.h * p.streck, p.z);
    },
    bogenOrt: () => {
      const b = da.bogen,
        e = strecke.at(-1).e,
        j = jetzt?.fertig || letzter;
      return j ? ort(b.x, 0.82 * b.h, 0) : ort(e.bogen, 0.82 * e.h, 0);
    },
    /** über dem Bogen, wenn das Rechenzeichen nicht in die Öffnung passt */
    bogenOben: {
      breit: () => {
        const h = strecke.at(-1).e.h / Math.exp(da.kam.l),
          x = (s) => w.schirm([s * 0.36 * h, 0, 0]).x;
        return x(1) - x(-1) - 6;
      },
      ort: () => {
        const b = da.bogen,
          e = strecke.at(-1).e;
        return jetzt?.fertig || letzter ? ort(b.x, 2.16 * b.h, 0) : ort(e.bogen, 2.16 * e.h, 0);
      },
    },
    grenzeOrt: () => {
      const e = strecke[jetzt?.fertig ? jetzt.i : strecke.length - 1].e,
        S = Math.exp(da.kam.l);
      if (jetzt?.fertig && (e.X - da.kam.cx) / S < -sicht.b / 2) return null; // schon aus dem Bild
      if (e.art !== "mauer") return ort(e.X, 0, (e.art === "teich" ? 1 : 0.42) * e.U);
      // unter dem vorderen Ende. Reicht die Mauer aus dem Bild heraus, an ihrem Fuß neben dem Wichtel
      const z = Math.min(e.heran, 0.5 * S),
        riesig = klemm(e.heran / S / 0.5 - 1, 0, 1);
      return ort(e.X - riesig * e.vor + (e.berg ? 0 : MAUER * z), 0, z);
    },
    /** Rechteck um das Hindernis in Pixeln, für den Ring der Hilfe */
    hindernis() {
      const e = strecke.at(-1).e,
        f = r.frei(),
        vorn = e.art === "mauer" ? Math.min(e.heran, 1.5 * e.h) : e.art === "teich" ? 0.9 * e.U : 0,
        weit = e.art === "mauer" && !e.berg ? Math.min(1.6 * e.A, 5 * e.h) : 0, // die Mauer reicht nach hinten
        ecken = [w.schirm(ort(e.nah - 0.1 * e.U - weit * Math.tan(MAUER), 0, -weit)), w.schirm(ort(e.fern + 0.1 * e.U, e.art === "teich" ? 0.3 * e.U : e.H, 0)), w.schirm(ort(e.fern + 0.1 * e.U, 0, vorn))],
        x0 = klemm(ecken[0].x, f.x + 8, f.x + f.b - 40),
        x1 = klemm(Math.max(ecken[1].x, ecken[2].x), x0 + 30, f.x + f.b - 8),
        y0 = klemm(ecken[1].y, f.y + leiste + 8, f.y + f.h - 40),
        y1 = klemm(ecken[2].y, y0 + 24, f.y + f.h - 8);
      return { x: x0, y: y0, b: x1 - x0, h: y1 - y0 };
    },
    /** Was eine Karte nicht verdecken soll, in Pixeln: Wichtel mit Bogen und das Schild am Hindernis */
    wichtig() {
      if (!garten) return [];
      const { e, hs } = strecke.at(-1),
        lu = w.schirm(ort(e.x0 - (0.35 + (hs.length - 1) * 0.62) * e.h, 0, 0)),
        ro = w.schirm(ort(e.vorn, 1.95 * e.h, 0)),
        aus = [{ x: lu.x, y: ro.y, b: ro.x - lu.x, h: lu.y - ro.y + 8 }],
        g = schilder.get("grenze");
      if (g?.da) aus.push({ x: g.da.x, y: g.da.y, b: g.b, h: g.h });
      return aus;
    },
    raeume() {
      w.stopp();
      gewaehlt = null;
      jetzt = null;
      alleSchilderWeg();
    },
    beende() {
      s.raeume();
      garten = null;
    },
    lage: () => ({ S: Math.exp(da.kam.l), cx: da.kam.cx, x: da.leute.map((p) => p.x), h: da.leute.map((p) => p.h), t: jetzt?.t ?? null, sicht: sicht.b, tief: sicht.tief, px: sicht.px, funken: funken.zahl() }),
  };
  const ort = (x, y, z) => {
    const S = Math.exp(da.kam.l);
    return new THREE.Vector3((x - da.kam.cx) / S, y / S, z / S);
  };
  /** Von allem, was später kommt, eins unter der Wiese mitzeichnen: So sind die Grafikprogramme übersetzt, bevor es losgeht */
  let muster = null,
    musterBilder = 0;
  function vorab() {
    if (muster) return;
    muster = [baueTeich().ding, baueKirsche().ding, baueLoch(2), baueLoch(0.3), baueMauer(0.5), baueMauer(5), baueMauer(100), baueZiel(), baueFaehnchen()];
    for (const m of muster) {
      m.position.y = UNTEN;
      m.traverse((d) => (d.frustumCulled = false));
      w.szene.add(m);
    }
    w.renderer.compile(w.szene, w.kamera);
  }
  function raeumeMuster() {
    if (!muster || musterBilder > 3 || ++musterBilder < 4) return;
    for (const m of muster) w.szene.remove(m); // nicht entsorgen, sonst wären ihre Programme wieder weg
  }
  return s;
}

/** Funken, Staub und Tropfen in Metern: ein Netz mit festem Speicher, im Lauf wird nichts angelegt */
function baueFunken(anzahl) {
  const netz = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }),
      anzahl,
    ),
    d = new THREE.Object3D(),
    f = new THREE.Color(),
    teile = Array.from({ length: anzahl }, () => ({ t: 1, dauer: 0 }));
  let nr = 0,
    lebt = 0;
  netz.frustumCulled = false;
  d.scale.setScalar(0);
  d.updateMatrix();
  for (let i = 0; i < anzahl; i++) (netz.setMatrixAt(i, d.matrix), netz.setColorAt(i, f.set(0xffffff)));
  return {
    ding: netz,
    zahl: () => lebt,
    streue(x, y, z, farben, { n = 20, v = 1, s = 0.1, g = 3, hoch = 0.6, dauer = 0.65 } = {}) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 7,
          q = teile[nr];
        Object.assign(q, { t: 0, dauer: dauer * (0.75 + Math.random() * 0.4), x, y, z, s, g });
        q.vx = Math.cos(a) * v * Math.random();
        q.vy = v * (hoch + Math.random() * 0.6);
        q.vz = (Math.random() * 1.6 - 0.8) * v;
        q.r = Math.random() * 7;
        q.dr = Math.random() * 12 - 6;
        netz.setColorAt(nr, f.set(farben[i % farben.length]));
        nr = (nr + 1) % anzahl;
      }
      netz.instanceColor.needsUpdate = true;
    },
    jeBild(dt) {
      let noch = 0;
      teile.forEach((q, i) => {
        if (q.t >= q.dauer) return;
        q.t += dt;
        const t = q.t,
          k = t / q.dauer;
        d.position.set(q.x + q.vx * t, Math.max(0, q.y + q.vy * t - (q.g / 2) * t * t), q.z + q.vz * t);
        d.rotation.set(q.r + q.dr * t, q.r + q.dr * t, 0);
        d.scale.setScalar(k >= 1 ? 0 : q.s * (k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4));
        d.updateMatrix();
        netz.setMatrixAt(i, d.matrix);
        noch++;
      });
      if (noch || lebt) netz.instanceMatrix.needsUpdate = true;
      lebt = noch;
    },
  };
}
