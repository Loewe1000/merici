/** Treibgut: alle Fenster über der Welt. Ausbaubaum, Karte „Neu“, Bibliothek mit Logbuch, Testbecken, Wimpel, Klasse. */
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronRight, CirclePlay, Copy, Lock, NotebookPen, Pencil, Trash2, Undo2 } from "lucide-react";
import { apiRequest } from "@app/src/api";
import { fromCode, toCode } from "../../course/code";
import type { TreibgutKind } from "../../shared/treibgut-types";
import { FREIE_AUFGABE } from "../../treibgut/aufgabe";
import { AUFTRAEGE, auftraegeVon } from "../../treibgut/auftraege";
import { ANFANG, ausbau, BAUM, GUT_NAME, ROBOTER_NAME, SCHIFFE, verbindung, type Ausbau } from "../../treibgut/baum";
import { pannenZahl, TEST_TAKTE } from "../../treibgut/betrieb";
import { aktive, ART, ART_NAME, besteFassung, findeProgramm, MAX_NAME, fassungSprache, punkte, type Art, type Fassung, type Programm } from "../../treibgut/programme";
import { WIMPEL } from "../../treibgut/wimpel";
import { SPRACHEN, spracheName, textsprache, type Sprache, type Textsprache } from "../../treibgut/sprachen";
import type { Gut } from "../../treibgut/welt";
import { Button, ConfirmDialog, Dialog, EmptyState, IconButton, Loading, Segmented } from "../course/ds";
import { gueterText, REITER, roboterDa, type Spiel, type TestErgebnis } from "./spiel";
import { AusbauBild, GutBild, Gueter, WimpelBild } from "./Zeichen";

const BlockPreview = lazy(() => import("../course/BlockPreview"));

