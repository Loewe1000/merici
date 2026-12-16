// Lob-Vorlagen der Lehrkraft (privat): je Grund mehrere Sätze mit Platzhaltern. Beim Loben wird je Kind ein Satz des passenden Grundes
// eingesetzt, im Wechsel (server/praise-templates.ts, src/shared/praise.ts). Ohne eigene Sätze zu einem Grund gelten die Startwerte.
import { useEffect, useRef, useState } from "react";
import { Plus, RotateCcw, Trash2 } from "lucide-react";
import { apiRequest, errorMessage } from "@app/src/api";
import {
  defaultPraiseTemplates, PRAISE_GROUNDS, PRAISE_TEMPLATE_MAX_LENGTH, PRAISE_TEMPLATES_PER_GROUND, renderPraiseTemplate, unknownPlaceholders,
  type PraiseGround, type PraiseTemplateSet,
} from "@app/src/shared/praise";
import { Dialog, ErrorBox, Loading } from "./common";
import { useUngespeichert } from "./ungespeichert";
import "./praise.css";

export const praiseTemplatesApi = {
  get: () => apiRequest<PraiseTemplateSet>("GET", "/api/me/praise-templates"),
  save: (templates: Partial<Record<PraiseGround, { id?: string; text: string }[]>>) => apiRequest<PraiseTemplateSet>("PUT", "/api/me/praise-templates", { templates }),
};

/** Beispielwerte für die Vorschau unter jedem Satz */
const SAMPLE: Record<string, string> = { name: "Lena", anzahl: "3", "übungen": "3 Übungen", "übung": "„Runden“", tage: "4", aufgaben: "52", wochen: "5" };

type Draft = { id?: string; text: string; key: number };

