// Szenen: Übersicht, Lernstand (Kapitel, Kapitelseite, Schüler:innen, Fehler), Seite einer Schüler:in, Gesprächsbogen, Klasseneinstellungen, Feedback, Claude-Zugang (MCP).
import { ChevronLeft, ChevronRight, Download, Flag, Inbox, Keyboard, KeyRound, Lightbulb, LogOut, MessageSquare, Printer, Send, Sparkles, Copy, Check, MoreHorizontal, UserMinus, FileText, Sheet, FileSpreadsheet } from "lucide-react";
import { Abs, fr, type Scene } from "@schule/kern/src/ui/tour/teacher/stage";
import { AVATAR_POS, Bar, Box, Btn, Crumb, Dlg, Dots, Lines, Seg4, Sym, TabsRow, Tag, Toast, Win, type Stand } from "@schule/kern/src/ui/tour/teacher/mini";
import { CLASS_TAB_POS, ClassPage, Uebersicht, type ClassTab } from "./scenes-assign";
import { profil } from "@schule/kern/src/shared/profil";

// ---------------------------------------------------------------------------
// Übersicht der Klasse („Jetzt wichtig“, Woche, Termine)

export const ueberblick: Scene = {
  frames: [fr(900, 330, 280), fr(1200, 330, 280), fr(1700, 330, 280), fr(2800, 330, 280)],
  render: (f) => <Win nav="Klassen"><Uebersicht grown={f >= 1} scroll={f === 2} /></Win>,
};
export const lsCards: Scene = {
  frames: [fr(900, 330, 280), fr(1500, 330, 190), fr(1500, 280, 214), fr(1500, 280, 238), fr(1500, 300, 262), fr(2400, 330, 292)],
  render: (f) => <Win nav="Klassen"><Uebersicht hot={f >= 1 && f <= 5 ? Math.min(f - 1, 4) : -1} /></Win>,
};

// ---------------------------------------------------------------------------
// Lernstand: Unterreiter Kapitel · Schüler:innen · Fehler, rechts Zeitraum und Export; eine Kapitelzeile öffnet die Kapitelseite

const SUBS = [{ label: "Kapitel", w: 52 }, { label: "Schüler:innen", w: 78 }, { label: "Häufige Fehler", w: 92 }] as const;
/** Mitte der Unterreiter (Bühnenkoordinaten) – für den Zeiger */
const subPos = (i: number): [number, number] => [16 + SUBS.slice(0, i).reduce((n, s) => n + s.w + 8, 0) + SUBS[i].w / 2, 142];
const RANGE_POS: [number, number] = [392, 142];
const EXPORT_POS: [number, number] = [498, 142];
/** Rahmen des Lernstands: Klassenseite mit Reiter „Lernstand“, Unterreiter links, Zeitraum und Export rechts; Inhalt ab y = 160 */
function LsFrame({ sub, range = "Seit Schuljahresbeginn", exportOn = false, children, menu, exportBtn = true }: { sub: number; range?: string; exportOn?: boolean; children?: React.ReactNode; menu?: React.ReactNode; exportBtn?: boolean }) {
  let x = 16;
  return (
    <Win nav="Klassen">
      <ClassPage tab="lernstand">
        {SUBS.map((s, i) => { const at = x; x += s.w + 8; return <Abs key={s.label} x={at} y={132} w={s.w} h={20} className={"tt-chip" + (i === sub ? " on" : "")} style={{ justifyContent: "center", padding: 0 }}>{s.label}</Abs>; })}
        <Abs x={316} y={132} w={152} h={20} className="tt-chip" style={{ justifyContent: "center", padding: 0 }}>{range} ▾</Abs>
        {exportBtn && <Abs x={474} y={132} w={70} h={20} className={"tt-chip" + (exportOn ? " on" : "")} style={{ justifyContent: "center", padding: 0 }}><Download size={10} aria-hidden="true" /> Export ▾</Abs>}
        {children}
        {menu}
      </ClassPage>
    </Win>
  );
}
const LEGEND = "✓ sicher · ◐ auf dem Weg · ! noch schwierig · ○ noch nicht geübt";
const LEGEND_KIDS = "✓ sicher · ◐ auf dem Weg, davon auf leicht geschafft · ! noch schwierig · ○ noch nicht geübt";
const hotRow = (on: boolean) => ({ background: on ? "var(--accent-soft)" : "transparent", borderRadius: 6, transition: "background .3s" });

