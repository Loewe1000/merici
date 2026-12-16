// Abmelden nach Inaktivität, Teil im Browser (Plan einheitliche Anmeldung, Paket 19): echte Eingaben gedrosselt melden, Restzeit im Blick behalten,
// zwei Minuten vorher fragen „Bist du noch da?“, nach dem Ende die Seite räumen. Der Server entscheidet, hier steht nie eine eigene Frist: Vor jeder
// Warnung und am Ende fragt der Browser nach (GET /api/konto/aktivitaet, verlängert nicht).
// Reines JavaScript ohne Abhängigkeiten, weil dieselbe Datei in den Fächern, in der Verwaltung (Bundle) und auf der Startseite des Verteilers läuft
// (ausgeliefert als /leerlauf-kern.js). Typen: leerlauf-kern.d.mts.

/** Kanal für alle Tabs und Fächer derselben Adresse; ohne Namen und Kennungen. Jeder Tab fragt danach selbst beim Server nach. */
export const KANAL = "merici-anmeldung";
/** Vor Warnung und Ende: Wer offene Eingaben hat, sichert sie jetzt (die Anmeldung gilt noch) */
export const SICHERN = "merici-sichern";
/** Zeichen dieses Seitenaufrufs (Zufall, sagt nichts über Gerät oder Person): Ein neues Kanal-Objekt erreicht auch den Wächter im selben Tab, der soll den eigenen Ruf überhören */
const HIER = Math.random().toString(36).slice(2);

/** Haken der Startseite für die Anmeldeseite des Fachs (sessionStorage dieses Tabs, Zeitpunkt, einmalig) */
export const HAKEN_SCHLUESSEL = "merici.geraet-bleibt";
const HAKEN_GILT = 10 * 60_000;

export const WARNUNG_MS = 120_000;
/** So lange nach der letzten Eingabe sichert die Seite, wenn eine Frist läuft */
export const PAUSE_MS = 30_000;
/** Eingaben, die als „da“ zählen. Scrollen zählt über Rad und Finger: Das Ereignis „scroll“ löst die Seite auch selbst aus. Mausbewegung zählt nicht. */
export const EINGABEN = ["pointerdown", "keydown", "wheel", "touchmove"];
const LAENGSTER_TIMER = 12 * 3_600_000;

/** So lange vor dem Ende kommt die Frage: zwei Minuten, bei sehr kurzen Fristen höchstens die halbe Frist */
export const warnungVor = (minuten) => Math.min(WARNUNG_MS, (minuten * 60_000) / 2);

/** Läuft die Seite als installierte App (Home-Bildschirm)? Dort gibt es keine Frist und keinen Haken. */
export function istApp(fenster = globalThis.window) {
  try { return !!fenster && (!!fenster.matchMedia?.("(display-mode: standalone)").matches || fenster.navigator?.standalone === true); } catch { return false; }
}

/** Offene Eingaben sichern lassen. Fertig, sobald alle Hörer (beiSichern) gesendet haben; sie begrenzen die Zeit nicht, das tut der Aufrufer. */
export function sichere(fenster = globalThis.window) {
  const offen = [];
  const e = new fenster.Event(SICHERN);
  e.warteAuf = (p) => { offen.push(p); };
  fenster.dispatchEvent(e);
  return Promise.allSettled(offen).then(() => undefined);
}
/** `f` läuft bei jedem Sichern und liefert ein Promise, wenn das Abmelden darauf warten soll; liefert das Abbestellen */
export function beiSichern(f, fenster = globalThis.window) {
  const hoerer = (e) => { const p = f(); if (p) e.warteAuf?.(p); };
  fenster.addEventListener(SICHERN, hoerer);
  return () => fenster.removeEventListener(SICHERN, hoerer);
}

