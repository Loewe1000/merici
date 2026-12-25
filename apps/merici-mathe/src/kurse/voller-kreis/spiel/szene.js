// Das Glashaus: Tisch, drei Glasblüten in Töpfen, Rudi. Kennt keine Regeln.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";
import { baueWelt, leinwand, KURVE } from "../../spielwerk/welt.js";
import { blattForm, startForm } from "./form.js";
import { baueRudi } from "./rudi.js";
import { GLAS } from "./zeichnung.js";

const RAD = Math.PI / 180,
  RING = 1.1, // Radius des Messingrings, Blätter reichen bis 1
  TINTE = 0x1e2436,
  RINGFARBE = { offen: 0x8d7a5c, ich: 0xe9a51f, rudi: 0x232942 },
  KELCHFARBE = { offen: 0x74ab66, ich: 0xf7b61e, rudi: 0x35406b }; // Außen grün, bis die Blüte jemandem gehört
/** Kranz aus 16 Blütenblättern hinter dem Ring */
const kelchform = (() => {
  const b = new Bau();
  for (let i = 0; i < 16; i++) {
    const g = new THREE.SphereGeometry(1, 14, 10);
    g.translate(0, 1, 0);
    b.dazu(g, i % 2 ? 0xffffff : 0xe9e9e9,
      { p: [Math.sin((i * Math.PI) / 8) * 0.86, Math.cos((i * Math.PI) / 8) * 0.86, (i % 2) * -0.05], r: [0, 0, (-i * Math.PI) / 8],
        s: [0.225, 0.235, 0.05] });
  }
  return b.netz().geometry;
})();

/** Aufbauten je nach Form der freien Fläche: Mitte der Blüten, Rudis Platz, Bretter [x, y, halbe Breite], Bildausschnitt */
const PLAETZE = {
  breit: {
    blueten: [[-2.75, 2.05], [0, 2.3], [2.75, 2.05]],
    rudi: [4.75, 0.62],
    bretter: [[0, 0, 9]],
    min: [-4.05, -0.28, 0],
    max: [5.5, 3.66, 0],
  },
  mittel: {
    blueten: [[-2.15, 3.25], [0, 1.72], [2.15, 3.25]],
    rudi: [3.12, 0.3],
    bretter: [[0, 0, 9]],
    min: [-3.5, 0, 0],
    max: [3.72, 4.6, 0],
  },
  hoch: {
    blueten: [[-1.34, 4.65], [1.34, 4.65], [-1.34, 1.75]],
    rudi: [1.4, 0.5],
    bretter: [[0, 0, 9], [0, 2.95, 9]],
    min: [-2.68, 0, 0],
    max: [2.68, 6.0, 0],
  },
};

/** Ecken eines Vielecks um d nach innen versetzt */
function innen(p, d) {
  const n = p.length;
  return p.map((q, i) => {
    const v = p[(i + n - 1) % n],
      w = p[(i + 1) % n],
      a = new THREE.Vector2(q[0] - v[0], q[1] - v[1]).normalize(),
      b = new THREE.Vector2(w[0] - q[0], w[1] - q[1]).normalize(),
      s = a.x * b.y - a.y * b.x || 1e-6;
    // Schnitt der beiden versetzten Seiten
    return [q[0] + (d * (b.x - a.x)) / s, q[1] + (d * (b.y - a.y)) / s];
  });
}
const form = (p) => new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y)));

const blei = new THREE.MeshStandardMaterial({ color: 0x3d4256, roughness: 0.42, metalness: 0.55 }),
  glasstoff = GLAS.map((f) => new THREE.MeshPhysicalMaterial({ color: new THREE.Color(f).multiplyScalar(0.62), vertexColors: true, roughness: 0.16,
    clearcoat: 1, clearcoatRoughness: 0.2, emissive: f, emissiveIntensity: 0.3, transparent: true, opacity: 0.94 }));
