// Abendgarten mit Leine, Flöhen, Fliegen und Netzen (three.js). Kennt keine Regeln: bekommt Stellen als Anteil der Leine (0 bis 1).
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";
import { baueWelt, KURVE, leinwand } from "../../spielwerk/welt.js";
import { TUCH, baueFliege, baueFloh, baueKokon, baueSpinne, laune } from "./figuren.js";
import { baueGarten } from "./garten.js";

const RAND = 1.05, // Platz neben der Leine
  FARBE = TUCH.map((t) => t.farbe);
const klemme = (x, a, b) => Math.max(a, Math.min(b, x));

export function baueSzene(r) {
  const w = baueWelt(r, {
    himmel: 0xf2c3a4,
    umgebung: 0.34,
    oeffnung: 18,
    schatten: 9,
    sonne: { farbe: 0xffd9a4, staerke: 2.7, ort: [7, 8, 12] },
    licht: { oben: 0xffe3cf, unten: 0x7d6f8e, staerke: 1.05 },
    nebel: { farbe: 0xe9b7a2, von: 1.15, bis: 2.7, relativ: true },
  });
  const { szene } = w,
    garten = baueGarten(w);
  let lang = 12, // Leine in Welteinheiten
    oben = 3,
    unten = 2.6,
    lage = null;
  const xVon = (a) => (a - 0.5) * lang;
  // Bewegungen eines Versuchs laufen auf eigener Uhr: Tippen beschleunigt auch, was schon läuft
  let zuege = [],
    eile = 1;
  const zug = (dauer, tu, kurve = KURVE.sanft, nach = 0) =>
    new Promise((fertig) => {
      if (dauer + nach <= 0) return tu(1), fertig();
      zuege.push({ t: -nach, dauer, tu, kurve, fertig });
    });
  w.jeBild((dt) => {
    for (const z of [...zuege]) {
      z.t += dt * eile;
      if (z.t < 0 || !zuege.includes(z)) continue;
      const k = Math.min(1, z.t / z.dauer);
      z.tu(k === 1 ? 1 : z.kurve(k));
      if (k < 1) continue;
      zuege = zuege.filter((q) => q !== z);
      z.fertig();
    }
  });

  // ---------- Leine ----------
  const GLIEDER = 140,
    schnurForm = new THREE.CylinderGeometry(0.045, 0.045, 1, 10, GLIEDER, true).rotateZ(Math.PI / 2),
    schnurAlt = schnurForm.attributes.position.array.slice(),
    schnur = new THREE.Mesh(schnurForm, new THREE.MeshStandardMaterial({ color: 0x6b3b2a, roughness: 0.8 }));
  schnur.castShadow = true;
  schnur.frustumCulled = false;
  szene.add(schnur);
  const stoesse = []; // { a, t, k }
  /** Auslenkung der Leine an der Stelle a */
  const welle = (a) =>
    stoesse.reduce((y, s) => y + s.k * Math.exp(-3.4 * s.t) * Math.cos(15 * s.t) * (a < s.a ? a / Math.max(0.02,
      s.a) : (1 - a) / Math.max(0.02, 1 - s.a)), 0);
  const stoss = (a, k = -0.16) => stoesse.push({ a, t: 0, k: klemme(a, 0, 1) < 0.02 || a > 0.98 ? 0 : k });
  let schwingt = false;
  function leine() {
    const p = schnurForm.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = schnurAlt[i * 3] + 0.5;
      p.array[i * 3] = xVon(a);
      p.array[i * 3 + 1] = schnurAlt[i * 3 + 1] + welle(a);
    }
    p.needsUpdate = true;
  }
  const marken = new THREE.Group();
  szene.add(marken);

  // ---------- Bögen ----------
  const boegen = [];
  /** Blau springt flacher, sonst läge bei gleicher Weite ein Bogen auf dem anderen */
  const bogenHoehe = (d, floh) =>
    Math.min(oben - 1.0, 0.75 + Math.abs(d) * lang * klemme((oben / lang) * 0.8, 0.36, 0.7)) * (floh ? 0.8 : 1);
  function bogenNetz(b) {
    const h = bogenHoehe(b.nach - b.von, b.floh),
      punkte = Array.from({ length: 33 }, (_, i) => {
        const k = i / 32;
        return new THREE.Vector3(xVon(b.von + (b.nach - b.von) * k), 0.06 + h * 4 * k * (1 - k), -0.2 - b.floh * 0.04);
      }),
      netz = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punkte), 48, 0.034, 8), b.stoff);
    if (b.netz) w.entsorge(b.netz);
    b.laenge = punkte.reduce((l, p, i) => [...l, i ? l[i - 1] + p.distanceTo(punkte[i - 1]) : 0], []);
    b.netz = netz;
    netz.renderOrder = 1;
    szene.add(netz);
  }
  function neuerBogen(floh, von, nach) {
    const b = { floh, von, nach, stoff: new THREE.MeshBasicMaterial({ color: FARBE[floh], transparent: true, toneMapped: false, fog: false,
      depthWrite: false }) };
    bogenNetz(b);
    boegen.push(b);
    return b;
  }
  /** zeigt den Bogen bis zum Anteil k der Sprungweite (die Röhre ist nach Bogenlänge geteilt) */
  const bogenTeil = (b, k) => {
    const teil = b.laenge[Math.round(k * 32)] / b.laenge[32];
    b.netz.geometry.setDrawRange(0, Math.floor(48 * teil) * 48);
  };
  function boegenWeg() {
    for (const b of boegen.splice(0)) w.entsorge(b.netz);
  }

  // ---------- Figuren ----------
  const gruppe = new THREE.Group();
  szene.add(gruppe);
  let floehe = [],
    fliegen = [],
    netze = [],
    glas = null;
  const kokon = baueKokon();
  kokon.visible = false;
  szene.add(kokon);

  const netzBild = leinwand(512, 512, (g, b) => {
    const m = b / 2;
    g.translate(m, m);
    g.lineCap = "round";
    for (const [farbe, breit] of [
      ["rgba(84,52,84,.55)", 9],
      ["#fffdf6", 4.6],
    ]) {
      g.strokeStyle = farbe;
      g.lineWidth = breit;
      const S = 10;
      const p = (i, q) => {
        const w2 = (i / S) * Math.PI * 2 + 0.2,
          l = q * (i % 2 ? 236 : 218);
        return [Math.cos(w2) * l, Math.sin(w2) * l];
      };
      for (let i = 0; i < S; i++) (g.beginPath(), g.moveTo(0, 0), g.lineTo(...p(i, 1)), g.stroke());
      for (const q of [0.24, 0.42, 0.61, 0.8, 0.96]) {
        g.beginPath();
        for (let i = 0; i <= S; i++) {
          const a = p(i % S, q),
            v = p((i + S - 1) % S, q);
          if (!i) g.moveTo(...a);
          else g.quadraticCurveTo(((a[0] + v[0]) / 2) * 0.82, ((a[1] + v[1]) / 2) * 0.82, ...a);
        }
        g.stroke();
      }
    }
  });
  const netzStoff = new THREE.MeshBasicMaterial({ map: netzBild, transparent: true, depthWrite: false, toneMapped: false, fog: false });
  function neuesNetz(a, platz) {
    const form = new THREE.PlaneGeometry(1.5, 1.5, 14, 14),
      m = new THREE.Mesh(form, netzStoff),
      sp = baueSpinne(),
      n = { a, netz: m, spinne: sp, alt: form.attributes.position.array.slice(), sack: 0, x: 0, gross: klemme(platz / 0.75, 0.62, 1), y: 0,
        reibt: 0 };
    m.renderOrder = 2;
    sp.scale.setScalar(0.72 * n.gross);
    gruppe.add(m, sp);
    return n;
  }
  function ziehe(n) {
    const p = n.netz.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = n.alt[i * 3],
        y = n.alt[i * 3 + 1];
      p.array[i * 3 + 1] = y - n.sack * Math.exp(-(x * x + y * y) * 5);
    }
    p.needsUpdate = true;
  }

  /** Einmachglas für die versteckten Fliegen, hängt an einer Schnur */
  function neuesGlas() {
    const g = new THREE.Group(),
      b = new Bau(),
      haut = new THREE.Mesh(
        new THREE.LatheGeometry([[0, -0.8], [0.62, -0.8], [0.72, -0.68], [0.74, 0.35], [0.58, 0.62], [0.56,
          0.82]].map((p) => new THREE.Vector2(...p)), 36),
        new THREE.MeshPhysicalMaterial({ color: 0xdff2f0, transparent: true, opacity: 0.3, roughness: 0.08, side: THREE.DoubleSide,
          depthWrite: false }),
      );
    b.ring(0.57, 0.045, 0xb8863b, { p: [0, 0.8, 0], r: [Math.PI / 2, 0, 0], n: 30 });
    b.stange([0, 1.02, 0], [0, 12, 0], 0.025, 0x6b3b2a);
    b.stange([-0.57, 0.8, 0], [0, 1.25, 0], 0.022, 0x6b3b2a);
    b.stange([0.57, 0.8, 0], [0, 1.25, 0], 0.022, 0x6b3b2a);
    const d = new Bau();
    d.rolle(0.6, 0.6, 0.12, 0xc9563d, { n: 32 });
    d.kugel(0.09, 0xf0d9a8, { p: [0, 0.1, 0] });
    const deckel = d.netz();
    deckel.position.y = 0.9;
    haut.renderOrder = 4;
    const schimmer = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true,
      opacity: 0.55, depthWrite: false }));
    schimmer.position.set(-0.45, -0.05, 0.62);
    schimmer.renderOrder = 5;
    g.add(haut, b.netz(), deckel, schimmer);
    g.userData = { deckel };
    gruppe.add(g);
    return g;
  }
  let gezogen = 0; // leer nach oben gezogen
  const glasOrt = () => [0, Math.min(oben - 1.1, 3.2) + gezogen * (oben + 2), -0.6];

  /** Platz eines wartenden Flohs auf der Plattform am Ende `seite` (0 links, 1 rechts), vorn oder hinten */
  const wartet = (seite, hinten) => ({ x: xVon(seite) + (seite ? 1 : -1) * (hinten ? 0.42 : 0.0), y: hinten ? 0.24 : 0, z: hinten ? -0.55 : 0.12 });
  /** Platz nach dem Lauf: hinter der letzten Fliege, Rot auf der Stufe */
  const angekommen = (i, seite) => ({ x: xVon(seite) + (seite ? 1 : -1) * (i ? 0.28 : 0.6), y: i ? 0 : 0.24, z: i ? -0.45 : -1.0 });
  const setze = (f, p) => Object.assign(f, p);

  function neu(l) {
    lage = l;
    zuege = [];
    schlaf.visible = false;
    boegenWeg();
    schilder.opacity = "";
    gezogen = 0;
    stoesse.length = 0;
    leine();
    for (const k of [...gruppe.children]) {
      gruppe.remove(k);
      if (!k.userData.fluegel) w.entsorge(k); // Flügel teilen ein Material
    }
    kokon.visible = false;
    const alle = [...l.fliegen, ...l.spinnen].sort((a, b) => a - b),
      platz = (a) => Math.min(9, ...alle.filter((x) => x !== a).map((x) => Math.abs(x - a) * lang));
    netze = l.spinnen.map((a) => neuesNetz(a, platz(a)));
    fliegen = l.fliegen.map((a, i) => {
      const g = baueFliege();
      gruppe.add(g);
      return { g, a, x: 0, y: 0, z: 0, takt: i * 1.7, da: true, imGlas: l.versteckt, sitzt: !l.versteckt, gross: klemme(platz(a) / 0.62,
        0.78, 1.12) };
    });
    glas = l.versteckt ? neuesGlas() : null;
    floehe = l.floehe.map((von, i) => {
      const g = baueFloh(i),
        seite = von === "links" ? 0 : 1,
        huelle = new THREE.Group(), // flacht an der Scheibe zur Kamera hin ab
        f = { g, huelle, i, seite, blick: seite ? -1 : 1, stelle: seite, x: 0, y: 0, z: 0, quer: 1, hoch: 1, kipp: 0, dreh: 0, dick: 1,
          blinzel: 1 + i, frei: false };
      huelle.add(g);
      gruppe.add(huelle);
      setze(f, wartet(seite, heim(i, l)));
      laune(g, "wach");
      return f;
    });
    marken.clear();
    const m = new Bau();
    for (let i = 1; i < l.ende; i++) m.rolle(0.085, 0.085, 0.12, 0xf3d9a4, { p: [xVon(i / l.ende), 0, 0], r: [0, 0, Math.PI / 2], n: 14 });
    if (m.teile.length) marken.add(m.netz());
    stelleAuf();
  }
  /** wartet der Floh hinten auf der Plattform? */
  const heim = (i, l = lage) => i === 1 && l.floehe[0] === l.floehe[1];

  /** kommt nach einem Versuch von oben zurück auf seine Plattform. Läuft das schon, gilt derselbe Weg */
  function flohHeim(f, dauer = 0.5, miene = "wach") {
    if (f.kommt) return f.kommt;
    const ort = () => wartet(f.seite, heim(f.i)),
      fern = !f.g.visible || Math.abs(f.x - ort().x) > 0.1;
    f.g.visible = true;
    f.stelle = f.seite;
    f.dick = 1;
    f.kipp = f.dreh = 0;
    f.quer = f.hoch = 1;
    f.platt = 0;
    f.frei = false;
    f.geht = false;
    f.kehrt = 1;
    f.muede = false;
    laune(f.g, miene);
    streck(f, false);
    if (!fern) return Promise.resolve();
    f.frei = true; // solange er fällt, setzt ihn eine neue Größe nicht um
    f.kommt = zug(
      dauer,
      (k) => {
        const z = ort();
        f.x = z.x;
        f.z = z.z;
        f.y = z.y + (1 - k) * (oben + 1);
      },
      KURVE.rein,
    ).then(() => {
      f.frei = false;
      f.kommt = null;
      return plumps(f);
    });
    return f.kommt;
  }
  const plumps = (f, wie = 0.3) =>
    zug(0.22, (k) => {
      const s = Math.sin(k * Math.PI) * wie;
      f.hoch = 1 - s;
      f.quer = 1 + s * 0.6;
    });
  const streck = (f, an) => {
    f.g.userData.gestreckt.visible = an;
    f.g.userData.geduckt.visible = !an;
  };

  /** Ein Sprung von a nach b (Anteile der Leine) mit Bogen */
  async function springe(i, a, b, dauer = 0.42) {
    const f = floehe[i],
      bogen = neuerBogen(i, a, b),
      h = bogenHoehe(b - a, i),
      ab = { x: f.x, y: f.y, z: f.z };
    f.frei = true;
    bogenTeil(bogen, 0);
    laune(f.g, "wach");
    await zug(dauer * 0.24, (k) => {
      f.hoch = 1 - 0.34 * k;
      f.quer = 1 + 0.2 * k;
      f.x = ab.x + (xVon(a) - ab.x) * k;
      f.y = ab.y + (welle(a) - ab.y) * k;
      f.z = ab.z + (0.12 - ab.z) * k;
    });
    streck(f, true);
    if (a > 0.01 && a < 0.99) stoss(a, -0.1);
    r.klang.ton(300 + i * 80, { dauer: 0.16, staerke: 0.09, bis: 560 + i * 120, art: "triangle" });
    await zug(
      dauer * 0.76,
      (k) => {
        f.x = xVon(a + (b - a) * k);
        f.y = h * 4 * k * (1 - k);
        f.kipp = (0.5 - k) * 1.1;
        f.hoch = 1.12 - 0.12 * k;
        f.quer = 0.94;
        bogenTeil(bogen, k);
      },
      KURVE.gerade,
    );
    bogenTeil(bogen, 1);
    f.stelle = b;
    f.kipp = 0;
    streck(f, false);
    stoss(b);
    void plumps(f);
  }
  /** Fliege gefressen: Funken, der Bauch wird runder */
  function friss(i, k) {
    const f = floehe[i],
      z = fliegen[k];
    z.da = false;
    z.g.visible = false;
    laune(f.g, "froh");
    f.dick = Math.min(1.42, f.dick + 0.13);
    void w.funken([xVon(z.a), 0.45, 0.2], [0xffe08a, 0xffffff, FARBE[i], 0x8fd0c4], { n: 20, tempo: 2.6, dauer: 0.7, groesse: 0.11 });
  }
  /** Der Floh läuft über die Leine zur Plattform am anderen Ende */
  async function laufHeim(i) {
    const f = floehe[i],
      von = { a: f.x / lang, y: f.y, z: f.z },
      ort = () => angekommen(i, 1 - f.seite),
      dauer = klemme(Math.abs(ort().x - f.x) * 0.09, 0.22, 0.7);
    f.frei = false;
    f.geht = true;
    await zug(dauer, (k) => {
      const p = ort();
      f.x = von.a * lang + (p.x - von.a * lang) * k;
      f.z = von.z + (p.z - von.z) * k;
      const a = klemme(f.x / lang + 0.5, 0, 1);
      f.y = Math.abs(Math.sin(k * Math.PI * Math.max(2, Math.round(dauer * 12)))) * 0.12 + k * k * p.y + (a > 0 && a < 1 ? welle(a) : 0);
    });
    f.geht = false;
    f.kehrt = -1; // schaut zurück auf die Leine
  }
  // drei „z“ steigen über dem Floh auf, der seine Sprünge verbraucht hat
  const schlaf = new THREE.Group(),
    zBild = leinwand(96, 96, (g, b, h) => {
      g.font = "700 84px Jost, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.lineJoin = "round";
      g.lineWidth = 12;
      g.strokeStyle = "#fff7e8";
      g.strokeText("z", b / 2, h / 2);
      g.fillStyle = "#4d335f";
      g.fillText("z", b / 2, h / 2);
    });
  for (let i = 0; i < 3; i++) schlaf.add(new THREE.Sprite(new THREE.SpriteMaterial({ map: zBild, transparent: true, depthWrite: false,
    toneMapped: false, fog: false })));
  schlaf.visible = false;
  szene.add(schlaf);
  function erschoepft(i) {
    const f = floehe[i];
    laune(f.g, "zu");
    f.muede = true;
    return zug(0.3, (k) => {
      f.hoch = 1 - 0.2 * k;
      f.quer = 1 + 0.06 * k;
    });
  }
  const schaut = (i, name) => laune(floehe[i].g, name);

  const schilder = r.$("schilder").style;
  schilder.transition = "opacity 0.15s";
  /** Punkt dicht vor der Kamera, auf den ein Weltpunkt fällt */
  const vorKamera = (p, teil) => w.kamera.position.clone().lerp(new THREE.Vector3(...p), teil);
  /** Dauer der Abschnitte beim Festkleben: beim ersten Mal ausführlich, danach zusammen höchstens 1,5 s */
  const LANG = { haengt: 0.95, zappelt: 0.45, wickelt: 0.65, ruckt: 0.45, faellt: 0.85, zieht: 0.5, klatscht: 0.45, rutscht: 0.75 },
    KURZ = { haengt: 0.45, zappelt: 0, wickelt: 0.4, ruckt: 0, faellt: 0.55, zieht: 0.3, klatscht: 0.2, rutscht: 0.3 };
  /** Festkleben. art 0: eingesponnen, 1: an die Scheibe geschleudert */
  async function klebe(i, k, art, kurz) {
    const f = floehe[i],
      n = netze[k],
      x = () => xVon(n.a), // das iPad kann sich mittendrin drehen
      T = kurz ? KURZ : LANG,
      // die Spinne macht einen Satz zur Mitte hin
      zurSeite = n.a > 0.5 ? -1 : 1,
      /** dreht den Floh um seinen Bauch statt um die Füße, damit er mitten im Netz hängt */
      haenge = (kipp) => {
        const a = kipp * f.blick;
        f.kipp = kipp;
        f.x = x() + Math.sin(a) * 0.5;
        f.y = 0.5 * n.gross - n.sack * 0.9 - Math.cos(a) * 0.5;
      };
    f.frei = true;
    laune(f.g, "schreck");
    r.klang.ton(180, { dauer: 0.5, staerke: 0.2, bis: 90, art: "sawtooth" });
    r.klang.rausch({ dauer: 0.25, staerke: 0.12, von: 700, bis: 300 });
    void zug(0.25, (q) => {
      n.y = 0.62 * q + 0.5 * Math.sin(q * Math.PI);
      n.x = 0.72 * q * zurSeite;
    }, KURVE.raus);
    await zug(
      T.haengt,
      (q) => {
        n.sack = 0.42 * Math.exp(-2.6 * q) * Math.cos(q * 17) + 0.1 * q;
        f.dreh = Math.sin(q * 26) * 0.5 * (1 - q * 0.6);
        haenge(-2.5 * KURVE.raus(Math.min(1, q * 1.6)));
      },
      KURVE.gerade,
    );
    n.reibt = 1;
    await zug(T.zappelt, (q) => {
      haenge(-2.5);
      f.dreh = Math.sin(q * 40) * 0.12;
    }, KURVE.gerade);
    if (art === 0) {
      void zug(T.wickelt, (q) => (n.x = zurSeite * 0.72 * Math.cos(q * Math.PI * 4)), KURVE.gerade);
      kokon.visible = true;
      r.klang.rausch({ dauer: T.wickelt, staerke: 0.12, von: 500, bis: 1800 });
      await zug(T.wickelt, (q) => {
        f.dreh = q * 22;
        haenge(-2.5 * (1 - q));
        f.quer = f.hoch = Math.max(0.01, 1 - q * 1.1);
        kokon.position.set(x(), 0.02 - n.sack * 0.6, 0.15);
        kokon.rotation.set(0, -0.35 + (1 - q) * 14, 0);
        kokon.scale.setScalar(Math.max(0.01, 1.02 * KURVE.raus(q)));
      });
      f.g.visible = false;
      await zug(T.ruckt, (q) => {
        kokon.position.x = x();
        kokon.rotation.z = Math.sin(q * 25) * 0.14 * (1 - q);
        n.sack = 0.1 + 0.05 * Math.sin(q * 25);
      }, KURVE.gerade);
      const weit = (n.a > 0.5 ? -1 : 1) * 0.9;
      r.klang.ton(420, { dauer: T.faellt * 0.6, staerke: 0.1, bis: 120 });
      await zug(T.faellt, (q) => {
        const y = q < 0.55 ? -((q / 0.55) ** 2) * unten * 0.95 : -unten * 0.95 + 0.5 * Math.sin(((q - 0.55) / 0.45) * Math.PI);
        kokon.position.set(x() + weit * q, 0.02 + y, 0.15 + q * 0.7);
        kokon.rotation.z = -weit * q * 5;
        n.sack = 0.12 * Math.exp(-4 * q) * Math.cos(q * 20);
      }, KURVE.gerade);
      r.klang.klack();
      void zug(0.35, (q) => {
        kokon.position.y = 0.02 - unten * 0.95 - q * 1.6;
        if (q === 1) kokon.visible = false;
      }, KURVE.rein);
    } else {
      await zug(T.zieht, (q) => {
        n.sack = 0.1 + 0.62 * q + Math.sin(q * 60) * 0.02;
        haenge(-2.5 + 2.5 * q);
        f.dreh = -0.55 * q * f.blick;
      });
      r.klang.wusch();
      const ziel = () => vorKamera([klemme(x(), -lang * 0.3, lang * 0.3), (oben - unten) * 0.5 - 1.75, 0], 0.3),
        y0 = f.y,
        z0 = f.z,
        x0 = f.x - x();
      void zug(0.6, (q) => (n.sack = 0.72 * Math.exp(-5 * q) * Math.cos(q * 26) * (1 - q)), KURVE.gerade);
      await zug(0.24, (q) => {
        const p = new THREE.Vector3(x() + x0, y0, z0).lerp(ziel(), q);
        Object.assign(f, { x: p.x, y: p.y, z: p.z });
        f.dreh = -0.55 * f.blick + q * 6.28;
      }, KURVE.gerade);
      f.dreh = -0.5 * f.blick;
      f.platt = 0.2;
      schilder.opacity = 0.12;
      r.klang.wumms();
      const klebtDort = (tief) => {
        const p = ziel();
        Object.assign(f, { x: p.x, y: p.y - tief * (unten + oben) * 0.24, z: p.z });
      };
      await zug(T.klatscht, (q) => {
        const s = Math.exp(-5 * q) * Math.cos(q * 22);
        klebtDort(0);
        f.quer = 1.22 + 0.22 * s;
        f.hoch = 1.08 - 0.25 * s;
        f.kipp = 0.12;
      }, KURVE.gerade);
      laune(f.g, "schnute");
      r.klang.ton(900, { dauer: T.rutscht, staerke: 0.05, bis: 420, art: "triangle" });
      await zug(T.rutscht, (q) => {
        klebtDort(q * q);
        f.kipp = 0.12 - q * 0.5;
      }, KURVE.gerade);
      f.g.visible = false;
      f.platt = 0;
      schilder.opacity = "";
    }
    n.reibt = 0;
    void zug(0.3, (q) => {
      n.y = 0.62 * (1 - q);
      n.x = 0.72 * zurSeite * (1 - q);
      n.sack = 0;
    });
  }

  /** Fliegen fliegen auf ihre Plätze (aus dem Glas), beim zweiten Mal schneller */
  async function raus(schnell) {
    if (!glas) return;
    const d = glas.userData.deckel,
      T = schnell ? 0.6 : 1;
    r.klang.klack();
    void w.fahre(d, { ort: [0.9, 1.5, 0.2], dreh: [0, 0, -1.3] }, 0.3 * T, KURVE.raus);
    r.klang.rausch({ dauer: 0.9 * T, staerke: 0.06, von: 260, bis: 420, guete: 6 });
    await Promise.all(
      fliegen.map((z, i) => {
        let v = null;
        return zug(0.75 * T, (k) => {
          v ??= { x: z.x, y: z.y, z: z.z };
          z.imGlas = false;
          z.x = v.x + (xVon(z.a) - v.x) * k;
          z.y = v.y * (1 - k) + Math.sin(k * Math.PI) * 0.9 * (i % 2 ? 1 : 0.5);
          z.z = v.z * (1 - k) + 0.05 * k;
        }, KURVE.sanft, (0.12 + i * 0.07) * T).then(() => ((z.sitzt = true), stoss(z.a, -0.04)));
      }),
    );
    void zug(0.45, (k) => (gezogen = k), KURVE.rein);
  }
  /** Nach einem Versuch: gefressene Fliegen kommen wieder, versteckte zurück ins Glas. Endet, wenn alle sitzen */
  let kehrt = Promise.resolve();
  function fliegenZurueck() {
    const wege = fliegen.map((z, i) => {
      const war = z.da;
      z.da = true;
      z.g.visible = true;
      if (glas) {
        z.sitzt = false;
        const v = war ? { x: z.x, y: z.y, z: z.z } : { x: (i - 2) * 0.7, y: oben + 1, z: 0 };
        return zug(0.4, (k) => {
          const o = [0, glasOrt()[1] - gezogen * (oben + 2), -0.6];
          z.x = v.x + (o[0] - v.x) * k;
          z.y = v.y + (o[1] - v.y) * k;
          z.z = v.z + (o[2] - v.z) * k;
          if (k === 1) z.imGlas = true;
        });
      }
      if (war) return null;
      z.sitzt = false;
      return zug(0.4, (k) => {
        z.x = xVon(z.a);
        z.y = (1 - k) * (oben + 0.6);
        z.z = 0.05;
        if (k === 1) z.sitzt = true;
      }, KURVE.raus, i * 0.03);
    });
    if (glas) {
      const d = glas.userData.deckel,
        ab = { p: d.position.toArray(), r: d.rotation.z };
      wege.push(zug(0.35, (k) => (gezogen = Math.min(gezogen, 1 - k)), KURVE.raus));
      wege.push(zug(0.2, (k) => {
        d.position.set(ab.p[0] * (1 - k), ab.p[1] + (0.9 - ab.p[1]) * k, ab.p[2] * (1 - k));
        d.rotation.z = ab.r * (1 - k);
      }, KURVE.sanft, 0.3));
    }
    kehrt = Promise.all(wege);
  }

  async function feiere() {
    r.klang.jubel();
    for (const f of floehe) {
      laune(f.g, "froh");
      const y0 = f.y;
      void w.lauf(1.5, (k) => {
        const h = Math.abs(Math.sin(k * Math.PI * 3 + f.i));
        f.y = y0 + h * 0.75 * (1 - k * 0.5);
        f.hoch = 0.9 + h * 0.15;
        if (k === 1) Object.assign(f, { y: y0, hoch: 1 });
      }, KURVE.gerade);
    }
    garten.leuchte(1);
    for (const x of [-0.32, 0, 0.32])
      void w.funken([x * lang, oben * 0.45, 0.3], [0xc93a2b, 0x2c68b8, 0xffd36b, 0xfff6e0, 0x7fb069], { n: 26, tempo: 3.6, dauer: 1.5,
        groesse: 0.15, schwere: 5 });
    await w.warte(1.1);
  }

  // ---------- jedes Bild ----------
  w.jeBild((dt, t) => {
    for (const s of stoesse) s.t += dt;
    while (stoesse.length && stoesse[0].t > 1.6) stoesse.shift();
    if (stoesse.length || schwingt) leine();
    schwingt = stoesse.length > 0;
    const o = glas && glasOrt();
    if (glas) glas.position.set(...o);
    for (const z of fliegen) {
      if (!z.da) continue;
      if (z.imGlas) {
        const q = t * 1.6 + z.takt;
        z.x = o[0] + Math.sin(q * 1.3) * 0.38;
        z.y = o[1] - 0.42 + Math.sin(q * 1.9 + z.takt) * 0.3;
        z.z = o[2] + Math.cos(q * 1.1) * 0.25;
      } else if (z.sitzt) {
        z.x = xVon(z.a);
        z.y = 0.035 + welle(z.a);
        z.z = 0.05;
      }
      const flug = !z.sitzt,
        zuck = Math.sin(t * 0.7 + z.takt) > 0.93;
      z.g.position.set(z.x, z.y, z.z);
      z.g.scale.setScalar(z.gross * (z.imGlas ? 0.72 : 1));
      z.g.rotation.y = z.sitzt ? Math.sin(t * 0.5 + z.takt) * 0.22 : Math.sin(t * 3 + z.takt) * 0.6;
      for (const fl of z.g.userData.fluegel) fl.rotation.x = 0.75 + (flug ? Math.sin(t * 60) * 0.6 : zuck ? Math.sin(t * 45) * 0.25 : 0);
    }
    for (const n of netze) {
      const x = xVon(n.a),
        y = welle(n.a);
      n.netz.position.set(x, 0.42 * n.gross + y, -0.08);
      n.netz.scale.setScalar(n.gross);
      ziehe(n);
      n.spinne.position.set(x + n.x, 0.12 + y + n.y + Math.sin(t * 1.3 + x) * 0.012, 0.05 + n.y * 0.5);
      n.spinne.rotation.y = Math.sin(t * 0.6 + x) * 0.18;
      for (const b of n.spinne.userData.beine) {
        const { v, i } = b.userData;
        b.rotation.z = Math.sin(t * 1.4 + i + v) * 0.05 + (i === 0 ? v * (0.5 + 0.35 * Math.sin(t * 22 + v)) * n.reibt : 0);
      }
    }
    const schlaeft = floehe.find((f) => f.muede);
    schlaf.visible = !!schlaeft;
    if (schlaeft)
      schlaf.children.forEach((z, i) => {
        const q = (t * 0.45 + i / 3) % 1;
        z.position.set(schlaeft.x + (0.35 + q * 0.5) * schlaeft.blick, schlaeft.y + 1.05 + q * 1.1, 0.3);
        z.scale.setScalar(0.24 + q * 0.26);
        z.material.opacity = Math.min(1, q * 6, (1 - q) * 3);
      });
    for (const f of floehe) {
      const { g } = f,
        seh = f.blick * (f.kehrt ?? 1),
        ruht = !f.frei && !f.geht,
        atmet = ruht ? Math.sin(t * 2.4 + f.i * 2) * 0.018 : 0;
      f.huelle.position.set(f.x, f.y, f.z);
      f.huelle.scale.z = f.platt || 1;
      g.scale.set(f.quer * seh * f.g.userData.mass, f.hoch * (1 + atmet) * f.g.userData.mass, f.quer * f.g.userData.mass);
      g.rotation.set(0, -0.38 * seh + f.dreh, f.kipp * seh);
      g.userData.leib.scale.set(1 + (f.dick - 1) * 0.55, f.dick, f.dick);
      g.userData.leib.position.y = (f.dick - 1) * -0.06;
      g.userData.zipfel.forEach((z, i) => (z.rotation.z = -0.35 + i * 0.3 + Math.sin(t * (f.frei ? 14 : 2.2) + i) * (f.frei ? 0.22 : 0.07)));
      if (ruht && g.userData.laune !== "froh" && g.userData.laune !== "schnute") {
        const zu = (t + f.blinzel * 1.7) % 3.4 < 0.13;
        laune(g, zu ? "zu" : "wach");
      }
    }
  });

  // ---------- Bildausschnitt ----------
  let platzUnten = 150;
  function stelleAuf() {
    const f = r.frei();
    if (!f.b || !f.h || !lage) return;
    const alt = lang;
    lang = klemme((f.b / f.h) * 5.6, 6.6, 12);
    const px = f.b / (lang + 2 * RAND);
    unten = (platzUnten + 10) / px;
    oben = f.h / px - unten;
    if (oben < 3.1) {
      oben = 3.1; // die Kamera geht weiter weg, die Schilder brauchen dieselben Pixel
      unten = 3.1 / (1 - Math.min(0.7, (platzUnten + 10) / f.h)) - 3.1;
    }
    else if (oben > unten * 2.3) {
      const zuviel = oben - unten * 2.3;
      unten += zuviel * 0.42;
      oben -= zuviel * 0.42;
    }
    for (const fl of floehe) {
      fl.g.userData.mass = klemme(0.98 + (12 - lang) * -0.004, 0.9, 1);
      if (alt !== lang) fl.x *= lang / alt;
    }
    leine();
    if (marken.children[0] && alt !== lang) {
      marken.clear();
      const m = new Bau();
      for (let i = 1; i < lage.ende; i++) m.rolle(0.085, 0.085, 0.12, 0xf3d9a4, { p: [xVon(i / lage.ende), 0, 0], r: [0, 0, Math.PI / 2], n: 14 });
      if (m.teile.length) marken.add(m.netz());
    }
    for (const q of floehe) if (!q.frei && !q.geht) setze(q, q.kehrt === -1 ? angekommen(q.i, 1 - q.seite) : wartet(q.seite, heim(q.i)));
    boegen.forEach(bogenNetz);
    garten.stelle(lang, oben, unten);
    void w.zeige({ min: [-lang / 2 - RAND, -unten, 0], max: [lang / 2 + RAND, oben, 0], richtung: [0, 0.07, 1], rand: 0 });
  }
  r.beiMass(stelleAuf);

  return {
    w,
    neu,
    springe,
    friss,
    klebe,
    laufHeim,
    erschoepft,
    schaut,
    raus,
    fliegenZurueck,
    feiere,
    boegenWeg,
    /** Bögen des letzten Versuchs blass machen */
    boegenBlass(deckung = 0.34) {
      for (const b of boegen) b.stoff.opacity = deckung;
    },
    /** Vorschau des ersten Sprungs (nur im ersten Level), null räumt sie weg */
    vorschau(i, a, b) {
      boegenWeg();
      if (a === null) return;
      neuerBogen(i, a, b).stoff.opacity = 0.4;
    },
    /** alle zurück an den Start, Flöhe und Fliegen */
    heim: (dauer) => Promise.all([kehrt, ...floehe.map((f) => flohHeim(f, dauer))]),
    /** ein Floh, der im Netz war, fällt zurück auf seine Plattform */
    zurueck: (i) => void flohHeim(floehe[i], 0.45, "schnute"),
    /** Tempo des laufenden Versuchs */
    eile: (x) => (eile = x),
    pause: (dauer) => zug(dauer, () => {}),
    /** Pixelort über oder unter der Stelle a */
    schirm: (a, y = 0) => w.schirm([xVon(a), y, 0]),
    welle,
    schwingt: () => schwingt,
    /** so viele Pixel braucht die Beschriftung unter der Leine */
    platzUnten(px) {
      if (Math.abs(px - platzUnten) < 2) return;
      platzUnten = px;
      stelleAuf();
    },
    glas: () => (glas ? w.schirm(glasOrt()) : null),
    leuchte: (x) => garten.leuchte(x),
    floehe: () => floehe,
    fliegen: () => fliegen,
  };
}
