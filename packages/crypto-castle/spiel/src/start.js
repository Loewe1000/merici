// Erster Schritt der Seite: Merici-Konto öffnen, dann das Spiel laden. Aufruf nur mit ?konto=<Bereich> (Merici setzt den Link), sonst geht es zu den Kursen.
// Kommt eine Datei nicht an (volles WLAN, Server überlastet), lädt die Seite bis zu dreimal von selbst neu, danach sagt sie es. Was schon da ist, bleibt im Zwischenspeicher des Browsers
const M = 'cryptocastle3d-laden', zahl = () => { try { return +sessionStorage.getItem(M) || 0; } catch (e) { return 9; } }, merke = n => { try { n ? sessionStorage.setItem(M, n) : sessionStorage.removeItem(M); } catch (e) { /* kein Speicher */ } };
const knopf = (text, tu) => { const b = document.createElement('button'); b.textContent = text; b.onclick = tu; document.getElementById('ldtext').after(b); };
try {
  const q = new URLSearchParams(location.search), bereich = q.get('konto') || '', { oeffne, zurueckAdresse } = await import('./game/konto.js');
  if (!bereich) location.replace(zurueckAdresse(''));
  else {
    const K = await oeffne(bereich); // Die Auswahl der Kapitel bestimmt der Server, nicht der Link. Aus dem Link zählen nur „neu oder üben“ und die Darstellung
    q.set('k', K.wahl.k); if (K.wahl.g) q.set('g', K.wahl.g); else q.delete('g'); if (!q.has('n') && /^[csa0]{1,3}$/.test(K.stand?.n || '')) q.set('n', K.stand.n); for (const x of ['b', 'bl', 'lehrkraft']) q.delete(x); history.replaceState(null, '', '?' + q);
    await import('./main.js'); merke(0);
  }
} catch (e) {
  const t = document.getElementById('ldtext'); if (!t) throw e;
  if (e.konto) { merke(0); t.textContent = e.konto; knopf('Zurück zu Merici', () => { location.href = e.zurueck; }); }
  else {
    console.error(e); const n = zahl();
    if (n < 3) { merke(n + 1); t.textContent = 'Die Verbindung hakt. Gleich geht es weiter …'; setTimeout(() => location.reload(), 900 * (n + 1) + Math.random() * 1500); }
    else { merke(0); t.textContent = 'Das Spiel lässt sich gerade nicht laden. Prüf das WLAN und versuch es noch einmal. Dein Spielstand bleibt erhalten.'; knopf('Noch einmal laden', () => location.reload()); }
  }
}