/** Ein Glasblatt, Ecke im Ursprung, Seite nach rechts */
export function baueBlatt({ w, farbe, teil, ecke }) {
  const p = teil ? blattForm(teil.art, teil.w, ecke) : startForm(w),
    k = teil ? 0.985 : 0.9, // Blätter vom Start etwas kleiner
    q = p.map(([x, y]) => [x * k, y * k]),
    g = new THREE.Group(),
    rahmen = form(q);
  rahmen.holes.push(new THREE.Path(innen(q, 0.032).map(([x, y]) => new THREE.Vector2(x, y))));
  const r = new THREE.Mesh(new THREE.ExtrudeGeometry(rahmen, { depth: 0.1, bevelEnabled: false }), blei),
    geo = new THREE.ExtrudeGeometry(form(innen(q, 0.045)),
      { depth: 0.03, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.03, bevelSegments: 2 }),
    pos = geo.attributes.position,
    c = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const h = Math.min(1, Math.hypot(pos.getX(i), pos.getY(i))),
      l = 1.22 - 0.5 * h;
    c.set([l, l, l], i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(c, 3));
  const s = new THREE.Mesh(geo, glasstoff[farbe]);
  s.position.z = 0.03;
  r.castShadow = true;
  g.add(r, s);
  g.userData = { w, farbe, umriss: q };
  return g;
}

