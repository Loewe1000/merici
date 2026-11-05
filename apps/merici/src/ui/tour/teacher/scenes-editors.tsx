// Szenen: Trainingsplan und Aufgabenserie anlegen (Liste, Ziehen, Überschriften, Regeln, Verteilen).
import { ArrowLeft, Heading, Info, LockOpen, MoreHorizontal, Plus, Send, SlidersHorizontal, GripVertical } from "lucide-react";
import { Abs, fr, still, type Scene } from "@schule/kern/src/ui/tour/teacher/stage";
import { Btn, Dlg, Lines, TabsRow, Tag, Toast, Win } from "@schule/kern/src/ui/tour/teacher/mini";

type Kind = "plan" | "series";
const TABS = [{ label: "Kapitel & Übungen", w: 112 }, { label: "Aufgabenserien", w: 100 }, { label: "Trainingspläne", w: 100 }];
const CAT = [{ n: "1", t: "Natürliche Zahlen", m: "Kapitel 1 · 62 Übungen" }, { n: "2", t: "Rechnen mit Zahlen", m: "Kapitel 2 · 87 Übungen" }, { n: "3", t: "Geometrie", m: "Kapitel 3 · 44 Übungen" }];

/** Kopfzeile des Editors: Zurück, Titel, Stand, Verteilen … */
function EditorHead({ kind, title = "Ohne Titel", status = "Entwurf", hot = false }: { kind: Kind; title?: string; status?: string; hot?: boolean }) {
  return (
    <>
      <Abs x={16} y={40} className="tt-m">Aufgaben › {kind === "plan" ? "Trainingspläne" : "Aufgabenserien"}</Abs>
      <Abs x={16} y={54} className="tt-row"><ArrowLeft size={14} aria-hidden="true" /><b style={{ fontSize: 17, color: title === "Ohne Titel" ? "var(--muted)" : "var(--ink)" }}>{title}</b></Abs>
      <Abs x={330} y={58} className="tt-m">{status}</Abs>
      <Abs x={392} y={58} w={22} h={22} className="tt-btn ghost"><MoreHorizontal size={12} aria-hidden="true" /></Abs>
      <Btn x={424} y={56} w={120} h={26} primary style={hot ? { transform: "scale(.96)" } : undefined}><Send size={11} aria-hidden="true" /> Verteilen …</Btn>
    </>
  );
}
/** Katalog links; addIdx = Zeile, deren „+“ gerade gedrückt wird */
function Catalog({ press = -1 }: { kind: Kind; press?: number }) {
  return (
    <>
      <Abs x={16} y={92} w={84} h={22} className="tt-chip">Klasse 5</Abs>
      <Abs x={106} y={92} w={130} h={22} className="tt-chip" style={{ color: "var(--muted)", fontWeight: 500 }}>Suchen …</Abs>
      {CAT.map((row, index) => (
        <Abs key={row.n} x={16} y={122 + index * 44} w={230} h={38} className="tt-card" style={{ flexDirection: "row", alignItems: "center", gap: 6, padding: "0 8px" }}>
          <span className="tt-num">{row.n}</span>
          <span style={{ flex: 1, minWidth: 0 }}><b className="tt-h2" style={{ display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{row.t}</b><span className="tt-m">{row.m}</span></span>
          <span className={"tt-btn" + (press === index ? " on down" : "")} style={{ width: 24, height: 22, flex: "none" }}><Plus size={11} aria-hidden="true" /></span>
        </Abs>
      ))}
    </>
  );
}
interface PlanRow { kind: "item" | "head" | "note"; text: string; meta?: string }
function PlanRows({ rows, y0 = 168, kind }: { rows: readonly PlanRow[]; y0?: number; kind: Kind }) {
  return (
    <>
      {rows.map((row, index) => (
        <Abs key={row.text} x={252} y={y0 + index * 30} w={292} h={26} className={"tt-card tt-in"} style={{ flexDirection: "row", alignItems: "center", gap: 6, padding: "0 8px", background: row.kind === "note" ? "var(--hint-soft)" : row.kind === "head" ? "var(--surface-2)" : undefined }}>
          <GripVertical size={12} aria-hidden="true" style={{ color: "var(--muted)" }} />
          {row.kind === "head" && <Heading size={11} aria-hidden="true" />}
          {row.kind === "note" && <Info size={11} aria-hidden="true" />}
          <b className="tt-h2" style={{ flex: 1, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", fontWeight: row.kind === "note" ? 500 : 800 }}>{row.text}</b>
          {row.meta && <Tag>{row.meta}</Tag>}
          {kind === "series" && row.kind === "item" && <span className="tt-dots"><i className="on" /><i className="on" /><i /></span>}
        </Abs>
      ))}
    </>
  );
}
const RULE_PLAN = "Für jeden Eintrag: Kind wählt 3, 6 oder 10";
const RULE_SERIES = "Für alle: Neue Zahlen für jedes Kind · Stufe fest";

function Editor({ kind, rows, children, title, status, hot, press, ruleOpen = false, rule, dropHot = false, hideRows = false, intro }: {
  kind: Kind; rows: readonly PlanRow[]; children?: React.ReactNode; title?: string; status?: string; hot?: boolean; press?: number; ruleOpen?: boolean; rule?: React.ReactNode; dropHot?: boolean; hideRows?: boolean; intro?: string;
}) {
  const y0 = ruleOpen ? 222 : 168;
  return (
    <Win nav="Aufgaben">
      <EditorHead kind={kind} title={title} status={status} hot={hot} />
      <Catalog kind={kind} press={press} />
      <Abs x={252} y={92} className="tt-h2">{kind === "plan" ? "Plan" : "Serie"}</Abs>
      <Abs x={252} y={108} w={292} h={ruleOpen ? 106 : 24} className="tt-card" style={{ flexDirection: "row", alignItems: "flex-start", gap: 6, padding: "5px 8px" }}>
        <SlidersHorizontal size={11} aria-hidden="true" /><span className="tt-b" style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", minWidth: 0, fontSize: 10 }}>{kind === "plan" ? RULE_PLAN : RULE_SERIES}</span>
        {rule}
      </Abs>
      <Abs x={252} y={ruleOpen ? 222 : 138} w={292} h={22} className="tt-card" style={{ flexDirection: "row", alignItems: "center", padding: "0 8px", borderStyle: "dashed", color: intro ? "var(--ink)" : "var(--muted)" }}>{intro ?? "Einleitung für die Schüler:innen hinzufügen"}</Abs>
      {!hideRows && rows.length === 0 && (
        <Abs x={252} y={168} w={292} h={96} className={"tt-dropzone" + (dropHot ? " hot" : "")}><b className="tt-h2">Noch keine {kind === "plan" ? "Einträge" : "Aufgaben"}</b><span className="tt-m">Links antippen oder hierher ziehen</span></Abs>
      )}
      {!hideRows && <PlanRows rows={rows} kind={kind} y0={ruleOpen ? y0 + 28 : y0} />}
      {children}
    </Win>
  );
}

// ---------------------------------------------------------------------------
// Neu anlegen: Reiter → „Neuer Plan“ → Editor

export function newScene(kind: Kind): Scene {
  const tabX = kind === "plan" ? 292 : 184;
  const label = kind === "plan" ? "Neuer Trainingsplan" : "Neue Aufgabenserie";
  return {
    frames: [fr(800, 330, 240), fr(900, tabX, 82), fr(700, tabX, 82, true), fr(900, 280, 183), fr(700, 280, 183, true), fr(2400, 420, 240)],
    render: (f) => {
      if (f >= 5) return <Editor kind={kind} rows={[]} />;
      if (f >= 4) return <Editor kind={kind} rows={[]} />;
      return (
        <Win nav="Aufgaben">
          <Abs x={16} y={42} className="tt-h1">Aufgaben</Abs>
          <TabsRow y={68} current={f >= 2 ? (kind === "plan" ? 2 : 1) : 0} items={TABS} />
          {f < 2 && ["1 Natürliche Zahlen und Größen", "2 Rechnen mit natürlichen Zahlen"].map((t, i) => <Abs key={t} x={16 + i * 270} y={112} w={258} h={50} className="tt-card"><b className="tt-h2">{t}</b></Abs>)}
          {f >= 2 && (
            <div className="tt-in">
              <Abs x={140} y={110} w={280} h={100} className="tt-dropzone" style={{ justifyContent: "flex-start", paddingTop: 14 }}><b className="tt-h2">{kind === "plan" ? "Noch keine Trainingspläne" : "Noch keine Aufgabenserien"}</b><span className="tt-m">Eine Liste, die die Schüler:innen selbst üben</span></Abs>
              <Btn x={200} y={170} w={160} h={26} primary><Plus size={11} aria-hidden="true" /> {label}</Btn>
            </div>
          )}
        </Win>
      );
    },
  };
}

// ---------------------------------------------------------------------------
// Plan: Übung in den Plan ziehen, „+ Eintrag“

export const planDrag: Scene = {
  frames: [fr(800, 420, 250), fr(900, 70, 141), fr(700, 70, 141), fr(1000, 380, 200), fr(700, 380, 200), fr(900, 226, 185), fr(700, 226, 185, true), fr(2400, 420, 250)],
  render: (f) => {
    const rows: PlanRow[] = [];
    if (f >= 4) rows.push({ kind: "item", text: "Natürliche Zahlen", meta: "Kind wählt" });
    if (f >= 6) rows.push({ kind: "item", text: "Rechnen mit Zahlen", meta: "Kind wählt" });
    const ghostAt = f === 2 ? [60, 132] : f === 3 ? [360, 190] : null;
    return (
      <Editor kind="plan" rows={rows} dropHot={f === 3} press={f === 6 ? 1 : -1}>
        {ghostAt && <div className="tt-ghost" style={{ left: ghostAt[0], top: ghostAt[1] }}>1 Natürliche Zahlen</div>}
      </Editor>
    );
  },
};

// ---------------------------------------------------------------------------
// Überschrift, Hinweis, Einleitung (Plan und Serie)

export function marksScene(kind: Kind): Scene {
  return {
    frames: [fr(800, 420, 250), fr(900, 250, 270), fr(600, 250, 270, true), fr(800, 330, 270), fr(600, 330, 270, true), fr(900, 400, 138), fr(600, 400, 138, true), fr(2400, 420, 250)],
    render: (f) => {
      const rows: PlanRow[] = [{ kind: "item", text: "Natürliche Zahlen", meta: kind === "plan" ? "Kind wählt" : undefined }, { kind: "item", text: "Rechnen mit Zahlen", meta: kind === "plan" ? "Kind wählt" : undefined }];
      if (kind === "plan") {
        if (f >= 2) rows.push({ kind: "head", text: "Diese Woche" });
        if (f >= 4) rows.push({ kind: "note", text: "Tipp: erst Stufe leicht versuchen" });
      } else if (f >= 2) {
        // Serie: eine Zwischenkarte mit Überschrift und Text
        rows.push({ kind: "note", text: f >= 4 ? "Teil 1: Aufwärmen · Tipp: erst Stufe leicht" : "Teil 1: Aufwärmen" });
      }
      const y = 168 + rows.length * 30 + 4;
      return (
        <Editor kind={kind} rows={rows} intro={f >= 6 ? "Am Do schreiben wir die Klassenarbeit." : undefined}>
          {kind === "plan" ? (
            <>
              <Btn x={250} y={y} w={84} h={20} ghost><Plus size={10} aria-hidden="true" /> Überschrift</Btn>
              <Btn x={338} y={y} w={64} h={20} ghost><Plus size={10} aria-hidden="true" /> Hinweis</Btn>
            </>
          ) : <Btn x={250} y={y} w={104} h={20} ghost><Plus size={10} aria-hidden="true" /> Zwischenkarte</Btn>}
        </Editor>
      );
    },
  };
}

// ---------------------------------------------------------------------------
// Plan: Regel „Für jede Zeile“ (Anzahl, Stufe)

export const planRule: Scene = {
  frames: [fr(800, 420, 250), fr(900, 400, 120), fr(700, 400, 120, true), fr(900, 360, 160), fr(700, 360, 160, true), fr(900, 380, 188), fr(700, 380, 188, true), fr(2400, 420, 250)],
  render: (f) => {
    const open = f >= 2;
    const count = f >= 4 ? 1 : 0;
    const level = f >= 6 ? 1 : 0;
    return (
      <Editor kind="plan" ruleOpen={open} rows={[{ kind: "item", text: "Natürliche Zahlen", meta: count ? "6 Aufgaben" : "Kind wählt" }]} rule={null}>
        {open && (
          <div className="tt-in">
            <Abs x={262} y={140} className="tt-m tt-b">Anzahl</Abs>
            <Abs x={304} y={136} className="tt-seg"><span className={count === 0 ? "on" : ""}>Kind wählt</span><span className={count === 1 ? "on" : ""}>Ich gebe vor</span><span>Mindestens</span></Abs>
            <Abs x={262} y={172} className="tt-m tt-b">Stufe</Abs>
            <Abs x={304} y={168} className="tt-seg"><span className={level === 0 ? "on" : ""}>Kind wählt</span><span className={level === 1 ? "on" : ""}>Stufe fest</span></Abs>
            <Abs x={262} y={196} w={270} className="tt-m">{level ? "Alle üben auf der festen Stufe." : "Die Kinder wählen Anzahl und Stufe selbst."}</Abs>
          </div>
        )}
      </Editor>
    );
  },
};

// ---------------------------------------------------------------------------
// Serie: „+“ fügt Aufgaben hinzu

export const seriesAdd: Scene = {
  frames: [fr(800, 420, 250), fr(900, 226, 141), fr(600, 226, 141, true), fr(800, 226, 185), fr(600, 226, 185, true), fr(800, 226, 229), fr(600, 226, 229, true), fr(2400, 420, 250)],
  render: (f) => {
    const rows: PlanRow[] = [];
    if (f >= 2) rows.push({ kind: "item", text: "Runde 3 472 auf Hunderter" });
    if (f >= 4) rows.push({ kind: "item", text: "Löse 48 + 27 schriftlich" });
    if (f >= 6) rows.push({ kind: "item", text: "Lies die Zahl am Zahlenstrahl ab" });
    return <Editor kind="series" rows={rows} press={f === 2 ? 0 : f === 4 ? 1 : f === 6 ? 2 : -1} />;
  },
};

// Serie: „Für alle“ – gleiche Zahlen oder neue je Kind
export const seriesForAll: Scene = {
  frames: [fr(800, 420, 250), fr(900, 400, 120), fr(700, 400, 120, true), fr(900, 470, 150), fr(700, 470, 150, true), fr(900, 450, 184), fr(700, 450, 184, true), fr(2400, 450, 184)],
  render: (f) => {
    const same = f >= 4;
    return (
      <Editor kind="series" ruleOpen={f >= 2} rows={[{ kind: "item", text: "Runde 3 472 auf Hunderter" }, { kind: "item", text: "Löse 48 + 27 schriftlich" }]}>
        {f >= 2 && (
          <div className="tt-in">
            <Abs x={262} y={140} className="tt-m tt-b">Zahlen</Abs>
            <Abs x={304} y={136} className="tt-seg"><span className={!same ? "on" : ""}>neu je Kind</span><span className={same ? "on" : ""}>gleich für alle</span></Abs>
            <Abs x={262} y={172} className="tt-m tt-b">Stufe</Abs>
            <Abs x={304} y={168} className="tt-seg"><span className={f >= 6 ? "" : "on"}>Stufe fest</span><span className={f >= 6 ? "on" : ""}>Kind wählt</span></Abs>
            <Abs x={262} y={196} w={270} className="tt-m">{same ? "Gleiche Zahlen: alle vergleichen ihre Ergebnisse, die Stufe ist fest." : "Jedes Kind bekommt eigene Zahlen, Abschreiben lohnt nicht."}</Abs>
          </div>
        )}
      </Editor>
    );
  },
};

// ---------------------------------------------------------------------------
// Verteilen aus dem Editor

export function sendScene(kind: Kind): Scene {
  return {
    frames: [fr(800, 330, 250), fr(900, 484, 69), fr(700, 484, 69, true), fr(1000, 390, 268), fr(700, 390, 268, true), fr(2400, 390, 268)],
    render: (f) => {
      const rows: PlanRow[] = [{ kind: "head", text: "Diese Woche" }, { kind: "item", text: "Natürliche Zahlen", meta: kind === "plan" ? "Kind wählt" : undefined }, { kind: "item", text: "Rechnen mit Zahlen", meta: kind === "plan" ? "Kind wählt" : undefined }];
      const title = kind === "plan" ? "Wiederholung" : "Runden und Rechnen";
      return (
        <Editor kind={kind} rows={rows} title={title} status="Gespeichert" hot={f === 2}>
          {f >= 2 && f < 5 && (
            <Dlg x={70} y={44} w={420} h={250} title={`${title} verteilen`} sub={kind === "plan" ? "Trainingsplan · 2 Einträge" : "Aufgabenserie · 2 Aufgaben"}>
              <Abs x={14} y={54} className="tt-m tt-b">Für</Abs><Abs x={70} y={50}><span className="tt-chip on">5a</span></Abs>
              <Abs x={14} y={88} className="tt-m tt-b">Wie?</Abs>
              <Abs x={70} y={82} w={176} h={40} className="tt-opt on"><b className="tt-h2" style={{ display: "flex", gap: 4 }}><LockOpen size={11} aria-hidden="true" /> Zum Üben freigeben</b><span className="tt-m">freiwillig · ohne Termin</span></Abs>
              <Abs x={254} y={82} w={150} h={40} className="tt-opt"><b className="tt-h2">Hausaufgabe</b><span className="tt-m">mit Termin</span></Abs>
              <Abs x={14} y={138} w={390}><Lines n={2} /></Abs>
              <Btn x={140} y={210} w={76} h={28}>Abbrechen</Btn>
              <Btn x={222} y={210} w={186} h={28} primary style={f === 4 ? { transform: "scale(.96)" } : undefined}>Für 5a zum Üben freigeben</Btn>
            </Dlg>
          )}
          {f >= 5 && <Toast x={60} y={282} w={440}>„{title}“ ist für 5a zum Üben freigegeben.</Toast>}
        </Editor>
      );
    },
  };
}
export { still };
