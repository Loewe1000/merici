// Der Steg: Steinplatten auf Pfeilern. Aufsteigen, Leuchten, Wegbrechen, Umdrehen und der Rückblick. Kennt keine Züge.
import * as THREE from "three";
import { KURVE } from "../../spielwerk/welt.js";
import { LAVA_Y } from "./hoehle.js";
import { erreichbar, schloss, spalte, umgedreht, zeile } from "./regeln.js";
import { FARBEN } from "./schrift.js";
import { schein, Teile, wuerfel } from "./teile.js";

const H = 0.36,
  MAX = 25,
  FELD = 5; // der Steg füllt ein Quadrat von -5 bis 5, rechts unten steht immer das Schloss
const ecken = (a, c) => [
  [-a + c, -a],
  [a - c, -a],
  [a, -a + c],
  [a, a - c],
  [a - c, a],
  [-a + c, a],
  [-a, a - c],
  [-a, -a + c],
];
const form = new THREE.ExtrudeGeometry(new THREE.Shape(ecken(0.87, 0.2).map(([x, y]) => new THREE.Vector2(x, y))), {
  depth: H - 0.12,
  bevelEnabled: true,
  bevelSize: 0.06,
  bevelThickness: 0.06,
  bevelSegments: 1,
})
  .translate(0, 0, -(H - 0.12) / 2)
  .rotateX(-Math.PI / 2);
const RAND = { mal: "#4fafab", geteilt: "#d79a45", leer: "#a493c4", tor: "#c98a26" },
  FARBE = { mal: FARBEN.mal, geteilt: FARBEN.geteilt, leer: "#cbbfe0", tor: "#ffcf5c" };
/** Achteckiger Ring aus acht Vierecken mit gemeinsamen Ecken, damit keine Nähte durchscheinen */
function rahmen8(a, b) {
  const g = new THREE.BufferGeometry(),
    ix = [];
  for (let i = 0; i < 8; i++) {
    const n = (i + 1) % 8;
    ix.push(i, i + 8, n, n, i + 8, n + 8);
  }
  g.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(
      [...ecken(a, 0.25), ...ecken(b, 0.2)].flatMap(([x, z]) => [x, 0, z]),
      3,
    ),
  );
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}