/** Texte, die es nur auf der offenen Seite gibt (Gesprächsbögen, Formulare): je Stelle ein Satz für die Rückfrage, nie der Inhalt */
const ungespeichert = new Set();
/** `satz` gilt, bis die gelieferte Funktion aufgerufen wird. Als Funktion: wird bei jeder Frage neu bestimmt, null = gerade nichts offen. */
export function meldeUngespeichert(satz) {
  const eintrag = { satz };
  ungespeichert.add(eintrag);
  return () => { ungespeichert.delete(eintrag); };
}
export const offeneTexte = () => [...new Set([...ungespeichert].map((e) => (typeof e.satz === "function" ? e.satz() : e.satz)).filter(Boolean))];

/**
 * Andere Tabs und Fächer dieses Browsers sichern lassen, solange die Anmeldung gilt (`sichern`), und hören, welche ungespeicherten Texte dort offen sind.
 * Wartet `antwort` ms auf Lebenszeichen und höchstens `hoechstens` ms auf das Sichern. Ältere Stände sehen bei dieser Nachricht nur beim Server nach.
 */
export function fragAndereTabs({ sichern = true, antwort = 200, hoechstens = 3000 } = {}) {
  let k;
  try { k = new BroadcastChannel(KANAL); } catch { return Promise.resolve([]); }
  return new Promise((fertig) => {
    const nr = HIER + Math.random().toString(36).slice(2);
    const laufend = new Set();
    const texte = new Map();
    let gehoert = false;
    const ende = () => { clearTimeout(erst); clearTimeout(spaetestens); k.close(); fertig([...new Set([...texte.values()].flat())]); };
    const erst = setTimeout(() => { gehoert = true; if (laufend.size === 0) ende(); }, antwort);
    const spaetestens = setTimeout(ende, hoechstens);
    k.onmessage = ({ data }) => {
      if (data?.an !== nr) return;
      if (data.art === "da") { laufend.add(data.von); texte.set(data.von, data.offen); }
      // nach dem Sichern gilt der neue Stand: Manches ist jetzt gespeichert, anderes ließ sich nicht speichern (ältere Stände nennen ihn nicht)
      if (data.art === "fertig") { if (data.offen) texte.set(data.von, data.offen); laufend.delete(data.von); if (gehoert && laufend.size === 0) ende(); }
    };
    k.postMessage({ art: "sichern", nr, von: HIER, sichern });
  });
}

export function merkeHaken(speicher, an, jetzt = Date.now()) {
  try { if (an) speicher.setItem(HAKEN_SCHLUESSEL, String(jetzt)); else speicher.removeItem(HAKEN_SCHLUESSEL); } catch { /* ohne Speicher: Haken auf der Anmeldeseite setzen */ }
}
/** Haken der Startseite abholen: gilt einmal und nur kurz, damit er nicht für die nächste Person gesetzt ist */
export function holeHaken(speicher, jetzt = Date.now()) {
  try {
    const wert = speicher.getItem(HAKEN_SCHLUESSEL);
    speicher.removeItem(HAKEN_SCHLUESSEL);
    const alter = jetzt - Number(wert);
    return wert !== null && alter >= 0 && alter < HAKEN_GILT;
  } catch { return false; }
}

/** Sichtbare Restzeit in Worten: „Noch 1 Minute 45 Sekunden“, in der letzten Minute „Noch 45 Sekunden“, nie unter 0 */
export function restZeile(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const teil = (n, eins, viele) => `${n} ${n === 1 ? eins : viele}`;
  if (s <= 60) return `Noch ${teil(s, "Sekunde", "Sekunden")}`;
  return `Noch ${teil(Math.floor(s / 60), "Minute", "Minuten")}${s % 60 ? ` ${teil(s % 60, "Sekunde", "Sekunden")}` : ""}`;
}
/** Für Vorleser: nur wenige feste Ansagen statt jeder Sekunde */
export function ansage(ms) {
  const s = Math.ceil(ms / 1000);
  if (s <= 10) return "Noch 10 Sekunden.";
  if (s <= 30) return "Noch 30 Sekunden.";
  return s <= 60 ? "Noch eine Minute." : "Noch höchstens zwei Minuten.";
}