// Kapitel-Tabelle
const KAP: { name: string; v: [number, number, number, number] }[] = [
  { name: "1 · Natürliche Zahlen und Größen", v: [40, 30, 10, 20] },
  { name: "2 · Rechnen mit natürlichen Zahlen", v: [20, 30, 0, 50] },
  { name: "3 · Grundbegriffe der Geometrie", v: [0, 10, 0, 90] },
];
function KapitelView({ grown = true, open = false, hotProblem = false }: { grown?: boolean; open?: boolean; hotProblem?: boolean }) {
  const secs: { name: string; v: [number, number, number, number]; err?: string }[] = [
    { name: "1.1 Daten erheben und auswerten", v: [30, 40, 20, 10], err: "Häufiger Fehler: Säulendiagramme lesen" },
    { name: "1.2 Natürliche Zahlen", v: [50, 20, 0, 30] },
  ];
  let y = 210;
  const rows: React.ReactNode[] = [];
  KAP.forEach((k, i) => {
    rows.push(
      <Abs key={k.name} x={20} y={y} w={520} h={20} className="tt-row" style={{ padding: "0 6px", gap: 6 }}>
        <ChevronRight size={11} aria-hidden="true" style={{ flex: "none", transform: i === 0 && open ? "rotate(90deg)" : "none", transition: "transform .3s" }} />
        <span className="tt-b" style={{ width: 190, fontSize: 9.5, whiteSpace: "nowrap" }}>{k.name}</span>
        <Seg4 v={k.v} grown={grown} w={150} />
        <span className="tt-m" style={{ fontSize: 9 }}>{k.v.map((x) => x / 10).join(" · ")}</span>
      </Abs>,
    );
    y += 20;
    if (i === 0 && open) {
      secs.forEach((s) => {
        const h = s.err ? 28 : 18;
        rows.push(
          <Abs key={s.name} x={34} y={y} w={506} h={h} className="tt-in" style={{ padding: "0 6px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
            <span className="tt-row" style={{ gap: 6 }}><span style={{ width: 182, fontSize: 9.5, whiteSpace: "nowrap" }}>{s.name}</span><Seg4 v={s.v} w={150} /></span>
            {s.err && <span className="tt-row" style={{ gap: 3, fontSize: 8.5, color: "var(--lv-low)", fontWeight: 750, ...hotRow(hotProblem), width: 260, whiteSpace: "nowrap" }}><Flag size={9} aria-hidden="true" /> {s.err}</span>}
          </Abs>,
        );
        y += h;
      });
    }
  });
  return (
    <>
      <Abs x={16} y={160} w={528} h={156} className="tt-card" />
      <Abs x={26} y={165} className="tt-h2">Kapitel</Abs>
      <Abs x={26} y={181} w={508} className="tt-m" style={{ fontSize: 8.5 }}>{LEGEND}</Abs>
      <Abs x={26} y={196} className="tt-m tt-b" style={{ fontSize: 8.5 }}>Kapitel · Abschnitt</Abs>
      <Abs x={260} y={196} className="tt-m tt-b" style={{ fontSize: 8.5 }}>Schüler:innen je Stand</Abs>
      {rows}
    </>
  );
}
export const lsKapitel: Scene = {
  frames: [fr(900, 330, 280), fr(1200, 330, 280), fr(900, 28, 220), fr(700, 28, 220, true), fr(1600, 120, 266), fr(2400, 120, 266)],
  render: (f) => <LsFrame sub={0}><KapitelView grown={f >= 1} open={f >= 3} hotProblem={f >= 4} /></LsFrame>,
};

// Schüler:innen
interface Kid { name: string; st: Stand; amt: number; ha: string; tasks: number; note: string; tone?: "good" | "kids" }
const KIDS: Kid[] = [
  { name: "Ben A.", amt: 0.7, st: "w", ha: "5 von 6", tasks: 142, note: "–" },
  { name: "Emil S.", amt: 0.9, st: "s", ha: "6 von 6", tasks: 211, note: "besser geworden", tone: "good" },
  { name: "Frieda L.", amt: 0.35, st: "n", ha: "3 von 6", tasks: 54, note: "lange nicht geübt", tone: "kids" },
  { name: "Ida R.", amt: 0.6, st: "s", ha: "6 von 6", tasks: 168, note: "–" },
  { name: "Mats B.", amt: 0.95, st: "s", ha: "6 von 6", tasks: 230, note: "besser geworden", tone: "good" },
];
const KID_ROW_Y = 218, KID_ROW_H = 24;
const kidRowCenterY = (row: number) => KID_ROW_Y + row * KID_ROW_H + KID_ROW_H / 2;
function KidListRow({ kid, y, on = false }: { kid: Kid; y: number; on?: boolean }) {
  return (
    <Abs x={22} y={y} w={516} h={KID_ROW_H - 2} className="tt-row tt-in" style={{ gap: 8, padding: "0 4px", borderTop: "1px solid var(--line)", background: on ? "var(--accent-soft)" : undefined }}>
      <b className="tt-h2" style={{ width: 64, textDecoration: on ? "underline" : undefined, color: on ? "var(--accent-strong)" : undefined }}>{kid.name}</b>
      <span style={{ width: 96, display: "flex", flexDirection: "column", gap: 2 }}><Bar value={kid.amt} w={70} /><span style={{ fontSize: 8.5 }}><Sym st={kid.st} word /></span></span>
      <span className="tt-m" style={{ width: 60 }}>{kid.ha}</span>
      <span className="tt-m" style={{ width: 40 }}>{kid.tasks}</span>
      <span style={{ flex: 1, minWidth: 0, fontSize: 9 }}>{kid.tone ? <Tag tone={kid.tone}>{kid.note}</Tag> : <span className="tt-m">–</span>}</span>
    </Abs>
  );
}
function KinderView({ sortStand = false, hotRowIndex = -1 }: { sortStand?: boolean; hotRowIndex?: number }) {
  const rank: Record<Stand, number> = { n: 0, w: 1, z: 2, s: 3 };
  const order = sortStand ? [...KIDS].sort((a, b) => rank[a.st] - rank[b.st]) : KIDS;
  return (
    <>
      <Abs x={16} y={160} w={528} h={156} className="tt-card" />
      <Abs x={26} y={164} h={20} className="tt-h2" style={{ height: 20 }}>‹ Kapitel 1 · Natürliche Zahlen und Größen ›</Abs>
      <Abs x={300} y={164} w={236} className="tt-row" style={{ gap: 4, justifyContent: "flex-end" }}><span className="tt-chip on" style={{ height: 17, fontSize: 9 }}>Alle 10</span><span className="tt-chip" style={{ height: 17, fontSize: 9 }}>Lob passt 2</span><span className="tt-chip" style={{ height: 17, fontSize: 9 }}>Lange nicht geübt 1</span></Abs>
      <Abs x={26} y={190} w={508} className="tt-m" style={{ fontSize: 8.5 }}>{LEGEND_KIDS}</Abs>
      <Abs x={26} y={204} w={510} h={12} className="tt-row tt-m tt-b" style={{ fontSize: 8.5, gap: 8, padding: "0 0px" }}>
        <span style={{ width: 64 }}>Name ↕</span>
        <span style={{ width: 96, color: sortStand ? "var(--ink)" : undefined }}>Stand {sortStand ? "▲" : "↕"}</span>
        <span style={{ width: 60 }}>Hausaufg. ↕</span><span style={{ width: 40 }}>Aufg. ↕</span><span>Das fällt auf</span>
      </Abs>
      {order.slice(0, 4).map((k, row) => <KidListRow key={k.name} kid={k} y={KID_ROW_Y + row * KID_ROW_H} on={row === hotRowIndex} />)}
    </>
  );
}
const STAND_HEAD: [number, number] = [150, 210];
export const lsKinder: Scene = {
  frames: [fr(900, 330, 280), fr(900, ...subPos(1)), fr(700, ...subPos(1), true), fr(1600, 330, 260), fr(900, ...STAND_HEAD), fr(700, ...STAND_HEAD, true), fr(2400, ...STAND_HEAD)],
  render: (f) => <LsFrame sub={f >= 2 ? 1 : 0}>{f < 2 ? <KapitelView /> : <KinderView sortStand={f >= 5} />}</LsFrame>,
};

// Kapitelseite: Schüler:innen × Übungen (Kapitelzeile antippen)
const NAMES = ["Ben A.", "Emil S.", "Frieda L.", "Ida R."];
const SECTIONS = [{ t: "1.1 Daten erheben", cols: 4 }, { t: "1.2 Große Zahlen", cols: 5 }];
const EXS = ["Striche", "Tabellen", "Säulen", "Mittel", "Stellen", "Runden", "Vergleich", "Strahl", "Schätzen"];
const GRID_X = 86, COL_W = 40, GRID_Y = 232, ROW_H = 15;
export const lsRaster: Scene = {
  frames: [fr(900, 330, 280), fr(800, 120, 216), fr(700, 120, 216, true), fr(900, 420, 260), fr(900, 420, 260), fr(900, 420, 260), fr(2400, 186, 262)],
  render: (f) => {
    const stand = (r: number, c: number): Stand => { const v = (r * 7 + c * 3) % 10; return v < 5 ? "s" : v < 8 ? "w" : v < 9 ? "n" : "z"; };
    const shown = (c: number) => f >= 3 && c < (f - 2) * 3 || f >= 6;
    const dotsOf: Record<Stand, number> = { s: 3, w: 2, n: 1, z: 0 };
    return (
      <LsFrame sub={0}>
        {f < 2 ? <KapitelView /> : (
          <div className="tt-in">
            <Abs x={16} y={160} w={528} h={156} className="tt-card" />
            <Abs x={26} y={164} h={20} className="tt-h2" style={{ height: 20 }}>‹ Kapitel 1 · Natürliche Zahlen und Größen ›</Abs>
            <Abs x={26} y={187} w={508} className="tt-m" style={{ fontSize: 8.5 }}>{LEGEND} · ●●○ Stufen</Abs>
            {(() => { let c0 = 0; return SECTIONS.map((s) => { const x = GRID_X + c0 * COL_W; c0 += s.cols; return <Abs key={s.t} x={x} y={199} w={s.cols * COL_W - 4} className="tt-m tt-b" style={{ fontSize: 8.5, borderBottom: "1px solid var(--line-strong)", paddingBottom: 1, whiteSpace: "nowrap", overflow: "hidden" }}>{s.t}</Abs>; }); })()}
            {EXS.map((e, c) => <Abs key={e} x={GRID_X + c * COL_W + 14} y={GRID_Y - 4} className="tt-m" style={{ fontSize: 8.5, transform: "rotate(-45deg)", transformOrigin: "0 100%", whiteSpace: "nowrap" }}>{e}</Abs>)}
            {NAMES.map((n, r) => (
              <div key={n}>
                <Abs x={26} y={GRID_Y + r * ROW_H + 2} w={58} className="tt-b" style={{ fontSize: 10 }}>{n}</Abs>
                {EXS.map((e, c) => {
                  const st = stand(r, c);
                  const on = f >= 6 && r === 2 && c === 2;
                  return (
                    <Abs key={e} x={GRID_X + c * COL_W} y={GRID_Y + r * ROW_H} w={COL_W - 4} h={ROW_H - 1} className="tt-abs" style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 1, borderRadius: 4, background: on ? "var(--accent-soft)" : undefined, outline: on ? "1.5px solid var(--accent)" : undefined }}>
                      {shown(c) ? <><span style={{ fontSize: 9, lineHeight: "8px" }}><Sym st={st} /></span><Dots n={dotsOf[st]} small /></> : null}
                    </Abs>
                  );
                })}
              </div>
            ))}
            <Abs x={26} y={GRID_Y + 4 * ROW_H + 3} className="tt-m" style={{ fontSize: 8.5 }}>sicher / geübt</Abs>
            {EXS.map((e, c) => shown(c) && <Abs key={e} x={GRID_X + c * COL_W} y={GRID_Y + 4 * ROW_H + 3} w={COL_W - 4} className="tt-m tt-b" style={{ fontSize: 8.5, textAlign: "center" }}>{[0, 1, 2, 3].filter((r) => stand(r, c) === "s").length}/{[0, 1, 2, 3].filter((r) => stand(r, c) !== "z").length}</Abs>)}
            {f >= 6 && <Abs x={200} y={250} className="tt-menu" style={{ fontSize: 9, padding: "4px 7px", fontWeight: 700 }}>Verlauf öffnen</Abs>}
          </div>
        )}
      </LsFrame>
    );
  },
};

