// Nur Entwicklung (#/dev/bausatz): Testseite für den Bausatz der 3D-Szenen. Alle Bauteile (Spulen, Buchsen, Kabel, Grundplatte, Stativ, Reiter) stehen
// nebeneinander auf einer Platte, mit Leistungsanzeige und Kostentabelle je Teil. Der Knopf „Speichertest“ baut die Bühne zehnmal auf und ab:
// Nach dem Entsorgen müssen Geometrien und Texturen bei 0 stehen. Keine Simulation, keine Aufgaben, keine Prüfung.
import { TonKnopf } from "./Ton";
import { useEffect, useRef, useState } from "react";
import { DirectionalLight, Group, Matrix4, type Object3D, Vector3 } from "three";
import { baueBuehne, type Buehne } from "./buehne";
import {
  bausatzVon, buchse, buchsenSatz, grundplatte, kabel, kontaktschatten, kosten, muffe, reiter, spule, stativstange, type Kosten,
} from "./bausatz";
import { digitalGeraet, kraftmesserGeraet, lichtschrankeGeraet, massband, sonde, teilkreis, waagenGeraet } from "./messgeraete3d";
import { hemisphaerenlicht, umgebung, type Umgebung } from "./material";
import "./sim.css";

interface Aufbau { buehne: Buehne; teile: { name: string; objekt: Object3D }[]; details: Group[]; umgebung: Umgebung }

