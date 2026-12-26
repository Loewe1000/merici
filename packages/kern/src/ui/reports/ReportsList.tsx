// Postfach (Verwaltung → Postfach): Meldungen, Vorschläge und App-Feedback im selben Aufbau. Links die Liste, nach Stand gruppiert
// („Passt noch nicht“, „Neu“, „In Arbeit“, „Wartet auf das Kind“, „Erledigt“; Neu, Wartet und Erledigt lassen sich einklappen,
// Wartet und Erledigt sind anfangs zu), rechts das Detail. Schmal (bis 1023 px):
// erst die Liste, Antippen öffnet das Detail mit Zurück.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Flag, Lightbulb, MessageSquare, Search } from "lucide-react";
import type { Report, ReportKind } from "@app/src/shared/api-types";
import { api, errorMessage } from "@app/src/api";
import { ConfirmDialog, ErrorBox, Loading } from "../common";
import { Empty } from "../layout";
import { Select } from "../Select";
import { compareFor, compareTag, useNear } from "./Compare";
import { notifyChanged } from "./counts";
import { ART_LABEL, KURS_ART, listTime } from "./labels";
import { ReportDetail } from "./ReportDetail";
import { activityOf, GROUP_ORDER, artOf, exerciseName, groupInfo, groupOf, pillOf, searchText, stageOf, titleOf, type Group } from "./stage";

const WIDE = "(min-width: 1024px)";
/** Gruppen zum Einklappen und welche davon anfangs zu sind */
const FOLDABLE: ReadonlySet<Group> = new Set<Group>(["neu", "wartet", "erledigt"]);
const FOLDED_START: readonly Group[] = ["wartet", "erledigt"];

