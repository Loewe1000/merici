// Einweisung in fünf Haken, jeder nur durch Tun: umschauen, laufen, klicken, anheften, Hilfe. Sie ist ein gewöhnlicher Schritt mit fünf teilen, der vor allen anderen gilt (fuehrung.js, vorweg).
//   const W = createEinweisung({ state, save, P, camera, raven, say, F, E, kennt(id), rand() → id, boden(x, z), brief: 'intro' })
//   W.schritt() → Schritt oder null (vorbei)     W.update(dt, { laeuft, regt }) regt: Maus oder Taste bewegt sich gerade     W.beiH() → true, wenn dieser Druck auf H der letzte Haken war     W.beenden()  überspringen oder fertig
import * as THREE from 'three';

export const SATZ = 'Boten schreiben mit Tinte, die nur in diesem Licht leuchtet. Steckst du fest, drück <kbd>H</kbd>.';
const RABE = [4, 0.38, 47] /* auf dem Baumstumpf rechts */, TOR = [0, 13.5];
export function createEinweisung({ state, save, P, camera, raven, say, F, E, kennt, rand, brief = 'intro' }) {
  const da = (state.flags.einw ||= {}), v = new THREE.Vector3(), b = new THREE.Vector3(); let still = 0, ruf = 1.5, gedreht = 0, yaw = null, sitzt = '', nr = -1;
  const zettel = () => E.docMeshes[brief]?.[0], ort = () => (zettel() ? zettel().getWorldPosition(v).toArray() : [0, 1.6, 7]);
  const S = { id: 'einweisung', einweisung: true, done: ['einweisung'], nach: [], kapitel: '', name: 'Burgtor', ort: 'Ankommen', target: [0, 0, 8.4], auftrag: 'Lerne die Burg kennen.', teile: [
    { id: 'rabe', text: 'Schau dich um, bis du den Raben siehst.', bild: 'maus', wenn: () => !!da.rabe, ziel: 'ding:rabe', wohin: 'Kolk', nah: true, schimmer: ['ding:rabe'] },
    { id: 'tor', text: 'Lauf über den Weg bis zum Burgtor.', bild: 'tasten', wenn: () => !!da.tor, ziel: 'ding:tor', schimmer: [] },
    { id: 'brief', text: 'Geh nah an den Brief am Tor und klick darauf.', bild: 'klick', wenn: () => kennt(brief), ziel: 'zettel:' + brief, schimmer: ['zettel:' + brief] },
    { id: 'rand', text: 'Öffne den Brief und klick darunter auf „An den Rand heften“.', bild: 'klick', wenn: () => !!da.rand, ziel: 'zettel:' + brief, schimmer: ['zettel:' + brief] },
    { id: 'licht', text: 'Drück ⟦H|„Hilfe“⟧ und folge dem Licht.', bild: 'h', wenn: () => !!da.licht, ziel: null, schimmer: [] }] };
  const vorbei = () => !!state.flags.tutDone, NACH = { rabe: 'Gut gesehen. Komm, ich fliege vor.', tor: 'Hier hängt ein Brief für dich.', rand: 'Jetzt hängt er rechts oben. Mit <kbd>N</kbd> holst du ihn jederzeit wieder.' }, sag = (s, teil) => say('Kolk', s, 0, { vor: true, fuer: 'einweisung/' + teil });
  const W = { S, da, brief, schritt: () => (vorbei() ? null : S),
    beiH() { if (vorbei() || !da.rand) return false; da.licht = true; W.beenden(); say('Kolk', SATZ, 0, { vor: true }); return true; },
    beenden() { state.flags.tutDone = true; delete state.flags.einw; raven.dismiss(); save(); F.update(0, { laeuft: false }); },
    update(dt, { laeuft, regt }) {
      if (vorbei() || !laeuft) return; if (!F.dinge.einweisung) { F.nenne('einweisung', 'rabe', () => raven.group); F.nenne('einweisung', 'tor', [TOR[0], 1.7, TOR[1]]); }
      if (!da.rabe && sitzt !== 'rabe') { sitzt = 'rabe'; raven.place(RABE, -0.93, 1e6); }
      if (!da.rabe && (ruf -= dt) < 0) { ruf = 3.2; raven.rufe(); }
      const d = camera.rotation.y - (yaw ?? camera.rotation.y); yaw = camera.rotation.y; gedreht += Math.min(0.5, Math.abs(Math.atan2(Math.sin(d), Math.cos(d))));
      if (!da.rabe) { raven.group.getWorldPosition(b).project(camera); if (gedreht > 0.2 && b.z < 1 && Math.abs(b.x) < 0.65 && Math.abs(b.y) < 0.85) haken('rabe'); }
      if (!da.tor && Math.hypot(P.x - TOR[0], P.z - TOR[1]) < 3.2) { da.rabe = true; haken('tor'); }
      if (!da.rand && kennt(brief) && rand() === brief) haken('rand');
      const i = F.lage?.jetzt ?? 0; if (i !== nr || regt) { still = 0; nr = i; } else if ((still += dt) > 9) { still = 0; sag(F.teil.text, F.teil.id); }
    } };
  function haken(n) { da[n] = true; save(); F.update(0, { laeuft: false }); sag(NACH[n], F.teil.id); if (n === 'rabe') raven.flyTo([1.9, E.floorAt(1.9, 17, 3), 17], { speed: 6, hold: 1e6 }); if (n === 'tor') raven.flyTo([1.5, E.floorAt(1.5, 7.9, 1), 7.9], { speed: 5, hold: 30 }); }
  return W;
}