export function baueSteg(w, splitter, klang, bilder, stoss) {
  const { ruhig, szene } = w,
    RAHMEN = { wahl: rahmen8(1.05, 0.83), duenn: rahmen8(0.98, 0.89), feld: rahmen8(0.95, 0.89), fest: rahmen8(1.05, 0.83) },
    einlage = rahmen8(0.86, 0.79),
    steine = {};
  let brett = { breit: 5, hoch: 5 },
    k = 1, // Größe einer Platte: kurze Stege haben große Platten
    lage = 0;

  function steinform(art, v) {
    const name = art + v;
    if (steine[name]) return steine[name];
    const t = new Teile(80 + v),
      r = wuerfel(v + 3);
    t.dazu(form, FARBE[art], { rauh: 0.045 }).dazu(einlage, RAND[art], { y: H / 2 + 0.006, rauh: 0.03 });
    for (let i = 0; i < 4; i++) {
      const s = (i * Math.PI) / 2 + 0.5 + r() * 0.5;
      t.ball(0.1 + r() * 0.06, i % 2 ? "#6fc48f" : FARBE[art], { x: Math.cos(s) * 0.93, y: 0.02, z: Math.sin(s) * 0.93, sy: 0.7, fein: 0 });
    }
    return (steine[name] = t.netz().geometry);
  }
  const grund = new Teile(1).kiste(1, 1, 1, "#fff").netz().material,
    stoff = (farbe) => {
      const m = grund.clone();
      m.onBeforeCompile = grund.onBeforeCompile;
      m.polygonOffset = true; // steile Kanten sollen nicht durch den Rahmen stechen
      m.polygonOffsetFactor = 1;
      m.color.set(farbe);
      return m;
    },
    hell = stoff("#ffffff"),
    leise = stoff("#e2dbea");

  const r = wuerfel(9),
    zufall = (x) => (r() - 0.5) * x;
  const felder = Array.from({ length: MAX }, (_, i) => {
    const g = new THREE.Group(),
      p = new THREE.Group(),
      t = new Teile(100 + i);
    g.visible = false;
    g.add(p);
    szene.add(g);
    for (let n = 0; n < 3; n++)
      t.zyl(0.62 + n * 0.1 - r() * 0.08, 0.7 + n * 0.12, 0.95, ["#9684b4", "#806c9f", "#a0506a"][n], {
        x: zufall(0.12),
        y: -H / 2 - 0.45 - n * 0.92,
        z: zufall(0.12),
        n: 7,
        ry: r() * 3,
        wackel: 0.06,
      });
    const pfeiler = t.netz(),
      stein = new THREE.Mesh(steinform("leer", i % 3), hell),
      flaeche = (geo, map, o = {}) =>
        new THREE.Mesh(
          geo,
          new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, ...o }),
        ),
      schrift = (oben) => {
        const m = flaeche(new THREE.PlaneGeometry(1.62, 1.62), null);
        m.rotation.x = oben ? -Math.PI / 2 : Math.PI / 2;
        m.position.y = (H / 2 + 0.012) * (oben ? 1 : -1);
        return m;
      },
      marke = (map, x, z) => {
        const m = flaeche(new THREE.CircleGeometry(0.28, 28).rotateX(-Math.PI / 2), map);
        m.position.set(x, H / 2 + 0.03, z);
        m.renderOrder = 5;
        m.visible = false;
        return m;
      },
      oben = schrift(true),
      unten = schrift(false),
      rahmen = flaeche(RAHMEN.wahl, null, { opacity: 0, polygonOffsetFactor: -1 }),
      dreh = marke(bilder.drehzeichen(), -0.66, 0.66),
      kopf = marke(bilder.koboldkopf(), 0.84, -0.84),
      treffer = new THREE.Mesh(new THREE.BoxGeometry(2, 0.7, 2), new THREE.MeshBasicMaterial({ visible: false }));
    stein.castShadow = stein.receiveShadow = true;
    rahmen.renderOrder = 3;
    p.add(stein, oben, unten, dreh, kopf);
    g.add(pfeiler, rahmen, treffer);
    return { i, g, p, pfeiler, stein, oben, unten, rahmen, dreh, kopf, treffer, da: false, art: "leer", licht: null, dip: 0 };
  });

  const ort = (i, y = 0) =>
    new THREE.Vector3(FELD + (spalte(brett, i) - brett.breit + 0.5) * 2 * k, (H / 2) * k + y, FELD + (zeile(brett, i) - brett.hoch + 0.5) * 2 * k);
  const mitte = (i) => ort(i, (-H / 2) * k);
  const benutzt = () => felder.slice(0, brett.breit * brett.hoch);
  function beschrifte(f, p) {
    f.art = p ? p.art : f.i === schloss(brett) ? "tor" : "leer";
    f.stein.geometry = steinform(f.art, f.i % 3);
    f.oben.visible = f.art !== "leer";
    f.unten.visible = !!p;
    f.oben.material.map = p ? bilder.platte(p) : bilder.schloss();
    if (p) f.unten.material.map = bilder.platte(umgedreht(p));
    f.oben.material.needsUpdate = f.unten.material.needsUpdate = true;
  }

  const s = {
    felder,
    ort,
    get groesse() {
      return k;
    },
    /** Neuer Steg oder neuer Stand desselben. gedrehte: Felder mit Drehzeichen, da: welche Platten schon stehen */
    lege(neu, platten, gedrehte = [], da = () => false) {
      lage++; // eine noch laufende Drehung schreibt danach nichts mehr
      brett = neu;
      k = Math.min(1.5, FELD / Math.max(brett.breit, brett.hoch));
      s.aus();
      for (const f of felder) {
        f.da = f.i < platten.length && da(f.i);
        f.g.visible = f.treffer.visible = f.da;
        if (f.i >= platten.length) continue;
        f.g.position.copy(mitte(f.i));
        f.g.scale.setScalar(k);
        f.g.rotation.set(0, 0, 0);
        f.p.rotation.set(0, 0, 0);
        f.p.position.set(0, 0, 0);
        f.pfeiler.scale.y = 1 / k; // Pfeiler reichen immer genau in die Lava
        f.dip = 0;
        beschrifte(f, platten[f.i]);
        f.dreh.visible = gedrehte.includes(f.i);
      }
    },
    /** Platten steigen aus der Lava */
    async steige(welche = () => true, eile = 1) {
      klang.rausch({ dauer: 0.9, staerke: 0.2, von: 120, bis: 420, art: "lowpass" });
      await Promise.all(
        benutzt()
          .filter((f) => welche(f.i))
          .map((f) => {
            const m = mitte(f.i);
            f.da = f.g.visible = f.treffer.visible = true;
            f.g.position.y = m.y - 5;
            return w.fahre(
              f.g,
              { ort: m.toArray() },
              (ruhig ? 0.25 : 0.6) / eile,
              KURVE.raus,
              ruhig ? 0 : ((zeile(brett, f.i) + spalte(brett, f.i)) * 0.06) / eile,
            );
          }),
      );
    },
    /** Platten, die nicht mehr zu erreichen sind, brechen weg. Wartet auf niemanden */
    brich(von, vorher) {
      const weg = benutzt().filter((f) => f.da && (f.i === vorher || !erreichbar(brett, von, f.i)));
      if (!weg.length) return;
      klang.rausch({ dauer: 0.5, staerke: 0.3, von: 700, bis: 140, art: "lowpass" });
      stoss(Math.min(1, 0.35 + weg.length * 0.12));
      for (const f of weg) void falle(f);
    },
    async drehe(i, neu) {
      const f = felder[i],
        meine = lage;
      klang.wusch();
      if (!ruhig)
        await w.lauf(
          0.62,
          (t) => {
            f.p.position.y = Math.sin(t * Math.PI) * 2;
            f.p.rotation.x = Math.PI * KURVE.sanft(t);
            if (t > 0.5 && f.art !== neu.art) f.stein.geometry = steinform((f.art = neu.art), i % 3);
          },
          KURVE.gerade,
        );
      if (meine !== lage) return;
      beschrifte(f, neu);
      f.p.rotation.x = f.p.position.y = 0;
      f.dip = 1;
      f.dreh.visible = true;
      stoss(0.4);
      klang.klack();
      splitter.wirf(ort(i, 0.1), ["#cbbfe0", FARBE[neu.art]], 10, { kraft: 3, hoch: 2.5, gross: 0.1 });
    },
    /** art: wahl (nächster Schritt, angehoben), feld (beim Umdrehen wählbar), duenn (Weg), fest (markiert), kopf (dorthin kann der Kobold) */
    leuchte(welche, farbe, art = "wahl") {
      for (const i of welche) {
        const f = felder[i];
        f.licht = { art };
        if (art === "kopf") continue;
        f.rahmen.material.color.set(farbe);
        f.rahmen.geometry = RAHMEN[art];
      }
    },
    aus() {
      for (const f of felder) f.licht = null;
    },
    lande(i) {
      felder[i].dip = 1;
    },
    tick(dt) {
      const waehlt = felder.some((f) => f.licht?.art === "wahl" || f.licht?.art === "feld"),
        q = 1 - Math.exp(-dt * 12);
      for (const f of felder) {
        if (!f.g.visible) continue;
        const art = f.licht?.art,
          an = !!art && art !== "kopf",
          m = f.rahmen.material;
        f.kopf.visible = art === "kopf";
        f.stein.material = waehlt && !an ? leise : hell;
        m.opacity += ((an ? (art === "duenn" ? 0.8 : 1) : 0) - m.opacity) * q;
        f.rahmen.visible = m.opacity > 0.02;
        f.dip *= Math.exp(-dt * 8);
        if (f.p.rotation.x === 0) f.p.position.y += ((art === "wahl" ? 0.3 : art === "fest" ? 0.16 : 0) - 0.22 * f.dip - f.p.position.y) * q;
        f.rahmen.position.y = H / 2 + 0.02 + f.p.position.y;
      }
    },
    /** Feld unter dem Zeiger oder null */
    unter(e) {
      const da = felder.filter((f) => f.da),
        t = w.treffer(
          e,
          da.map((f) => f.treffer),
        );
      return t ? da.find((f) => f.treffer === t.ding).i : null;
    },
    /** Rechteck der Platte auf dem Schirm */
    rechteck(i) {
      const m = ort(i),
        p = [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([x, z]) => w.schirm(new THREE.Vector3(m.x + x * k * 0.93, m.y, m.z + z * k * 0.93))),
        x = Math.min(...p.map((e) => e.x)),
        y = Math.min(...p.map((e) => e.y));
      return { x, y, b: Math.max(...p.map((e) => e.x)) - x, h: Math.max(...p.map((e) => e.y)) - y };
    },
  };

  async function falle(f) {
    const m = mitte(f.i),
      meine = lage;
    f.da = f.treffer.visible = false;
    f.licht = null;
    if (ruhig) {
      f.g.visible = false;
      return;
    }
    const a = zufall(1.6),
      b = zufall(1.6);
    splitter.wirf(ort(f.i), ["#8f7cae", FARBE[f.art]], 5, { kraft: 2, hoch: 2.4, gross: 0.13 });
    await w.lauf(
      0.75,
      (t) => {
        if (meine !== lage) return;
        const q = Math.max(0, t - 0.2) / 0.8;
        f.g.position.set(m.x + (q ? 0 : Math.sin(t * 60) * 0.05), m.y - 0.1 * t - 5.4 * q * q, m.z);
        f.g.rotation.set(a * q, 0, b * q);
      },
      KURVE.gerade,
      Math.random() * 0.3,
    );
    if (meine !== lage) return;
    f.g.visible = false;
    klang.rausch({ dauer: 0.3, staerke: 0.12, von: 900, bis: 250 });
    const s0 = new THREE.Vector3(m.x, LAVA_Y + 0.3, m.z),
      glanz = schein("#ffb23a", 0.1, 0.9);
    splitter.wirf(s0, ["#ffd34d", "#ff8a2a", "#ff5a1f"], 8, { kraft: 2.2, hoch: 6, gross: 0.17 });
    glanz.position.copy(s0);
    szene.add(glanz);
    await w.lauf(
      0.5,
      (t) => {
        glanz.scale.setScalar(1 + 4 * t);
        glanz.material.opacity = 0.8 * (1 - t);
        if (t === 1) (glanz.removeFromParent(), glanz.material.dispose());
      },
      KURVE.raus,
      0,
      true,
    );
  }
  return s;
}
