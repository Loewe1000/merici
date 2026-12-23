// 3D-Darstellung der Würfelstadt (wird erst geladen, wenn die Bühne sichtbar ist). Spielstand und Regeln: ../Bauplan.tsx
// und ../../bauplan.ts. In der Mitte das Grundstück (4 × 4), dahinter wächst die Stadt aus den fertigen Häusern.
import { Box3, ConeGeometry, BoxGeometry, CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, Vector3, type Material } from "three";
import { antippbar, boden, bogenflug, fontaene, funken, kanten, koerper, kugel, leeren, material, puls, quader, text, zylinder, type SzeneAufbau } from "@schule/luecken/src/ui/spiele3d/drei";
import { GROESSE, neuerPlan, oberflaeche, volumen, type Plan } from "../../bauplan";
import { HAUSFARBEN, SEITENFARBEN } from "./farben";

export interface Daten {
  plan: Plan;
  /** fertige Häuser in der Reihenfolge, in der sie gebaut wurden */
  stadt: Plan[];
  /** Blick von oben (Bauplan mit Zahlen) */
  oben: boolean;
  /** Außenflächen anstreichen (zum Nachzählen) */
  streichen: boolean;
  /** das Haus ist abgenommen (nur dann fliegt Konfetti, nicht beim Anstreichen nach einem Zählfehler) */
  geloest: boolean;
  /** Kamera zur Stadt: nach einem fertigen Haus oder zum Abschluss (Abendrundflug) */
  feier: "nein" | "haus" | "finale";
}

const feld = (i: number) => i - (GROESSE - 1) / 2;
const KLEIN = 0.57;
const PLATZ = [-3.45, -1.15, 1.15, 3.45].map((x) => new Vector3(x, 0, -4));
const BLICK: [number, number, number] = [0.42, 0.82, 1];

