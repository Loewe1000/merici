// Der Strand: Netz auf der y-Achse, Sand als x-Achse, Robbe links, Krabben rechts. Kennt keine Regeln, spielt nur vor, was man ihr sagt.
// Ein Ball ist { a, von, nach }: y = a · (x − von) · (x − nach) ist die Unterseite des Balls, 1 Einheit = 1 m.
import { KURVE, baueWelt } from "../../spielwerk/welt.js";
import { zahl } from "../../spielwerk/satz.js";
import { BALL, baueBall, baueKrabbe, baueMoewe, baueRobbe } from "./figuren.js";
import { TIEFE, baueHimmel, baueMeer, baueNetz, baueRand, baueSand } from "./strand.js";

const BAHN = { robbe: -0.72, flink: -0.85, gross: -2.05, vorn: -0.95 }, // Spuren in der Tiefe, der Ball fliegt bei z = 0
  ARM = { flink: 0.62, gross: 0.86 },
  FARBE = { von: 0x1d66a8, nach: 0xc22f5f, robbe: 0x1f4f86, krabbe: 0xa8401f, flink: 0xe8602f, gross: 0x7c4a86 },
  SANDKORN = [0xf4dcae, 0xe2bd84, 0xfaeccb],
  begrenzt = (x, a, b) => Math.min(b, Math.max(a, x));
const hoehe = (b, x) => b.a * (x - b.von) * (x - b.nach);