const tag = (zeit: number) => new Date(zeit).toLocaleString("de-DE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** Zeigt einen Programmtext als Blöcke, in Python oder in JavaScript. */
export function Programmbild({ code, von = "python", als }: { code: string; von?: Textsprache; als: Sprache }) {
  const program = useMemo(() => { try { return fromCode(code, von, FREIE_AUFGABE); } catch { return null; } }, [code, von]);
  if (!code.trim()) return <p className="muted">Noch leer.</p>;
  if (als !== "blocks" || !program) return <pre className="tg-code">{(als === "blocks" || als === von || !program ? code : toCode(program, als)).trimEnd()}</pre>;
  return <div className="tg-blockbild"><Suspense fallback={<Loading />}><BlockPreview program={program} nurBild /></Suspense></div>;
}

// ------------------------------------------------------------------ Ausbaubaum

/** Was als Nächstes dran ist: der erste erreichbare Ausbau mit einer neuen Idee; Komfort nur, wenn sonst nichts da ist */
export function naechstesZiel(spiel: Spiel): Ausbau | undefined {
  const offen = BAUM.filter((a) => ["kaufbar", "zu-teuer"].includes(spiel.ausbauStand(a.id)));
  return offen.find((a) => a.idee !== "Komfort") ?? offen[0];
}

const PLATZ = { b: 94, h: 106, knoten: 48 };
/** Linienzug mit runden Ecken */
function linie(p: [number, number][], r = 14): string {
  return p.map(([x, y], i) => {
    if (i === 0) return `M${x} ${y}`;
    const n = p[i + 1];
    if (!n) return `L${x} ${y}`;
    const v = p[i - 1];
    return `L${x - Math.sign(x - v[0]) * r} ${y - Math.sign(y - v[1]) * r}Q${x} ${y} ${x + Math.sign(n[0] - x) * r} ${y + Math.sign(n[1] - y) * r}`;
  }).join("");
}
export function BaumFenster({ spiel, start, onKauf, onAuftrag, onClose }: { spiel: Spiel; start?: string; onKauf: (id: string) => void; onAuftrag: (id: string) => void; onClose: () => void }) {
  const { ab, lager } = spiel.stand.werft;
  const [wahl, setWahl] = useState(() => start ?? naechstesZiel(spiel)?.id ?? spiel.auftrag.ausbau);
  const a = ausbau(wahl)!;
  const stand = spiel.ausbauStand(wahl);
  const auftraege = auftraegeVon(wahl);
  const fertig = (id: string) => spiel.stand.geschafft.includes(id);
  // Bis zur Jolle gibt es nur einen Weg: Mehr zu zeigen, würde nur verwirren.
  const knoten = [ANFANG, ...(spiel.flussOffen ? BAUM : BAUM.slice(0, BAUM.findIndex((x) => x.id === "jolle") + 1))];
  const oben = Math.min(...knoten.map((x) => x.ort[1]));
  const rahmen = useRef<HTMLDivElement>(null);
  useEffect(() => { rahmen.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ inline: "center", block: "nearest" }); }, []);
  const spalten = Math.max(...knoten.map((x) => x.ort[0])) + 1;
  const reihen = Math.max(...knoten.map((x) => x.ort[1])) + 1 - oben;
  const punkt = ([x, y]: readonly [number, number]): [number, number] => [x * PLATZ.b + PLATZ.b / 2, (y - oben) * PLATZ.h + 8 + PLATZ.knoten / 2];
  const mitte = (x: Ausbau) => punkt(x.ort);
  // Fertige Verbindungen zuletzt, damit sie auf gemeinsamen Stücken oben liegen
  const wege = knoten.slice(1).flatMap((x) => (x.von.length ? x.von : ["start"]).map((v) => ({ id: v + x.id, d: linie(verbindung(ausbau(v)!, x).map(punkt)), da: v === "start" || ab[v] !== undefined }))).sort((p, q) => Number(p.da) - Number(q.da));
  return (
    <Dialog title="Ausbau der Werft" subtitle="Jeder Ausbau bringt neue Bausteine. Alle Aufträge kannst du jederzeit noch einmal spielen." size="full" className="tg-fenster" onClose={onClose}>
      <div ref={rahmen} className="tg-baum-rahmen">
        <div className="tg-baum" style={{ width: spalten * PLATZ.b, height: reihen * PLATZ.h }}>
          <svg width={spalten * PLATZ.b} height={reihen * PLATZ.h} aria-hidden="true">
            {wege.map((w) => <path key={w.id} d={w.d} className={w.da ? "ist-da" : ""} />)}
          </svg>
          {knoten.map((x) => {
            const s = spiel.ausbauStand(x.id);
            const liste = auftraegeVon(x.id);
            const geschafft = liste.filter((y) => fertig(y.id)).length;
            const [mx, my] = mitte(x);
            const text = { da: "gebaut", kaufbar: "kannst du bauen", "zu-teuer": "noch zu teuer", auftrag: "erst die Aufträge davor schaffen", gesperrt: "noch gesperrt" }[s];
            return (
              <button key={x.id} type="button" className={`tg-knoten ist-${s} ast-${x.ast}`} aria-pressed={x.id === wahl} aria-label={`${x.name}, ${text}${s === "da" && liste.length ? `, ${geschafft} von ${liste.length} Aufträgen geschafft` : ""}`} style={{ left: mx - PLATZ.b / 2, top: my - PLATZ.knoten / 2, width: PLATZ.b }} onClick={() => setWahl(x.id)}>
                <span className="tg-knoten__bild"><AusbauBild id={x.id} />{s === "da" && (geschafft === liste.length ? <span className="tg-knoten__marke"><Check size={13} aria-hidden="true" /></span> : <span className="tg-knoten__marke ist-offen" aria-hidden="true">{geschafft}/{liste.length}</span>)}{(s === "gesperrt" || s === "auftrag") && <span className="tg-knoten__marke ist-zu"><Lock size={11} aria-hidden="true" /></span>}</span>
                <span className="tg-knoten__name" lang="de">{x.name}</span>
              </button>
            );
          })}
        </div>
      </div>
      <section className="tg-ausbau" aria-live="polite">
        <div className="tg-ausbau__text">
          <h3>{a.name}</h3>
          <p>{a.kurz}</p>
          {a.idee !== "Komfort" && <p className="muted">Neue Idee: {a.idee}</p>}
          {stand === "da" && auftraege.length > 0 && (
            <ul className="tg-auftragsliste">
              {auftraege.map((x, i) => <li key={x.id}><button type="button" onClick={() => onAuftrag(x.id)}><span className={"tg-auftragsliste__nr" + (fertig(x.id) ? " ist-da" : "")}>{fertig(x.id) ? <Check size={16} aria-label="geschafft" /> : i + 1}</span><span>{x.titel}</span><ChevronRight size={18} aria-hidden="true" /></button></li>)}
            </ul>
          )}
          {a.pruefung && stand !== "da" && <p className="tg-ausbau__pruefung">Vor dem Stapellauf müssen deine Programme zusammen im Testbecken in {TEST_TAKTE} Takten schaffen: <strong>{gueterText(a.pruefung)}</strong>.</p>}
        </div>
        <div className="tg-ausbau__kauf">
          {stand === "da" ? wahl !== "start" && <span className="tg-gebaut"><Check size={20} aria-hidden="true" /> Gebaut</span> : (
            <>
              <Gueter gut={lager} soll={a.preis} size={26} />
              <Button variant="primary" size="big" disabled={stand !== "kaufbar"} onClick={() => onKauf(a.id)}>{a.pruefung ? "Prüfen und vom Stapel lassen" : "Einbauen"}</Button>
              {stand === "gesperrt" && <span className="muted">Baue zuerst: {a.von.filter((v) => ab[v] === undefined).map((v) => ausbau(v)!.name).join(" und ")}</span>}
              {stand === "auftrag" && <span className="muted">Schaffe zuerst alle Aufträge bei: {(a.von.length ? a.von : ["start"]).filter((v) => auftraegeVon(v).some((x) => !fertig(x.id))).map((v) => ausbau(v)!.name).join(" und ")}</span>}
              {stand === "zu-teuer" && <span className="muted">Dafür fehlt dir noch Material. Fang es im freien Fluss.</span>}
            </>
          )}
        </div>
      </section>
    </Dialog>
  );
}

