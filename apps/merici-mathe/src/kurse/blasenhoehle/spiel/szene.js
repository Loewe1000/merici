// Tropfsteinhöhle mit Glasblasen, Kanone und Molch (three.js). Kennt keine Regeln: bekommt Plätze, Zahlen als Text und Bahnen.
import * as THREE from "three";
import { Bau, stoff } from "../../spielwerk/bau.js";
import { baueWelt, KURVE, leinwand } from "../../spielwerk/welt.js";
import { wuerfel } from "../../spielwerk/zufall.js";
import { TIERE, decke, ganz, kopf, molch, schirm } from "./figuren.js";
import { kanoneY, nachbarn, ort } from "./regeln.js";

const R = 0.485, // Radius einer Blase
  KOPF = [0.41, 0.34, 0.41, 0.38, 0.32, 0.41],
  TINTE = "#2a1d38";

export function baueSzene(r) {
  const w = baueWelt(r, {
    himmel: 0x241c3c,
    umgebung: 0.32,
    oeffnung: 20,
    schatten: 9,
    sonne: { farbe: 0xffe6cc, staerke: 1.9, ort: [-5, 5, 14] },
    licht: { oben: 0xa99be8, unten: 0xffa45c, staerke: 1.5 },
  });
  const { szene } = w,
    tiere = new THREE.Group(),
    kulisse = new THREE.Group();
  szene.add(kulisse, tiere);
  let runde = 0,
    reihen = 8,
    yK = kanoneY(8),
    yB = yK - 1.2,
    blasen = new Map(),
    lade = null,
    winkel = 0,
    soll = 0,
    sitze = 0,
    gross = false;

  // ---------- Glas ----------
  const zeit = { value: 0 },
    scheibe = new THREE.PlaneGeometry(2, 2),
    ecke = `varying vec2 p; varying float ph;
      void main(){ p = uv*2.-1.; vec4 m = modelMatrix*vec4(0.,0.,0.,1.); ph = fract(m.x*.37+m.y*.53);
        gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
  const glas = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { zeit },
    vertexShader: ecke,
    fragmentShader: `varying vec2 p; varying float ph; uniform float zeit;
      float fleck(vec2 q, vec2 m, vec2 s, float w){
        q -= m; float c = cos(w), k = sin(w); q = vec2(c*q.x+k*q.y, -k*q.x+c*q.y)/s; return 1.-smoothstep(.55,1.,length(q)); }
      void main(){
        float d = length(p); float aa = fwidth(d); if (d > 1.) discard;
        float a = atan(p.y,p.x), rand = pow(d,5.5);
        vec3 schiller = .5+.5*cos(6.283*(d*1.1+.16*sin(a*2.+zeit*.25)+ph*.5+vec3(0.,.3,.62)));
        vec3 f = mix(vec3(.86,.93,1.), schiller, .55);
        float al = rand*.82 + .05;
        float g = max(fleck(p, vec2(-.52,.62), vec2(.27,.1), .72), fleck(p, vec2(-.77,.3), vec2(.075,.055), 1.)) ;
        float u = smoothstep(.8,.9,d)*(1.-smoothstep(.93,.99,d))*smoothstep(.55,.98,-sin(a+.35));
        f = mix(f, vec3(1.,.83,.6), u*.8); al = max(al, u*.7);
        f = mix(f, vec3(1.), g); al = max(al, g*.92);
        gl_FragColor = vec4(f, al*(1.-smoothstep(1.-aa*1.5,1.,d)));
      }`,
  });
  const schein = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: ecke,
    fragmentShader: `varying vec2 p; varying float ph;
      void main(){ float d = length(p); if (d > 1.) discard;
        vec3 f = mix(vec3(.62,.6,.86), vec3(.36,.36,.62), smoothstep(-.6,.9,p.y*.6+d*.4));
        gl_FragColor = vec4(f, .9*(1.-smoothstep(.96,1.,d))); }`,
  });

  // ---------- Zahlen ----------
  const zettel = new Map();
  /** „6/12“, „□/12“, „0,□□“, „75%“ als Textur mit echtem Bruchstrich */
  function zahlbild(form) {
    if (zettel.has(form)) return zettel.get(form);
    const PX = 200,
      t = leinwand(1.6 * PX, 1.24 * PX, (g, b, h) => {
        g.fillStyle = g.strokeStyle = TINTE;
        g.textAlign = "center";
        g.textBaseline = "alphabetic";
        const schreib = (text, x, y, gr) => {
          g.font = `${gr * PX}px Mathe, sans-serif`;
          g.lineWidth = 0.02 * PX;
          const teile = [...text],
            breiten = teile.map((z) => (z === "□" ? gr * 0.62 * PX : z === "\u202f" ? gr * 0.14 * PX : g.measureText(z).width));
          let l = x - breiten.reduce((a, c) => a + c, 0) / 2;
          teile.forEach((z, i) => {
            if (z === "□") {
              g.save();
              g.lineWidth = 0.032 * PX;
              g.strokeRect(l + gr * 0.07 * PX, y - gr * 0.66 * PX, gr * 0.48 * PX, gr * 0.66 * PX);
              g.restore();
            } else (g.fillText(z, l + breiten[i] / 2, y), g.strokeText(z, l + breiten[i] / 2, y));
            l += breiten[i];
          });
          return breiten.reduce((a, c) => a + c, 0);
        };
        if (form.includes("/")) {
          const [z, n] = form.split("/"),
            gr = 0.71,
            a = schreib(z, b / 2, h * 0.455, gr),
            c = schreib(n, b / 2, h * 0.975, gr),
            l = Math.max(a, c) + 0.1 * PX;
          g.fillRect((b - l) / 2, h * 0.505, l, 0.05 * PX);
        } else {
          const text = form.replace("%", "\u202f%"),
            gr = text.length > 3 ? 0.76 : text.length > 1 ? 0.95 : 1.05;
          schreib(text, b / 2, h * 0.5 + gr * 0.33 * PX, gr);
        }
      });
    const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthWrite: false });
    zettel.set(form, m);
    return m;
  }
  const blatt = new THREE.PlaneGeometry(1.6, 1.24);

  // heller Grund der Zahl auf sehr kleinen Bildschirmen, dort ohne Tier
  const grund = new THREE.Mesh(
    new THREE.CircleGeometry(0.93, 40),
    new THREE.MeshBasicMaterial({ color: 0xfff6e6, toneMapped: false, transparent: true, depthWrite: false }),
  );
  /** Eine Blase mit schlafendem Tier. Innenmaß: Blasenradius 1 */
  function neueBlase(form, tier, laune = "schlaf") {
    const g = new THREE.Group(),
      k = new THREE.Mesh(kopf(tier, laune), stoff),
      d = new THREE.Mesh(decke(tier), stoff),
      z = new THREE.Mesh(blatt, zahlbild(form)),
      bett = new THREE.Group(),
      rund = grund.clone();
    const hinten = new THREE.Mesh(scheibe, schein),
      vorn = new THREE.Mesh(scheibe, glas);
    hinten.position.z = -0.6;
    hinten.scale.setScalar(0.985);
    hinten.renderOrder = 1;
    k.position.set(0, 0.55, -0.04);
    k.scale.setScalar(KOPF[tier]);
    z.position.set(0, -0.24, 0.37);
    z.renderOrder = 3;
    vorn.position.z = 0.62;
    vorn.renderOrder = 4;
    rund.position.z = 0.3;
    rund.renderOrder = 2;
    bett.add(d, z);
    g.add(hinten, k, bett, rund, vorn);
    g.scale.setScalar(R);
    g.userData = { form, tier, k, d, z, bett, rund, takt: (tier * 1.7 + form.length) % 6 };
    bettmass(g);
    tiere.add(g);
    return g;
  }
  /** sehr kleiner Bildschirm: nur die Zahl, so groß es geht */
  function bettmass(g) {
    const { form, k, d, z, bett, rund } = g.userData,
      breit = form.includes("/") ? form.split("/").some((t) => t.length > 1) : form.length > 3;
    k.visible = d.visible = !gross;
    rund.visible = gross;
    bett.position.y = gross ? 0.24 : 0.03;
    z.scale.setScalar(gross ? (form.includes("/") ? (breit ? 1.32 : 1.45) : breit ? 1.14 : 1.3) : 1);
  }

  // ---------- Höhle ----------
  function baueHoehle() {
    for (const k of [...kulisse.children]) if (k !== boden) w.entsorge(k);
    const z = wuerfel(7),
      f = (a, b) => a + (b - a) * z.zahl(),
      tief = yB;
    const wand = new THREE.Mesh(
      new THREE.PlaneGeometry(44, 30),
      new THREE.MeshBasicMaterial({
        toneMapped: false,
        map: leinwand(1408, 960, (g, b, h) => {
          const v = g.createLinearGradient(0, h * 0.2, 0, h * 0.78);
          v.addColorStop(0, "#282047");
          v.addColorStop(0.45, "#3a2c58");
          v.addColorStop(0.8, "#6d4458");
          v.addColorStop(1, "#a7634f");
          g.fillStyle = v;
          g.fillRect(0, 0, b, h);
          for (let i = 0; i < 150; i++) {
            // Felsbuckel, in der Mitte ruhig
            const x = f(0, b),
              y = f(0, h),
              mitte = Math.abs(x - b / 2) < 130,
              gr = f(26, 90);
            const c = mitte || i % 2 ? "20,10,40" : "255,180,150",
              v2 = g.createRadialGradient(x, y, 0, x, y, gr * 1.4);
            v2.addColorStop(0, `rgba(${c},${mitte ? 0.05 : f(0.08, 0.2)})`);
            v2.addColorStop(1, `rgba(${c},0)`);
            g.fillStyle = v2;
            g.fillRect(x - gr * 1.5, y - gr * 1.5, gr * 3, gr * 3);
          }
        }),
      }),
    );
    wand.position.set(0, tief / 2, -3.2);
    kulisse.add(wand);
    const fels = new Bau(),
      warm = (x, y) =>
        new THREE.Color(0x54467a)
          .lerp(new THREE.Color(0xa8705a), Math.min(1, Math.max(0, (y / tief) ** 2 * 0.95)))
          .multiplyScalar(f(0.82, 1.12))
          .getHex();
    const stein = (x, y, zz, gr, s = [1, 1, 1]) =>
      fels.brocken(gr, warm(x, y), {
        p: [x, y, zz],
        r: [f(0, 3), f(0, 3), f(0, 3)],
        s,
        fein: gr > 0.75 || zz < -0.45 ? 1 : 2,
        beule: 0.22,
        rausch: 0.05,
      });
    for (const v of [-1, 1]) {
      for (let y = 1.6; y > tief - 1; y -= 0.34) {
        const q = f(0.3, 0.68);
        stein(v * (3.52 + q * 0.94), y, f(-0.5, 0.1), q, [1, f(0.9, 1.35), 1]);
      }
      for (let y = 2; y > tief - 1; y -= 0.6) stein(v * (4.85 + f(0, 0.8)), y + 0.3, f(-1, -0.5), f(0.6, 1.15), [1, f(0.8, 1.2), 1]);
      for (let i = 0; i < 9; i++) stein(v * f(6.2, 11.5), i % 3 ? tief - f(0.1, 0.5) : f(0.4, 1.8), f(-2.4, -1), f(0.9, 1.7), [1.2, 0.9, 1]);
    }
    for (let x = -11; x <= 11; x += 0.78) stein(x, 0.62 + f(0, 0.15), -0.2, 0.62, [1.15, 0.92, 1]);
    for (let x = -11; x <= 11; x += 1.3) stein(x, 1.75 + f(0, 0.4), -0.3, 1.1);
    const zapfen = (x, y, zz, l, d, hoch = 1) => {
      let q = y;
      for (let i = 0; i < 4; i++) {
        const t = i / 4,
          h = l * 0.31;
        fels.rolle(...(hoch > 0 ? [d * (1 - t), d * (1 - t) * 0.62] : [d * (1 - t) * 0.62, d * (1 - t)]), h, warm(x, y), {
          p: [x, q - (hoch * h) / 2, zz],
          n: 9,
        });
        q -= hoch * h * 0.86;
      }
    };
    for (const [x, l, d] of [
      [-4.4, 1.5, 0.3],
      [-5.3, 2.7, 0.42],
      [-6.3, 1.7, 0.34],
      [-7.4, 3.3, 0.5],
      [-8.6, 1.9, 0.38],
      [-9.9, 2.8, 0.45],
      [4.5, 1.9, 0.34],
      [5.5, 1.4, 0.3],
      [6.4, 3.1, 0.46],
      [7.6, 1.8, 0.36],
      [8.7, 2.9, 0.48],
      [10, 1.7, 0.36],
    ])
      zapfen(x, 0.35, f(-0.2, 0.7) - (Math.abs(x) > 5 ? 0.6 : 0), l, d);
    for (const [x, l, d] of [
      [-7, 1.7, 0.5],
      [-8.3, 2.5, 0.6],
      [6.7, 2.3, 0.55],
      [7.9, 1.3, 0.42],
      [-10, 1.5, 0.5],
      [9.6, 2.2, 0.55],
    ])
      zapfen(x, tief - 0.1, -1.1, l, d, -1);
    // Boden mit weicher Kuppe
    for (let x = -11.5; x <= 11.5; x += 1.05) stein(x, tief - 0.95, 0.1, 1.02, [1.25, 0.82, 1.15]);
    for (let x = -11; x <= 11; x += 1.25) stein(x, tief - 1.05, 1.4, 0.95, [1.3, 0.7, 1]);
    kulisse.add(fels.netz());
    // Leuchtende Pilze und Kristalle am Rand
    const hell = new Bau(),
      pilz = (x, y, zz, g) => {
        hell.rolle(0.07 * g, 0.1 * g, 0.5 * g, 0xffe9c9, { p: [x, y + 0.25 * g, zz], n: 10 });
        hell.dazu(new THREE.SphereGeometry(0.32 * g, 18, 8, 0, 7, 0, 1.6), 0xf0846a, { p: [x, y + 0.44 * g, zz], s: [1, 0.78, 1], oben: 0xffb07a });
        for (const [a, b] of [
          [0.1, 0.2],
          [-0.14, 0.13],
          [0.0, 0.05],
        ])
          hell.kugel(0.045 * g, 0xfff0d0, { p: [x + a * g, y + (0.44 + b) * g, zz + 0.25 * g], n: 8, m: 6 });
      };
    const kristall = (x, y, zz, g, farbe) => {
      for (const [dx, n, l] of [
        [0, 0, 1],
        [-0.2, 0.4, 0.7],
        [0.21, -0.45, 0.62],
      ])
        hell.dazu(new THREE.CylinderGeometry(0.02, 0.13, l, 6), farbe, {
          p: [x + dx * g, y + (l * g) / 2, zz],
          r: [0, dx * 9, n],
          s: g,
          flach: true,
          oben: 0xb5ecf2,
        });
    };
    for (const [x, y, g] of [
      [-3.95, 0, 0.8],
      [-4.3, 0.1, 0.55],
      [4.0, 0, 0.62],
      [5.9, 0, 1.3],
      [6.5, 0, 0.8],
      [-6.1, 0, 1.2],
      [-9, 0, 1.4],
      [8.8, 0, 1.5],
    ])
      pilz(x, tief - 0.12 + y, Math.abs(x) > 5 ? 0.2 : 0.95, g);
    for (const [x, y, g, c] of [
      [4.55, 0, 1.15, 0x58b7c9],
      [-5.1, 0, 1.3, 0x58b7c9],
      [-7.9, 0, 1.5, 0x8f7fe0],
      [7.5, 0, 1.6, 0x8f7fe0],
    ])
      kristall(x, tief - 0.15 + y, 0.5, g, c);
    const leucht = hell.netz({ schatten: false });
    leucht.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, emissive: 0xffffff, emissiveIntensity: 0.0 });
    leucht.material.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", "totalEmissiveRadiance = vColor.rgb*.16;");
    };
    kulisse.add(leucht);
    for (const [x, farbe, st] of [
      [-4.6, 0xffa050, 16],
      [4.6, 0xffa050, 16],
      [-8, 0x9f8cff, 14],
      [8, 0x9f8cff, 14],
    ]) {
      const l = new THREE.PointLight(farbe, st, 9, 1.8);
      l.position.set(x, tief + 1.1, 1.8);
      kulisse.add(l);
    }
  }

  // ---------- Kanone ----------
  const boden = new THREE.Group(),
    rohr = new THREE.Group(),
    kurbel = new THREE.Group(),
    HOLZ = 0x9a6238,
    HOLZ2 = 0x7c4b2b,
    MESSING = 0xe0ad4a;
  kulisse.add(boden);
  {
    const b = new Bau();
    b.kasten(2.1, 0.2, 1.1, HOLZ2, { p: [0, -1.12, -0.1] }).kasten(2.1, 0.05, 1.12, HOLZ, { p: [0, -1.01, -0.1] });
    for (const v of [-1, 1]) b.stange([v * 0.72, -1.05, -0.42], [v * 0.12, 0.02, -0.42], 0.1, HOLZ, { n: 10 });
    b.rolle(0.3, 0.3, 0.16, MESSING, { p: [0, 0, -0.42], r: [Math.PI / 2, 0, 0], n: 28 });
    boden.add(b.netz());
    const c = new Bau();
    c.rolle(0.34, 0.43, 0.62, 0x4d7f86, { p: [0, -0.74, 0], n: 32 }).kugel(0.43, 0x4d7f86, { p: [0, -1.02, 0], s: [1, 0.55, 1], n: 28 });
    c.dazu(new THREE.CylinderGeometry(0.47, 0.33, 0.16, 36, 1, true), MESSING, { p: [0, -0.42, 0] });
    for (const [y, q] of [
      [-0.35, 0.45],
      [-0.5, 0.36],
      [-0.98, 0.42],
    ])
      c.ring(q, 0.042, MESSING, { p: [0, y, 0], r: [Math.PI / 2, 0, 0], n: 36 });
    c.kugel(0.09, MESSING, { p: [0, -1.29, 0] });
    const m = c.netz();
    m.material = stoff;
    rohr.add(m);
    boden.add(rohr);
    const k = new Bau();
    k.rolle(0.25, 0.25, 0.08, MESSING, { r: [Math.PI / 2, 0, 0], n: 24 });
    for (let i = 0; i < 10; i++)
      k.kasten(0.09, 0.09, 0.08, MESSING, { p: [Math.cos(i * 0.628) * 0.27, Math.sin(i * 0.628) * 0.27, 0], r: [0, 0, i * 0.628] });
    k.stange([0, 0, 0.04], [0.21, 0, 0.12], 0.04, HOLZ2).rolle(0.045, 0.045, 0.3, HOLZ, { p: [0.21, 0, 0.26], r: [Math.PI / 2, 0, 0] });
    kurbel.position.set(-0.92, -0.52, 0.1);
    kurbel.add(k.netz());
    boden.add(kurbel, new Bau().stange([-0.92, -1.05, 0.02], [-0.92, -0.5, 0.02], 0.075, HOLZ, { n: 10 }).netz());
  }
  const lurch = molch();
  lurch.position.set(-1.78, -1.18, 0.15);
  lurch.scale.setScalar(1.06);
  boden.add(lurch);
  const strecke = (arm, von, bis) => {
    const d = bis.clone().sub(von),
      l = d.length();
    arm.m.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.normalize());
    arm.m.scale.set(l, 1, 1);
    arm.hand.position.copy(bis);
  };

  // ---------- Flugbahn ----------
  const punkte = new THREE.InstancedMesh(
      new THREE.CircleGeometry(0.062, 14),
      new THREE.MeshBasicMaterial({ color: 0xffe9bd, toneMapped: false, transparent: true, opacity: 0.95, depthWrite: false }),
      90,
    ),
    geist = new THREE.Mesh(
      new THREE.RingGeometry(0.405, 0.455, 40),
      new THREE.MeshBasicMaterial({ color: 0xffe9bd, toneMapped: false, transparent: true, depthWrite: false }),
    );
  const marken = new THREE.Group(),
    marke = new THREE.Mesh(
      new THREE.RingGeometry(0.475, 0.53, 48),
      new THREE.MeshBasicMaterial({ color: 0xffd27a, toneMapped: false, transparent: true, depthWrite: false }),
    );
  marke.renderOrder = 5;
  const strichform = new THREE.RingGeometry(0.4, 0.47, 6, 1, 0, Math.PI / 8.5);
  szene.add(marken);
  punkte.frustumCulled = false;
  punkte.renderOrder = geist.renderOrder = 6;
  punkte.visible = geist.visible = false;
  szene.add(punkte, geist);
  const hilf = new THREE.Object3D();

  // ---------- Leben ----------
  w.jeBild((dt, t) => {
    zeit.value = t;
    const alt = winkel;
    winkel += (soll - winkel) * Math.min(1, dt * 16);
    rohr.rotation.z = -winkel;
    kurbel.rotation.z = -winkel * 4;
    const u = lurch.userData,
      s = lurch.scale.x,
      griff = new THREE.Vector3(Math.cos(kurbel.rotation.z) * 0.21, Math.sin(kurbel.rotation.z) * 0.21, 0.22)
        .add(kurbel.position)
        .sub(lurch.position)
        .divideScalar(s);
    if (!u.jubelt) u.arme.forEach((a, i) => strecke(a, a.m.position, griff.clone().add(new THREE.Vector3(0, 0, i ? -0.12 : 0.08))));
    u.kopf.rotation.set(-0.12 + 0.03 * Math.sin(t * 1.6), 0.25 + winkel * 0.45, -winkel * 0.12);
    u.schwanz.rotation.y = 0.14 * Math.sin(t * 1.9) + (winkel - alt) * 3;
    u.auf.scale.y = t % 4.2 < 0.12 ? 0.12 : 1;
    if (!w.ruhig) for (const { userData: u } of blasen.values()) u.k.scale.y = KOPF[u.tier] * (1 + 0.022 * Math.sin(t * 1.7 + u.takt)); // atmen
    for (const g of tiere.children) if (g.userData.sitzt) g.scale.y = g.scale.x * (1 + 0.025 * Math.sin(t * 2.2 + g.userData.takt));
  });
  function rahmen() {
    const el = r.$("bild"),
      flach = el.clientHeight < 500 && el.clientWidth > el.clientHeight,
      f = r.frei();
    void w.zeige({
      min: [-3.62, yB - 0.16, 0],
      max: [3.62, flach ? 0.1 : 0.3, 0],
      richtung: [0, 0, 1],
      rand: flach ? [6 - f.y, 8, 4, 62] : f.b < 560 ? [2, 4, 8, 4] : [4, 14, 12, 14],
    });
    gross = w.massstab() < 46;
    for (const g of tiere.children) if (g.userData.bett) bettmass(g);
  }
  r.beiMass(rahmen);

  const wackle = (g, k = 0.16) => {
    const s0 = R;
    return w.lauf(
      0.5,
      (t) => {
        const q = Math.sin(t * 19) * k * (1 - t) ** 2;
        g.scale.set(s0 * (1 + q), s0 * (1 - q), s0);
      },
      KURVE.gerade,
    );
  };
  const reste = new THREE.MeshBasicMaterial({ color: 0xfff4dd, transparent: true, toneMapped: false, depthWrite: false }),
    reifen = new THREE.RingGeometry(0.82, 1, 36);
  function plopp(p, stufe) {
    const m = new THREE.Mesh(reifen, reste.clone());
    m.position.set(p.x, p.y, 0.4);
    m.renderOrder = 7;
    szene.add(m);
    void w
      .lauf(
        0.3,
        (k) => {
          m.scale.setScalar(R * (0.9 + 0.75 * k));
          m.material.opacity = 0.9 * (1 - k);
        },
        KURVE.raus,
      )
      .then(() => (m.removeFromParent(), m.material.dispose()));
    if (!w.ruhig)
      void w.funken([p.x, p.y, 0.5], [0xd9f1ff, 0xffe3b0, 0xf3c9ff], { n: 7, tempo: 2.4, dauer: 0.55, groesse: 0.1, schwere: 7, hoch: 0.1 });
    r.klang.rausch({ dauer: 0.07, staerke: 0.14, von: 2600 });
    r.klang.fang(stufe);
  }
  const SITZE = [
    [1.5, 0.5],
    [2.15, 0.6],
    [2.8, 0.5],
    [3.35, 0.7],
    [-2.95, 0.6],
    [1.8, -0.5],
    [2.5, -0.5],
    [3.1, -0.45],
    [-3.4, -0.4],
  ];
  /** Tier setzt sich ins Publikum oder läuft aus dem Bild */
  async function raeume(g, meine) {
    const platz = SITZE[sitze++],
      von = g.position.clone();
    g.userData.sitzt = false;
    if (platz) {
      const s = g.scale.x,
        weit = Math.abs(platz[0] - von.x);
      await w.lauf(0.25 + weit * 0.16, (k) => {
        g.position.set(
          von.x + (platz[0] - von.x) * k,
          yB + (platz[1] < 0 ? 0.26 * k : 0) + Math.abs(Math.sin(k * Math.PI * Math.max(1, Math.round(weit)))) * 0.28,
          von.z + (platz[1] - von.z) * k,
        );
        g.scale.setScalar(s);
      });
      if (meine === runde) ((g.userData.sitzt = true), (g.userData.ruhe = yB + (platz[1] < 0 ? 0.26 : 0)));
    } else {
      const v = von.x < 0 ? -1 : 1;
      await w.lauf(
        0.9,
        (k) => g.position.set(von.x + (v * 5 - von.x) * k, yB + Math.abs(Math.sin(k * 12)) * 0.3, von.z + (-0.9 - von.z) * k),
        KURVE.gerade,
      );
      if (meine === runde) g.removeFromParent();
    }
  }
  function befreit(tier, p, haltung) {
    const g = new THREE.Group(),
      m = new THREE.Mesh(ganz(tier, "froh", haltung), stoff);
    m.castShadow = true;
    g.add(m);
    g.position.set(p.x, p.y, 0.55);
    g.scale.setScalar(0.215);
    g.userData = { m, tier, takt: p.x * 3 };
    tiere.add(g);
    return g;
  }
  async function schwebe(tier, p, meine) {
    const g = befreit(tier, { x: p.x, y: p.y - 0.3 }, "hoch"),
      s = new THREE.Mesh(schirm(tier), schirmStoff),
      x0 = p.x,
      hoehe = p.y - 0.3 - yB,
      ziel = Math.max(-3.1, Math.min(3.1, p.x + (Math.abs(p.x) < 1 ? (p.x < 0 ? -0.9 : 0.9) : 0)));
    s.position.y = 2.75;
    s.scale.setScalar(0.1);
    g.add(s);
    void w.lauf(0.3, (k) => s.scale.setScalar(0.1 + 0.9 * k), KURVE.raus);
    await w.lauf(
      0.7 + hoehe * 0.17,
      (k) => {
        g.position.x = x0 + (ziel - x0) * k + 0.14 * Math.sin(k * 7 + x0);
        g.position.y = yB + hoehe * (1 - k);
        g.rotation.z = 0.14 * Math.cos(k * 7 + x0);
      },
      KURVE.gerade,
    );
    if (meine !== runde) return;
    g.rotation.z = 0;
    g.userData.m.geometry = ganz(tier, "froh");
    void w.lauf(0.25, (k) => s.scale.setScalar(Math.max(0.001, 1 - k))).then(() => s.removeFromParent());
    await raeume(g, meine);
  }
  const schirmStoff = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
  async function stuerze(g, i, meine) {
    const p = g.position.clone(),
      h = p.y - R - yB,
      weg = ((i % 5) - 2) * 0.14;
    await w.lauf(
      Math.sqrt((2 * Math.max(0.3, h)) / 17),
      (k) => {
        g.position.set(Math.max(-3, Math.min(3, p.x + weg * k)), p.y - h * k * k, p.z + 0.5 * k);
        g.rotation.z = weg * 2.4 * k;
      },
      KURVE.gerade,
      0.02 * i,
    );
    if (meine !== runde) return;
    g.removeFromParent();
    plopp(g.position, 3 + (i % 6));
    if (i % 3 === 0) r.klang.wumms();
    const t = befreit(g.userData.tier, { x: g.position.x, y: yB }, "unten");
    await w.lauf(0.32, (k) => (t.position.y = yB + 0.75 * 4 * k * (1 - k) * 0.5), KURVE.gerade);
    if (meine === runde) await raeume(t, meine);
  }

  const s = {
    w,
    kanone: () => ({ x: 0, y: yK }),
    boden: () => yB,
    /** Höhle leeren und für `reihenNeu` Reihen einrichten */
    neu(reihenNeu) {
      runde++;
      sitze = 0;
      for (const g of [...tiere.children]) g.removeFromParent();
      blasen = new Map();
      lade = null;
      s.linie(null);
      s.markiere([]);
      soll = 0;
      lurch.userData.jubelt = false;
      lurch.userData.auf.visible = true;
      lurch.userData.froh.visible = false;
      if (reihenNeu !== reihen || kulisse.children.length < 2) {
        reihen = reihenNeu;
        yK = kanoneY(reihen);
        yB = yK - 1.2;
        boden.position.y = yK;
        baueHoehle();
      }
      rahmen();
    },
    /** alle Blasen an die Decke: feld wie in regeln.js */
    haenge(feld, flott) {
      feld.forEach((b, platz) => {
        if (!b) return;
        const g = neueBlase(b.form, b.tier, b.tier === 5 ? "verlegen" : "schlaf"),
          o = ort(platz);
        g.position.set(o.x, o.y, 0);
        blasen.set(platz, g);
        if (!flott) {
          g.scale.setScalar(0.001);
          void w.fahre(g, { gross: R }, 0.5, KURVE.feder, 0.03 * Math.floor(platz / 7) + 0.014 * (platz % 7));
        }
      });
    },
    /** nächste Blase in die Kanone */
    lade(form) {
      lade?.removeFromParent();
      lade = neueBlase(form, 5, "wach");
      lade.position.set(0, yK, 0.42);
      lade.scale.setScalar(0.05);
      void w.fahre(lade, { gross: R }, 0.32, KURVE.feder);
    },
    ladeText(form) {
      if (lade && lade.userData.form !== form) ((lade.userData.form = form), (lade.userData.z.material = zahlbild(form)), bettmass(lade));
    },
    ziele(a) {
      soll = a;
    },
    /** Ringe um Blasen, für Einführung und Tipps. luecke: gestrichelter Ring um einen freien Platz. Leere Liste nimmt sie weg */
    markiere(plaetze, luecke = null) {
      marken.clear();
      if (luecke !== null) {
        const o = ort(luecke);
        for (let i = 0; i < 10; i++) {
          const s = new THREE.Mesh(strichform, marke.material);
          s.rotation.z = (i * Math.PI) / 5;
          s.position.set(o.x, o.y, 0.68);
          s.renderOrder = 5;
          marken.add(s);
        }
      }
      for (const q of plaetze) {
        const m = marke.clone(),
          o = ort(q);
        m.position.set(o.x, o.y, 0.68);
        marken.add(m);
      }
    },
    /** Blase vom Platz zurück in die Kanone (Probeschuss der Einführung) */
    async hole(platz) {
      const meine = runde,
        g = blasen.get(platz);
      blasen.delete(platz);
      r.klang.wusch();
      await w.fahre(g, { ort: [0, yK, 0.42] }, 0.45);
      if (meine === runde) g.removeFromParent();
    },
    /** gestrichelte Bahn und Landeplatz, null blendet aus. blass = nur Andeutung */
    linie(bahn, blass = false) {
      punkte.visible = !!bahn;
      geist.visible = bahn?.platz != null;
      if (!bahn) return;
      let n = 0,
        rest = 0.75;
      for (let i = 1; i < bahn.punkte.length; i++) {
        const a = bahn.punkte[i - 1],
          b = bahn.punkte[i],
          l = Math.hypot(b.x - a.x, b.y - a.y);
        for (; rest < l && n < 90; rest += 0.34, n++) {
          hilf.position.set(a.x + ((b.x - a.x) * rest) / l, a.y + ((b.y - a.y) * rest) / l, 0.7);
          hilf.updateMatrix();
          punkte.setMatrixAt(n, hilf.matrix);
        }
        rest -= l;
      }
      punkte.count = n;
      punkte.instanceMatrix.needsUpdate = true;
      punkte.material.opacity = blass ? 0.4 : 0.95;
      geist.material.opacity = blass ? 0.35 : 0.95;
      if (geist.visible) {
        const o = ort(bahn.platz);
        geist.position.set(o.x, o.y, 0.7);
      }
    },
    /** geladene Blase fliegt die Bahn entlang und rastet auf ihrem Platz ein */
    async flieg(bahn) {
      const meine = runde,
        g = lade,
        o = ort(bahn.platz),
        weg = [...bahn.punkte],
        laengen = [0];
      lade = null;
      for (let i = 1; i < weg.length; i++) laengen.push(laengen[i - 1] + Math.hypot(weg[i].x - weg[i - 1].x, weg[i].y - weg[i - 1].y));
      const ganzL = laengen.at(-1);
      r.klang.ton(180, { dauer: 0.22, staerke: 0.3, bis: 420 });
      r.klang.wusch();
      let prall = 1;
      void w.lauf(
        0.25,
        (k) => {
          rohr.children[0].position.y = -0.16 * Math.sin(k * Math.PI);
        },
        KURVE.gerade,
      );
      await w.lauf(
        Math.max(0.16, ganzL / 19),
        (k) => {
          const d = k * ganzL;
          let i = 1;
          while (i < weg.length - 1 && laengen[i] < d) i++;
          if (i > prall) ((prall = i), r.klang.klack());
          const t = (d - laengen[i - 1]) / (laengen[i] - laengen[i - 1] || 1);
          g.position.set(weg[i - 1].x + (weg[i].x - weg[i - 1].x) * t, weg[i - 1].y + (weg[i].y - weg[i - 1].y) * t, 0.42);
        },
        KURVE.gerade,
      );
      if (meine !== runde) return;
      blasen.set(bahn.platz, g);
      await w.fahre(g, { ort: [o.x, o.y, 0] }, 0.07);
      if (meine !== runde) return;
      r.klang.ton(330, { dauer: 0.12, staerke: 0.2, bis: 210 });
      void wackle(g);
      for (const n of nachbarn(bahn.platz)) {
        const q = blasen.get(n);
        if (!q) continue;
        const p = ort(n);
        void w.lauf(
          0.32,
          (k) => {
            const z = 0.09 * Math.sin(k * Math.PI) * (1 - k * 0.5);
            q.position.set(p.x + (p.x - o.x) * z, p.y + (p.y - o.y) * z, 0);
          },
          KURVE.gerade,
        );
      }
    },
    /** blieb nur hängen: Frosch schaut verlegen, die Nachbarn blinzeln */
    verlegen(platz) {
      const meine = runde,
        g = blasen.get(platz);
      if (!g) return;
      g.userData.k.geometry = kopf(5, "verlegen");
      r.klang.ton(262, { dauer: 0.16, staerke: 0.1, bis: 208, art: "triangle", nach: 0.1 });
      for (const n of nachbarn(platz)) {
        const q = blasen.get(n);
        if (!q || q.userData.tier === 5) continue;
        q.userData.k.geometry = kopf(q.userData.tier, "wach");
        void w.warte(0.9).then(() => meine === runde && (q.userData.k.geometry = kopf(q.userData.tier, "schlaf")));
      }
    },
    /** geplatzt: [[platz, schritt]], gestuerzt: [platz]. Endet, wenn das Letzte sich gelöst hat; die Tiere schweben noch. */
    async platze(geplatzt, gestuerzt) {
      const meine = runde,
        folge = [...geplatzt].sort((a, b) => a[1] - b[1]),
        takt = Math.min(0.09, 0.8 / folge.length);
      folge.forEach(([platz], i) => {
        const g = blasen.get(platz);
        blasen.delete(platz);
        void w.warte(0.1 + i * takt).then(() => {
          if (meine !== runde) return;
          g.removeFromParent();
          plopp(g.position, i);
          void schwebe(g.userData.tier, g.position, meine);
        });
      });
      await w.warte(0.16 + folge.length * takt);
      if (meine !== runde) return;
      const fall = gestuerzt.map((p) => blasen.get(p)).sort((a, b) => a.position.y - b.position.y);
      for (const p of gestuerzt) blasen.delete(p);
      fall.forEach((g, i) => void stuerze(g, i, meine));
      if (fall.length) r.klang.ton(520, { dauer: 0.7, staerke: 0.08, bis: 120 });
      if (fall.length > 5 && !w.ruhig) {
        // die Höhle bebt
        const p = tiere.position;
        void w
          .lauf(0.7, (k) => p.set(0.05 * Math.sin(k * 60) * (1 - k), 0.04 * Math.cos(k * 47) * (1 - k), 0), KURVE.gerade, 0.45)
          .then(() => p.set(0, 0, 0));
      }
      await w.warte(fall.length ? 0.75 : 0.05);
    },
    /** Höhle geräumt: alle hüpfen, der Molch reißt die Arme hoch */
    async feiere() {
      const meine = runde,
        u = lurch.userData;
      u.jubelt = true;
      u.auf.visible = false;
      u.froh.visible = true;
      u.arme.forEach((a, i) => strecke(a, a.m.position, new THREE.Vector3(i ? -0.62 : 0.66, 1.2, 0.2)));
      r.klang.jubel();
      if (!w.ruhig)
        for (const x of [-2, 0, 2])
          void w.funken([x, yB + 3.4, 0.4], [0xffd36b, 0xf59a3c, 0x8fd3e0, 0xf3a0b0, 0xc9b5ff], {
            n: 34,
            tempo: 4.6,
            dauer: 1.9,
            groesse: 0.15,
            schwere: 5,
          });
      await w.lauf(
        1.5,
        (k) => {
          if (meine !== runde) return;
          lurch.position.y = -1.18 + 0.3 * Math.abs(Math.sin(k * 9.42));
          for (const g of tiere.children)
            if (g.userData.sitzt) g.position.y = g.userData.ruhe + 0.3 * Math.abs(Math.sin(k * 9.42 + g.userData.takt)) * (k < 0.98 ? 1 : 0);
        },
        KURVE.gerade,
      );
      lurch.position.y = -1.18;
    },
    schirm: (p) => w.schirm([p.x, p.y, 0.3]),
    mass: () => w.massstab(),
    /** nur zum Ansehen einzelner Figuren */
    probe: { tiere, ganz, schirm, kopf, stoff, TIERE, THREE, lurch },
  };
  s.neu(7);
  return s;
}