// Fehler: häufige Fehler der Klasse
const ERRS = [
  { tag: "Ablesefehler", sub: "Säulendiagramme lesen · Stufe mittel · 1.1", kids: "4 Schüler:innen · 9-mal" },
  { tag: "Stelle vergessen", sub: "Zahlen runden · Stufe leicht · 1.3", kids: "3 Schüler:innen · 5-mal" },
];
export const lsFehler: Scene = {
  frames: [fr(900, 330, 280), fr(800, ...subPos(2)), fr(700, ...subPos(2), true), fr(1200, 330, 250), fr(900, 120, 233), fr(700, 120, 233, true), fr(1800, 330, 280), fr(900, 436, 297), fr(2200, 436, 297)],
  render: (f) => (
    <LsFrame sub={f >= 2 ? 2 : 0}>
      {f < 2 ? <KapitelView /> : (
        <div className="tt-in">
          <Abs x={16} y={160} w={528} h={156} className="tt-card" />
          <Abs x={26} y={164} className="tt-h2">Häufige Fehler</Abs>
          <Abs x={250} y={163} w={286} className="tt-row" style={{ gap: 4, justifyContent: "flex-end" }}><span className="tt-chip" style={{ height: 17, fontSize: 9 }}>Kapitel ▾</span><span className="tt-chip" style={{ height: 17, fontSize: 9 }}>Abschnitt ▾</span><span className="tt-chip" style={{ height: 17, fontSize: 9 }}>Übung ▾</span></Abs>
          <Abs x={26} y={183} w={508} className="tt-m" style={{ fontSize: 8.5 }}>5 von 10 Schüler:innen mit Fehlern · 14-mal falsch eingegeben. Nach Zahl der betroffenen Schüler:innen sortiert.</Abs>
          {ERRS.map((e, i) => {
            const open = i === 0 && f >= 5;
            const y = i === 0 ? 198 : (f >= 5 ? 276 : 224);
            return (
              <Abs key={e.tag} x={22} y={y} w={516} h={i === 0 && open ? 74 : 24} className="tt-card" style={{ padding: "3px 8px", gap: 2, boxShadow: "none" }}>
                <span className="tt-row" style={{ gap: 6 }}><Flag size={10} aria-hidden="true" style={{ color: "var(--lv-low)" }} /><span style={{ flex: 1 }}><b className="tt-h2">„{e.tag}“</b> <span className="tt-m">{e.sub}</span></span><span className="tt-m">{e.kids}</span><ChevronRight size={11} aria-hidden="true" style={{ transform: open ? "rotate(90deg)" : "none" }} /></span>
                {open && <span className="tt-m tt-in" style={{ fontSize: 8.5 }}>Eingabe <b style={{ color: "var(--lv-low)" }}>40</b>, richtig wäre <b style={{ color: "var(--lv-high)" }}>45</b> · Ben A., Frieda L., Ida R. +1</span>}
                {open && <span className="tt-row tt-in" style={{ gap: 6, marginTop: 2 }}><span className="tt-btn" style={{ width: 92, height: 18 }}>Übung ansehen ›</span><span className={"tt-btn primary"} style={{ width: 100, height: 18 }}><Send size={9} aria-hidden="true" /> Gezielt üben …</span></span>}
              </Abs>
            );
          })}
        </div>
      )}
    </LsFrame>
  ),
};

// Zeitraum und Export (rechts über dem Lernstand)
export const lsRange: Scene = {
  frames: [fr(900, 330, 280), fr(900, ...RANGE_POS), fr(700, ...RANGE_POS, true), fr(900, 392, 190), fr(700, 392, 190, true), fr(900, ...EXPORT_POS), fr(700, ...EXPORT_POS, true), fr(2600, 480, 192)],
  render: (f) => (
    <LsFrame sub={0} range={f >= 4 ? "Letzte 4 Wochen" : "Seit Schuljahresbeginn"} exportOn={f >= 6}
      menu={<>
        {f >= 2 && f < 4 && <Abs x={316} y={154} w={152} className="tt-menu"><span>Diese Woche</span><span className="on">Letzte 4 Wochen</span><span>Seit Schuljahresbeginn (1.8.)</span></Abs>}
        {f >= 6 && <Abs x={318} y={154} w={226} className="tt-menu">
          {[[<FileText size={11} key="p" aria-hidden="true" />, "Als PDF", "Kapitel, Tabellen und Schüler:innen zum Ablegen oder Drucken"], [<Sheet size={11} key="x" aria-hidden="true" />, "Als Excel-Tabelle", "Mit Farben und Filtern"], [<FileSpreadsheet size={11} key="c" aria-hidden="true" />, "Als CSV", "Nur Zahlen, zum Weiterrechnen"]].map(([icon, b, t]) => (
            <span key={String(b)} style={{ alignItems: "flex-start" }}>{icon}<span style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", padding: 0, gap: 1 }}><b>{b}</b><i className="tt-m" style={{ fontStyle: "normal", fontSize: 8.5 }}>{t}</i></span></span>
          ))}
        </Abs>}
      </>}>
      <KapitelView />
    </LsFrame>
  ),
};

// ---------------------------------------------------------------------------
// Seite einer Schüler:in (innerhalb der Klassenseite, „Lernstand → Schüler:innen“ bleibt aktiv)