export function NeuFenster({ spiel, id, onClose }: { spiel: Spiel; id: string; onClose: () => void }) {
  const a = ausbau(id)!;
  const [als, setAls] = useState<Sprache>(spiel.programm()?.sprache ?? "blocks");
  const schiff = (SCHIFFE as readonly string[]).includes(id);
  return (
    <Dialog title={schiff ? `${a.name} schwimmt!` : a.name} subtitle={schiff || a.idee === "Komfort" ? undefined : `Neue Idee: ${a.idee}`} size="wide" className="tg-fenster" onClose={onClose}
      actions={<Button variant="primary" onClick={onClose} data-autofocus>{auftraegeVon(id).length ? "Zum Auftrag" : "Weiter"}</Button>}>
      <div className="tg-neu">
        <span className={`tg-neu__bild ast-${a.ast}`}><AusbauBild id={id} size={42} /></span>
        <p className="tg-neu__kurz">{a.kurz}</p>
      </div>
      {a.beispiel && (
        <div className="tg-neu__beispiel">
          <div className="tg-zeile"><h3>So sieht es aus</h3><Segmented label="Darstellung" value={als} onChange={setAls} options={SPRACHEN} /></div>
          <Programmbild code={a.beispiel} als={als} />
        </div>
      )}
    </Dialog>
  );
}

// ------------------------------------------------------------------ Testbecken und Prüfung

