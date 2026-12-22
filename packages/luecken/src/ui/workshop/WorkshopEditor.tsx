// Editor einer Werkstatt-Übung: links die Vorlage (visuell in drei Stufen Einfach · Mittel · Experte, dazu JSON, KI-Assistent,
// Versionen, Meldungen, Kommentare), rechts Live-Vorschau und Prüfbericht. Speichern legt eine neue Version an (mit der Basis-Version,
// damit gleichzeitiges Bearbeiten auffällt); bis dahin liegt der Entwurf im Browser (localStorage, an Person und Basis-Version
// gebunden). Rückgängig/Wiederholen für alle Änderungen an der Vorlage.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Eye, ExternalLink, FlaskConical, FolderInput, MoreHorizontal, Redo2, RotateCcw, Save, Send, Trash2, Undo2, Upload, Undo } from "lucide-react";
import type { Level } from "../../content/types";
import { convertTemplate, NotationError, notationOf } from "../../content/workshop/notation";
import type { TemplateLevel, WorkshopTemplate } from "../../content/workshop/template";
import type { User, WorkshopBlockDetail, WorkshopConflict, WorkshopTestReport, WorkshopUsage } from "@app/src/shared/api-types";
import { api, ApiError, errorMessage } from "@app/src/api";
import { ConfirmDialog, Dialog, ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { WERKSTATT_OFFEN } from "@schule/kern/src/ui/entwuerfe";
import { MenuItem, PageHead, Pop, Tabs } from "@schule/kern/src/ui/layout";
import { useUngespeichert } from "@schule/kern/src/ui/ungespeichert";
import { href, navigate } from "@app/src/ui/router";
import { reloadWorkshopBlocks } from "../workshopLoader";
import { clearWorkshopChat, WorkshopChat } from "./ai";
import { StatusChip, TestChip } from "./chips";
import { GuideDialog, GuideLink } from "./Guide";
import { useHistory } from "./history";
import { useLeaveGuard } from "./leaveGuard";
import { ToolSeg, toolOf, withTool } from "./LevelTools";
import { CommentsTab, JsonTab, ReportsTab, VersionsTab, type JsonDraft } from "./Panels";
import { drawSample, newSeed, Preview, useDebounced } from "./Preview";
import { SectionPicker } from "./SectionPicker";
import { TestReport, type ReportPick } from "./TestReport";
import { FormProblems, Safe, useFormProblems } from "./Safe";
import { bookName, exampleTexts, findSection, placeText, sectionName, versionText } from "./util";
import { TaskTemplateEditor, VarsEditor } from "./visual";
import "./workshop.css";
import { profil } from "@schule/kern/src/shared/profil";

type Tier = "simple" | "medium" | "expert";
const TIERS: { id: Tier; label: string; text: string }[] = [
  { id: "simple", label: "Einfach", text: "Du änderst nur Texte." },
  { id: "medium", label: "Mittel", text: "Dazu Felder, Schritte und Zufallszahlen." },
  { id: "expert", label: "Experte", text: "Dazu Tipps, Fehler, Lösungswege, Generator und die Vorlage als JSON." },
];
const TIER_KEY = `${profil.storage.dash}-workshop-tier`;
const loadTier = (): Tier => { try { const v = localStorage.getItem(TIER_KEY); return v === "medium" || v === "expert" ? v : "simple"; } catch { return "simple"; } };

type LeftTab = "aufgabe" | "json" | "ki" | "versionen" | "meldungen" | "kommentare";
const draftKey = (userId: string, id: string) => `${profil.storage.dash}-ws-draft:${userId}:${id}`;

/** Ungespeicherter Entwurf im Browser: gehört einer Person und baut auf einer Version auf */
interface Draft { json: string; at: number; base: number; /** ungeprüfter Text des JSON-Reiters (falls vorhanden) */ text?: string; origin?: string }
function readDraft(userId: string, id: string): Draft | null {
  try { const raw = localStorage.getItem(draftKey(userId, id)); return raw ? (JSON.parse(raw) as Draft) : null; } catch { return null; }
}
function writeDraft(userId: string, id: string, draft: Draft | null) {
  try { if (draft) localStorage.setItem(draftKey(userId, id), JSON.stringify(draft)); else localStorage.removeItem(draftKey(userId, id)); } catch { /* egal */ }
}

/** Vorlage ohne das Feld „notation“ – um zu sehen, ob sich außer der Formel-Schreibweise etwas geändert hat */
const withoutNotation = (template: unknown): string => {
  if (!template || typeof template !== "object") return JSON.stringify(template);
  const { notation: _n, ...rest } = template as Record<string, unknown>;
  return JSON.stringify(rest);
};

const isAbort = (error: unknown) => error instanceof DOMException && error.name === "AbortError";

/** Vorbelegte Stufenbeschreibung („Stufe 1“ der Leer-Vorlage) zeigt das Feld leer mit Platzhaltertext */
const isDefaultLabel = (label: string | undefined, key: string) => !label || label.trim() === `Stufe ${key}`;

/** Tippen in Feldern darf Strg+Z des Browsers behalten */
const inTextField = (target: EventTarget | null) => target instanceof HTMLElement && !!target.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"], [role="textbox"], [role="combobox"]');

/** Die visuellen Editoren schließen offene Eigenschaften-Fenster, wenn dieses Ereignis kommt (nach Speichern/Einreichen) */
export const CLOSE_PANELS_EVENT = "ws-close-panels";

interface Conflict { version: number; by: string | null; template: WorkshopTemplate; note?: string }

/** Versionskonflikt aus der Fehlerantwort: bevorzugt das strukturierte Feld `conflict`, sonst (ältere Server) die Meldung */
function conflictOf(error: unknown): { version: number; by: string | null } | null {
  if (!(error instanceof ApiError) || error.status !== 409) return null;
  const field = error.body?.conflict as Partial<WorkshopConflict> | undefined;
  if (field && typeof field.latestVersion === "number") return { version: field.latestVersion, by: field.byName ?? null };
  const hit = /Version (\d+) \(gespeichert von ([^)]+)\)/.exec(error.message);
  return hit ? { version: Number(hit[1]), by: hit[2] } : null;
}

