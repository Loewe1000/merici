// Verbindung zum Merici-Konto. Merici öffnet das Spiel mit ?konto=<Bereich>, der Server kennt Auswahl, Spielstand und Rolle.
//   oeffne(bereich) → Konto     wirft { konto: Satz für die Anzeige }, wenn der Server den Bereich nicht herausgibt
//   Konto: { bereich, wahl: { k, g }, lehrkraft, zurueck (Adresse in Merici), stand (state oder null), sichere(state), fertig() → Promise, neu() → Promise, bei(name, fn) }
//   bei('konflikt', art => …): Hier wird nichts mehr gespeichert. art: 'weiter' (anderswo weitergespielt), 'neu' (anderswo neu begonnen), 'konto' (jemand anderes ist angemeldet). bei('lage', (gut, satz)): Speichern hakt oder klappt wieder.
//
// Jede Änderung steht sofort im Browser und kurz danach auf dem Server. Hat der Server sie, wird die Kopie im Browser gelöscht: Auf Schulrechnern bleibt so
// nichts liegen. Ist die Verbindung weg, bleibt die Kopie und wird beim nächsten Öffnen mit dem Stand des Servers zusammengelegt. „durchgang“ zählt auf dem
// Server, wie oft neu begonnen wurde: Eine Kopie aus einem früheren Durchgang gilt nicht mehr. „konto“ geht bei jeder Anfrage mit, damit ein offen gebliebener
// Tab nicht in das Konto des nächsten Kindes speichert.
import { mehr, verschmelze } from './spielstand.js';

const API = new URL('../../../../api/burg/', import.meta.url).href, MERICI = new URL('../../../../', import.meta.url).href; // …/burg/<Fassung>/src/game/konto.js
const lies = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, WARTE = 1200;
let da = null;
export const konto = () => da;
export const zurueckAdresse = bereich => MERICI + (bereich ? '#/kurs/level/' + encodeURIComponent(bereich) : '#/kurse');

export async function oeffne(bereich) {
  const zurueck = zurueckAdresse(bereich), adresse = API + encodeURIComponent(bereich), sage = satz => Object.assign(new Error(satz), { konto: satz, zurueck });
  const r = await fetch(adresse, { cache: 'no-store' }); let d = null; try { d = await r.json(); } catch (e) { /* keine Antwort in JSON */ }
  if ([400, 401, 403, 404].includes(r.status)) throw sage(d?.error || 'Dieser Bereich ist gerade nicht offen.'); if (!r.ok || !d) throw new Error('Server ' + r.status);
  const KEY = `cryptocastle3d-konto:${d.konto}:${bereich}`, hoert = { konflikt: () => {}, lage: () => {} };
  const durchgang = d.durchgang; let revision = d.revision, wartet = null, uhr = 0, laeuft = null, aus = false, pause = 0, gestoert = false, stand = d.stand;
  const kopie = state => { try { localStorage.setItem(KEY, JSON.stringify({ revision, durchgang, state })); } catch (e) { /* kein Speicher: dann nur der Server */ } }, loesche = () => { try { localStorage.removeItem(KEY); } catch (e) { /* kein Speicher */ } };
  const lokal = lies(KEY); if (lokal?.state) { if (lokal.durchgang !== durchgang) loesche(); else if (lokal.revision === revision) wartet = stand = lokal.state; else if (stand && mehr(lokal.state, stand)) wartet = stand = verschmelze(stand, lokal.state); else loesche(); } // der Server hat alles: Die Kopie stammt vom letzten Gruß einer geschlossenen Seite
  let faellig = 0; const plane = ms => { const wann = Date.now() + ms; if (aus || (uhr && faellig <= wann)) return; clearTimeout(uhr); faellig = wann; uhr = setTimeout(() => { uhr = 0; schicke(); }, ms); }, lage = (gut, satz) => { if (gut === !gestoert) return; gestoert = !gut; try { hoert.lage(gut, satz); } catch (e) { /* die Oberfläche steht noch nicht */ } };
  const put = (state, sofort) => fetch(adresse, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ konto: d.konto, stand: state, revision }), keepalive: !!sofort });
  const halt = art => { aus = true; hoert.konflikt(art); }, woran = b => (b && b.durchgang !== undefined && b.durchgang !== durchgang ? 'neu' : 'weiter');
  // Immer nur eine Anfrage unterwegs, sonst überholt sich das Fenster selbst
  function schicke() {
    if (laeuft) return laeuft; if (!wartet || aus) return Promise.resolve(); const text = JSON.stringify(wartet), state = JSON.parse(text); wartet = null; clearTimeout(uhr); uhr = 0;
    laeuft = (async () => {
      let a = null, b = null; try { a = await put(state); b = await a.json(); } catch (e) { /* keine Verbindung */ }
      if (a?.ok && b) { revision = b.revision; pause = 0; wartet ? kopie(wartet) : loesche(); lage(true, 'Dein Spielstand ist wieder gespeichert.'); }
      else if (a?.status === 403 && b?.code === 'konto') halt('konto');
      else if (a?.status === 409 && b?.stand && woran(b) === 'weiter' && !mehr(b.stand, state)) { revision = b.revision; wartet ||= state; } // der Server hat nichts, was hier fehlt (etwa der letzte Gruß dieser Seite vor dem Neuladen)
      else if (a?.status === 409) halt(woran(b));
      else { wartet ||= state; pause = Math.min(60000, (pause || 2500) * 2); lage(false, a?.status === 401 ? 'Du bist in Merici nicht mehr angemeldet. Melde dich in einem anderen Tab wieder an, dann wird weiter gespeichert.' : a?.status === 403 ? 'Deine Lehrkraft hat diesen Bereich geschlossen. Ab hier wird nichts mehr gespeichert.' : 'Merici ist gerade nicht erreichbar. Spiel ruhig weiter, dein Stand wird nachgereicht.'); }
    })().finally(() => { laeuft = null; if (wartet) plane(pause || WARTE); });
    return laeuft;
  }
  da = {
    bereich, wahl: d.wahl, lehrkraft: !!d.lehrkraft, zurueck, stand,
    sichere(state) { if (aus) return; wartet = structuredClone(state); kopie(wartet); plane(pause || WARTE); },
    async fertig() { if (laeuft) await laeuft; await schicke(); },
    // Beim Schließen der Seite: Der Browser lässt diese eine Anfrage noch zu Ende laufen (höchstens 64 KB, größere Stände stehen als Kopie im Browser)
    schluss() { if (aus || laeuft || !wartet) return; const s = wartet; wartet = null; if (JSON.stringify(s).length < 60000) put(s, true).then(async a => { if (a.ok) { revision = (await a.json()).revision; if (!wartet) loesche(); } }).catch(() => {}); },
    async neu() { if (laeuft) await laeuft; clearTimeout(uhr); uhr = 0; wartet = null; let a = null, b = null; try { a = await put(null); b = await a.json(); } catch (e) { /* keine Verbindung */ } if (!a?.ok) { if (a?.status === 409) halt(woran(b)); else if (b?.code === 'konto') halt('konto'); return false; } aus = true; loesche(); return true; },
    bei(name, fn) { hoert[name] = fn; } };
  if (wartet) plane(15000); return da;
}
