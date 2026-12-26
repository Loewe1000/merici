// Bühne von „Kobold am Tor“: Kamera, Licht, Figuren und ihre Bewegungen. Welche Züge erlaubt sind, weiß nur regeln.js.
import * as THREE from "three";
import { baueWelt, KURVE } from "../../spielwerk/welt.js";
import { baueBande, baueKind, baueKobold, baueSteinling } from "./figuren.js";
import { baueHoehle } from "./hoehle.js";
import { faktor, wert } from "./regeln.js";
import { baueBilder } from "./schrift.js";
import { baueSteg } from "./steg.js";
import { baueSplitter } from "./teile.js";
import { baueTor } from "./tor.js";

const V = (...a) => new THREE.Vector3(...a),
  UFER = V(-6.3, 0.14, -4),
  NEST = V(7.7, 0.14, -4.2),
  VOR_TOR = V(6.75, 0.2, 4.55),
  IM_TOR = V(7.7, 0.25, 2.6);

export function baueSzene(r) {
  const w = baueWelt(r, {
      himmel: 0x3a2350,
      nebel: { farbe: 0x4a2c5c, von: 1.2, bis: 2.3, relativ: true },
      sonne: { farbe: 0xffe6bd, staerke: 2.9, ort: [-9, 17, -2.5] },
      licht: { oben: 0xd9ccff, unten: 0xff8a4a, staerke: 1.75 },
      schatten: 15,
      oeffnung: 28,
      umgebung: 0,
    }),
    { szene, ruhig } = w,
    { klang } = r;
  w.renderer.toneMapping = THREE.NeutralToneMapping;
  w.renderer.toneMappingExposure = 1.06;
  w.sonne.target.position.set(1, 0, 0);

  let ruck = 0;
  const stoss = (s) => !ruhig && (ruck = Math.max(ruck, s)),
    splitter = baueSplitter(szene),
    hoehle = baueHoehle(szene, ruhig),
    tor = baueTor(szene),
    steg = baueSteg(w, splitter, klang, baueBilder(), stoss),
    stein = baueSteinling(szene),
    kobold = baueKobold(szene),
    kind = baueKind(szene),
    bande = baueBande(szene);
  kobold.g.scale.setScalar(1.5);
  kind.g.scale.setScalar(1.4);
  kind.g.position.set(-6.5, 0.14, -3.1);
  kind.g.rotation.order = "YXZ";
  kind.g.rotation.set(-0.35, 0.6, 0);

  // ---------- Kamera ----------
  // nah: näher heran im Rückblick, luft: Platz für die Erklärkarte unter dem Steg (Handy hoch). Beides gleitet von selbst
  const soll = { nah: 0, luft: 0 },
    ist = { nah: 0, luft: 0 };
  const hoch = matchMedia("(orientation: portrait)"),
    klein = matchMedia("(orientation: portrait) and (max-width: 560px), (orientation: landscape) and (max-height: 500px)");
  function blicke() {
    const w1 = hoch.matches ? 0.13 : 0.2,
      el = ((hoch.matches ? 64 : 53) * Math.PI) / 180,
      eng = klein.matches ? 1 : ist.nah,
      mix = (a, b) => a + (b - a) * eng;
    w.zeige({
      min: [mix(-7, -5.55), 0, -5],
      max: [mix(9.2, 9), mix(3, 2.6), 5.2],
      richtung: [-Math.sin(w1) * Math.cos(el), Math.sin(el), Math.cos(w1) * Math.cos(el)],
      rand: klein.matches ? [2, 4, 4 + (hoch.matches ? ist.luft : 0), 4] : [4, 10, 10, 10],
    });
  }
  function gleite(dt) {
    let neu = false;
    for (const k of ["nah", "luft"]) {
      const d = soll[k] - ist[k];
      if (!d) continue;
      ist[k] = Math.abs(d) < (k === "nah" ? 0.004 : 0.5) || ruhig ? soll[k] : ist[k] + d * (1 - Math.exp(-dt * 9));
      neu = true;
    }
    if (neu) blicke();
  }
  r.beiMass(() => blicke());

  // ---------- Bewegungen ----------
  const blickZu = (fig, ziel) => Math.atan2(ziel.x - fig.position.x, ziel.z - fig.position.z),
    bogen = (g, nach, hoehe, dauer, dazu) => {
      const a = g.position.clone();
      return w.lauf(
        dauer,
        (t) => {
          g.position.lerpVectors(a, nach, t);
          g.position.y += Math.sin(t * Math.PI) * hoehe;
          dazu?.(t);
        },
        KURVE.gerade,
      );
    };
  function lande(i) {
    stein.stoss = 1;
    steg.lande(i);
    stoss(0.35);
    klang.ton(170, { dauer: 0.12, staerke: 0.22, bis: 80, art: "triangle" });
    splitter.wirf(steg.ort(i), ["#cbbfe0", "#a393bd"], 9, { kraft: 3, hoch: 2, gross: 0.1 });
  }
  let offen = false;
  function stelleTor(auf, sofort = false) {
    tor.stelle(auf, sofort);
    stein.miene = auf;
    if (!sofort && auf !== offen) {
      if (auf) klang.ton(330, { dauer: 0.5, staerke: 0.12, bis: 660, art: "triangle", nach: 0.12 });
      else klang.ton(120, { dauer: 0.3, staerke: 0.35, bis: 50, nach: 0.15 });
    }
    offen = auf;
  }
  /** Platte rechnet: Die Zahl springt um, das Tor folgt */
  async function rechne({ p, zahl, auf, beim }) {
    if (!p) return;
    const f = wert(faktor(p)),
      o = stein.g.position.clone().add(V(0, 2.4, 0));
    await w.warte(0.1);
    stein.zahl(zahl, f > 1 ? 1 : -1);
    beim?.();
    if (f > 1) {
      klang.ton(392, { dauer: 0.16, staerke: 0.1, art: "triangle" });
      klang.ton(392 * Math.min(3, f), { dauer: 0.3, staerke: 0.1, art: "triangle", nach: 0.1 });
      splitter.wirf(o, ["#ffd84d", "#fff2b0", "#ffa62e"], 14, { kraft: 4, hoch: 4.5 });
    } else {
      klang.ton(330, { dauer: 0.35, staerke: 0.12, bis: 330 * Math.max(0.3, f), art: "triangle" });
      splitter.wirf(o, ["#8d4fe0", "#c77dff", "#4a2a80"], 9, { kraft: 2.5, hoch: 1.5, gross: 0.15 });
    }
    stelleTor(auf);
  }
  const heim = () => {
    kobold.g.position.copy(NEST);
    kobold.g.rotation.y = -0.7;
    kobold.leib.rotation.set(0, 0, 0);
    kobold.arme[1].rotation.x = 0;
  };

  const s = {
    w,
    steg,
    /**
     * Alles auf einen Stand setzen, ohne Bewegung. amUfer: Der Steinling wartet noch am Rand, die Platten liegen in der Lava.
     * klein: im Rückblick steht er ohne Tafel in der Ecke seiner Platte, damit alle Platten zu lesen sind
     */
    lege(stand, { gedrehte = [], amUfer = false, da = () => !amUfer, auf = false, klein = false } = {}) {
      hoehle.glut(0); // eine abgebrochene Feier ließe den See glühen
      steg.lege(stand.brett, stand.platten, gedrehte, da);
      tor.zeige(stand.brett.ziel);
      stein.zahl(stand.zahl);
      stelleTor(auf, true);
      for (const f of [stein, kobold, kind, ...bande]) f.freude = 0;
      heim();
      stein.leib.rotation.set(0, 0, 0);
      stein.g.visible = true;
      stein.g.scale.setScalar(1.3 * Math.sqrt(steg.groesse) * (klein ? 0.62 : 1));
      stein.g.position.copy(amUfer ? UFER : steg.ort(stand.ort));
      if (klein) stein.g.position.add(V(-0.62 * steg.groesse, 0, -0.62 * steg.groesse));
      stein.schild.visible = !klein;
      stein.g.rotation.y = amUfer ? 0.5 : 0.2;
    },
    /** Beide Zahlen noch einmal schreiben, ohne Bewegung (andere Schreibweise) */
    beschrifte(stand) {
      tor.zeige(stand.brett.ziel);
      stein.zahl(stand.zahl);
    },
    async auftritt(eile = 1) {
      await steg.steige(undefined, eile);
      klang.wusch();
      await bogen(stein.g, steg.ort(0), 1.4, 0.4);
      lande(0);
      stein.g.rotation.y = 0.2;
    },
    /** Dein Zug: weit = Sprung über eine Platte */
    async geh(von, nach, { weit = false, ...dazu }) {
      steg.aus();
      klang.ton(300, { dauer: 0.14, staerke: 0.1, bis: weit ? 900 : 560, art: "triangle" });
      const ziel = steg.ort(nach);
      stein.g.rotation.y = blickZu(stein.g, ziel) * 0.6;
      await bogen(stein.g, ziel, ruhig ? 0.3 : weit ? 3 : 1.3, weit ? 0.75 : 0.42, (t) => {
        if (weit && !ruhig) stein.leib.rotation.x = t === 1 ? 0 : t * Math.PI * 2;
      });
      steg.brich(nach, von);
      lande(nach);
      await rechne(dazu);
      await w.warte(dazu.p ? 0.8 : 0);
    },
    /** Zug des Kobolds: Er springt hinter den Steinling, schubst ihn weiter und hüpft zurück */
    async schubs(von, nach, wahl, dazu) {
      const da = stein.g.position.clone(),
        ziel = steg.ort(nach),
        ri = ziel.clone().sub(da).setY(0).normalize(),
        k = Math.sqrt(steg.groesse),
        // nach unten schiebt er schräg von links, sonst stünde er hinter der Zahlentafel
        platz = da.clone().add(ri.x > ri.z ? V(-0.85 * k, 0, 0) : V(-0.82 * k, 0, -0.35 * k));
      steg.aus();
      steg.leuchte(wahl, "#9ad860", "duenn");
      await w.warte(wahl.length > 1 ? 0.3 : 0.1);
      kobold.g.rotation.y = blickZu(kobold.g, platz);
      klang.ton(260, { dauer: 0.12, staerke: 0.1, bis: 420, art: "square" });
      await bogen(kobold.g, platz, ruhig ? 0.5 : 1.7, 0.38);
      kobold.g.rotation.y = blickZu(kobold.g, da);
      steg.aus();
      steg.leuchte([nach], "#9ad860", "fest");
      const { leib, arme } = kobold;
      await w.lauf(0.12, (t) => ((leib.rotation.x = -0.45 * t), (arme[1].rotation.x = -2 * t)));
      await w.lauf(0.08, (t) => ((leib.rotation.x = -0.45 + t), (arme[1].rotation.x = -2 + 2.8 * t)));
      klang.klack();
      stoss(0.5);
      stein.stoss = 1;
      splitter.wirf(da.clone().setY(1), ["#ffffff", "#c77dff"], 10, { kraft: 4, hoch: 3, gross: 0.09 });
      void zurueck();
      await bogen(stein.g, ziel, ruhig ? 0.3 : 1.3, 0.38, (t) => {
        if (!ruhig) stein.leib.rotation.y = t === 1 ? 0 : t * Math.PI * 2;
      });
      steg.aus();
      steg.brich(nach, von);
      lande(nach);
      await rechne(dazu);
      await w.warte(dazu.p ? 0.8 : 0);
    },
    async drehe(i, p) {
      steg.aus();
      await steg.drehe(i, p);
    },
    /** Das Tor ist offen, der Steinling geht hindurch */
    async hindurch() {
      steg.aus();
      stein.g.rotation.y = blickZu(stein.g, VOR_TOR);
      await bogen(stein.g, VOR_TOR, 1.1, 0.4);
      stein.stoss = 0.6;
      klang.jubel();
      kind.freude = 1;
      const o = V(7.2, 2, 4);
      splitter.wirf(o, ["#ffd75e", "#ffe99a", "#ff5f7e", "#58d6e6"], 40, { kraft: 5, hoch: 8, gross: 0.16, leben: 1.6, flach: 0.35 });
      stein.g.rotation.y = blickZu(stein.g, IM_TOR);
      const g = stein.g.scale.x;
      await bogen(stein.g, IM_TOR, 0.5, 0.55, (t) => stein.g.scale.setScalar(g * (1 - 0.55 * t)));
      stein.g.visible = false;
      void w.warte(1.6).then(() => (kind.freude = 0));
    },
    /** Das Tor ist zu: Der Steinling prallt ab, die Kobolde freuen sich */
    async pralltAb(i) {
      steg.aus();
      stein.g.rotation.y = blickZu(stein.g, VOR_TOR);
      await bogen(stein.g, VOR_TOR, 0.9, 0.36);
      tor.ruettle();
      stoss(0.5);
      klang.wumms();
      stein.stoss = 1;
      const zurueck = steg.ort(i);
      await bogen(stein.g, zurueck, 1, 0.42, (t) => (stein.leib.rotation.x = -0.5 * Math.sin(t * Math.PI)));
      stein.stoss = 0.8;
      klang.schade();
      for (const f of [kobold, ...bande]) f.freude = 1;
      void w.warte(2).then(() => [kobold, ...bande].forEach((f) => (f.freude = 0)));
    },
    feier() {
      kind.freude = 1;
      if (!ruhig) void w.lauf(2.5, (t) => hoehle.glut(Math.sin(t * Math.PI)));
    },
    stelleTor,
    /** Der Steinling hängt am Finger, losgelassen springt er zurück */
    zieh(punkt) {
      stein.g.position.set(punkt.x, 0.5, punkt.z);
    },
    lassLos: (i) => bogen(stein.g, steg.ort(i), 0.4, 0.18),
    /** Rechtecke in Pixeln */
    figur() {
      const m = w.schirm(stein.g.position.clone().add(V(0, 0.9, 0))),
        d = w.massstab(stein.g.position.toArray()) * 1.1;
      return { x: m.x - d, y: m.y - d, b: 2 * d, h: 2 * d };
    },
    tafel(welche) {
      const t = welche === "tor" ? tor.schild : stein.schild,
        o = t.getWorldPosition(V()),
        g = t.getWorldScale(V()).x,
        m = w.schirm(o),
        q = w.massstab(o.toArray()) * g;
      return { x: m.x - t.halb.x * q, y: m.y - t.halb.y * q, b: 2 * t.halb.x * q, h: 2 * t.halb.y * q };
    },
    naeher: (an) => (soll.nah = an ? 1 : 0),
    luft: (pixel) => (soll.luft = pixel),
    beende: () => w.beende(),
  };
  async function zurueck() {
    await w.warte(0.12);
    klang.ton(620, { dauer: 0.09, staerke: 0.06, bis: 760, art: "square" });
    klang.ton(620, { dauer: 0.09, staerke: 0.06, bis: 800, art: "square", nach: 0.13 });
    kobold.g.rotation.y = blickZu(kobold.g, NEST);
    await bogen(kobold.g, NEST, ruhig ? 0.5 : 1.9, 0.5, (t) => {
      kobold.leib.rotation.x = 0.55 * (1 - t);
      kobold.arme[1].rotation.x = 0.8 * (1 - t);
    });
    heim();
  }
  heim();

  w.jeBild((dt, t) => {
    gleite(dt);
    hoehle(dt, t);
    splitter.tick(dt);
    steg.tick(dt, t);
    tor.tick(dt, t);
    for (const f of [stein, kobold, kind, ...bande]) f.tick(dt, t, ruhig);
    ruck *= Math.exp(-dt * 7);
    szene.position.set(Math.sin(t * 61) * ruck * 0.12, Math.cos(t * 53) * ruck * 0.12, 0);
    stein.schild.schau(w.kamera);
    tor.schild.schau(w.kamera);
  });
  return s;
}
