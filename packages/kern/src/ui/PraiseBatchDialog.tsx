// Loben-Karten, Lehrkraft: „Lob schicken“ als Stapel. Links die Kinder (mit Anlass), rechts die Karte: Anlass vorausgewählt,
// Text-Bausteine zum Antippen (prozessbezogen: konkret, verdient, auf den Lernweg bezogen). „Schicken und weiter“ / „Ohne Lob weiter“.
// Keine Rangliste: die Reihenfolge ist nur „zuerst, wer lange keine Karte hatte“.
import { useEffect, useMemo, useState } from "react";
import { Check, RefreshCw, Send, SkipForward } from "lucide-react";
import { errorMessage } from "@app/src/api";
import { composePraise, PRAISE_QUIET_DAYS, praiseFirstName, renderPraiseTemplate, type PraiseQueue } from "@app/src/shared/praise";
import { Dialog, ErrorBox, Loading } from "./common";
import { dayText, PraiseReasonText, praiseApi, useTemplatesDialog } from "./Praise";
import { useClassShortNames } from "./kidNames";
import { useUngespeichert } from "./ungespeichert";
import "./praise.css";

type Done = "geschickt" | "uebersprungen";

/** „Lob passt bei 3 · 4 weitere mit Anlass · 3 ohne Anlass · 2 kürzlich gelobt · 1 nicht angemeldet“ (Summe = Klasse) */
function subtitleOf(queue: PraiseQueue, withReason: number, sentCount: number): string {
  const c = queue.counts;
  const parts = c
    ? [`Lob passt bei ${c.due}`, c.withReason ? `${c.withReason} weitere mit Anlass` : "", c.noReason ? `${c.noReason} ohne Anlass` : "", c.praisedRecent ? `${c.praisedRecent} kürzlich gelobt` : "", c.notLoggedIn ? `${c.notLoggedIn} nicht angemeldet` : ""]
    : [`${withReason} mit neuem Anlass`, queue.kids.length > withReason ? `${queue.kids.length - withReason} ohne Anlass` : ""];
  return [...parts, sentCount ? `${sentCount} geschickt` : ""].filter(Boolean).join(" · ");
}