export function PraiseTemplatesDialog({ onClose, onSaved }: { onClose: () => void; onSaved?: (set: PraiseTemplateSet) => void }) {
  const [set, setSet] = useState<PraiseTemplateSet | null>(null);
  const [drafts, setDrafts] = useState<Record<PraiseGround, Draft[]> | null>(null);
  const [dirty, setDirty] = useState<Set<PraiseGround>>(new Set());
  useUngespeichert(dirty.size > 0);
  const [reset, setReset] = useState<Set<PraiseGround>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const counter = useRef(0);
  const focused = useRef<{ ground: PraiseGround; key: number } | null>(null);
  const fields = useRef(new Map<number, HTMLTextAreaElement>());
  const draftsOf = (s: PraiseTemplateSet) => Object.fromEntries((Object.keys(s.templates) as PraiseGround[]).map((g) => [g, s.templates[g].map((t) => ({ id: t.id, text: t.text, key: counter.current++ }))])) as Record<PraiseGround, Draft[]>;
  useEffect(() => { praiseTemplatesApi.get().then((s) => { setSet(s); setDrafts(draftsOf(s)); }).catch((err) => setError(errorMessage(err))); }, []);

  const change = (ground: PraiseGround, fn: (list: Draft[]) => Draft[]) => {
    setDrafts((d) => d && { ...d, [ground]: fn(d[ground]) });
    setDirty((s) => new Set(s).add(ground));
    setReset((s) => { const n = new Set(s); n.delete(ground); return n; });
  };
  const insert = (ground: PraiseGround, placeholder: string) => {
    const target = focused.current?.ground === ground ? focused.current.key : drafts?.[ground].at(-1)?.key;
    if (target === undefined) return;
    const el = fields.current.get(target);
    const text = `{${placeholder}}`;
    change(ground, (list) => list.map((d) => {
      if (d.key !== target) return d;
      const at = el ? el.selectionStart : d.text.length;
      return { ...d, text: (d.text.slice(0, at) + text + d.text.slice(el ? el.selectionEnd : at)).slice(0, PRAISE_TEMPLATE_MAX_LENGTH) };
    }));
    el?.focus();
  };
  const resetGround = (ground: PraiseGround) => {
    setDrafts((d) => d && { ...d, [ground]: defaultPraiseTemplates()[ground].map((t) => ({ text: t.text, key: counter.current++ })) });
    setDirty((s) => new Set(s).add(ground));
    setReset((s) => new Set(s).add(ground));
  };
  const save = async () => {
    if (!drafts) return;
    setBusy(true);
    setError(null);
    try {
      const body: Partial<Record<PraiseGround, { id?: string; text: string }[]>> = {};
      for (const g of dirty) body[g] = reset.has(g) ? [] : drafts[g].filter((d) => d.text.trim()).map((d) => ({ id: d.id, text: d.text }));
      const next = await praiseTemplatesApi.save(body);
      onSaved?.(next);
      onClose();
    } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  };

  return (
    <Dialog
      title="Lob-Vorlagen"
      subtitle="Deine Sätze für das Lob (nur du siehst sie)"
      onClose={onClose}
      wide
      className="praise-templates"
      actions={<><button type="button" className="button ghost" onClick={onClose}>Abbrechen</button><button type="button" className="button primary" data-autofocus disabled={busy || !dirty.size} onClick={() => void save()}>Speichern</button></>}
    >
      {error && <ErrorBox message={error} />}
      {!drafts && !error && <Loading />}
      {drafts && set && (
        <div className="praise-form">
          <p className="muted small-print">Mehrere Sätze je Grund wechseln sich ab: Pro Kind kommt nicht zweimal derselbe Satz hintereinander. Der Satz steht dann im Textfeld und lässt sich noch ändern.</p>
          {PRAISE_GROUNDS.filter((g) => g.key !== "besser").map((g) => {
            const list = drafts[g.key];
            return (
              <fieldset key={g.key} className="praise-tpl-ground">
                <legend>{g.label}{!set.custom[g.key] && !dirty.has(g.key) ? <small className="muted"> · Startwerte</small> : null}</legend>
                <p className="muted small-print">{g.hint}</p>
                <ul className="praise-tpl-list">
                  {list.map((d, i) => {
                    const bad = unknownPlaceholders(d.text, g.placeholders);
                    return (
                      <li key={d.key}>
                        <div className="praise-tpl-row">
                          <textarea
                            className="plain" rows={2} maxLength={PRAISE_TEMPLATE_MAX_LENGTH} value={d.text} aria-label={`${g.label}, Satz ${i + 1}`}
                            ref={(el) => { if (el) fields.current.set(d.key, el); else fields.current.delete(d.key); }}
                            onFocus={() => { focused.current = { ground: g.key, key: d.key }; }}
                            onChange={(e) => change(g.key, (l) => l.map((x) => (x.key === d.key ? { ...x, text: e.target.value } : x)))}
                          />
                          <button type="button" className="button ghost small" aria-label="Satz löschen" title="Satz löschen" onClick={() => change(g.key, (l) => l.filter((x) => x.key !== d.key))}><Trash2 size={16} aria-hidden="true" /></button>
                        </div>
                        {bad.length > 0
                          ? <small className="praise-tpl-bad">{`{${bad[0]}}`} gibt es hier nicht.</small>
                          : d.text.trim() && <small className="muted">So liest es das Kind: {renderPraiseTemplate(d.text, SAMPLE)}</small>}
                      </li>
                    );
                  })}
                </ul>
                <div className="praise-tpl-tools">
                  {list.length < PRAISE_TEMPLATES_PER_GROUND && <button type="button" className="button secondary small" onClick={() => change(g.key, (l) => [...l, { text: "", key: counter.current++ }])}><Plus size={16} aria-hidden="true" /> Satz hinzufügen</button>}
                  <span className="praise-tpl-chips" role="group" aria-label="Platzhalter einfügen">
                    {g.placeholders.map((p) => <button key={p} type="button" className="chip small quiet" title="In den Satz einfügen" onClick={() => insert(g.key, p)}>{`{${p}}`}</button>)}
                  </span>
                  <button type="button" className="praise-quiet-link" onClick={() => resetGround(g.key)}><RotateCcw size={14} aria-hidden="true" /> Startwerte</button>
                </div>
              </fieldset>
            );
          })}
        </div>
      )}
    </Dialog>
  );
}
