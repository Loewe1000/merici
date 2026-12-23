// 3D-Darstellung der Faltwerkstatt: Werkbank, Netz aus dünnen Platten, Falten um die Faltkanten.
// Die Kamera fährt beim Falten mit (immer eng um die Figur). Geht der Körper nicht zu, kippt er so, dass man in das Loch
// (rot gestrichelt) hineinsieht; doppelte Flächen sind violett gestreift und nach außen abgehoben.
import {
  Box3, CanvasTexture, ExtrudeGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, Quaternion, RepeatWrapping, Shape, Sprite, SRGBColorSpace, Vector3,
} from "three";
import { boden, disposeObject, funken, koerper, kugel, leeren, linie, material, stab, text, zylinder, type SzeneAufbau } from "@schule/luecken/src/ui/spiele3d/drei";
import { falte, mitte, netzEcken, punkt3, randKanten, raumEcken, type Flaeche, type Netz, type P2, type P3 } from "../../faltwerkstatt";
import { BLAU, FARBEN, GRUEN, marken, ROT, type Ansichtsdaten, type Marken } from "./marken";

const DICKE = 0.05;
/** so weit stehen doppelte Flächen nach außen ab */
const HEBEN = 0.34;
const SCHILD = 0.2;
const FLACH: [number, number, number] = [0, 1, 0.42];
const RAUM: [number, number, number] = [0.75, 0.85, 1];
/** dorthin zeigt das Loch nach dem Kippen: schräg nach oben zur Kamera */
const LOCH_ZIEL = new Vector3(0.3, 0.8, 0.52).normalize();

/** Blickrichtung auf den gefalteten Körper: bei Ecken und Kanten von der Seite, auf der die markierte Stelle liegt */
function raumBlick(d: Ansichtsdaten): [number, number, number] {
  const a = d.aufgabe;
  if (a.art !== "ecke" && a.art !== "kante") return RAUM;
  const lagen = falte(a.netz, 1);
  const ort = a.art === "ecke"
    ? (() => { const e = netzEcken(a.netz)[a.marke]; return new Vector3(...punkt3(lagen[e.flaeche], e.p)); })()
    : (() => { const k = randKanten(a.netz)[a.marke]; return new Vector3(...punkt3(lagen[k.flaeche], mitte([k.a, k.b]))); })();
  const r = ort.sub(zentrum(a.netz)).setY(0);
  if (r.lengthSq() < 0.01) return RAUM;
  r.normalize().applyAxisAngle(new Vector3(0, 1, 0), 0.3);
  return [r.x, 0.9, r.z];
}

function zentrum(netz: Netz) {
  const alle = raumEcken(netz, 1).flat();
  return alle.reduce((s, p) => s.add(new Vector3(...p)), new Vector3()).divideScalar(alle.length);
}

/** Ecken der fehlenden Seite beim Faltstand t */
function lochEcken(netz: Netz, loch: Flaeche, t: number): P3[] {
  const mit = { ...netz, flaechen: [...netz.flaechen, loch] };
  return raumEcken(mit, t)[netz.flaechen.length];
}