function fensterBild(wand: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = wand;
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = "rgba(0,0,0,.10)";
  g.fillRect(0, 108, 128, 20);
  g.fillStyle = "#fdf8ee";
  g.fillRect(34, 30, 60, 62);
  g.fillStyle = "#4f86b8";
  g.fillRect(40, 36, 48, 50);
  g.fillStyle = "rgba(255,255,255,.45)";
  g.beginPath();
  g.moveTo(40, 36);
  g.lineTo(70, 36);
  g.lineTo(40, 70);
  g.fill();
  g.fillStyle = "#fdf8ee";
  g.fillRect(61, 36, 6, 50);
  g.fillRect(28, 92, 72, 8);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** nur die Scheiben, für das Licht am Abend */
function lichtBild() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#ffd873";
  g.fillRect(40, 36, 48, 50);
  g.fillStyle = "#000";
  g.fillRect(61, 36, 6, 50);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** ein Raum des Hauses: Fenster an den vier Seiten, oben und unten glatt */
function raum(nr: number, licht = false) {
  const { wand, dach } = HAUSFARBEN[nr % HAUSFARBEN.length];
  const bild = fensterBild(wand);
  const seite = material("#ffffff", licht ? { map: bild, emissive: "#ffffff", emissiveMap: lichtBild() } : { map: bild });
  const deckel = material(dach);
  const flaechen: Material[] = [seite, seite, deckel, deckel, seite, seite];
  return koerper(new BoxGeometry(0.98, 0.98, 0.98), flaechen);
}

/** kleines fertiges Haus mit Spitzdächern, Ursprung in der Mitte des Grundstücks */
function haus(plan: Plan, nr: number, licht: boolean) {
  const g = new Group();
  plan.forEach((zeile, y) => zeile.forEach((h, x) => {
    for (let z = 0; z < h; z++) {
      const w = raum(nr, licht);
      w.position.set(feld(x), z + 0.5, feld(y));
      g.add(w);
    }
    if (h > 0) {
      const d = koerper(new ConeGeometry(0.72, 0.6, 4), "#b8432f", [feld(x), h + 0.29, feld(y)]);
      d.rotation.y = Math.PI / 4;
      g.add(d);
    }
  }));
  return g;
}

function baum(x: number, z: number, gr: number) {
  const g = new Group();
  g.add(zylinder(0.08, 0.5, "#8a5a32", [0, 0.25, 0]));
  g.add(koerper(new ConeGeometry(0.48, 0.8, 10), "#3f8f4f", [0, 0.8, 0]));
  g.add(koerper(new ConeGeometry(0.36, 0.65, 10), "#4fa35d", [0, 1.2, 0]));
  g.position.set(x, 0, z);
  g.scale.setScalar(gr);
  return g;
}

function kran() {
  const g = new Group();
  const gelb = "#e8a921";
  g.add(quader(0.55, 0.16, 0.55, "#6b6f78", [0, 0.08, 0]));
  g.add(quader(0.14, 3.6, 0.14, gelb, [0, 1.9, 0]));
  g.add(quader(2.1, 0.12, 0.12, gelb, [-0.65, 3.72, 0]));
  g.add(quader(0.35, 0.3, 0.25, "#6b6f78", [0.5, 3.58, 0]));
  g.add(quader(0.03, 0.8, 0.03, "#3b3f46", [-1.55, 3.3, 0]));
  g.add(quader(0.28, 0.2, 0.28, "#c4553a", [-1.55, 2.85, 0]));
  g.position.set(3.1, 0, -1.5);
  g.name = "kran";
  return g;
}

function auto(farbe: string) {
  const g = new Group();
  g.add(quader(0.62, 0.18, 0.3, farbe, [0, 0.14, 0]), quader(0.3, 0.16, 0.27, "#e9f3fb", [-0.05, 0.31, 0]));
  for (const x of [-0.2, 0.2]) for (const z of [-0.15, 0.15]) {
    const rad = zylinder(0.08, 0.05, "#2b2d33", [x, 0.06, z]);
    rad.rotation.x = Math.PI / 2;
    g.add(rad);
  }
  return g;
}

function ballon(farbe: string) {
  const g = new Group();
  const k = kugel(0.26, farbe);
  k.scale.y = 1.2;
  g.add(k, quader(0.015, 0.7, 0.015, "#f4f1e4", [0, -0.65, 0]));
  return g;
}

const aufbau: SzeneAufbau<Daten> = (b) => {
  const dunkel = b.dunkel;
  const wiese = boden(11.4, 9.6, dunkel ? "#2f5138" : "#8fcb7a", [0, -0.12, -1.6]);
  const strasse = quader(11.4, 0.04, 0.7, dunkel ? "#3a3f4a" : "#8d939d", [0, -0.1, -2.5]);
  const striche = new Group();
  for (let x = -4.8; x <= 4.8; x += 1.2) striche.add(quader(0.5, 0.01, 0.06, "#f4f1e4", [x, -0.072, -2.5]));
  b.inhalt.add(wiese, strasse, striche);
  // Grundstück
  for (let y = 0; y < GROESSE; y++) for (let x = 0; x < GROESSE; x++) {
    const hell = (x + y) % 2 === 0;
    const t = quader(0.97, 0.12, 0.97, dunkel ? (hell ? "#8a7458" : "#76624a") : (hell ? "#e8d2a6" : "#d9bd8b"), [feld(x), -0.06, feld(y)]);
    b.inhalt.add(antippbar(t, { x, y }));
  }
  const vorne = text("vorne", [0, 0, 2.4], { px: 15, farbe: "#1d2b2f", grund: "rgba(255,255,255,.85)", vorn: false });
  const deko = new Group();
  deko.add(baum(-3.3, 1.3, 1), baum(-3.5, -0.6, 1.2), baum(-4.8, -1.7, 0.9), baum(4.4, 0.6, 1), baum(-5.1, -4.6, 1.1), baum(5.1, -4.4, 1.2), kran());
  b.inhalt.add(vorne, deko);

  const wuerfel = new Group(), farbeG = new Group(), zahlen = new Group(), stadtG = new Group(), flug = new Group();
  flug.userData.ohneEinpassen = true;
  b.inhalt.add(wuerfel, farbeG, zahlen, stadtG, flug);

  const rahmen = (d: Daten) => {
    // von oben: hinten Platz für die Werkzeugknöpfe
    if (d.oben) return new Box3(new Vector3(-2.3, 0, -3.1), new Vector3(2.3, 0, 2.75));
    // nur so breit wie die gebauten Häuser (mindestens zwei Bauplätze), dann sind sie groß zu sehen
    if (d.feier !== "nein") {
      const rechts = PLATZ[Math.min(PLATZ.length, Math.max(2, d.stadt.length)) - 1].x;
      return new Box3(new Vector3(PLATZ[0].x - 1.2, 0, -4.9), new Vector3(rechts + 1.2, 2.6, -3));
    }
    return d.stadt.length
      ? new Box3(new Vector3(-3.3, -0.1, -4.4), new Vector3(3.3, 3, 2.5))
      : new Box3(new Vector3(-2.6, -0.1, -2.3), new Vector3(2.6, 3.4, 2.6));
  };
  const STADTBLICK: [number, number, number] = [0.14, 0.6, 1];
  let ansicht = "";
  let stop: (() => void)[] = [];
  const sonneNormal = b.sonne.intensity;

  return (daten, vorher) => {
    b.abbrechen();
    stop.forEach((s) => s());
    stop = [];
    const finale = daten.feier === "finale";
    b.sonne.intensity = finale ? sonneNormal * 0.45 : sonneNormal;
    deko.visible = !daten.oben;
    // von oben ohne Schlagschatten: sie würden wie Teile des Plans aussehen
    b.sonne.castShadow = !daten.oben;
    // Kran und „vorne“ stehen beim Feiern nur im Weg
    deko.getObjectByName("kran")!.visible = daten.feier === "nein";
    vorne.visible = daten.feier === "nein";
    stadtG.visible = !daten.oben;
    leeren(wuerfel);
    leeren(farbeG);
    leeren(zahlen);
    leeren(stadtG);
    leeren(flug);

    const neueAnsicht = `${daten.oben}|${daten.stadt.length > 0}|${daten.feier}`;
    if (neueAnsicht !== ansicht) {
      const blick: [number, number, number] | undefined = daten.oben ? [0, 1, 0.001]
        : daten.feier !== "nein" ? STADTBLICK
          : !vorher || vorher.feier !== "nein" ? BLICK : undefined;
      // beim Abschluss fliegt die Kamera selbst (unten)
      if (!(finale && vorher)) b.einpassen(rahmen(daten), { blick, rand: 0.02, weich: !!vorher });
      ansicht = neueAnsicht;
    }
    if (finale && vorher) {
      // Rundflug: von links nach rechts um die Stadt, Ende leicht schräg
      const box = rahmen(daten);
      void b.tween(5600, (_, t) => {
        const w = -0.75 * Math.cos(Math.PI * t * 0.65);
        b.einpassen(box, { blick: [Math.sin(w), 0.5 + 0.25 * Math.sin(Math.PI * t), Math.cos(w)], rand: 0.02 });
      }, { kurve: (t) => t });
    }

    const nr = daten.stadt.length;
    const alt = vorher?.plan ?? neuerPlan();
    const neueStadt = !!vorher && daten.stadt.length > vorher.stadt.length;
    daten.plan.forEach((zeile, y) => zeile.forEach((h, x) => {
      for (let z = 0; z < h; z++) {
        const w = kanten(raum(nr), "#2b2018");
        w.position.set(feld(x), z + 0.5, feld(y));
        wuerfel.add(antippbar(w, { x, y }));
        if (vorher && !neueStadt && z >= alt[y][x]) {
          const ziel = z + 0.5;
          w.position.y = ziel + 1.6;
          void b.tween(260, (t) => { w.position.y = ziel + 1.6 * (1 - t); }, { kurve: (t) => t * t }).then((ok) => {
            if (!ok) return;
            void funken(b, new Vector3(feld(x), z + 0.05, feld(y) + 0.45), { anzahl: 16, farben: ["#e8d2a6", "#ffffff"], px: 6, ms: 420, tempo: 1.6, schwere: 3 });
          });
        }
      }
      if (vorher && !neueStadt && h < alt[y][x]) {
        const geist = raum(nr);
        geist.position.set(feld(x), h + 0.5, feld(y));
        flug.add(geist);
        void b.tween(280, (t) => {
          geist.scale.setScalar(Math.max(0.01, 1 - t));
          geist.position.y = h + 0.5 + t * 1.2;
        }).then((ok) => { if (ok) geist.visible = false; });
      }
      if (daten.oben) zahlen.add(text(String(h), [feld(x), h + 0.3, feld(y)], { px: 22, farbe: "#1d2b2f", grund: h ? "#ffffff" : "rgba(255,255,255,.6)" }));
    }));

    if (daten.streichen) {
      const neu = !vorher?.streichen;
      const seiten: [keyof typeof SEITENFARBEN, number, number, number][] = [["oben", 0, 1, 0], ["vorne", 0, 0, 1], ["rechts", 1, 0, 0], ["links", -1, 0, 0], ["hinten", 0, 0, -1]];
      seiten.forEach(([name, dx, dy, dz], i) => {
        const mat = new MeshBasicMaterial({ color: SEITENFARBEN[name], transparent: true, opacity: 0.88 });
        const teile: Mesh[] = [];
        daten.plan.forEach((zeile, y) => zeile.forEach((h, x) => {
          for (let z = 0; z < h; z++) {
            const nachbar = dy ? (z + 1 < h ? 1 : 0) : ((daten.plan[y + dz]?.[x + dx] ?? 0) > z ? 1 : 0);
            if (nachbar) continue;
            const p = new Mesh(new PlaneGeometry(0.8, 0.8), mat);
            p.position.set(feld(x) + dx * 0.497, z + 0.5 + dy * 0.497, feld(y) + dz * 0.497);
            if (dy) p.rotation.x = -Math.PI / 2;
            else p.rotation.y = Math.atan2(dx, dz);
            teile.push(p);
            farbeG.add(p);
          }
        }));
        if (neu && !b.ruhig) {
          teile.forEach((p) => p.scale.setScalar(0.001));
          void b.tween(320, (t) => teile.forEach((p) => p.scale.setScalar(Math.max(0.001, t))), { warte: i * 260 });
        }
      });
    }

    daten.stadt.forEach((plan, i) => {
      const h = haus(plan, i, finale);
      const platz = PLATZ[i % PLATZ.length];
      h.position.copy(platz);
      h.scale.setScalar(KLEIN);
      stadtG.add(h);
      if (daten.feier !== "nein") {
        const hoch = Math.max(...plan.flat()) * KLEIN + 0.65;
        const schild = text(`V = ${volumen(plan)}, O = ${oberflaeche(plan)}`, [platz.x, hoch, platz.z], { px: 17, farbe: "#1d2b2f", grund: "#ffffff" });
        stadtG.add(schild);
      }
      if (neueStadt && i === daten.stadt.length - 1) {
        const start = new Vector3(0, 0, 0);
        h.scale.setScalar(1);
        h.position.copy(start);
        void bogenflug(b, h, start, platz, { hoehe: 2.4, ms: 900 });
        void b.tween(900, (t) => h.scale.setScalar(1 - (1 - KLEIN) * t)).then((ok) => {
          if (!ok) return;
          void puls(b, h, { um: 0.18 });
          void fontaene(b, platz.clone().add(new Vector3(0, 1.2, 0)), { anzahl: 60, tempo: 3 });
        });
      }
    });
    if (finale) {
      // Abend in der Stadt: Autos, Ballons, Feuerwerk
      const autos = [auto("#e0483d"), auto("#3a86d6"), auto("#f0b400")];
      autos.forEach((a, i) => { a.position.set(-4 + i * 3.4, -0.07, i % 2 ? -2.86 : -2.54); if (i % 2) a.rotation.y = Math.PI; flug.add(a); });
      stop.push(b.takt((dt) => {
        autos.forEach((a, i) => {
          a.position.x += dt * (i % 2 ? -1.3 : 1.6);
          if (a.position.x > 5.4) a.position.x = -5.4;
          if (a.position.x < -5.4) a.position.x = 5.4;
        });
      }));
      if (vorher) {
        ["#e0483d", "#f0b400", "#8e5bd9", "#2ca86a", "#3a86d6"].forEach((farbe, i) => {
          const g = ballon(farbe);
          const x = -4 + i * 2;
          g.position.set(x, -3, -5);
          flug.add(g);
          void b.tween(3800, (t) => g.position.set(x + Math.sin(t * 5 + i) * 0.18, -0.5 + t * (3.2 + (i % 2) * 0.8), -5), { warte: 300 + i * 220, kurve: (t) => t });
        });
        [900, 1900, 2900, 3900, 4700].forEach((warte, i) => {
          void b.tween(1, () => {}, { warte }).then((ok) => {
            if (ok) void fontaene(b, new Vector3(PLATZ[(i * 3) % 4].x, 1.6, -4.3), { anzahl: 70, tempo: 3.4 });
          });
        });
      }
    }
    if (vorher && daten.geloest && !vorher.geloest) void funken(b, new Vector3(0, 2.6, 0), { anzahl: 45 });
  };
};

export default aufbau;