export function TestFenster({ test, pruefung, name, onClose }: { test: TestErgebnis; pruefung?: { gut: Gut; ist: number; soll: number }[]; name?: string; onClose: () => void }) {
  const m = test.messung;
  const pannen = pannenZahl(m.pannen);
  const saetze = [
    m.pannen.kaputt > 0 && `${m.pannen.kaputt} Flaschen zerbrochen`, m.pannen.netz > 0 && `${m.pannen.netz}-mal war das Netz zu schwach`, m.pannen.leer > 0 && `${m.pannen.leer}-mal ins Leere gegriffen`, m.pannen.ente > 0 && `${m.pannen.ente}-mal eine Ente erwischt`, m.pannen.welle > 0 && `${m.pannen.welle}-mal von der Welle erwischt`,
    m.pannen.klemmt > 0 && `${m.pannen.klemmt} Schlösser verklemmt`, m.pannen.falsch > 0 && `${m.pannen.falsch} Zettel falsch vorgelesen`, m.pannen.fehlt > 0 && `${m.pannen.fehlt}-mal fehlte beim Bauen etwas`, m.pannen.wand > 0 && `${m.pannen.wand}-mal gegen das Ufer gefahren`,
  ].filter(Boolean) as string[];
  return (
    <Dialog title={pruefung ? `${name}: noch nicht ganz` : "Testbecken"} subtitle={`${TEST_TAKTE} Takte, alle deine Programme zusammen. Dein Lager ändert sich dabei nicht.`} size="wide" className="tg-fenster" onClose={onClose} actions={<Button variant="primary" onClick={onClose} data-autofocus>Weiter</Button>}>
      {pruefung && (
        <div className="ui-notice ui-notice--info"><span>Es fehlt noch: {pruefung.map((o) => `${o.soll - o.ist} ${GUT_NAME[o.gut]} (${o.ist} von ${o.soll})`).join(", ")}. Verbessere dein Programm und versuche es noch einmal. Das Material behältst du.</span></div>
      )}
      <table className="tg-tabelle">
        <thead><tr><th scope="col">Roboter</th><th scope="col">Fang in {TEST_TAKTE} Takten</th></tr></thead>
        <tbody>
          {test.roboter.map((r) => <tr key={r}><th scope="row">{ROBOTER_NAME[r]}</th><td>{m.fehler[r] ? <span className="tg-schlecht">Fehler: {m.fehler[r]!.text}</span> : <><Gueter gut={m.von[r]!} />{Object.values(m.von[r]!).every((n) => n <= 0) && <span className="muted">nichts</span>}{m.zuEnde.includes(r) && <span className="muted"> Das Programm hört vorher auf.</span>}</>}</td></tr>)}
          {test.ohne.map((o) => <tr key={o.roboter}><th scope="row">{ROBOTER_NAME[o.roboter]}</th><td className="muted">{o.text}</td></tr>)}
        </tbody>
        {test.roboter.length > 1 && <tfoot><tr><th scope="row">Zusammen</th><td><Gueter gut={Object.fromEntries(Object.entries(m.gut).map(([g, n]) => [g, Math.max(0, n)]))} /></td></tr></tfoot>}
      </table>
      <p>{pannen === 0 ? "Keine einzige Panne." : <>Pannen: {saetze.join(", ")}.</>}</p>
    </Dialog>
  );
}

// ------------------------------------------------------------------ Bibliothek