/** Frist in Worten, passend nach „nach“: „30 Minuten“, „einer Stunde“ */
export function dauerText(minuten) {
  if (minuten === 1) return "einer Minute";
  if (minuten % 60 !== 0) return `${minuten} Minuten`;
  return minuten === 60 ? "einer Stunde" : `${minuten / 60} Stunden`;
}
/** Zweite Zeile am Haken: für wen er gedacht ist und was ohne ihn passiert (Frist des Servers) */
export const hakenText = (minuten, lehrkraft = false) => (lehrkraft
  ? `Nur auf dem eigenen Gerät, nicht auf geteilten Geräten. Ohne Haken endet die Anmeldung nach ${dauerText(minuten)} ohne Eingabe.`
  : `Nur auf deinem eigenen Gerät, nicht auf geteilten Geräten in der Schule. Ohne Haken wirst du nach ${dauerText(minuten)} ohne Eingabe abgemeldet.`);
/** Die IServ-Anmeldung im Browser überlebt jedes Abmelden: wichtig am geteilten Gerät. Nur zeigen, wenn /api/konto/me `iservBleibt` nennt. */
export const iservText = (lehrkraft = false) => `IServ bleibt in diesem Browser angemeldet. ${lehrkraft ? "Auf einem geteilten Gerät dort auch abmelden." : "Melde dich dort auch ab, wenn das Gerät nicht dir gehört."}`;

/**
 * Ablauf ohne DOM (prüfbar). `frage(meldung)`: meldung null = nur nachsehen, sonst { eingabe?, app? }; liefert den Stand des Servers oder { weg: grund }, wenn
 * die Anmeldung dieses Tabs nicht mehr gilt, und wirft ohne Verbindung. `zeige(endeAm | null)`, `verdecke(an)`, `sichern()`, `ende(grund)`, `rufe()` (andere Tabs).
 */