/** Breit genug für Liste und Detail nebeneinander? */
export function useWide(): boolean {
  const [wide, setWide] = useState(() => typeof window === "undefined" || !window.matchMedia ? true : window.matchMedia(WIDE).matches);
  useEffect(() => {
    if (!window.matchMedia) return;
    const query = window.matchMedia(WIDE);
    const update = () => setWide(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return wide;
}

/** Zeile der Liste: Befund und Zeit, Name und Herkunft, Übung, höchstens ein Status-Tag */
function Row({ report, selected, onOpen }: { report: Report; selected: boolean; onOpen: () => void }) {
  const [ref, near] = useNear<HTMLLIElement>();
  const compare = near ? compareFor(report) : null;
  const stage = stageOf(report);
  const pill = pillOf(report);
  const changed = compareTag(compare?.kind);
  const name = report.role ? report.userName ?? "Konto gelöscht" : null;
  const origin = report.role === "teacher" ? "Lehrkraft" : !report.role ? "ohne Anmeldung" : null;
  const who = [name, origin].filter(Boolean).join(" · ");
  const tag = stage === "passt-nicht" ? { cls: "bad", label: "Passt noch nicht" } : stage === "nichts" ? { cls: "same", label: pill.label } : changed ? { cls: "chg", label: changed.label } : null;
  return (
    <li ref={ref}>
      <button type="button" className="pf-row" aria-current={selected ? "true" : undefined} onClick={onOpen}>
        <span className="l1"><span className="ttl">{titleOf(report)}</span><span className="when">{listTime(report.createdAt)}</span></span>
        <span className="l2">{who || "Ohne Anmeldung"}</span>
        {report.kind === "report" && <span className="l2 ex">{exerciseName(report)}</span>}
        {tag && <span className="l3"><span className={"pf-tag " + tag.cls}>{tag.label}</span></span>}
      </button>
    </li>
  );
}

export function ReportsList({ kind }: { kind: ReportKind }) {
  const [reports, setReports] = useState<Report[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Report | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [art, setArt] = useState<string>("alle");
  const [folded, setFolded] = useState<ReadonlySet<Group>>(() => new Set(FOLDED_START));
  const toggleGroup = (group: Group) => setFolded((prev) => { const next = new Set(prev); if (next.has(group)) next.delete(group); else next.add(group); return next; });
  const wide = useWide();
  const scrollBack = useRef(0);

  const load = useCallback(async () => {
    setError(null);
    try { setReports((await api.reports({ kind })).reports); } catch (err) { setError(errorMessage(err)); }
  }, [kind]);
  useEffect(() => { void load(); }, [load]);

  // Auswahl neben der Suche in allen Reitern: Art (Meldungen, Feedback) bzw. Absender (Vorschläge)
  const arts = useMemo(() => {
    const list = reports ?? [];
    if (kind === "suggestion") return [...new Set(list.map((report) => (report.role === "teacher" ? "teacher" : report.role === "student" ? "student" : "anon")))].map((id) => ({ id, label: id === "teacher" ? "Lehrkräfte" : id === "student" ? "Schüler:innen" : "Ohne Anmeldung" }));
    if (kind === "feedback") return [...new Set(list.map((report) => report.category))].map((id) => ({ id, label: artOf(list.find((report) => report.category === id)!) }));
    const aufgaben = [...new Set(list.filter((report) => !report.context?.kurs).map((report) => report.category))].filter((item) => item in ART_LABEL).map((id) => ({ id: id as string, label: ART_LABEL[id] }));
    return list.some((report) => report.context?.kurs) ? [...aufgaben, KURS_ART] : aufgaben;
  }, [kind, reports]);
  const artKey = (report: Report) => (kind === "suggestion" ? (report.role === "teacher" ? "teacher" : report.role === "student" ? "student" : "anon") : report.context?.kurs ? KURS_ART.id : report.category);

  // gefiltert, nach Stand gruppiert, je Gruppe nach letzter Aktivität
  const groups = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const map = new Map<Group, Report[]>(GROUP_ORDER.map((group) => [group, []]));
    for (const report of reports ?? []) {
      if (art !== "alle" && artKey(report) !== art) continue;
      if (needle && !searchText(report).includes(needle)) continue;
      map.get(groupOf(stageOf(report)))!.push(report);
    }
    for (const list of map.values()) list.sort((a, b) => activityOf(b) - activityOf(a));
    return map;
  }, [reports, query, art, kind]);
  const searching = query.trim() !== "" || art !== "alle";
  const isFolded = (group: Group) => !searching && FOLDABLE.has(group) && folded.has(group);
  const visible = GROUP_ORDER.flatMap((group) => (isFolded(group) ? [] : groups.get(group) ?? []));
  const total = (reports ?? []).length;
  const openCount = (["passt-nicht", "neu", "arbeit"] as Group[]).reduce((sum, group) => sum + (groups.get(group)?.length ?? 0), 0);

  const selected = reports?.find((report) => report.id === selectedId) ?? null;
  // breit: immer eine Meldung offen (die erste der Liste), solange es eine gibt
  useEffect(() => {
    if (wide && !selected && visible.length > 0) setSelectedId(visible[0].id);
  }, [wide, selected, visible]);

  // schmal: das Detail ist ein Schritt im Verlauf, Zurück des Browsers führt zur Liste
  const pushed = useRef(false);
  const open = (id: string) => {
    if (!wide) {
      if (!selectedId) scrollBack.current = window.scrollY;
      if (!pushed.current) { try { window.history.pushState({ postfach: true }, ""); pushed.current = true; } catch { /* ohne Verlauf: nur der Knopf */ } }
      window.scrollTo(0, 0);
    }
    setSelectedId(id);
  };
  const toList = () => {
    setSelectedId(null);
    const y = scrollBack.current;
    setTimeout(() => window.scrollTo(0, y), 0);
  };
  const back = () => { if (pushed.current) window.history.back(); else toList(); };
  useEffect(() => {
    const onPop = () => { if (pushed.current) { pushed.current = false; toList(); } };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  });

  const replace = (next: Report) => {
    setReports((list) => (list ?? []).map((item) => (item.id === next.id ? next : item)));
    notifyChanged();
  };

  async function remove(report: Report) {
    setDeleting(null);
    try {
      await api.deleteReport(report.id);
      setReports((list) => (list ?? []).filter((item) => item.id !== report.id));
      if (selectedId === report.id) setSelectedId(null);
      notifyChanged();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  const noun = kind === "report" ? "Meldungen" : kind === "feedback" ? "App-Feedback" : "Vorschläge";
  const icon = kind === "report" ? <Flag size={28} /> : kind === "feedback" ? <MessageSquare size={28} /> : <Lightbulb size={28} />;
  const stelle = (report: Report) => (report.kind !== "report" ? null : report.context?.kurs ? `kurs:${report.context.kurs.id}:${report.context.kurs.level?.id ?? ""}` : report.blockId);
  const hier = selected && stelle(selected);
  const related = hier ? (reports ?? []).filter((item) => item.id !== selected.id && stelle(item) === hier) : [];
  const showList = wide || !selected;
  const showDetail = wide || !!selected;

  if (error && !reports) return <ErrorBox message={error} onRetry={() => void load()} />;
  if (!reports) return <Loading />;

  return (
    <div className="pf" data-view={selected && !wide ? "detail" : "list"}>
      {showList && (
        <section className="listpane" aria-label={noun}>
          <div className="filters">
            <div className="searchrow">
              <label className="searchbox">
                <Search size={18} aria-hidden="true" />
                <input type="search" value={query} placeholder="Suchen" aria-label={`${noun} durchsuchen`} onChange={(event) => setQuery(event.target.value)} />
              </label>
              <span className="pf-filter" data-disabled={arts.length < 2 ? "true" : undefined} title={arts.length < 2 ? "Nichts zum Filtern, es gibt nur eine Art" : undefined}>
              <Select<string>
                aria-label={kind === "suggestion" ? "Absender" : "Art"}
                highlight={art !== "alle"}
                value={art}
                disabled={arts.length < 2}
                onChange={setArt}
                options={[{ value: "alle", label: kind === "suggestion" ? "Alle Absender" : "Alle Arten" }, ...arts.map((item) => ({ value: item.id, label: item.label }))]}
              />
              </span>
            </div>
          </div>
          {error && <ErrorBox message={error} onRetry={() => void load()} />}
          <div className="rows">
            {total === 0 && <Empty icon={icon} title={kind === "report" ? "Noch keine Meldungen." : kind === "feedback" ? "Noch kein Feedback." : "Noch keine Vorschläge."} />}
            {total > 0 && searching && visible.length === 0 && <p className="pf-empty">Nichts für diese Suche.</p>}
            {total > 0 && !searching && openCount === 0 && <p className="pf-empty">Nichts offen. Alles bearbeitet.</p>}
            <p className="sortnote">Sortiert nach letzter Aktivität</p>
            {GROUP_ORDER.map((group) => {
              const list = groups.get(group) ?? [];
              if (list.length === 0) return null;
              const info = groupInfo(group, kind);
              const shut = isFolded(group);
              const head = (
                <>
                  <span className="gt">{info.title}</span><span className="count">{list.length}</span>
                  <span className="gx">{info.text}</span>
                </>
              );
              return (
                <section key={group} className={"group g-" + group} aria-label={info.title}>
                  {FOLDABLE.has(group) && !searching
                    ? <button type="button" className="ghead fold" aria-expanded={!shut} onClick={() => toggleGroup(group)}>{head}<ChevronDown size={18} aria-hidden="true" className={shut ? "" : "flip"} /></button>
                    : <h3 className="ghead">{head}</h3>}
                  {!shut && (
                    <ul>
                      {list.map((report) => <Row key={report.id} report={report} selected={report.id === selectedId} onOpen={() => open(report.id)} />)}
                    </ul>
                  )}
                </section>
              );
            })}
          </div>
        </section>
      )}

      {showDetail && (
        <section className="detailpane" aria-label="Auswahl">
          {selected
            ? <ReportDetail key={selected.id} report={selected} related={related} onChanged={replace} onDelete={() => setDeleting(selected)} onSelect={open} onBack={back} backLabel="Postfach" />
            : <div className="pf-empty">{total === 0 ? "" : "Wähle links einen Eintrag."}</div>}
        </section>
      )}

      {deleting && (
        <ConfirmDialog
          title={deleting.kind === "suggestion" ? "Vorschlag löschen?" : deleting.kind === "feedback" ? "Feedback löschen?" : "Meldung löschen?"}
          text={deleting.kind === "suggestion" ? "Der Vorschlag wird endgültig gelöscht." : deleting.kind === "feedback" ? "Das Feedback wird endgültig gelöscht." : "Die Meldung und die mitgeschickte Aufgabe werden endgültig gelöscht."}
          confirmLabel="Löschen"
          danger
          onCancel={() => setDeleting(null)}
          onConfirm={() => void remove(deleting)}
        />
      )}
    </div>
  );
}
