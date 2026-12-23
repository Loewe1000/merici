// 3D-Meer für Flottenradar: Wasser mit sanften Wellen in einer Wanne, Koordinatengitter in vier Quadranten, Schiffe aus
// einfachen Körpern, Feuer und Rauch bei Treffern, Fontäne daneben, versenkte Schiffe sinken schief ein.
// Schul-Koordinaten (x | y) liegen bei three (x, h, −y).
import {
  Box3, BoxGeometry, Color, ConeGeometry, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, Object3D, PlaneGeometry, RingGeometry, Shape, ShapeGeometry, SphereGeometry, TorusGeometry, Vector3,
} from "three";
import type { Pt, Schuss } from "@schule/kern/src/spiele/schiffe";
import { bogenflug, disposeObject, fontaene, funken, gitter, koerper, leeren, material, stab, text, type Buehne, type SzeneAufbau } from "@schule/luecken/src/ui/spiele3d/drei";

export interface SchiffDaten { pts: Pt[]; versenkt?: boolean; gewaehlt?: boolean; konflikt?: boolean }
export interface MeerDaten {
  meer: "eigen" | "gegner";
  g: number;
  schiffe: SchiffDaten[];
  schuesse: Schuss[];
  /** falsch angetippter Punkt beim Ablesen */
  fehltipp: Pt | null;
  /** gesuchter Punkt wird gezeigt (nach zwei Fehltipps), mit Weg vom Ursprung */
  markiert: Pt | null;
  oben: boolean;
  /** meldet die Umrechnung Bildschirm → Gitterpunkt (fürs Ziehen beim Aufstellen) */
  sucher?: (finde: (clientX: number, clientY: number) => Pt | null) => void;
}

const ORT = (x: number, y: number, h = 0) => new Vector3(x, h, -y);
const zahl = (n: number) => (n < 0 ? "−" + -n : String(n));
const FARBEN = {
  eigen: { rumpf: "#4a6785", streifen: "#2f80ed", deck: "#d5e0ea", aufbau: "#f4f7fa", dach: "#2f80ed" },
  gegner: { rumpf: "#7d3a34", streifen: "#e0453a", deck: "#e3cbb8", aufbau: "#f6ede6", dach: "#c9342b" },
};

/** Umriss eines Rumpfs von oben: rundes Heck links, spitzer Bug rechts */
function umriss(l: number, b: number) {
  const s = new Shape();
  const h = l / 2, w = b / 2;
  s.moveTo(-h + w * 0.6, -w);
  s.lineTo(h - w * 1.9, -w);
  s.quadraticCurveTo(h - w * 0.5, -w * 0.75, h, 0);
  s.quadraticCurveTo(h - w * 0.5, w * 0.75, h - w * 1.9, w);
  s.lineTo(-h + w * 0.6, w);
  s.quadraticCurveTo(-h, w, -h, w * 0.3);
  s.lineTo(-h, -w * 0.3);
  s.quadraticCurveTo(-h, -w, -h + w * 0.6, -w);
  return s;
}
function platte(l: number, b: number, dicke: number, farbe: string, y: number, fase = 0) {
  const geo = new ExtrudeGeometry(umriss(l, b), { depth: dicke, bevelEnabled: fase > 0, bevelSize: fase, bevelThickness: fase, bevelSegments: 2, curveSegments: 10 });
  geo.rotateX(-Math.PI / 2);
  return koerper(geo, farbe, [0, y, 0]);
}
const kiste = (b: number, h: number, t: number, farbe: string, x: number, y: number, z = 0) => koerper(new BoxGeometry(b, h, t), farbe, [x, y, z]);
const rohr = (r: number, h: number, farbe: string, x: number, y: number, z = 0) => koerper(new CylinderGeometry(r, r * 1.08, h, 16), farbe, [x, y, z]);

function geschuetz(x: number, y: number, richtung: 1 | -1) {
  const g = new Group();
  g.add(rohr(0.14, 0.11, "#8b99a6", x, y + 0.05));
  const lauf = rohr(0.032, 0.34, "#3c4650", x + richtung * 0.22, y + 0.09);
  lauf.rotation.z = Math.PI / 2;
  g.add(lauf);
  return g;
}