/** Kopf (‹ Alle Schüler:innen, Blättern „2 von 10“, Name, Gesprächsbogen, Lob schicken, ⋯, Export) und Reiter; children = Inhalt ab y = 212 */
function KidFrame({ name, pos = 2, hot = -1, sub = 0, last = "zuletzt geübt Di., 29.9.", menu, children }: { name: string; pos?: number; hot?: number; sub?: number; last?: string; menu?: boolean; children?: React.ReactNode }) {
  return (
    <Win nav="Klassen">
      <ClassPage tab="lernstand" button={false}>
        <Abs x={16} y={130} w={528} h={46} className="tt-card" />
        <Abs x={24} y={134} w={96} h={14} className="tt-btn" style={{ fontSize: 8.5, padding: 0 }}>‹ Alle Schüler:innen</Abs>
        <Abs x={126} y={134} w={18} h={14} className="tt-btn" style={{ padding: 0 }}><ChevronLeft size={10} aria-hidden="true" /></Abs>
        <Abs x={148} y={136} w={44} className="tt-m" style={{ fontSize: 8.5, textAlign: "center", whiteSpace: "nowrap" }}>{pos} von 10</Abs>
        <Abs x={196} y={134} w={18} h={14} className="tt-btn" style={{ padding: 0 }}><ChevronRight size={10} aria-hidden="true" /></Abs>
        <Abs x={26} y={151} className="tt-row"><b className="tt-h1" style={{ display: "inline-block", width: 90, whiteSpace: "nowrap" }}>{name}</b><span className="tt-m">{last}</span></Abs>
        <Btn x={262} y={140} w={110} h={22} primary style={hot === 0 ? { transform: "scale(.96)" } : undefined}><MessageSquare size={10} aria-hidden="true" /> Gesprächsbogen ›</Btn>
        <Btn x={376} y={140} w={96} h={22} ghost><Send size={10} aria-hidden="true" /> Lob schicken …</Btn>
        <Abs x={478} y={140} w={20} h={22} className={"tt-btn" + (menu ? " on" : "")} style={{ padding: 0 }}><MoreHorizontal size={12} aria-hidden="true" /></Abs>
        <Btn x={502} y={140} w={38} h={22}><Download size={10} aria-hidden="true" /></Btn>
        <TabsRow y={180} current={sub} items={[{ label: "Überblick", w: 66 }, { label: "Hausaufgaben", w: 88 }, { label: "Runden & Fehler", w: 100 }]} />
        {children}
        {menu && <Abs x={380} y={164} w={160} className="tt-menu tt-in"><span>Aus der Klasse nehmen …</span></Abs>}
      </ClassPage>
    </Win>
  );
}
/** Übung in der Kapitelliste einer Schüler:in: Titel, Stufen, Stand */
function ExRow({ y, title, dots, st }: { y: number; title: string; dots: number; st: Stand }) {
  return (
    <Abs x={16} y={y} w={528} h={26} className="tt-card" style={{ flexDirection: "row", alignItems: "center", gap: 8, padding: "0 10px" }}>
      <b className="tt-h2" style={{ flex: 1 }}>{title}</b>
      <span className="tt-m" style={{ fontSize: 8.5 }}>l·m·s</span><Dots n={dots} />
      <span style={{ width: 96, fontSize: 10 }}><Sym st={st} word /></span>
    </Abs>
  );
}
export const kidOpen: Scene = {
  frames: [fr(900, 330, 280), fr(900, 60, kidRowCenterY(1)), fr(700, 60, kidRowCenterY(1), true), fr(2600, 330, 280)],
  render: (f) => f < 3 ? (
    <LsFrame sub={1} exportBtn><KinderView hotRowIndex={f >= 1 ? 1 : -1} /></LsFrame>
  ) : <div className="tt-in"><KidFrame name="Emil S."><Abs x={16} y={212} w={528} h={90} className="tt-card"><b className="tt-h2">Fürs Gespräch</b><Lines n={3} /></Abs></KidFrame></div>,
};
export const kidOverview: Scene = {
  frames: [fr(900, 330, 290), fr(1400, 300, 242), fr(1300, 300, 263), fr(1300, 300, 284), fr(1000, 480, 263), fr(700, 480, 263, true), fr(2600, 480, 263)],
  render: (f) => (
    <KidFrame name="Emil S.">
      <Abs x={16} y={210} w={528} h={102} className="tt-card" style={{ gap: 3, padding: "6px 10px" }}>
        <b className="tt-h2">Fürs Gespräch</b>
        <span className="tt-row" style={{ ...hotRow(f === 1), height: 18 }}><span style={{ width: 84 }}><Tag tone="good">Stärke</Tag></span><span style={{ flex: 1 }}>Zahlen runden: mittel sicher</span></span>
        <span className="tt-row" style={{ ...hotRow(f === 2), height: 18 }}><span style={{ width: 84 }}><Tag tone="kids">Noch üben</Tag></span><span style={{ flex: 1 }}>Zahlenstrahl ablesen: mittel</span><span className="tt-btn" style={{ width: 124, height: 16, flex: "none", ...(f >= 4 ? { background: "var(--accent-soft)", borderColor: "var(--accent)" } : {}) }}>Noch einmal verteilen …</span></span>
        <span className="tt-row" style={{ ...hotRow(f === 3), height: 18 }}><span style={{ width: 84 }}><Tag>Häufiger Fehler</Tag></span><span style={{ flex: 1 }}>Säulendiagramme: „Ablesefehler“ in 3 Runden</span></span>
        <span className="tt-row" style={{ height: 18 }}><span style={{ width: 84 }}><Tag>Hausaufgaben</Tag></span><span style={{ flex: 1 }}>5 von 6 pünktlich</span></span>
      </Abs>
          </KidFrame>
  ),
};
export const kidTabs: Scene = {
  frames: [fr(900, 330, 290), fr(900, 134, 192), fr(700, 134, 192, true), fr(1500, 134, 192), fr(900, 236, 192), fr(700, 236, 192, true), fr(2400, 236, 192)],
  render: (f) => {
    const tab = f >= 5 ? 2 : f >= 2 ? 1 : 0;
    return (
      <KidFrame name="Emil S." sub={tab}>
        <div key={tab} className="tt-in">
          {tab === 0 && <>
            <Abs x={16} y={212} className="tt-m tt-b" style={{ fontSize: 9 }}>Kapitel 1 · Natürliche Zahlen und Größen</Abs>
            <ExRow y={226} title="1.1 Strichlisten" dots={3} st="s" />
            <ExRow y={256} title="1.2 Stellenwerttafel" dots={2} st="w" />
            <ExRow y={286} title="1.3 Zahlen runden" dots={3} st="s" />
          </>}
          {tab === 1 && ["Zahlen runden", "Strichlisten", "Stellenwerttafel"].map((t, i) => <Abs key={t} x={16} y={214 + i * 32} w={528} h={28} className="tt-card" style={{ flexDirection: "row", alignItems: "center", gap: 8, padding: "0 10px" }}><b className="tt-h2" style={{ flex: 1 }}>{t}</b>{i === 0 ? <Tag tone="good">pünktlich</Tag> : i === 1 ? <Tag>1 Tag später</Tag> : <Tag tone="kids">versäumt</Tag>}</Abs>)}
          {tab === 2 && ["Mo 28.9. · Runden · 6 Aufgaben", "Di 29.9. · Zahlenstrahl · 3 Fehler"].map((t, i) => <Abs key={t} x={16} y={214 + i * 32} w={528} h={28} className="tt-card" style={{ justifyContent: "center", padding: "0 10px" }}><b className="tt-h2">{t}</b></Abs>)}
        </div>
      </KidFrame>
    );
  },
};
export const kidNext: Scene = {
  frames: [fr(900, 330, 290), fr(900, 205, 141), fr(700, 205, 141, true), fr(1400, 205, 141), fr(2400, 205, 141)],
  render: (f) => (
    <KidFrame name={f >= 2 ? "Frieda L." : "Emil S."} pos={f >= 2 ? 3 : 2} last={f >= 2 ? "zuletzt geübt Fr., 18.9." : undefined}>
      <div key={f >= 2 ? 1 : 0} className="tt-in"><Abs x={16} y={212} w={528} h={60} className="tt-card"><b className="tt-h2">Fürs Gespräch: {f >= 2 ? "Frieda L." : "Emil S."}</b><Lines n={2} /></Abs></div>
      <Abs x={16} y={284} className="tt-m">Die Pfeile neben dem Namen springen zur nächsten Schüler:in der Liste.</Abs>
    </KidFrame>
  ),
};
/** „Lob-Karten“ stehen ganz unten auf der Seite; Lob schicken … oben im Kopf */
export const kidPraise: Scene = {
  frames: [fr(900, 330, 290), fr(900, 424, 151), fr(700, 424, 151, true), fr(2400, 424, 151)],
  render: (f) => (
    <KidFrame name="Emil S.">
      <Abs x={16} y={212} w={528} h={90} className="tt-card"><b className="tt-h2">Fürs Gespräch</b><Lines n={3} /></Abs>
      {f >= 2 && <Dlg x={100} y={60} w={360} h={200} title="Lob schicken" sub="Emil S."><Abs x={14} y={44} className="tt-m tt-b">Anlass</Abs><Abs x={14} y={60} className="tt-row"><Box on /> Zahlen runden</Abs><Abs x={14} y={84} w={332} h={50} className="tt-card" style={{ padding: 7 }}><span>Bei „Zahlen runden“ bist du jetzt sicher, super!</span></Abs><Btn x={226} y={152} w={120} h={26} primary><Send size={10} aria-hidden="true" /> Schicken</Btn></Dlg>}
    </KidFrame>
  ),
};
/** Aus der Klasse nehmen: ⋯ auf der Seite einer Schüler:in */
export const kidLeave: Scene = {
  frames: [fr(900, 330, 290), fr(900, 488, 151), fr(700, 488, 151, true), fr(1000, 452, 175), fr(700, 452, 175, true), fr(2600, 452, 175)],
  render: (f) => (
    <KidFrame name="Emil S." menu={f >= 2 && f < 4}>
      <Abs x={16} y={212} w={528} h={90} className="tt-card"><b className="tt-h2">Fürs Gespräch</b><Lines n={3} /></Abs>
      {f >= 4 && <Dlg x={90} y={64} w={380} h={170} title="Emil S. aus der Klasse nehmen?"><Abs x={14} y={40} w={350} className="tt-m">Ergebnisse, Lob und Rückmeldungen bleiben beim Kind. Wieder aufnehmen kannst du es unter „Einstellungen“ der Klasse.</Abs><Btn x={100} y={128} w={80} h={26}>Abbrechen</Btn><Btn x={186} y={128} w={170} h={26} primary><UserMinus size={10} aria-hidden="true" /> Aus der Klasse nehmen</Btn></Dlg>}
    </KidFrame>
  ),
};

