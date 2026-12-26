// 3D-Bühne des Hubwerks: Schienen, Roboter, Räder, Hämmer, Fangwagen. Rechnet nur mit hoehe(), kennt keine Punkte und Ziele.
import * as THREE from "three";
import { baueWelt, KURVE } from "../../spielwerk/welt.js";
import { baueHammer, baueRoboter, baueWagen, KORB, MESSING, radForm, VOR } from "./figuren.js";
import { baueHalle, BODEN, BOGEN, LAGER, LINKS, MAST, OBEN, RECHTS, TAFEL } from "./halle.js";
import { DECKE, hoehe, schieneBei } from "./regeln.js";

const T = THREE,
  EBENE = VOR, // Ebene des Roboterbauchs: Darauf stimmen Gitter, Räder und Spur genau
  RAD_Z = -0.6,
  SPUR_Z = TAFEL + 0.035,
  PLATZ = [MAST, MAST - 0.9, MAST - 1.8, MAST - 2.7], // Warteschlange
  WAGEN_Z = 0.95,
  STIEL = 0.17, // halbe Breite des Hammers
  LEIB = 0.4, // Halbmesser des Roboters
  HEIM = 0.9; // hier steht der Fangwagen mindestens

export function baueSzene(r) {
  const w = baueWelt(r, {
    himmel: 0x3b2620,
    umgebung: 0.32,
    schatten: 13,
    oeffnung: 11,
    sonne: { farbe: 0xffe4b8, staerke: 1.9, ort: [-5, 9, 26] },
    licht: { oben: 0xfff0d8, unten: 0x7a5c48, staerke: 0.7 },
  });
  w.sonne.target.position.set(6, 2.5, 0);
  w.sonne.position.x += 6;
  const halle = baueHalle(),
    radGeo = radForm(),
    schwebe = new T.Group();
  w.szene.add(halle.immer, schwebe);
  const roboter = Array.from({ length: 4 }, (_, i) => baueRoboter(i, radGeo)),
    wagen = baueWagen();
  for (const x of roboter) w.szene.add(x.ding);
  w.szene.add(wagen.ding);
  wagen.ding.position.set(HEIM, BODEN, WAGEN_Z);

  let lage = null,
    xs = 1,
    feld = null,
    breite = 0,
    X = (t) => t * xs,
    e = [], // Einstellung je Schiene
    y = [], // gezeigte Höhe je Schiene
    uhr = 0, // Zeit der Schienen und Hämmer
    laeuft = false, // Schienen schwingen
    bahn = null, // Fahrt: { t, ende }
    warten = [],
    aktiv = null,
    korb = [],
    raeder = [],
    haemmer = [],
    spuren = [],
    luecke = null,
    gezogen = 0,
    jubelBis = -1,
    leuchten = 0,
    altX = 0;

  // ---------- Aufbau ----------
  /** Platz über dem Deckenträger, mit Hammer für das Schild mit seinem Term */
  const kopf = (f) => 0.4 + (lage.haemmer.length ? 46 / ((f.h - 46) / (OBEN + 0.4 - BODEN)) - 0.25 : 0);
  function masse() {
    const f = r.frei(),
      hoch = OBEN + kopf(f) - (BODEN - 0.12),
      am = LINKS + RECHTS;
    const neu = Math.max(0.5, Math.min(1.2, (((f.b - 12) / f.h) * hoch - am) / lage.T));
    return Math.round(neu * 50) / 50;
  }
  function richte() {
    const f = r.frei(),
      x0 = -LINKS,
      x1 = X(lage.T) + RECHTS,
      u = BODEN - 0.12,
      b = x1 - x0;
    const h = Math.max(OBEN + kopf(f) - u, Math.min(14, (b * f.h) / f.b));
    void w.zeige({ min: [x0, u, EBENE], max: [x1, u + h, EBENE], richtung: [0, 0.02, 1], rand: 0 });
    gleiche();
  }
  /** Rückt Dinge hinter der Ebene so zurecht, dass sie auf dem Bild genau an ihrer Stelle sitzen (Fluchtpunkt) */
  function gleiche() {
    const k = w.kamera.position;
    const setze = (g, z) => {
      const q = (k.z - z) / (k.z - EBENE);
      g.scale.set(q, q, 1);
      g.position.set(k.x * (1 - q), k.y * (1 - q), 0);
    };
    if (feld) setze(feld.tafel, TAFEL);
    setze(schwebe, RAD_Z);
    for (const s of spuren) setze(s.ding, SPUR_Z);
  }
  function baueFeld() {
    if (feld) w.entsorge(feld.ding);
    const px = r.frei().b / (X(lage.T) + LINKS + RECHTS),
      zahl = Math.max(0.28, Math.min(0.42, 17 / px)),
      jede = xs * px < 30 ? 2 : 1;
    feld = halle.baueFeld(lage, X, zahl, jede);
    w.szene.add(feld.ding);
    for (const x of raeder) ((x.ding.position.x = X(x.t)), x.ding.scale.setScalar(Math.min(1, 0.3 + xs))); // enge Halle, kleinere Räder
    for (const h of haemmer) h.bau.ding.position.x = X(h.t);
    spuren.forEach(zeichneSpur);
    breite = r.frei().b;
    stelle(true);
  }
  function baue(neu) {
    w.stopp();
    lage = neu;
    laeuft = false;
    bahn = null;
    uhr = 0;
    jubelBis = -1;
    for (const x of raeder) x.ding.removeFromParent();
    for (const h of haemmer) w.entsorge(h.bau.ding);
    ohneSpuren();
    ohneLuecke();
    e = lage.schienen.map((s) => ({ ...s.start }));
    y = e.map((s) => klemm(hoehe(s, 0)));
    raeder = lage.raeder.map((q) => {
      const g = new T.Group(),
        m = new T.Mesh(radGeo, MESSING),
        stift = new T.Mesh(STIFT, STAHL);
      m.castShadow = stift.castShadow = true;
      stift.position.z = -0.12;
      g.add(m, stift);
      m.rotation.z = q.nr * 0.4;
      g.position.set(0, q.h, RAD_Z);
      schwebe.add(g);
      return { ...q, ding: g, rad: m, da: true, wackel: 0 };
    });
    haemmer = lage.haemmer.map((h) => {
      const bau = baueHammer(STIEL);
      bau.ding.position.z = EBENE;
      w.szene.add(bau.ding);
      return { ...h, bau, kipp: 0 };
    });
    xs = masse();
    korb = [];
    wagen.ding.position.x = HEIM;
    roboter.forEach((x, i) => {
      w.szene.add(x.ding); // lag vielleicht noch im Wagen
      x.ding.visible = i < lage.robos;
      x.sitzt = false;
      x.ding.scale.setScalar(1);
      x.ding.rotation.set(0, 0, 0);
      x.leib.rotation.set(0, 0, 0);
      x.haltung("ruhig");
      x.last(0);
    });
    warten = roboter.slice(0, lage.robos);
    aktiv = warten.shift() ?? null;
    baueFeld();
    richte();
    ruecke(true);
    if (aktiv) (aktiv.ding.position.set(0, y[0], 0), (aktiv.sitzt = true));
  }
  const klemm = (h) => Math.max(0, Math.min(DECKE, h));
  const ruecke = (sofort) =>
    warten.forEach((x, i) => {
      if (sofort) x.ding.position.set(PLATZ[i], LAGER, 0);
      else void w.fahre(x.ding, { ort: [PLATZ[i], LAGER, 0] }, 0.6);
    });
  /** an die freie Fläche anpassen */
  function passe() {
    if (!lage) return;
    const neu = masse();
    if (Math.abs(r.frei().b - breite) > 2 || (Math.abs(neu - xs) > 0.03 && !bahn)) {
      const alt = xs;
      xs = Math.abs(r.frei().b - breite) > 2 ? neu : xs;
      if (aktiv && !bahn) aktiv.ding.position.x *= aktiv.ding.position.x > 0 ? xs / alt : 1;
      baueFeld();
      if (luecke) zeigeLuecke(luecke.t, luecke.von, luecke.bis);
    }
    richte();
  }
  r.beiMass(passe);

  /** Höhen der Schienen und Hämmer zeigen */
  function stelle(sofort) {
    e.forEach((s, i) => {
      const ziel = klemm(hoehe(s, uhr));
      y[i] = laeuft || sofort ? ziel : y[i] + (ziel - y[i]) * 0.2;
      feld.schienen[i].stelle(y[i]);
    });
    for (const m of feld.getriebe) m.rotation.z = m.userData.sinn * uhr * 0.9;
    feld.rollen.forEach((m, i) => (m.rotation.z = -y[Math.min(y.length - 1, i >> 1)] * 5.5));
    for (const h of haemmer) stelleHammer(h);
  }
  /** Der Hammer hängt oben beweglich: Streift ihn ein Roboter seitlich, der noch rechtzeitig unter ihm hindurchkommt, weicht er aus */
  function stelleHammer(h) {
    const y = hoehe(h, uhr),
      l = OBEN + 0.1 - y,
      dx = bahn && !bahn.stoss ? X(h.t) - X(bahn.t) : 9,
      ziel = Math.sign(dx) * Math.max(0, eng(y - hoehe(e[Math.max(0, schieneBei(lage, uhr))], uhr)) - Math.abs(dx));
    h.kipp += (Math.asin(Math.max(-0.5, Math.min(0.5, ziel / l))) - h.kipp) * 0.4;
    h.bau.ding.rotation.z = h.kipp;
    h.bau.ding.position.x = X(h.t) + Math.sin(h.kipp) * l;
    h.bau.stelle(y, OBEN + 0.1);
  }
  /** So weit muss der Roboter seitlich vom Hammer weg sein, dessen Unterkante um `tief` über seiner Mitte liegt */
  const eng = (tief) => (tief >= LEIB ? 0 : STIEL + (tief > 0 ? Math.sqrt(LEIB ** 2 - tief ** 2) : LEIB));
  /** Zeitpunkt, zu dem der Roboter den Hammer zum ersten Mal berührt */
  function beruehrung(h) {
    let t = Math.max(0, h.t - 1.5);
    while (t < h.t && eng(hoehe(h, t) - hoehe(e[schieneBei(lage, t)], t)) <= X(h.t) - X(t)) t += 0.02;
    return Math.min(t, h.t);
  }

  // ---------- Spur ----------
  /** Band aus der Höhe über der Zeit; bis = so weit ist es schon zu sehen. strich: nicht gefahrener Teil, gestrichelt und gleich ganz da */
  function neueSpur(einstellung, von, ende, farbe, strich = false) {
    const ding = new T.Mesh(
      new T.BufferGeometry(),
      new T.MeshBasicMaterial({ color: farbe, toneMapped: false, transparent: true, depthWrite: false }),
    );
    const s = { ding, e: einstellung, von, ende, bis: strich ? ende : von, strich };
    ding.renderOrder = 2;
    ding.frustumCulled = false;
    w.szene.add(ding);
    spuren.push(s);
    zeichneSpur(s);
    gleiche();
    return s;
  }
  function zeichneSpur(s) {
    const n = Math.max(2, Math.ceil((s.ende - s.von) / 0.05)),
      p = [],
      q = [],
      D = 0.042,
      xy = (t) => [X(t), hoehe(s.e, t)];
    for (let i = 0; i <= n; i++) {
      const t = s.von + ((s.ende - s.von) * i) / n,
        [x, h] = xy(t),
        [x1, h1] = xy(t + 0.01),
        l = Math.hypot(x1 - x, h1 - h),
        nx = (-(h1 - h) / l) * D,
        ny = ((x1 - x) / l) * D;
      p.push(x + nx, h + ny, SPUR_Z, x - nx, h - ny, SPUR_Z);
      if (i < n && !(s.strich && i % 7 > 3)) q.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
    }
    s.ding.geometry.dispose();
    s.ding.geometry = new T.BufferGeometry();
    s.ding.geometry.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    s.ding.geometry.setIndex(q);
    s.n = n;
    bisSpur(s, s.bis);
  }
  function bisSpur(s, t) {
    s.bis = Math.min(s.ende, Math.max(s.von, t));
    if (!s.strich) s.ding.geometry.setDrawRange(0, Math.round(((s.bis - s.von) / (s.ende - s.von || 1)) * s.n) * 6);
  }
  function ohneSpuren() {
    for (const s of spuren) w.entsorge(s.ding);
    spuren = [];
  }
  /** Lücke zwischen zwei Höhen zur Zeit t */
  function zeigeLuecke(t, von, bis) {
    ohneLuecke();
    const g = new T.Group(),
      l = Math.abs(bis - von),
      m = new T.Mesh(new T.BoxGeometry(0.07, l, 0.07), ROT);
    m.position.y = (von + bis) / 2;
    g.add(m);
    for (const h of [von, bis]) {
      const q = new T.Mesh(new T.BoxGeometry(0.34, 0.06, 0.07), ROT);
      q.position.y = h;
      g.add(q);
    }
    g.position.set(X(t), 0, EBENE);
    w.szene.add(g);
    luecke = { ding: g, t, von, bis };
  }
  function ohneLuecke() {
    if (luecke) w.entsorge(luecke.ding);
    luecke = null;
  }

  // ---------- jedes Bild ----------
  w.jeBild((dt, t) => {
    if (!lage) return;
    if (laeuft && !bahn) uhr += dt * TEMPO;
    if (bahn) uhr = bahn.t;
    stelle();
    if (aktiv && bahn) {
      const i = schieneBei(lage, bahn.t);
      aktiv.ding.position.set(X(bahn.t), klemm(hoehe(e[Math.max(0, i)], bahn.t)), 0);
    } else if (aktiv && aktiv.sitzt) aktiv.ding.position.y = y[0];
    const rollt = aktiv ? aktiv.ding.position.x - altX : 0;
    altX = aktiv ? aktiv.ding.position.x : 0;
    for (const x of roboter) if (x.ding.visible) x.tick(dt, t, x === aktiv ? rollt : 0);
    if (bahn) {
      const ziel = Math.max(HEIM, X(bahn.t));
      wagen.ding.position.x += (ziel - wagen.ding.position.x) * Math.min(1, dt * 9);
    }
    wagen.tick(dt);
    for (const x of raeder) {
      if (x.wackel > 0) x.wackel = Math.max(0, x.wackel - dt * 1.6);
      x.rad.rotation.z = x.nr * 0.4 + Math.sin(x.wackel * 26) * x.wackel * 0.5 + (x.tipp ? Math.sin(t * 6) * 0.25 : 0);
      const g = x.tipp ? 1.3 + Math.sin(t * 6) * 0.1 : 1;
      x.rad.scale.setScalar(x.rad.scale.x + (g - x.rad.scale.x) * 0.2);
    }
    HELL.emissiveIntensity = 0.55 + Math.sin(t * 6) * 0.35;
    gezogen += dt * (t < jubelBis ? 3 : 0.05);
    halle.zeiger.forEach((z, i) => (z.rotation.z = -gezogen * (i ? 1 / 12 : 1) - (i ? 5.2 : 1)));
    leuchten = Math.max(0, leuchten - dt * 0.6);
    const L = feld.lampe.material;
    L.color.lerpColors(AUS, AN, Math.min(1, leuchten * 2));
    L.emissive.copy(L.color);
    L.emissiveIntensity = 0.6 + leuchten;
  });

  const TEMPO = 2.1; // Sekunden der Halle je Sekunde

  /** Eine Fahrt zeigen. f: Ergebnis aus regeln.fahre. zeig: { rad(nr, wieviele), streift(nr) } */
  async function fahrt(einstellung, f, zeig) {
    e = einstellung.map((s) => ({ ...s }));
    const da = aktiv,
      stoss = f.ende.art === "hammer",
      ende = stoss ? beruehrung(lage.haemmer[f.ende.nr]) : f.ende.t,
      plan = [];
    // frühere Fahrten treten zurück, ihre nicht gefahrenen Teile verschwinden
    for (const s of spuren.filter((s) => s.strich)) w.entsorge(s.ding);
    spuren = spuren.filter((s) => !s.strich);
    for (const s of spuren) s.ding.material.opacity = 0.22;
    ohneLuecke();
    laeuft = true;
    bahn = { t: 0, stoss };
    da.sitzt = false;
    da.haltung("fahrt");
    const neu = lage.schienen.filter((s) => s.von < ende).map((s, i) => neueSpur(e[i], s.von, Math.min(s.bis, ende), feld.schienen[i].farbe));
    for (const nr of f.raeder) if (!stoss || naechster(nr) < ende) plan.push({ t: Math.min(ende, naechster(nr)), tu: () => nimm(da, nr, zeig) });
    for (const x of f.gestreift)
      if (!stoss || lage.raeder[x.nr].t < ende)
        plan.push({ t: Math.min(ende, lage.raeder[x.nr].t), tu: () => ((raeder[x.nr].wackel = 1), zeig.streift(x.nr)) });
    plan.sort((p, q) => p.t - q.t);
    let n = 0;
    da.beute = 0;
    await w.lauf(
      ende / TEMPO,
      (k) => {
        bahn.t = k * ende;
        for (const s of neu) bisSpur(s, bahn.t);
        while (n < plan.length && plan[n].t <= bahn.t + 1e-6) plan[n++].tu();
      },
      KURVE.gerade,
    );
    bahn = null;
    aktiv = null;
    if (f.ende.art === "tuer") return hinaus(da);
    return stuerzt(da, f, zeig, ende);
  }
  /** Zeitpunkt, in dem der Roboter dem Rad am nächsten ist */
  function naechster(nr) {
    const q = lage.raeder[nr],
      i = schieneBei(lage, q.t);
    let best = 9,
      wann = q.t;
    for (let t = q.t - 0.6; t <= q.t + 0.6; t += 0.05) {
      const d = Math.hypot(t - q.t, hoehe(e[i], t) - q.h);
      if (t <= lage.T && d < best - 1e-9) ((best = d), (wann = t));
    }
    return wann;
  }
  function nimm(da, nr, zeig) {
    const x = raeder[nr];
    x.ding.visible = x.da = false;
    x.von = da;
    da.last(++da.beute);
    void w.funken([X(x.t), x.h, 0.9], [0xffe08a, 0xe9b04a, 0xfff6da], { n: 9, tempo: 1.7, dauer: 0.5, groesse: 0.08, schwere: 4 });
    zeig.rad(nr, da.beute);
  }
  async function hinaus(da) {
    leuchten = 1.3;
    da.haltung("froh");
    const x0 = X(lage.T),
      gerade = 0.32,
      bogen = (Math.PI / 2) * BOGEN,
      tief = 1.35,
      l = gerade + bogen + tief;
    await w.lauf(
      l / 2.9,
      (k) => {
        const s = k * l,
          a = Math.max(0, Math.min(1, (s - gerade) / bogen)) * (Math.PI / 2),
          z = Math.max(0, s - gerade - bogen);
        da.ding.position.set(
          x0 + Math.min(s, gerade) + Math.sin(a) * BOGEN,
          da.ding.position.y + (lage.tuer - da.ding.position.y) * Math.min(1, k * 4),
          -BOGEN * (1 - Math.cos(a)) - z,
        );
        da.ding.rotation.y = a;
        da.zieheEin(Math.min(1, s / 0.75)); // mit hängenden Rädern passt er nicht durch die Tür
      },
      KURVE.gerade,
    );
    da.ding.visible = false; // steht jetzt hinter der Wand
  }
  async function stuerzt(da, f, zeig, ende) {
    const hammer = f.ende.art === "hammer",
      x0 = da.ding.position.x,
      y0 = da.ding.position.y;
    da.haltung("schreck");
    if (hammer) {
      zeig.stoss();
      void w.funken([x0, y0 + 0.45, 0.8], [0xffe08a, 0xffffff, 0xff8259], { n: 14, tempo: 2.4, dauer: 0.6, groesse: 0.09 });
      await w.lauf(0.16, (k) => da.leib.scale.set(1 + 0.25 * Math.sin(k * Math.PI), 1 - 0.4 * Math.sin(k * Math.PI), 1));
    } else {
      // rollt über das Ende hinaus und hängt einen Augenblick in der Luft
      await w.lauf(0.16, (k) => (da.ding.position.x = x0 + 0.34 * k), KURVE.raus);
      if (Math.abs(f.ende.hier - f.ende.dort) > 0) zeigeLuecke(f.ende.t, f.ende.hier, f.ende.dort);
      await w.lauf(0.3, (k) => (da.leib.rotation.z = Math.sin(k * 22) * 0.12));
    }
    lage.schienen.forEach((s, i) => s.bis > ende + 0.05 && neueSpur(e[i], Math.max(s.von, ende), s.bis, feld.schienen[i].farbe, true));
    zeig.faellt();
    const platz = [0, -0.44, 0.44][korb.length % 3],
      x1 = da.ding.position.x,
      ziel = BODEN + 0.62,
      dauer = Math.sqrt((2 * Math.max(0.4, y0 - ziel)) / 17);
    const wx = wagen.ding.position.x,
      hin = Math.max(HEIM, x1 - platz * 0.6);
    await w.lauf(
      dauer,
      (k) => {
        da.ding.position.set(x1 + (hin + platz - x1) * k, y0 + (ziel - y0) * k * k, (WAGEN_Z - VOR * 0.8) * Math.min(1, k * 1.8));
        da.leib.rotation.z = -k * 5.6;
        wagen.ding.position.x = wx + (hin - wx) * Math.min(1, k * 1.6);
        da.ding.scale.setScalar(1 - 0.2 * k);
      },
      KURVE.gerade,
    );
    // liegt im Wagen, der Kopf schaut heraus
    wagen.stoss();
    zeig.plumps();
    da.haltung("schwindel");
    korb.push(da);
    wagen.ding.attach(da.ding);
    const hoch = da.ding.position.clone(),
      w0 = da.leib.rotation.z;
    void zurueck(da);
    await w.lauf(
      0.45,
      (k) => {
        da.ding.position.set(platz, hoch.y + (KORB + 0.17 - hoch.y) * k, hoch.z);
        da.leib.rotation.z = w0 + (platz * -0.5 - 2 * Math.PI - w0) * k;
      },
      KURVE.feder,
    );
  }
  /** Die Räder eines gestürzten Roboters springen an ihre Stifte zurück */
  function zurueck(da) {
    da.last(0);
    const von = da.ding.getWorldPosition(new T.Vector3()),
      weg = raeder.filter((x) => !x.da && x.von === da);
    return Promise.all(
      weg.map((x, i) => {
        x.ding.visible = x.da = true;
        const q = x.ding.position,
          X0 = von.x,
          Y0 = von.y + 0.3;
        return w.lauf(
          0.5,
          (k) => {
            q.set(X0 + (X(x.t) - X0) * k, Y0 + (x.h - Y0) * k + Math.sin(k * Math.PI) * 0.8, RAD_Z + 1.4 * (1 - k));
            x.rad.rotation.z = k * 8;
          },
          KURVE.sanft,
          i * 0.05,
        );
      }),
    );
  }
  /** Schienen zurück in die Lage bei t = 0, der nächste Roboter klettert hinauf */
  async function naechsterDran() {
    const wx = wagen.ding.position.x;
    laeuft = false;
    uhr = 0;
    aktiv = warten.shift() ?? null;
    const da = aktiv;
    ruecke();
    void w.lauf(0.8, (k) => (wagen.ding.position.x = wx + (HEIM - wx) * k));
    if (!da) return;
    altX = da.ding.position.x;
    da.sitzt = false;
    const von = da.ding.position.clone();
    await w.lauf(0.75, (k) => da.ding.position.set(von.x + (MAST - von.x) * k, von.y + (y[0] - von.y) * k, 0));
    await w.lauf(0.3, (k) => da.ding.position.set(MAST * (1 - k), y[0], 0));
    da.sitzt = true;
  }

  return {
    w,
    baue,
    passe,
    fahrt,
    naechsterDran,
    ohneLuecke,
    /** neue Einstellung zeigen: nur die Lage bei t = 0 */
    stelle(neu) {
      e = neu.map((s) => ({ ...s }));
    },
    feiere(gross) {
      jubelBis = w.zeit() + (gross ? 6 : 1.5);
      for (const x of [...warten, aktiv]) x?.haltung("froh");
      if (gross)
        for (const k of [0.25, 0.75])
          void w.funken([X(lage.T * k), 4.5, 1], [0xffe08a, 0xff8259, 0x7cc6f2, 0xf8eed6], {
            n: 34,
            tempo: 4,
            dauer: 1.6,
            groesse: 0.13,
            schwere: 5,
          });
    },
    trist() {
      for (const x of warten) x.haltung("schreck");
    },
    tipp(nummern) {
      for (const x of raeder) {
        x.tipp = nummern.includes(x.nr);
        x.rad.material = x.tipp ? HELL : MESSING;
      }
    },
    /** Rechteck um etwas auf dem Bildschirm */
    rechteck(was, i = 0) {
      const p =
        was === "tuer"
          ? [feld.tuerX, lage.tuer]
          : was === "roboter"
            ? [aktiv?.ding.position.x ?? 0, aktiv?.ding.position.y ?? 0]
            : was === "wartend"
              ? [PLATZ[0] - 0.4, LAGER]
              : [X(lage.raeder[i].t), lage.raeder[i].h];
      const m = was === "rad" ? [0.42, 0.42] : was === "tuer" ? [0.62, 0.8] : was === "wartend" ? [0.95, 0.5] : [0.52, 0.52],
        a = w.schirm([p[0] - m[0], p[1] + m[1], EBENE]),
        b = w.schirm([p[0] + m[0], p[1] - m[1], EBENE]);
      const f = r.frei();
      return { x: a.x, y: a.y, b: Math.min(b.x, f.x + f.b - 9) - a.x, h: b.y - a.y };
    },
    /** Rechteck eines Elements, gemessen wie rechteck() */
    rahmen(el) {
      const o = r.$("bild").getBoundingClientRect(),
        q = el.getBoundingClientRect();
      return { x: q.left - o.left, y: q.top - o.top, b: q.width, h: q.height };
    },
    /** Punkt (t | h) auf dem Bildschirm */
    punkt: (t, h) => w.schirm([X(t), h, EBENE]),
    decke: () => w.schirm([0, OBEN, EBENE]).y,
    /** Nummer des Rads unter dem Finger oder -1 */
    unter(ev) {
      const q = r.$("bild").getBoundingClientRect(),
        px = ev.clientX - q.left,
        py = ev.clientY - q.top;
      let best = 30,
        nr = -1;
      for (const x of raeder) {
        if (!x.da) continue;
        const s = w.schirm([X(x.t), x.h, EBENE]),
          d = Math.hypot(s.x - px, s.y - py);
        if (d < best) ((best = d), (nr = x.nr));
      }
      return nr;
    },
    lage: () => ({ xs, y: [...y], aktiv: aktiv?.nr ?? -1, warten: warten.length, korb: korb.length }),
    roboter,
    beende: () => w.beende(),
  };
}
const STIFT = new THREE.CylinderGeometry(0.045, 0.045, 0.42, 14).rotateX(Math.PI / 2),
  HELL = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, emissive: 0xfff3c4, emissiveIntensity: 0.6 }),
  STAHL = new THREE.MeshStandardMaterial({ color: 0x59646a, roughness: 0.6 }),
  ROT = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
  AUS = new THREE.Color(0xd8533a),
  AN = new THREE.Color(0x7ed957);
