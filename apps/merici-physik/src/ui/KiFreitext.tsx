// KI-Freitext („Nenne ein Gerät“): Verwaltung → „KI für Freitext“ (Admin: Anbieter, Modell, Schlüssel, Limits, Zähler) und
// Rückmeldungen → „KI-Antworten“ (Lehrkraft: gleiche Antworten einmal, Ein-Klick richtig/falsch) sowie der Schalter
// „KI-Freitext heute aus“ in der Klassenansicht. Alle Texte der Kinder erscheinen nur als Text (React maskiert), nie als HTML.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, KeyRound, RefreshCw, Pause, Play, Plug, Plus, Save, Sparkles, Trash2, X } from "lucide-react";
import type { KiAnweisungArt, KiAdminAntwort, KiAdminEinstellungen, KiAdminUpdate, KiAnbieterArt, KiAnbieterWahl, KiErsatzWahl, KiModelleAntwort, KiProtokollEintrag, KiSchluesselInfo, KiAntwortGruppe, KiAntwortenListe, KiAntwortZurueck, KiKlassePause, GeraeteFrage } from "../shared/api-types";
import { KI_ANWEISUNG_ARTEN, KI_ANWEISUNG_MAX, KI_ANWEISUNG_TITEL, KI_GESAMT_MAX_MS, KI_GRATIS_ROUTER, KI_MODELLE_JE_RUNDE, KI_MODELLE_MAX, KI_ZEIT_MAX_S, KI_ZEIT_MIN_S, KI_ZEIT_OPENROUTER_S, KI_ZEIT_SCHUL_S, kiModelleAusText } from "../shared/api-types";
import { api, errorMessage } from "../api";
import { ENERGIEN } from "../content/physik/energie";
import type { EnergyForm } from "../content/types";
import { ConfirmDialog, ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { Empty } from "@schule/kern/src/ui/layout";
import { Select } from "@schule/kern/src/ui/Select";
import { useUngespeichert } from "@schule/kern/src/ui/ungespeichert";
import { KiSaetze } from "./KiSaetze";
import { Entscheiden, UndoLeiste, type UndoInfo } from "./KiEntscheiden";
import "@schule/luecken/src/ui/workshop/ai/ai.css";
import "./ki-freitext.css";

const fmt = (n: number) => n.toLocaleString("de-DE");
const ANBIETER: { value: KiAnbieterWahl; label: string }[] = [
  { value: "schul", label: "Schul-KI (eigener Server)" },
  { value: "openrouter", label: "OpenRouter (extern)" },
  { value: "aus", label: "Aus (vier Karten)" },
];
/** Eingabe → ganze Zahl ab 0 (leer = 0 = unbegrenzt), sonst null */
const zahl = (text: string): number | null => {
  const t = text.trim().replace(/\./g, "");
  if (!t) return 0;
  return /^\d{1,9}$/.test(t) ? Number(t) : null;
};

// ---------------------------------------------------------------------------
// Verwaltung

export function KiAdmin() {
  const [data, setData] = useState<KiAdminAntwort | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    setError(null);
    try { setData(await api.kiAdmin()); } catch (err) { setError(errorMessage(err)); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  return (
    <div className="ai-admin ki-admin">
      <div className="notice notice-info ai-privacy-note">
        <p><strong>Datenschutz:</strong> Es geht nur der gefilterte Gerätename an den Anbieter, ohne Namen, Klasse oder Zeit. Kostenlose Modelle können Eingaben speichern und für ihr Training nutzen. Bekannte Geräte beurteilt die App selbst, die KI wird nur für Namen gefragt, die sie nicht kennt.</p>
      </div>
      {error && <ErrorBox message={error} onRetry={() => void load()} />}
      {!data && !error && <Loading />}
      {data && <Einstellungen data={data} onSaved={setData} />}
      {data && <Anweisungen data={data} onSaved={setData} />}
      {data && <Zaehler data={data} />}
      {data && <Protokoll />}
    </div>
  );
}

/** Beispiele zum Ausprobieren, wie ein Kind sie tippen könnte */
const PROBE_BEISPIEL: Record<KiAnweisungArt, string> = {
  geraet: "Schokoriegel",
  wandler: "Der Mixer braucht Strom und dreht sich dann. Er wird auch warm.",
  erhaltung: "Die Energie ist jetzt Wärme im Boden und in der Luft.",
};
const ANWEISUNG_ERKLAERUNG: Record<KiAnweisungArt, string> = {
  geraet: "Die KI ordnet einen unbekannten Namen ein (Gerät mit Energie hinein und Ziel, oder Speicher). Ob das zur Frage passt, prüft danach die App.",
  wandler: "Die KI schreibt nur heraus, welche Energiearten der Satz nennt. Ob das richtig ist, entscheidet danach die App nach festen Regeln.",
  erhaltung: "Die KI schreibt nur heraus, wo die Energie laut Satz steckt und in welcher Form. Ob das richtig ist, entscheidet danach die App nach festen Regeln.",
};
const texteVon = (data: KiAdminAntwort) => Object.fromEntries(KI_ANWEISUNG_ARTEN.map((a) => [a, data.anweisungen[a].text])) as Record<KiAnweisungArt, string>;

function Anweisungen({ data, onSaved }: { data: KiAdminAntwort; onSaved: (d: KiAdminAntwort) => void }) {
  const [art, setArt] = useState<KiAnweisungArt>("geraet");
  const [entwurf, setEntwurf] = useState(() => texteVon(data));
  const gespeichert = JSON.stringify(texteVon(data));
  // nach dem Speichern (auch in einem anderen Abschnitt) gelten die Texte vom Server
  useEffect(() => { setEntwurf(JSON.parse(gespeichert) as Record<KiAnweisungArt, string>); }, [gespeichert]);
  useUngespeichert(JSON.stringify(entwurf) !== gespeichert);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [beispiel, setBeispiel] = useState(PROBE_BEISPIEL);
  const [probe, setProbe] = useState<{ ok: boolean; text: string; roh?: string } | null>(null);
  const info = data.anweisungen[art];
  const geaendert = entwurf[art] !== info.text;
  const istStandard = entwurf[art].trim() === info.standard.trim();

  async function speichern() {
    setBusy(true);
    setMessage(null);
    try {
      onSaved(await api.updateKiAdmin({ anweisungen: { [art]: istStandard ? null : entwurf[art] } }));
      setMessage({ ok: true, text: istStandard ? "Gespeichert. Es gilt wieder der Standard." : "Gespeichert. Neue Namen und Sätze fragt die KI ab jetzt mit dieser Anweisung." });
    } catch (err) {
      setMessage({ ok: false, text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  async function ausprobieren() {
    setBusy(true);
    setProbe(null);
    try {
      const t = await api.kiProbe({ art, text: beispiel[art], anweisung: entwurf[art] });
      if (t.status === "ok") setProbe({ ok: true, text: `Die KI liest: ${t.gelesen ?? "eine Antwort"} (${t.modell}, ${sek(t.ms)} s)`, roh: t.roh });
      else setProbe({ ok: false, text: `${t.status === "offen" ? "Die Antwort war nicht brauchbar." : "Keine Verbindung."}${t.ursache ? ` Ursache: ${t.ursache}.` : ""}`, roh: t.roh });
    } catch (err) {
      setProbe({ ok: false, text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="section ai-section" aria-labelledby="ki-anw-h">
      <h2 id="ki-anw-h" className="section-title">Anweisungen an die KI</h2>
      <p className="muted small-print">Hier steht, was die KI zu jeder Aufgabe gesagt bekommt. Die erlaubten Energiearten und der Schutz vor Anweisungen im Text der Kinder werden immer angehängt und lassen sich nicht ändern.</p>
      <div className="ki-anw-wahl" role="group" aria-label="Aufgabe">
        {KI_ANWEISUNG_ARTEN.map((a) => (
          <button key={a} type="button" className={`button small ${a === art ? "primary" : "secondary"}`} aria-pressed={a === art} onClick={() => { setArt(a); setMessage(null); setProbe(null); }}>
            {KI_ANWEISUNG_TITEL[a]}{data.anweisungen[a].eigen ? " (eigene)" : ""}
          </button>
        ))}
      </div>
      <p className="small-print">{ANWEISUNG_ERKLAERUNG[art]}</p>
      <label className="field">
        <span>Anweisung {info.eigen ? <span className="ki-marke">eigene Fassung</span> : <span className="ki-marke gratis">Standard</span>}</span>
        <textarea className="ki-anweisung" rows={18} maxLength={KI_ANWEISUNG_MAX} spellCheck value={entwurf[art]} onChange={(event) => setEntwurf({ ...entwurf, [art]: event.target.value })} />
        <span className="muted small-print">{fmt(entwurf[art].length)} von {fmt(KI_ANWEISUNG_MAX)} Zeichen.</span>
      </label>
      <details className="ki-roh"><summary>Fester Teil (wird immer angehängt)</summary><pre>{info.fest}</pre></details>
      <div className="ai-save-row">
        <button type="button" className="button primary" disabled={busy || !geaendert} onClick={() => void speichern()}><Save size={20} aria-hidden="true" /> Speichern</button>
        <button type="button" className="button secondary" disabled={busy || istStandard} onClick={() => setEntwurf({ ...entwurf, [art]: info.standard })}><RefreshCw size={16} aria-hidden="true" /> Standard einsetzen</button>
        {geaendert && <button type="button" className="button ghost" disabled={busy} onClick={() => setEntwurf({ ...entwurf, [art]: info.text })}><X size={16} aria-hidden="true" /> Verwerfen</button>}
      </div>
      {message && <p className={message.ok ? "ai-saved" : "field-error"} role={message.ok ? "status" : "alert"}>{message.text}</p>}
      <fieldset className="ki-block">
        <legend>Ausprobieren</legend>
        <p className="muted small-print">Fragt den Hauptanbieter mit dem Text oben, auch wenn er noch nicht gespeichert ist. Zählt nicht gegen die Limits.</p>
        <div className="ki-eigen">
          <input type="text" aria-label="Beispiel, wie ein Kind es tippt" maxLength={500} value={beispiel[art]} onChange={(event) => setBeispiel({ ...beispiel, [art]: event.target.value })} />
          <button type="button" className="button secondary small" disabled={busy || !beispiel[art].trim()} onClick={() => void ausprobieren()}><Sparkles size={16} aria-hidden="true" /> Ausprobieren</button>
        </div>
        {probe && <p className={probe.ok ? "ai-saved" : "field-error"} role={probe.ok ? "status" : "alert"}>{probe.text}</p>}
        {probe?.roh && <details className="ki-roh"><summary>Antwort des Modells (gekürzt)</summary><pre>{probe.roh}</pre></details>}
      </fieldset>
    </section>
  );
}

const ANBIETER_NAME: Record<KiAnbieterArt, string> = { schul: "Schul-KI", openrouter: "OpenRouter" };
const GRUND_TEXT: Record<string, string> = {
  "429": "OpenRouter oder die Schul-KI meldet zu viele Anfragen.",
  "5xx": "Der Anbieter hat einen Fehler gemeldet.",
  zeit: "Der Anbieter hat nicht rechtzeitig geantwortet.",
  netz: "Der Anbieter ist nicht erreichbar (Adresse prüfen).",
  http: "Der Anbieter hat die Anfrage abgelehnt (oft ein falscher Schlüssel).",
  antwort: "Die Antwort war nicht brauchbar.",
};
const sek = (ms: number) => (ms / 1000).toLocaleString("de-DE", { maximumFractionDigits: 1 });
const MAX_ZEIGEN = 40;

/** Schlüssel eines Anbieters: gesetzt (Ersetzen, Löschen) oder Eingabe; getrennt für jeden Anbieter */
function SchluesselFeld({ id, titel, info, wert, onWert, onLoeschen }: {
  id: string; titel: string; info: KiSchluesselInfo; wert: string; onWert: (w: string) => void; onLoeschen: () => void;
}) {
  const [ersetzen, setErsetzen] = useState(false);
  return (
    <div className="field ai-key">
      <span id={id}>Schlüssel</span>
      {info.gesetzt && !ersetzen ? (
        <div className="ai-key-set">
          <span className="ai-key-badge"><KeyRound size={16} aria-hidden="true" /> gesetzt {info.hinweis ?? ""}</span>
          <button type="button" className="button secondary small" onClick={() => setErsetzen(true)}>Ersetzen</button>
          <button type="button" className="button secondary small danger-text" aria-label={`Schlüssel der ${titel} löschen`} onClick={onLoeschen}><Trash2 size={16} aria-hidden="true" /> Löschen</button>
        </div>
      ) : (
        <div className="ai-key-set">
          <input type="password" autoComplete="off" spellCheck={false} aria-labelledby={id} value={wert} onChange={(event) => onWert(event.target.value)} placeholder="Schlüssel einfügen" />
          {ersetzen && <button type="button" className="button secondary small" onClick={() => { setErsetzen(false); onWert(""); }}>Abbrechen</button>}
        </div>
      )}
    </div>
  );
}

/** Verbindung testen (feste Testeingabe, zählt nicht gegen Limits) */
function TestKnopf({ art, bereit }: { art: KiAnbieterArt; bereit: boolean }) {
  const [busy, setBusy] = useState(false);
  const [ergebnis, setErgebnis] = useState<{ ok: boolean; text: string; roh?: string } | null>(null);
  async function test() {
    setBusy(true);
    setErgebnis(null);
    try {
      const t = await api.kiTest(art);
      if (t.status === "ok") setErgebnis({ ok: true, text: `Verbindung steht. Modell: ${t.modell}, Dauer: ${sek(t.ms)} s. Auf „${t.eingabe}“ kam: ${t.ergebnis ?? "eine Antwort"}.` });
      else if (t.status === "offen") setErgebnis({ ok: false, text: `Der Anbieter antwortet, aber die Antwort war nicht brauchbar (Modell: ${t.modell}, Dauer: ${sek(t.ms)} s). Ursache: ${t.ursache ?? "unbekannt"}.`, roh: t.roh });
      else setErgebnis({ ok: false, text: `${GRUND_TEXT[t.grund ?? ""] ?? "Keine Verbindung."}${t.ursache ? ` Ursache: ${t.ursache}.` : ""} (Dauer: ${sek(t.ms)} s)`, roh: t.roh });
    } catch (err) {
      setErgebnis({ ok: false, text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="ki-test">
      <button type="button" className="button secondary small" disabled={busy || !bereit} onClick={() => void test()}>
        <Plug size={16} aria-hidden="true" /> {busy ? "Teste …" : "Verbindung testen"}
      </button>
      {!bereit && <span className="muted small-print">Trag zuerst einen Schlüssel ein und speichere.</span>}
      {ergebnis && <p className={ergebnis.ok ? "ai-saved" : "field-error"} role={ergebnis.ok ? "status" : "alert"}>{ergebnis.text}</p>}
      {ergebnis?.roh && <details className="ki-roh" open><summary>Antwort des Modells (gekürzt)</summary><pre>{ergebnis.roh}</pre></details>}
    </div>
  );
}

function Einstellungen({ data, onSaved }: { data: KiAdminAntwort; onSaved: (d: KiAdminAntwort) => void }) {
  const s: KiAdminEinstellungen = data.einstellungen;
  const [anbieter, setAnbieter] = useState<KiAnbieterWahl>(s.anbieter);
  const [ersatz, setErsatz] = useState<KiErsatzWahl>(s.ersatz);
  const [liste, setListe] = useState<string[]>(() => kiModelleAusText(s.modell).slice(0, KI_MODELLE_MAX));
  const [eigenes, setEigenes] = useState("");
  const [suche, setSuche] = useState("");
  const [nurGratis, setNurGratis] = useState(false);
  const [live, setLive] = useState<KiModelleAntwort>({ modelle: data.modelle, quelle: "vorschlag" });
  const [url, setUrl] = useState(s.url);
  const [orUrl, setOrUrl] = useState(s.openrouterUrl);
  const [zeitSchul, setZeitSchul] = useState(String(s.zeitSchul));
  const [zeitOr, setZeitOr] = useState(String(s.zeitOpenrouter));
  const [monat, setMonat] = useState(s.monatslimitJeKind ? String(s.monatslimitJeKind) : "");
  const [tag, setTag] = useState(s.tageslimit ? String(s.tageslimit) : "");
  const [neuerSchluessel, setNeuerSchluessel] = useState<Record<KiAnbieterArt, string>>({ schul: "", openrouter: "" });
  const [loeschen, setLoeschen] = useState<KiAnbieterArt | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  // Live-Liste von OpenRouter (der Server speichert sie eine Stunde und nimmt sonst die festen Vorschläge)
  useEffect(() => {
    let weg = false;
    api.kiModelle().then((l) => { if (!weg) setLive(l); }).catch(() => { /* feste Vorschläge bleiben */ });
    return () => { weg = true; };
  }, []);

  const info = (id: string) => live.modelle.find((m) => m.id === id) ?? data.modelle.find((m) => m.id === id);
  const modellName = (id: string) => info(id)?.name ?? id;
  const alleGratis = liste.length > 0 && liste.every((id) => info(id)?.kostenlos ?? id.endsWith(":free"));
  const voll = liste.length >= KI_MODELLE_MAX;
  const treffer = useMemo(() => {
    const q = suche.trim().toLowerCase();
    return live.modelle.filter((m) => (!nurGratis || m.kostenlos) && !liste.includes(m.id) && (!q || m.id.toLowerCase().includes(q) || m.name.toLowerCase().includes(q)));
  }, [live, suche, nurGratis, liste]);
  const eigenesOk = !!eigenes.trim() && !/[\s,]/.test(eigenes.trim()) && !liste.includes(eigenes.trim());
  function hinzufuegen(id: string) {
    if (voll || liste.includes(id)) return;
    setListe([...liste, id]);
  }
  function verschiebe(i: number, d: -1 | 1) {
    const l = [...liste];
    [l[i], l[i + d]] = [l[i + d], l[i]];
    setListe(l);
  }
  const ersatzOptionen: { value: KiErsatzWahl; label: string }[] = [
    { value: "kein", label: "Kein Ersatz" },
    ...(["schul", "openrouter"] as const).filter((a) => a !== anbieter).map((a) => ({ value: a as KiErsatzWahl, label: `${ANBIETER_NAME[a]} als Ersatz` })),
  ];
  const ersatzWert: KiErsatzWahl = anbieter === "aus" || ersatz === anbieter ? "kein" : ersatz;

  async function speichern(extra: KiAdminUpdate = {}, okText = "Gespeichert.") {
    const m = zahl(monat), t = zahl(tag);
    if (m === null || t === null) return setMessage({ ok: false, text: "Bitte ganze Zahlen eintragen (leer = unbegrenzt)." });
    const zs = Number(zeitSchul.trim()), zo = Number(zeitOr.trim());
    for (const [z, was] of [[zs, "Schul-KI"], [zo, "OpenRouter"]] as const) {
      if (!Number.isInteger(z) || z < KI_ZEIT_MIN_S || z > KI_ZEIT_MAX_S) return setMessage({ ok: false, text: `Zeitlimit ${was}: bitte ganze Sekunden von ${KI_ZEIT_MIN_S} bis ${KI_ZEIT_MAX_S}.` });
    }
    setBusy(true);
    setMessage(null);
    try {
      const next = await api.updateKiAdmin({
        anbieter, ersatz: ersatzWert, monatslimitJeKind: m, tageslimit: t,
        modell: liste.join(",") || data.standardModell,
        url: url.trim() || data.standardUrl,
        openrouterUrl: orUrl.trim() || data.standardOpenrouterUrl,
        zeitSchul: zs, zeitOpenrouter: zo,
        ...(neuerSchluessel.schul.trim() ? { schluesselSchul: neuerSchluessel.schul.trim() } : {}),
        ...(neuerSchluessel.openrouter.trim() ? { schluesselOpenrouter: neuerSchluessel.openrouter.trim() } : {}),
        ...extra,
      });
      onSaved(next);
      setNeuerSchluessel({ schul: "", openrouter: "" });
      setMessage({ ok: true, text: okText });
    } catch (err) {
      setMessage({ ok: false, text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  }
  function absenden(event: React.FormEvent) {
    event.preventDefault();
    void speichern();
  }
  const setzeSchluessel = (art: KiAnbieterArt) => (w: string) => setNeuerSchluessel((alt) => ({ ...alt, [art]: w }));

  return (
    <section className="section ai-section" aria-labelledby="ki-einst-h">
      <h2 id="ki-einst-h" className="section-title">Anbieter und Limits</h2>
      <p className={"ki-lage " + (data.grund ? "aus" : "an")} role="status">
        {data.grund ? <><Pause size={16} aria-hidden="true" /> {data.grund}</> : <><Play size={16} aria-hidden="true" /> Läuft. Unbekannte Geräte beurteilt die KI.</>}
      </p>
      <form className="form ki-form" onSubmit={absenden}>
        <div className="field">
          <span id="ki-anbieter">Hauptanbieter</span>
          <Select<KiAnbieterWahl> aria-labelledby="ki-anbieter" wide value={anbieter} onChange={setAnbieter} options={ANBIETER} />
        </div>
        {anbieter !== "aus" && (
          <div className="field">
            <span id="ki-ersatz">Ersatz-Anbieter</span>
            <Select<KiErsatzWahl> aria-labelledby="ki-ersatz" wide value={ersatzWert} onChange={setErsatz} options={ersatzOptionen} />
            <span className="muted small-print">Fällt der Hauptanbieter aus (Fehler, Zeitüberschreitung oder automatische Pause), fragt der Ersatz. Beide Anbieter brauchen dafür einen Schlüssel. Der ganze Weg dauert höchstens {KI_GESAMT_MAX_MS / 1000} Sekunden.</span>
          </div>
        )}

        <fieldset className="ki-block">
          <legend>Schul-KI (eigener Server)</legend>
          <label className="field">
            <span>Adresse der Schul-KI-API</span>
            <input value={url} onChange={(event) => setUrl(event.target.value)} inputMode="url" autoComplete="off" spellCheck={false} placeholder={data.standardUrl} />
            <span className="muted small-print">Standard ist <code>{data.standardUrl}</code> im gemeinsamen Docker-Netz. Nur hier sind private Adressen und http erlaubt.</span>
          </label>
          <label className="field">
            <span>Zeitlimit in Sekunden</span>
            <input inputMode="numeric" value={zeitSchul} onChange={(event) => setZeitSchul(event.target.value)} aria-describedby="ki-zeit-schul-h" />
            <span id="ki-zeit-schul-h" className="muted small-print">{KI_ZEIT_MIN_S} bis {KI_ZEIT_MAX_S}, Standard {KI_ZEIT_SCHUL_S}. Der lokale Server braucht für neue Fragen oft 7 bis 8 Sekunden.</span>
          </label>
          <SchluesselFeld id="ki-key-schul" titel="Schul-KI" info={s.schluessel.schul} wert={neuerSchluessel.schul} onWert={setzeSchluessel("schul")} onLoeschen={() => setLoeschen("schul")} />
          <TestKnopf art="schul" bereit={s.schluessel.schul.gesetzt} />
        </fieldset>

        <fieldset className="ki-block">
          <legend>OpenRouter (extern)</legend>
          <label className="field">
            <span>Adresse von OpenRouter</span>
            <input value={orUrl} onChange={(event) => setOrUrl(event.target.value)} inputMode="url" autoComplete="off" spellCheck={false} placeholder={data.standardOpenrouterUrl} />
            <span className="muted small-print">Standard ist <code>{data.standardOpenrouterUrl}</code>. Erlaubt sind nur öffentliche https-Adressen.</span>
          </label>
          <label className="field">
            <span>Zeitlimit in Sekunden</span>
            <input inputMode="numeric" value={zeitOr} onChange={(event) => setZeitOr(event.target.value)} aria-describedby="ki-zeit-or-h" />
            <span id="ki-zeit-or-h" className="muted small-print">{KI_ZEIT_MIN_S} bis {KI_ZEIT_MAX_S}, Standard {KI_ZEIT_OPENROUTER_S}.</span>
          </label>
          <SchluesselFeld id="ki-key-or" titel="OpenRouter" info={s.schluessel.openrouter} wert={neuerSchluessel.openrouter} onWert={setzeSchluessel("openrouter")} onLoeschen={() => setLoeschen("openrouter")} />
          <TestKnopf art="openrouter" bereit={s.schluessel.openrouter.gesetzt} />

          <div className="field">
            <span id="ki-modell">Modelle in Reihenfolge</span>
            {liste.length === 0 ? (
              <span className="muted small-print">Noch keins gewählt, dann gilt {modellName(data.standardModell)}.</span>
            ) : (
              <ol className="ki-modelle" aria-labelledby="ki-modell">
                {liste.map((id, i) => (
                  <li key={id}>
                    <span>{i === 0 ? "Zuerst: " : "Danach: "}{modellName(id)}{modellName(id) !== id && <> <code>{id}</code></>}</span>
                    <button type="button" className="button ghost small icon-only" aria-label={`${modellName(id)} nach oben`} disabled={i === 0} onClick={() => verschiebe(i, -1)}><ArrowUp size={16} aria-hidden="true" /></button>
                    <button type="button" className="button ghost small icon-only" aria-label={`${modellName(id)} nach unten`} disabled={i === liste.length - 1} onClick={() => verschiebe(i, 1)}><ArrowDown size={16} aria-hidden="true" /></button>
                    <button type="button" className="button ghost small icon-only" aria-label={`${modellName(id)} entfernen`} onClick={() => setListe(liste.filter((x) => x !== id))}><Trash2 size={16} aria-hidden="true" /></button>
                  </li>
                ))}
              </ol>
            )}
          </div>
          <div className="field ki-modellwahl">
            <span id="ki-modell-suche">Modell hinzufügen</span>
            <input type="search" value={suche} onChange={(event) => setSuche(event.target.value)} autoComplete="off" spellCheck={false} aria-labelledby="ki-modell-suche" placeholder="Suchen, z. B. gemma oder free" />
            <label className="ki-gratis"><input type="checkbox" checked={nurGratis} onChange={(event) => setNurGratis(event.target.checked)} /> Nur kostenlose Modelle</label>
            <ul className="ki-treffer" aria-label="Gefundene Modelle">
              {treffer.slice(0, MAX_ZEIGEN).map((m) => (
                <li key={m.id}>
                  <span className="ki-treffer-name">{m.name}{m.name !== m.id && <> <code>{m.id}</code></>}</span>
                  {m.kostenlos ? <span className="ki-marke gratis">kostenlos</span> : <span className="ki-marke geld">kostet Geld</span>}
                  <button type="button" className="button secondary small icon-only" aria-label={`${m.name} zur Liste hinzufügen`} disabled={voll} onClick={() => hinzufuegen(m.id)}><Plus size={16} aria-hidden="true" /></button>
                </li>
              ))}
              {treffer.length === 0 && <li className="muted small-print">Kein Modell gefunden.</li>}
            </ul>
            {treffer.length > MAX_ZEIGEN && <span className="muted small-print">{treffer.length - MAX_ZEIGEN} weitere. Grenze die Suche ein.</span>}
            <div className="ki-eigen">
              <input value={eigenes} onChange={(event) => setEigenes(event.target.value)} autoComplete="off" spellCheck={false} aria-label="Eigene Modell-ID bei OpenRouter" placeholder="Eigene Modell-ID: anbieter/modell:free" />
              <button type="button" className="button secondary small" disabled={!eigenesOk || voll} onClick={() => { hinzufuegen(eigenes.trim()); setEigenes(""); }}><Plus size={16} aria-hidden="true" /> Hinzufügen</button>
            </div>
            <span className="muted small-print">
              {live.quelle === "live" ? "Liste live von OpenRouter (eine Stunde zwischengespeichert). " : "OpenRouter-Liste gerade nicht erreichbar, es gelten die festen Vorschläge. "}
              Die Modelle werden von oben nach unten probiert, jeweils {KI_MODELLE_JE_RUNDE} auf einmal. Antwortet keins davon oder ist die Antwort unbrauchbar, kommen die nächsten {KI_MODELLE_JE_RUNDE} dran. Höchstens {KI_MODELLE_MAX} Modelle; das Zeitlimit gilt je Runde.
              „{modellName(KI_GRATIS_ROUTER)}“ eignet sich allein oder als letztes Modell. Protokolliert wird das Modell, das wirklich geantwortet hat.{" "}
              {alleGratis ? "Kostenlose Modelle können Eingaben speichern. " : "Mindestens ein Modell kostet Geld, setz deshalb ein Monatslimit je Kind. "}
              OpenRouter ist ein externer Dienst. Seine Urteile zählen sofort, du kannst sie unter „KI-Antworten“ nachprüfen und korrigieren.
            </span>
          </div>
        </fieldset>

        <fieldset className="ki-block">
          <legend>Limits</legend>
          <div className="ki-limits">
            <label className="field">
              <span>Monatslimit je Kind (Anfragen an die KI)</span>
              <input inputMode="numeric" value={monat} onChange={(event) => setMonat(event.target.value)} placeholder="unbegrenzt" />
            </label>
            <label className="field">
              <span>Tageslimit für alle zusammen</span>
              <input inputMode="numeric" value={tag} onChange={(event) => setTag(event.target.value)} placeholder="unbegrenzt" />
            </label>
          </div>
          <p className="muted small-print">Leer oder 0 = unbegrenzt. Gezählt werden nur echte Aufrufe der Modelle; die feste Gerätetabelle, früher beurteilte Namen und der Verbindungstest kosten nichts. Ist ein Limit erreicht, sehen die Kinder vier Auswahlkarten statt des Eingabefelds.</p>
        </fieldset>
        <p className="muted small-print">„Verbindung testen“ prüft die gespeicherten Einstellungen. Speichere also zuerst, wenn Adresse oder Schlüssel neu sind.</p>
        <div className="ai-save-row">
          <button type="submit" className="button primary" disabled={busy}><Save size={20} aria-hidden="true" /> Speichern</button>
          {message && <p className={message.ok ? "ai-saved" : "field-error"} role={message.ok ? "status" : "alert"}>{message.text}</p>}
        </div>
      </form>
      {loeschen && (
        <ConfirmDialog
          title={`Schlüssel der ${ANBIETER_NAME[loeschen]} löschen?`} text="Danach beurteilt dieser Anbieter nichts mehr. Ist kein anderer Anbieter eingerichtet, sehen die Kinder die Auswahlkarten, bis ein neuer Schlüssel eingetragen ist."
          confirmLabel="Löschen" danger onCancel={() => setLoeschen(null)}
          onConfirm={() => { const art = loeschen; setLoeschen(null); void speichern(art === "schul" ? { schluesselSchul: null } : { schluesselOpenrouter: null }, "Schlüssel gelöscht."); }}
        />
      )}
    </section>
  );
}

function Zaehler({ data }: { data: KiAdminAntwort }) {
  const z = data.zaehler;
  const l = data.einstellungen;
  return (
    <section className="section ai-section" aria-labelledby="ki-zaehler-h">
      <h2 id="ki-zaehler-h" className="section-title">Zähler</h2>
      <dl className="ki-zaehler">
        <div><dt>Aufrufe heute</dt><dd>{fmt(z.heute)}{l.tageslimit > 0 && <span className="muted"> von {fmt(l.tageslimit)}</span>}</dd></div>
        <div><dt>Aufrufe im Monat</dt><dd>{fmt(z.monat)}</dd></div>
        <div><dt>Kinder, die im Monat die KI nutzten</dt><dd>{fmt(z.kinderMonat)}</dd></div>
        <div><dt>Höchste Zahl an Aufrufen eines Kindes im Monat</dt><dd>{fmt(z.meistMonat)}{l.monatslimitJeKind > 0 && <span className="muted"> von {fmt(l.monatslimitJeKind)}</span>}</dd></div>
        <div><dt>Automatische Pause bei Störungen</dt><dd>{data.schalter === "zu" ? "aus" : data.schalter === "offen" ? "aktiv" : "prüft gerade"}</dd><dd className="muted small-print ki-pause-text">Antwortet der Anbieter mehrmals nicht, pausiert der KI-Freitext kurz und die Kinder wählen aus vier Karten. Danach geht es von selbst weiter.</dd></div>
      </dl>
    </section>
  );
}

/** Protokoll der letzten 100 KI-Aufrufe (nur im Speicher des Servers; ohne Namen der Kinder, ohne Schlüssel) */
function Protokoll() {
  const [liste, setListe] = useState<KiProtokollEintrag[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const laden = useCallback(async () => {
    setBusy(true);
    setError(null);
    try { setListe((await api.kiProtokoll()).eintraege); } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  }, []);
  useEffect(() => { void laden(); }, [laden]);
  const zeit = (iso: string) => new Date(iso).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
  return (
    <section className="section ai-section" aria-labelledby="ki-protokoll-h">
      <h2 id="ki-protokoll-h" className="section-title">Protokoll</h2>
      <p className="muted small-print">Die letzten 100 Aufrufe der KI, neueste oben. Das Protokoll liegt nur im Speicher und ist nach einem Neustart des Servers leer. Es enthält den eingegebenen Gerätenamen, aber keine Namen, Klassen oder Schlüssel.</p>
      <div className="ki-protokoll-kopf">
        <button type="button" className="button secondary small" disabled={busy} onClick={() => void laden()}>
          <RefreshCw size={16} aria-hidden="true" /> {busy ? "Lade …" : "Aktualisieren"}
        </button>
      </div>
      {error && <ErrorBox message={error} onRetry={() => void laden()} />}
      {liste && !liste.length && <p className="muted">Noch keine Aufrufe seit dem Start.</p>}
      {liste && liste.length > 0 && (
        <ul className="ki-protokoll">
          {liste.map((e) => (
            <li key={e.id} className={`ki-prot ${e.ergebnis}`}>
              <details>
                <summary>
                  <span className={`ki-prot-marke ${e.ergebnis}`}>{e.ergebnis === "ok" ? "ok" : e.ergebnis === "offen" ? "offen" : "Fehler"}</span>
                  <span className="ki-prot-zeit">{zeit(e.zeit)}</span>
                  <span className="ki-prot-geraet">„{e.geraet}“</span>
                  <span className="ki-prot-grund">{e.ergebnis === "ok" ? "Antwort lesbar" : e.grund}</span>
                </summary>
                <dl className="ki-prot-details">
                  <div><dt>Anbieter</dt><dd>{e.anbieter === "schul-ki" ? "Schul-KI" : "OpenRouter"}{e.quelle === "test" ? " (Verbindungstest)" : ""}</dd></div>
                  <div><dt>Angefragt</dt><dd>{e.angefragt.join(", ")}</dd></div>
                  <div><dt>Geantwortet</dt><dd>{e.modell}</dd></div>
                  <div><dt>HTTP-Status</dt><dd>{e.httpStatus ?? "keiner"}</dd></div>
                  <div><dt>Dauer</dt><dd>{sek(e.dauerMs)} s</dd></div>
                  {e.ergebnis !== "ok" && <div><dt>Ursache</dt><dd>{e.grund}</dd></div>}
                </dl>
                {e.roh ? <><p className="small-print ki-prot-roh-titel">Rohantwort (gekürzt)</p><pre className="ki-prot-roh">{e.roh}</pre></> : <p className="muted small-print">Keine Rohantwort.</p>}
              </details>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Lehrkraft: KI-Antworten

/** Frage wie auf den Karten benannt: „Gerät: Eingang elektrische Energie, gesucht thermische Energie“ */
function frageKopf(f: GeraeteFrage): string {
  return f.art === "umwandlung" ? `Gerät: Eingang ${ENERGIEN[f.eingang].name}, gesucht ${ENERGIEN[f.ziel].name}` : `Speicher für ${ENERGIEN[f.energie].name}`;
}

const eingangText = (form: string | null) => (form && form in ENERGIEN ? ENERGIEN[form as EnergyForm].name : "keine");
const formen = (list: string[]) => (list.length ? list.map(eingangText).join(", ") : "nichts");

type Ansicht = "offen" | "entschieden" | "saetze";

export function KiAntworten({ onChanged }: { onChanged?: () => void }) {
  const [ansicht, setAnsicht] = useState<Ansicht>("offen");
  const status = ansicht === "entschieden" ? "entschieden" : "offen";
  const [data, setData] = useState<KiAntwortenListe | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [undo, setUndo] = useState<UndoInfo | null>(null);
  const [letzteOffen, setLetzteOffen] = useState<number | null>(null);
  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await api.kiAntworten(status));
      // Zähler „Offen“ in jedem Segment frisch: im Segment „Entschieden“ eigene Abfrage der offenen Karten
      if (status === "entschieden") api.kiAntworten("offen").then((o) => setLetzteOffen(o.gruppen.length)).catch(() => { /* Zähler ist nur ein Extra */ });
    } catch (err) { setError(errorMessage(err)); }
  }, [status]);
  useEffect(() => { setData(null); void load(); }, [load]);
  // Zähler und Liste aus derselben Zählung: sichtbar sind alle Karten im Segment „Offen“ (auch von der KI beurteilte zur Bestätigung)
  useEffect(() => { if (ansicht === "offen" && data) setLetzteOffen(data.gruppen.length); }, [ansicht, data]);
  const schliesse = useCallback(() => setUndo(null), []);
  /** neue Meldung ersetzt die alte; wie viele Entscheidungen davor schon ersetzt sind, zählt „davor“ */
  const melde = useCallback((info: UndoInfo | null) => setUndo((alt) => (info ? { ...info, davor: alt && info.rueckgaengig && !info.davor ? (alt.davor ?? 0) + 1 : info.davor } : null)), []);
  /** Stand vor der letzten Entscheidung je Antwort, für „Rückgängig“ auf der Karte (nach dem Neuladen wird er aus der Karte abgeleitet) */
  const vorherDavor = useRef(new Map<string, KiAntwortZurueck>());

  function entschieden(g: KiAntwortGruppe, v: "richtig" | "falsch", n: number, vorher: KiAntwortZurueck) {
    const kinder = g.kinder.length === 1 ? "1 Kind" : `${g.kinder.length} Kinder`;
    onChanged?.();
    void load();
    vorherDavor.current.set(g.verdictId, vorher);
    melde({
      id: Date.now(),
      text: `„${g.text}“ gilt jetzt als ${v}, für ${kinder} jetzt und für gleiche Antworten künftig. ${n === 0 ? "Es gibt keine neue Mitteilung." : n === 1 ? "Ein Kind bekommt eine Mitteilung." : `${n} Kinder bekommen eine Mitteilung.`} „Rückgängig“ nimmt das für alle zurück.`,
      rueckgaengig: async () => {
        await api.kiAntwortZurueck(g.verdictId, vorher);
        onChanged?.();
        void load();
        return n > 0 ? "Zurückgenommen. Ungelesene Mitteilungen sind gelöscht, gelesene bleiben." : "Zurückgenommen.";
      },
    });
  }
  /** Karte zurück auf den Stand vor der Entscheidung: gemerkter Stand, sonst das Urteil der KI vom Server (vKi, quelleKi), nur bei alten Zeilen aus der Karte abgeleitet */
  async function zurueckKarte(g: KiAntwortGruppe) {
    const gemerkt = vorherDavor.current.get(g.verdictId);
    const ableitung: KiAntwortZurueck = g.vKi
      ? { v: g.vKi, begruendung: null, status: "offen", quelle: g.quelleKi ?? "ki" }
      : { v: g.status === "korrigiert" ? (g.v === "richtig" ? "falsch" : "richtig") : g.einordnung ? g.v : "offen", begruendung: null, status: "offen", quelle: "ki" };
    await api.kiAntwortZurueck(g.verdictId, g.vKi ? ableitung : gemerkt ?? ableitung);
    vorherDavor.current.delete(g.verdictId);
    onChanged?.();
    await load();
  }
  const gruppenAnzahl = data?.gruppen.length ?? 0;
  const ohneUrteil = (data?.gruppen ?? []).filter((g) => g.v === "offen").length;
  // Antworten je Kind über alle Gruppen (dieselbe Zählung wie die Karten)
  const jeKind = useMemo(() => {
    const m = new Map<string, { id: string; name: string; offen: number }>();
    for (const g of data?.gruppen ?? []) for (const k of g.kinder) { const x = m.get(k.id) ?? { id: k.id, name: k.name, offen: 0 }; x.offen += 1; m.set(k.id, x); }
    return [...m.values()].sort((a, b) => b.offen - a.offen || a.name.localeCompare(b.name, "de"));
  }, [data]);
  const offenZahl = ansicht === "offen" && data ? gruppenAnzahl : letzteOffen ?? data?.offen ?? 0;
  // gleiche Frage zusammen, die Fragen mit den meisten Kindern zuerst
  const fragen = useMemo(() => {
    const map = new Map<string, { frage: string; gruppen: KiAntwortGruppe[]; kinder: number }>();
    for (const g of data?.gruppen ?? []) {
      const f = map.get(g.frageText) ?? { frage: g.frageText, gruppen: [], kinder: 0 };
      f.gruppen.push(g);
      f.kinder += g.kinder.length;
      map.set(g.frageText, f);
    }
    return [...map.values()].sort((a, b) => b.kinder - a.kinder);
  }, [data]);
  return (
    <div className="reports ki-antworten">
      <div className="reports-filters">
        <div className="seg" role="group" aria-label="Anzeige">
          <button type="button" className={ansicht === "offen" ? "on" : ""} aria-pressed={ansicht === "offen"} onClick={() => setAnsicht("offen")}>
            Offen{offenZahl > 0 && <span className="tabs-count">{offenZahl}</span>}
          </button>
          <button type="button" className={ansicht === "entschieden" ? "on" : ""} aria-pressed={ansicht === "entschieden"} onClick={() => setAnsicht("entschieden")}>Entschieden</button>
          <button type="button" className={ansicht === "saetze" ? "on" : ""} aria-pressed={ansicht === "saetze"} onClick={() => setAnsicht("saetze")}>
            Sätze{data && data.saetzeUngeprueft > 0 && <span className="tabs-count" title="falsch oder nicht lesbar, noch ungeprüft">{data.saetzeUngeprueft}</span>}
          </button>
        </div>
      </div>
      {undo && <UndoLeiste info={undo} onClose={schliesse} />}
      {ansicht === "saetze" ? (
        <KiSaetze onChanged={() => { onChanged?.(); void load(); }} onUndo={melde} />
      ) : (
        <>
          <div className="ki-hilfe muted small-print">
            <p>Antworten bei „Nenne ein Gerät“, die nicht in der festen Liste stehen. Ein Klick entscheidet für alle gleichen Antworten, jetzt und bei künftigen Kindern.</p>
            <ul>
              <li>Das Kind bekommt eine Mitteilung, wenn sich das Urteil ändert oder du einen Grund schreibst. Der Lernstand ändert sich hier nicht.</li>
              <li>„Rückgängig“ nimmt die Entscheidung für alle gleichen Antworten zurück, auch später auf der Karte. Ungelesene Mitteilungen werden gelöscht.</li>
            </ul>
          </div>
          {error && <ErrorBox message={error} onRetry={() => void load()} />}
          {!data && !error && <Loading />}
          {data && data.gruppen.length === 0 && (
            <Empty icon={<Sparkles size={28} />} title={status === "offen" ? "Hier erscheint etwas, sobald ein Kind ein Gerät nennt, das die Liste nicht kennt." : "Noch nichts entschieden."} />
          )}
          {data && gruppenAnzahl > 0 && status === "offen" && (
            <div className="ki-jekind">
              <p className="ki-offen-zahl"><strong>{gruppenAnzahl === 1 ? "1 Antwort offen" : `${gruppenAnzahl} Antworten offen`}</strong>
                <span className="muted small-print"> {ohneUrteil > 0 ? `${ohneUrteil} ohne Urteil der KI, ${gruppenAnzahl - ohneUrteil} von der KI beurteilt zum Bestätigen.` : "Alle von der KI beurteilt, du bestätigst oder korrigierst."}</span></p>
              <p className="muted small-print">Antworten je Kind:</p>
              <ul className="ki-chips ki-kinder" aria-label="Zähler je Kind">
                {jeKind.map((k) => <li key={k.id} className="ki-chip static" title="Zähler, kein Filter">{k.name}<span className="tabs-count">{k.offen}</span></li>)}
              </ul>
            </div>
          )}
          {fragen.map((f) => (
            <section key={f.frage} className="ki-frage-gruppe" aria-label={f.frage}>
              <h3 className="ki-frage-kopf">
                <span>Frage: {frageKopf(f.gruppen[0].frage)}</span>
                <span className="muted small-print">{f.gruppen.length === 1 ? "1 Antwort" : `${f.gruppen.length} Antworten`}, {f.kinder === 1 ? "1 Kind" : `${f.kinder} Kinder`}</span>
              </h3>
              <ul className="report-list">
                {f.gruppen.map((g) => <Antwort key={g.verdictId} gruppe={g} onDone={entschieden} onZurueck={() => zurueckKarte(g)} />)}
              </ul>
            </section>
          ))}
        </>
      )}
    </div>
  );
}

const KI_GRUENDE = ["dort keine Energie umgewandelt wird", "das Gerät diese Energie nicht aufnimmt", "das Gerät diese Energie nicht abgibt", "es kein Gerät ist"] as const;

/** Einordnung der KI in getrennten Zeilen (Eingang, Gibt ab, An die Umgebung) und ob sie zur Frage passt */
function Einordnung({ gruppe: g }: { gruppe: KiAntwortGruppe }) {
  const ki = g.einordnung;
  if (!ki) return <p className="muted small-print ki-meint">KI-Urteil: keine verwertbare Einordnung, die Antwort ist offen.</p>;
  const f = g.frage;
  const passt = f.art === "umwandlung" ? ki.istGeraet && ki.eingang === f.eingang && ki.ziel.includes(f.ziel) : ki.speicher === f.energie;
  const speicherOnly = !ki.istGeraet && !!ki.speicher;
  return (
    <div className="ki-einordnung">
      <p className="ki-meint">
        <strong>KI-Urteil:</strong>
        <span className={"ki-sicher " + (ki.sicher ? "ja" : "nein")}>{ki.sicher ? "sicher" : "unsicher"}</span>
        <span className={"ki-passt " + (passt ? "ja" : "nein")}>{passt ? "passt zur Frage" : "passt nicht zur Frage"}</span>
        <span className="muted small-print">{ki.modell}{ki.anbieter ? `, ${ki.anbieter}` : ""}</span>
      </p>
      {ki.istGeraet ? (
        <>
        <p className="small-print muted ki-las">Die KI las im Text des Kindes:</p>
        <dl className="ki-fakten ki-fakten-eng">
          <div><dt>Nimmt auf</dt><dd>{eingangText(ki.eingang)}</dd></div>
          <div><dt>Gibt ab</dt><dd>{formen(ki.ziel)}</dd></div>
          <div><dt>An die Umgebung</dt><dd>{formen(ki.umgebung)}</dd></div>
          {ki.speicher && <div><dt>Speichert</dt><dd>{eingangText(ki.speicher)}</dd></div>}
        </dl>
        </>
      ) : (
        <p className="small-print">{speicherOnly ? `Ein Speicher für ${eingangText(ki.speicher)}.` : "Weder Gerät noch Speicher."}</p>
      )}
    </div>
  );
}

function Antwort({ gruppe: g, onDone, onZurueck }: { gruppe: KiAntwortGruppe; onDone: (g: KiAntwortGruppe, v: "richtig" | "falsch", benachrichtigt: number, vorher: KiAntwortZurueck) => void; onZurueck: () => Promise<void> }) {
  async function senden(v: "richtig" | "falsch", text: string) {
    const vorher: KiAntwortZurueck = { v: g.v, begruendung: g.begruendung, status: g.status, quelle: g.quelle };
    const result = await api.kiEntscheiden(g.verdictId, { v, ...(v === "falsch" && text ? { text } : {}) });
    onDone(g, v, result.benachrichtigt, vorher);
  }
  const vorschau = (grund: string) => {
    const t = grund.replace(/[.!\s]+$/, "");
    return `„Deine Antwort ‚${g.text}‘ bei ‚Nenne ein Gerät‘ wurde nachgeprüft: Sie passt nicht${t ? `, weil ${t}` : ""}.“`;
  };
  return (
    <li className={"report-item ki-antwort" + (g.entschieden ? " done" : "")}>
      <div className="report-item-head">
        <span className="report-cat"><Sparkles size={14} aria-hidden="true" /> {g.entschieden ? "Entschieden" : g.v === "offen" ? "Noch offen" : "Von der KI beurteilt"}</span>
        <strong className="report-title ki-wort">„{g.text}“</strong>
        <span className="muted small-print report-when">{g.kinder.length === 1 ? "1 Kind" : `${g.kinder.length} Kinder`}: {g.kinder.map((k) => k.name).join(", ")}</span>
        {g.v !== "offen" && <span className={"badge " + (g.v === "richtig" ? "ok" : "")}>{g.entschieden ? "du" : "KI-Urteil"}: {g.v}</span>}
      </div>
      <Einordnung gruppe={g} />
      {g.begruendung && <p className="small-print"><strong>{g.entschieden ? "Dein Grund:" : "Die KI schrieb:"}</strong> {g.begruendung}</p>}
      <Entscheiden
        richtigAus={g.entschieden && g.v === "richtig"}
        falschAus={false}
        anfang={g.entschieden ? g.begruendung ?? "" : ""}
        gruende={KI_GRUENDE}
        ki={!g.entschieden && (g.v === "richtig" || g.v === "falsch") ? g.v : null}
        aktuell={g.entschieden && (g.v === "richtig" || g.v === "falsch") ? { v: g.v, text: `Entschieden von dir: ${g.v}${g.v === "falsch" ? (g.begruendung ? ", mit Grund" : ", ohne Grund") : ""}` } : null}
        reichweite={g.kinder.length === 1 ? "Gilt für 1 Kind jetzt und für gleiche Antworten künftig. „Rückgängig“ nimmt das für alle zurück." : `Gilt für ${g.kinder.length} Kinder jetzt und für gleiche Antworten künftig. „Rückgängig“ nimmt das für alle zurück.`}
        onZurueck={g.entschieden ? onZurueck : undefined}
        vorschau={vorschau}
        onSend={senden}
        falschPrompt="Warum passt es nicht? (Die Kinder sehen den Grund, kurz und ohne Namen. Du kannst ihn auch leer lassen.)"
      />
    </li>
  );
}

// ---------------------------------------------------------------------------
// Klassenansicht: „KI-Freitext heute aus“

export function KiKlasseSchalter({ classId }: { classId: string }) {
  const [stand, setStand] = useState<KiKlassePause | null>(null);
  const heute = stand?.heute ?? null;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    setStand(null);
    api.kiKlassePause(classId).then((r) => { if (alive) setStand(r); }).catch(() => { /* Schalter ist nur ein Extra */ });
    return () => { alive = false; };
  }, [classId]);
  if (!stand) return null;
  if (!stand.aktiv && !stand.heute) {
    return (
      <section className="section ki-schalter" aria-labelledby="ki-schalter-h">
        <h2 id="ki-schalter-h" className="section-title">KI-Freitext bei „Nenne ein Gerät“</h2>
        <p className="muted small-print">KI-Freitext ist an der Schule gerade nicht eingerichtet. Deine Klasse wählt bei „Nenne ein Gerät“ deshalb aus vier Karten, ein Schalter ist nicht nötig.</p>
      </section>
    );
  }
  async function umschalten() {
    setBusy(true);
    setError(null);
    try { setStand(await api.setKiKlassePause(classId, !heute)); } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  }
  return (
    <section className="section ki-schalter" aria-labelledby="ki-schalter-h">
      <h2 id="ki-schalter-h" className="section-title">KI-Freitext bei „Nenne ein Gerät“</h2>
      <p className="muted small-print">
        {heute
          ? "Heute ist der Freitext für diese Klasse aus. Die Kinder wählen aus vier Karten. Morgen läuft er wieder."
          : "Die Kinder tippen den Namen eines Geräts selbst. Wenn es heute nicht passt (Klassenarbeit, Vertretung), kannst du den Freitext für diese Klasse bis Mitternacht ausschalten."}
      </p>
      <button type="button" className={"button small " + (heute ? "primary" : "secondary")} aria-pressed={!!heute} disabled={busy} onClick={() => void umschalten()}>
        {heute ? <><Play size={18} aria-hidden="true" /> Freitext wieder einschalten</> : <><Pause size={18} aria-hidden="true" /> KI-Freitext heute aus</>}
      </button>
      {error && <p className="report-problem" role="alert">{error}</p>}
    </section>
  );
}