/** Drehung, die das Loch nach oben vorn bringt. Um diese Achse wird so weitergedreht, dass man die roten Flächen sieht. */
const gekippt = new WeakMap<Netz, { c: Vector3; q: Quaternion }>();
function kippe(netz: Netz, loch: Flaeche, rot: number[]) {
  const da = gekippt.get(netz);
  if (da) return da;
  const c = zentrum(netz);
  const aussen = (pts: P3[]) => {
    const v = pts.map((p) => new Vector3(...p));
    const n = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize();
    const m = v.reduce((s, p) => s.add(p), new Vector3()).divideScalar(v.length);
    return n.dot(m.sub(c)) < 0 ? n.negate() : n;
  };
  const normale = aussen(lochEcken(netz, loch, 1));
  const ecken = raumEcken(netz, 1);
  const q0 = new Quaternion().setFromUnitVectors(normale, LOCH_ZIEL), kamera = new Vector3(...RAUM).normalize();
  let q = q0, best = -Infinity;
  for (let w = 0; w < 24; w++) {
    const probe = new Quaternion().setFromAxisAngle(LOCH_ZIEL, (w / 24) * Math.PI * 2).multiply(q0);
    // Seitenflächen nach vorn; dazu liegt die Unterkante möglichst waagerecht
    const punkte = rot.reduce((s, i) => s + Math.max(0, aussen(ecken[i]).applyQuaternion(probe).dot(kamera)), 0)
      + 0.15 * Math.max(...[[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((a) => 1 - Math.abs(new Vector3(...(a as P3)).applyQuaternion(probe).y)));
    if (punkte > best) { best = punkte; q = probe; }
  }
  const erg = { c, q };
  gekippt.set(netz, erg);
  return erg;
}

function buchstabe(zeichen: string, groesse: number) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#2b1d10";
  g.font = `800 88px "DM Sans Variable", system-ui, sans-serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(zeichen, 64, 70);
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return new Mesh(new PlaneGeometry(groesse, groesse), new MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
}

/** violett-weiße Streifen für Flächen, die übereinander liegen */
function streifen() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  g.fillStyle = "#6b2fa0";
  g.fillRect(0, 0, 64, 64);
  g.strokeStyle = "#ffffff";
  g.lineWidth = 15;
  for (const v of [-64, 0, 64]) {
    g.beginPath();
    g.moveTo(v - 8, 72);
    g.lineTo(v + 72, -8);
    g.stroke();
  }
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  map.wrapS = map.wrapT = RepeatWrapping;
  map.repeat.set(1.8, 1.8);
  return map;
}

function platte(f: Flaeche, farbe: string) {
  const form = new Shape();
  f.pts.forEach(([x, y], i) => (i ? form.lineTo(x, y) : form.moveTo(x, y)));
  const geo = new ExtrudeGeometry(form, { depth: DICKE, bevelEnabled: false });
  // Form liegt in (u, v); in den Raum gelegt (u, 0, v), Dicke nach oben (beim Falten nach innen, außen bleiben saubere Kanten)
  geo.rotateX(Math.PI / 2);
  geo.translate(0, DICKE, 0);
  return koerper(geo, material(farbe, { roughness: 0.65 }));
}

/** gestrichelter Rand eines Vielecks aus kurzen Stäben */
function gestrichelt(pts: P3[], farbe: string, dicke: number) {
  const g = new Group();
  pts.forEach((p, i) => {
    const a = new Vector3(...p), b = new Vector3(...pts[(i + 1) % pts.length]);
    const n = Math.max(2, Math.round(a.distanceTo(b) / 0.3));
    for (let k = 0; k < n; k++) g.add(stab(a.clone().lerp(b, (k + 0.15) / n), a.clone().lerp(b, (k + 0.75) / n), dicke, farbe));
  });
  return g;
}

/** etwas nach innen gerückt */
const rein = (pts: P2[], um: number): P2[] => {
  const c = mitte(pts);
  return pts.map((q) => [q[0] + (c[0] - q[0]) * um, q[1] + (c[1] - q[1]) * um]);
};

const aufbau: SzeneAufbau<Ansichtsdaten> = (b) => {
  const tisch = new Group();
  tisch.userData.ohneEinpassen = true;
  const holz = b.dunkel ? "#5e4430" : "#d5a76f", fuge = b.dunkel ? "#3f2d1f" : "#b98a54";
  tisch.add(boden(11, 8.5, holz, [0, -0.04, 0]));
  for (let z = -3.2; z <= 3.3; z += 1.6) tisch.add(linie([[-5.5, -0.032, z], [5.5, -0.032, z]], fuge));
  const netzGruppe = new Group(), plaetzeGruppe = new Group(), lochGruppe = new Group(), schmuck: Group[] = [];
  b.inhalt.add(tisch, netzGruppe, plaetzeGruppe);
  let teile: Group[] = [];
  let stand = 0;
  /** 0 = steht wie gefaltet, 1 = gekippt, Loch zur Kamera */
  let kipp = 0;
  /** die gerade gesetzte Fläche fliegt an ihren Platz: Versatz der letzten Platte */
  const flug = new Vector3();

  /** Lage der ganzen Gruppe beim Faltstand t und Kippanteil k (hebt den gekippten Körper über den Tisch) */
  const lageGruppe = (d: Ansichtsdaten, m: Marken, t: number, k: number) => {
    // Ecken-Aufgabe: gefaltet schwebt der Körper etwas, sonst steckt der markierte Punkt im Tisch
    if (d.aufgabe.art === "ecke") return new Matrix4().makeTranslation(0, 0.32 * Math.max(0, (t - 0.8) / 0.2), 0);
    if (!m.loch || k <= 0) return new Matrix4();
    const { c, q } = kippe(d.netz, m.loch, m.doppelt);
    const teilQ = new Quaternion().slerp(q, k);
    const pos = c.clone().sub(c.clone().applyQuaternion(teilQ));
    const mat = new Matrix4().compose(pos, teilQ, new Vector3(1, 1, 1));
    const tief = Math.min(...raumEcken(d.netz, t).flat().map((p) => new Vector3(...p).applyMatrix4(mat).y));
    return mat.premultiply(new Matrix4().makeTranslation(0, Math.max(0, 0.08 - tief) * k, 0));
  };

  const stelle = (d: Ansichtsdaten, t: number) => {
    stand = t;
    falte(d.netz, t).forEach((abb, i) => {
      const o = new Vector3(...abb([0, 0, 0]));
      const spalte = (p: P3) => new Vector3(...abb(p)).sub(o);
      const pos = i === teile.length - 1 ? o.clone().add(flug) : o;
      teile[i].matrix.copy(new Matrix4().makeBasis(spalte([1, 0, 0]), spalte([0, 1, 0]), spalte([0, 0, 1])).setPosition(pos));
      teile[i].matrixWorldNeedsUpdate = true;
      // flach liegen die Buchstaben auf den Platten, gefaltet schweben aufrechte Schilder davor
      for (const c of teile[i].children) {
        if (c.name === "zeichen") c.visible = t <= 0.5 && c.userData.an;
        if (c instanceof Sprite) c.visible = t > 0.95 && c.userData.an;
      }
    });
    const k = kipp * Math.max(0, (t - 0.8) / 0.2);
    const m = marken(d);
    lageGruppe(d, m, t, k).decompose(netzGruppe.position, netzGruppe.quaternion, netzGruppe.scale);
    lochGruppe.visible = t > 0.97;
  };

  const baue = (d: Ansichtsdaten) => {
    leeren(netzGruppe);
    schmuck.length = 0;
    teile = d.netz.flaechen.map((f, i) => {
      const g = new Group();
      g.matrixAutoUpdate = false;
      const p = platte(f, FARBEN[i % FARBEN.length]);
      p.name = "platte";
      g.add(p);
      for (const y of [-0.004, DICKE + 0.004]) g.add(linie([...f.pts, f.pts[0]].map(([u, v]) => [u, y, v] as P3), "#33261a", 0.85));
      const m = mitte(f.pts);
      const groesse = f.form === "seite" || f.form === "dreieck" ? 0.45 : 0.55;
      const s = buchstabe("ABCDEF"[i], groesse);
      s.position.set(m[0], DICKE + 0.008, m[1]);
      s.rotation.x = -Math.PI / 2;
      s.name = "zeichen";
      g.add(s);
      const extra = new Group();
      schmuck.push(extra);
      g.add(extra);
      netzGruppe.add(g);
      return g;
    });
    netzGruppe.add(lochGruppe);
  };

  const schmuecke = (d: Ansichtsdaten) => {
    const m = marken(d);
    schmuck.forEach(leeren);
    leeren(plaetzeGruppe);
    leeren(lochGruppe);
    const p = (q: P2, y: number): P3 => [q[0], y, q[1]];
    for (const f of m.plaetze) {
      const flaeche = platte(f, "#fffdf6");
      const mat = flaeche.material as ReturnType<typeof material>;
      mat.transparent = true;
      mat.opacity = 0.45;
      mat.depthWrite = false;
      flaeche.castShadow = false;
      flaeche.position.y = -0.02;
      const c = mitte(f.pts);
      const plus = buchstabe("+", 0.6);
      plus.position.set(c[0], DICKE + 0.01, c[1]);
      plus.rotation.x = -Math.PI / 2;
      plaetzeGruppe.add(flaeche, gestrichelt(rein(f.pts, 0.08).map((q) => p(q, DICKE)), "#33261a", 0.05), plus);
    }
    if (m.loch) {
      const ecken = lochEcken(d.netz, m.loch, 1);
      lochGruppe.add(gestrichelt(ecken, ROT, 0.1));
      for (const e of ecken) lochGruppe.add(kugel(0.07, ROT, e));
    }
    if (m.loch) {
      const c = lochEcken(d.netz, m.loch, 1).reduce((s, q) => s.add(new Vector3(...q)), new Vector3()).divideScalar(m.loch.pts.length);
      lochGruppe.add(text("offen", c.toArray() as P3, { px: 22, grund: "#ffffff", farbe: ROT, vorn: true, fett: 800 }));
    }
    for (const r of m.rahmen) {
      const f = d.netz.flaechen[r.flaeche];
      // Rahmen etwas nach innen, damit er die Nachbarfläche nicht verdeckt
      const innen = rein(f.pts, 0.09);
      innen.forEach((x, i) => {
        const y = innen[(i + 1) % innen.length];
        for (const h of [DICKE + 0.02, -0.02]) schmuck[r.flaeche].add(stab(p(x, h), p(y, h), 0.09, r.farbe), kugel(0.045, r.farbe, p(x, h)));
      });
    }
    for (const q of m.punkte) {
      if (q.hof) {
        const h = kugel(q.r * 1.9, q.farbe, p(q.p, q.r * 0.3 + DICKE / 2));
        const mat = h.material as ReturnType<typeof material>;
        mat.transparent = true;
        mat.opacity = 0.8;
        // nur die Rückseite der Hülle: der rote Punkt darin bleibt klar sichtbar
        mat.side = 1;
        mat.depthWrite = false;
        h.castShadow = false;
        schmuck[q.flaeche].add(h);
        continue;
      }
      schmuck[q.flaeche].add(kugel(q.r, q.farbe, p(q.p, q.r * 0.3 + DICKE / 2)));
      // dunkler Rand, damit weiße Punkte auf hellen Flächen auffallen
      if (q.farbe === "#ffffff") schmuck[q.flaeche].add(zylinder(q.r * 1.3, 0.02, "#33261a", p(q.p, DICKE + 0.012)));
    }
    for (const s of m.striche) schmuck[s.flaeche].add(stab(p(s.a, DICKE / 2), p(s.b, DICKE / 2), s.dick + (s.farbe === "#ffffff" ? 0 : 0.01), s.farbe));

    // Gegenfläche aufgedeckt: ein Glaswürfel mit nur den zwei Flächen, um die es geht
    const glasBild = d.gezeigt && d.aufgabe.art === "flaeche";
    const unten = new Set<number>();
    m.doppelt.forEach((i, nr) => { if (nr > 0) unten.add(i); });
    teile.forEach((g, i) => {
      const plattei = g.getObjectByName("platte") as Mesh;
      const mat = plattei.material as ReturnType<typeof material>;
      const rahmen = m.rahmen.find((r) => r.flaeche === i)?.farbe;
      const paar = glasBild && rahmen !== undefined;
      const doppelt = m.doppelt.includes(i);
      const rot = !doppelt && m.kaputt === i;
      mat.map?.dispose();
      mat.map = doppelt ? streifen() : null;
      mat.emissive.set(rot ? "#7a1008" : doppelt ? "#4a3060" : "#000000");
      mat.color.set(doppelt ? "#ffffff" : rot ? "#e8392c" : paar ? (rahmen === ROT ? "#f0625a" : rahmen === GRUEN ? "#47c07f" : rahmen === BLAU ? "#5b93ea" : FARBEN[i]) : glasBild ? "#bfdbe6" : FARBEN[i % FARBEN.length]);
      // die obere von zwei übereinander liegenden Flächen steht sichtbar ab
      plattei.position.y = unten.has(i) ? -HEBEN * (1 - 0.35 * [...unten].indexOf(i)) : 0;
      const glas = glasBild && !paar;
      mat.transparent = glas;
      mat.opacity = glas ? 0.2 : 1;
      mat.depthWrite = !glas;
      mat.needsUpdate = true;
      for (const c of g.children) {
        if (c.name === "zeichen") c.userData.an = true;
        if (c instanceof Sprite) { disposeObject(c); g.remove(c); }
      }
      // Schild neben der abgehobenen Fläche, es verdeckt sie nicht
      if (d.gezeigt && m.loch && unten.has(i)) {
        const c = mitte(d.netz.flaechen[i].pts);
        const zwei = text("doppelt", [c[0], -HEBEN - SCHILD, c[1]], { px: 22, grund: "#6b2fa0", farbe: "#ffffff", vorn: true, fett: 800 });
        zwei.userData.an = true;
        g.add(zwei);
      }
      // aufrechte Schilder außen vor der Fläche; bei der Gegenfläche nur die zwei, immer sichtbar
      if (d.gezeigt && !glas && !unten.has(i)) {
        const c = mitte(d.netz.flaechen[i].pts);
        const schild = text("ABCDEF"[i], [c[0], -0.22, c[1]], { px: glasBild ? 30 : 22, grund: "#fffdf8", farbe: "#2b1d10", vorn: glasBild, fett: 800 });
        schild.userData.an = true;
        g.add(schild);
      }
    });
  };

  const weichT = (t: number) => t * t * (3 - 2 * t);
  /** Kamera eng um die Figur beim Faltstand t: flach von oben, gefaltet schräg. Läuft in jedem Bild mit. */
  const kamera = (d: Ansichtsdaten, t: number, k: number) => {
    const m = marken(d);
    const g = lageGruppe(d, m, t, k);
    const punkte = raumEcken(d.netz, t).flatMap((ps) => ps.map((p) => new Vector3(...p).applyMatrix4(g)));
    if (m.loch && t > 0.97) {
      // die abgehobenen Flächen gehören mit ins Bild
      const lagen = falte(d.netz, t);
      for (const i of m.doppelt) {
        const f = d.netz.flaechen[i], [x, y] = mitte(f.pts);
        for (const [u, v] of f.pts) punkte.push(new Vector3(...lagen[i]([u, -HEBEN, v])).applyMatrix4(g));
        // Platz für das Schild „doppelt“
        punkte.push(new Vector3(...lagen[i]([x, -HEBEN - 2 * SCHILD, y])).applyMatrix4(g));
      }
    }
    // beim Bauen bleiben alle Plätze im Bild, auch nach der Wahl
    if (t === 0) for (const f of d.aufgabe.plaetze ?? []) for (const [x, z] of f.pts) punkte.push(new Vector3(x, 0, z));
    const s = weichT(t);
    const blick = new Vector3(...FLACH).normalize().lerp(new Vector3(...(m.loch ? RAUM : raumBlick(d))).normalize(), s).normalize();
    b.einpassen(new Box3().setFromPoints(punkte), { punkte, blick: blick.toArray() as [number, number, number], rand: (d.aufgabe.art === "ecke" ? 0.22 : 0.14) - 0.02 * s });
  };

  b.beimEnde(() => { disposeObject(netzGruppe); disposeObject(plaetzeGruppe); });

  return (d, vorher) => {
    b.abbrechen();
    flug.set(0, 0, 0);
    const neueRunde = !vorher || vorher.aufgabe !== d.aufgabe;
    const gesetzt = !neueRunde && vorher.netz !== d.netz;
    if (neueRunde || gesetzt) {
      kipp = 0;
      baue(d);
      schmuecke(d);
      stelle(d, d.falt);
      kamera(d, d.falt, 0);
      if (!gesetzt) return;
      // die Fläche fliegt im Bogen vom alten Ort (beim Bauen von oben) an den gewählten Platz
      const neu = mitte(d.netz.flaechen[d.netz.flaechen.length - 1].pts);
      const alt = vorher.netz.flaechen.length === d.netz.flaechen.length ? mitte(vorher.netz.flaechen[vorher.netz.flaechen.length - 1].pts) : neu;
      const weg = new Vector3(alt[0] - neu[0], 0, alt[1] - neu[1]);
      void b.tween(450, (t) => {
        flug.copy(weg).multiplyScalar(1 - t).setY(1.1 * Math.sin(Math.PI * t));
        stelle(d, d.falt);
      });
      b.rendern();
      return;
    }
    schmuecke(d);
    const von = stand, nach = d.falt;
    const loch = marken(d).loch;
    const aufdecken = d.gezeigt && !vorher.gezeigt;
    if (!loch) kipp = 0;
    else if (!aufdecken) kipp = 1;
    const zeige = (t: number) => {
      stelle(d, t);
      kamera(d, t, kipp * Math.max(0, (t - 0.8) / 0.2));
    };
    // nach dem Zuklappen: ein Körper mit Loch kippt, bis man hineinsieht; ein richtiger Körper hüpft
    const schluss = () => {
      if (!aufdecken) return;
      if (loch) {
        void b.tween(900, (k) => { kipp = k; zeige(nach); }, { warte: 150 });
        return;
      }
      if (!d.gut) return;
      const oben = raumEcken(d.netz, nach).flat();
      const c = oben.reduce((s, p) => s.add(new Vector3(...p)), new Vector3()).divideScalar(oben.length);
      void funken(b, c.setY(Math.max(...oben.map((p) => p[1]))), { anzahl: 90 });
      const hoehe = netzGruppe.position.y;
      void b.tween(600, (t) => { netzGruppe.position.y = hoehe + 0.45 * Math.abs(Math.sin(2 * Math.PI * t)) * (1 - t); }, { kurve: (t) => t });
    };
    if (!d.weich || Math.abs(von - nach) < 1e-3) {
      zeige(nach);
      schluss();
      b.rendern();
      return;
    }
    stelle(d, von);
    void b.tween(1600 * Math.abs(nach - von), (t) => zeige(von + (nach - von) * t)).then((ok) => { if (ok) schluss(); });
  };
};

export default aufbau;