function schiffModell(s: SchiffDaten, farbe: keyof typeof FARBEN) {
  const c = FARBEN[farbe];
  const a = s.pts[0], e = s.pts[s.pts.length - 1];
  const l = Math.hypot(e[0] - a[0], e[1] - a[1]) + 0.86;
  const lang = s.pts.length > 2;
  const boot = new Group();
  boot.add(platte(l * 0.96, 0.5, 0.1, c.streifen, -0.09));
  boot.add(platte(l, 0.56, 0.13, c.rumpf, 0.02, 0.025));
  boot.add(platte(l * 0.86, 0.42, 0.035, c.deck, 0.17));
  boot.add(kiste(lang ? l * 0.26 : l * 0.28, 0.17, 0.3, c.aufbau, lang ? -l * 0.05 : -l * 0.12, 0.29));
  boot.add(kiste(lang ? l * 0.14 : l * 0.16, 0.12, 0.22, c.aufbau, lang ? -l * 0.01 : -l * 0.09, 0.43));
  boot.add(kiste(lang ? l * 0.145 : l * 0.165, 0.035, 0.228, "#1f3a52", lang ? -l * 0.01 : -l * 0.09, 0.445));
  boot.add(kiste(lang ? l * 0.16 : l * 0.18, 0.04, 0.25, c.dach, lang ? -l * 0.01 : -l * 0.09, 0.51));
  boot.add(rohr(0.07, 0.24, c.dach, lang ? -l * 0.18 : -l * 0.27, 0.42));
  boot.add(rohr(0.074, 0.05, "#2b2f36", lang ? -l * 0.18 : -l * 0.27, 0.56));
  boot.add(rohr(0.016, 0.34, "#3c4650", l * 0.07, 0.68));
  const wimpel = koerper(new BoxGeometry(0.17, 0.09, 0.015), c.dach, [l * 0.07 - 0.085, 0.8, 0]);
  boot.add(wimpel);
  boot.add(geschuetz(l * 0.24, 0.2, 1));
  if (lang) boot.add(geschuetz(-l * 0.33, 0.2, -1));
  boot.position.copy(ORT((a[0] + e[0]) / 2, (a[1] + e[1]) / 2));
  boot.rotation.order = "YXZ";
  boot.rotation.y = Math.atan2(e[1] - a[1], e[0] - a[0]);
  return { boot, laenge: l };
}

/** schief und halb unter Wasser; t von 0 (heil) bis 1 (versenkt) */
function sinke(boot: Group, t: number) {
  boot.position.y = -0.12 * t;
  boot.rotation.x = 0.26 * t;
  boot.rotation.z = -0.07 * t;
}
/** Wrack: blass und durchscheinend, so bleibt das Gitter darunter lesbar */
function wrack(boot: Group) {
  boot.traverse((k) => {
    const m = (k as Mesh).material as MeshStandardMaterial | undefined;
    if (!m?.color) return;
    m.color.lerp(new Color("#16405e"), 0.45);
    m.transparent = true;
    m.opacity = 0.62;
    k.castShadow = false;
  });
}
/** Schaumring auf dem Wasser um ein versenktes Schiff */
function schaum(boot: Group, laenge: number, laeufe: Lauf[]) {
  const aussen = umriss(laenge + 0.34, 0.9);
  aussen.holes.push(umriss(laenge + 0.14, 0.7));
  const ring = new Mesh(new ShapeGeometry(aussen, 10), new MeshBasicMaterial({ color: "#eafaff", transparent: true, opacity: 0.8, side: DoubleSide, depthWrite: false }));
  ring.rotation.order = "YXZ";
  ring.rotation.set(-Math.PI / 2, boot.rotation.y, 0);
  ring.position.set(boot.position.x, 0.03, boot.position.z);
  ring.userData.ohneEinpassen = true;
  const x = boot.position.x;
  laeufe.push((t) => { (ring.material as MeshBasicMaterial).opacity = 0.62 + 0.24 * Math.sin(t * 2.2 + x); });
  return ring;
}

type Lauf = (zeit: number) => void;

/** flaches rotes Kreuz: Treffer auf einem versenkten Schiff */
function kreuz(x: number, y: number) {
  const g = new Group();
  g.position.copy(ORT(x, y, 0.22));
  for (const w of [Math.PI / 4, -Math.PI / 4]) {
    for (const [lang, breit, farbe, h] of [[0.5, 0.15, "#ffffff", 0], [0.45, 0.085, "#e02b1f", 0.012]] as const) {
      const balken = new Mesh(new BoxGeometry(lang, 0.02, breit), new MeshBasicMaterial({ color: farbe }));
      balken.position.y = h;
      balken.rotation.y = w;
      g.add(balken);
    }
  }
  return g;
}