// ---------------------------------------------------------------------------
// Gesprächsbogen

function Paper({ chapters, blocks, weeks }: { chapters: number; blocks: boolean; weeks: string }) {
  return (
    <Abs x={30} y={96} w={220} h={214} className="tt-paper" style={{ padding: 10, color: "#1d2b2f", fontSize: 9, gap: 5, display: "flex", flexDirection: "column" }}>
      <b style={{ fontSize: 12 }}>Emil S.</b><span style={{ color: "#5d6b6f" }}>{weeks}</span>
      {blocks && <div className="tt-in tt-row" style={{ gap: 4 }}>{["29 Tage", "alle Hausaufgaben", "4 sicher"].map((t) => <span key={t} style={{ flex: 1, background: "#e2f3ed", borderRadius: 4, padding: 5, fontWeight: 800 }}>{t}</span>)}</div>}
      {Array.from({ length: chapters }, (_, i) => <div key={i} className="tt-in tt-row" style={{ gap: 6 }}><span style={{ width: 70 }}>Kapitel {i + 1}</span><Bar value={0.4 + i * 0.15} w={90} /></div>)}
    </Abs>
  );
}
function TalkWin({ children, paper, extra }: { children?: React.ReactNode; paper: React.ReactNode; extra?: React.ReactNode }) {
  return (
    <Win nav="Klassen">
      <Crumb items={["Klassen", "5a", "Emil S.", "Gesprächsbogen"]} />
      <Abs x={16} y={58} className="tt-h1">Gesprächsbogen</Abs>
      <Abs x={16} y={80} className="tt-m">Emil S. · 5a · wird nicht gespeichert</Abs>
      {paper}
      <Abs x={268} y={96} w={276} h={214} className="tt-card" style={{ padding: 10, gap: 5 }}>
        <b className="tt-h2">Auf dem Bogen</b>
        {children}
      </Abs>
      {extra}
    </Win>
  );
}
export const talkOpen: Scene = {
  frames: [fr(900, 330, 290), fr(900, 317, 151), fr(700, 317, 151, true), fr(2600, 330, 290)],
  render: (f) => f < 3 ? <KidFrame name="Emil S." hot={f >= 2 ? 0 : -1}><Abs x={16} y={212} w={528} h={90} className="tt-card"><Lines n={3} /></Abs></KidFrame>
    : <TalkWin paper={<Paper chapters={2} blocks weeks="1.8.–30.9.2026" />}><Lines n={4} /></TalkWin>,
};
const PRESETS = ["Elternsprechtag", "Gespräch mit Schüler:in", "Ausführlich", "Letzte 4 Wochen"];
export const talkPreset: Scene = {
  frames: [fr(900, 330, 290), fr(900, 350, 157), fr(700, 350, 157, true), fr(1200, 350, 157), fr(2600, 350, 157)],
  render: (f) => {
    const pick = f >= 2 ? 1 : 0;
    return (
      <TalkWin paper={<Paper chapters={pick ? 4 : 2} blocks={!pick} weeks="1.8.–30.9.2026" />}>
        <div className="tt-row" style={{ flexWrap: "wrap", gap: 4 }}>{PRESETS.map((p, i) => <span key={p} className={"tt-chip" + (i === pick ? " on" : "")}>{p}</span>)}</div>
        <span className="tt-m tt-b" style={{ marginTop: 4 }}>Zeitraum</span><span className="tt-chip" style={{ alignSelf: "flex-start" }}>seit Schuljahresbeginn (1.8.)</span>
      </TalkWin>
    );
  },
};
export const talkSections: Scene = {
  frames: [fr(900, 330, 290), fr(900, 287, 226), fr(700, 287, 226, true), fr(1200, 287, 226), fr(900, 287, 303), fr(700, 287, 303, true), fr(2400, 287, 303)],
  render: (f) => (
    <TalkWin paper={<Paper chapters={f >= 5 ? 1 : 3} blocks weeks="1.8.–30.9.2026" />}>
      <span className="tt-m tt-b">Abschnitte</span>
      <span className="tt-row"><Box on /> Das hast du geleistet</span>
      <span className="tt-row"><Box on /> Deine Kapitel</span>
      <span className="tt-row"><Box on /> Da bist du besser geworden</span>
      <span className="tt-row"><Box on /> Das übst du als Nächstes</span>
      <span className="tt-row"><Box on={f < 2} /> Häufige Fehler</span>
      <span className="tt-row"><Box on /> Das nehmen wir uns vor</span>
      <span className="tt-m tt-b" style={{ marginTop: 3 }}>Kapitel</span>
      <span className="tt-row"><Box on /> 1 Natürliche Zahlen und Größen</span>
      <span className="tt-row"><Box on={f < 5} /> 2 Rechnen mit natürlichen Zahlen</span>
    </TalkWin>
  ),
};
export const talkPdf: Scene = {
  frames: [fr(900, 330, 290), fr(900, 400, 259), fr(700, 400, 259, true), fr(2600, 400, 259)],
  render: (f) => (
    <TalkWin paper={<Paper chapters={3} blocks weeks="1.8.–30.9.2026" />} extra={f >= 2 && <Toast x={150} y={282} w={260}>Gesprächsbogen_Emil_S.pdf</Toast>}>
      <span className="tt-m" style={{ marginTop: 4 }}>PDF und Drucken werden protokolliert, die Vorschau nicht.</span>
      <Btn x={10} y={150} w={256} h={26} primary style={f === 2 ? { transform: "scale(.97)" } : undefined}><Download size={11} aria-hidden="true" /> PDF herunterladen</Btn>
      <Btn x={10} y={182} w={256} h={24}><Printer size={11} aria-hidden="true" /> Drucken</Btn>
    </TalkWin>
  ),
};

