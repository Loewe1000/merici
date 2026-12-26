// 3D-Bühne des Monsterlifts: Schacht, Feder, Korb, Monster, Gold. Kennt keine Regeln, nur Tiefen in Metern.
import { Bau } from "../../spielwerk/bau.js";
import { KURVE } from "../../spielwerk/welt.js";
import { bergwerk, HALLE, lore, nische, SCHACHT, schein, scheinWeg, VORN } from "./kulisse.js";
import { baueMonster, monsterWeg } from "./monster.js";

const HAKEN = 2.95, // Höhe der Öse über dem Korbboden
  AUFHAENGUNG = HALLE - 0.72,
  WINDUNGEN = 17,
  Z = -0.12, // Mitte des Korbs
  HINTEN_KORB = -1.2, // hintere Pfosten des Korbs
  GROSS = 0.88; // so passen drei nebeneinander, ohne sich zu berühren

export function baueSzene(r, w) {
  const { THREE, szene } = w;
  let H = 9,
    tief = 60,
    fest = null, // Fels und Schacht
    gebaut = "",
    schmal = false,
    lauf = 0;

  // ---------- Feder ----------
  const RUND = 7, STUECKE = WINDUNGEN * 16,
    federGeo = new THREE.BufferGeometry(),
    federOrt = new Float32Array((STUECKE + 1) * RUND * 3),
    federNormal = new Float32Array((STUECKE + 1) * RUND * 3),
    federIdx = [];
  for (let i = 0; i < STUECKE; i++) for (let j = 0; j < RUND; j++) {
    const a = i * RUND + j, b = i * RUND + ((j + 1) % RUND);
    federIdx.push(a, a + RUND, b, b, a + RUND, b + RUND);
  }
  federGeo.setIndex(federIdx);
  federGeo.setAttribute("position", new THREE.BufferAttribute(federOrt, 3));
  federGeo.setAttribute("normal", new THREE.BufferAttribute(federNormal, 3));
  const feder = new THREE.Mesh(federGeo, new THREE.MeshStandardMaterial({ color: 0xb9c4c4, roughness: 0.32, metalness: 0.75 }));
  feder.castShadow = true;
  feder.frustumCulled = false;
  szene.add(feder);
  let federLang = -1;
  /** Feder von der Aufhängung bis zum Haken: Der Draht bleibt gleich dick */
  function streckeFeder(l) {
    if (Math.abs(l - federLang) < 1e-4) return;
    federLang = l;
    const R = 0.3 - Math.min(0.1, l * 0.006), d = 0.042, steig = l / (WINDUNGEN * 2 * Math.PI), n = Math.hypot(R, steig);
    for (let i = 0; i <= STUECKE; i++) {
      const t = (i / STUECKE) * WINDUNGEN * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t),
        ende = Math.min(1, Math.min(i, STUECKE - i) / 14), q = R * ende; // läuft an beiden Enden in die Mitte
      for (let j = 0; j < RUND; j++) {
        const a = (j / RUND) * 2 * Math.PI, ca = Math.cos(a), sa = Math.sin(a), k = (i * RUND + j) * 3,
          nx = c * ca + (s * steig / n) * sa, ny = (R / n) * sa, nz = s * ca - (c * steig / n) * sa;
        federOrt[k] = c * q + nx * d;
        federOrt[k + 1] = AUFHAENGUNG - (i / STUECKE) * l + ny * d;
        federOrt[k + 2] = s * q + nz * d + Z;
        federNormal[k] = nx;
        federNormal[k + 1] = ny;
        federNormal[k + 2] = nz;
      }
    }
    federGeo.attributes.position.needsUpdate = federGeo.attributes.normal.needsUpdate = true;
  }

  // ---------- Korb ----------
  const korb = new THREE.Group();
  {
    const b = new Bau(), h = 0x8a5c34, hell = 0xb07b47, eisen = 0x5a6466, B = 1.42;
    b.kasten(2 * B, 0.1, 2.23, h, { p: [0, -0.05, -0.14], rausch: 0.05 });
    for (let i = 0; i < 6; i++) b.kasten(0.44, 0.03, 2.21, i % 2 ? hell : 0xa06f3f, { p: [-1.18 + i * 0.472, 0.0, -0.14] });
    // zwei Stufen
    b.kasten(2 * B - 0.1, 0.52, 0.72, 0x7a5130, { p: [0, 0.27, -0.2] }).kasten(2 * B - 0.1, 1.07, 0.66, 0x6d472a, { p: [0, 0.54, -0.88] });
    for (const x of [-B, B]) for (const z of [HINTEN_KORB, 0.92]) b.kasten(0.1, z > 0 ? 0.38 : 1.3, 0.1, h, { p: [x, z > 0 ? 0.16 : 0.62, z] });
    for (const y of [0.1, 0.27]) b.kasten(2 * B + 0.1, 0.075, 0.06, hell, { p: [0, y, 0.94], rausch: 0.05 });
    for (const x of [-B, B]) for (const y of [0.1, 0.27]) b.kasten(0.06, 0.075, 2.18, hell, { p: [x, y, -0.14] });
    for (const x of [-B, B]) for (const z of [HINTEN_KORB, 0.92])
      b.stange([x, z > 0 ? 0.33 : 1.25, z], [0, HAKEN - 0.12, 0], 0.024, 0xcdb27c, { n: 7 });
    b.ring(0.12, 0.035, 0xc99a45, { p: [0, HAKEN - 0.05, 0], r: [0, Math.PI / 2, 0], n: 18 });
    for (const x of [-B, B]) for (const z of [HINTEN_KORB, 0.92]) b.kasten(0.14, 0.09, 0.14, eisen, { p: [x, -0.03, z] });
    // Zeiger zur Messlatte
    b.dreiecke([[[-1.42, 0.12, 1.16], [-1.42, -0.12, 1.16], [-1.86, 0, 1.16]], [[-1.42, 0.12, 1.1], [-1.86, 0, 1.1], [-1.42, -0.12, 1.1]]], 0xb03a1f);
    b.kasten(0.24, 0.1, 0.32, eisen, { p: [-1.36, 0, 1.0] });
    korb.add(b.netz());
  }
  korb.position.z = Z;
  const korbLicht = new THREE.PointLight(0xffd9a0, 5, 7, 1.6);
  korbLicht.position.set(0, 1.7, 1.9);
  korb.add(korbLicht);
  szene.add(korb);
  let korbY = 0;
  const stelleKorb = (y) => {
    korbY = y;
    korb.position.y = y;
    streckeFeder(AUFHAENGUNG - (y + HAKEN));
  };
  stelleKorb(0);

  // ---------- Licht in der Halle, Lore ----------
  for (const x of [-3.05, 3.05]) {
    const l = new THREE.PointLight(0xffc27a, 9, 9, 1.7);
    l.position.set(x, 3.2, 0.5);
    szene.add(l);
  }
  const wagen = lore();
  wagen.position.set(3.2, 0.04, 0.35);
  szene.add(wagen);

  // ---------- Gold ----------
  const goldStoff = new THREE.MeshStandardMaterial({ color: 0xffbf2e, metalness: 0.55, roughness: 0.28, emissive: 0x7a4a00,
    emissiveIntensity: 0.55 }),
    goldGeo = (() => {
      const g = new THREE.IcosahedronGeometry(0.27, 1).toNonIndexed(), p = g.attributes.position, m = new Map();
      for (let i = 0; i < p.count; i++) {
        const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(2)).join();
        if (!m.has(k)) m.set(k, 0.84 + ((m.size * 37) % 29) / 90);
        p.setXYZ(i, p.getX(i) * m.get(k) * 1.1, p.getY(i) * m.get(k) * 0.92, p.getZ(i) * m.get(k));
      }
      g.computeVertexNormals();
      return g;
    })();
  const goldDinge = new Map(); // Tiefe → { g, nugget, da }
  let imWagen = 0;
  const yVon = (d) => (-d / tief) * H;
  let klein = 1; // liegt Gold dicht beieinander, sind alle Nischen kleiner, damit sie sich nicht überdecken
  function stelleGold() {
    const l = [...goldDinge.keys()].sort((a, b) => a - b), dicht = Math.min(...l.slice(1).map((d, i) => d - l[i]));
    klein = Math.max(0.55, Math.min(1, ((dicht / tief) * H) / 0.98));
    for (const [d, { g, nugget, da }] of goldDinge) {
      g.position.set(SCHACHT + 0.55, yVon(d), VORN);
      g.scale.set(klein, klein, 1); // die Höhlung bleibt vor der unebenen Wand
      if (!da) continue;
      nugget.position.set(SCHACHT + 0.55, yVon(d) + 0.24 * klein, VORN + 0.26);
      nugget.scale.setScalar(klein);
    }
  }
  const vorrat = []; // Nischen und Nuggets der letzten Schicht, werden wiederverwendet
  function setzeGold(liste) {
    for (const q of goldDinge.values()) {
      q.g.removeFromParent();
      q.nugget.removeFromParent();
      vorrat.push(q);
    }
    goldDinge.clear();
    imWagen = 0;
    for (const d of liste) {
      const q = vorrat.pop() ?? { g: nische(), nugget: new THREE.Group() };
      if (!q.nugget.children.length) {
        const stein = new THREE.Mesh(goldGeo, goldStoff);
        stein.castShadow = true;
        q.nugget.add(stein, schein(1.15, 0, 0.42));
      }
      q.nugget.rotation.set(0, 0, 0);
      q.nugget.children[0].rotation.y = d;
      q.nugget.children[1].material.opacity = 0.42;
      szene.add(q.g, q.nugget);
      q.da = true;
      goldDinge.set(d, q);
    }
    stelleGold();
  }

  // ---------- Monster ----------
  const alle = [];
  for (const art of ["rot", "blau"]) for (let i = 0; i < 6; i++) {
    const m = baueMonster(art, alle.length);
    m.g.scale.setScalar(GROSS);
    Object.assign(m, { nr: i, platz: "", weg: null });
    szene.add(m.g);
    alle.push(m);
  }
  const drin = { rot: [], blau: [] };
  /** Plätze im Korb: vorn drei, dahinter eine Stufe höher */
  function sitze(n) {
    const reihen = n <= 3 ? [n] : n <= 6 ? [Math.ceil(n / 2), Math.floor(n / 2)] : [3, 3, 1],
      l = [];
    reihen.forEach((k, j) => {
      for (let i = 0; i < k; i++) l.push([(i - (k - 1) / 2) * 0.92, [0.02, 0.54, 1.08][j], [0.56, -0.16, -0.88][j]]);
    });
    return l.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  }
  function schicke(m, ort, dreh, sofort, hoch = 0.75) {
    const kennung = ort.join() + (m.g.parent === korb);
    if (m.platz === kennung) return;
    m.platz = kennung;
    if (sofort) {
      m.weg = null;
      m.g.position.set(...ort);
      m.g.rotation.y = dreh;
      return;
    }
    const von = m.g.position.clone();
    m.weg = { von, ort, dreh, dreh0: m.g.rotation.y, t: 0, dauer: 0.24 + Math.min(0.24, von.distanceTo(new THREE.Vector3(...ort)) * 0.09), hoch };
  }
  /** So viele rote und blaue im Korb, der Rest wartet an der Rampe */
  function ladung(rot, blau, sofort = false) {
    const soll = { rot, blau };
    for (const art of ["rot", "blau"]) {
      const wartend = alle.filter((m) => m.art === art && !drin[art].includes(m)).sort((a, b) => a.warteNr - b.warteNr || a.nr - b.nr);
      while (drin[art].length < soll[art]) {
        const m = wartend.shift();
        korb.attach(m.g);
        drin[art].push(m);
      }
      while (drin[art].length > soll[art]) {
        const m = drin[art].pop();
        szene.attach(m.g);
        wartend.unshift(m);
      }
      wartend.forEach((m, i) => {
        m.warteNr = i;
        const s = art === "rot" ? -1 : 1;
        const platz = i + (art === "blau" && i > 0); // hinter der Lore bleibt frei
        schicke(m, [s * (2.4 + platz * 0.92), 0.05, i % 2 ? -0.95 : -0.55], -s * 0.35, sofort, i < 1 ? 0.75 : 0.16);
      });
    }
    const S = sitze(rot + blau);
    [...drin.rot, ...drin.blau].forEach((m, i) => schicke(m, S[i], 0, sofort, 0.8));
  }
  const imKorb = () => [...drin.rot, ...drin.blau];
  /** das blaue Monster, das vorn am weitesten rechts sitzt */
  const greifer = () => drin.blau.reduce((a, m) => (!a || m.g.position.x + m.g.position.z > a.g.position.x + a.g.position.z ? m : a), null);
  w.jeBild((dt, zeit) => {
    for (const m of alle) {
      if (m.weg) {
        const q = m.weg;
        q.t = Math.min(1, q.t + dt / q.dauer);
        const k = q.t * q.t * (3 - 2 * q.t);
        m.g.position.set(...q.ort.map((z, i) => q.von.getComponent(i) + (z - q.von.getComponent(i)) * k));
        m.g.position.y += q.hoch * 4 * q.t * (1 - q.t);
        m.g.rotation.y = q.dreh0 + (q.dreh - q.dreh0) * k;
        const st = q.t > 0.86 ? 1 - (q.t - 0.86) * 0.8 : 1 + Math.sin(q.t * Math.PI) * 0.06; // landet in den Knien
        m.g.scale.set(2 - st, st, 2 - st).multiplyScalar(GROSS);
        if (q.t === 1) {
          m.weg = null;
          m.g.scale.setScalar(GROSS);
        }
      }
      m.bild(dt, zeit);
    }
  });

  // ---------- Bühne ----------
  function richte() {
    const f = r.frei();
    if (f.b < 40 || f.h < 40) return;
    const B = f.b > 300 && f.b < 520 ? 7 : 6.75,
      u = Math.min(f.b / B, f.h / (9 + HALLE + 0.7)), // Pixel je Einheit
      h = Math.max(7.5, Math.min(17, f.h / u - HALLE - 0.75)),
      neuH = Math.round(h * 4) / 4;
    schmal = f.b / u < 8;
    const k = neuH + "|" + tief;
    if (k !== gebaut) {
      gebaut = k;
      H = neuH;
      if (fest) w.entsorge(fest);
      szene.add((fest = bergwerk(H, tief)));
      if (goldDinge.size) stelleGold();
    }
    const x = schmal ? [-3.05, f.b > 300 ? 3.95 : 3.65] : [-3.2, 3.6];
    w.zeige({ min: [x[0], -H - 0.55, VORN], max: [x[1], HALLE + 0.1, VORN], richtung: [0, 0.045, 1], rand: [2, 0, 2, 0] });
  }
  r.beiMass(richte);

  const punkt = (x, y, z) => w.schirm([x, y, z]),
    hand = new THREE.Vector3();

  return {
    w,
    schmal: () => schmal,
    /** neue Schicht: Schachttiefe in m und Goldtiefen */
    neu({ tief: t, gold }) {
      lauf++;
      tief = t;
      richte();
      stelleKorb(0);
      setzeGold(gold);
      for (const m of alle) (m.laune("ruhig"), m.greif(null), m.schau(0, 0));
    },
    ladung,
    /** Fährt auf d Meter und schwingt nach. Danach hängt der Korb still */
    async fahre(d, kurz) {
      const ziel = -yVon(d), ueber = Math.max(0.02, Math.min(0.2, 1.1 / ziel, (H + 0.95 - ziel) / ziel)),
        om = Math.PI / (kurz ? 0.68 : 0.82), be = (-Math.log(ueber) * om) / Math.PI, dauer = Math.min(2.5, Math.log((ziel * 1.0) / 0.012) / be);
      for (const m of imKorb()) (m.laune("fahrt"), m.schau(0, -0.6));
      await w.lauf(dauer, (k) => {
        const t = k * dauer;
        stelleKorb(k === 1 ? -ziel : -ziel * (1 - Math.exp(-be * t) * (Math.cos(om * t) + (be / om) * Math.sin(om * t))));
        korb.rotation.z = Math.sin(t * 5) * 0.02 * (1 - k);
      }, KURVE.gerade);
      for (const m of imKorb()) m.laune("ruhig");
    },
    /** ein blaues Monster holt das Gold in der Tiefe d in den Korb */
    async hole(d) {
      const q = goldDinge.get(d), m = greifer(), n = q.nugget, von = n.position.clone(), z = new THREE.Vector3();
      for (const o of imKorb()) o.schau(o === m ? 1 : 0.7, 0);
      const ruhe = w.jeBild(() => m.greif(z.copy(n.position)));
      await w.warte(0.32);
      q.da = false;
      await w.lauf(0.4, (k) => {
        m.hand(hand);
        n.position.lerpVectors(von, z.set(korb.position.x + 1.05, korbY + 0.72, 1.15), k);
      });
      ruhe();
      m.greif(null);
      korb.attach(n);
      for (const o of imKorb()) o.laune("froh");
    },
    /** kein Gold hier: Das blaue Monster streckt sich zum nächsten Stück, wenn es nah ist */
    async daneben(g, diff) {
      const m = greifer(), nah = g !== null && Math.abs(diff) <= 9;
      for (const o of imKorb()) o.schau(nah ? 0.9 : 0, nah ? Math.sign(-diff) * 0.9 : 0);
      if (nah) {
        const ziel = goldDinge.get(g).nugget.position, p = new THREE.Vector3(), z = new THREE.Vector3(),
          ab = w.jeBild((_, t) => {
            m.g.getWorldPosition(p);
            z.copy(ziel).sub(p.setY(p.y + 0.6));
            const l = z.length();
            m.greif(p.addScaledVector(z.normalize(), Math.min(l * 0.8, 1.15) + Math.sin(t * 14) * 0.06));
          });
        await w.warte(0.6);
        ab();
        m.greif(null);
      } else await w.warte(0.25);
      for (const o of imKorb()) o.laune("schade");
    },
    async hoch() {
      const von = korbY;
      await w.lauf(0.45 + Math.abs(von) * 0.045, (k) => stelleKorb(von * (1 - k)));
    },
    /** Gold aus dem Korb in die Lore */
    async lade(d) {
      const n = goldDinge.get(d)?.nugget;
      if (!n) return;
      szene.attach(n);
      const von = n.position.clone(), i = imWagen++,
        nach = new THREE.Vector3(3.2 + [-0.28, 0.24, 0, -0.18, 0.2][i % 5], 0.6 + 0.21 * klein + Math.floor(i / 2) * 0.17, 0.35
          + [0.12, -0.08, 0.14, -0.1, 0.05][i % 5]);
      await w.lauf(0.45, (k) => {
        n.position.lerpVectors(von, nach, k);
        n.position.y += 1.3 * 4 * k * (1 - k);
        n.rotation.z = k * 3;
      });
      n.children[1].material.opacity = 0.25;
    },
    ruhig: () => imKorb().forEach((m) => (m.laune("ruhig"), m.schau(0, 0))),
    stimmung: (l) => alle.forEach((m) => (m.laune(l), m.schau(0, 0))),
    funkle(d) {
      void w.funken([SCHACHT + 0.55, yVon(d) + 0.3, VORN + 0.5], [0xffd45e, 0xffb52e, 0xfff0b8],
        { n: 16, tempo: 2.2, dauer: 0.7, groesse: 0.09, schwere: 6 });
    },
    konfetti() {
      void w.funken([0, 1.5, 1.2], [0xffcf4a, 0xe9753f, 0x6cb9e6, 0xf6ead0], { n: 60, tempo: 5, dauer: 1.5, groesse: 0.13 });
    },
    /** Punkte in Pixeln der Bühne */
    skalaOrt: (d) => punkt(-SCHACHT - 0.33, yVon(d), VORN + 0.16),
    latteLinks: () => punkt(-SCHACHT - 0.56, 0, VORN + 0.16).x,
    goldOrt: (d) => punkt(SCHACHT + 0.55, yVon(d), VORN + 0.3),
    goldFeld(d) {
      const a = punkt(SCHACHT + 0.55 - 0.5 * klein, yVon(d) + 0.8 * klein, VORN), b = punkt(SCHACHT + 0.55 + 0.5 * klein, yVon(d) - 0.1, VORN);
      return { x: a.x, y: a.y, b: b.x - a.x, h: b.y - a.y };
    },
    /** Größe der Nischen, 1 = normal */
    nische: () => klein,
    einheit: () => w.massstab([0, 0, VORN]),
    schachtFeld() {
      const a = punkt(-SCHACHT, HALLE, VORN), b = punkt(SCHACHT, -H, VORN);
      return { x: a.x, y: a.y, b: b.x - a.x, h: b.y - a.y };
    },
    /** angetipptes Monster: { art, drin } oder null */
    monsterBei(e) {
      const t = w.treffer(e, alle.map((m) => m.g));
      if (!t) return null;
      const m = alle.find((x) => x.g === t.ding);
      return { art: m.art, drin: drin[m.art].includes(m) };
    },
    rampeOrt(art) {
      const s = art === "rot" ? -1 : 1, p = punkt(s * 2.4, 0.6, -0.5);
      return p;
    },
    /** kleines Bild eines Monsters für das Bedienfeld */
    bildchen(art) {
      const G = 192, s = new THREE.Scene(), k = new THREE.PerspectiveCamera(20, 1, 0.1, 20), m = baueMonster(art, 0), re = w.renderer,
        g = document.createElement("canvas");
      m.bild(0.5, 1);
      s.add(m.g, new THREE.HemisphereLight(0xfff4e0, 0x8a7355, 1.5));
      const l = new THREE.DirectionalLight(0xfff0d8, 2.4);
      l.position.set(-2, 3, 4);
      s.add(l);
      s.background = new THREE.Color(0xf6ecd6);
      s.environment = szene.environment;
      s.environmentIntensity = 0.4;
      k.position.set(0, 0.85, 3.9);
      k.lookAt(0, 0.62, 0);
      const alt = re.toneMapping, B = re.domElement;
      re.toneMapping = THREE.NoToneMapping;
      const d = re.getPixelRatio();
      re.setViewport(0, 0, G / d, G / d);
      re.setScissor(0, 0, G / d, G / d);
      re.setScissorTest(true);
      re.render(s, k);
      g.width = g.height = G;
      g.getContext("2d").drawImage(B, 0, B.height - G, G, G, 0, 0, G, G);
      re.setScissorTest(false);
      re.setViewport(0, 0, B.width / d, B.height / d);
      re.toneMapping = alt;
      return g.toDataURL();
    },
    zeigeMonster(an) {
      if (an) w.zeige({ min: [-1.1, 0, 0.3], max: [1.1, 1.35, 0.6], richtung: [0.25, 0.12, 1] });
      else richte();
    },
    probe: { alle, korb: () => korbY, H: () => H },
    beende() {
      monsterWeg();
      scheinWeg();
    },
  };
}