/** Feuer und etwas Rauch: klein genug, dass Gitterpunkt und Zahlen daneben frei bleiben */
function brand(x: number, y: number, laeufe: Lauf[]) {
  const g = new Group();
  g.position.copy(ORT(x, y));
  g.scale.setScalar(1.3);
  g.add(koerper(new CylinderGeometry(0.2, 0.22, 0.04, 20), "#5a1c10", [0, 0.17, 0]));
  ([["#e8401c", 0.14, 0.4, 0, 0], ["#ff8a1f", 0.1, 0.32, 0.08, 0.05], ["#ffd23f", 0.07, 0.24, -0.06, -0.03]] as const).forEach(([farbe, r, h, dx, dz], i) => {
    const f = new Mesh(new ConeGeometry(r, h, 10), material(farbe, { emissive: new Color(farbe), emissiveIntensity: 0.6 }));
    f.position.set(dx, 0.18 + h / 2, dz);
    g.add(f);
    laeufe.push((t) => {
      const s = 1 + 0.22 * Math.sin(t * (9 + i * 2.3) + i * 2 + x * 3);
      f.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
      f.position.y = 0.18 + (h * s) / 2;
    });
  });
  for (let i = 0; i < 2; i++) {
    const r = new Mesh(new SphereGeometry(0.06, 10, 8), material("#8a8a92", { transparent: true, depthWrite: false }));
    const setze = (p: number) => {
      r.position.set(p * 0.24, 0.45 + p * 0.8, 0);
      r.scale.setScalar(0.5 + p * 1.1);
      (r.material as MeshStandardMaterial).opacity = 0.45 * (1 - p);
    };
    setze((i + 0.5) / 2);
    g.add(r);
    laeufe.push((t) => setze((t * 0.45 + i / 2 + x * 0.17 + y * 0.11 + 10) % 1));
  }
  return g;
}

function platsch(x: number, y: number, laeufe: Lauf[]) {
  const g = new Group();
  g.position.copy(ORT(x, y, 0.07));
  const weiss = material("#ffffff", { emissive: new Color("#ffffff"), emissiveIntensity: 0.25 });
  const ring = new Mesh(new TorusGeometry(0.24, 0.035, 8, 28), weiss);
  ring.rotation.x = -Math.PI / 2;
  const punkt = new Mesh(new SphereGeometry(0.085, 14, 10), weiss);
  punkt.scale.y = 0.6;
  g.add(ring, punkt);
  laeufe.push((t) => ring.scale.setScalar(1 + 0.08 * Math.sin(t * 2.4 + x + y)));
  return g;
}