// ---------------------------------------------------------------------------
// Klasseneinstellungen

const SET_Y = (i: number) => 132 + i * 30;
function SetRows({ children, hot = -1, days = false, tab = "einst" }: { children?: React.ReactNode; hot?: number; days?: boolean; tab?: ClassTab }) {
  const rows: [string, React.ReactNode, string | null][] = [
    [profil.stunden, days ? null : <span className="tt-m">Mo · Fr</span>, null],
    ["Jahrgang", <span className="tt-m">Klasse 5</span>, null],
    ["Schüler:innen", <span className="tt-m">10 in der Klasse</span>, "Klassenliste importieren …"],
    ["Geteilt mit", <span className="tt-m">noch mit niemandem</span>, "Klasse teilen …"],
    ["Betreuung", <span className="tt-m">Du betreust diese Klasse</span>, "Übergeben …"],
    ["Meine Liste", <span className="tt-m">Klasse ist sichtbar</span>, "Ausblenden"],
  ];
  return (
    <Win nav="Klassen">
      <ClassPage tab={tab}>
        {tab === "einst" && rows.map(([t, v, btn], i) => (
          <Abs key={t} x={16} y={SET_Y(i)} w={528} h={26} className={"tt-card" + (hot === i ? " on" : "")} style={{ flexDirection: "row", alignItems: "center", gap: 10, padding: "0 10px" }}>
            <b className="tt-h2" style={{ width: 90 }}>{t}</b><span style={{ flex: 1 }}>{v}</span>
            {btn && <span className="tt-btn" style={{ width: 150, height: 18, flex: "none", fontSize: 9.5 }}>{btn}</span>}
          </Abs>
        ))}
        {children}
      </ClassPage>
    </Win>
  );
}
export const setOverview: Scene = {
  frames: [fr(900, 330, 290), fr(900, ...CLASS_TAB_POS.einst), fr(700, ...CLASS_TAB_POS.einst, true), fr(1500, 300, SET_Y(0) + 13), fr(1500, 300, SET_Y(2) + 13), fr(1500, 300, SET_Y(3) + 13), fr(2400, 300, SET_Y(4) + 13)],
  render: (f) => <SetRows tab={f >= 2 ? "einst" : "uebersicht"} hot={f >= 3 ? [0, 2, 3, 4][f - 3] : -1} />,
};
export const setDays: Scene = {
  frames: [fr(900, 330, 290), fr(900, 262, SET_Y(0) + 13), fr(700, 262, SET_Y(0) + 13, true), fr(1600, 262, SET_Y(0) + 13), fr(2400, 330, 290)],
  render: (f) => (
    <SetRows hot={0} days>
      <Abs x={132} y={SET_Y(0) + 3} className="tt-row" style={{ gap: 3 }}>{["Mo", "Di", "Mi", "Do", "Fr"].map((d) => <span key={d} className={"tt-chip" + (d === "Mo" || (d === "Fr" && f >= 2) ? " on" : "")} style={{ padding: "0 7px", height: 20 }}>{d}</span>)}</Abs>
      {f >= 2 && <Toast x={90} y={284} w={380}>Termine „bis zur {profil.stunde}“ gelten dann Mo und Fr</Toast>}
    </SetRows>
  ),
};
/** Schüler:innen: Klassenliste importieren; wer die Klasse verlässt, wird auf der Seite der Schüler:in herausgenommen */
export const setRoster: Scene = {
  frames: [fr(900, 330, 290), fr(900, 480, SET_Y(2) + 13), fr(700, 480, SET_Y(2) + 13, true), fr(2800, 480, SET_Y(2) + 13)],
  render: (f) => (
    <SetRows hot={2}>
      {f >= 2 && (
        <Dlg x={100} y={60} w={360} h={220} title="Klassenliste importieren" sub="CSV-Datei aus IServ wählen oder Inhalt einfügen">
          <Abs x={14} y={44} w={330} h={90} className="tt-card" style={{ padding: 7, gap: 3, boxShadow: "none" }}><span className="tt-m">Nachname;Vorname;Account</span><span>Muster;Mia;mia.muster</span></Abs>
          <Abs x={14} y={142} w={330} className="tt-m">Wer die Klasse verlässt: auf der Seite der Schüler:in „Aus der Klasse nehmen …“.</Abs>
          <Btn x={158} y={180} w={80} h={26}>Abbrechen</Btn>
          <Btn x={244} y={180} w={100} h={26} primary>Importieren</Btn>
        </Dlg>
      )}
    </SetRows>
  ),
};
export const setShare: Scene = {
  frames: [fr(900, 330, 290), fr(900, 480, SET_Y(3) + 13), fr(700, 480, SET_Y(3) + 13, true), fr(900, 179, 211), fr(700, 179, 211, true), fr(2600, 179, 211)],
  render: (f) => (
    <SetRows hot={3}>
      {f >= 2 && (
        <Dlg x={100} y={60} w={360} h={230} title="5a teilen" sub="Namen und Ergebnisse sieht sonst nur, wer die Klasse betreut.">
          <Abs x={14} y={56} className="tt-h2">Geteilt mit</Abs>
          {f >= 4 ? <Abs x={14} y={76} className="tt-row tt-in"><Tag tone="good">Frau Beispiel</Tag></Abs> : <Abs x={14} y={76} className="tt-m">Noch mit niemandem.</Abs>}
          <Abs x={14} y={110} w={330} h={24} className="tt-chip" style={{ color: "var(--muted)", fontWeight: 500 }}>Kolleg:in suchen …</Abs>
          <Btn x={14} y={140} w={130} h={22}>Frau Beispiel</Btn>
          <Abs x={14} y={176} w={330} className="tt-m">Wer die Klasse teilt, kann Aufgaben verteilen und den Stand sehen.</Abs>
        </Dlg>
      )}
    </SetRows>
  ),
};

// ---------------------------------------------------------------------------
// Kontomenü, Feedback, Meine Nachrichten, Aufgabe melden