export function erzeugeAblauf(o) {
  const uhr = o.uhr ?? { jetzt: () => Date.now(), in: (f, ms) => setTimeout(f, ms), weg: (t) => clearTimeout(t) };
  let stand = null;
  let endeAm = null;
  let warnt = false;
  let beendet = false;
  let gemeldet = -Infinity;
  let offen = false;
  let sendet = false;
  let wecker = null;
  let nachmelder = null;
  let anfrage = 0;
  let genommen = 0;

  const abstand = () => (stand?.an ? stand.meldeAbstandSekunden : 20) * 1000;
  const vorbei = () => endeAm !== null && uhr.jetzt() >= endeAm;
  const stelle = (f, ms) => { if (wecker !== null) uhr.weg(wecker); wecker = uhr.in(f, Math.min(LAENGSTER_TIMER, Math.max(0, ms))); };
  function ruhe() {
    if (wecker !== null) uhr.weg(wecker);
    if (nachmelder !== null) uhr.weg(nachmelder);
    wecker = nachmelder = null;
  }
  function warne(an) {
    if (an === warnt) return;
    warnt = an;
    if (an) o.sichern();
    o.zeige(an ? endeAm : null);
  }
  function beende(grund) {
    if (beendet) return;
    beendet = true;
    ruhe();
    warnt = false;
    o.zeige(null);
    o.rufe();
    o.ende(grund);
  }
  function plane() {
    if (beendet) return;
    if (endeAm === null) { if (wecker !== null) uhr.weg(wecker); wecker = null; warne(false); return; }
    const rest = endeAm - uhr.jetzt();
    const vor = warnungVor(stand.minuten);
    if (rest > vor) { warne(false); stelle(() => void sehNach(), rest - vor); return; }
    if (warnt) o.zeige(endeAm);
    warne(true);
    stelle(() => void sehNach(), rest + 300);
  }
  function nimm(s) {
    stand = s;
    if (!s.an) { endeAm = null; plane(); return; }
    if (!s.angemeldet) { beende(s.abgelaufen ? "leerlauf" : "abgemeldet"); return; }
    endeAm = s.restSekunden === null ? null : uhr.jetzt() + s.restSekunden * 1000;
    plane();
  }
  /** Antwort oder false ohne Verbindung. Eine überholte Antwort (eine neuere war schneller) zählt nicht. */
  async function hole(meldung) {
    const nr = ++anfrage;
    let s;
    try { s = await o.frage(meldung); } catch { s = null; }
    if (beendet) return true;
    if (s === null) return false;
    if (nr < genommen) return true;
    genommen = nr;
    if ("weg" in s) beende(s.weg); else nimm(s);
    return true;
  }
  async function sehNach() {
    if (beendet) return;
    if (vorbei()) o.verdecke(true);
    const da = await hole(null);
    if (beendet) return;
    // ohne Verbindung: Die Frist dieses Browsers ist trotzdem um, auf einem Schulgerät bleibt nichts stehen. Vor dem Ende warnt die Seite wie sonst.
    if (!da) { if (vorbei()) { beende("leerlauf"); return; } plane(); }
    o.verdecke(false);
  }
  async function melde() {
    if (beendet || sendet) return;
    sendet = true;
    offen = false;
    const vorher = gemeldet;
    gemeldet = uhr.jetzt();
    const da = await hole({ eingabe: true });
    sendet = false;
    if (!da) { gemeldet = vorher; offen = true; }
    if (offen) spaeter(da ? gemeldet + abstand() - uhr.jetzt() : 5000);
  }
  function spaeter(ms) {
    if (nachmelder !== null || beendet) return;
    nachmelder = uhr.in(() => { nachmelder = null; if (offen && !warnt) void melde(); }, Math.max(0, ms));
  }
  return {
    /** Beginn: Stand holen; die installierte App meldet sich dabei (dort keine Frist) */
    start: () => hole(o.app ? { app: true } : null).then((da) => { if (!da && !beendet) stelle(() => void sehNach(), 30_000); }),
    /** echte Eingabe; während der Frage zählt nur der Knopf, nach dem Ende gar nichts */
    eingabe() {
      if (beendet || warnt || !stand?.an || endeAm === null) return;
      if (vorbei()) { void sehNach(); return; }
      offen = true;
      const wartet = gemeldet + abstand() - uhr.jetzt();
      if (wartet <= 0 && !sendet) void melde(); else spaeter(wartet);
    },
    /** Knopf „Weiter“: true, wenn der Server verlängert hat; die anderen Tabs schließen ihre Frage dann auch */
    async weiter() {
      if (vorbei()) { await sehNach(); return true; }
      gemeldet = uhr.jetzt();
      offen = false;
      const da = await hole({ eingabe: true });
      if (da && !beendet) o.rufe();
      return da;
    },
    /** Tab wieder sichtbar, Gerät aufgewacht, Seite aus dem Verlauf zurück, Nachricht eines anderen Tabs */
    sehNach,
    vorbei,
    warnt: () => warnt,
    geraet: () => (stand?.an ? stand.geraet : null),
    /** Läuft eine Frist, die noch nicht um ist? */
    befristet: () => !beendet && endeAm !== null && !vorbei(),
    stopp() { beendet = true; ruhe(); if (warnt) o.zeige(null); warnt = false; },
  };
}

// ---------- Dialog und Anschluss an die Seite ----------

