// Album der satten Monster: Karten mit Bild, Namen und den Regeln, die das Kind schon durchschaut hat.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { ARTEN } from "./arten.js";
import { baueMonster } from "./monster.js";
import { regelKurz } from "./worte.js";

const bilder = new Map();
/** Zeichnet die fehlenden Monster nacheinander auf eine eigene kleine Leinwand */
async function male(ids, fertig, weg) {
  const offen = ids.filter((id) => !bilder.has(id));
  if (!offen.length) return;
  const re = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }),
    pm = new THREE.PMREMGenerator(re),
    raum = new RoomEnvironment(),
    um = pm.fromScene(raum, 0.04).texture,
    kamera = new THREE.PerspectiveCamera(22, 1, 1, 60);
  re.setSize(300, 300, false);
  re.toneMapping = THREE.ACESFilmicToneMapping;
  for (const id of offen) {
    await new Promise((f) => setTimeout(f, 0)); // zwischendurch darf die Seite atmen
    if (weg()) break;
    const szene = new THREE.Scene(),
      sonne = new THREE.DirectionalLight(0xffeccb, 2.4),
      m = baueMonster(ARTEN[id]);
    sonne.position.set(-6, 10, 12);
    szene.environment = um;
    szene.environmentIntensity = 0.35;
    szene.add(sonne, new THREE.HemisphereLight(0xfff4e0, 0x8a7355, 1), m.gruppe);
    m.laune("neugierig", { neig: 0, arm: 0, auf: 0.35 });
    for (let i = 0; i < 40; i++) m.bild(0.05, 0.4);
    const gross = Math.max(m.scheitel + 0.4, 2 * m.breite + 1.5); // jedes Monster füllt sein Bild
    kamera.fov = 2 * Math.atan(gross / 2 / 13) * (180 / Math.PI);
    kamera.updateProjectionMatrix();
    kamera.position.set(0, m.scheitel / 2 + 0.3, 14);
    kamera.lookAt(0, m.scheitel / 2, 0);
    re.render(szene, kamera);
    bilder.set(id, re.domElement.toDataURL());
    szene.traverse((d) => (d.geometry?.dispose(), d.material?.dispose?.()));
    fertig(id);
  }
  um.dispose();
  raum.dispose();
  pm.dispose();
  re.dispose();
  re.forceContextLoss();
}

export function baueAlbum(r) {
  const a = document.createElement("div");
  a.id = "album";
  a.hidden = true;
  a.setAttribute("role", "dialog");
  a.setAttribute("aria-label", "Album");
  r.$("blatt").append(a);
  let nr = 0;
  const s = {
    offen: () => !a.hidden,
    zeige() {
      const meine = ++nr,
        da = r.lies().album ?? {},
        ids = Object.keys(ARTEN),
        habe = ids.filter((id) => da[id]);
      a.innerHTML =
        `<div class="buch"><h2>Satte Monster <span>${habe.length} von ${ids.length}</span></h2>` +
        `<button class="taste" type="button">Schließen</button><ul>${ids
        .map((id) =>
          da[id]
            ? `<li data-id="${id}"><img alt="" ${bilder.has(id) ? `src="${bilder.get(id)}"` : ""}><b>${ARTEN[id].name}</b>` +
              `<span>durch ${da[id].slice(-3).map((x) => `<i class="mathe">${regelKurz(x)}</i>`).join("")}</span></li>`
            : `<li class="fehlt"><em>?</em><b>unbekannt</b></li>`,
        )
        .join("")}</ul></div>`;
      a.hidden = false;
      const knopf = a.querySelector("button");
      knopf.addEventListener("click", () => (r.klang.tipp(), s.zu()));
      knopf.focus({ preventScroll: true });
      void male(habe, (id) => {
        const b = a.querySelector(`[data-id="${id}"] img`);
        if (b) b.src = bilder.get(id);
      }, () => meine !== nr);
    },
    zu() {
      nr++;
      a.hidden = true;
    },
  };
  return s;
}