function bauen(host: HTMLElement): Aufbau {
  const buehne = baueBuehne(host, {
    label: "Bausatz der 3D-Szenen", start: "alles", perf: true, zoom: [0.05, 3],
    poses: {
      alles: { az: 12, el: 18, dist: 1.5, ziel: [0.05, 0.1, 0] },
      spule: { az: 24, el: 40, dist: 0.6, ziel: [-0.45, 0.17, 0] },
      buchsen: { az: 18, el: 24, dist: 0.2, ziel: [0.12, 0.03, 0.05] },
      geraete: { az: 20, el: 16, dist: 0.6, ziel: [0.5, 0.1, 0] },
      messen: { az: 8, el: 30, dist: 1.25, ziel: [0, 0.08, 0.5] },
    },
    onBewegt: () => {}, onVerloren: () => {},
  });
  const bs = bausatzVon(buehne);
  const u = umgebung(buehne);
  buehne.hintergrund(0x0b0e14);
  buehne.scene.add(hemisphaerenlicht({ staerke: 1.1 }));
  const sonne = new DirectionalLight(0xffffff, 1.5);
  sonne.position.set(0.5, 1, 0.8);
  buehne.scene.add(sonne);

  const teile: Aufbau["teile"] = [];
  const details: Group[] = [];
  const platte = grundplatte(bs, 1.6, 0.5);
  teile.push({ name: "Grundplatte mit Fase und Füßen", objekt: platte.gruppe });
  buehne.scene.add(platte.gruppe);
  const schatten = kontaktschatten(bs, 1.6, 0.5, 0.7);
  buehne.scene.add(schatten);
  const y0 = platte.oberseite;

  // zwei Helmholtz-Spulen (teilen Geometrie und Material), Achse z
  const sp = new Group();
  for (const z of [-0.075, 0.075]) {
    const s = spule(bs, { radius: 0.15 });
    s.gruppe.position.set(0, 0.15 + 0.04, z);
    details.push(s.detail);
    sp.add(s.gruppe);
  }
  sp.position.set(-0.55, y0, 0);
  teile.push({ name: "Helmholtz-Spulen (2 Stück)", objekt: sp });
  buehne.scene.add(sp);

  // Zylinderspule: lang und schmal
  const zs = spule(bs, { radius: 0.045, breite: 0.14, tiefe: 0.014, draht: 0.0012, band: false, buchsen: ["blau", "schwarz"] });
  zs.gruppe.position.set(-0.15, y0 + 0.07, 0);
  details.push(zs.detail);
  teile.push({ name: "Zylinderspule", objekt: zs.gruppe });
  buehne.scene.add(zs.gruppe);

  // Buchsen einzeln und als Instanzsatz
  const bu = new Group();
  (["rot", "blau", "schwarz", "gruen"] as const).forEach((f, i) => {
    const b = buchse(bs, f);
    b.rotation.x = -Math.PI / 2; // Mündung nach oben
    b.position.set(i * 0.025, 0, 0);
    bu.add(b);
  });
  const m = new Matrix4();
  const satz = buchsenSatz(bs, "gelb", [0, 1, 2].map((i) => m.clone().makeTranslation(0.11 + i * 0.025, 0.003, 0.0)).map((mm) => mm.multiply(new Matrix4().makeRotationX(-Math.PI / 2))));
  bu.add(satz);
  bu.position.set(0.05, y0 + 0.003, 0.1);
  teile.push({ name: "Bananenbuchsen (4 + 3 Instanzen)", objekt: bu });
  buehne.scene.add(bu);

  // Kabel von einer Buchse zur anderen mit Durchhang
  const k = new Group();
  k.add(kabel(bs, new Vector3(0.05, y0 + 0.02, 0.1), new Vector3(0.15, y0 + 0.02, 0.2), "rot", { durchhang: 0.03 }));
  k.add(kabel(bs, new Vector3(0.075, y0 + 0.02, 0.1), new Vector3(0.2, y0 + 0.02, 0.18), "blau", { durchhang: 0.04, via: [new Vector3(0.12, y0 + 0.02, 0.22)] }));
  details.push(k);
  teile.push({ name: "Kabel (2 Stück mit Stecker)", objekt: k });
  buehne.scene.add(k);

  // Stativ mit Muffe
  const st = stativstange(bs, { hoehe: 0.4 });
  st.position.set(0.4, y0, -0.1);
  const mu = muffe(bs);
  mu.position.set(0, 0.25, 0);
  st.add(mu);
  teile.push({ name: "Stativstange mit Fuß und Muffe", objekt: st });
  buehne.scene.add(st);

  // Reiter
  const r = reiter(bs, { stiel: 0.07 });
  r.position.set(0.6, y0, 0.05);
  teile.push({ name: "Reiter", objekt: r });
  buehne.scene.add(r);

  // Messgeräte (messgeraete3d.ts), in einer Reihe vor der Platte
  const mg = new Group();
  const zaehler = digitalGeraet(bs, "zaehler");
  zaehler.anzeige.zeige("12,3", "ms");
  const waagerecht = waagenGeraet(bs);
  waagerecht.anzeige.zeige("250,0", "g");
  const kraft = kraftmesserGeraet(bs, 5);
  kraft.setAnteil(0.6);
  kraft.gruppe.position.y = 0.34;
  const kreis = teilkreis(bs, 0.08);
  kreis.setWinkel(35);
  [zaehler.gruppe, lichtschrankeGeraet(bs).gruppe, waagerecht.gruppe, kraft.gruppe, kreis.gruppe, sonde(bs, "hall"), sonde(bs, "zaehlrohr"), sonde(bs, "mikrofon")]
    .forEach((o, i) => { o.position.x = -0.56 + i * 0.16; mg.add(o); });
  const band = massband(bs, 1);
  band.position.set(-0.5, 0, 0.14);
  mg.add(band);
  mg.position.set(0, y0, 0.5);
  teile.push({ name: "Messgeräte", objekt: mg });
  buehne.scene.add(mg);

  buehne.scene.updateMatrixWorld(true);
  return { buehne, teile, details, umgebung: u };
}