export function PraiseBatchDialog({ classId, startWith, onClose, onSent }: { classId: string; startWith?: string; onClose: () => void; onSent?: () => void }) {
  const [queue, setQueue] = useState<PraiseQueue | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [current, setCurrent] = useState<string | null>(null);
  const short = useClassShortNames(classId, useMemo(() => (queue?.kids ?? []).map((k) => ({ id: k.studentId, name: k.name })), [queue]));
  const [done, setDone] = useState<Map<string, Done>>(new Map());
  const [picked, setPicked] = useState<Map<string, Set<string>>>(new Map());
  const [texts, setTexts] = useState<Map<string, string>>(new Map());
  useUngespeichert([...texts].some(([kind, text]) => text.trim() !== "" && !done.has(kind)));
  const [snippets, setSnippets] = useState<Map<string, string[]>>(new Map());
  const [busy, setBusy] = useState(false);
  // je Kind: wie oft „anderer Satz“ gedrückt wurde (dreht die Auswahl der Vorlagen weiter); der Start ist je Kind verschieden
  const [shifts, setShifts] = useState<Map<string, number>>(new Map());
  const [seed] = useState(() => Math.floor(Math.random() * 1000));
  const tpl = useTemplatesDialog(queue?.templates ?? null);
  // Kinder, die in den letzten 4 Wochen eine Karte bekamen (stehen ohne besonderen Anlass nicht in der Liste)
  const [praisedRecent, setPraisedRecent] = useState<string[]>([]);
  useEffect(() => {
    const since = Date.now() - PRAISE_QUIET_DAYS * 86_400_000;
    praiseApi.overview(classId, PRAISE_QUIET_DAYS).then((rows) => setPraisedRecent([...new Set(rows.filter((r) => new Date(r.createdAt).getTime() >= since).map((r) => r.studentName))])).catch(() => setPraisedRecent([]));
  }, [classId]);

  useEffect(() => {
    praiseApi.queue(classId).then((q) => {
      setQueue(q);
      const first = (startWith && q.kids.find((k) => k.studentId === startWith)) || q.kids[0];
      setCurrent(first?.studentId ?? null);
      setPicked(new Map(q.kids.map((k) => [k.studentId, new Set(k.reasons.map((r) => r.blockId))])));
    }).catch((err) => setError(errorMessage(err)));
  }, [classId, startWith]);

  const kid = queue?.kids.find((k) => k.studentId === current) ?? null;
  const sentCount = useMemo(() => [...done.values()].filter((d) => d === "geschickt").length, [done]);
  const sel = (kid && picked.get(kid.studentId)) || new Set<string>();
  // Getippter Text gewinnt; sonst Standardsatz aus den gewählten Anlässen + angetippte Bausteine (folgt den Häkchen)
  const chosen = (kid && snippets.get(kid.studentId)) || [];
  const first = kid ? praiseFirstName(kid.name) : "";
  const kidIndex = kid && queue ? queue.kids.indexOf(kid) : 0;
  const composed = kid && tpl.templates
    ? composePraise({ reasons: kid.reasons.filter((r) => sel.has(r.blockId)), templates: tpl.templates, name: first, avoid: kid.recentTemplateIds, shift: seed + kidIndex + (shifts.get(kid.studentId) ?? 0) })
    : { text: "", used: [] as string[] };
  // Bausteine („Allgemein“) mit dem Vornamen eingesetzt
  const general = (tpl.templates?.allgemein ?? []).map((t) => ({ id: t.id, text: renderPraiseTemplate(t.text, { name: first }) }));
  const autoText = kid ? [composed.text, ...chosen].filter(Boolean).join(" ").slice(0, 280) : "";
  const message = kid ? texts.get(kid.studentId) ?? autoText : "";

  const advance = (id: string, how: Done) => {
    const next = new Map(done).set(id, how);
    setDone(next);
    const rest = queue?.kids.find((k) => !next.has(k.studentId));
    setCurrent(rest?.studentId ?? null);
    setError(null);
  };
  const setMessage = (text: string) => kid && setTexts((m) => new Map(m).set(kid.studentId, text.slice(0, 280)));
  // Baustein antippen: einfügen; gewählten noch einmal antippen: wieder entfernen
  const toggleSnippet = (text: string) => {
    if (!kid) return;
    // getippter Text: Baustein direkt im Text ein-/ausfügen
    if (texts.has(kid.studentId)) {
      setMessage(message.includes(text)
        ? message.replace(text, "").replace(/\s{2,}/g, " ").trim()
        : message ? (message.endsWith(" ") ? message : message + " ") + text : text);
      return;
    }
    // sonst als Baustein merken – der Satz aus den Anlässen bleibt davor und passt sich weiter den Häkchen an
    setSnippets((m) => {
      const list = m.get(kid.studentId) ?? [];
      return new Map(m).set(kid.studentId, list.includes(text) ? list.filter((t) => t !== text) : [...list, text]);
    });
  };
  const toggle = (blockId: string, on: boolean) => kid && setPicked((m) => {
    const set = new Set(m.get(kid.studentId));
    if (on) set.add(blockId); else set.delete(blockId);
    return new Map(m).set(kid.studentId, set);
  });
  const send = async () => {
    if (!kid) return;
    setBusy(true);
    setError(null);
    try {
      await praiseApi.send(classId, kid.studentId, { blockIds: [...sel], message: message.trim() || undefined, templateIds: composed.used });
      onSent?.();
      advance(kid.studentId, "geschickt");
    } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  };
  const withReason = queue?.kids.filter((k) => k.reasons.length > 0).length ?? 0;
  const finished = !!queue && !kid;
  const empty = !sel.size && !message.trim();

  return (
    <Dialog
      title="Lob schicken"
      subtitle={queue && queue.kids.length > 0 ? subtitleOf(queue, withReason, sentCount) : undefined}
      onClose={onClose}
      wide
      className="praise-batch"
      actions={finished || (queue && queue.kids.length === 0)
        ? <button type="button" className="button primary" data-autofocus onClick={onClose}>Fertig</button>
        : kid ? (
          <>
            <button type="button" className="button ghost" disabled={busy} onClick={() => advance(kid.studentId, "uebersprungen")}><SkipForward size={18} aria-hidden="true" /> Ohne Lob weiter</button>
            <button type="button" className="button primary" disabled={busy || empty} onClick={() => void send()}><Send size={18} aria-hidden="true" /> Schicken und weiter</button>
          </>
        ) : undefined}
    >
      {!queue && !error && <Loading />}
      {error && !queue && <ErrorBox message={error} />}
      {queue && queue.kids.length === 0 && <p className="calm-note">Gerade gibt es keine Vorschläge. Wer einen Anlass hat, wurde schon gelobt.</p>}
      {queue && queue.kids.length > 0 && (
        <div className="praise-batch-grid">
          <div className="praise-batch-side">
            <p className="praise-batch-explain small-print muted">„Lob passt“ zuerst{praisedRecent.length ? ` · in den letzten 4 Wochen gelobt: ${praisedRecent.slice(0, 4).join(", ")}${praisedRecent.length > 4 ? ` +${praisedRecent.length - 4}` : ""}` : ""}</p>
            <div className="praise-scroll">
          <ul className="praise-batch-kids" aria-label="Schüler:innen">
            {queue.kids.map((k) => {
              const state = done.get(k.studentId);
              return (
                <li key={k.studentId}>
                  <button type="button" className={"praise-batch-kid" + (k.studentId === current ? " on" : "") + (state ? " done" : "")} aria-current={k.studentId === current ? "true" : undefined} disabled={busy} onClick={() => { setCurrent(k.studentId); setError(null); }}>
                    <span className="praise-batch-name" title={k.name}>{short.byId.get(k.studentId) ?? k.name}</span>
                    <small className="muted">
                      {state === "geschickt" ? "geschickt" : state === "uebersprungen" ? "ohne Lob"
                        : k.special ? "besonderer Anlass" : k.due ? "Lob passt" : k.reasons.length ? `${k.reasons.length} ${k.reasons.length === 1 ? "Anlass" : "Anlässe"}` : "kein neuer Anlass"}
                      {!state && k.longAgo && k.lastPraisedAt === null ? " · noch nie gelobt" : !state && k.longAgo ? ` · zuletzt gelobt ${dayText(k.lastPraisedAt!)}` : ""}
                    </small>
                    {state === "geschickt" && <Check size={16} aria-hidden="true" className="praise-batch-check" />}
                  </button>
                </li>
              );
            })}
          </ul>
            </div>
          </div>
          <div className="praise-batch-card">
            {finished && <p className="calm-note">Fertig. {sentCount ? `Lob an ${sentCount} ${sentCount === 1 ? "Schüler:in" : "Schüler:innen"} geschickt.` : "Nichts geschickt."}</p>}
            {kid && (
              <div className="praise-form">
                <h3 className="praise-batch-title">{kid.name}</h3>
                {error && <ErrorBox message={error} />}
                {kid.reasons.length > 0 ? (
                  <fieldset className="praise-pick">
                    <legend title="Anlass = ganzes Kapitel sicher, drangeblieben, mehrere Übungen neu sicher oder viel geübt">Im Lob erwähnen</legend>
                    {kid.reasons.map((r) => (
                      <label key={r.blockId} className="check-row">
                        <input type="checkbox" checked={sel.has(r.blockId)} onChange={(e) => toggle(r.blockId, e.target.checked)} />
                        <PraiseReasonText r={r} />
                      </label>
                    ))}
                  </fieldset>
                ) : <p className="muted">Kein neuer Anlass. Ein persönlicher Satz geht immer.</p>}
                <div className="field">
                  <span className="praise-snippets-head">
                    <span>Satz auf der Karte (du kannst ihn ändern)</span>
                    <span className="praise-tpl-tools">
                      {kid.reasons.length > 0 && <button type="button" className="praise-quiet-link" onClick={() => { setTexts((m) => { const n = new Map(m); n.delete(kid.studentId); return n; }); setShifts((m) => new Map(m).set(kid.studentId, (m.get(kid.studentId) ?? 0) + 1)); }}><RefreshCw size={14} aria-hidden="true" /> Anderer Satz</button>}
                      {tpl.button}
                    </span>
                  </span>
                  <div className="praise-snippets" role="group" aria-label="Bausteine">
                    {general.map((t) => <button key={t.id} type="button" className={"chip small quiet" + (message.includes(t.text) ? " on" : "")} aria-pressed={message.includes(t.text)} onClick={() => toggleSnippet(t.text)}>{t.text}</button>)}
                  </div>
                  <textarea className="plain" aria-label="Ein Satz von dir" value={message} maxLength={280} rows={3} placeholder="Konkret sagen, was gut war: am Vorgehen, nicht an der Person." onChange={(e) => setMessage(e.target.value)} />
                  <small className="muted">{message.length}/280</small>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      {tpl.dialog}
    </Dialog>
  );
}