export function baueSzene(r) {
  const w = baueWelt(r, {
      himmel: 0xf7dcb4,
      umgebung: 0.32,
      sonne: { farbe: 0xffe0b0, staerke: 2.5, ort: [-11, 11, 7] },
      licht: { oben: 0xfff1df, unten: 0xd0a26a, staerke: 1.05 },
      schatten: 13,
      oeffnung: 20,
    }),
    { THREE, szene } = w;
  const himmel = baueHimmel(),
    meer = baueMeer(),
    rand = baueRand(),
    netz = baueNetz();
  szene.add(himmel, baueSand(), meer, rand, netz.g);

  const robbe = baueRobbe(),
    ball = baueBall(),
    krabbenPaar = { gross: baueKrabbe("gross"), flink: baueKrabbe("flink") },
    moewen = netz.enden.map((z, i) => {
      const m = baueMoewe();
      m.position.set(0, 3.51, z);
      m.scale.setScalar(i ? 0.85 : 0.95);
      m.rotation.y = i ? -0.5 : 0.5;
      szene.add(m);
      return m;
    });
  robbe.userData.dreh.rotation.y = -0.42;
  robbe.position.set(-4.45, 0, BAHN.robbe);
  szene.add(robbe, ball, krabbenPaar.gross, krabbenPaar.flink);

  // ---------- Feld im Sand ----------
  const flach = (farbe, deckung = 1) => new THREE.MeshBasicMaterial({ color: farbe, transparent: true, opacity: deckung, depthWrite: false,
    toneMapped: false });
  const streifen = (x0, x1, z0, z1, y, mat, reihe = 1) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    m.rotation.x = -Math.PI / 2;
    m.renderOrder = reihe;
    m.userData.setze = (a, b, c, d) => (m.position.set((a + b) / 2, y, (c + d) / 2), m.scale.set(Math.max(1e-4, b - a), Math.max(1e-4, d - c), 1));
    m.userData.setze(x0, x1, z0, z1);
    szene.add(m);
    return m;
  };
  const linie = flach(0xfffaf0, 0.95),
    dunkel = flach(0x3b2f25, 0.9),
    zart = flach(0x8a6740, 0.22);
  streifen(-8.5, 8.5, TIEFE.hinten, TIEFE.vorn, 0.012, flach(0xfff3d8, 0.3), 1);
  for (const z of [TIEFE.hinten, TIEFE.vorn]) streifen(-8.54, 8.54, z - 0.04, z + 0.04, 0.02, linie, 3);
  for (const x of [-8.5, 8.5]) streifen(x - 0.04, x + 0.04, TIEFE.hinten, TIEFE.vorn, 0.02, linie, 3);
  for (let x = -8; x <= 8; x++) if (x) streifen(x - 0.017, x + 0.017, TIEFE.hinten, TIEFE.vorn, 0.016, zart, 2);
  streifen(-8.95, 8.95, -0.03, 0.03, 0.03, dunkel, 5);
  for (let x = -8; x <= 8; x++) if (x) streifen(x - 0.028, x + 0.028, -0.32, 0.32, 0.03, dunkel, 5);
  const pfeil = (dinge) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(dinge, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x3b2f25, side: THREE.DoubleSide, toneMapped: false }));
    m.renderOrder = 6;
    szene.add(m);
    return m;
  };
  pfeil([9.25, 0.032, 0, 8.88, 0.032, 0.17, 8.88, 0.032, -0.17]);
  // y-Achse genau über der Mitte des Netzes
  const achse = new THREE.Group(),
    achsMat = new THREE.MeshBasicMaterial({ color: 0x3b2f25, toneMapped: false });
  const stab = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1, 0.02), achsMat),
    striche = Array.from({ length: 14 }, (_, i) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, 0.02), achsMat);
      m.position.y = i + 1;
      achse.add(m);
      return m;
    }),
    spitze = pfeil([0, 0.34, 0, -0.15, 0, 0, 0.15, 0, 0]);
  achse.add(stab, spitze);
  szene.add(achse);

  /** Marke im Sand: Punkt auf der x-Achse und Linie quer über das Feld */
  const marke = (farbe) => {
    const g = new THREE.Group(),
      mat = flach(farbe, 0.95),
      q = new THREE.Mesh(new THREE.PlaneGeometry(0.075, TIEFE.vorn - TIEFE.hinten), flach(farbe, 0.6)),
      p = new THREE.Mesh(new THREE.CircleGeometry(0.17, 32), mat),
      ring = new THREE.Mesh(new THREE.RingGeometry(0.27, 0.36, 40), mat);
    for (const m of [q, p, ring]) ((m.rotation.x = -Math.PI / 2), (m.renderOrder = 7), g.add(m));
    q.position.set(0, 0.034, (TIEFE.vorn + TIEFE.hinten) / 2);
    p.position.y = ring.position.y = 0.04;
    g.visible = false;
    g.userData = { quer: q };
    szene.add(g);
    return g;
  };
  const marken = { von: marke(FARBE.von), nach: marke(FARBE.nach) };

  // Wo eine Krabbe steht, liegt ein Punkt ihrer Farbe auf der x-Achse
  const punkte = Object.fromEntries(["flink", "gross"].map((art) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.2, 32), flach(FARBE[art], 1));
    m.rotation.x = -Math.PI / 2;
    m.scale.y = 1.35;
    m.position.y = 0.038;
    m.renderOrder = 6;
    szene.add(m);
    return [art, m];
  }));
  // Reichweite der Krabben: Laufen kräftig, Hechtsprung schraffiert
  const schraffur = (farbe) => {
    const c = document.createElement("canvas");
    c.width = c.height = 32;
    const g = c.getContext("2d");
    g.strokeStyle = "#" + new THREE.Color(farbe).getHexString();
    g.lineWidth = 9;
    for (const o of [-32, 0, 32]) (g.beginPath(), g.moveTo(o - 4, 36), g.lineTo(o + 36, -4), g.stroke());
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false });
  };
  const zonen = {};
  for (const [art, z0, z1] of [["flink", -1.42, -0.26], ["gross", -2.72, -1.55]])
    zonen[art] = { z0, z1, lauf: streifen(0, 1, z0, z1, 0.024, flach(FARBE[art], 0.55), 4), links: streifen(0, 1, z0, z1, 0.024,
      schraffur(FARBE[art]), 4), rechts: streifen(0, 1, z0, z1, 0.024, schraffur(FARBE[art]), 4) };

  // ---------- Bögen ----------
  const N = 90;
  function bogen(farbe, reihe, gestrichelt) {
    const g = new THREE.BufferGeometry(),
      pos = new Float32Array((N + 1) * 6),
      ind = [];
    for (let i = 0; i < N; i++) if (!gestrichelt || i % 3 < 2) ind.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setIndex(ind);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: farbe, side: THREE.DoubleSide, transparent: true, toneMapped: false,
      depthWrite: false }));
    m.frustumCulled = false;
    m.renderOrder = reihe;
    m.visible = false;
    szene.add(m);
    const u = {
      m,
      ball: null,
      /** von x0 bis x1 */
      zeige(b, x0, x1, deckung = 1) {
        u.ball = b;
        u.x = [x0, x1];
        m.visible = true;
        m.material.opacity = deckung;
        const halb = Math.max(0.036, 1.7 / w.massstab([0, 1, 0]));
        for (let i = 0; i <= N; i++) {
          const x = x0 + ((x1 - x0) * i) / N,
            y = hoehe(b, x),
            s = b.a * (2 * x - b.von - b.nach),
            l = Math.hypot(1, s),
            nx = (-s / l) * halb,
            ny = halb / l;
          pos.set([x + nx, y + ny, 0.002, x - nx, y - ny, 0.002], i * 6);
        }
        g.attributes.position.needsUpdate = true;
      },
      weg: () => ((m.visible = false), (u.ball = null)),
    };
    return u;
  }
  const spur = { robbe: bogen(FARBE.robbe, 8), rest: bogen(FARBE.robbe, 8, true), krabbe: bogen(FARBE.krabbe, 8), vorschau: bogen(FARBE.robbe, 8,
    true) },
    lot = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), flach(0x3b2f25, 0.38));
  lot.renderOrder = 8;
  lot.visible = false;
  szene.add(lot);

  // ---------- Schilder ----------
  const kasten = r.$("schilder"),
    schilder = {};
  /** dx, dy: Seite, auf der das Schild am Punkt sitzt. tief: Pixel darunter */
  function schild(name, klasse, html, x, y, dx = 0, dy = 0, tief = 0) {
    let s = schilder[name];
    if (!s) {
      const e = document.createElement("div");
      kasten.append(e);
      s = schilder[name] = { e };
    }
    if (s.klasse !== klasse) s.e.className = "schild " + (s.klasse = klasse);
    if (s.html !== html) s.e.innerHTML = s.html = html;
    Object.assign(s, { p: [x, y, 0], dx, dy, tief, an: true });
    s.e.hidden = false;
    lege(s);
  }
  const nimmSchild = (...namen) => {
    for (const n of namen) if (schilder[n]) ((schilder[n].an = false), (schilder[n].e.hidden = true));
  };
  /** Oberkante für Schilder: am Handy hängt der Punktestand noch unter der Kopfzeile */
  const oberkante = () => Math.max(r.frei().y, r.$("zaehler").getBoundingClientRect().bottom - r.$("blatt").getBoundingClientRect().top + 4);
  function lege(s) {
    const q = w.schirm(s.p),
      f = r.frei(),
      b = s.e.offsetWidth / 2,
      h = s.e.offsetHeight / 2;
    let x = q.x + s.dx * (b + 10),
      y = q.y + s.dy * (h + 8) + (s.tief ? s.tief + h : 0);
    if (s.halte) ((x = begrenzt(x, f.x + b + 4, f.x + f.b - b - 4)), (y = begrenzt(y, oberkante() + h, f.y + f.h - h)));
    s.e.style.transform = `translate(${Math.round(x - b)}px, ${Math.round(y - h)}px)`;
  }
  /** Wo wenig Platz ist, steht die Netzhöhe unter den Zahlen der x-Achse, sonst links am Netz */
  const unterZahlen = () => w.massstab([0, 0, 0]) < 52;
  const klein = () => w.massstab([0, 0, 0]) < 34;
  let marker = {}; // farbige Zahlen: von, nach
  function achsenzahlen() {
    const k = klein(),
      unten = Math.max(9, 0.2 * w.massstab([0, 0, 0]));
    for (let x = -8; x <= 8; x++) {
      const art = marker.von === x ? "von" : marker.nach === x ? "nach" : "",
        nachbar = k && !art && [marker.von, marker.nach].some((q) => q !== undefined && q !== null && Math.abs(q - x) < 1.5 && String(q)
          .length + String(x).length > 2);
      if ((x === 0 || (k && x % 2) || nachbar) && !art) nimmSchild("x" + x);
      else schild("x" + x, "achszahl " + art, zahl(x), x, 0, 0, 0, unten);
    }
    schild("xname", "achsname", "x", 9.05, 0, 0, 0, unten);
    const oben = achsHoehe(),
      s = w.massstab([0, 1, 0]);
    for (let y = 1; y < 14; y++) {
      const eng = !unterZahlen() && Math.abs(y - 0.62) * s < 25;
      if (y > oben - 0.5 || eng || (k && y % 2)) nimmSchild("y" + y);
      else schild("y" + y, "achszahl leise", String(y), 0, y, -1, 0);
    }
    schild("yname", "achsname", "y", 0, oben + 0.1, 1, 0);
  }
  /** so hoch reicht die y-Achse: bis kurz unter die Kopfzeile, höchstens 9 m */
  function achsHoehe() {
    const f = r.frei(),
      s = w.massstab([0, 3, 0]),
      null0 = w.schirm([0, 0, 0]).y;
    return begrenzt(Math.floor(((null0 - f.y - (klein() ? 48 : 44)) / s) * 2) / 2, 3.5, 9);
  }
  function stelleAchse() {
    const h = achsHoehe();
    stab.scale.y = h;
    stab.position.y = h / 2;
    spitze.position.y = h - 0.05;
    striche.forEach((m, i) => (m.visible = i + 1 < h - 0.3));
  }
  function netzSchild() {
    const knapp = marker.von === -2 && !unterZahlen(), // die Robbe sitzt direkt daneben
      text = `${knapp ? "" : "Netz "}${zahl(netz.hoehe())}<small>m</small>`;
    if (unterZahlen()) schild("netz", "netzhoehe", text, 0, 0, 0, 0, Math.max(9, 0.2 * w.massstab([0, 0, 0])) + (schilder.x1?.e.offsetHeight
      || schilder.x2?.e.offsetHeight || 22) + 8);
    else schild("netz", "netzhoehe", text, 0, 0.62, -1, 0);
  }

  // ---------- Kamera ----------
  // Die Kamera schaut genau waagerecht, das Bild ist nur verschoben: So bleibt die Ebene des Balls unverzerrt, wie auf Papier
  const ABSTAND = 38;
  function stelleKamera() {
    const B = kasten.clientWidth,
      H = kasten.clientHeight,
      f = r.frei(),
      k = w.kamera;
    if (!B || !H) return;
    const v = f.h / f.b,
      s = Math.min(f.b / 19.6, f.h / 5.6), // Pixel je Meter
      steil = begrenzt(0.17 + (v - 0.4) * 0.18, 0.19, 0.32),
      x0 = f.x + f.b / 2 + 0.25 * s,
      unten = Math.max(1.05 * s, 40) + Math.max(0, f.h - 9.6 * s) * (s < 34 ? 0.22 : 0.36),
      y0 = f.y + f.h - Math.max(unten, s < 52 ? 66 : 0); // Bildpunkt von (0|0); unter den Zahlen braucht das Schild mit der Netzhöhe noch Platz
    k.position.set(ABSTAND * 0.105, ABSTAND * steil, ABSTAND);
    k.rotation.set(0, 0, 0);
    k.clearViewOffset();
    k.aspect = B / H;
    k.fov = (2 * Math.atan(H / (2 * s * ABSTAND)) * 180) / Math.PI;
    k.updateProjectionMatrix();
    k.setViewOffset(B, H, B / 2 - k.position.x * s - x0, H / 2 + k.position.y * s - y0, B, H);
    k.updateMatrixWorld();
    rand.userData.vorn.visible = v > 0.75; // Sachen im Vordergrund nur, wo unten Platz ist
  }
  r.beiMass(() => {
    stelleKamera();
    neuGelegt();
  });
  function neuGelegt() {
    stelleAchse();
    achsenzahlen();
    netzSchild();
    for (const s of Object.values(schilder)) if (s.an) lege(s);
    for (const b of Object.values(spur)) if (b.ball) b.zeige(b.ball, ...b.x, b.m.material.opacity);
  }

  // ---------- Leben ----------
  let krabben = [], // { art, g, u, x }
    pupille = new THREE.Vector3();
  w.jeBild((dt, zeit) => {
    meer.material.uniforms.zeit.value = zeit;
    rand.userData.boot.rotation.z = Math.sin(zeit * 0.9) * 0.04;
    rand.userData.boot.position.y = 0.1 + Math.sin(zeit * 0.7) * 0.12;
    robbe.userData.lebe(dt, zeit);
    pupille.copy(ball.position);
    for (const [art, m] of Object.entries(punkte)) ((m.visible = krabbenPaar[art].visible), (m.position.x = krabbenPaar[art].position.x));
    for (const k of krabben) {
      const g = k.g;
      k.u.blick = [begrenzt((ball.position.x - g.position.x) * 0.32, -0.8, 0.8), begrenzt((ball.position.y - 0.8) * 0.2, -0.45, 0.75)];
      k.u.lebe(dt, zeit);
    }
    for (const m of moewen) {
      const k = m.userData.kopf,
        d = Math.atan2(ball.position.x - m.position.x, ball.position.z - m.position.z + 3) - m.rotation.y;
      k.rotation.y += (begrenzt(d, -1.5, 1.5) - k.rotation.y) * Math.min(1, dt * 7);
      m.userData.leib.rotation.z = Math.sin(zeit * 1.3 + m.position.z) * 0.02;
    }
  });
  const staub = (x, z, n = 14, tempo = 1.8) => void w.funken([x, 0.08, z], SANDKORN, { n, tempo, dauer: 0.55, groesse: 0.075, schwere: 7 });
  const ballOrt = (x, y) => ball.position.set(x, y + BALL, 0);
  let rollt = 0;
  const rolle = (dx) => (ball.userData.kugel.rotation.z = rollt -= dx / BALL);

  // ---------- Bewegungen ----------
  const artVon = (v) => (v < 1 ? "gross" : "flink");
  /** Krabben, die mitspielen, laufen auf ihre Plätze. sofort: ohne Bewegung */
  function stelleKrabben(liste, sofort) {
    const neu = liste.map((k) => ({ art: artVon(k.v), v: k.v, x: k.x }));
    for (const [art, g] of Object.entries(krabbenPaar)) if (!neu.some((k) => k.art === art)) g.visible = false;
    krabben = neu.map((k) => ({ ...k, g: krabbenPaar[k.art], u: krabbenPaar[k.art].userData }));
    const wege = krabben.map((k) => {
      k.u.halt = ["ruhe", "ruhe"];
      const vorher = k.g.visible;
      k.g.visible = true;
      k.g.rotation.z = 0;
      k.g.scale.y = k.g.scale.x;
      if (sofort || !vorher) k.g.position.set(sofort ? k.x : 10.5, 0, BAHN[k.art]);
      return laufe(k, k.x, BAHN[k.art], sofort ? 0 : begrenzt(Math.abs(k.g.position.x - k.x) * 0.13, 0.15, 0.7));
    });
    return Promise.all(wege);
  }
  function laufe(k, x, z, dauer) {
    const p = k.g.position,
      a = p.clone();
    k.x = x;
    if (dauer <= 0) return p.set(x, 0, z), Promise.resolve();
    k.u.tempo = 1;
    return w
      .lauf(dauer, (t) => p.set(a.x + (x - a.x) * t, a.y * (1 - t), a.z + (z - a.z) * t), KURVE.sanft)
      .then(() => (k.u.tempo = 0));
  }
  /** Platz der Robbe, wenn der Ball bei x liegt */
  const neben = (x) => x - 0.52;
  function robbeNach(x, dauer) {
    const p = robbe.position,
      a = p.x,
      b = neben(x),
      u = robbe.userData;
    if (Math.abs(b - a) < 0.01 || dauer <= 0) return (p.x = b), Promise.resolve();
    u.robbt = (b - a) / dauer;
    return w.lauf(dauer, (k) => (p.x = a + (b - a) * k)).then(() => (u.robbt = 0));
  }
  /** Der Ball kommt zu der Krabbe, die eröffnet: übers Netz geworfen oder gerollt */
  async function holeBall(x) {
    const a = ball.position.clone(),
      d = Math.abs(a.x - x);
    if (d < 0.05 && a.y < BALL + 0.05) return;
    const ueber = a.x < 0;
    if (ueber) {
      await robbeNach(a.x, begrenzt(Math.abs(robbe.position.x - neben(a.x)) * 0.09, 0, 0.45));
      await stoss(0.5);
      r.klang.klack();
    }
    let alt = a.x;
    await w.lauf(begrenzt(0.25 + d * 0.05, 0.25, 0.75), (k) => {
      const nx = a.x + (x - a.x) * k;
      ball.position.set(nx, BALL + (a.y - BALL) * (1 - k) + (ueber ? 16.5 * k * (1 - k) : 0), a.z * (1 - k));
      rolle(nx - alt);
      alt = nx;
    }, ueber ? KURVE.gerade : KURVE.sanft);
  }
  async function stoss(kraft = 1) {
    const u = robbe.userData;
    await w.lauf(0.2 + 0.12 * kraft, (k) => (u.neige = 0.42 * kraft * k), KURVE.raus);
    await w.lauf(0.09, (k) => (u.neige = 0.42 * kraft * (1 - k) - 0.3 * kraft * k), KURVE.rein);
    void w.lauf(0.4, (k) => (u.neige = -0.3 * kraft * (1 - k)));
  }
  const flugdauer = (zeit) => begrenzt(zeit * 0.8, 0.75, 2.3);

  /**
   * Schlag der Robbe: Ball fliegt, eine Krabbe läuft los. e: { ball, zeit, art, wer, y0, weiten } aus den Regeln.
   * Am Ende liegt der Ball, wo er gelandet ist, und der Bogen steht.
   */
  async function schlagRobbe(e) {
    const { ball: b, art } = e,
      netzBall = art === "netz",
      k = krabben[e.wer],
      c = k.x,
      dir = Math.sign(b.nach - c) || 1,
      weg = Math.abs(b.nach - c),
      ganz = e.weiten[e.wer].ganz,
      ende = netzBall ? -BALL * 0.7 : b.nach,
      T = flugdauer(e.zeit),
      rutsch = netzBall ? 0 : art === "da" ? Math.min(weg, k.v * e.zeit) : art === "hecht" ? weg : Math.min(ganz, weg),
      sprung = art === "da" || netzBall ? 0 : Math.min(1, rutsch), // Länge des Hechtsprungs
      arm = ARM[k.art], // gemessen wird bis zur ausgestreckten Schere, der Körper bleibt so weit dahinter
      z0 = BAHN[k.art],
      z1 = art === "frei" || k.art === "flink" ? z0 : BAHN.vorn;
    spur.vorschau.weg();
    await stoss();
    r.klang.ton(260, { dauer: 0.12, staerke: 0.3, bis: 150, art: "triangle" });
    r.klang.rausch({ dauer: 0.07, staerke: 0.18, von: 1500 });
    staub(b.von, 0.1, 8, 1.2);
    const seite = dir > 0 ? 1 : 0,
      ab = 0.74; // Zeitpunkt des Absprungs
    let gesprungen = false;
    if (!netzBall && rutsch) k.u.tempo = 1;
    let alt = b.von;
    await w.lauf(
      (T * (ende - b.von)) / (b.nach - b.von),
      (t) => {
        const x = b.von + (ende - b.von) * t;
        ballOrt(x, hoehe(b, x));
        rolle((x - alt) * 0.35);
        alt = x;
        spur.robbe.zeige(b, b.von, x);
        if (netzBall) return;
        const lauf = rutsch - sprung,
          bis = sprung ? ab : 1,
          gerannt = art === "da" ? Math.min(rutsch, k.v * e.zeit * t) : lauf * Math.min(1, t / bis),
          s = sprung ? begrenzt((t - bis) / (1 - bis), 0, 1) : 0;
        if (art === "da" && gerannt >= rutsch) ((k.u.tempo = 0), (k.u.halt = ["hoch", "hoch"]));
        if (s > 0 && !gesprungen) {
          gesprungen = true;
          k.u.tempo = 0;
          k.u.halt[seite] = "hecht";
          staub(c + dir * lauf, z0, 8, 1.4);
          r.klang.wusch();
        }
        k.g.position.set(c + dir * (gerannt + (sprung - arm) * s), 1.6 * s * (1 - s), z0 + (z1 - z0) * (sprung ? s : t));
        k.g.rotation.z = -dir * 0.42 * Math.sin(Math.min(1, s * 1.05) * Math.PI * 0.5) * (art === "frei" ? 1 : 0.7);
      },
      KURVE.gerade,
    );
    if (netzBall) {
      r.klang.rausch({ dauer: 0.25, staerke: 0.2, von: 700, bis: 250 });
      const y0 = hoehe(b, ende);
      void w.lauf(0.16, (t) => netz.beule(y0 + 0.2, 0.34 * t), KURVE.raus).then(() => w.lauf(0.5, (t) => netz.beule(y0 + 0.2,
        0.34 * (1 - t) * Math.cos(t * 12))));
      for (const q of krabben) q.u.halt = ["froh", "froh"];
      await w.warte(0.1);
      await w.lauf(begrenzt(0.28 + y0 * 0.07, 0.3, 0.6), (t) => ball.position.set(ende - 0.3 * t, BALL + y0 * (1 - t * t), 0), KURVE.gerade);
      staub(ende - 0.3, 0, 8, 1);
      r.klang.klack();
      await huepfe(-0.35);
      return;
    }
    k.x = c + dir * rutsch;
    if (sprung) {
      staub(k.x - dir * arm, z1, 20, 2);
      r.klang.rausch({ dauer: 0.3, staerke: 0.22, von: 500, bis: 200, art: "lowpass" });
    }
    if (art === "frei") {
      staub(b.nach, 0, 22, 2.4);
      r.klang.wumms();
      for (const q of krabben) q.u.halt = ["matt", "matt"];
      await huepfe(0.3);
    } else r.klang.klack();
  }
  /** kleiner Hüpfer nach der Landung, der Ball bleibt fast liegen */
  async function huepfe(dx) {
    const a = ball.position.x;
    let alt = a;
    await w.lauf(0.3, (t) => {
      const x = a + dx * t;
      ball.position.set(x, BALL + 0.7 * t * (1 - t), 0);
      rolle(x - alt);
      alt = x;
    }, KURVE.gerade);
  }
  /** Die Robbe steht dort, wo der Ball gelandet ist, aufgerichtet auch nach dem Hechtsprung */
  function richteAuf(k, dauer = 0.2) {
    const a = k.g.rotation.z;
    k.u.halt = ["ruhe", "ruhe"];
    return w.lauf(dauer, (t) => (k.g.rotation.z = a * (1 - t)));
  }
  /** Ball einer Krabbe. ziel: dorthin rutscht die Robbe währenddessen (null: sie bleibt stehen) */
  async function schlagKrabbe(wer, b, zeit, ziel) {
    const k = krabben[wer],
      T = flugdauer(zeit),
      seite = b.nach < b.von ? 0 : 1,
      a = robbe.position.x,
      z = ziel === null ? a : neben(ziel),
      u = robbe.userData;
    if (k.art === "gross" && k.g.position.z < BAHN.vorn - 0.05) await laufe(k, k.x, BAHN.vorn, 0.25);
    void richteAuf(k);
    if (Math.abs(k.g.position.x - k.x) > 0.02) void laufe(k, k.x, k.g.position.z, 0.24);
    k.u.halt[seite] = "hoch";
    await w.warte(0.24);
    k.u.halt[seite] = "matt";
    await w.warte(0.07);
    r.klang.ton(330, { dauer: 0.1, staerke: 0.26, bis: 190, art: "triangle" });
    r.klang.rausch({ dauer: 0.06, staerke: 0.15, von: 1800 });
    staub(b.von, 0, 8, 1.2);
    let alt = b.von;
    await w.lauf(
      T,
      (t) => {
        const x = b.von + (b.nach - b.von) * t;
        ballOrt(x, hoehe(b, x));
        rolle((x - alt) * 0.35);
        alt = x;
        spur.krabbe.zeige(b, b.von, x);
        if (t > 0.4) k.u.halt = ["ruhe", "ruhe"];
        const s = KURVE.sanft(begrenzt(t / 0.86, 0, 1));
        u.robbt = s > 0 && s < 1 ? ((z - a) / T) * 1.1 : 0;
        robbe.position.x = a + (z - a) * s;
      },
      KURVE.gerade,
    );
    u.robbt = 0;
    staub(b.nach, 0, 12, 1.5);
    r.klang.klack();
    if (k.art === "gross") void laufe(k, k.x, BAHN.gross, 0.3);
  }
  /** Die Krabbe war rechtzeitig da und schlägt den Ball flach zurück, weit weg von der Robbe */
  async function schmettere(wer, von, nach) {
    const k = krabben[wer],
      top = netz.hoehe() + 0.35,
      a = { a: -top / Math.abs(von * nach), von, nach },
      p = robbe.position.x,
      z = p + begrenzt(neben(nach) - p, -1.5, 1.5),
      u = robbe.userData;
    k.u.halt = ["matt", "matt"];
    r.klang.ton(420, { dauer: 0.1, staerke: 0.34, bis: 160, art: "triangle" });
    r.klang.rausch({ dauer: 0.1, staerke: 0.24, von: 2200 });
    staub(von, 0, 14, 2);
    u.miene("weit");
    let alt = von;
    await w.lauf(0.72, (t) => {
      const x = von + (nach - von) * t;
      ballOrt(x, hoehe(a, x));
      rolle((x - alt) * 0.5);
      alt = x;
      robbe.position.x = p + (z - p) * KURVE.sanft(begrenzt((t - 0.3) / 0.7, 0, 1));
      u.robbt = t > 0.3 && t < 1 ? 3 : 0;
    }, KURVE.gerade);
    u.robbt = 0;
    staub(nach, 0, 22, 2.4);
    r.klang.wumms();
    for (const q of krabben) q.u.halt = ["froh", "froh"];
    void w.lauf(0.25, (t) => (u.neige = -0.34 * t), KURVE.raus).then(() => w.lauf(0.5, (t) => (u.neige = -0.34 * (1 - t)), KURVE.sanft, 0.7));
    await huepfe(-0.25);
  }
  /** Die Robbe steht falsch, der Ball fällt neben ihr in den Sand */
  async function daneben() {
    const u = robbe.userData;
    u.miene("weit");
    staub(ball.position.x, 0, 18, 2.2);
    for (const q of krabben) q.u.halt = ["froh", "froh"];
    await huepfe(-0.2);
  }
  function jubel(robbeFroh) {
    const u = robbe.userData;
    u.miene(robbeFroh ? "froh" : "schmal");
    if (robbeFroh) void w.lauf(0.7, (t) => (u.neige = 0.34 * Math.abs(Math.sin(t * Math.PI * 2))), KURVE.gerade);
  }
  function ruhe() {
    robbe.userData.miene("wach");
    for (const k of krabben) (void richteAuf(k), (k.u.tempo = 0));
  }

  // ---------- Zeigen ----------
  function zeigeMarken({ von = null, nach = null }) {
    marker = { von, nach };
    for (const [n, x] of Object.entries(marker)) {
      marken[n].visible = x !== null;
      if (x !== null) marken[n].position.x = x;
    }
    achsenzahlen();
    netzSchild();
  }
  /** Reichweite der Krabben nach dem Schlag: weiten wie in den Regeln, orte = wo sie losliefen. null räumt sie weg */
  function zeigeZonen(weiten, orte) {
    for (const [art, z] of Object.entries(zonen)) {
      const i = krabben.findIndex((k) => k.art === art),
        an = !!weiten && i >= 0;
      z.lauf.visible = z.links.visible = z.rechts.visible = an;
      if (!an) continue;
      const c = orte[i],
        { lauf, ganz } = weiten[i],
        q = (x) => begrenzt(x, 0, 8.5);
      z.lauf.userData.setze(q(c - lauf), q(c + lauf), z.z0, z.z1);
      z.links.userData.setze(q(c - ganz), q(c - lauf), z.z0, z.z1);
      z.rechts.userData.setze(q(c + lauf), q(c + ganz), z.z0, z.z1);
      z.links.material.map.repeat.set(Math.max(0.01, q(c - lauf) - q(c - ganz)) * 2.6, 3);
      z.rechts.material.map.repeat.set(Math.max(0.01, q(c + ganz) - q(c + lauf)) * 2.6, 3);
    }
    if (weiten)
      void w.lauf(0.3, (k) => {
        for (const z of Object.values(zonen)) ((z.lauf.material.opacity = 0.55 * k),
          (z.links.material.opacity = z.rechts.material.opacity = 0.8 * k));
      });
  }
  const punkt = (x, y) => `(${zahl(x)}<span class="strich">|</span>${zahl(Math.round(y * 100) / 100)})`;
  /** Höhe am Netz und Scheitel am Bogen anschreiben */
  function zeigeMasse(b, { y0, scheitel, fehler = false, farbe = "robbe" }) {
    const steigt = b.von + b.nach > 0; // am Netz geht es noch aufwärts, der Scheitel liegt also rechts davon
    if (scheitel) {
      const drin = w.schirm([scheitel.x, scheitel.y, 0]).y > oberkante() + 30;
      schild("scheitel", "mass " + farbe, `S${drin ? "" : "&#8202;↑&#8202;"}${punkt(scheitel.x, scheitel.y)}`, scheitel.x, scheitel.y, 0, -1);
      const s = schilder.scheitel,
        eng = scheitel.x && Math.abs(scheitel.x) * w.massstab([0, 1, 0]) < s.e.offsetWidth / 2 + 6; // sonst läge es auf der Höhe am Netz
      if (eng) ((s.p = [0, scheitel.y, 0]), (s.dx = steigt ? 1 : -1));
      s.halte = true;
      lege(s);
      lot.visible = true;
      lot.scale.set(0.035, scheitel.y, 1);
      lot.position.set(scheitel.x, scheitel.y / 2, -0.004);
    }
    if (y0 !== undefined && scheitel?.x !== 0) {
      const drin = w.schirm([0, y0, 0]).y > oberkante() + 30;
      schild("netzball", "mass " + (fehler ? "fehler" : farbe), `${drin ? "" : "↑&#8202;"}${zahl(y0)}<small>m</small>`, 0, y0, steigt ? -1 : 1, -1);
      schilder.netzball.halte = true;
      lege(schilder.netzball);
    }
  }
  /** Nach dem verlorenen Satz: Alle stellen sich noch einmal auf wie vor dem letzten Schlag, dazu e, der bessere Schlag (gestrichelt) */
  async function blickZurueck(lage, e) {
    const b = e.ball,
      a = ball.position.clone();
    lot.visible = false;
    nimmSchild("scheitel", "netzball");
    zeigeZonen(null);
    spur.rest.weg();
    if (spur.robbe.ball) spur.robbe.m.material.opacity = 0.2;
    spur.krabbe.weg();
    zeigeMarken({ von: b.von, nach: b.nach });
    let alt = a.x;
    await Promise.all([
      stelleKrabben(lage.krabben),
      robbeNach(b.von, 0.6),
      w.lauf(0.6, (t) => {
        const x = a.x + (b.von - a.x) * t;
        ball.position.set(x, BALL + (a.y - BALL) * (1 - t), 0);
        rolle(x - alt);
        alt = x;
      }, KURVE.sanft),
    ]);
    spur.vorschau.zeige(b, b.von, b.nach, 0.9);
    zeigeZonen(e.weiten, lage.krabben.map((k) => k.x));
    zeigeMasse(b, { y0: e.y0, scheitel: e.scheitel });
  }
  function raeume({ krabbe = true } = {}) {
    spur.robbe.weg();
    spur.rest.weg();
    spur.vorschau.weg();
    if (krabbe) spur.krabbe.weg();
    lot.visible = false;
    nimmSchild("scheitel", "netzball");
    zeigeZonen(null);
  }

  // ---------- Antippen ----------
  /** x-Wert im Sand unter dem Zeiger, null außerhalb des Felds */
  function sandX(e) {
    const p = w.aufEbene(e, 0);
    if (!p || p.z < TIEFE.hinten - 2.2 || p.z > TIEFE.vorn + 3.4 || Math.abs(p.x) > 9.4) return null;
    return p.x;
  }
  /** Rechteck um ein Stück Sand, für den Ring der Einführung */
  function sandRahmen(x, halb = 0.5) {
    const a = w.schirm([x - halb, 0, TIEFE.hinten]),
      b = w.schirm([x + halb, 0, TIEFE.vorn + 0.75]);
    return { x: Math.min(a.x, b.x), y: a.y, b: Math.abs(b.x - a.x), h: b.y - a.y };
  }

  return {
    w,
    ball,
    sandX,
    sandRahmen,
    /** Netzhöhe, auf Wunsch gefahren */
    async stelleNetz(h, dauer = 0) {
      const a = netz.hoehe();
      if (Math.abs(a - h) < 1e-6) return neuGelegt();
      nimmSchild("netz");
      if (dauer) r.klang.rausch({ dauer, staerke: 0.06, von: 500, bis: 800 });
      await w.lauf(dauer, (k) => netz.stelle(a + (h - a) * k));
      neuGelegt();
    },
    stelleKrabben,
    /** Startaufstellung ohne Bewegung */
    stelleBall: (x) => ballOrt(x, 0),
    robbeNach,
    holeBall,
    schlagRobbe,
    schlagKrabbe,
    schmettere,
    daneben,
    jubel,
    ruhe,
    miene: (m) => robbe.userData.miene(m),
    zeigeMarken,
    zeigeZonen,
    zeigeMasse,
    blickZurueck,
    zeigeVorschau: (b) => (b ? spur.vorschau.zeige(b, b.von, b.nach, 0.85) : spur.vorschau.weg()),
    /** Wie der Ball ohne Netz weitergeflogen wäre */
    zeigeRest: (b) => spur.rest.zeige(b, 0, b.nach, 0.45),
    blass(art, deckung) {
      if (spur[art].ball) spur[art].m.material.opacity = deckung;
    },
    zeigeSpur: (art, b) => spur[art].zeige(b, b.von, b.nach),
    raeume,
    krabbeX: (i) => krabben[i]?.x,
    schirm: (x, y) => w.schirm([x, y, 0]),
    neuGelegt,
    beende: () => w.beende(),
  };
}