function flach(geo: RingGeometry | PlaneGeometry, farbe: string, deckung: number, ort: Vector3) {
  const m = new Mesh(geo, new MeshBasicMaterial({ color: farbe, transparent: true, opacity: deckung, side: DoubleSide, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.copy(ort);
  return m;
}

/** Wanne, Wasser, Gitter, Achsen und Bojen: ändert sich nur mit der Größe */
function meerBauen(b: Buehne, g: number, fest: Group, laeufe: Lauf[]) {
  const breite = 2 * g + 1.7;
  const wasserGeo = new PlaneGeometry(breite, breite, 36, 36);
  wasserGeo.rotateX(-Math.PI / 2);
  const wasser = new Mesh(wasserGeo, material(b.dunkel ? "#135a8c" : "#2493cf", { flatShading: true, roughness: 0.45, metalness: 0.05 }));
  wasser.receiveShadow = true;
  const lage = wasserGeo.attributes.position;
  const welle = (t: number) => {
    for (let i = 0; i < lage.count; i++) {
      const x = lage.getX(i), z = lage.getZ(i);
      const rand = Math.abs(x) > breite / 2 - 0.05 || Math.abs(z) > breite / 2 - 0.05;
      lage.setY(i, rand ? -0.06 : -0.06 + 0.032 * Math.sin(x * 2.1 + t * 1.5) + 0.026 * Math.sin(z * 2.9 + x * 0.8 + t * 2.1));
    }
    lage.needsUpdate = true;
    wasserGeo.computeVertexNormals();
  };
  welle(0);
  laeufe.push(welle);
  fest.add(wasser);
  fest.add(koerper(new BoxGeometry(breite, 0.55, breite), b.dunkel ? "#0a2c4a" : "#10517c", [0, -0.4, 0]));
  for (const s of [-1, 1]) {
    fest.add(koerper(new BoxGeometry(breite + 0.3, 0.2, 0.16), "#c9a06a", [0, -0.06, s * (breite / 2 + 0.07)]));
    fest.add(koerper(new BoxGeometry(0.16, 0.2, breite), "#c9a06a", [s * (breite / 2 + 0.07), -0.06, 0]));
  }
  fest.add(gitter([-g, g], [-g, g], { y: 0.035, farbe: "#ffffff", deckung: 0.55 }));
  const punktGeo = new CylinderGeometry(0.055, 0.055, 0.02, 10);
  const punktMat = new MeshBasicMaterial({ color: "#eaf7ff" });
  for (let x = -g; x <= g; x++) for (let y = -g; y <= g; y++) {
    const p = new Mesh(punktGeo, punktMat);
    p.position.copy(ORT(x, y, 0.04));
    fest.add(p);
  }
  const gelb = "#ffd23f";
  const achsen = new Group();
  achsen.add(stab(ORT(-g - 0.55, 0, 0.06), ORT(g + 0.5, 0, 0.06), 0.06, gelb), stab(ORT(0, -g - 0.55, 0.06), ORT(0, g + 0.5, 0.06), 0.06, gelb));
  const sx = koerper(new ConeGeometry(0.15, 0.34, 14), gelb, [g + 0.62, 0.06, 0]);
  sx.rotation.z = -Math.PI / 2;
  const sy = koerper(new ConeGeometry(0.15, 0.34, 14), gelb, [0, 0.06, -g - 0.62]);
  sy.rotation.x = -Math.PI / 2;
  achsen.add(sx, sy);
  achsen.traverse((k) => { k.castShadow = false; });
  fest.add(achsen);
  const schild = { farbe: "#ffffff", grund: "rgba(7,40,68,0.62)" };
  fest.add(text("x", ORT(g + 0.62, 0.5, 0.15), { px: 20, farbe: "#3b2a00", grund: gelb }), text("y", ORT(0.5, g + 0.62, 0.15), { px: 20, farbe: "#3b2a00", grund: gelb }));
  // flach über dem Wasser und mit Tiefenprüfung: Schussmarken liegen immer davor
  const zahlSchild = (t: string, x: number, y: number) => text(t, ORT(x, y, 0.05), { px: 13, vorn: false, ...schild });
  for (let v = -g; v <= g; v++) {
    if (v === 0) continue;
    fest.add(zahlSchild(zahl(v), v, -0.5), zahlSchild(zahl(v), -0.5, v));
  }
  fest.add(zahlSchild("0", -0.5, -0.5));
  // Bojen an den vier Ecken, mit dem Namen des Quadranten
  for (const [i, sx2, sy2] of [["I", 1, 1], ["II", -1, 1], ["III", -1, -1], ["IV", 1, -1]] as const) {
    const boje = new Group();
    boje.add(rohr(0.17, 0.16, "#e0453a", 0, 0.08), rohr(0.12, 0.14, "#ffffff", 0, 0.22), koerper(new ConeGeometry(0.12, 0.2, 16), "#e0453a", [0, 0.39, 0]));
    boje.position.copy(ORT(sx2 * (g + 0.55), sy2 * (g + 0.55)));
    fest.add(boje);
    laeufe.push((t) => { boje.position.y = 0.03 * Math.sin(t * 2 + sx2 * 2 + sy2); boje.rotation.z = 0.09 * Math.sin(t * 1.4 + sx2 + sy2 * 2); });
    fest.add(text(i, ORT(sx2 * (g + 0.55), sy2 * (g + 0.55), 0.85), { px: 14, ...schild }));
  }
}

const aufbau: SzeneAufbau<MeerDaten> = (b) => {
  const fest = new Group(), spiel = new Group();
  b.inhalt.add(fest, spiel);
  let festG = 0;
  let festLaeufe: Lauf[] = [], laeufe: Lauf[] = [];
  let zeit = 0;
  b.takt((dt) => {
    zeit += dt;
    for (const f of festLaeufe) f(zeit);
    for (const f of laeufe) f(zeit);
  });

  const kamera = (g: number, oben: boolean, weich: boolean) => {
    const r = g + 0.95;
    b.einpassen(new Box3(new Vector3(-r, -0.2, -r), new Vector3(r, 0.45, r)), { blick: oben ? [0, 1, 0.02] : [0, 1, 0.52], rand: oben ? 0.05 : 0, weich });
  };

  /** nächster Gitterpunkt unter dem Finger (knapp über dem Wasser, wo die Schiffe liegen) */
  const finde = (cx: number, cy: number): Pt | null => {
    let best: Pt | null = null, abstand = Infinity;
    for (let x = -festG; x <= festG; x++) for (let y = -festG; y <= festG; y++) {
      const s = b.aufSchirm(ORT(x, y, 0.14));
      const a = Math.hypot(s.x - cx, s.y - cy);
      if (a < abstand) { abstand = a; best = [x, y]; }
    }
    return abstand <= 48 ? best : null;
  };

  return (d, vorher) => {
    d.sucher?.(finde);
    const neuesMeer = !vorher || vorher.meer !== d.meer || vorher.g !== d.g;
    if (festG !== d.g) {
      festG = d.g;
      leeren(fest);
      festLaeufe = [];
      meerBauen(b, d.g, fest, festLaeufe);
      kamera(d.g, d.oben, false);
    }
    b.abbrechen();
    if (vorher && vorher.oben !== d.oben) kamera(d.g, d.oben, true);
    leeren(spiel);
    laeufe = [];
    const schuss = !neuesMeer && d.schuesse.length === vorher!.schuesse.length + 1 ? d.schuesse[d.schuesse.length - 1] : null;
    const flug = 800;
    const sinkende: Group[] = [];

    /** passiert erst beim Einschlag */
    const spaeter: (() => void)[] = [];
    const sofort = !schuss || b.ruhig;
    const trifftSchiff = (s: SchiffDaten) => !!schuss?.versenkt && s.pts.some((p) => p[0] === schuss.x && p[1] === schuss.y);

    d.schiffe.forEach((s, i) => {
      const { boot, laenge } = schiffModell(s, d.meer);
      spiel.add(boot);
      if (s.versenkt) {
        const saum = schaum(boot, laenge, laeufe);
        spiel.add(saum);
        if (!sofort && trifftSchiff(s)) {
          sinkende.push(boot);
          saum.visible = false;
          // das Schiff des Gegners taucht erst beim Einschlag auf
          if (d.meer === "gegner") { boot.visible = false; spaeter.push(() => { boot.visible = true; }); }
          spaeter.push(() => { saum.visible = true; });
        } else { wrack(boot); sinke(boot, 1); }
      } else {
        const x0 = boot.position.x;
        laeufe.push((t) => { boot.position.y = 0.018 * Math.sin(t * 1.8 + x0 * 2 + i); boot.rotation.x = 0.025 * Math.sin(t * 1.3 + i * 2); });
      }
      if (s.gewaehlt || s.konflikt) {
        const farbe = s.konflikt ? "#ff3b30" : "#ffd23f";
        const rahmen = platte(laenge + 0.34, 0.92, 0.02, farbe, 0.05);
        (rahmen.material as MeshStandardMaterial).transparent = true;
        (rahmen.material as MeshStandardMaterial).opacity = 0.72;
        (rahmen.material as MeshStandardMaterial).emissive.set(farbe).multiplyScalar(0.4);
        rahmen.position.x = boot.position.x;
        rahmen.position.z = boot.position.z;
        rahmen.rotation.y = boot.rotation.y;
        rahmen.userData.ohneEinpassen = true;
        spiel.add(rahmen);
      }
    });

    const marken: Object3D[] = d.schuesse.map((s) => {
      const schiff = d.schiffe.find((x) => x.versenkt && x.pts.some((p) => p[0] === s.x && p[1] === s.y));
      let m: Group;
      if (!s.treffer) m = platsch(s.x, s.y, laeufe);
      else if (!schiff) m = brand(s.x, s.y, laeufe);
      else if (!sofort && trifftSchiff(schiff)) {
        // bis zum Einschlag brennt das Schiff noch, danach Kreuze
        const feuer = brand(s.x, s.y, laeufe), k = kreuz(s.x, s.y);
        k.visible = false;
        spiel.add(k);
        spaeter.push(() => { feuer.visible = false; k.visible = true; });
        m = feuer;
      } else m = kreuz(s.x, s.y);
      spiel.add(m);
      return m;
    });

    const letzter = d.schuesse[d.schuesse.length - 1];
    let ring: Mesh | null = null;
    if (letzter) {
      ring = flach(new RingGeometry(0.36, 0.45, 32), "#ffd23f", 0.95, ORT(letzter.x, letzter.y, 0.09));
      spiel.add(ring);
      const r = ring;
      laeufe.push((t) => r.scale.setScalar(1 + 0.12 * Math.sin(t * 4)));
    }
    if (d.fehltipp) {
      const [x, y] = d.fehltipp;
      spiel.add(flach(new RingGeometry(0.22, 0.32, 24), "#ff3b30", 1, ORT(x, y, 0.1)), text("✗", ORT(x, y, 0.35), { px: 22, farbe: "#ffffff", grund: "#c62828" }));
    }
    if (d.markiert) {
      const [x, y] = d.markiert;
      // Weg vom Ursprung: erst entlang x, dann parallel zu y
      if (x) spiel.add(stab(ORT(0, 0, 0.14), ORT(x, 0, 0.14), 0.11, "#ff5ab4"));
      if (y) spiel.add(stab(ORT(x, 0, 0.14), ORT(x, y, 0.14), 0.11, "#ff5ab4"));
      const r = flach(new RingGeometry(0.3, 0.44, 32), "#ff5ab4", 1, ORT(x, y, 0.15));
      spiel.add(r);
      laeufe.push((t) => r.scale.setScalar(1 + 0.18 * Math.sin(t * 5)));
    }

    if (schuss && !b.ruhig) {
      const marke = marken[marken.length - 1];
      marke.visible = false;
      if (ring) ring.visible = false;
      const kugel = koerper(new SphereGeometry(0.19, 20, 14), "#20252b");
      kugel.userData.ohneEinpassen = true;
      spiel.add(kugel);
      // eigene Schüsse kommen von vorn, die des Gegners von hinten
      const von = ORT(0, d.meer === "gegner" ? -d.g - 1.2 : d.g + 1.2, 0.6);
      const ziel = ORT(schuss.x, schuss.y, 0.15);
      void bogenflug(b, kugel, von, ziel, { ms: flug, hoehe: 1.2 + d.g * 0.45 }).then((ok) => {
        if (!ok) return;
        spiel.remove(kugel);
        disposeObject(kugel);
        marke.visible = true;
        if (ring) ring.visible = true;
        for (const f of spaeter) f();
        if (schuss.treffer) {
          void funken(b, ORT(schuss.x, schuss.y, 0.35), { farben: ["#ffd23f", "#ff8a1f", "#e8401c"], anzahl: 90, px: 11, tempo: 3.4 });
          const blitz = koerper(new SphereGeometry(0.4, 16, 12), new MeshBasicMaterial({ color: "#ffe9a8", transparent: true, depthWrite: false }), [ziel.x, 0.3, ziel.z]);
          blitz.castShadow = false;
          spiel.add(blitz);
          void b.tween(420, (t) => {
            blitz.scale.setScalar(0.5 + t * 2.4);
            (blitz.material as MeshBasicMaterial).opacity = 0.85 * (1 - t);
          }).then((fertig) => { if (!fertig) return; spiel.remove(blitz); disposeObject(blitz); b.rendern(); });
        } else {
          void fontaene(b, ORT(schuss.x, schuss.y, 0), { farben: ["#ffffff", "#bfe8ff", "#6cc4f2"], px: 9, tempo: 3.6, anzahl: 130, ms: 1300 });
          const saeule = koerper(new CylinderGeometry(0.07, 0.24, 1, 16, 1, true), material("#e8f7ff", { transparent: true, opacity: 0.85, side: DoubleSide }), [ziel.x, 0, ziel.z]);
          spiel.add(saeule);
          void b.tween(750, (t) => {
            const h = Math.sin(Math.PI * t) * 1.5 + 0.01;
            saeule.scale.set(1, h, 1);
            saeule.position.y = h / 2;
          }, { kurve: (t) => t }).then((fertig) => { if (!fertig) return; spiel.remove(saeule); disposeObject(saeule); b.rendern(); });
        }
        for (const boot of sinkende) {
          void b.tween(1100, (t) => sinke(boot, t), { warte: 200 }).then((fertig) => { if (fertig) { wrack(boot); b.rendern(); } });
        }
      });
    }
    b.rendern();
  };
};

export default aufbau;
