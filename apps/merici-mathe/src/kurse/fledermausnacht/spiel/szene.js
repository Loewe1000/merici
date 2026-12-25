// Mondnacht über dem Wald: Karte, Wege, Schilder, Frieda und die Falter. Kennt keine Regeln.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";
import { KURVE } from "../../spielwerk/welt.js";
import { wuerfel } from "../../spielwerk/zufall.js";
import { eule, falter, frieda, kind, scheinBild } from "./figuren.js";
import { astbaum, bau, baumkrone, hoehle } from "./orte.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z),
  PI = Math.PI,
  SCHWEBE = 1.15, // Flughöhe
  DAHEIM = 0.72, // vor der Höhle tiefer, damit man die Kinder sieht
  WEIT = { beere: 0.05, heu: 1.3, zelt: 1.25, kirche: 1.15, laterne: 1.1, teich: 1.25 }, // Abstand des Bauwerks vom Platz
  GROSS = 0.86; // Größe von Frieda

export function baueSzene(r, w) {
  const { szene } = w,
    schilder = r.$("schilder");
  let karte = null,
    welt = null, // alles, was zu einer Karte gehört
    hoch = false,
    orte = [],
    wege = [],
    faktor = 1, // Figuren am Handy größer
    dorf = null,
    hindernisse = { schilder: [], falter: [], plaetze: [], haeuser: [] }, // Rechtecke in Pixeln
    klein = false, // Handy: je Platz ein Falter mit Zahl
    beiUmbau = null,
    eulePos = null,
    schlaf = null;

  // ---------- Himmel als Bild hinter den Hügeln ----------
  const himmel = new THREE.Mesh(
    new THREE.PlaneGeometry(70, 16),
    new THREE.ShaderMaterial({
      uniforms: { morgen: { value: 0 }, zeit: { value: 0 } },
      vertexShader: "varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: `varying vec2 v; uniform float morgen,zeit;
        float z(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
        void main(){ float h=clamp((v.y+3.4)/2.6,0.,1.);
          vec3 nacht=mix(vec3(.17,.22,.50),vec3(.045,.06,.20),h);
          vec3 frueh=mix(vec3(1.,.62,.42),mix(vec3(.72,.42,.62),vec3(.22,.25,.55),smoothstep(.35,1.,h)),smoothstep(0.,.45,h));
          vec3 c=mix(nacht,frueh,morgen*.95);
          vec2 g=floor(v*3.4), q=fract(v*3.4)-.5; float s=z(g);
          vec2 o=vec2(z(g+3.),z(g+7.))*.6-.3; float d=length(q-o);
          c+=step(.8,s)*smoothstep(.075,.0,d)*(1.-morgen)*(.65+.35*sin(zeit*1.2+s*60.))*vec3(1.,.95,.8);
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    }),
  );
  szene.add(himmel);
  const mond = new THREE.Group(),
    scheibe = new THREE.Mesh(new THREE.CircleGeometry(0.6, 48), new THREE.MeshBasicMaterial({ color: 0xfff3cd, toneMapped: false })),
    hof = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 4.4),
      new THREE.MeshBasicMaterial({ map: scheinBild(), color: 0xffe9b0, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending,
        depthWrite: false }),
    );
  for (const [x, y, g] of [[-0.18, 0.18, 0.12], [0.21, 0.04, 0.085], [-0.04, -0.25, 0.15], [0.25, -0.27, 0.06], [-0.34, -0.08, 0.06]]) {
    const k = new THREE.Mesh(new THREE.CircleGeometry(g, 24), new THREE.MeshBasicMaterial({ color: 0xf0dca4, toneMapped: false }));
    k.position.set(x, y, 0.01);
    mond.add(k);
  }
  hof.position.z = -0.02;
  mond.add(hof, scheibe);
  szene.add(mond);
  const laterne = new THREE.PointLight(0xffb765, 9, 6, 1.6); // wandert mit Frieda
  szene.add(laterne);

  // ---------- Frieda, für alle Karten dieselbe ----------
  const f = frieda();
  f.scale.setScalar(GROSS);
  szene.add(f);
  let tempo = 9,
    neigung = 0,
    morgen = 0,
    kopfZiel = null;
  const wach = [];
  w.jeBild((dt, zeit) => {
    f.userData.lebe(dt, zeit, tempo);
    f.rotation.y += (neigung * 0.55 - f.rotation.y) * Math.min(1, dt * 8);
    if (!schlaf) f.rotation.z += (-neigung * 0.16 - f.rotation.z) * Math.min(1, dt * 8);
    laterne.position.set(f.position.x, f.position.y + 0.7, f.position.z + 1.5);
    himmel.material.uniforms.zeit.value = zeit;
    for (const x of wach) x(dt, zeit);
    for (const o of orte) for (const m of o.falter) if (!m.unterwegs) m.g.userData.lebe(zeit);
  });

  // ---------- Karte ----------
  let kopf = 1; // hochkant liegt die Höhle immer oben, sonst stünde sie vor ihrem Platz: gespiegelte Karten dafür drehen
  const ort3 = (o) => (hoch ? V(o.z - 5, 0, (o.x - 8) * kopf) : V(o.x - 8, 0, o.z - 5));
  const masse = () => (hoch ? { b: 5, t: 8 } : { b: 8, t: 5 });
  function istHoch() {
    const q = r.frei();
    return q.b / q.h < 1.05;
  }
  function kurve(a, b, bogen) {
    const d = b.clone().sub(a),
      n = V(-d.z, 0, d.x).normalize(),
      s = hoch ? -bogen * kopf : bogen;
    return new THREE.CatmullRomCurve3([
      a,
      a.clone().addScaledVector(d, 0.3).addScaledVector(n, s),
      a.clone().addScaledVector(d, 0.5).addScaledVector(n, s * 0.15),
      a.clone().addScaledVector(d, 0.72).addScaledVector(n, -s * 0.7),
      b,
    ]);
  }
  function band(k, breite, y, farbe, deck = 1) {
    const N = 48,
      pos = [],
      idx = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N,
        p = k.getPointAt(t),
        q = k.getTangentAt(t),
        x = -q.z,
        z = q.x,
        h = (breite / 2) * (1 + 0.12 * Math.sin(i * 1.7));
      pos.push(p.x + x * h, y, p.z + z * h, p.x - x * h, y, p.z - z * h);
      if (i) idx.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: farbe, roughness: 1, side: THREE.DoubleSide, transparent: deck < 1,
      opacity: deck }));
    m.receiveShadow = true;
    return m;
  }
  /** größte Lücke zwischen den abgehenden Wegen: dort steht das Bauwerk */
  function luecke(i) {
    const p = orte[i].p,
      a = wege.filter((x) => x.von === i || x.nach === i).map((x) => {
        const q = x.kurve.getPointAt(x.von === i ? 0.22 : 0.78);
        return Math.atan2(q.z - p.z, q.x - p.x);
      });
    // Die Höhle ist groß: Wege und Plätze dahinter wären nicht zu sehen
    const hinten = i ? [] : [...wege.flatMap((x) => x.kurve.getSpacedPoints(26)), ...orte.slice(1).flatMap((o) => Array(6).fill(o.p))],
      verdeckt = (x, y) => hinten.filter((q) => Math.abs(q.x - x) < 1.55 && q.z > y - 2.1 && q.z < y + 0.35).length;
    let best = { wert: -99 };
    for (let k = 0; k < 48; k++) {
      const v = (k / 48) * PI * 2 - PI,
        frei = Math.min(...a.map((x) => Math.abs(Math.atan2(Math.sin(x - v), Math.cos(x - v))))),
        m = masse(),
        q = [p.x + Math.cos(v) * 1.15, p.z + Math.sin(v) * 1.15],
        raus = Math.max(0, Math.abs(q[0]) - m.b - 0.2) + Math.max(0, Math.abs(q[1]) - m.t + 0.1),
        wert = Math.min(frei, i ? 1.25 : 1.5) - Math.sin(v) * (i ? 0.5 : 0.25) - raus * 1.4
          - 0.15 * verdeckt(p.x + Math.cos(v) * 1.3, p.z + Math.sin(v) * 1.3); // lieber hinter dem Platz als davor
      if (wert > best.wert) best = { wert, v };
    }
    return best.v;
  }
  function baue(k, saat = 1) {
    karte = k;
    hoch = istHoch();
    kopf = k.orte[0].x > 9 ? -1 : 1;
    raeumeKarte();
    welt = new THREE.Group();
    szene.add(welt);
    const z = wuerfel(saat * 31 + 5),
      m = masse();
    orte = k.orte.map((o) => ({ ...o, p: ort3(o), falter: [] }));
    wege = k.wege.map((x) => ({ ...x, kurve: kurve(orte[x.von].p, orte[x.nach].p, x.bogen) }));
    const linien = wege.map((x) => x.kurve.getSpacedPoints(26));
    // Plätze
    orte.forEach((o, i) => {
      const v = luecke(i),
        haus = i === 0 ? hoehle() : bau(o.platz),
        weit = i === 0 ? 1.3 : (WEIT[o.platz] ?? 1.05);
      haus.position.set(o.p.x + Math.cos(v) * weit, 0, o.p.z + Math.sin(v) * weit * (i === 0 ? 1 : 0.9));
      haus.scale.setScalar(i === 0 ? 0.92 : 0.94);
      haus.rotation.y = Math.max(-0.35, Math.min(0.35, -(haus.position.x - o.p.x) * 0.3));
      if (!i) haus.rotation.x = -0.32; // Eingang etwas nach oben, zum Betrachter
      welt.add(haus);
      o.haus = haus;
      if (haus.userData.lebe) wach.push(haus.userData.lebe);
      const kreis = new THREE.Mesh(new THREE.CircleGeometry(0.62, 36), new THREE.MeshStandardMaterial({ color: 0xb9b5dc, roughness: 1 })),
        ring = new THREE.Mesh(new THREE.RingGeometry(0.66, 0.8, 44),
          new THREE.MeshBasicMaterial({ color: 0xffd778, toneMapped: false, transparent: true, opacity: 0.95 }));
      for (const x of [kreis, ring]) {
        x.rotation.x = -PI / 2;
        x.position.set(o.p.x, 0.045, o.p.z);
        welt.add(x);
      }
      kreis.receiveShadow = true;
      ring.position.y = 0.06;
      ring.visible = false;
      kreis.visible = o.platz !== "beere";
      o.ring = ring;
    });
    // Wege: helles Band, darüber die Leuchtspur des Flugs
    for (const x of wege) {
      welt.add(band(x.kurve, 0.36, 0.03, 0xa9a6d2));
      x.spur = band(x.kurve, 0.2, 0.055, 0xffc75c);
      x.spur.material.emissive = new THREE.Color(0xffae35);
      x.spur.material.emissiveIntensity = 0.75;
      x.spur.visible = false;
      welt.add(x.spur);
    }
    // Kinder in der Höhle
    orte[0].kinder = orte[0].haus.userData.stange.map((p, i) => {
      const g = kind([0xf2b63c, 0xe8605a, 0x7fc46a][i]);
      g.position.set(...p);
      g.scale.setScalar(0.5);
      orte[0].haus.add(g);
      wach.push((dt, zeit) => (g.rotation.z = Math.sin(zeit * 1.4 + i * 1.7) * 0.09));
      return g;
    });
    bodenUndWald(z, linien, m);
    kulisse(z, m);
    baueSchilder();
    sicht();
  }
  function bodenUndWald(z, linien, m) {
    const frei = (x, y) => {
      let d = 9;
      for (const l of linien) for (const p of l) d = Math.min(d, Math.hypot(p.x - x, p.z - y));
      return d;
    };
    const zuOrt = (x, y) => Math.min(...orte.map((o) => Math.min(Math.hypot(o.p.x - x, o.p.z - y),
      Math.hypot(o.haus.position.x - x, o.haus.position.z - y) - (o.platz === "hoehle" ? 0.7 : 0))));
    const g = new THREE.PlaneGeometry(40, 34, 110, 94),
      pos = g.attributes.position,
      farbe = new Float32Array(pos.count * 3),
      c = new THREE.Color(),
      hell = new THREE.Color(0x4f9583),
      tief = new THREE.Color(0x1f5560),
      mittel = new THREE.Color(0x2d6f6c);
    g.rotateX(-PI / 2);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        y = pos.getZ(i),
        innen = Math.abs(x) < m.b + 2 && Math.abs(y) < m.t + 2,
        d = innen ? Math.min(frei(x, y), zuOrt(x, y) - 0.3) : 3,
        n = Math.sin(x * 0.8 + Math.sin(y * 0.6) * 1.4) * 0.5 + Math.sin(y * 1.2 + x * 0.4) * 0.5;
      pos.setY(i, Math.min(1, Math.max(0, d - 0.7)) * 0.16 * (n + 1) - 0.01 - (y < -m.t - 2.1 ? 9 : 0)); // hinter den Hügeln ist die Welt zu Ende
      c.copy(tief).lerp(mittel, 0.5 + 0.5 * n).lerp(hell, Math.max(0, 1 - Math.max(0, d) / 1.5) * 0.62);
      c.toArray(farbe, i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(farbe, 3));
    g.computeVertexNormals();
    const boden = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
    boden.receiveShadow = true;
    welt.add(boden);

    // Eule: freie Stelle auf der Karte, möglichst nah am Rand
    let platz = { wert: -9 };
    for (let i = 0; i < 500; i++) {
      const x = (z.zahl() * 2 - 1) * (m.b + 0.1),
        y = (z.zahl() * 2 - 1) * (m.t - 0.1),
        d = Math.min(frei(x, y), frei(x, y - 0.8), frei(x, y - 1.5), zuOrt(x, y) - 0.5, zuOrt(x, y - 1) - 0.4),
        wert = Math.min(d, 1.25) + 0.25 * Math.max(Math.abs(x) / m.b, Math.abs(y) / m.t);
      if (wert > platz.wert) platz = { wert, x, y };
    }
    const e = eule();
    e.position.set(platz.x, 0, platz.y);
    e.scale.setScalar(0.86);
    eulePos = e.position;
    welt.add(e);
    let lidZeit = 3;
    wach.push((dt, zeit) => {
      const ziel = kopfZiel ?? Math.max(-1.5, Math.min(1.5, Math.atan2(f.position.x - e.position.x, f.position.z + 2.5 - e.position.z)));
      e.userData.kopf.rotation.y += (ziel - e.userData.kopf.rotation.y) * Math.min(1, dt * 4);
      e.userData.kopf.rotation.z = Math.sin(zeit * 0.7) * 0.08;
      if ((lidZeit -= dt) < 0) lidZeit = 2.5 + Math.random() * 3;
      e.userData.lid.visible = lidZeit < 0.14;
    });

    // Bäume: nie dort, wo sie einen Weg, einen Platz oder die Eule verdecken
    const arten = [new Bau(), new Bau(), new Bau()];
    arten[0].rolle(0.07, 0.11, 0.5, 0x6b4a4a, { p: [0, 0.22, 0], n: 7 });
    baumkrone(arten[0], 0, 0.85, 0, 0.46, 0x1c5058, 0x559f8b);
    arten[1].rolle(0.06, 0.09, 0.35, 0x6b4a4a, { p: [0, 0.15, 0], n: 7 });
    for (const [h, q] of [[0.5, 0.48], [0.85, 0.37], [1.17, 0.25]])
      arten[1].dazu(new THREE.ConeGeometry(q, 0.62, 14), 0x1a4a56, { p: [0, h, 0], oben: 0x46897f });
    baumkrone(arten[2], 0, 0.17, 0, 0.25, 0x235f5e, 0x5fab8c);
    const stellen = [[], [], []],
      da = [];
    for (let i = 0; i < 5200 && da.length < 330; i++) {
      const x = (z.zahl() * 2 - 1) * (m.b + 6.5),
        y = (z.zahl() * 2 - 1) * (m.t + 3.6),
        aussen = Math.abs(x) > m.b + 0.9 || y > m.t + 0.7 || y < -m.t - 0.6,
        art = aussen ? (z.zahl() < 0.55 ? 0 : 1) : z.zahl() < 0.5 ? 2 : z.zahl() < 0.6 ? 0 : 1,
        gr = (aussen ? 0.95 : 0.72) + z.zahl() * 0.4;
      if (y < -m.t - 1.5) continue;
      const weit = art === 2 ? 0.45 : 0.62,
        hinter = art === 2 ? [0, 0.35] : [0, 0.45, 0.9, 1.25].map((h) => h * gr);
      if (hinter.some((h) => frei(x, y - h) < weit || zuOrt(x, y - h) < weit + 0.62)) continue;
      if (Math.hypot(x - e.position.x, y - e.position.z) < 0.8 || (Math.abs(x - e.position.x) < 0.7 && y > e.position.z && y < e.position.z + 1.6))
        continue;
      if (da.some((q) => Math.hypot(q.x - x, q.y - y) < (art === 2 || q.art === 2 ? 0.5 : 0.78))) continue;
      const b = { x, y, art, gr, dreh: z.zahl() * 7, i: stellen[art].length };
      da.push(b);
      stellen[art].push(b);
    }
    const o = new THREE.Object3D(),
      ton = new THREE.Color();
    stellen.forEach((liste, art) => {
      const netz = arten[art].netz(),
        inst = new THREE.InstancedMesh(netz.geometry, netz.material, Math.max(1, liste.length));
      inst.count = liste.length;
      inst.castShadow = inst.receiveShadow = true;
      liste.forEach((b, i) => {
        o.position.set(b.x, 0, b.y);
        o.rotation.set(0, b.dreh, 0);
        o.scale.setScalar(b.gr);
        o.updateMatrix();
        inst.setMatrixAt(i, o.matrix);
        inst.setColorAt(i, ton.setHSL(0.47 + z.zahl() * 0.1, 0.12, 0.78 + z.zahl() * 0.22));
        b.inst = inst;
      });
      welt.add(inst);
    });
    welt.userData.baeume = da;

    // Glühwürmchen
    const n = w.ruhig ? 0 : 26,
      gl = new THREE.BufferGeometry(),
      gp = new Float32Array(n * 3),
      start = Array.from({ length: n }, () => [(z.zahl() * 2 - 1) * m.b, 0.3 + z.zahl() * 0.9, (z.zahl() * 2 - 1) * m.t, z.zahl() * 7]);
    gl.setAttribute("position", new THREE.BufferAttribute(gp, 3));
    const pt = new THREE.Points(gl,
      new THREE.PointsMaterial({ map: scheinBild(), color: 0xd8ff9a, size: 0.26, transparent: true, opacity: 0.75, depthWrite: false,
      blending: THREE.AdditiveBlending }));
    pt.frustumCulled = false;
    welt.add(pt);
    wach.push((dt, zeit) => {
      start.forEach(([x, y, q, p], i) => gp.set([x + Math.sin(zeit * 0.31 + p) * 0.6, y + Math.sin(zeit * 0.7 + p) * 0.2, q
        + Math.cos(zeit * 0.27 + p * 2) * 0.5], i * 3));
      gl.attributes.position.needsUpdate = true;
    });
  }
  /** Hügel und Dorf am Horizont, dahinter Himmel und Mond */
  function kulisse(z, m) {
    const hinten = -m.t - 1.7,
      b = new Bau(),
      l = new Bau();
    for (const [dz, h, farbe, oben, anzahl] of [[-1.1, 0.62, 0x2a4a72, 0x4a6b98, 9], [-0.45, 0.4, 0x23505e, 0x3f7f82, 11]])
      for (let i = 0; i < anzahl; i++) {
        const x = (i / (anzahl - 1) - 0.5) * 32 + z.zahl() * 1.5;
        b.kugel(1, farbe, { p: [x, -0.1, hinten + dz], s: [2.6 + z.zahl(), h * (0.75 + z.zahl() * 0.5), 0.6], n: 26, m: 14, oben });
      }
    for (let i = 0; i < 46; i++) {
      const x = (z.zahl() - 0.5) * 30,
        h = 0.3 + z.zahl() * 0.35;
      b.dazu(new THREE.ConeGeometry(0.2, h * 1.5, 9), 0x1d4757, { p: [x, 0.1 + h * 0.6, hinten + 0.15 + z.zahl() * 0.3], oben: 0x3a7a80 });
    }
    welt.add(b.netz({ schatten: false, empfang: false }));
    // Dorf mit hellen Fenstern
    const d = new Bau();
    for (const [x, g] of [[-1.05, 0.4], [-0.35, 0.52], [0.4, 0.42], [1.1, 0.5]]) {
      d.kasten(g, g * 0.8, 0.3, 0x6f78ad, { p: [x, g * 0.4, 0] })
        .dazu(new THREE.ConeGeometry(g * 0.82, g * 0.7, 4), 0x8a4f70, { p: [x, g * 1.12, 0], r: [0, PI / 4, 0], s: [1, 1, 0.55] });
      l.kasten(0.1, 0.13, 0.02, 0xffcf6b, { p: [x - 0.09, g * 0.42, 0.17] }).kasten(0.1, 0.13, 0.02, 0xffcf6b, { p: [x + 0.09, g * 0.42, 0.17] });
    }
    dorf = new THREE.Group();
    const fenster = l.netz({ schatten: false });
    fenster.material = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    dorf.add(d.netz({ schatten: false, empfang: false }), fenster);
    dorf.position.z = hinten - 0.75;
    dorf.rotation.x = -0.35;
    welt.add(dorf);
    himmel.position.set(0, 2, hinten - 2.8);
    mond.position.z = hinten - 2.2;
  }
  function raeumeKarte() {
    if (!welt) return;
    wach.length = 0;
    schlaf = null;
    w.entsorge(welt);
    schilder.innerHTML = "";
    welt = null;
  }

  // ---------- Blick ----------
  function sicht() {
    const q = r.frei(),
      m = masse(),
      s = Math.max(0.7, Math.min(0.9, ((m.b * 2 + 1) / (q.b / q.h) - 1.4) / (m.t * 2 + 1.3))),
      a = Math.asin(s);
    const xs = orte.flatMap((o) => [o.p.x, o.haus.position.x]),
      zs = orte.flatMap((o) => [o.p.z, o.haus.position.z]);
    void w.zeige({
      min: [Math.min(...xs) - 1.15, 0, Math.min(...zs) - 1.5],
      max: [Math.max(...xs) + 1.15, 0.4, Math.max(...zs) + 0.85],
      richtung: [0, Math.sin(a), Math.cos(a)],
      rand: [r.$("blatt").clientHeight < 500 ? 4 : Math.max(40, r.$("blatt").clientHeight * 0.07 - 17), 4, 4, 4],
    });
    // Mond in die Lücke zwischen den Kopfzeilen
    const dach = r.$("kopf").getBoundingClientRect(),
      rechts = r.$("rechtsoben").getBoundingClientRect(),
      links = r.$("blatt").getBoundingClientRect().left,
      B = r.$("bild").clientWidth,
      H = r.$("bild").clientHeight,
      luft = rechts.left - dach.right,
      strahl = new THREE.Raycaster();
    const setze = (ding, x, y) => {
      strahl.setFromCamera(new THREE.Vector2((2 * (x - links)) / B - 1, 1 - (2 * y) / H), w.kamera);
      const p = strahl.ray.intersectPlane(new THREE.Plane(V(0, 0, 1), -ding.position.z), V(0, 0, 0));
      if (p) ding.position.set(p.x, p.y, ding.position.z);
    };
    setze(mond, dach.right + luft * (luft > 260 ? 0.62 : 0.5), dach.bottom * 0.72);
    setze(dorf, dach.right + Math.min(luft * 0.28, 160), dach.bottom + 18);
    dorf.visible = luft > 260;
    klein = B < 1000 && (r.$("blatt").clientWidth <= 560 || H <= 500);
    const px = w.massstab([0, 0, 0]);
    faktor = Math.max(1, Math.min(1.55, 48 / px));
    if (!schlaf) f.scale.setScalar(GROSS * Math.min(1.35, faktor));
    for (const o of orte) if (!o.falter.some((x) => x.unterwegs)) setzeFalter(o, o.falter.length);
    lege();
  }

  // ---------- Schilder ----------
  const knopf = [];
  function baueSchilder() {
    schilder.innerHTML = "";
    knopf.length = 0;
    wege.forEach((x, i) => {
      const e = document.createElement("div");
      e.className = "schild mathe";
      e.dataset.weg = i;
      e.innerHTML = x.text;
      schilder.append(e);
      x.schild = e;
    });
    orte.forEach((o, i) => {
      if (o.beere) {
        const e = document.createElement("div");
        e.className = "schild beere mathe";
        e.innerHTML = o.text;
        schilder.append(e);
        o.schild = e;
      }
      o.anzahl = document.createElement("b");
      o.anzahl.className = "anzahl";
      schilder.append(o.anzahl);
      const b = document.createElement("button");
      b.type = "button";
      b.className = "ort";
      b.dataset.ort = i;
      schilder.append(b);
      knopf.push(b);
    });
  }
  const schneidet = (a, b, rand = 0) =>
    Math.max(0, Math.min(a.x + a.b, b.x + b.b) - Math.max(a.x, b.x) + rand) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) + rand);
  const eulenplatz = () => ((p, g) => ({ x: p.x - g / 2, y: p.y - g / 2, b: g, h: g }))(w.schirm([eulePos.x, 1.5, eulePos.z]), w.massstab([0, 0, 0]));
  /** Schilder auf die Wege legen, so dass sie nichts verdecken: kleine Suche in Bildpunkten */
  function lege() {
    if (!wege.length) return;
    const px = w.massstab([0, 0, 0]),
      rO = Math.max(0.66 * px, 15),
      kreise = orte.map((o) => ((p) => ({ x: p.x - rO, y: p.y - rO * 0.8, b: rO * 2, h: rO * 1.6 }))(w.schirm(o.p))),
      haeuser = orte.map((o, i) => {
        const p = w.schirm(o.haus.position.clone().setY(i ? 0.65 : 0.8)),
          g = (i ? 0.62 : 1.25) * px;
        return { x: p.x - g, y: p.y - g, b: g * 2, h: g * 2 };
      }),
      bahnen = wege.map((x) => x.kurve.getSpacedPoints(24).map((p) => w.schirm(p))),
      motten = orte.map((o) => {
        const p = w.schirm(o.p.clone().setY(0.55)),
          n = karte.orte[orte.indexOf(o)].falter,
          g = 0.42 * faktor * px;
        if (n && klein) return { x: p.x - g, y: p.y - g * 0.9, b: g * (n > 1 ? 2.9 : 2), h: g * 1.8 };
        return n ? { x: p.x - g * (n > 1 ? 1.8 : 1), y: p.y - g * (n > 2 ? 1.6 : 0.9), b: g * (n > 1 ? 3.6 : 2), h: g * (n > 2 ? 2.7 : 1.8) } : null;
      }),
      dinge = [];
    wege.forEach((x, i) => {
      const b = x.schild.offsetWidth,
        h = x.schild.offsetHeight;
      dinge.push({
        e: x.schild, i,
        orte: Array.from({ length: 21 }, (_, k) => 0.25 + k * 0.025)
          .map((t) => ((p) => ({ x: p.x - b / 2, y: p.y - h / 2, b, h, mehr: Math.abs(t - 0.5) * 60 }))(w.schirm(x.kurve.getPointAt(t)))),
      });
    });
    orte.forEach((o, i) => {
      if (!o.schild) return;
      const b = o.schild.offsetWidth,
        h = o.schild.offsetHeight,
        p = w.schirm(o.p),
        weit = Math.max(0.8 * px, 22);
      dinge.push({
        e: o.schild, i: -1 - i, beere: true,
        orte: Array.from({ length: 24 }, (_, k) => (k / 24) * PI * 2).map((a) => ({
          x: p.x + Math.cos(a) * (weit * 0.7 + b / 2) - b / 2, y: p.y + Math.sin(a) * (weit * 0.6 + h / 2) - h / 2, b, h,
            mehr: Math.abs(a - PI / 2) * 6,
        })),
      });
    });
    const feld = r.frei(),
      kosten = (d, q) => {
        let k = q.mehr;
        for (const c of kreise) k += schneidet(q, c) * 1.6;
        for (const c of haeuser) k += schneidet(q, c) * 0.6;
        for (const c of motten) if (c) k += schneidet(q, c, 1) * 6;
        for (const o of dinge) if (o !== d && o.da) k += schneidet(q, o.da, 3) * 14;
        bahnen.forEach((l, j) => {
          if (j !== d.i) for (const p of l) if (p.x > q.x - 2 && p.x < q.x + q.b + 2 && p.y > q.y - 2 && p.y < q.y + q.h + 2) k += 60;
        });
        return k + (Math.max(0, 4 - q.x) + Math.max(0, q.x + q.b - feld.b + 4) + Math.max(0, feld.y - q.y)
          + Math.max(0, q.y + q.h - feld.y - feld.h + 3)) * 200;
      };
    for (let runde = 0; runde < 4; runde++)
      for (const d of dinge) {
        let best = null;
        for (const q of d.orte) {
          const k = kosten(d, q);
          if (!best || k < best.k) best = { k, q };
        }
        d.da = best.q;
      }
    hindernisse = { schilder: dinge.map((d) => d.da), falter: motten.filter(Boolean), plaetze: kreise, haeuser: [...haeuser, eulenplatz()] };
    // Zahl der Falter dorthin, wo kein Schild ist
    orte.forEach((o) => {
      const p = w.schirm(o.p.clone().setY(0.55)),
        g = 0.34 * faktor * px,
        q = [[g, -5], [-g - 22, -5], [g * 0.8, -g - 14], [-g * 0.8 - 22, -g - 14], [-11, g]]
          .map(([x, y], i) => ({ x: p.x + x, y: p.y + y, b: 22, h: 21, i })),
        wert = (k) => k.i * 4 + dinge.reduce((s, d) => s + schneidet(k, d.da, 1), 0),
        z = q.reduce((a, k) => (wert(k) < wert(a) ? k : a));
      o.anzahl.style.transform = `translate(${z.x.toFixed(1)}px, ${z.y.toFixed(1)}px)`;
    });
    for (const d of dinge) d.e.style.transform = `translate(${d.da.x.toFixed(1)}px, ${d.da.y.toFixed(1)}px)`;
    const g = Math.max(46, Math.min(1.7 * px, 110));
    knopf.forEach((b, i) => {
      const p = w.schirm(orte[i].p.clone().setY(0.25));
      Object.assign(b.style, { width: g + "px", height: g + "px",
        transform: `translate(${(p.x - g / 2).toFixed(1)}px, ${(p.y - g / 2).toFixed(1)}px)` });
    });
  }
  r.beiMass(() => {
    if (!karte || !r.$("bild").clientWidth) return;
    if (istHoch() !== hoch) return beiUmbau?.();
    sicht();
  });

  // ---------- Falter ----------
  const stelle = (o, i, n) => {
    if (klein) return V(o.p.x, 0.55, o.p.z);
    const q = 0.36 * faktor;
    const [x, z] = n === 1 ? [0, 0] : n === 2 ? [(i - 0.5) * 2 * q, 0]
      : [Math.cos(i * 2.094 - PI / 2) * q * 1.12, Math.sin(i * 2.094 - PI / 2) * q * 1.12];
    return V(o.p.x + x, 0.55, o.p.z + z);
  };
  function setzeFalter(o, n) {
    for (const x of o.falter) x.g.removeFromParent(); // Formen gehören allen
    o.falter = Array.from({ length: n }, (_, i) => {
      const g = falter();
      g.position.copy(stelle(o, i, n));
      g.scale.setScalar(faktor);
      g.rotation.x = -0.75;
      g.visible = !klein || !i;
      welt.add(g);
      return { g };
    });
    zeigeAnzahl(o, n);
  }
  function zeigeAnzahl(o, n) {
    o.anzahl.textContent = klein && n > 1 ? n : "";
  }

  const s = {
    baue,
    /** wird gerufen, wenn das Gerät gedreht wurde und die Karte neu gebaut werden muss */
    beiUmbau: (tu) => (beiUmbau = tu),
    /** Falter, Beeren, Spuren und Frieda ohne Bewegung hinstellen */
    stelle({ falter: anzahl, beeren, flug, ort, beutel }) {
      orte.forEach((o, i) => {
        setzeFalter(o, anzahl[i]);
        if (o.beere) (o.haus.userData.fruechte.visible = !!beeren[i]), o.schild.classList.toggle("weg", !beeren[i]);
      });
      wege.forEach((x, i) => s.spur(i, flug));
      schlafEnde();
      f.visible = true;
      f.position.copy(orte[ort].p).setY(ort ? SCHWEBE : DAHEIM);
      f.scale.setScalar(GROSS * Math.min(1.35, faktor));
      f.rotation.set(0, 0, 0);
      neigung = 0;
      tempo = 9;
      kopfZiel = null;
      f.userData.fang(beutel);
      f.userData.miene("froh");
      f.userData.blick(0, 0);
      orte[0].kinder.forEach((g) => g.userData.auf(false));
    },
    spur(i, flug) {
      const x = wege[i],
        an = flug.some((y) => y.weg === i);
      x.spur.visible = an;
      x.einmal = flug.filter((y) => y.weg === i).length < 2; // sonst liegt schon eine ganze Spur
      x.spur.geometry.setDrawRange(0, Infinity);
      x.schild.classList.toggle("geflogen", an);
    },
    /** liste: [{ ort, weg, name }] anfliegbare Plätze */
    erreichbar(liste) {
      orte.forEach((o, i) => (o.ring.visible = liste.some((x) => x.ort === i)));
      wege.forEach((x, i) => x.schild.classList.toggle("nah", liste.some((y) => y.weg === i)));
      knopf.forEach((b, i) => {
        const x = liste.find((y) => y.ort === i);
        b.tabIndex = x ? 0 : -1;
        b.setAttribute("aria-label", x ? x.name : "zu weit weg");
      });
    },
    /** 0 = tiefe Nacht, 1 = Morgen */
    himmel(x, dauer = 0) {
      const von = morgen;
      morgen = x;
      const male = (k) => {
        const m = von + (x - von) * k;
        himmel.material.uniforms.morgen.value = m;
        w.sonne.color.set(0xc6d3ff).lerp(new THREE.Color(0xffd9b0), m * 0.7);
        w.sonne.intensity = 2 + m * 0.6;
        w.himmelslicht.color.set(0x8fa0ee).lerp(new THREE.Color(0xf2c8c8), m * 0.7);
        scheibe.material.color.set(0xfff3cd).lerp(new THREE.Color(0xffe9e0), m);
        hof.material.opacity = 0.45 * (1 - m * 0.7);
      };
      if (!dauer) return male(1), Promise.resolve();
      return w.lauf(dauer, male, KURVE.gerade);
    },
    muede: (x) => f.userData.muede(x),
    miene: (n) => f.userData.miene(n),
    /** Flug auf Weg i. teil < 1: Sie kommt nur so weit. je(k) läuft mit */
    async flieg(i, von, { teil = 1, dauer = 1, je = () => {} } = {}) {
      const x = wege[i],
        vor = x.von === von,
        h0 = f.position.y,
        h1 = (vor ? x.nach : x.von) ? SCHWEBE : DAHEIM,
        war = x.spur.visible,
        n = x.spur.geometry.index.count;
      x.spur.visible = true;
      x.schild.classList.add("geflogen");
      tempo = 17;
      const p = V(0, 0, 0),
        q = V(0, 0, 0);
      await w.lauf(
        dauer,
        (k) => {
          const t = k * teil,
            a = vor ? t : 1 - t;
          x.kurve.getPointAt(a, p);
          x.kurve.getTangentAt(a, q);
          const ruck = Math.min(1, k * 6);
          f.position.set(p.x, h0 + (h1 - h0) * t + Math.sin(Math.min(1, t) * PI) * 0.35, p.z);
          neigung = (vor ? q.x : -q.x) * ruck * (1 - Math.max(0, k * 5 - 4));
          f.userData.blick(neigung, (vor ? -q.z : q.z) * 0.7);
          if (!war) {
            const m = Math.round((n * t) / 6) * 6;
            if (vor) x.spur.geometry.setDrawRange(0, m);
            else x.spur.geometry.setDrawRange(n - m, m);
          }
          je(k);
        },
        (t) => (teil < 1 ? KURVE.raus(t) * 0.6 + t * 0.4 : KURVE.sanft(t)),
      );
      neigung = 0;
      f.userData.blick(0, 0);
      tempo = 9;
    },
    /** Falter am Ort einfangen: einer nach dem anderen fliegt in den Beutel. nach(anzahl) nach jedem */
    async fange(i, vorher, nach) {
      const o = orte[i],
        liste = o.falter;
      o.falter = [];
      zeigeAnzahl(o, 0);
      f.userData.miene("satt");
      await Promise.all(
        liste.map(async ({ g }, k) => {
          const von = g.position.clone(),
            ab = g.scale.x;
          await w.lauf(
            0.34,
            (t) => {
              const ziel = V(f.position.x, f.position.y - 0.75 * f.scale.x, f.position.z + 0.15);
              g.visible = true;
              g.position.lerpVectors(von, ziel, t);
              g.position.y += Math.sin(t * PI) * 0.55;
              g.position.x += Math.sin(t * PI * 2) * 0.35;
              g.scale.setScalar(ab * (1 - t * 0.7));
              g.userData.lebe(w.zeit() * 1.6);
            },
            KURVE.sanft,
            k * 0.16,
          );
          g.removeFromParent();
          nach(vorher + k + 1);
          f.userData.fang(vorher + k + 1);
        }),
      );
      const b = f.userData.beutel,
        g0 = b.scale.x;
      void w.lauf(0.35, (k) => b.scale.set(g0 * (1 + 0.25 * Math.sin(k * PI)), g0 * (1 - 0.15 * Math.sin(k * PI)), g0));
      await w.warte(0.12);
      void w.warte(0.7).then(() => !schlaf && f.userData.miene("froh"));
    },
    /** Beeren essen */
    async nasche(i) {
      const o = orte[i];
      f.userData.miene("satt");
      await w.lauf(0.28, (k) => (f.position.y = SCHWEBE - 0.45 * Math.sin(k * PI)));
      o.haus.userData.fruechte.visible = false;
      o.schild.classList.add("weg");
      void w.funken([o.p.x, 0.7, o.p.z + 0.3], [0xe8354a, 0xff7a86, 0x7cc987], { n: 14, tempo: 2, dauer: 0.7, groesse: 0.13 });
      await w.warte(0.15);
      f.userData.miene("froh");
    },
    /** Heimkehr: die Kinder bekommen die Falter. nach(anzahl) nach jedem */
    async fuettere(anzahl, nach) {
      const { kinder, haus } = orte[0],
        p = haus.position;
      kinder.forEach((g) => g.userData.auf(true));
      await w.fahre(f, { ort: [p.x + (p.x > orte[0].p.x + 0.3 ? -1.75 : 1.75), 1.9, p.z + 0.3] }, 0.35);
      f.userData.blick(p.x > f.position.x ? 0.9 : -0.9, 0.3);
      const jede = Math.min(0.17, 1.6 / Math.max(1, anzahl));
      await Promise.all(
        Array.from({ length: anzahl }, async (_, i) => {
          const g = falter(),
            k = kinder[i % 3],
            ziel = k.localToWorld(V(0, -0.65, 0.5)),
            q = V(0, 0, 0);
          g.visible = false;
          welt.add(g);
          await w.lauf(
            0.36,
            (t) => {
              g.visible = true;
              q.set(f.position.x, f.position.y - 0.5, f.position.z + 0.2);
              g.position.lerpVectors(q, ziel, t);
              g.position.y += Math.sin(t * PI) * 0.5;
              g.position.z += Math.sin(t * PI) * 0.4;
              g.scale.setScalar(0.85 - 0.4 * t);
              g.userData.lebe(w.zeit());
            },
            KURVE.sanft,
            i * jede,
          );
          g.removeFromParent();
          f.userData.fang(anzahl - 1 - i);
          void w.lauf(0.25, (t) => k.scale.setScalar(0.5 * (1 + 0.16 * Math.sin(t * PI))));
          nach(i + 1);
        }),
      );
      kinder.forEach((g) => g.userData.auf(false));
      f.userData.miene("satt");
    },
    jubel() {
      const p = orte[0].haus.position;
      void w.funken([p.x, 2, p.z + 0.6], [0xffd778, 0xfff1c2, 0xf4a08e, 0x2fb0a6], { n: 46, tempo: 4.5, dauer: 1.5, groesse: 0.15, schwere: 6 });
      orte[0].kinder.forEach((g) => g.userData.auf(true));
      void w.lauf(1.4, (k) => (f.position.y = 1.9 + Math.abs(Math.sin(k * PI * 3)) * 0.45 * (1 - k)));
    },
    /** Kraft zu Ende: gähnt, hängt sich an den nächsten Baum und schläft ein */
    async schlafe() {
      f.userData.miene("gaehnt");
      f.userData.muede(1.2);
      tempo = 5;
      await w.lauf(0.7, (k) => (f.position.y = SCHWEBE - 0.35 * k + Math.sin(k * 12) * 0.06));
      const ziel = pflanzeBaum(f.position);
      f.userData.augenZu(true);
      await w.lauf(0.55, ((v) => (k) => {
        f.position.set(v.x + (ziel[0] - v.x) * k, v.y + (ziel[1] - v.y) * k + Math.sin(k * PI) * 0.5, v.z + (ziel[2] - v.z) * k);
        f.rotation.z = PI * k;
        f.userData.huelle = Math.max(0, k * 2 - 1);
      })(f.position.clone()));
      schlummere();
    },
    /** dasselbe ohne Bewegung: Weg i ab Ort von, so weit kam sie */
    haenge(i, von, teil) {
      const x = wege[i],
        vor = x.von === von,
        n = x.spur.geometry.index.count,
        m = Math.round((n * teil) / 6) * 6;
      if (x.einmal) x.spur.geometry.setDrawRange(vor ? 0 : n - m, m);
      f.position.set(...pflanzeBaum(x.kurve.getPointAt(vor ? teil : 1 - teil)));
      f.rotation.z = PI;
      f.userData.augenZu(true);
      schlummere();
    },
    /** Die Falter entkommen und fliegen an ihre Plätze zurück. anzahl je Ort */
    async flucht(anzahl) {
      const alle = [];
      anzahl.forEach((n, i) => {
        const o = orte[i];
        if (!n || o.falter.length === n) return;
        setzeFalter(o, n);
        zeigeAnzahl(o, 0);
        o.falter.forEach((x, k) => alle.push({ x, o, n, erster: !k, ziel: stelle(o, k, n) }));
      });
      const von = V(f.position.x, f.position.y + 0.6, f.position.z + 0.2);
      await Promise.all(
        alle.map(({ x, o, n, erster, ziel }, k) => {
          x.unterwegs = true;
          x.g.visible = false;
          return w
            .lauf(
              1.15,
              (t) => {
                x.g.visible = true;
                x.g.position.lerpVectors(von, ziel, t);
                x.g.position.y += Math.sin(t * PI) * 1.3;
                x.g.position.x += Math.sin(t * 9 + k) * 0.3 * (1 - t);
                x.g.scale.setScalar(faktor);
                x.g.userData.lebe(w.zeit() * 1.5);
              },
              KURVE.sanft,
              Math.min(0.9, k * 0.1),
            )
            .then(() => {
              x.unterwegs = false;
              x.g.visible = !klein || erster;
              zeigeAnzahl(o, n);
            });
        }),
      );
      f.userData.fang(0);
    },
    /** Rechtecke in Pixeln der Bühne für die Einführung */
    flaeche: (i) => ((b) => ((m) => ({ x: m.e, y: m.f, b: b.offsetWidth, h: b.offsetHeight }))(new DOMMatrix(b.style.transform)))(knopf[i]),
    knopf: (i) => knopf[i],
    schildVon: (i) => wege[i].schild,
    hoch: () => hoch,
    nah: (n = 1.6) => w.zeige({ min: [f.position.x - n, f.position.y - n, f.position.z], max: [f.position.x + n, f.position.y + n, f.position.z],
      richtung: [0, 0.5, 1] }),
    /** Nur für Prüfungen: Rechtecke aller Schilder und Plätze */
    kaesten: () => ({
      schilder: [...schilder.querySelectorAll(".schild")].map((e) => ((q) => ({ x: q.x, y: q.y, b: q.width, h: q.height,
        t: e.textContent }))(e.getBoundingClientRect())),
      falter: hindernisse.falter,
      plaetze: orte.map((o) => ({ ...w.schirm(o.p), r: 0.62 * w.massstab([0, 0, 0]) })),
    }),
    beende: raeumeKarte,
  };
  /**
   * Baum zum Einschlafen, so nah wie möglich am Ende der Spur, ohne Plätze, Falter und Schilder zu verdecken.
   * Gibt die Stelle zurück, an der Frieda hängt.
   */
  function pflanzeBaum(p) {
    const m = masse(),
      px = w.massstab([0, 0, 0]),
      g = f.scale.x * px,
      linien = wege.flatMap((x) => x.kurve.getSpacedPoints(26)),
      fern = (x, z) => Math.min(...linien.map((q) => Math.hypot(q.x - x, q.z - z))),
      { schilder: tafeln, falter: motten, plaetze, haeuser } = hindernisse;
    let best = null;
    for (const seite of [1, -1])
      for (let dx = -2.6; dx <= 2.6; dx += 0.2)
        for (let dz = -2; dz <= 1.6; dz += 0.2) {
          const h = V(p.x + dx, 1.52, p.z + dz),
            x = h.x - seite * 0.95,
            z = h.z - 0.35;
          if (Math.abs(h.x) > m.b + 0.4 || Math.abs(x) > m.b + 0.6 || z < -m.t + 0.4 || z > m.t) continue;
          const a = w.schirm([h.x, 1.0, h.z]),
            c = w.schirm([x, 2.5, z]),
            figur = { x: a.x - g * 0.62, y: a.y - g * 0.75, b: g * 1.24, h: g * 1.5 },
            krone = { x: c.x - px * 0.85, y: c.y - px * 0.75, b: px * 1.7, h: px * 1.3 },
            deckt = (liste, k) => liste.reduce((s, q) => s + schneidet(figur, q) * k + schneidet(krone, q) * k, 0) / (px * px);
          const wert = Math.hypot(dx, dz) * 1.5 + Math.max(0, 0.45 - fern(x, z)) * 4 + deckt(tafeln, 6) + deckt(motten, 4) + deckt(plaetze, 1.5)
            + deckt(haeuser, 1);
          if (!best || wert < best.wert) best = { wert, seite, x, z, h };
        }
    const { seite, x, z, h } = best,
      ast = astbaum(),
      weg = new THREE.Matrix4().makeScale(0, 0, 0),
      // Bäume, in denen er stünde oder die Frieda verdecken
      gefaellt = welt.userData.baeume.filter((b) => Math.hypot(b.x - x, b.y - z) < 0.8
        || (Math.abs(b.x - h.x) < 0.9 && b.y > z - 0.2 && b.y < z + 1.9));
    for (const b of gefaellt) b.inst.setMatrixAt(b.i, weg), (b.inst.instanceMatrix.needsUpdate = true);
    ast.position.set(x, 0, z);
    ast.scale.x = seite;
    welt.add(ast);
    schlaf = { ast, gefaellt };
    return h.toArray();
  }
  function schlummere() {
    f.userData.huelle = 1;
    f.userData.miene("froh");
    tempo = 1.4;
    kopfZiel = 3.0; // die Eule dreht den Kopf ganz herum
    schnarche();
  }
  function schnarche() {
    if (w.ruhig) return;
    const meiner = schlaf,
      einZ = () => {
        if (schlaf !== meiner) return;
        const e = document.createElement("i");
        e.className = "schnarch";
        e.textContent = "z";
        e.style.opacity = "0";
        schilder.prepend(e); // unter den Schildern
        const p = w.schirm([f.position.x + 0.3, f.position.y - 0.2, f.position.z]);
        void w
          .lauf(1.6, (k) => {
            e.style.transform = `translate(${p.x + 14 + k * 26 + Math.sin(k * 7) * 6}px, ${p.y - k * 60}px) scale(${0.7 + k * 0.7})`;
            e.style.opacity = String(Math.min(1, k * 5, (1 - k) * 2.5));
          }, KURVE.gerade)
          .then(() => e.remove());
        void w.warte(0.75).then(einZ);
      };
    einZ();
  }
  function schlafEnde() {
    for (const e of schilder.querySelectorAll(".schnarch")) e.remove();
    f.userData.augenZu(false);
    f.userData.huelle = 0;
    f.rotation.z = 0;
    if (!schlaf) return;
    const { ast, gefaellt } = schlaf;
    schlaf = null;
    w.entsorge(ast);
    const o = new THREE.Object3D();
    for (const b of gefaellt) {
      o.position.set(b.x, 0, b.y);
      o.rotation.y = b.dreh;
      o.scale.setScalar(b.gr);
      o.updateMatrix();
      b.inst.setMatrixAt(b.i, o.matrix);
      b.inst.instanceMatrix.needsUpdate = true;
    }
  }
  return s;
}