/** Menüeinträge wie im echten Kontomenü der Lehrkraft (ohne Verwaltung) */
const MENU = [
  [<Keyboard size={11} key="b" />, "Tastenfeld und Anzeige"],
  [<Sparkles size={11} key="d" />, "Touren"],
  [<Inbox size={11} key="r" />, "Meine Nachrichten"],
  [<LogOut size={11} key="e" />, "Abmelden"],
] as const;
const MENU_Y = 38;
/** Mitte eines Menüeintrags (Bühnenkoordinaten) – Kopf 34 px, Einträge je 22 px */
const menuRow = (index: number): [number, number] => [430, MENU_Y + 4 + 34 + index * 22 + 11];
function UserMenu({ on = -1 }: { on?: number }) {
  return (
    <Abs x={344} y={MENU_Y} w={200} className="tt-menu">
      <span style={{ flexDirection: "column", alignItems: "flex-start", gap: 0, height: 34, boxSizing: "border-box" }}><b>Frau Demo</b><i className="tt-m" style={{ fontStyle: "normal" }}>Lehrkraft</i></span>
      {MENU.map(([icon, label], i) => <span key={label} className={on === i ? "on" : ""} style={{ height: 22, boxSizing: "border-box" }}>{icon} {label}</span>)}
    </Abs>
  );
}
function PageBg() { return <><Abs x={16} y={44} className="tt-h1">Start</Abs><Abs x={16} y={76} w={528} h={90} className="tt-card"><Lines n={3} /></Abs></>; }
const TOURS_ROW = 1, INBOX_ROW = 2;
export const menuScene: Scene = {
  frames: [fr(900, 300, 240), fr(900, ...AVATAR_POS), fr(700, ...AVATAR_POS, true), fr(1300, ...menuRow(TOURS_ROW)), fr(1600, ...menuRow(TOURS_ROW)), fr(2200, ...menuRow(TOURS_ROW))],
  render: (f) => (
    <Win nav="Start" menu={f >= 2}>
      <PageBg />
      {f >= 2 && <UserMenu on={f >= 3 ? TOURS_ROW : -1} />}
      {f >= 5 && <Abs x={60} y={274} w={220} h={26} className="tt-toast"><Sparkles size={11} aria-hidden="true" /> Touren: alle Anleitungen</Abs>}
    </Win>
  ),
};
/** Meine Nachrichten: Titel links, die beiden Aktionen rechts (wie die echte Seite) */
function OutboxHead({ pressed = false }: { pressed?: boolean }) {
  return (
    <>
      <Abs x={16} y={44} className="tt-h1">Meine Nachrichten</Abs>
      <Btn x={252} y={42} w={132} h={26} primary style={pressed ? { transform: "scale(.96)" } : undefined}><MessageSquare size={10} aria-hidden="true" /> Feedback zur App</Btn>
      <Btn x={390} y={42} w={154} h={26}><Lightbulb size={10} aria-hidden="true" /> Aufgabentyp vorschlagen</Btn>
    </>
  );
}
const FB_BTN: [number, number] = [318, 55];
export const feedbackMenu: Scene = {
  frames: [fr(900, 300, 240), fr(900, ...AVATAR_POS), fr(700, ...AVATAR_POS, true), fr(900, ...menuRow(INBOX_ROW)), fr(700, ...menuRow(INBOX_ROW), true), fr(1100, 300, 150), fr(800, ...FB_BTN), fr(700, ...FB_BTN, true), fr(1800, 330, 200)],
  render: (f) => (
    <Win nav={f >= 5 ? null : "Start"} menu={f >= 2 && f < 5}>
      {f < 5 && <PageBg />}
      {f >= 2 && f < 5 && <UserMenu on={f >= 3 ? INBOX_ROW : -1} />}
      {f >= 5 && <div className="tt-in"><OutboxHead pressed={f === 7} /></div>}
      {f >= 8 && <FeedbackDlg pick={-1} text={null} />}
    </Win>
  ),
};
const FEEDBACK_KINDS = ["Etwas funktioniert nicht", "Idee oder Wunsch", "Sonstiges"];
function FeedbackDlg({ pick, text, pressed = false }: { pick: number; text: string | null; pressed?: boolean }) {
  return (
    <Dlg x={100} y={46} w={360} h={238} title="Feedback zur App">
      <Abs x={14} y={40} className="tt-m tt-b">Worum geht es?</Abs>
      <Abs x={14} y={56} className="tt-row" style={{ gap: 5 }}>{FEEDBACK_KINDS.map((c, i) => <span key={c} className={"tt-chip" + (pick === i ? " on" : "")}>{c}</span>)}</Abs>
      <Abs x={14} y={86} w={332} h={70} className="tt-card" style={{ padding: 7 }}>{text ? <span style={{ fontSize: 11 }}>{text}</span> : <span className="tt-m">Was möchtest du uns sagen? Kurz reicht.</span>}</Abs>
      <Abs x={14} y={162} w={332} className="tt-m">Bitte keine personenbezogenen Daten von Schüler:innen. Mitgeschickt werden: aktuelle Seite und Bildschirmgröße.</Abs>
      <Btn x={166} y={198} w={84} h={26}>Abbrechen</Btn>
      <Btn x={256} y={198} w={90} h={26} primary style={pressed ? { transform: "scale(.96)" } : undefined}><Send size={10} aria-hidden="true" /> Senden</Btn>
    </Dlg>
  );
}
export const feedbackForm: Scene = {
  frames: [fr(900, 300, 240), fr(900, 290, 113), fr(700, 290, 113, true), fr(1600, 280, 168), fr(900, 401, 257), fr(700, 401, 257, true), fr(2400, 401, 257)],
  render: (f) => (
    <Win nav="Start">
      <PageBg />
      {f >= 5
        ? <Dlg x={130} y={90} w={300} h={130} title="Gesendet"><Abs x={14} y={44} w={272} className="tt-row" style={{ gap: 8 }}><Check size={20} aria-hidden="true" style={{ color: "var(--good)", flex: "none" }} /><span>Danke! Deine Rückmeldung ist angekommen. Antworten liest du unter „Meine Nachrichten“.</span></Abs></Dlg>
        : <FeedbackDlg pick={f >= 2 ? 1 : 0} text={f >= 3 ? "Ein Kapitel-Filter im Lernstand wäre hilfreich." : null} pressed={f === 5} />}
    </Win>
  ),
};
/** Meine Nachrichten: links nach Stand gruppiert, rechts der Eintrag mit Antwort */
const GROUP_HEAD = { fontSize: 10, fontWeight: 800 } as const;
export const myFeedback: Scene = {
  frames: [fr(900, 300, 240), fr(900, ...AVATAR_POS), fr(700, ...AVATAR_POS, true), fr(900, ...menuRow(INBOX_ROW)), fr(700, ...menuRow(INBOX_ROW), true), fr(1200, 300, 150), fr(2600, 384, 230)],
  render: (f) => f < 5 ? (
    <Win nav="Start" menu={f >= 2}>
      <PageBg />
      {f >= 2 && <UserMenu on={f >= 3 ? INBOX_ROW : -1} />}
    </Win>
  ) : (
    <Win nav={null} menu>
      <div className="tt-in">
        <OutboxHead />
        <Abs x={16} y={80} w={200} h={200} className="tt-card" />
        <Abs x={26} y={88} className="tt-row" style={GROUP_HEAD}>Für dich <span className="tt-m">1</span></Abs>
        <Abs x={20} y={104} w={192} h={40} className="tt-card on" style={{ gap: 1, padding: "4px 8px" }}>
          <b className="tt-h2">Idee oder Wunsch</b>
          <span className="tt-row" style={{ gap: 4 }}><span className="tt-m">App-Feedback</span><Tag tone="hw">Neue Antwort</Tag></span>
        </Abs>
        <Abs x={26} y={152} className="tt-row" style={GROUP_HEAD}>Offen <span className="tt-m">1</span></Abs>
        <Abs x={20} y={168} w={192} h={40} className="tt-card" style={{ gap: 1, padding: "4px 8px" }}>
          <b className="tt-h2" style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>Zahlen runden · Stufe mittel</b>
          <span className="tt-m">Aufgabe · Lösungsweg</span>
        </Abs>
        <Abs x={26} y={216} className="tt-row" style={GROUP_HEAD}>Abgeschlossen <span className="tt-m">3 ▾</span></Abs>
        <Abs x={224} y={80} w={320} h={200} className="tt-card" style={{ gap: 6, padding: 12 }}>
          <span className="tt-row" style={{ justifyContent: "space-between" }}><b className="tt-h2">Idee oder Wunsch</b><Tag tone="good">Erledigt</Tag></span>
          <span className="tt-m">App-Feedback · geschickt Mo 28.9.</span>
          <span style={{ borderLeft: "3px solid var(--line-strong)", paddingLeft: 7 }}>Ein Kapitel-Filter im Lernstand wäre hilfreich.</span>
          <span className={"tt-card" + (f >= 6 ? " on tt-in" : "")} style={{ gap: 2, padding: "6px 8px" }}>
            <span className="tt-row"><MessageSquare size={11} aria-hidden="true" /><b>Antwort des Teams</b><span className="tt-m">· 30.9.</span></span>
            <span>Danke! Den Filter gibt es jetzt oben im Lernstand.</span>
          </span>
          <span className="tt-m">Du kannst direkt darunter antworten.</span>
        </Abs>
      </div>
    </Win>
  ),
};
const REPORT_KINDS = ["Aufgabe", "Eingabe", "Tipp", "Lösungsweg", "Etwas anderes"];
export const reportTask: Scene = {
  frames: [fr(900, 300, 250), fr(900, 76, 205), fr(700, 76, 205, true), fr(900, 259, 123), fr(700, 259, 123, true), fr(900, 381, 251), fr(700, 381, 251, true), fr(2400, 381, 251)],
  render: (f) => (
    <Win nav="Aufgaben">
      <Abs x={16} y={44} className="tt-h2">Ausprobieren: Zahlen runden · leicht</Abs>
      <Abs x={16} y={64} w={528} h={124} className="tt-card" style={{ padding: 14, gap: 10 }}><b style={{ fontSize: 14 }}>Runde 3 472 auf Hunderter.</b><span className="tt-chip" style={{ alignSelf: "flex-start" }}>3 500</span></Abs>
      <Abs x={20} y={196} className="tt-row tt-m" style={{ gap: 4 }}><Flag size={10} aria-hidden="true" /> Aufgabe melden</Abs>
      {f >= 2 && f < 7 && (
        <Dlg x={120} y={60} w={320} h={218} title="Aufgabe melden">
          <Abs x={14} y={36} className="tt-m tt-b">Was ergibt keinen Sinn?</Abs>
          <Abs x={14} y={52} w={292} className="tt-row" style={{ gap: 5, flexWrap: "wrap" }}>{REPORT_KINDS.map((c, i) => <span key={c} className={"tt-chip" + ((f >= 4 ? 3 : 0) === i ? " on" : "")}>{c}</span>)}</Abs>
          <Abs x={14} y={84} w={292} h={56} className="tt-card" style={{ padding: 7 }}>{f >= 4 ? <span style={{ fontSize: 11 }}>Im Lösungsweg steht 3 400.</span> : <span className="tt-m">Was genau stimmt nicht? Kurz reicht.</span>}</Abs>
          <Btn x={126} y={178} w={84} h={26}>Abbrechen</Btn>
          <Btn x={216} y={178} w={90} h={26} primary style={f === 6 ? { transform: "scale(.96)" } : undefined}><Send size={10} aria-hidden="true" /> Senden</Btn>
        </Dlg>
      )}
      {f >= 7 && <Toast x={140} y={276} w={280}>Danke! Das schauen wir uns an.</Toast>}
    </Win>
  ),
};