// Ein Aufbau für alle: Titel, wer angemeldet ist, was gleich geschieht, was gesichert wird und was nicht, Restzeit. In den Fächern und auf der Startseite
// steht „du“, in der Verwaltung „Sie“.
const TEXTE = {
  kind: { titel: "Bist du noch da?", wer: (n) => `Hier ist ${n} angemeldet.`, text: "Du warst länger nicht aktiv. Gleich wirst du abgemeldet.", gesichert: "Eine angefangene Runde wird mit deinen Eingaben gesichert, auch wenn du dich jetzt abmeldest.", weiter: "Weiter üben", ab: "Abmelden", fehler: "Das hat nicht geklappt. Prüfe die Internetverbindung und versuch es nochmal.", offen: "Brauchst du das noch? Dann tippe auf „Weiter üben“." },
  lehrkraft: { titel: "Bist du noch da?", wer: (n) => `Hier ist ${n} angemeldet.`, text: "Du warst länger nicht aktiv. Gleich wirst du abgemeldet.", gesichert: "Entwürfe aus Werkstatt, Serien und Plänen werden vorher gesichert, offene Notizen und Kommentare nicht.", weiter: "Angemeldet bleiben", ab: "Abmelden", fehler: "Das hat nicht geklappt. Prüfe die Internetverbindung und versuch es nochmal.", offen: "Brauchst du das noch? Dann wähle zuerst „Angemeldet bleiben“ und drucke, speichere oder sende es danach." },
  verwaltung: { titel: "Sind Sie noch da?", wer: (n) => `Hier ist ${n} angemeldet.`, text: "Sie waren länger nicht aktiv. Gleich werden Sie abgemeldet.", gesichert: "Entwürfe in den Fächern werden vorher gesichert, offene Eingaben in der Verwaltung nicht.", weiter: "Angemeldet bleiben", ab: "Abmelden", fehler: "Das hat nicht geklappt. Bitte prüfen Sie die Internetverbindung und versuchen Sie es erneut.", offen: "Brauchen Sie das noch? Dann zuerst „Angemeldet bleiben“ wählen, danach drucken, speichern oder senden." },
};

/** offene Rückfrage vor dem Abmelden: schließt sich, wenn die Anmeldung inzwischen endet */
let rueckfrageZu = null;
/** Rückfrage vor dem Abmelden von Hand: `texte` gehen verloren. Liefert true für „Trotzdem abmelden“. */
export const frageVerlust = (dokument, texte) => frageNach(dokument, { klasse: "leerlauf-verlust", titel: "Trotzdem abmelden?", texte, ja: "Trotzdem abmelden", nein: "Zurück" });

/** Rückfrage „Überall abmelden?“, überall dieselbe: Mein Konto, Menü, Verwaltung und Startseite. `iserv`: die IServ-Anmeldung bleibt im Browser bestehen. */
export const frageUeberall = (dokument, { lehrkraft = false, iserv = false } = {}) => frageNach(dokument, {
  klasse: "leerlauf-ueberall", titel: "Überall abmelden?", ja: "Überall abmelden", nein: "Abbrechen", warnfarbe: true,
  texte: [
    lehrkraft ? "Die Anmeldung endet in allen Fächern und auf allen Geräten." : "Du wirst in allen Fächern und auf allen Geräten abgemeldet.",
    { wichtig: lehrkraft ? "Was auf einem anderen Gerät noch nicht gespeichert ist, geht verloren." : "Was du auf einem anderen Gerät gerade erst eingegeben hast, kann dann fehlen." },
    ...(iserv ? [iservText(lehrkraft)] : []),
  ],
});

/**
 * Ja oder Nein als <dialog>: Abbrechen zuerst, Bestätigen zuletzt (bei Verlust hebt die Farbe den sicheren Knopf hervor), auf dem Telefon steht immer der
 * sichere Knopf oben. Fokus (mit sichtbarem Ring) und Esc bleiben auf der sicheren Seite. `texte`: Sätze oder { wichtig: Satz } für den fett gesetzten.
 */