type Filter = "alle" | Art | "korb";
export function BibliothekFenster({ spiel, start, onClose }: { spiel: Spiel; start?: string; onClose: () => void }) {
  const alle = spiel.stand.programme;
  const [filter, setFilter] = useState<Filter>("alle");
  const [wahl, setWahl] = useState<string | undefined>(start ?? spiel.programm()?.id);
  const liste = (filter === "korb" ? alle.filter((p) => p.weg) : aktive(alle).filter((p) => filter === "alle" || p.art === filter)).sort((a, b) => b.geaendert - a.geaendert);
  const p = liste.find((x) => x.id === wahl) ?? liste[0];
  const arten = REITER.filter((r) => roboterDa(spiel.stand, r)).map((r) => ART[r]);
  const optionen = [{ id: "alle" as Filter, label: "Alle" }, ...[...new Set(arten)].map((a) => ({ id: a as Filter, label: ART_NAME[a] })), { id: "korb" as Filter, label: "Papierkorb" }];
  return (
    <Dialog title="Deine Programme" subtitle="Jedes Programm bleibt hier. Im Logbuch steht jede Fassung, die du gestartet hast." size="full" className="tg-fenster" onClose={onClose}>
      <div className="tg-bib">
        <div className="tg-bib__liste">
          <Segmented label="Welche Programme" value={filter} onChange={(f) => { setFilter(f); setWahl(undefined); }} options={optionen} />
          {liste.length === 0 ? <EmptyState title={filter === "korb" ? "Der Papierkorb ist leer" : "Noch kein Programm"} /> : (
            <ul>
              {liste.map((x) => {
                const beste = besteFassung(x);
                const bei = REITER.filter((r) => spiel.stand.zuteilung[r] === x.id);
                return (
                  <li key={x.id}>
                    <button type="button" className="tg-heft" aria-pressed={x === p} onClick={() => setWahl(x.id)}>
                      <span className="tg-heft__name">{x.name}</span>
                      <span className="tg-heft__meta">{ART_NAME[x.art]} · {spracheName(x.sprache)}{bei.length > 0 && ` · bei: ${bei.map((r) => ROBOTER_NAME[r]).join(", ")}`}</span>
                      {beste?.werte && Object.keys(beste.werte).length > 0 && <Gueter gut={beste.werte} size={18} />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        {p && <Heft key={p.id} spiel={spiel} p={p} onOeffnen={onClose} onKopie={(id) => setWahl(id)} />}
      </div>
    </Dialog>
  );
}

function Heft({ spiel, p, onOeffnen, onKopie }: { spiel: Spiel; p: Programm; onOeffnen: () => void; onKopie: (id: string) => void }) {
  const [nr, setNr] = useState<number | null>(null);
  const [name, setName] = useState<string | null>(null);
  const [notiz, setNotiz] = useState<string | null>(null);
  const [weg, setWeg] = useState(false);
  const [als, setAls] = useState(p.sprache);
  const fassung = nr === null ? null : p.logbuch.find((f) => f.nr === nr) ?? null;
  const beste = besteFassung(p);
  const hoch = Math.max(1, ...p.logbuch.map((f) => punkte(f.werte)));
  const roboter = REITER.filter((r) => ART[r] === p.art && roboterDa(spiel.stand, r));
  const gib = (r: (typeof REITER)[number]) => { spiel.waehle(r); spiel.gib(r, p.id); onOeffnen(); };
  return (
    <article className="tg-heft-blatt">
      <header className="tg-zeile">
        {name === null ? <h3>{p.name}</h3> : (
          <form className="tg-zeile" onSubmit={(e) => { e.preventDefault(); if (name.trim()) spiel.aendereProgramm(p.id, { name: name.trim() }); setName(null); }}>
            <input className="ui-input" aria-label="Name des Programms" value={name} maxLength={MAX_NAME} autoFocus onChange={(e) => setName(e.target.value)} />
            <Button type="submit" variant="primary">Fertig</Button>
          </form>
        )}
        {name === null && !p.weg && <IconButton label="Umbenennen" onClick={() => setName(p.name)}><Pencil size={20} aria-hidden="true" /></IconButton>}
      </header>
      {p.weg ? (
        <div className="tg-zeile"><Button variant="primary" onClick={() => { spiel.holZurueck(p.id); }}><Undo2 size={20} aria-hidden="true" /> Zurückholen</Button></div>
      ) : (
        <div className="tg-zeile">
          {roboter.map((r) => <Button key={r} variant="primary" onClick={() => gib(r)}><CirclePlay size={20} aria-hidden="true" /> {roboter.length > 1 ? `Beim ${r === "steg" ? "Greifer" : "oberen Greifer"} öffnen` : "Öffnen"}</Button>)}
          <Button variant="secondary" onClick={() => { const neu = spiel.kopiere(p.id); if (neu) onKopie(neu.id); }}><Copy size={18} aria-hidden="true" /> Kopieren</Button>
          <Button variant="ghost" onClick={() => setWeg(true)}><Trash2 size={18} aria-hidden="true" /> Weglegen</Button>
        </div>
      )}
      {notiz === null ? (
        !p.weg && <button type="button" className="tg-notiz" onClick={() => setNotiz(p.notiz)}><NotebookPen size={18} aria-hidden="true" /> {p.notiz || "Notiz schreiben"}</button>
      ) : (
        <form className="tg-zeile" onSubmit={(e) => { e.preventDefault(); spiel.aendereProgramm(p.id, { notiz: notiz.trim() }); setNotiz(null); }}>
          <input className="ui-input" aria-label="Notiz" placeholder="Was macht das Programm besonders gut?" value={notiz} maxLength={400} autoFocus onChange={(e) => setNotiz(e.target.value)} />
          <Button type="submit" variant="primary">Fertig</Button>
        </form>
      )}
      <div className="tg-heft-spalten">
        <section>
          <h4>Logbuch</h4>
          {p.logbuch.length === 0 ? <p className="muted">Hier erscheint jede Fassung, die du startest.</p> : (
            <ul className="tg-logbuch">
              <li><button type="button" aria-pressed={nr === null} onClick={() => setNr(null)}><span className="tg-logbuch__nr">Jetzt</span><span className="muted">so steht es im Editor</span></button></li>
              {[...p.logbuch].reverse().map((f) => <Logzeile key={f.nr} f={f} beste={f === beste && p.logbuch.length > 1} anteil={punkte(f.werte) / hoch} an={nr === f.nr} onClick={() => setNr(f.nr)} />)}
            </ul>
          )}
        </section>
        <section>
          <div className="tg-zeile"><h4>{fassung ? `Fassung ${fassung.nr}` : "Programm"}</h4><Segmented label="Darstellung" value={als} onChange={setAls} options={SPRACHEN} /></div>
          <Programmbild key={`${nr}${als}`} code={fassung ? fassung.code : p.code} von={fassung ? fassungSprache(fassung) : textsprache(p.sprache)} als={als} />
          {fassung && !p.weg && (
            <div className="tg-zeile">
              <Button variant="secondary" disabled={fassung.code === p.code} onClick={() => { spiel.holFassung(p.id, fassung); setNr(null); }}><Undo2 size={18} aria-hidden="true" /> Diese Fassung zurückholen</Button>
              <Button variant="ghost" onClick={() => { const kopie = spiel.kopiere(p.id); if (kopie) { spiel.holFassung(kopie.id, fassung); spiel.aendereProgramm(kopie.id, { logbuch: [] }); onKopie(kopie.id); } }}>Als neues Programm</Button>
            </div>
          )}
        </section>
      </div>
      {weg && <ConfirmDialog title={`„${p.name}“ weglegen?`} text="Das Programm kommt in den Papierkorb. Von dort kannst du es zurückholen." confirmLabel="Weglegen" onConfirm={() => { setWeg(false); spiel.wirfWeg(p.id); }} onCancel={() => setWeg(false)} />}
    </article>
  );
}
function Logzeile({ f, beste, anteil, an, onClick }: { f: Fassung; beste: boolean; anteil: number; an: boolean; onClick: () => void }) {
  return (
    <li>
      <button type="button" aria-pressed={an} onClick={onClick}>
        <span className="tg-logbuch__nr">Fassung {f.nr}{beste && <span className="tg-beste">beste</span>}</span>
        <span className="muted">{tag(f.zeit)}</span>
        {f.werte && <span className="tg-logbuch__wert"><i style={{ width: `${Math.max(2, anteil * 100)}%` }} /></span>}
        {f.werte ? <span className="tg-zeile"><Gueter gut={f.werte} size={18} />{!!f.pannen && <span className="muted">{f.pannen} Pannen</span>}</span> : <span className="muted">nicht gemessen</span>}
      </button>
    </li>
  );
}

// ------------------------------------------------------------------ Wimpel, Lehrkraft

export function WimpelFenster({ spiel, onClose }: { spiel: Spiel; onClose: () => void }) {
  const da = new Set(spiel.stand.wimpel);
  return (
    <Dialog title="Wimpel" subtitle={`${da.size} von ${WIMPEL.length}. Gemessen wird bei jedem Start und im Testbecken.`} size="wide" className="tg-fenster" onClose={onClose}>
      <ul className="tg-wimpel">
        {WIMPEL.map((w) => <li key={w.id} className={da.has(w.id) ? "ist-da" : ""}><WimpelBild farbe={w.farbe} da={da.has(w.id)} /><div><strong>{w.name}</strong><span>{w.text}</span>{da.has(w.id) && <span className="tg-vorlesen">geschafft</span>}</div></li>)}
      </ul>
    </Dialog>
  );
}

export function KlasseFenster({ onClose }: { onClose: () => void }) {
  const [klassen, setKlassen] = useState<{ id: string; name: string }[] | null>(null);
  const [klasse, setKlasse] = useState("");
  const [kinder, setKinder] = useState<TreibgutKind[] | null>(null);
  const [fehler, setFehler] = useState("");
  useEffect(() => { apiRequest<{ classes: { id: string; name: string }[] } | { id: string; name: string }[]>("GET", "/api/classes").then((r) => { const l = Array.isArray(r) ? r : r.classes; setKlassen(l); if (l[0]) setKlasse(l[0].id); }).catch((e: Error) => setFehler(e.message)); }, []);
  useEffect(() => { if (!klasse) return; setKinder(null); apiRequest<{ kinder: TreibgutKind[] }>("GET", `/api/treibgut/klasse/${encodeURIComponent(klasse)}`).then((r) => setKinder(r.kinder)).catch((e: Error) => setFehler(e.message)); }, [klasse]);
  return (
    <Dialog title="Stand der Klasse" size="full" className="tg-fenster" onClose={onClose}>
      {fehler && <div className="ui-notice ui-notice--error"><span>{fehler}</span></div>}
      {klassen && klassen.length === 0 && <EmptyState title="Du hast noch keine Klasse" />}
      {klassen && klassen.length > 1 && <Segmented label="Klasse" value={klasse} onChange={setKlasse} options={klassen.map((k) => ({ id: k.id, label: k.name }))} />}
      {klasse && !kinder && !fehler && <Loading />}
      {kinder && (
        <table className="tg-tabelle">
          <thead><tr><th scope="col">Name</th><th scope="col">Zuletzt gebaut</th><th scope="col">Aufträge</th><th scope="col">Ausbauten</th><th scope="col">Schiffe</th><th scope="col">Programme</th><th scope="col">Gespielt am</th></tr></thead>
          <tbody>{kinder.map((k) => <tr key={k.id}><th scope="row">{k.name}</th><td>{k.ausbauten.length ? ausbau(k.ausbauten.at(-1)!)?.name : "–"}</td><td>{k.auftraege} von {AUFTRAEGE.length}</td><td>{k.ausbauten.length} von {BAUM.length}</td><td>{k.schiffe}</td><td>{k.programme}</td><td>{k.zuletzt ? new Date(k.zuletzt).toLocaleDateString("de-DE") : "noch nicht"}</td></tr>)}</tbody>
        </table>
      )}
    </Dialog>
  );
}
export { findeProgramm, GutBild };
