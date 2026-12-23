// Der große Augenblick: Die Schatzkiste geht auf. Kamerafahrt vor die Kiste, sie rüttelt, der Deckel hebt sich, dann erst Gold, Stern und Klang (leuchte),
// Kolk landet auf dem Rand, zuletzt der Brief. Die Figur steht danach vor der offenen Kiste.
// schatzszene(ctx, leuchte, danach) setzt api.schatzszene(gold, brief), aufgerufen von world/hoehle.js, sobald 'treasure' gelöst ist (nicht beim Laden).
//   gold()    Münzen und Lampe (hoehle.js) · leuchte() Stern, Funken, Klang (finale_ketten.js) · brief() zeigt den Brief · danach() nach dem Brief
const PI = Math.PI, KISTE = { x: -96, y: 0.6, z: 43 }, STAND = [-93.0, 43.5], weich = k => k * k * (3 - 2 * k), klemm = k => Math.max(0, Math.min(1, k));
export function schatzszene(ctx, leuchte, danach) {
  const { E, api, camera } = ctx, ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  api.schatzszene = (gold, brief) => {
    const c = E.chests.treasure, rot = c && c.lidP.rotation; if (rot) { E.anims = E.anims.filter(a => a.obj !== rot); rot.x = 0; } // engine.js öffnet sofort, hier erst vor der Kamera
    let offen = false, t0 = 0; const auf = () => { if (offen) return; offen = true; gold(); leuchte(); }, zu = () => { auf(); if (rot) rot.x = -1.95; };
    const ruck = [0.18, 0.5, 0.78], klang = (n, o) => ctx.audio.play(n, { ...o, pos: [KISTE.x + 0.5, 1.3, KISTE.z] }); let r = 0;
    const los = () => {
      const m = document.getElementById('modal'); if (api.cine.shots || (m && !m.hidden) || ctx.R.haelt) { if (t0++ < 200) { setTimeout(los, 100); return; } zu(); brief(); danach(); return; } // läuft noch etwas anderes, wartet die Kiste
      const P = ctx.P, e = camera.position.toArray(), d = Math.hypot(e[0] - KISTE.x, e[2] - KISTE.z), nah = d < 9 && Math.abs(e[1] - 2) < 2 && !ruhig, v = camera.getWorldDirection(camera.position.clone()), blick = [e[0] + v.x * 3, e[1] + v.y * 3, e[2] + v.z * 3], vorn = [-93.05, 1.85, 43.55], mitte = [-95.75, 1.25, 43];
      const halt = (a, b) => ruhig ? { from: b, to: b } : { from: a, to: b };
      api.cine.play([
        { ...halt(nah ? e : [-90.2, 2.7, 45.4], vorn), look: nah ? blick : mitte, lookTo: mitte, dur: 2.4, bild(k) { if (k >= ruck[r]) { r++; klang('chain', { vol: 0.55, rate: 0.75 + r * 0.08 }); klang('wood', { vol: 0.5, rate: 0.7 }); } if (rot && !ruhig) rot.x = -Math.max(...ruck.map(q => k > q ? Math.sin(klemm((k - q) * 7) * PI) : 0)) * 0.05; } },
        { ...halt(vorn, [-93.75, 2.75, 43.3]), look: mitte, lookTo: [-96.05, 1.5, 43], dur: 3.2, bild(k) { if (k > 0.05) auf(); if (rot) { const q = klemm((k - 0.05) / 0.42); rot.x = -1.95 * weich(q) - 0.09 * Math.sin(klemm((q - 0.8) / 0.2) * PI); } } },
        { ...halt([-93.75, 2.75, 43.3], [-90.4, 2.35, 44.7]), look: [-96.05, 1.5, 43], lookTo: [-96.1, 2.35, 43], dur: 3.4, bild(k) { if (k > 0.02 && !los.kolk) { los.kolk = 1; api.raven && api.raven.flyTo([-95.0, 0.62, 44.35], { hold: 14 }); } } },
      ], () => { zu(); if (P.y > -1) { P.x = STAND[0]; P.z = STAND[1]; P.y = E.floorAt ? E.floorAt(STAND[0], STAND[1], 2) : KISTE.y; camera.rotation.set(-0.12, Math.atan2(STAND[0] - KISTE.x, STAND[1] - KISTE.z), 0, 'YXZ'); } brief(); danach(); });
    }; los();
  };
}