// ---------------------------------------------------------------------------
// Claude-Zugang (MCP)

export const mcpChat: Scene = {
  frames: [fr(1200, -1, -1), fr(1400, -1, -1), fr(1400, -1, -1), fr(2600, -1, -1)],
  render: (f) => (
    <Abs x={40} y={50} w={480} h={200} className="tt-card" style={{ background: "#1d2b2f", color: "#e8efed", borderColor: "#1d2b2f", padding: 14, gap: 8, fontFamily: "ui-monospace, Menlo, monospace", fontSize: 11 }}>
      <span style={{ color: "#8fd0bb" }}>Claude Code</span>
      <span className="tt-in">&gt; Verteile die Übung „Runden“ als Hausaufgabe an 5a bis Freitag.</span>
      {f >= 1 && <span className="tt-in" style={{ color: "#bcd" }}>● {profil.slug}, verteilen (Hausaufgabe, 5a, bis 2.10.)</span>}
      {f >= 2 && <span className="tt-in">Verteilt. Rückgängig-Code: u-7f3k. Soll ich den Stand der Klasse zeigen?</span>}
      {f >= 3 && <span className="tt-in" style={{ color: "#bcd" }}>● ergebnisse, Klasse 5a: 6 von 10 erledigt (K-7QX2, K-1MD4 …)</span>}
    </Abs>
  ),
};
const SCOPES = ["Lesen", "Bearbeiten", "Verteilen", "Ergebnisse"];
export const mcpKey: Scene = {
  frames: [fr(900, 300, 290), fr(900, 181, 124), fr(700, 181, 124, true), fr(900, 470, 166), fr(700, 470, 166, true), fr(2800, 470, 166)],
  render: (f) => (
    <Win nav={null} menu>
      <Crumb items={["Verwaltung", "MCP-Zugang"]} />
      <Abs x={16} y={58} className="tt-h1">Meine Schlüssel</Abs>
      <Abs x={16} y={92} className="tt-m tt-b">Was darf der Schlüssel?</Abs>
      {SCOPES.map((s, i) => <Abs key={s} x={16 + i * 112} y={112} w={106} h={24} className={"tt-chip" + (i !== 1 || f >= 2 ? " on" : "")} style={{ justifyContent: "center" }}>{s}</Abs>)}
      <Btn x={384} y={152} w={160} h={28} primary><KeyRound size={11} aria-hidden="true" /> Schlüssel erstellen</Btn>
      {f >= 4 && (
        <Abs x={16} y={192} w={528} h={104} className="tt-card tt-in" style={{ gap: 6 }}>
          <b className="tt-h2">Nur jetzt sichtbar: Befehl für Claude Code</b>
          <span className="tt-paper" style={{ padding: 6, fontFamily: "ui-monospace, Menlo, monospace", fontSize: 9.5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>claude mcp add {profil.slug} … --header "Authorization: Bearer mm_…"</span>
          <Btn x={0} y={0} w={0} style={{ position: "static", width: 84, height: 22 }}><Copy size={10} aria-hidden="true" /> Kopieren</Btn>
        </Abs>
      )}
    </Win>
  ),
};
export const mcpPseudo: Scene = {
  frames: [fr(1300, -1, -1), fr(1300, -1, -1), fr(1600, -1, -1), fr(2600, -1, -1)],
  render: (f) => (
    <Abs x={60} y={60} w={440} h={190} className="tt-card" style={{ padding: 14, gap: 8 }}>
      <b className="tt-h2">Ergebnisse für Claude: Pseudonyme statt Namen</b>
      {[["K-7QX2", "sicher in 4 von 10 Übungen"], ["K-1MD4", "Hausaufgabe offen seit 18.9."], ["K-9ZP8", "neu sicher: Zahlen runden"]].map(([k, t], i) => (
        <span key={k} className="tt-row" style={{ gap: 10, opacity: f >= i ? 1 : 0.2, transition: "opacity .5s" }}><Tag tone="good">{k}</Tag><span>{t}</span></span>
      ))}
      <span className="tt-m" style={{ marginTop: 8 }}>{f >= 3 ? "Die Zuordnung zu Namen bleibt in der App bei dir: Claude bekommt keine Namen." : "Jede Schüler:in hat je Klasse ein stabiles Kürzel."}</span>
    </Abs>
  ),
};
