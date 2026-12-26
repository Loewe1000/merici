// Bühne des Rechenaufzugs: Hotel bei Nacht, Gäste auf Balkonen, Aufzug, Bus. Kennt keine Regeln, nur Etagen.
import * as THREE from "three";
import { baueWelt, KURVE, leinwand } from "../../spielwerk/welt.js";
import { baueBus, baueGast, baueGeist, baueGoldkoffer } from "./figuren.js";
import { BALKON, baueBalkon, baueHaus, baueKabine, baueStadt, LEISTE, SCHACHT } from "./haus.js";

const GROSS = 1.28,
  GEIST = 1.2,
  KLEIN = 0.62,
  IM_BUS = 0.7;
const PLAETZE = [
  [0.62, 0, -0.12],
  [0.12, 0, -0.2],
  [0.42, 0, -0.62],
  [-0.28, 0, -0.1],
  [0.8, 0, -0.62],
];

export function baueSzene(r) {
  const w = baueWelt(r, {
    himmel: 0x1c2450,
    oeffnung: 13,
    umgebung: 0.32,
    schatten: 17,
    sonne: { farbe: 0xffe6c8, staerke: 2.1 },
    licht: { oben: 0xbcc6ff, unten: 0x5c4c6c, staerke: 1.25 },
  });
  w.szene.background.dispose?.();
  w.szene.background = leinwand(4, 512, (g, b, h) => {
    const v = g.createLinearGradient(0, 0, 0, h);
    v.addColorStop(0, "#141a40");
    v.addColorStop(0.55, "#2c3068");
    v.addColorStop(0.85, "#54497f");
    v.addColorStop(1, "#6d5788");
    g.fillStyle = v;
    g.fillRect(0, 0, b, h);
  });
  const schilder = r.$("schilder"),
    v3 = new THREE.Vector3();
  let gruppe = null,
    haus = null,
    kabine = null,
    bus = null,
    seil = null,
    eule = null,
    gaeste = [],
    geister = [],
    koffer = [],
    tafeln = [], // tafeln: HTML-Schilder { el, ort: () => [x, y, z] }
    marken = new Set(),
    spur = new Set(),
    grob = 0,
    tempo = 1,
    tuerK = 0,
    nr = 0,
    oben = 0,
    feier = false;

  const schild = (klasse, html, ort) => {
    const el = document.createElement("div");
    el.className = klasse;
    el.innerHTML = html;
    schilder.append(el);
    const t = { el, ort };
    tafeln.push(t);
    return t;
  };
  const weg = (t) => {
    t.el.remove();
    tafeln = tafeln.filter((x) => x !== t);
  };
  let zahl = null,
    finger = null,
    chips = [];

  function neueLage(lage, seiten, arten) {
    nr++;
    feier = false;
    if (gruppe) w.entsorge(gruppe);
    schilder.innerHTML = "";
    tafeln = [];
    chips = [];
    finger = null;
    gruppe = new THREE.Group();
    w.szene.add(gruppe);
    haus = baueHaus(lage.etagen);
    gruppe.add(haus.ding, baueStadt(haus));
    kabine = baueKabine();
    gruppe.add(kabine.ding);
    tuerK = 0;
    eule = baueGast("eule");
    eule.ding.scale.setScalar(0.56);
    eule.ding.position.set(-0.62, 0.04, -0.72);
    eule.ding.rotation.y = 0.2;
    kabine.ding.add(eule.ding);
    seil = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 8), new THREE.MeshBasicMaterial({ color: 0xcfc7e6 }));
    gruppe.add(seil);
    bus = baueBus();
    gruppe.add(bus.ding);
    gaeste = lage.gaeste.map((e, i) => {
      const g = baueGast(arten[i % arten.length]),
        s = seiten.get(e);
      gruppe.add(balkonBei(e, s), g.ding);
      g.tafel = schild("etage gast", String(e), () => [s < 0 ? haus.xl - BALKON - 0.8 : haus.xr + BALKON + 0.8, e + 0.55, 0]);
      return Object.assign(g, { e, seite: s, wo: "balkon", winkZiel: 0 });
    });
    geister = lage.geister.map((e) => {
      const g = baueGeist(),
        s = seiten.get(e);
      g.heim = [s < 0 ? haus.xl - 1.02 : haus.xr + 1.02, e, -0.25];
      g.ding.position.set(...g.heim);
      gruppe.add(balkonBei(e, s, true), g.ding);
      schild("etage spuk", String(e), () => [s < 0 ? haus.xl - BALKON - 0.8 : haus.xr + BALKON + 0.8, e + 0.55, 0]);
      return Object.assign(g, { e });
    });
    zahl = schild("kabine", "0", () => [0, kabine.ding.position.y + 2.2, 0]);
    koffer = [];
    const xm = (haus.xl + haus.xr) / 2;
    w.sonne.target.position.set(xm, haus.H / 2, 0);
    w.sonne.position.set(xm - 13, haus.H / 2 + 15, 34);
    setze(lage.gaeste, 0);
    marken = new Set();
    spur = new Set();
    grob = 0;
    void stelleKamera();
    messe();
  }
  /** Haus samt Bus ganz zeigen, darüber `oben` Pixel frei für die Erklärkarte */
  function stelleKamera(dauer = 0) {
    const seite = BALKON + 1.5;
    return w
      .zeige(
        {
          min: [haus.xl - seite, -0.55, 0],
          max: [Math.max(haus.xr + seite, haus.xr + 5.9), haus.H + 2.0, 0],
          richtung: [-0.05, 0.035, 1],
          rand: [8 + oben, 8, 8, 8],
        },
        dauer,
      )
      .then(messe);
  }
  function balkonBei(e, s, spuk) {
    const b = baueBalkon(s, spuk);
    b.position.set(s < 0 ? haus.xl - 0.18 : haus.xr + 0.18, e, 0);
    return b;
  }
  const heim = (g) => [g.seite < 0 ? haus.xl - 1.22 : haus.xr + 1.22, g.e, -0.3];

  /** Ausgangsstand ohne Bewegung: wer noch wartet, der Rest sitzt im Bus; goldene Koffer auf dem Bus */
  function setze(wartend, gold = 0) {
    bus.ding.position.set(haus.xr + 3.1, 0, 0.4);
    stelleKabine(0);
    tuerK = 0;
    kabine.tuer(0);
    let sitz = 0;
    for (const g of gaeste) {
      g.miene("froh");
      g.winkZiel = 0;
      g.wink = 0;
      if (wartend.includes(g.e)) {
        gruppe.add(g.ding);
        g.wo = "balkon";
        g.ding.position.set(...heim(g));
        g.ding.scale.setScalar(GROSS);
        g.ding.rotation.set(0, -g.seite * 0.22, 0);
      } else setzeInBus(g, sitz++);
    }
    for (const g of geister) (g.ding.position.set(...g.heim), g.ding.scale.setScalar(GEIST), (g.buh = 0));
    koffer.forEach((k) => w.entsorge(k));
    koffer = [];
    for (let i = 0; i < gold; i++) neuerKoffer(i);
    zeigeSpur([]);
    zeigeMarken([]);
  }
  function setzeInBus(g, i) {
    bus.ding.add(g.ding);
    g.wo = "bus";
    g.sitz = i;
    g.ding.position.set(...bus.platz(i));
    g.ding.scale.setScalar(IM_BUS);
    g.ding.rotation.set(0, 0, 0);
  }
  const KOFFERPLATZ = (i) => [-1.56 + i * 0.79, 2.23, 0.79];
  function neuerKoffer(i) {
    const k = baueGoldkoffer();
    k.position.set(...KOFFERPLATZ(i));
    k.scale.setScalar(0.9);
    bus.ding.add(k);
    koffer.push(k);
    return k;
  }
  function stelleKabine(y) {
    kabine.ding.position.y = y;
    const o = haus.H + 0.6,
      u = y + 2.05;
    seil.position.set(0, (o + u) / 2, -0.55);
    seil.scale.y = Math.max(0.05, o - u);
    const e = String(Math.max(0, Math.min(haus.stufen.length - 1, Math.round(y))));
    if (zahl && zahl.el.textContent !== e) zahl.el.textContent = e;
  }

  const an = (n) => n === nr; // gilt die Lage noch?
  const lauf = (d, tu, kurve, nach) => w.lauf(d * tempo * (w.ruhig ? 0.6 : 1), tu, kurve, nach);
  const tuer = async (k) => {
    const a = tuerK;
    tuerK = k;
    const K = kabine;
    await lauf(0.2, (q) => K.tuer(a + (k - a) * q));
  };

  /** Kabine fährt zur Etage; Dauer wächst mit der Strecke, bleibt aber kurz */
  async function fahre(e) {
    const n = nr,
      a = kabine.ding.position.y,
      d = Math.abs(e - a);
    if (tuerK) await tuer(0);
    if (!an(n)) return;
    r.klang.rausch({ dauer: 0.45 + 0.05 * d, staerke: 0.05, von: 180, bis: e > a ? 420 : 130, art: "lowpass" });
    const dauer = 0.42 + 0.052 * d;
    await lauf(
      dauer,
      (k) => an(n) && stelleKabine(a + (e - a) * k),
      (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
    );
  }
  /** Glocke, Licht an, Tür auf. teil = was hier ausgerechnet wurde */
  async function halt(e, teil, i) {
    const n = nr;
    r.klang.glocke(660 * 2 ** ([0, 2, 4, 7, 9][Math.min(i, 4)] / 12));
    if (!spur.has(e)) {
      const s = haus.stufen[e].licht,
        H = haus;
      void lauf(0.3, (k) => an(n) && H.licht(e, s + (1 - s) * k));
    }
    zeigeSpur([...spur, e], false);
    if (teil) {
      const gleiche = chips.filter((c) => c.e === e).length; // zweimal dieselbe Etage: nebeneinander wäre zu breit
      if (!gleiche)
        chips.push(
          Object.assign(
            schild("spur mathe", teil, () => [haus.xl + 0.18, e + 0.5, 0]),
            { e },
          ),
        );
      else chips.find((c) => c.e === e).el.innerHTML += `<span class="und">, </span>${teil}`;
    }
    await tuer(1);
  }
  async function huepfe(g, ziel, gross, { dauer = 0.5, hoch = 0.9, vor = 1.5, dreh = 0, nach = 0 } = {}) {
    const n = nr;
    gruppe.attach(g.ding);
    let a = null;
    await lauf(
      dauer,
      (k) => {
        if (!an(n)) return;
        a ??= { p: g.ding.position.clone(), s: g.ding.scale.x, d: g.ding.rotation.y };
        const b = 4 * k * (1 - k);
        g.ding.position.set(a.p.x + (ziel[0] - a.p.x) * k, a.p.y + (ziel[1] - a.p.y) * k + hoch * b, a.p.z + (ziel[2] - a.p.z) * k + vor * b);
        g.ding.scale.setScalar(a.s + (gross - a.s) * k);
        g.ding.rotation.set(0, a.d + (dreh - a.d) * k, 0);
      },
      KURVE.sanft,
      nach * tempo,
    );
  }
  /** Der Gast dieser Etage hüpft in die Kabine */
  async function steigeEin(e) {
    const n = nr,
      g = gaeste.find((x) => x.e === e && x.wo === "balkon");
    if (!g) return;
    const p = PLAETZE[gaeste.filter((x) => x.wo === "kabine").length % PLAETZE.length],
      y = kabine.ding.position.y;
    g.wo = "kabine";
    g.winkZiel = 0;
    r.klang.fang(gaeste.filter((x) => x.wo === "kabine").length - 1);
    await huepfe(g, [p[0], y + 0.04, p[2]], KLEIN, { dauer: 0.55 });
    if (an(n)) kabine.ding.attach(g.ding);
  }
  /** Alle aus der Kabine springen zurück auf ihre Balkone */
  async function alleZurueck(miene = "schreck") {
    const n = nr,
      raus = gaeste.filter((g) => g.wo === "kabine");
    if (!raus.length) return;
    r.klang.wusch();
    await Promise.all(
      raus.map((g, i) => {
        g.miene(miene);
        g.wo = "balkon";
        return huepfe(g, heim(g), GROSS, { dauer: 0.7, vor: 2.2, hoch: 1.4, dreh: -g.seite * 0.22, nach: i * 0.08 });
      }),
    );
    if (an(n)) for (const g of raus) g.miene("traurig");
  }
  async function spuk(e) {
    const n = nr,
      g = geister.find((x) => x.e === e);
    if (!g) return;
    r.klang.ton(180, { dauer: 0.9, staerke: 0.12, bis: 420, art: "triangle" });
    eule.miene("schreck");
    await w.fahre(g.ding, { ort: [3.3, e - 0.1, 1.6], gross: 1.9 }, 0.45 * tempo);
    if (!an(n)) return;
    r.klang.ton(420, { dauer: 0.7, staerke: 0.16, bis: 140, art: "sawtooth" });
    await lauf(0.18, (k) => (g.buh = k));
    await Promise.all([alleZurueck("schreck"), lauf(0.7, () => {})]);
    if (!an(n)) return;
    await Promise.all([lauf(0.3, (k) => (g.buh = 1 - k)), w.fahre(g.ding, { ort: g.heim, gross: GEIST }, 0.6 * tempo)]);
    eule.miene("froh");
  }
  /** Kabine stößt oben oder unten an, oder die Tür klemmt */
  async function panne(art) {
    const n = nr,
      y0 = kabine.ding.position.y,
      H = haus;
    if (art === "dach") {
      await fahre(H.stufen.length - 0.86);
      if (!an(n)) return;
      r.klang.wumms();
      void w.funken([0, H.H + 0.6, 0.6], [0xe9d9b8, 0xb9accf, 0xf2bd4a], { n: 18, tempo: 3, dauer: 0.8 });
      const a = kabine.ding.position.y;
      await lauf(0.5, (k) => an(n) && stelleKabine(a - 0.7 * Math.sin(k * Math.PI) * (1 - k)));
    } else {
      r.klang.klack();
      await lauf(0.7, (k) => {
        if (!an(n)) return;
        const z = Math.sin(k * 44) * (1 - k);
        if (art === "keller") stelleKabine(Math.max(0, y0 + 0.16 * z));
        else ((kabine.ding.position.x = 0.07 * z), kabine.tuer(0.5 + 0.3 * z));
      });
      if (!an(n)) return;
      kabine.ding.position.x = 0;
      r.klang.klack();
    }
    if (!an(n)) return;
    await tuer(1);
    if (an(n)) await alleZurueck("schreck");
  }
  /** Hinunter ins Erdgeschoss, dann in den Bus */
  async function zumBus() {
    const n = nr,
      mit = gaeste.filter((g) => g.wo === "kabine");
    await fahre(0);
    if (!an(n)) return;
    if (!mit.length) return;
    await tuer(1);
    if (!an(n)) return;
    const drin = gaeste.filter((g) => g.wo === "bus").length;
    await Promise.all(
      mit.map(async (g, i) => {
        const p = bus.platz(drin + i),
          b = bus.ding.position;
        g.wo = "bus";
        g.sitz = drin + i;
        await huepfe(g, [b.x + p[0], b.y + p[1], b.z + p[2]], IM_BUS, { dauer: 0.6, hoch: 1.9, vor: 0.9, nach: i * 0.14 });
        if (!an(n)) return;
        bus.ding.add(g.ding);
        g.ding.position.set(...p);
        r.klang.klack();
        const y0 = 0;
        void lauf(0.25, (k) => an(n) && (bus.ding.position.y = y0 - 0.07 * Math.sin(k * Math.PI)));
      }),
    );
    if (an(n)) await tuer(0);
  }
  async function goldRegen() {
    const n = nr,
      i = koffer.length,
      k = neuerKoffer(i),
      z = KOFFERPLATZ(i);
    k.position.y += 7;
    r.klang.jubel();
    await w.fahre(k, { ort: z }, 0.8 * tempo, KURVE.huepf);
    if (an(n)) void w.funken([bus.ding.position.x + z[0], 2.7, 1.4], [0xf0b93a, 0xffe2a0, 0xffffff], { n: 16, tempo: 2.4, dauer: 0.7, groesse: 0.1 });
  }
  /** Gewonnen: Die Kamera fährt zum Bus, alle winken und hüpfen, der Bus wartet */
  async function schlussbild() {
    const n = nr,
      b = bus.ding;
    feier = true;
    for (const g of gaeste) g.winkZiel = 1;
    eule.miene("froh");
    void w.zeige(BUSBLICK(b.position.x), 1.1 * tempo).then(messe);
    await lauf(0.7, () => {});
    if (!an(n)) return;
    void w.funken([b.position.x, 4.4, 1], [0xf2bd4a, 0xe06a6f, 0x7fc0bd, 0xf6e6c6], { n: 46, tempo: 5, dauer: 1.7, groesse: 0.17 });
    await lauf(0.6, () => {});
  }
  const BUSBLICK = (x) => ({ min: [x - 3.4, -0.5, 0], max: [x + 3.4, 4.3, 0], richtung: [-0.12, 0.07, 1], rand: [8, 8, 8, 8] });
  async function busAb() {
    const n = nr,
      b = bus.ding;
    feier = false;
    r.klang.ton(392, { dauer: 0.16, staerke: 0.14, art: "square" });
    r.klang.ton(494, { dauer: 0.3, staerke: 0.14, art: "square", nach: 0.18 });
    r.klang.rausch({ dauer: 1.1, staerke: 0.09, von: 160, bis: 380, art: "lowpass" });
    const x = b.position.x;
    await lauf(
      1.1,
      (k) => {
        if (an(n)) b.position.set(x + 16 * k, 0, b.position.z);
      },
      KURVE.rein,
    );
  }

  function zeigeSpur(liste, licht = true) {
    spur = new Set(liste);
    if (licht) haus.stufen.forEach((_, e) => haus.licht(e, spur.has(e) ? 1 : 0));
    if (!liste.length) {
      chips.forEach(weg);
      chips = [];
    }
    haus.zahlen({ spur });
  }
  function zeigeMarken(liste) {
    marken = new Set(liste);
    haus.zahlen({ marken });
  }
  function messe() {
    if (!haus) return;
    const u = w.massstab([0, haus.H / 2, 0]),
      g = u < 20 ? 5 : 1;
    schilder.classList.toggle("eng", u < 20);
    if (g !== grob) haus.zahlen({ grob: (grob = g) });
  }
  r.beiMass(messe);

  /** Etage unter dem Zeiger oder null, wenn er neben dem Haus ist. Auch auf dem Balkon gilt die Etage, auf der die Figur steht. */
  function etageBei(e) {
    const p = w.aufEbene(e, 0, [0, 0, 1]);
    if (!p || !haus) return null;
    const links = p.x < haus.xl - 0.1,
      rechts = p.x > haus.xr + 0.1;
    if (links || rechts) {
      const s = links ? -1 : 1;
      if (Math.abs(p.x - (links ? haus.xl : haus.xr)) > BALKON + 1.7) return null;
      const f = [...gaeste.filter((g) => g.wo === "balkon"), ...geister.map((g) => ({ e: g.e, seite: g.heim[0] < 0 ? -1 : 1 }))].find(
        (g) => g.seite === s && p.y > g.e - 0.4 && p.y < g.e + 2.3,
      );
      return f ? f.e : null;
    }
    const y = Math.floor(p.y);
    return y >= -1 && y <= haus.stufen.length ? Math.max(0, Math.min(haus.stufen.length - 1, y)) : null;
  }
  function zeigeFinger(e) {
    if (e === null) {
      if (finger) weg(finger);
      finger = null;
      return;
    }
    finger ??= schild("finger", "", () => [-SCHACHT, finger.e + 0.5, 0]);
    finger.e = e;
    finger.el.textContent = String(e);
  }

  w.jeBild((dt, t) => {
    if (!haus) return;
    eule.tick(t);
    for (const g of gaeste) {
      if (g.leer !== (g.wo === "bus")) g.tafel.el.classList.toggle("leer", (g.leer = g.wo === "bus")); // abgeholt
      // Wer wartet, winkt ab und zu
      const ziel = g.winkZiel || (g.wo === "balkon" && !w.ruhig && (t * 0.23 + g.e * 0.37) % 1 < 0.2 ? 1 : 0);
      g.wink += (ziel - g.wink) * Math.min(1, dt * 7);
      g.tick(t);
    }
    for (const g of geister) g.tick(t);
    if (feier && !w.ruhig) {
      // Die Gäste hüpfen reihum auf ihren Plätzen, der Bus federt mit
      for (const g of gaeste) if (g.wo === "bus") g.ding.position.y = bus.platz(g.sitz)[1] + 0.2 * Math.max(0, Math.sin(t * 4.2 - g.sitz * 0.9));
      bus.ding.position.y = -0.03 + 0.03 * Math.sin(t * 8.4);
    }
    for (const s of tafeln) {
      const p = w.schirm(v3.set(...s.ort()));
      s.el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(var(--ax, -50%), -50%)`;
    }
  });

  return {
    w,
    neueLage,
    setze,
    fahre,
    halt,
    steigeEin,
    alleZurueck,
    spuk,
    panne,
    zumBus,
    goldRegen,
    schlussbild,
    busAb,
    /** Sind die Etagen zu klein zum Antippen? */
    klein: () => grob > 1,
    zeigeSpur,
    zeigeMarken,
    zeigeFinger,
    etageBei,
    /** Platz für die Erklärkarte über dem Haus schaffen (an) oder wieder aufgeben; ohne dauer erst ab der nächsten Lage */
    platzOben(an, dauer = 0) {
      const { h, b } = r.frei();
      oben = an ? Math.min(h * 0.46, b < 420 && h > 320 ? 178 : 150) : 0;
      if (dauer) void stelleKamera(dauer);
    },
    tempo: (x) => (tempo = x),
    traurig(etagen) {
      for (const g of gaeste) if (g.wo === "balkon") g.miene(etagen.includes(g.e) ? "traurig" : "froh");
    },
    /** Schilder dieser Etagen hervorheben (offener Tipp) */
    hebeHervor(etagen) {
      for (const g of gaeste) g.tafel.el.classList.toggle("gemeint", etagen.includes(g.e));
    },
    /** Etage e für den Ring: der Gast dort, sonst die Zahl am Haus */
    etage(e) {
      if (gaeste.some((g) => g.e === e && g.wo === "balkon")) return this.rechteck(e);
      const p = w.schirm([SCHACHT + LEISTE / 2, e + 0.5, 0]),
        h = Math.max(20, w.massstab([0, e, 0]));
      return { x: p.x - 0.9 * h, y: p.y - h / 2, b: 1.8 * h, h };
    },
    rechteck(e) {
      // Kasten um den Gast auf Etage e in Pixeln, für den Ring der Einführung
      const g = gaeste.find((x) => x.e === e);
      if (!g) return null;
      const h = heim(g),
        a = w.schirm([h[0] - 1.2, e + 2.7, 0]),
        b = w.schirm([h[0] + 1.2, e - 0.1, 0]),
        t = w.schirm(g.tafel.ort()).x,
        rand = g.tafel.el.offsetWidth / 2 + 2, // samt Schild mit der Etage
        x = Math.min(a.x, t - rand);
      return { x, y: a.y, b: Math.max(b.x, t + rand) - x, h: b.y - a.y };
    },
    leiste() {
      const a = w.schirm([SCHACHT, haus.H, 0]),
        b = w.schirm([SCHACHT + LEISTE, 0, 0]);
      return { x: a.x, y: a.y, b: b.x - a.x, h: b.y - a.y };
    },
    /** für Prüfungen: Pixelort einer Etage auf der Zahlenleiste */
    ort: (e) => w.schirm([SCHACHT + LEISTE / 2, e + 0.5, 0]),
    beende() {
      nr++;
      w.beende();
    },
  };
}