function frageNach(dokument, { klasse, titel: ueberschrift, texte, ja: jaText, nein: neinText, warnfarbe = false }) {
  rueckfrageZu?.();
  return new Promise((antwort) => {
    const el = (art, text) => { const e = dokument.createElement(art); e.textContent = text; return e; };
    const d = dokument.createElement("dialog");
    d.className = `leerlauf-frage ${klasse}`;
    d.setAttribute("role", "alertdialog");
    d.setAttribute("aria-labelledby", "verlust-titel");
    d.setAttribute("aria-describedby", "verlust-text");
    const titel = el("h2", ueberschrift);
    titel.id = "verlust-titel";
    const text = dokument.createElement("div");
    text.id = "verlust-text";
    text.append(...texte.map((t) => { const p = el("p", t.wichtig ?? t); if (t.wichtig) p.className = "leerlauf-wichtig"; return p; }));
    const knoepfe = dokument.createElement("div");
    knoepfe.className = "leerlauf-knoepfe";
    const zurueck = el("button", neinText);
    const ab = el("button", jaText);
    zurueck.className = warnfarbe ? "leerlauf-ab" : "leerlauf-weiter";
    ab.className = warnfarbe ? "leerlauf-warn" : "leerlauf-ab";
    zurueck.type = ab.type = "button";
    zurueck.autofocus = true;
    const zu = (ja) => {
      if (rueckfrageZu === schliesse) rueckfrageZu = null;
      if (d.open) d.close();
      d.remove();
      antwort(ja);
    };
    const schliesse = () => zu(false);
    rueckfrageZu = schliesse;
    zurueck.addEventListener("click", schliesse);
    ab.addEventListener("click", () => zu(true));
    d.addEventListener("cancel", (e) => { e.preventDefault(); schliesse(); });
    d.addEventListener("keydown", (e) => e.stopPropagation());
    // ein offenes Menü darunter bleibt stehen (es schließt bei Tippen daneben) und kann einen Fehler beim Abmelden zeigen
    d.addEventListener("pointerdown", (e) => e.stopPropagation());
    knoepfe.append(...(warnfarbe ? [zurueck, ab] : [ab, zurueck]));
    d.append(titel, text, knoepfe);
    dokument.body.append(d);
    d.showModal();
    zurueck.focus();
  });
}

/**
 * Vor jedem Abmelden von Hand, nur mit Konto-Sitzung: Die anderen Tabs und Fächer sichern ihre begonnene Arbeit (auch sie sind gleich abgemeldet). Sind
 * hier oder dort Texte offen, die nirgends gespeichert sind, fragt die Seite nach. false: doch nicht abmelden. Auch dieser Tab sichert zuerst (höchstens
 * drei Sekunden): Erst danach steht fest, was sich nicht speichern ließ. `weitere()` nennt dann, was sonst noch verloren ginge.
 */
export async function vorAbmelden(fenster = globalThis.window, weitere = () => []) {
  const [andere] = await Promise.all([fragAndereTabs(), Promise.race([sichere(fenster), new Promise((r) => { setTimeout(r, 3000); })])]);
  const texte = [...new Set([...offeneTexte(), ...weitere(), ...andere])];
  return texte.length === 0 || frageVerlust(fenster.document, texte);
}

/**
 * Frage als <dialog>: über allem, auch über offenen Dialogen; Fokus auf „Weiter“, Esc heißt auch „Weiter“ (beides macht nur, wer da ist). Der Name steht
 * dabei, damit die nächste Person am Gerät nicht unter fremdem Namen weitermacht; „Abmelden“ daneben.
 */