export function baueSzene(r) {
  const w = baueWelt(r, {
      himmel: 0xdcecd9,
      umgebung: 0.42,
      sonne: { farbe: 0xfff0d0, staerke: 2.2, ort: [-7, 12, 11] },
      licht: { oben: 0xffffff, unten: 0xb39b78, staerke: 1.0 },
      schatten: 9,
      oeffnung: 22,
    }),
    { szene } = w,
    kulisse = new THREE.Group();
  szene.add(kulisse);

  // ---------- Kulisse ----------
  const hinten = new THREE.Mesh(
    new THREE.PlaneGeometry(44, 26),
    new THREE.MeshBasicMaterial({
      map: leinwand(1760, 1040, (g, b, h) => {
        const v = g.createLinearGradient(0, 0, 0, h);
        v.addColorStop(0, "#cfe6ea");
        v.addColorStop(0.45, "#e9f1da");
        v.addColorStop(0.72, "#d4e4bd");
        v.addColorStop(1, "#b7cf9c");
        g.fillStyle = v;
        g.fillRect(0, 0, b, h);
        const licht = g.createRadialGradient(b * 0.36, h * 0.3, 20, b * 0.36, h * 0.3, 560);
        licht.addColorStop(0, "rgba(255,250,222,.95)");
        licht.addColorStop(1, "rgba(255,250,222,0)");
        g.fillStyle = licht;
        g.fillRect(0, 0, b, h);
        // verschwommener Garten hinter dem Glas
        g.filter = "blur(16px)";
        let s = 7;
        const z = () => ((s = (s * 16807) % 2147483647), s / 2147483647);
        for (let i = 0; i < 90; i++) {
          const rand = Math.abs(i / 45 - 1) ** 0.6,
            x = b * (0.5 + (i / 45 - 1) * 0.55),
            y = h * (0.86 - 0.3 * rand - 0.08 * z());
          g.fillStyle = ["rgba(146,184,120,.5)", "rgba(172,204,140,.5)", "rgba(122,168,118,.4)"][i % 3];
          g.beginPath();
          g.ellipse(x, y, 50 + 60 * z(), 60 + 80 * z(), z() * 3, 0, 7);
          g.fill();
        }
        g.filter = "none";
      }),
      toneMapped: false,
    }),
  );
  hinten.position.set(0, 5, -9);
  kulisse.add(hinten);
  {
    // Sprossen des Glashauses
    const b = new Bau(),
      W = 0xf4f6ee;
    for (let x = -18; x <= 18; x += 3) b.kasten(0.13, 22, 0.16, W, { p: [x, 5, -6] });
    for (const y of [-1, 2.6, 6.2, 9.8]) b.kasten(44, y === 6.2 ? 0.26 : 0.11, 0.2, W, { p: [0, y, -5.95] });
    kulisse.add(b.netz({ schatten: false, empfang: false }));
  }
  const bretter = new THREE.Group(),
    pflanzen = new THREE.Group();
  kulisse.add(bretter, pflanzen);

  function baueBretter(liste) {
    for (const d of [...bretter.children]) w.entsorge(d);
    liste.forEach(([, y, hb], i) => {
      const b = new Bau(),
        vorn = i ? 0.05 : 1.7,
        tief = i ? 1.5 : 3.4;
      for (let k = 0; k < (i ? 2 : 4); k++) {
        const t = tief / (i ? 2 : 4);
        b.kasten(hb * 2, 0.14, t - 0.03, [0xc79762, 0xbf8d58, 0xcc9f6b, 0xc29059][(k + i) % 4], { p: [0, y - 0.07, vorn - t * (k + 0.5)] });
      }
      b.kasten(hb * 2, 0.26, 0.09, 0xa87443, { p: [0, y - 0.2, vorn + 0.02] });
      if (!i) b.kasten(hb * 2, 3, 0.1, 0x86b093, { p: [0, y - 1.8, vorn - 0.2] });
      bretter.add(b.netz());
    });
  }
  /** Töpfe und Blattpflanzen am Rand */
  function bauePflanzen(P) {
    for (const d of [...pflanzen.children]) w.entsorge(d);
    const b = new Bau(),
      blatt = (x, y, z, l, br, dreh, neig, farbe) => {
        const g = new THREE.SphereGeometry(1, 10, 8);
        g.translate(0, 1, 0);
        b.dazu(g, farbe, { p: [x, y, z], r: [neig, 0, dreh], s: [br, l / 2, 0.035], oben: 0x9ccb7c });
      },
      busch = (x, y, z, n, l, br, farben) => {
        for (let i = 0; i < n; i++) {
          const a = (i / (n - 1) - 0.5) * 2.5;
          blatt(x + Math.sin(a) * 0.12, y, z + (i % 3) * 0.1, l * (1 - Math.abs(a) * 0.16) * (i % 2 ? 0.84 : 1), br, -a, (i % 3) * 0.12 - 0.1,
            farben[i % farben.length]);
        }
      },
      topf = (x, y, z, g, f) => {
        b.rolle(0.42 * g, 0.3 * g, 0.62 * g, f, { p: [x, y + 0.31 * g, z], n: 22 });
        b.rolle(0.47 * g, 0.47 * g, 0.14 * g, f, { p: [x, y + 0.6 * g, z], n: 22 });
        b.rolle(0.4 * g, 0.4 * g, 0.03, 0x5a4030, { p: [x, y + 0.675 * g, z], n: 18 });
      },
      G = [0x5f9f62, 0x4d8d5b, 0x78b26b];
    if (P === PLAETZE.breit) {
      topf(-5.6, 0, -0.5, 1.15, 0xd9865a);
      busch(-5.6, 0.75, -0.5, 9, 2.5, 0.27, G);
      topf(6.9, 0, -0.9, 1.2, 0x5f9aa0);
      busch(6.9, 0.8, -0.9, 9, 2.6, 0.28, G);
      topf(-1.38, 0, -1.1, 0.62, 0xe7dcc2);
      busch(-1.38, 0.4, -1.1, 7, 1.0, 0.13, G);
      topf(1.38, 0, -1.1, 0.62, 0xd9865a);
      busch(1.38, 0.4, -1.1, 7, 1.05, 0.12, G);
    } else if (P === PLAETZE.mittel) {
      topf(-3.7, 0, -0.9, 1, 0xd9865a);
      busch(-3.7, 0.68, -0.9, 9, 1.9, 0.22, G);
      topf(4.1, 0, -1, 1, 0x5f9aa0);
      busch(4.1, 0.68, -1, 9, 2.1, 0.22, G);
    } else {
      topf(-2.75, 0, -1, 0.9, 0x5f9aa0);
      busch(-2.75, 0.6, -1, 8, 1.7, 0.2, G);
      topf(2.65, 0, -1.2, 0.9, 0xd9865a);
      busch(2.65, 0.6, -1.2, 8, 1.9, 0.2, G);
      topf(0, 2.95, -0.7, 0.5, 0xe7dcc2);
      busch(0, 3.28, -0.7, 7, 0.8, 0.1, G);
    }
    pflanzen.add(b.netz());
    // Hocker für Rudi: umgedrehter Topf
    const h = new Bau(),
      [x, y] = P.rudi;
    if (y > 0.4) {
      const g = y / 0.62;
      h.rolle(0.34 * g, 0.47 * g, 0.62 * g, 0xd98a5e, { p: [x, y - 0.31 * g, 0.35], n: 26 });
      h.rolle(0.51 * g, 0.51 * g, 0.14 * g, 0xcf7d50, { p: [x, 0.07 * g, 0.35], n: 26 });
    } else h.rolle(0.62, 0.66, y, 0xb07a48, { p: [x, y / 2, 0.35], n: 26, oben: 0xc48f5c });
    pflanzen.add(h.netz());
  }

  // ---------- Blüten ----------
  const mattglas = new THREE.MeshStandardMaterial({ color: 0xfbf8ee, roughness: 0.55, transparent: true, opacity: 0.93, emissive: 0xfff8e4,
    emissiveIntensity: 0.16 }),
    luecke = new THREE.MeshBasicMaterial({ color: TINTE, toneMapped: false });
  function neueBluete() {
    const g = new THREE.Group(),
      stiel = new THREE.Group(),
      kopf = new THREE.Group(), // schaut zur Kamera, dreht sich nicht um die Blickachse
      rad = new THREE.Group(), // Blätter, dreht sich
      bogen = new THREE.Group(),
      flecken = new THREE.Group(),
      ringstoff = new THREE.MeshStandardMaterial({ color: RINGFARBE.offen, roughness: 0.32, metalness: 0.55 }),
      ring = new THREE.Mesh(new THREE.TorusGeometry(RING, 0.055, 14, 72), ringstoff),
      glas = new THREE.Mesh(new THREE.CircleGeometry(RING, 64), mattglas),
      nabe = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 14), ringstoff);
    glas.position.z = -0.05;
    ring.position.z = 0.02;
    nabe.position.z = 0.1;
    nabe.scale.z = 0.7;
    ring.castShadow = true;
    const kelch = new THREE.Mesh(kelchform,
      new THREE.MeshStandardMaterial({ color: KELCHFARBE.offen, vertexColors: true, roughness: 0.62, side: THREE.DoubleSide }));
    kelch.position.z = -0.12;
    kelch.castShadow = true;
    kopf.add(kelch, glas, ring, nabe, rad, bogen);
    g.add(stiel, kopf, flecken);
    szene.add(g);
    return { g, stiel, kopf, rad, bogen, ring, ringstoff, kelch, flecken, mitte: new THREE.Vector3(), summe: 0, frei: 0, wem: null, dreh: 0,
      schwung: 0 };
  }
  const blueten = [neueBluete(), neueBluete(), neueBluete()],
    TOPF = [0x3f8f95, 0xd9865a, 0x8a6bb0];
  let P = PLAETZE.breit;

  function stelleBluete(b, i) {
    const [x, y] = P.blueten[i],
      unten = Math.max(...P.bretter.map((q) => q[1]).filter((q) => q < y - 0.8)),
      tief = P === PLAETZE.hoch && unten > 1 ? -0.55 : 0.1,
      s = new Bau(),
      hoch = y - RING - unten,
      topf = Math.min(0.62, hoch * 0.8);
    b.g.position.set(x, 0, 0);
    b.kopf.position.set(0, y, 0.2);
    for (const d of [...b.stiel.children]) w.entsorge(d);
    s.rolle(0.46, 0.33, topf, TOPF[i], { p: [0, unten + topf / 2, tief], n: 30 });
    s.rolle(0.51, 0.51, topf * 0.24, TOPF[i], { p: [0, unten + topf * 0.94, tief], n: 30 });
    s.rolle(0.44, 0.44, 0.03, 0x5a4030, { p: [0, unten + topf * 1.07, tief], n: 24 });
    s.stange([0, unten + topf, tief], [0, y - RING + 0.02, 0.18], 0.055, 0x5c9a55);
    if (hoch - topf > 0.12)
      for (const q of [-1, 1]) {
        const g = new THREE.SphereGeometry(1, 14, 8);
        g.translate(0, 1, 0);
        s.dazu(g, 0x5c9a55, { p: [0, unten + topf * 1.02, tief + 0.06], r: [0.25, 0, -q * 1.05], s: [0.16, 0.38, 0.05], oben: 0x9ccb7c });
      }
    b.stiel.add(s.netz());
    b.mitte.set(x, y, 0.2);
    b.flecken.position.set(0.35, unten + 0.012, 0.98);
    b.flecken.rotation.x = -Math.PI / 2;
    b.flecken.scale.set(0.95, 0.5, 1);
    b.flecken.visible = !(P === PLAETZE.hoch && unten > 1);
  }
  const drehung = (b) => (90 + b.frei / 2) * RAD;
  /** Bogen und Kreisausschnitt der Lücke, mittig nach oben */
  function zeigeLuecke(b) {
    for (const d of [...b.bogen.children]) w.entsorge(d);
    if (!b.frei || b.wem) return;
    const r0 = b.frei < 60 ? 0.42 : 0.32,
      von = (90 - b.frei / 2) * RAD,
      weit = b.frei * RAD,
      m = new THREE.Mesh(new THREE.RingGeometry(r0, r0 + 0.035, 48, 1, von, weit), luecke.clone());
    m.position.z = -0.02;
    b.bogen.add(m);
    b.r0 = r0;
  }
  function fleck(b, blatt) {
    const { umriss, farbe } = blatt.userData,
      m = new THREE.Mesh(new THREE.ShapeGeometry(form(umriss)),
        new THREE.MeshBasicMaterial({ color: GLAS[farbe], transparent: true, opacity: 0.34, depthWrite: false }));
    m.rotation.z = blatt.rotation.z;
    b.flecken.add(m);
    blatt.userData.fleck = m;
  }
  function haengeAn(b, blatt) {
    b.rad.add(blatt);
    blatt.position.set(0, 0, 0);
    blatt.scale.setScalar(1);
    blatt.rotation.set(0, 0, b.summe * RAD);
    b.summe += blatt.userData.w;
    fleck(b, blatt);
  }
  function leere(b) {
    for (const d of [...b.rad.children, ...b.flecken.children]) w.entsorge(d);
    b.summe = 0;
  }

  // ---------- Rudi ----------
  const rudi = baueRudi();
  szene.add(rudi.g);
  const heim = () => [P.rudi[0], P.rudi[1], 0.35];
  const DREHUNG = -0.42; // auf dem Hocker halb zu den Blüten gedreht
  function setzeRudi() {
    rudi.g.position.set(...heim());
    rudi.g.rotation.set(0, DREHUNG, 0);
    rudi.fliegt(false);
  }
  w.jeBild((dt, zeit) => {
    rudi.tick(dt, zeit);
    for (const b of blueten) {
      if (b.wem && !w.ruhig) b.dreh += dt * 0.12;
      b.rad.rotation.z = b.dreh;
      b.flecken.rotation.z = b.dreh;
    }
  });

  const lose = new Set(); // Blätter in der Luft
  function loses(info) {
    const m = baueBlatt(info);
    szene.add(m);
    lose.add(m);
    return m;
  }
  const weg = (m) => (lose.delete(m), w.entsorge(m));
  /** Punkt vor den Blüten unter einem Bildschirmpunkt (Pixel der Bühne) */
  function vorn(x, y, z = 1.1) {
    const q = r.$("bild").getBoundingClientRect();
    return w.aufEbene({ clientX: q.left + x, clientY: q.top + y }, z, [0, 0, 1]) ?? new THREE.Vector3(0, 0, z);
  }

  let raeumlich = "";
  function richte() {
    const f = r.frei(),
      a = f.b / Math.max(1, f.h),
      art = a > 1.75 ? "breit" : a > 1.22 ? "mittel" : "hoch";
    if (art !== raeumlich) {
      raeumlich = art;
      P = PLAETZE[art];
      baueBretter(P.bretter);
      bauePflanzen(P);
      blueten.forEach(stelleBluete);
      setzeRudi();
    }
    void w.zeige({ min: P.min, max: P.max, richtung: [0, 0.07, 1], rand: f.b < 500 ? [4, 4, 4, 4] : [10, 16, 8, 16] });
  }
  r.beiMass(richte);

  const sz = {
    w,
    blueten,
    rudi,
    aufbau: () => raeumlich,
    mitte: (i) => w.schirm(blueten[i].mitte),
    /** Radius einer Blüte in Pixeln */
    radius: () => w.massstab(blueten[0].mitte.toArray()) * RING,
    /** In schmale Lücken passt die Zahl nicht, dann sitzt sie auf dem Ring */
    knapp: (i) => blueten[i].frei < 50,
    /** Platz der Zahl in der Lücke */
    zahlOrt(i) {
      const b = blueten[i],
        d = sz.knapp(i) ? RING + 0.02 : b.frei < 90 ? 0.7 : 0.62;
      return w.schirm(b.mitte.clone().add(new THREE.Vector3(0, d, 0)));
    },
    /** Neue Partie: Blüten mit ihren Blättern vom Start */
    neu(liste) {
      for (const m of [...lose]) weg(m);
      setzeRudi();
      rudi.laune("ruhig");
      rudi.schau(-0.3, 0);
      liste.forEach((l, i) => sz.setze(i, l));
    },
    /** Zustand einer Blüte ohne Bewegung herstellen */
    setze(i, { blaetter, frei, wem }) {
      const b = blueten[i];
      leere(b);
      b.kopf.rotation.set(0, 0, 0);
      b.kopf.scale.setScalar(1);
      b.frei = frei;
      b.wem = wem;
      for (const x of blaetter) haengeAn(b, baueBlatt(x));
      b.dreh = drehung(b);
      b.ringstoff.color.set(RINGFARBE[wem ?? "offen"]);
      b.kelch.material.color.set(KELCHFARBE[wem ?? "offen"]);
      b.kelch.scale.setScalar(wem ? 1.07 : 1);
      b.ring.scale.setScalar(1);
      zeigeLuecke(b);
    },
    /** Ring einer Blüte hervorheben (Ziehen, Rückblick) */
    betone(i) {
      blueten.forEach((b, k) => b.ring.scale.set(k === i ? 1.035 : 1, k === i ? 1.035 : 1, k === i ? 1.9 : 1));
      blueten.forEach((b, k) => !b.wem && b.ringstoff.color.set(k === i ? 0x2b76c9 : RINGFARBE.offen));
    },
    /** Das Kind legt: Blatt fliegt vom Punkt (Pixel) an seine Stelle. Liefert das Blatt */
    async fliege(info, von, i) {
      const b = blueten[i],
        m = loses(info),
        a = vorn(von.x, von.y),
        ziel = b.mitte,
        d0 = -info.w * RAD * 0.5 + Math.PI / 2,
        d1 = b.dreh + b.summe * RAD;
      const dreh = d0 + ((((d1 - d0) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
      await w.lauf(0.42, (k) => {
        m.position.set(a.x + (ziel.x - a.x) * k, a.y + (ziel.y - a.y) * k, a.z + (ziel.z - a.z) * k + Math.sin(k * Math.PI) * 0.5);
        m.rotation.z = d0 + (dreh - d0) * k;
        m.scale.setScalar(0.75 + 0.25 * k);
      });
      return m;
    },
    /** Rudi holt das Teil unten ab und bringt es zur Blüte */
    async rudiHolt(info, von, i, genommen) {
      const b = blueten[i],
        a = vorn(von.x, von.y),
        ziel = b.mitte,
        h = heim(),
        g = rudi.g,
        ort = new THREE.Vector3(),
        kurve = (p0, p1, hoch) => (k) => ort.set(p0.x + (p1.x - p0.x) * k, p0.y + (p1.y - p0.y) * k + Math.sin(k * Math.PI) * hoch,
          p0.z + (p1.z - p0.z) * k);
      const s0 = g.position.clone(),
        seite = ziel.x > a.x ? 1 : -1,
        s1 = new THREE.Vector3(a.x - seite * 0.5, a.y - 1.0, 1.1);
      rudi.fliegt(true);
      rudi.laune("ruhig");
      rudi.schau(0, -0.4);
      r.klang.rausch({ dauer: 0.3, staerke: 0.07, von: 500, bis: 900 });
      const hin = kurve(s0, s1, 0.45);
      await w.lauf(0.36, (k) => (g.position.copy(hin(k)), (g.rotation.y = DREHUNG * (1 - k) + (s1.x < s0.x ? -0.5 : 0.5) * k)));
      genommen?.();
      const m = loses(info),
        s2 = new THREE.Vector3(ziel.x - seite * 0.95, ziel.y - 1.45, 1.05),
        her = kurve(s1, s2, 0.2),
        d1 = b.dreh + b.summe * RAD,
        im = new THREE.Vector3(),
        mitte = m.userData.umriss.reduce((s, [x, y]) => [s[0] + x / m.userData.umriss.length, s[1] + y / m.userData.umriss.length], [0, 0]);
      rudi.schau(seite * 0.5, 0.3);
      await w.lauf(0.46, (k) => {
        g.position.copy(her(k));
        g.rotation.y = (s1.x < s0.x ? -0.5 : 0.5) * (1 - k) + seite * 0.75 * k;
        g.updateMatrixWorld(true);
        rudi.spitze(im);
        const f = d1 - 1.2 * (1 - k),
          x = mitte[0] * Math.cos(f) - mitte[1] * Math.sin(f),
          y = mitte[0] * Math.sin(f) + mitte[1] * Math.cos(f),
          an = Math.max(0, (k - 0.72) / 0.28); // das letzte Stück gleitet das Blatt an seine Stelle
        m.rotation.z = f;
        m.scale.setScalar(0.8 + 0.2 * k);
        m.position.set(im.x - x * 0.8, im.y - y * 0.8, im.z + 0.1).lerp(ziel, an * an * (3 - 2 * an));
      });
      return m;
    },
    /** Rudi fliegt auf seinen Platz zurück (nicht darauf warten) */
    rudiHeim() {
      const g = rudi.g,
        s0 = g.position.clone(),
        r0 = g.rotation.y,
        h = heim();
      return w
        .lauf(0.5, (k) => {
          g.position.set(s0.x + (h[0] - s0.x) * k, s0.y + (h[1] - s0.y) * k + Math.sin(k * Math.PI) * 0.4, s0.z + (h[2] - s0.z) * k);
          g.rotation.y = r0 + (DREHUNG - r0) * k;
        })
        .then(() => rudi.fliegt(false));
    },
    /** Blatt sitzt: Lücke dreht sich wieder nach oben */
    async sitzt(m, i, frei) {
      const b = blueten[i];
      lose.delete(m);
      m.removeFromParent();
      haengeAn(b, m);
      b.frei = frei;
      const d0 = b.dreh,
        d1 = drehung(b);
      zeigeLuecke(b);
      if (!frei) return;
      const p0 = (frei / 2 + 90) * RAD;
      b.bogen.rotation.z = d0 - p0;
      await w.lauf(0.3, (k) => {
        b.dreh = d0 + (d1 - d0) * k;
        b.bogen.rotation.z = b.dreh - p0;
      });
      b.bogen.rotation.z = 0;
    },
    /** Blüte ist voll: Ring färbt sich, eine Umdrehung, Funken */
    async schliesse(i, wer) {
      const b = blueten[i],
        c = b.ringstoff.color.clone(),
        k0 = b.kelch.material.color.clone(),
        neu = new THREE.Color(RINGFARBE[wer]),
        k1 = new THREE.Color(KELCHFARBE[wer]),
        d0 = b.dreh;
      zeigeLuecke(b);
      const farben = b.rad.children.map((x) => GLAS[x.userData.farbe]);
      if (!w.ruhig) void w.funken([b.mitte.x, b.mitte.y, 0.7], farben, { n: 26, tempo: 3.4, dauer: 0.9, groesse: 0.11 });
      await w.lauf(
        0.85,
        (k) => {
          b.dreh = d0 + (w.ruhig ? 0 : Math.PI * 2 * k);
          b.ringstoff.color.copy(c).lerp(neu, Math.min(1, k * 2));
          b.kelch.material.color.copy(k0).lerp(k1, Math.min(1, k * 2));
          b.kelch.scale.setScalar(1 + 0.07 * k);
          b.kelch.rotation.z = w.ruhig ? 0 : -k * Math.PI * 0.5;
          b.kopf.scale.setScalar(1 + Math.sin(k * Math.PI) * 0.07);
        },
        KURVE.raus,
      );
      b.wem = wer;
      b.dreh = d0;
    },
    /** Teil passt nicht hinein: prallt ab und fällt */
    async klemmt(m, i) {
      const x0 = m.position.x,
        y0 = m.position.y,
        b = blueten[i];
      await w.lauf(0.28, (k) => ((m.position.z = 0.42), (m.position.x = x0 + Math.sin(k * 18) * 0.07),
        (b.kopf.rotation.z = Math.sin(k * 18) * 0.03)));
      b.kopf.rotation.z = 0;
      await w.lauf(0.4, (k) => ((m.position.y = y0 - 4.5 * k), (m.position.z = 0.42 + 1.6 * k), (m.rotation.z += 0.03)), KURVE.rein);
      weg(m);
    },
    /** Zu wenig Platz übrig: neue Blätter fallen ab, die vom Start bleiben */
    async welke(i, stand) {
      const b = blueten[i],
        n = stand.blaetter.length,
        fallen = b.rad.children.slice(n);
      for (const d of [...b.bogen.children]) w.entsorge(d);
      const start = fallen.map((m) => {
        const p = new THREE.Vector3(),
          q = m.getWorldQuaternion(new THREE.Quaternion());
        m.getWorldPosition(p);
        szene.attach(m);
        lose.add(m);
        w.entsorge(m.userData.fleck);
        return { m, p, z: new THREE.Euler().setFromQuaternion(q).z };
      });
      await w.lauf(
        0.6,
        (k) =>
          start.forEach((s, j) => {
            s.m.position.set(s.p.x + (j % 2 ? 0.7 : -0.7) * k, s.p.y - 4.2 * k * k, s.p.z + 0.5 + k);
            s.m.rotation.z = s.z + (j % 2 ? 2 : -2) * k;
          }),
        KURVE.gerade,
      );
      start.forEach((s) => weg(s.m));
      b.summe = stand.blaetter.reduce((s, x) => s + x.w, 0);
      const d0 = b.dreh;
      b.frei = stand.frei;
      const d1 = drehung(b);
      await w.lauf(0.3, (k) => (b.dreh = d0 + (d1 - d0) * k));
      zeigeLuecke(b);
    },
    /** welche Blüte liegt unter dem Punkt (Pixel)? -1 = keine */
    trifft(x, y, weit = 1.25) {
      const R = sz.radius() * weit;
      let best = -1,
        nah = R;
      blueten.forEach((_, i) => {
        const m = sz.mitte(i),
          d = Math.hypot(m.x - x, m.y - y);
        if (d < nah) ((nah = d), (best = i));
      });
      return best;
    },
    /** Rudi hüpft auf der Stelle */
    huepfe: (n = 2) =>
      w.lauf(0.32 * n, (k) => (rudi.g.position.y = heim()[1] + Math.abs(Math.sin(k * Math.PI * n)) * 0.28), KURVE.gerade)
        .then(() => (rudi.g.position.y = heim()[1])),
  };
  return sz;
}