export function WorkshopEditor({ user, blockId }: { user: User; blockId: string }) {
  const [detail, setDetail] = useState<WorkshopBlockDetail | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const hist = useHistory<WorkshopTemplate | null>(null);
  const { set: histSet, undo: histUndo, redo: histRedo, reset: histReset } = hist;
  const tpl = hist.value;
  const [tier, setTierState] = useState<Tier>(loadTier);
  const [tab, setTab] = useState<LeftTab>("aufgabe");
  const [level, setLevel] = useState<Level>(1);
  const [seed, setSeed] = useState(newSeed);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ kind: "ok" | "error" | "info"; text: string; catalog?: boolean } | null>(null);
  const [report, setReport] = useState<{ data: WorkshopTestReport; json: string; /** geprüft wurde der ungespeicherte Stand im Editor */ unsaved?: boolean } | null>(null);
  const [viewing, setViewing] = useState<{ version: number; template: WorkshopTemplate } | null>(null);
  const [draft, setDraft] = useState<(Draft & { outdated: boolean }) | null>(null);
  const [confirm, setConfirm] = useState<"delete" | "unpublish" | "publish" | "submit" | null>(null);
  /** Version, die nach Rückfrage wiederhergestellt werden soll (es gibt ungespeicherte Änderungen) */
  const [restoring, setRestoring] = useState<number | null>(null);
  /** Freigabe nicht möglich, ohne dass Stufen wegfallen, die noch verwendet werden: Meldung des Servers, Bestätigung nötig */
  const [dropConfirm, setDropConfirm] = useState<{ message: string; removed: number[]; usage?: WorkshopUsage } | null>(null);
  const [usage, setUsage] = useState<WorkshopUsage | null | undefined>(undefined);
  const [moving, setMoving] = useState(false);
  const [conflict, setConflict] = useState<Conflict | null>(null);
  const [guide, setGuide] = useState(false);
  /** Handy: Status, Version, Ort und Notiz stehen in einer einklappbaren Zeile „Details“ */
  const [details, setDetails] = useState(false);
  /** ungeprüfter Text des JSON-Reiters (geht beim Reiterwechsel nicht verloren) */
  const jsonKeep = useRef<JsonDraft | null>(null);
  /** der JSON-Reiter enthält Text, der noch nicht übernommen ist: zählt als ungespeicherte Änderung */
  const [jsonDirty, setJsonDirty] = useState(false);
  /** laufender Ablauf (Testen, Einreichen, Freigeben …): lässt sich abbrechen und endet beim Verlassen des Editors */
  const control = useRef<AbortController | null>(null);
  const begin = () => { control.current?.abort(); const next = new AbortController(); control.current = next; return next.signal; };
  useEffect(() => () => control.current?.abort(), []);
  /** „Abbrechen“ bekommt beim Start eines Ablaufs den Fokus (Tastatur, Screenreader) */
  const cancelButton = useRef<HTMLButtonElement>(null);
  /** auslösender Knopf: bekommt den Fokus zurück, wenn der Ablauf endet und „Abbrechen“ verschwindet */
  const flowTrigger = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (busy === "test" || busy === "submit" || busy === "publish") {
      if (document.activeElement instanceof HTMLElement && document.activeElement !== cancelButton.current) flowTrigger.current = document.activeElement;
      cancelButton.current?.focus();
    } else if (flowTrigger.current) {
      const trigger = flowTrigger.current;
      flowTrigger.current = null;
      if ((document.activeElement === document.body || !document.activeElement) && trigger.isConnected) trigger.focus();
    }
  }, [busy]);
  /** KI-Reiter war offen: bleibt eingehängt (nur versteckt), damit ein Reiterwechsel die laufende Anfrage nicht abbricht */
  const [kiSeen, setKiSeen] = useState(false);
  /** Version, auf der die Änderungen im Editor aufbauen (geht beim Speichern mit, damit gleichzeitiges Bearbeiten auffällt) */
  const [base, setBase] = useState(0);

  const setTier = (next: Tier) => { setTierState(next); try { localStorage.setItem(TIER_KEY, next); } catch { /* egal */ } if (next !== "expert" && tab === "json") setTab("aufgabe"); };

  // Laden
  const load = useCallback(async (keepTemplate = false) => {
    try {
      const data = await api.workshopBlock(blockId);
      setDetail(data);
      if (!keepTemplate) {
        histReset(data.template as WorkshopTemplate);
        setBase(data.version);
        const saved = readDraft(user.id, blockId);
        if (saved && (saved.json !== JSON.stringify(data.template) || saved.text)) setDraft({ ...saved, outdated: typeof saved.base === "number" && saved.base !== data.version });
        else writeDraft(user.id, blockId, null);
      }
    } catch (error) {
      setLoadError(errorMessage(error));
    }
  }, [blockId, user.id, histReset]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { if (tab === "ki") setKiSeen(true); }, [tab]);

  const savedJson = useMemo(() => (detail ? JSON.stringify(detail.template) : ""), [detail]);
  // die Vorlage nur einmal je Änderung in Text umwandeln
  const tplJson = useMemo(() => (tpl ? JSON.stringify(tpl) : ""), [tpl]);
  const dirty = !!detail && !!tpl && !viewing && tplJson !== savedJson;
  // nur die Formel-Schreibweise unterscheidet sich (Umschalten TeX ⇄ Typst ohne Formeln): auch das ist eine Änderung, wird aber so benannt
  const onlyNotation = dirty && !!tpl && !!detail && withoutNotation(tpl) === withoutNotation(detail.template);
  const shown = (viewing?.template ?? tpl) as WorkshopTemplate | null;
  const formProblems = useFormProblems(shown);
  const shownJson = useMemo(() => (viewing ? JSON.stringify(viewing.template) : tplJson), [viewing, tplJson]);
  const canEdit = !!detail?.can.edit && !viewing;

  // Entwurf lokal sichern (verzögert) und vor dem Verlassen warnen
  useEffect(() => {
    if (!detail || !tpl || viewing || draft) return;
    const timer = window.setTimeout(() => {
      const text = jsonDirty ? jsonKeep.current : null;
      writeDraft(user.id, blockId, dirty || text ? { json: tplJson, at: Date.now(), base, ...(text ? { text: text.text, origin: text.origin } : {}) } : null);
    }, 500);
    return () => window.clearTimeout(timer);
  }, [tpl, tplJson, dirty, jsonDirty, detail, viewing, draft, blockId, user.id, base]);
  const unsaved = dirty || (jsonDirty && !viewing);
  const guard = useLeaveGuard(unsaved);
  // Vor dem Abmelden nennen: Das Abmelden von Hand löscht den Entwurf im Browser. Auch während eine alte Version gezeigt wird oder ein gefundener
  // Entwurf noch auf „Wiederherstellen“ wartet.
  useUngespeichert(!!draft || jsonDirty || (!!detail && !!tpl && tplJson !== savedJson), WERKSTATT_OFFEN);

  // Vorschau: nach kurzer Ruhe neu erzeugen (nicht bei jedem Tastendruck)
  const settledRaw = useDebounced(shown, 150);
  // nur bei geändertem Inhalt neu ziehen (nicht bei neuem Objekt gleichen Inhalts, z. B. nach „Testen“): dieselben Beispielwerte bleiben
  const settledKey = settledRaw ? JSON.stringify(settledRaw) : "";
  const settled = useMemo(() => settledRaw, [settledKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const sample = useMemo(() => (settled ? drawSample(settled, level, seed) : null), [settled, level, seed]);
  // Handy: die Vorschau steht unter dem Editor – ein schwebender Knopf springt hin; er verschwindet, sobald die Vorschau im Bild ist (sonst verdeckt er ihre Knöpfe)
  const [rightPane, setRightPane] = useState<HTMLDivElement | null>(null);
  const [previewInView, setPreviewInView] = useState(false);
  useEffect(() => {
    if (!rightPane || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => setPreviewInView(entries.some((entry) => entry.isIntersecting)), { threshold: 0, rootMargin: "0px 0px -120px 0px" });
    observer.observe(rightPane);
    return () => observer.disconnect();
  }, [rightPane]);
  // Handy: der schwebende Knopf blendet sich beim Tippen in einem Feld aus (verdeckt sonst das Feld bzw. die Tastatur-Zeile)
  const [fieldFocused, setFieldFocused] = useState(false);
  useEffect(() => {
    const isField = (el: Element | null) => !!el && (el.matches("input:not([type=checkbox]):not([type=radio]), textarea, [contenteditable=true]"));
    const onIn = (event: FocusEvent) => setFieldFocused(isField(event.target as Element | null));
    const onOut = () => setFieldFocused(false);
    document.addEventListener("focusin", onIn);
    document.addEventListener("focusout", onOut);
    return () => { document.removeEventListener("focusin", onIn); document.removeEventListener("focusout", onOut); };
  }, []);
  const activeLevel: Level = sample && sample.levels.length && !sample.levels.includes(level) ? sample.levels[0] : level;

  const change = useCallback((next: WorkshopTemplate) => { if (canEdit) histSet(next); }, [canEdit, histSet]);

  const closePanels = () => document.dispatchEvent(new CustomEvent(CLOSE_PANELS_EVENT));

  // Speichern
  const save = useCallback(async (options: { template?: WorkshopTemplate; note?: string; force?: boolean } = {}) => {
    const template = options.template ?? tpl;
    if (!detail || !template || busy) return;
    setBusy("save");
    setMessage(null);
    try {
      const noteText = (options.note ?? note).trim() || undefined;
      const next = await api.saveWorkshopVersion(blockId, template, noteText, options.force ? undefined : base || undefined);
      const wasSubmitted = detail.status === "submitted";
      setDetail(next);
      histReset(next.template as WorkshopTemplate);
      setBase(next.version);
      setNote("");
      setDraft(null);
      setConflict(null);
      writeDraft(user.id, blockId, null);
      setViewing(null);
      closePanels();
      setMessage({ kind: "ok", text: `Gespeichert als Version ${next.version}.` + (wasSubmitted && next.status !== "submitted" ? " Die Übung war eingereicht und ist wieder ein Entwurf. Reiche sie erneut ein, wenn sie fertig ist." : "") });
    } catch (error) {
      const found = conflictOf(error);
      if (found) setConflict({ ...found, template, note: options.note ?? note });
      else setMessage({ kind: "error", text: errorMessage(error) });
    }
    setBusy(null);
  }, [detail, tpl, busy, blockId, note, base, histReset, user.id]);

  // Tastenkürzel: Strg/Cmd+S speichern, Strg/Cmd+Z rückgängig (außerhalb von Textfeldern); ein Listener für die ganze Lebenszeit
  const onKey = useRef<(event: KeyboardEvent) => void>(() => undefined);
  onKey.current = (event) => {
    const mod = event.metaKey || event.ctrlKey;
    if (!mod) return;
    const key = event.key.toLowerCase();
    if (key === "s") { event.preventDefault(); if (canEdit && dirty) void save(); return; }
    if (inTextField(event.target)) return;
    if (key === "z" && !event.shiftKey) { event.preventDefault(); histUndo(); }
    else if ((key === "z" && event.shiftKey) || key === "y") { event.preventDefault(); histRedo(); }
  };
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKey.current(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  // Testen
  const runTest = async () => {
    if (!detail || !tpl || busy) return;
    setBusy("test");
    setMessage(null);
    const signal = begin();
    try {
      const data = await api.testWorkshop(blockId, dirty ? tpl : undefined, signal);
      setReport({ data, json: tplJson, unsaved: dirty });
      if (!dirty) void load(true);
    } catch (error) {
      if (isAbort(error)) { setMessage({ kind: "info", text: "Test abgebrochen." }); void load(true); }
      else setMessage({ kind: "error", text: errorMessage(error) });
    }
    setBusy(null);
  };
  const pick = (target: ReportPick) => {
    setLevel(target.level);
    if (target.seed !== null) setSeed(target.seed);
  };

  // Ablauf: einreichen · freigeben · zurückziehen · löschen · verschieben
  const flow = async (name: string, action: (signal: AbortSignal) => Promise<WorkshopBlockDetail | unknown>, done: (next?: WorkshopBlockDetail) => void) => {
    if (busy) return;
    setBusy(name);
    setMessage(null);
    const signal = begin();
    try {
      const result = await action(signal);
      const next = result && typeof result === "object" && "template" in result ? (result as WorkshopBlockDetail) : undefined;
      if (next) setDetail(next);
      done(next);
    } catch (error) {
      // der Server kann schon fertig gewesen sein (Datenbank-Commit): Stand neu laden, nicht „Abgebrochen.“ stehen lassen
      if (isAbort(error)) { setMessage({ kind: "info", text: "Abgebrochen. Der Stand wird neu geladen." }); void load(true); }
      else setMessage({ kind: "error", text: errorMessage(error) });
    }
    setBusy(null);
  };
  const submit = () => flow("submit", async (signal) => {
    // die gespeicherte Version ist noch nicht (erfolgreich) getestet: erst testen, bei Fehlern nicht einreichen
    if (detail?.testOk !== true) {
      const data = await api.testWorkshop(blockId, undefined, signal);
      setReport({ data, json: savedJson });
      if (!data.ok) throw new ApiError("Einreichen nicht möglich: Der Test hat Fehler gefunden. Sie stehen im Prüfbericht rechts.", 422);
    }
    return api.submitWorkshop(blockId, signal);
  }, () => { closePanels(); setMessage({ kind: "ok", text: "Eingereicht. Die Aufgaben-Moderation sieht die Übung jetzt und gibt sie frei. Wenn du jetzt noch etwas änderst, wird sie wieder zum Entwurf." }); });
  /** Freigeben: die genannte Version (eingereichte bzw. gezeigte, nie stillschweigend die neueste); `confirmed` = Wegfall genutzter Stufen bestätigt */
  const publish = async (confirmed = false) => {
    if (busy || !detail) return;
    setBusy("publish");
    setMessage(null);
    setDropConfirm(null);
    const signal = begin();
    try {
      // getestet wird auf dem Server (er speichert das Ergebnis); hier nur freigeben
      const next = await api.publishWorkshop(blockId, publishVersion, confirmed, signal);
      await reloadWorkshopBlocks({ fresh: true });
      setDetail(next);
      setDropConfirm(null);
      setMessage({ kind: "ok", text: "Freigegeben. Die Übung steht jetzt im Katalog.", catalog: true });
    } catch (error) {
      // Stufen fallen weg, die noch verwendet werden: der Server nennt die Nutzung und verlangt eine ausdrückliche Bestätigung
      const removed = error instanceof ApiError && error.status === 409 && Array.isArray(error.body?.removedLevels) ? (error.body!.removedLevels as number[]) : null;
      if (isAbort(error)) { setMessage({ kind: "info", text: "Abgebrochen. Der Stand wird neu geladen." }); void reloadWorkshopBlocks({ fresh: true }); void load(true); }
      else if (removed && removed.length) setDropConfirm({ message: (error as ApiError).message.replace(/\s*Zum Freigeben trotzdem bestätige.*$/s, ""), removed, usage: (error as ApiError).body?.usage as WorkshopUsage | undefined });
      else setMessage({ kind: "error", text: errorMessage(error) });
    }
    setBusy(null);
  };
  /** Zurückziehen: die Bestätigung gilt für die Nutzung, die der Dialog zeigt; nennt der Server (409) eine andere, geht der Dialog mit ihr wieder auf */
  const unpublish = async () => {
    if (busy) return;
    setBusy("unpublish");
    setMessage(null);
    try {
      const next = await api.unpublishWorkshop(blockId, (usage?.total ?? 0) > 0);
      await reloadWorkshopBlocks({ fresh: true });
      setDetail(next);
      setMessage({ kind: "ok", text: "Zurückgezogen. Die Übung ist nicht mehr im Katalog." });
    } catch (error) {
      const found = error instanceof ApiError && error.status === 409 ? (error.body?.usage as WorkshopUsage | undefined) : undefined;
      if (found && typeof found.total === "number") { setUsage(found); setConfirm("unpublish"); }
      else setMessage({ kind: "error", text: errorMessage(error) });
    }
    setBusy(null);
  };
  const remove = () => flow("delete", async () => { await api.deleteWorkshop(blockId); await reloadWorkshopBlocks({ fresh: true }); return null; }, () => { guard.skip(); writeDraft(user.id, blockId, null); clearWorkshopChat(user.id, blockId); navigate(href.teacherWorkshop()); });
  const move = (sectionId: string) => flow("move", () => api.moveWorkshop(blockId, sectionId), () => { setMoving(false); setMessage({ kind: "ok", text: "Verschoben." }); void reloadWorkshopBlocks({ fresh: true }); });
  const comment = async (text: string) => {
    setBusy("comment");
    try { setDetail(await api.commentWorkshop(blockId, text)); } catch (error) { setMessage({ kind: "error", text: errorMessage(error) }); }
    setBusy(null);
  };
  /** Zurückziehen: erst die aktuelle Nutzung holen (Hausaufgaben, Freigaben, Serien, Pläne) */
  const askUnpublish = () => {
    setUsage(undefined);
    setConfirm("unpublish");
    api.workshopBlock(blockId).then((fresh) => setUsage(fresh.usage ?? null)).catch(() => setUsage(null));
  };

  const view = async (version: number | null) => {
    if (version === null) { setViewing(null); return; }
    setBusy("view");
    try {
      const old = await api.workshopBlock(blockId, version);
      setViewing({ version, template: old.template as WorkshopTemplate });
      setTab("aufgabe");
    } catch (error) { setMessage({ kind: "error", text: errorMessage(error) }); }
    setBusy(null);
  };
  const restore = (version: number) => {
    if (dirty) { setRestoring(version); return; }
    void doRestore(version);
  };
  const doRestore = (version: number) => {
    void (async () => {
      setBusy("view");
      try {
        const old = await api.workshopBlock(blockId, version);
        setBusy(null);
        await save({ template: old.template as WorkshopTemplate, note: `Wiederhergestellt aus Version ${version}` });
      } catch (error) { setMessage({ kind: "error", text: errorMessage(error) }); setBusy(null); }
    })();
  };

  // Formel-Schreibweise umschalten (wandelt die ganze Vorlage um; bei Fehler bleibt alles, wie es ist)
  const switchNotation = (to: "tex" | "typst") => {
    if (!tpl || !canEdit || notationOf(tpl) === to) return;
    try {
      histSet(convertTemplate(tpl, to), false);
      setMessage(null);
    } catch (error) {
      setMessage({ kind: "error", text: error instanceof NotationError ? `Umwandeln nicht möglich: ${error.message}` : errorMessage(error) });
    }
  };

  if (loadError) return <main className="page teacher-page"><ErrorBox message={loadError} onRetry={() => { setLoadError(null); void load(); }} /><p><a href={href.teacherWorkshop()}>Zur Werkstatt</a></p></main>;
  if (!detail || !tpl || !shown || !sample) return <main className="page teacher-page"><Loading /></main>;

  const status = detail.status;
  const liveCurrent = status === "published" && detail.publishedVersion === detail.version;
  const stale = !!report && report.json !== shownJson;
  /** der Prüfbericht zum angezeigten Stand ist rot: Einreichen geht dann nicht */
  const redReport = !!report && !stale && !report.data.ok;
  const needSave = dirty ? "Speichere zuerst die Änderungen." : undefined;
  const tested = detail.testOk === true;
  const levelKeys = (["1", "2", "3"] as const).filter((key) => shown.levels?.[key]);
  const place = findSection(detail.sectionId);
  /** Moderation (ohne Admin) gibt keine Entwürfe frei – erst wenn die Autorin oder der Autor eingereicht hat */
  const waitForSubmit = !user.isAdmin && status !== "submitted";
  // „eingereicht“ nur ergänzen, wenn versionText es nicht schon sagt („Version 3 (eingereicht) – freigegeben ist Version 2“)
  const submittedNote = status !== "submitted" ? ""
    : detail.submittedVersion && detail.submittedVersion !== detail.version ? ` · eingereicht: Version ${detail.submittedVersion}`
      : detail.publishedVersion === null || detail.publishedVersion === detail.version ? " · eingereicht" : "";
  /** welche Version die Freigabe nimmt: bei „eingereicht“ die eingereichte, sonst die neueste (bei „freigegeben“ die gezeigte) */
  const publishVersion = status === "submitted" && detail.submittedVersion ? detail.submittedVersion : detail.version;

  const setLevelLabel = (key: "1" | "2" | "3", label: string) => change({ ...tpl, levels: { ...tpl.levels, [key]: { ...(tpl.levels[key] as TemplateLevel), label } } });
  const addLevel = () => {
    // nächster freier Schlüssel (nicht „Anzahl + 1“: bei den Stufen 1 und 3 ist 2 frei)
    const key = (["1", "2", "3"] as const).find((k) => !tpl.levels?.[k]);
    if (!key) return;
    change({ ...tpl, levels: { ...tpl.levels, [key]: { label: "" } } });
  };
  const removeLevel = () => {
    const last = levelKeys[levelKeys.length - 1];
    const { [last]: _gone, ...rest } = tpl.levels;
    change(withToolGone({ ...tpl, levels: rest }, last));
    if (Number(last) === level) setLevel(1);
  };
  const notation = notationOf(shown);
  // „Formeln: TeX/Typst“ nur, wenn die Vorlage überhaupt eine Formel enthält ($…$ im Text oder ein tex-/math-Feld)
  const hasFormula = /\$[^$\n]+\$|"(?:tex|math)":/.test(JSON.stringify(shown));
  const tabs = [
    { id: "aufgabe", label: "Aufgabe" },
    ...(tier === "expert" ? [{ id: "json", label: "JSON" }] : []),
    { id: "ki", label: "KI-Assistent" },
    { id: "versionen", label: "Versionen" },
    ...(detail.can.edit || detail.can.publish ? [{ id: "meldungen", label: "Meldungen", ...(detail.newReports ? { count: detail.newReports } : {}) }] : []),
    { id: "kommentare", label: "Kommentare", count: detail.comments.length },
  ];
  const tierInfo = TIERS.find((item) => item.id === tier)!;

  return (
    <main className="page teacher-page ws-page ws-editor">
      <PageHead
        crumbs={[{ label: "Werkstatt", href: href.teacherWorkshop() }, { label: shown.title || "Ohne Titel" }]}
        title={shown.title || "Ohne Titel"}
        meta={(
          <>
            <span className={"ws-meta-details" + (details ? " is-open" : "")}>
              <StatusChip status={status} />
              <TestChip ok={detail.testOk} unsavedOk={!!report && !!report.unsaved && report.data.ok && !stale} edited={unsaved} />
              <span>{versionText(detail)}{submittedNote}</span>
              <span>{detail.replaces ? "ersetzt eingebaute Übung · " : ""}{placeText(detail.sectionId)}</span>
            </span>
            {unsaved && <span className="ws-dirty">{!dirty ? "JSON-Text nicht übernommen" : onlyNotation ? "Formel-Schreibweise geändert, noch nicht gespeichert" : "ungespeicherte Änderungen"}</span>}
          </>
        )}
        actions={(
          <>
            <button type="button" className="ws-details-btn" aria-expanded={details} onClick={() => setDetails(!details)}>{details ? "Details ausblenden" : "Details"}</button>
            {canEdit && (
              <input className={"ws-note" + (details ? " is-open" : "")} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Notiz (optional)" aria-label="Notiz zur Version" maxLength={200}
                onKeyDown={(event) => { if (event.key === "Enter" && dirty) void save(); }} />
            )}
            {/* Rückgängig/Wiederholen stehen bei „Speichern“ (auf dem Handy eine Zeile statt zwei) */}
            {canEdit && <span className="ws-undo">
              <button type="button" className="icon-button" aria-label="Rückgängig" title="Rückgängig (Strg/Cmd + Z)" disabled={!hist.canUndo || !canEdit} onClick={histUndo}><Undo2 size={20} aria-hidden="true" /></button>
              <button type="button" className="icon-button" aria-label="Wiederholen" title="Wiederholen (Strg/Cmd + Umschalt + Z)" disabled={!hist.canRedo || !canEdit} onClick={histRedo}><Redo2 size={20} aria-hidden="true" /></button>
            </span>}
            {canEdit && <button type="button" className="button primary" disabled={!dirty || !!busy} onClick={() => void save()} title="Strg/Cmd + S"><Save size={20} aria-hidden="true" /> {busy === "save" ? "Speichert …" : "Speichern"}</button>}
          </>
        )}
      />

      {message && (
        <div className={"notice " + (message.kind === "error" ? "notice-error" : message.kind === "ok" ? "notice-ok" : "notice-info")} role={message.kind === "error" ? "alert" : "status"}>
          <p>{message.text}</p>
          {message.catalog && <a className="button secondary small" href={href.block(blockId)}><ExternalLink size={16} aria-hidden="true" /> Im Katalog ansehen</a>}
        </div>
      )}
      {draft && (
        <div className="notice notice-info" role="status">
          <p>
            In diesem Browser liegt ein ungespeicherter Entwurf vom {new Date(draft.at).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}.
            {draft.outdated && ` Er baut auf Version ${draft.base} auf, inzwischen gibt es Version ${detail.version}. Eine einfache Wiederherstellung würde neuere Änderungen überdecken.`}
          </p>
          <span className="ws-notice-actions">
            <button type="button" className="button secondary small" onClick={() => { writeDraft(user.id, blockId, null); setDraft(null); }}>Verwerfen</button>
            <button type="button" className={"button small " + (draft.outdated ? "secondary" : "primary")} onClick={() => { try { histSet(JSON.parse(draft.json) as WorkshopTemplate, false); } catch { /* defekt */ } if (draft.text) { jsonKeep.current = { text: draft.text, origin: draft.origin ?? draft.text }; setJsonDirty(true); } setDraft(null); }}>{draft.outdated ? "Trotzdem wiederherstellen" : "Wiederherstellen"}</button>
          </span>
        </div>
      )}
      {viewing && (
        <div className="notice notice-info" role="status">
          <p>Du siehst Version {viewing.version} (nur ansehen).</p>
          <span className="ws-notice-actions">
            <button type="button" className="button secondary small" onClick={() => setViewing(null)}>Zurück zur aktuellen</button>
            {detail.can.edit && <button type="button" className="button primary small" disabled={!!busy} onClick={() => restore(viewing.version)}><RotateCcw size={16} aria-hidden="true" /> Als neue Version wiederherstellen</button>}
          </span>
        </div>
      )}

      <div className="ws-toolbar">
        <div className="ws-tier-box">
          <div className="seg ws-tier" role="radiogroup" aria-label="Bearbeitungsstufe">
            {TIERS.map((item) => (
              <button key={item.id} type="button" role="radio" aria-checked={tier === item.id} className={tier === item.id ? "on" : ""} onClick={() => setTier(item.id)}>{item.label}</button>
            ))}
          </div>
          <p className="ws-tier-help">{tierInfo.text}</p>
        </div>
        <div className="ws-tools">
          <GuideLink compact onOpen={() => setGuide(true)} />
        </div>
        {hasFormula && <div className="ws-notation" role="group" aria-label="Formeln">
          <span className="small-print muted">Formeln:</span>
          <div className="seg" role="radiogroup" aria-label="Formel-Schreibweise">
            {(["tex", "typst"] as const).map((id) => (
              <button key={id} type="button" role="radio" aria-checked={notation === id} className={notation === id ? "on" : ""} disabled={!canEdit} onClick={() => switchNotation(id)}>{id === "tex" ? "TeX" : "Typst"}</button>
            ))}
          </div>
        </div>}
        <div className="ws-flow">
          <button type="button" className={"button " + (tested || liveCurrent ? "secondary" : "primary")} disabled={!!busy} onClick={() => void runTest()}><FlaskConical size={20} aria-hidden="true" /> {busy === "test" ? "Testet …" : "Testen"}</button>
          {(busy === "test" || busy === "submit" || busy === "publish") && <button type="button" className="button ghost" ref={cancelButton} onClick={() => control.current?.abort()}>Abbrechen</button>}
          {(busy === "test" || busy === "submit" || busy === "publish") && <span className="small-print muted ws-busy-note" role="status">{busy === "test" ? "Prüfe die Übung …" : busy === "submit" ? "Prüfe die Übung, dann wird sie eingereicht …" : "Prüfe die Übung, dann wird sie freigegeben …"}</span>}
          {detail.can.submit && status !== "submitted" && !liveCurrent && (
            <button type="button" className={"button " + (tested && !detail.can.publish ? "primary" : "secondary")} disabled={!!busy || dirty || redReport} title={redReport ? "Der Test hat Fehler gefunden (Prüfbericht rechts). Behebe sie, dann kannst du einreichen." : needSave} onClick={() => setConfirm("submit")}><Send size={20} aria-hidden="true" /> Einreichen</button>
          )}
          {detail.can.publish && !liveCurrent && (waitForSubmit
            ? <button type="button" className="button secondary" disabled title="Freigeben kannst du nur eine eingereichte Version: Die Autorin oder der Autor reicht sie erst ein."><Upload size={20} aria-hidden="true" /> Einreichen abwarten</button>
            : <button type="button" className={"button " + (tested ? "primary" : "secondary")} disabled={!!busy || dirty} title={needSave ?? (tested ? undefined : "Wird vor dem Freigeben automatisch getestet.")} onClick={() => setConfirm("publish")}><Upload size={20} aria-hidden="true" /> {status === "published" ? `Version ${publishVersion} freigeben` : status === "draft" ? "Direkt freigeben" : "Freigeben"}</button>
          )}
          {detail.can.publish && status === "published" && (
            <button type="button" className="button secondary" disabled={!!busy} onClick={askUnpublish}><Undo size={20} aria-hidden="true" /> Zurückziehen</button>
          )}
          {(status === "published" || detail.can.move || detail.can.delete) && (
            <Pop label="Weitere Aktionen" className="ws-more" button={<><MoreHorizontal size={20} aria-hidden="true" /> Mehr</>}>
              {(close) => (
                <>
                  {status === "published" && <MenuItem icon={<ExternalLink size={18} />} label="Im Katalog ansehen" href={href.block(blockId)} onClick={close} />}
                  {detail.can.move && <MenuItem icon={<FolderInput size={18} />} label="Verschieben …" disabled={!!busy} onClick={() => { close(); setMoving(true); }} />}
                  {detail.can.delete && <MenuItem icon={<Trash2 size={18} />} label="Löschen …" danger disabled={!!busy} onClick={() => { close(); setConfirm("delete"); }} />}
                </>
              )}
            </Pop>
          )}
          {/* warum „Einreichen“ gesperrt ist, steht sichtbar daneben (nicht nur als Tooltip) */}
          {detail.can.submit && status !== "submitted" && !liveCurrent && !busy && (redReport || dirty) && (
            <p className="ws-flow-hint" role="status">
              {redReport
                ? <>Erst die Fehler im Prüfbericht beheben. <button type="button" className="link-button" onClick={() => document.getElementById("ws-report")?.scrollIntoView({ behavior: "smooth", block: "start" })}>Zum Prüfbericht</button></>
                : "Erst die Änderungen speichern."}
            </p>
          )}
        </div>
      </div>

      <FormProblems problems={formProblems} onJson={tab === "json" ? undefined : () => { if (tier !== "expert") setTier("expert"); setTab("json"); }} expert={tier === "expert"} />
      <div className="ws-grid">
        <div className="ws-left">
          <Tabs items={tabs} current={tab} label="Bereiche des Editors" onSelect={(id) => setTab(id as LeftTab)} className="ws-tabs" />
          {tab === "aufgabe" && (
            <fieldset className="ws-fieldset" disabled={!canEdit}>
              <section className="ws-card">
                <h2 className="ws-card-title">Allgemein</h2>
                <label className="field">
                  <span>Titel (als Handlung)</span>
                  <input value={shown.title} onChange={(event) => change({ ...tpl, title: event.target.value })} placeholder={`z. B. ${exampleTexts.title}`} />
                </label>
                <label className="field">
                  <span>Was wird geübt? (ein Satz)</span>
                  <input value={shown.description ?? ""} placeholder={`z. B. ${exampleTexts.description}`} onChange={(event) => change({ ...tpl, description: event.target.value })} />
                </label>
                <div className="field">
                  <span>Stufen und Hilfsmittel</span>
                  <ul className="ws-level-list">
                    {levelKeys.map((key) => (
                      <li key={key}>
                        <span className={"ws-level-no lv" + key}>{key}</span>
                        <input value={isDefaultLabel(shown.levels[key]?.label, key) ? "" : shown.levels[key]?.label ?? ""} aria-label={`Beschreibung der Stufe ${key}`} placeholder="Was ist in dieser Stufe anders?" onChange={(event) => setLevelLabel(key, event.target.value)} />
                        <ToolSeg label={`Hilfsmittel in Stufe ${key}`} value={toolOf(shown, key)} onChange={(tool) => change(withTool(tpl, key, tool))} disabled={tier === "simple"} />
                      </li>
                    ))}
                  </ul>
                  <p className="muted small-print">Es gibt die Stufen leicht, mittel und schwer, ohne Lücke (1, dann 2, dann 3). Zufallswerte können je Stufe anders sein (Bereich „Zufallswerte“).{tier === "simple" && " Stufen und Hilfsmittel ändern geht ab „Mittel“, hier nur die Texte."}</p>
                  <div className="ws-level-actions">
                    {levelKeys.length < 3 && <button type="button" className="button ghost small" disabled={tier === "simple"} onClick={addLevel}>Stufe {levelKeys.length + 1} hinzufügen</button>}
                    {levelKeys.length > 1 && <button type="button" className="button ghost small" disabled={tier === "simple"} onClick={removeLevel}>Stufe {levelKeys.length} entfernen</button>}
                  </div>
                </div>
              </section>
              {tier !== "simple" && <Safe what="Der Bereich „Zufallswerte“" value={shown}><VarsEditor template={shown} onChange={change} tier={tier} sampleEnv={sample.env} /></Safe>}
              <Safe what="Der visuelle Editor" value={shown}><TaskTemplateEditor template={shown} onChange={change} tier={tier} onMedium={() => setTier("medium")} level={activeLevel} sampleEnv={sample.env} /></Safe>
            </fieldset>
          )}
          {tab === "json" && tier === "expert" && <JsonTab formProblems={formProblems.length} keep={jsonKeep} onDirty={setJsonDirty} value={shown} readOnly={!canEdit} onApply={(next) => histSet(next as WorkshopTemplate, false)} />}
          {(tab === "ki" || kiSeen) && (
            <div className="ws-ai" hidden={tab !== "ki"}>
              <WorkshopChat storageKey={blockId} userId={user.id} template={shown} report={report?.data ?? null} onApply={(next) => { if (canEdit) { histSet(next as WorkshopTemplate, false); setTab("aufgabe"); } }} />
              <p className="muted small-print">Die Antwort der KI ersetzt die Vorlage erst nach „Übernehmen“. Mit dem Pfeil „Rückgängig“ oben kommst du zurück.</p>
            </div>
          )}
          {tab === "versionen" && <VersionsTab versions={detail.versions} shown={detail.version} live={detail.publishedVersion} viewing={viewing?.version ?? null} canEdit={detail.can.edit} busy={!!busy} onView={(v) => void view(v)} onRestore={restore} />}
          {tab === "meldungen" && <ReportsTab blockId={blockId} onRead={() => void load(true)} />}
          {tab === "kommentare" && <CommentsTab comments={detail.comments} busy={busy === "comment"} onSend={comment} />}
        </div>

        <div className="ws-right" ref={setRightPane}>
          <Safe what="Die Vorschau" value={shown}><Preview template={shown} level={activeLevel} onMedium={tier === "simple" ? () => setTier("medium") : undefined} onLevel={setLevel} seed={seed} onSeed={setSeed} sample={sample} /></Safe>
          {report && <div id="ws-report"><Safe what="Der Prüfbericht" value={report}><TestReport report={report.data} stale={stale} unsaved={report.unsaved} onPick={pick} /></Safe></div>}
        </div>
      </div>

      <button type="button" className={"button primary ws-preview-fab" + (fieldFocused || previewInView ? " is-hidden" : "")} tabIndex={fieldFocused || previewInView ? -1 : 0} aria-hidden={fieldFocused || previewInView} onClick={() => rightPane?.scrollIntoView({ behavior: "smooth", block: "start" })}>
        <Eye size={18} aria-hidden="true" /> Vorschau
      </button>

      {guard.dialog}
      {guide && <GuideDialog onClose={() => setGuide(false)} />}
      {moving && <MoveDialog current={detail.sectionId} busy={busy === "move"} onClose={() => setMoving(false)} onMove={(id) => void move(id)} />}
      {confirm === "delete" && <ConfirmDialog title="Übung löschen?" text="Die Übung und alle ihre Versionen werden gelöscht. Das lässt sich nicht rückgängig machen." confirmLabel="Löschen" danger onCancel={() => setConfirm(null)} onConfirm={() => { setConfirm(null); void remove(); }} />}
      {confirm === "submit" && (
        <ConfirmDialog
          title="Zur Freigabe einreichen?"
          text={(
            <>
              Die Aufgaben-Moderation sieht Version {detail.version} jetzt und kann sie freigeben. Wenn du danach etwas änderst und speicherst, wird die Übung wieder zum Entwurf und muss erneut eingereicht werden.
              {!tested && <strong> Version {detail.version} ist noch nicht (erfolgreich) getestet. Sie wird vor dem Einreichen automatisch getestet, bei Fehlern wird nicht eingereicht.</strong>}
            </>
          )}
          confirmLabel="Einreichen"
          onCancel={() => setConfirm(null)}
          onConfirm={() => { setConfirm(null); void submit(); }}
        />
      )}
      {confirm === "publish" && (
        <ConfirmDialog
          title={`Version ${publishVersion} freigeben?`}
          text={(
            <>
              {detail.publishedVersion !== null && detail.publishedVersion !== publishVersion ? (
                <>
                  Version {publishVersion} von „{shown.title}“ <strong>ersetzt die freigegebene Version {detail.publishedVersion} für alle Schüler:innen</strong>: Wer die Übung künftig übt oder als Hausaufgabe bekommt, sieht die neue Fassung.
                  Bereits gespeicherte Ergebnisse bleiben erhalten.
                </>
              ) : (
                <>
                  „{shown.title}“ wird <strong>sichtbar für alle Schüler:innen{place ? ` von ${bookName(place.book)}` : ""}</strong>{place ? <> (Abschnitt {sectionName(place.section)})</> : null} und kann dort geübt und als Hausaufgabe gegeben werden.
                </>
              )}
              {detail.replaces && " Sie ersetzt dabei die eingebaute Übung."}
              {tested ? "" : " Vorher wird die Übung automatisch getestet."} Zurückziehen ist jederzeit möglich.
            </>
          )}
          confirmLabel="Freigeben"
          onCancel={() => setConfirm(null)}
          onConfirm={() => { setConfirm(null); void publish(false); }}
        />
      )}
      {confirm === "unpublish" && (
        <Dialog
          title="Übung zurückziehen?"
          onClose={() => setConfirm(null)}
          actions={(
            <>
              <button type="button" className="button secondary" onClick={() => setConfirm(null)} data-keep-enter>Abbrechen</button>
              <button type="button" className="button danger" disabled={usage === undefined || !!busy} onClick={() => { setConfirm(null); void unpublish(); }} data-keep-enter>Zurückziehen</button>
            </>
          )}
        >
          <p>Die Übung verschwindet aus dem Katalog. Bereits gespeicherte Ergebnisse bleiben erhalten.</p>
          {usage === undefined && <p className="muted small-print">Nutzung wird geprüft …</p>}
          {usage && usage.total === 0 && <p className="muted">Die Übung wird nirgends verwendet.</p>}
          {usage && usage.total > 0 && (
            <div className="notice notice-warn" role="alert">
              <div>
                <p><strong>Achtung, die Übung wird noch verwendet:</strong> {usage.summary}. Schüler:innen können sie dort nach dem Zurückziehen nicht mehr üben; gemischte Einträge werden mit den übrigen Übungen weiter geübt.</p>
              </div>
            </div>
          )}
        </Dialog>
      )}
      {restoring !== null && (
        <ConfirmDialog
          title={`Version ${restoring} wiederherstellen?`}
          text="Du hast Änderungen, die noch nicht gespeichert sind. Beim Wiederherstellen gehen sie verloren: Die Übung wird als neue Version aus der alten gespeichert. (Die alten Versionen bleiben erhalten.)"
          confirmLabel="Wiederherstellen"
          cancelLabel="Abbrechen"
          danger
          onCancel={() => setRestoring(null)}
          onConfirm={() => { const v = restoring; setRestoring(null); doRestore(v); }}
        />
      )}
      {dropConfirm && (
        <ConfirmDialog
          title={`${dropConfirm.removed.length === 1 ? `Stufe ${dropConfirm.removed[0]} fällt` : `Stufen ${dropConfirm.removed.join(" und ")} fallen`} weg. Trotzdem freigeben?`}
          text={(
            <>
              <span>{dropConfirm.message}</span>
              {dropConfirm.usage && dropConfirm.usage.total > 0 && <span> Nutzung insgesamt: {dropConfirm.usage.summary}.</span>}
            </>
          )}
          confirmLabel="Trotzdem freigeben"
          cancelLabel="Abbrechen"
          danger
          onCancel={() => setDropConfirm(null)}
          onConfirm={() => void publish(true)}
        />
      )}
      {conflict && (
        <Dialog
          title="Es gibt eine neuere Version"
          onClose={() => setConflict(null)}
          actions={(
            <>
              <button type="button" className="button secondary" onClick={() => setConflict(null)}>Abbrechen</button>
              <button type="button" className="button secondary" onClick={() => { const v = conflict.version; setConflict(null); void load(true).then(() => view(v)); }}>Neue Version ansehen</button>
              <button type="button" className="button primary" onClick={() => void save({ template: conflict.template, note: conflict.note, force: true })}>Trotzdem speichern</button>
            </>
          )}
        >
          <p>Inzwischen gibt es <strong>Version {conflict.version}</strong>{conflict.by ? <> (von {conflict.by})</> : null}. Du hast auf Version {base} aufgebaut.</p>
          <p className="muted small-print">„Trotzdem speichern“ legt deine Fassung als neueste Version an, die andere bleibt in der Versionsliste erhalten und lässt sich wiederherstellen.</p>
        </Dialog>
      )}
    </main>
  );
}

/** Beim Entfernen einer Stufe fällt auch deren Hilfsmittel weg */
function withToolGone(template: WorkshopTemplate, key: "1" | "2" | "3"): WorkshopTemplate {
  return template.tools?.[key] ? withTool(template, key, "none") : template;
}

function MoveDialog({ current, busy, onClose, onMove }: { current: string | null; busy: boolean; onClose: () => void; onMove: (sectionId: string) => void }) {
  const [sectionId, setSectionId] = useState<string | null>(current);
  return (
    <Dialog title="Übung verschieben" onClose={onClose} actions={(
      <>
        <button type="button" className="button secondary" onClick={onClose}>Abbrechen</button>
        <button type="button" className="button primary" disabled={busy || !sectionId || sectionId === current} onClick={() => sectionId && onMove(sectionId)}>Verschieben</button>
      </>
    )}>
      <SectionPicker value={sectionId} onChange={setSectionId} />
    </Dialog>
  );
}