export function erzeugeFrage(dokument, o) {
  const t = TEXTE[!o.lehrkraft ? "kind" : o.verwaltung ? "verwaltung" : "lehrkraft"];
  const el = (art, klasse, text) => { const e = dokument.createElement(art); if (klasse) e.className = klasse; if (text) e.textContent = text; return e; };
  const d = el("dialog", "leerlauf-frage");
  d.setAttribute("role", "alertdialog");
  d.setAttribute("aria-labelledby", "leerlauf-titel");
  d.setAttribute("aria-describedby", "leerlauf-text leerlauf-gesichert leerlauf-offen");
  const titel = el("h2", "", t.titel);
  titel.id = "leerlauf-titel";
  const text = el("p", "", t.text);
  text.id = "leerlauf-text";
  const gesichert = el("p", "", t.gesichert);
  gesichert.id = "leerlauf-gesichert";
  const offen = el("div", "leerlauf-offen");
  offen.id = "leerlauf-offen";
  const zeit = el("p", "leerlauf-zeit");
  zeit.setAttribute("aria-hidden", "true");
  const balken = el("div", "leerlauf-balken");
  balken.setAttribute("aria-hidden", "true");
  const fuellung = el("span", "");
  balken.append(fuellung);
  const vorlesen = el("p", "leerlauf-vorlesen");
  vorlesen.setAttribute("aria-live", "polite");
  const fehler = el("p", "leerlauf-fehler");
  fehler.setAttribute("role", "alert");
  const knoepfe = el("div", "leerlauf-knoepfe");
  const weiter = el("button", "leerlauf-weiter", t.weiter);
  const ab = el("button", "leerlauf-ab", t.ab);
  weiter.type = ab.type = "button";
  weiter.autofocus = true;
  knoepfe.append(ab, weiter);
  d.append(titel);
  if (o.name) d.append(el("p", "leerlauf-wer", t.wer(o.name)));
  d.append(text, gesichert, offen, zeit, balken, vorlesen, fehler, knoepfe);
  let takt = null;
  let endeAm = 0;
  let titelVorher = null;
  let laeuft = false;
  const tu = async (f) => {
    if (laeuft) return;
    laeuft = true;
    fehler.textContent = "";
    weiter.disabled = ab.disabled = true;
    const ok = await Promise.resolve().then(f).catch(() => false);
    laeuft = false;
    weiter.disabled = ab.disabled = false;
    if (ok === false && d.open) { fehler.textContent = t.fehler; weiter.focus(); }
  };
  weiter.addEventListener("click", () => void tu(o.weiter));
  ab.addEventListener("click", () => void tu(o.abmelden));
  d.addEventListener("cancel", (e) => { e.preventDefault(); void tu(o.weiter); });
  // Tasten bleiben in der Frage: Tastenfelder und Kürzel der Seite darunter hören am Fenster mit
  d.addEventListener("keydown", (e) => e.stopPropagation());
  const male = () => {
    const rest = endeAm - Date.now();
    zeit.textContent = restZeile(rest);
    fuellung.style.width = `${Math.min(100, Math.max(0, (rest / WARNUNG_MS) * 100))}%`;
    const neu = ansage(rest);
    if (vorlesen.textContent !== neu) vorlesen.textContent = neu;
  };
  return {
    zeige(ende) {
      endeAm = ende;
      male();
      if (d.open) return;
      dokument.body.append(d);
      d.showModal();
      weiter.focus();
      titelVorher = dokument.title;
      dokument.title = t.titel;
      takt = setInterval(male, 1000);
    },
    /** Sätze zu ungespeicherten Texten, hier oder in einem anderen Tab */
    offen(texte) { offen.replaceChildren(...(texte.length ? [...texte, t.offen] : []).map((satz) => el("p", "", satz))); },
    schliesse() {
      if (takt !== null) clearInterval(takt);
      takt = null;
      if (titelVorher !== null && dokument.title === t.titel) dokument.title = titelVorher;
      titelVorher = null;
      if (d.open) d.close();
      d.remove();
    },
  };
}

/** Andere Tabs und Fächer bitten, selbst beim Server nachzusehen. Der Wächter im eigenen Tab überhört den Ruf (HIER). */
export function rufeAndereTabs() {
  try { const k = new BroadcastChannel(KANAL); k.postMessage(HIER); k.close(); } catch { /* alter Browser: Tabs sehen beim Sichtbarwerden nach */ }
}

/**
 * Alles zusammen für eine Seite mit angemeldeter Person; liefert { stopp, geraet }. o: frage(meldung), ende(grund), abmelden() (Knopf in der Frage), name?, lehrkraft?, verwaltung? (Anrede „Sie“)
 */