export function BausatzTest() {
  const host = useRef<HTMLDivElement>(null);
  const aufbau = useRef<Aufbau | null>(null);
  const [tabelle, setTabelle] = useState<{ name: string; k: Kosten }[]>([]);
  const [summe, setSumme] = useState<Kosten | null>(null);
  const [detail, setDetail] = useState(true);
  const [schema, setSchema] = useState(false);
  const [probe, setProbe] = useState("");
  const [ansicht, setAnsicht] = useState("alles");

  const neu = () => {
    if (!host.current) return;
    aufbau.current?.buehne.dispose();
    const a = bauen(host.current);
    aufbau.current = a;
    setTabelle(a.teile.map((t) => ({ name: t.name, k: kosten(t.objekt) })));
    setSumme(kosten(a.buehne.scene));
  };
  useEffect(() => {
    neu();
    return () => { aufbau.current?.buehne.dispose(); aufbau.current = null; };
  }, []);
  useEffect(() => { aufbau.current?.details.forEach((d) => { d.visible = detail; }); }, [detail]);
  useEffect(() => { aufbau.current?.umgebung.setSchema(schema); aufbau.current?.buehne.hintergrund(schema ? 0xf1f4f8 : 0x0b0e14); }, [schema]);

  /** zehnmal aufbauen und entsorgen; nach jedem Entsorgen muss renderer.info.memory bei 0 liegen */
  const speichertest = async () => {
    if (!host.current) return;
    const zeilen: string[] = [];
    for (let i = 1; i <= 10; i++) {
      aufbau.current?.buehne.dispose();
      const a = bauen(host.current);
      aufbau.current = a;
      await new Promise((res) => setTimeout(res, 120)); // ein paar Bilder zeichnen lassen
      const innen = a.buehne.renderer.info.memory;
      const vorher = `${innen.geometries} Geometrien, ${innen.textures} Texturen`;
      const info = a.buehne.renderer.info;
      a.buehne.dispose();
      aufbau.current = null;
      zeilen.push(`Lauf ${i}: gebaut ${vorher}, nach dem Entsorgen ${info.memory.geometries} Geometrien, ${info.memory.textures} Texturen`);
    }
    setProbe(zeilen.join("\n"));
    neu();
  };

  const pose = (id: string) => { setAnsicht(id); aufbau.current?.buehne.setAnsicht(id); };
  return (
    <main style={{ display: "grid", gridTemplateRows: "auto 1fr auto", height: "100vh", background: "#0b0e14", color: "#dfe6f2" }}>
      <header style={{ display: "flex", flexWrap: "wrap", gap: 8, padding: "8px 12px", alignItems: "center" }}>
        <a href="#/dev" style={{ color: "#9fc4ff" }}>‹ Entwickler</a>
        <strong>Bausatz der 3D-Szenen</strong>
        {(["alles", "spule", "buchsen", "geraete", "messen"] as const).map((id) => (
          <button key={id} type="button" className="button small secondary" aria-pressed={ansicht === id} onClick={() => pose(id)}>{{ alles: "Alles", spule: "Spulen", buchsen: "Buchsen", geraete: "Stativ und Reiter", messen: "Messgeräte" }[id]}</button>
        ))}
        <button type="button" className="button small secondary" aria-pressed={detail} onClick={() => setDetail(!detail)}>Detail {detail ? "an" : "aus"}</button>
        <button type="button" className="button small secondary" aria-pressed={schema} onClick={() => setSchema(!schema)}>{schema ? "Schema" : "Real"}</button>
        <button type="button" className="button small primary" onClick={() => void speichertest()}>Speichertest (10 mal)</button>
        <TonKnopf frequenz={440} />
      </header>
      <div ref={host} style={{ position: "relative", minHeight: 0 }} />
      <footer style={{ padding: "8px 12px", fontSize: 12, maxHeight: "34vh", overflow: "auto" }}>
        <table style={{ borderCollapse: "collapse" }}>
          <thead><tr><th align="left">Teil</th><th>Aufrufe</th><th>Dreiecke</th><th>Geometrien</th><th>Materialien</th><th>Texturen</th></tr></thead>
          <tbody>
            {tabelle.map((t) => <tr key={t.name}><td style={{ paddingRight: 12 }}>{t.name}</td><td align="right">{t.k.aufrufe}</td><td align="right">{t.k.dreiecke}</td><td align="right">{t.k.geometrien}</td><td align="right">{t.k.materialien}</td><td align="right">{t.k.texturen}</td></tr>)}
            {summe && <tr><td><strong>Zusammen (ganze Bühne)</strong></td><td align="right">{summe.aufrufe}</td><td align="right">{summe.dreiecke}</td><td align="right">{summe.geometrien}</td><td align="right">{summe.materialien}</td><td align="right">{summe.texturen}</td></tr>}
          </tbody>
        </table>
        {probe && <pre style={{ margin: "6px 0 0" }} data-testid="speichertest">{probe}</pre>}
      </footer>
    </main>
  );
}