export function starteWaechter(o, fenster = globalThis.window) {
  const dokument = fenster.document;
  const frage = erzeugeFrage(dokument, { name: o.name, lehrkraft: o.lehrkraft, verwaltung: o.verwaltung, weiter: () => ablauf.weiter(), abmelden: o.abmelden });
  const verdecke = (an) => { dokument.documentElement.classList.toggle("leerlauf-verdeckt", an); };
  let kanal = null;
  let fragt = false;
  const rufe = () => { try { kanal?.postMessage(HIER); } catch { /* Kanal schon zu */ } };
  const ablauf = erzeugeAblauf({
    frage: o.frage, app: istApp(fenster), rufe, verdecke,
    zeige(endeAm) {
      if (endeAm === null) { fragt = false; frage.schliesse(); return; }
      if (!fragt) {
        fragt = true;
        frage.offen(offeneTexte());
        void fragAndereTabs({ sichern: false }).then((andere) => { if (fragt) frage.offen([...new Set([...offeneTexte(), ...andere])]); });
      }
      frage.zeige(endeAm);
    },
    sichern: () => { void sichere(fenster); },
    // erst räumt die Seite, dann fällt die Abdeckung (zwei Bilder später ist gezeichnet)
    ende: (grund) => { aufraeumen(); o.ende(grund); fenster.setTimeout(() => verdecke(false), 100); },
  });
  let zuletzt = 0;
  // Klappt das Gerät zu, kommt die Frage nie: deshalb mit Frist schon sichern, wenn die Seite verschwindet oder eine Weile keine Eingabe kam (nicht jedes
  // Gerät meldet das Zuklappen). Nach dem Aufwachen ist die Frist um, dann nimmt der Server nichts mehr an.
  let pause = null;
  const sichereBefristet = () => {
    if (pause !== null) fenster.clearTimeout(pause);
    pause = null;
    if (ablauf.befristet()) void sichere(fenster);
  };
  const eingabe = (e) => {
    if (!e.isTrusted) return;
    ablauf.eingabe();
    if (pause !== null) fenster.clearTimeout(pause);
    pause = ablauf.befristet() ? fenster.setTimeout(sichereBefristet, PAUSE_MS) : null;
  };
  const sichtbar = () => {
    if (dokument.visibilityState !== "visible") { if (dokument.visibilityState === "hidden") sichereBefristet(); return; }
    // sichtbar und Fokus kommen fast zusammen: einmal fragen genügt, ist die Frist um aber immer
    if (!ablauf.vorbei() && Date.now() - zuletzt < 3000) return;
    zuletzt = Date.now();
    void ablauf.sehNach();
  };
  // Zurück über den Verlauf: Der Browser zeigt die alte Seite, bis klar ist, wer angemeldet ist, bleibt sie verdeckt
  const zurueck = (e) => { if (e.persisted) { verdecke(true); void ablauf.sehNach(); } };
  for (const art of EINGABEN) fenster.addEventListener(art, eingabe, { capture: true, passive: true });
  dokument.addEventListener("visibilitychange", sichtbar);
  fenster.addEventListener("focus", sichtbar);
  fenster.addEventListener("pageshow", zurueck);
  try { kanal = new fenster.BroadcastChannel(KANAL); kanal.onmessage = (e) => { if (typeof e.data === "object") antworte(e.data); else if (e.data !== HIER) void ablauf.sehNach(); }; } catch { /* ohne Kanal: beim Sichtbarwerden */ }
  /** Ein anderer Tab will abmelden oder fragt nach offenen Texten (fragAndereTabs); Antworten auf solche Fragen gehen diesen Wächter nichts an */
  function antworte(d) {
    if (d?.art !== "sichern" || d.von === HIER) return;
    const sende = (nachricht) => { try { kanal?.postMessage({ ...nachricht, an: d.nr, von: HIER }); } catch { /* Kanal schon zu */ } };
    sende({ art: "da", offen: offeneTexte() });
    void (d.sichern ? sichere(fenster) : Promise.resolve()).then(() => sende({ art: "fertig", offen: offeneTexte() }));
  }
  function aufraeumen() {
    if (pause !== null) fenster.clearTimeout(pause);
    pause = null;
    rueckfrageZu?.();
    for (const art of EINGABEN) fenster.removeEventListener(art, eingabe, { capture: true });
    dokument.removeEventListener("visibilitychange", sichtbar);
    fenster.removeEventListener("focus", sichtbar);
    fenster.removeEventListener("pageshow", zurueck);
    if (kanal) kanal.close();
    kanal = null;
  }
  void ablauf.start();
  return { geraet: () => ablauf.geraet(), stopp() { ablauf.stopp(); aufraeumen(); verdecke(false); } };
}
