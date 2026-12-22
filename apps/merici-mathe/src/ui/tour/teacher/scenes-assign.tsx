// Szenen: Klasse finden, Übungen wählen, Verteilen-Dialog, Stand der Klasse, Nicht mehr anbieten, Sicht der Kinder.
import { Award, Calculator, Calendar, ChevronLeft, ChevronRight, CircleCheck, Clock, ClipboardCheck, Flag, GraduationCap, LockOpen, MoreHorizontal, Send, Users, ListChecks, ListOrdered, Menu as MenuIcon, LayoutDashboard } from "lucide-react";
import { Abs, fr, still, type Scene } from "@schule/kern/src/ui/tour/teacher/stage";
import { Bar, Box, Btn, Crumb, Dlg, Lines, NAV_POS, Seg4, Sym, TabsRow, Tag, Toast, Win } from "@schule/kern/src/ui/tour/teacher/mini";
import { profil } from "@schule/kern/src/shared/profil";

// ---------------------------------------------------------------------------
// Überblick: was es gibt (Basis-Tour)

const TILES = [
  { icon: <LayoutDashboard size={18} aria-hidden="true" />, title: "Start", lines: ["Jetzt wichtig, über alle Klassen", "Die Woche und die nächsten Termine"] },
  { icon: <Users size={18} aria-hidden="true" />, title: "Klassen", lines: ["Überblick, Verteilt, Lernstand,", "Fragen, Lob und Einstellungen"] },
  { icon: <GraduationCap size={18} aria-hidden="true" />, title: "Aufgaben", lines: ["Kapitel und Übungen", "Aufgabenserien und Trainingspläne"] },
  { icon: <MenuIcon size={18} aria-hidden="true" />, title: "Kontomenü", lines: ["Tastenfeld und Anzeige, Touren,", "Meine Nachrichten, Abmelden"] },
];
export const overview: Scene = {
  frames: [still(1500), still(1700), still(1700), still(1700), still(1700), still(1200)],
  render: (f) => (
    <>
      {TILES.map((tile, index) => (
        <Abs key={tile.title} x={index % 2 ? 288 : 12} y={index < 2 ? 14 : 168} w={260} h={138} className={"tt-card" + (f === index + 1 ? " on pulse" : "")} style={{ padding: 14, gap: 6, opacity: f > 0 && f <= 4 && f !== index + 1 ? 0.55 : 1 }}>
          <span className="tt-row"><span className="tt-num" style={{ width: 30, height: 30, borderRadius: 9, background: "var(--accent-soft)", color: "var(--accent-strong)" }}>{tile.icon}</span><b style={{ fontSize: 15 }}>{tile.title}</b></span>
          {tile.lines.map((line) => <span key={line} className="tt-m" style={{ fontSize: 11.5 }}>{line}</span>)}
        </Abs>
      ))}
    </>
  ),
};

// ---------------------------------------------------------------------------
// Klasse finden: Klassen → 5a → Klassenseite

function HomeView() {
  return (
    <>
      <Abs x={16} y={44} className="tt-h1">Start</Abs>
      <Abs x={16} y={76} w={340} h={112} className="tt-card">
        <b className="tt-h2">Jetzt wichtig</b>
        <span className="tt-row"><span className="tt-b">5a</span><span>Zahlen runden · morgen fällig · 4 von 10 offen</span></span>
        <span className="tt-row"><span className="tt-b">5a</span><span>Häufiger Fehler: Säulendiagramme lesen</span></span>
        <span className="tt-row"><span className="tt-b">5b</span><span>Lob passt: 3 Schüler:innen</span></span>
      </Abs>
      <Abs x={364} y={76} w={180} h={112} className="tt-card">
        <b className="tt-h2">Diese Woche</b>
        <span className="tt-m">18/24 geübt · 9 an 3+ Tagen</span>
        <span className="tt-row" style={{ alignItems: "flex-end", height: 44, gap: 4 }}>{[22, 30, 16, 36, 28, 8, 4].map((h, i) => <i key={i} style={{ flex: 1, height: h, borderRadius: 3, background: "var(--accent)", opacity: i > 4 ? 0.35 : 1 }} />)}</span>
      </Abs>
      <Abs x={16} y={196} w={528} h={86} className="tt-card">
        <b className="tt-h2">Meine Klassen</b>
        <span className="tt-row"><b>5a</b><span className="tt-m">Kapitel 1 · Natürliche Zahlen und Größen</span><Seg4 v={[40, 30, 10, 20]} w={90} /></span>
        <span className="tt-row"><b>5b</b><span className="tt-m">Kapitel 2 · Rechnen mit natürlichen Zahlen</span><Seg4 v={[20, 40, 10, 30]} w={90} /></span>
      </Abs>
    </>
  );
}
function ClassList({ hot }: { hot: boolean }) {
  return (
    <>
      <Abs x={16} y={44} className="tt-h1">Klassen</Abs>
      {["5a", "5b", "6c"].map((name, index) => (
        <Abs key={name} x={16 + index * 180} y={84} w={168} h={74} className={"tt-card" + (index === 0 && hot ? " on" : "")}>
          <b style={{ fontSize: 15 }}>{name}</b>
          <span className="tt-m">{index === 0 ? "10" : index === 1 ? "24" : "27"} Schüler:innen</span>
        </Abs>
      ))}
    </>
  );
}
export type ClassTab = "uebersicht" | "aufgaben" | "lernstand" | "fragen" | "lob" | "einst";
/** Reiter der Klassenseite in einer Zeile; vor „Fragen“ ein dünner Trenner (Überblick · Verteilt · Lernstand │ Fragen · Lob · Einstellungen) */
const CLASS_TABS: { id: ClassTab; label: string; x: number; w: number }[] = [
  { id: "uebersicht", label: "Überblick", x: 16, w: 66 },
  { id: "aufgaben", label: "Verteilt", x: 90, w: 66 },
  { id: "lernstand", label: "Lernstand", x: 160, w: 66 },
  { id: "fragen", label: "Fragen", x: 244, w: 48 },
  { id: "lob", label: "Lob", x: 300, w: 36 },
  { id: "einst", label: "Einstellungen", x: 344, w: 84 },
];
/** Mitte der Reiter (Bühnenkoordinaten) – für den Zeiger */
export const CLASS_TAB_POS = Object.fromEntries(CLASS_TABS.map((t) => [t.id, [t.x + t.w / 2, 112]])) as Record<ClassTab, [number, number]>;
/** Kopf der Klassenseite: Klassenname, grüner Knopf „Verteilen …“ (nicht bei Fragen, Lob, Einstellungen), die sechs Reiter */
export function ClassPage({ tab, button = true, children }: { tab: ClassTab; button?: boolean; children?: React.ReactNode }) {
  const showButton = button && tab !== "fragen" && tab !== "lob" && tab !== "einst";
  return (
    <>
      <Abs x={16} y={44} className="tt-h1">{tab === "uebersicht" ? "5a" : <span style={{ color: "var(--accent-strong)", textDecoration: "underline" }}>5a</span>}</Abs>
      <Abs x={16} y={72} className="tt-m">10 Schüler:innen · {profil.fach} Di, Fr</Abs>
      {showButton && <Btn x={392} y={46} w={152} h={28} primary><Send size={11} aria-hidden="true" /> Verteilen …</Btn>}
      {CLASS_TABS.map((t) => <Abs key={t.id} x={t.x} y={100} w={t.w} h={24} className={"tt-tab" + (t.id === tab ? " on" : "")}>{t.label}</Abs>)}
      <Abs x={234} y={105} w={1} h={14} className="tt-rule" style={{ background: "var(--line-strong)" }} />
      <Abs x={16} y={125} w={528} h={1} className="tt-rule" />
      {children}
    </>
  );
}
const hotRow = (on: boolean) => ({ background: on ? "var(--accent-soft)" : "transparent", borderRadius: 6, transition: "background .3s" });
/** Zeile in „Jetzt wichtig“: Symbol, Titel mit Zusatz, Knopf rechts */
function NowRow({ y, icon, title, sub, act, on }: { y: number; icon: React.ReactNode; title: string; sub?: string; act?: string; on: boolean }) {
  return (
    <Abs x={20} y={y} w={324} h={22} className="tt-row" style={{ padding: "0 4px", gap: 6, ...hotRow(on) }}>
      <span style={{ flex: "none", display: "grid", color: "var(--accent-strong)" }}>{icon}</span>
      <span style={{ flex: 1, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}><b className="tt-h2">{title}</b>{sub && <span className="tt-m"> · {sub}</span>}</span>
      {act && <span className="tt-btn" style={{ width: 74, height: 16, flex: "none", fontSize: 8.5 }}>{act}</span>}
    </Abs>
  );
}
/**
 * Erster Reiter der Klasse: Kopfsatz, schmale Leiste „Seit 1.8.“, links „Jetzt wichtig“, rechts „Diese Woche“ und „Gerade aktiv“, darunter
 * „Nächste Termine“ und „Kapitel im Blick“ (mit `scroll` rutscht die Seite hoch). hot: 0 Hausaufgabe, 1 häufiger Fehler, 2 Lange nicht geübt, 3 Lob, 4 Kopfsatz
 */
export function Uebersicht({ hot = -1, scroll = false, grown = true }: { hot?: number; scroll?: boolean; grown?: boolean }) {
  return (
    <div className="tt-abs" style={{ left: 0, top: 0, width: 560, height: 320, clipPath: "inset(34px 0 0 0)" }}>
      <div className="tt-abs" style={{ left: 0, top: 0, width: 560, height: 320, transform: scroll ? "translateY(-168px)" : "none", transition: "transform .9s ease" }}>
        <ClassPage tab="uebersicht">
          <Abs x={16} y={128} w={528} h={18} className="tt-m" style={{ fontSize: 10, padding: "0 4px", whiteSpace: "nowrap", ...hotRow(hot === 4) }}><b>8 von 10</b> haben seit deiner letzten Stunde (Di) geübt.</Abs>
          <Abs x={16} y={150} w={528} h={22} className="tt-card" style={{ flexDirection: "row", alignItems: "center", gap: 8, padding: "0 8px", whiteSpace: "nowrap", fontSize: 9 }}>
            <b className="tt-h2">Seit 1.8.</b>
            <span className="tt-row" style={{ gap: 3 }}><Calculator size={11} aria-hidden="true" /><b>1.240</b> Aufgaben {profil.gerechnet}</span>
            <span className="tt-row" style={{ gap: 3 }}><CircleCheck size={11} aria-hidden="true" /><b>38</b> Übungen sicher geworden</span>
            <span className="tt-row" style={{ gap: 3 }}><ClipboardCheck size={11} aria-hidden="true" /><b>92 %</b> Hausaufgaben pünktlich</span>
          </Abs>
          <Abs x={16} y={178} w={332} h={138} className="tt-card" />
          <Abs x={26} y={183} className="tt-h2">Jetzt wichtig</Abs>
          <NowRow y={200} icon={<ClipboardCheck size={12} aria-hidden="true" />} title="Zahlen runden" sub="morgen fällig · 2 fehlen" act="Ansehen ›" on={hot === 0} />
          <NowRow y={224} icon={<Flag size={12} aria-hidden="true" />} title="Säulendiagramme lesen" sub="Häufiger Fehler · 4 Schüler:innen" act="Wiederholen …" on={hot === 1} />
          <NowRow y={248} icon={<Clock size={12} aria-hidden="true" />} title="Lange nicht geübt: Frieda L." act="Ansehen ›" on={hot === 2} />
          <NowRow y={272} icon={<Award size={12} aria-hidden="true" />} title="Lob passt: 5 Schüler:innen" sub="Emil S., Mats B. …" act="Lob schicken …" on={hot === 3} />
          <Abs x={356} y={178} w={188} h={80} className="tt-card" style={{ padding: "6px 10px", gap: 3 }}>
            <span className="tt-row"><b className="tt-h2" style={{ flex: 1 }}>Diese Woche</b><ChevronLeft size={12} aria-hidden="true" /><ChevronRight size={12} aria-hidden="true" style={{ opacity: 0.35 }} /></span>
            <span className="tt-m" style={{ fontSize: 9 }}><b>8/10</b> geübt · <b>5</b> an 3+ Tagen</span>
            <span className="tt-row" style={{ alignItems: "flex-end", height: 34, gap: 3 }}>{[20, 28, 14, 34, 26, 6, 4].map((h, i) => <i key={i} style={{ flex: 1, height: grown ? h : 2, borderRadius: 2, background: "var(--accent)", opacity: i > 4 ? 0.35 : 1, transition: "height .7s ease" }} />)}</span>
          </Abs>
          <Abs x={356} y={262} w={188} h={56} className="tt-card" style={{ padding: "6px 10px", gap: 2 }}>
            <b className="tt-h2">Zuletzt aktiv</b>
            <span style={{ fontSize: 9.5 }}><b>Emil S.</b> <span className="tt-m">· Zahlen runden</span></span>
            <span style={{ fontSize: 9.5 }}><b>Ida R.</b> <span className="tt-m">· Zahlenstrahl</span></span>
          </Abs>
          <Abs x={16} y={324} w={262} h={72} className="tt-card" style={{ padding: "6px 10px", gap: 3 }}>
            <b className="tt-h2">Nächste Termine</b>
            <span className="tt-row" style={{ gap: 6 }}><ClipboardCheck size={11} aria-hidden="true" /><span style={{ flex: 1 }}><b>Zahlen runden</b> <span className="tt-m">bis Fr 2.10.</span></span><span className="tt-m">6 von 10</span></span>
            <span className="tt-m" style={{ fontSize: 9 }}>Alles Verteilte ›</span>
          </Abs>
          <Abs x={286} y={324} w={258} h={72} className="tt-card" style={{ padding: "6px 10px", gap: 3 }}>
            <b className="tt-h2">Kapitel im Blick</b>
            <span className="tt-b" style={{ fontSize: 10 }}>Kapitel 1 · Natürliche Zahlen und Größen</span>
            <Seg4 v={[40, 30, 10, 20]} w={236} grown={grown} />
          </Abs>
        </ClassPage>
      </div>
    </div>
  );
}
export const findClass: Scene = {
  frames: [fr(800, 330, 230), fr(900, ...NAV_POS["Klassen"]), fr(800, ...NAV_POS["Klassen"], true), fr(900, 92, 128), fr(800, 92, 128, true), fr(1500, 330, 240), fr(2600, 330, 240)],
  render: (f) => (
    <Win nav={f < 2 ? "Start" : "Klassen"}>
      {f < 2 && <HomeView />}
      {f >= 2 && f < 4 && <div className="tt-in"><ClassList hot={f === 3} /></div>}
      {f >= 4 && <div className="tt-in"><Uebersicht /></div>}
    </Win>
  ),
};

// ---------------------------------------------------------------------------
// Übungen wählen → Leiste „Verteilen …“

const ROWS = [
  { n: "1.1", t: "Daten erheben und auswerten", m: "8 Übungen" },
  { n: "1.2", t: "Natürliche Zahlen, große Zahlen", m: "6 Übungen" },
  { n: "1.3", t: "Runden", m: "4 Übungen" },
];
export function selectScene(withDialog: boolean): Scene {
  return {
    frames: [fr(800, 430, 170), fr(900, 527, 140), fr(600, 527, 140, true), fr(800, 527, 176), fr(600, 527, 176, true), fr(900, 380, 290), fr(700, 380, 290, true), fr(2000, 380, 290)],
    render: (f) => (
      <Win nav="Aufgaben">
        <Abs x={16} y={42} className="tt-h1">Aufgaben</Abs>
        <Abs x={436} y={44} w={108} h={22} className="tt-chip" style={{ justifyContent: "center" }}>Für <b>5a</b> ✕</Abs>
        <TabsRow y={68} current={0} items={[{ label: "Kapitel & Übungen", w: 112 }, { label: "Aufgabenserien", w: 100 }, { label: "Trainingspläne", w: 100 }]} />
        <Crumb items={["Klasse 5", "Kapitel 1 · Natürliche Zahlen und Größen"]} y={104} />
        {ROWS.map((row, index) => {
          const on = (index === 0 && f >= 2) || (index === 1 && f >= 4);
          return (
            <Abs key={row.n} x={16} y={124 + index * 38} w={528} h={32} className={"tt-card" + (on ? " on" : "")} style={{ flexDirection: "row", alignItems: "center", gap: 8, padding: "0 10px" }}>
              <span className="tt-num">{row.n.slice(2)}</span><span style={{ flex: 1 }}><b className="tt-h2">{row.n} {row.t}</b> <span className="tt-m">· {row.m}</span></span>
              <Box on={on} size={15} />
            </Abs>
          );
        })}
        {f >= 4 && (
          <Abs x={16} y={264} w={528} h={44} className="tt-card tt-in" style={{ flexDirection: "row", alignItems: "center", gap: 8, padding: "0 10px" }}>
            <span style={{ flex: 1 }}><b className="tt-h2">2 Übungen gewählt</b><br /><span className="tt-m">Kapitel 1 · 1.1, 1.2</span></span>
          </Abs>
        )}
        {f >= 4 && <><Btn x={336} y={274} w={90} h={26} primary style={f === 6 ? { transform: "scale(.96)" } : undefined}><Send size={11} aria-hidden="true" /> Verteilen …</Btn><Btn x={432} y={274} w={52} h={26} ghost><ListOrdered size={10} aria-hidden="true" /> Serie</Btn><Btn x={488} y={274} w={52} h={26} ghost><ListChecks size={10} aria-hidden="true" /> Plan</Btn></>}
        {withDialog && f >= 7 && <Dlg title="2 Übungen verteilen" sub="Kapitel 1 · Natürliche Zahlen und Größen"><Abs x={14} y={50} w={390}><Lines n={3} /></Abs></Dlg>}
      </Win>
    ),
  };
}

// ---------------------------------------------------------------------------
// Verteilen-Dialog: freigeben oder Hausaufgabe

const DX = 50, DY = 42;
function Field({ y, label, children }: { y: number; label: string; children: React.ReactNode }) {
  return (<><Abs x={14} y={y + 4} w={64} className="tt-m tt-b">{label}</Abs>{children}</>);
}
/** Chips einer Zeile nebeneinander (Abstand fest, nichts überlappt) */
function ChipRow({ x = 80, y, children }: { x?: number; y: number; children: React.ReactNode }) {
  return <Abs x={x} y={y} className="tt-row" style={{ gap: 6 }}>{children}</Abs>;
}
export type DlgMode = "free" | "hw";
/** Seite hinter dem Dialog: Aufgaben mit gewählten Übungen */
function Behind({ children }: { children: React.ReactNode }) {
  return (
    <Win nav="Aufgaben">
      <Abs x={16} y={42} className="tt-h1">Aufgaben</Abs>
      <Abs x={436} y={44} w={108} h={22} className="tt-chip" style={{ justifyContent: "center" }}>Für <b>5a</b> ✕</Abs>
      <TabsRow y={68} current={0} items={[{ label: "Kapitel & Übungen", w: 112 }, { label: "Aufgabenserien", w: 100 }, { label: "Trainingspläne", w: 100 }]} />
      {ROWS.map((row, index) => <Abs key={row.n} x={16} y={112 + index * 38} w={528} h={32} className="tt-card" style={{ opacity: .7 }}><b className="tt-h2">{row.n} {row.t}</b></Abs>)}
      {children}
    </Win>
  );
}
function DialogBody({ mode, due, done, kidsCount }: { mode: DlgMode; due: boolean; done: boolean; kidsCount?: number }) {
  const hw = mode === "hw";
  return (
    <Behind><Dlg x={DX} y={DY} w={460} h={262} title="2 Übungen verteilen" sub="Kapitel 1 · Natürliche Zahlen und Größen">
      <Field y={50} label="Klassen"><Abs x={80} y={50}><span className="tt-chip on">5a</span></Abs></Field>
      <Field y={82} label="Wie?">
        <Abs x={80} y={78} w={170} h={40} className={"tt-opt" + (!hw ? " on" : "")}><b className="tt-h2" style={{ display: "flex", gap: 4, alignItems: "center" }}><LockOpen size={11} aria-hidden="true" /> Freiwillig anbieten</b><span className="tt-m">freiwillig · ohne Termin</span></Abs>
        <Abs x={258} y={78} w={190} h={40} className={"tt-opt" + (hw ? " on" : "")}><b className="tt-h2" style={{ display: "flex", gap: 4, alignItems: "center" }}><ClipboardCheck size={11} aria-hidden="true" /> Hausaufgabe</b><span className="tt-m">mit Termin · als To-do</span></Abs>
      </Field>
      {hw && (
        <div className="tt-in">
          <Field y={128} label="Bis wann?">
            <ChipRow y={126}>
              <span className={"tt-chip" + (due ? " on" : "")}>bis Fr 2.10.</span>
              <span className="tt-chip">bis Di 6.10.</span>
              <span className="tt-chip">bis Fr 9.10.</span>
              <span className="tt-chip"><Calendar size={10} aria-hidden="true" /> Datum</span>
            </ChipRow>
          </Field>
          <Field y={158} label="Schüler:innen"><Abs x={80} y={154} className="tt-seg"><span className="on">Ganze Klasse</span><span>Einzelne Schüler:innen</span></Abs></Field>
          <Field y={188} label="Anzahl"><ChipRow y={184}><span className="tt-chip">Ich gebe vor: 6 je Übung ▾</span></ChipRow></Field>
        </div>
      )}
      <Btn x={150} y={222} w={76} h={28}>Abbrechen</Btn>
      <Btn x={232} y={222} w={216} h={28} primary style={done ? { transform: "scale(.96)" } : undefined}>{hw ? (kidsCount ? `Hausaufgabe für ${kidsCount} Schüler:innen verteilen` : "Hausaufgabe für 5a bis Fr 2.10.") : "Für 5a freiwillig anbieten"}</Btn>
    </Dlg></Behind>
  );
}
function AfterPage({ toast }: { toast: string }) {
  return (
    <Win nav="Aufgaben">
      <Abs x={16} y={42} className="tt-h1">Aufgaben</Abs>
      <Abs x={436} y={44} w={108} h={22} className="tt-chip" style={{ justifyContent: "center" }}>Für <b>5a</b> ✕</Abs>
      <TabsRow y={68} current={0} items={[{ label: "Kapitel & Übungen", w: 112 }, { label: "Aufgabenserien", w: 100 }, { label: "Trainingspläne", w: 100 }]} />
      {ROWS.map((row, index) => <Abs key={row.n} x={16} y={112 + index * 38} w={528} h={32} className="tt-card" style={{ opacity: .6 }}><b className="tt-h2">{row.n} {row.t}</b></Abs>)}
      <Toast x={14} y={266} w={532}><span style={{ whiteSpace: "nowrap" }}>{toast}</span> <u>Rückgängig</u> <u>Zur Klasse 5a</u></Toast>
    </Win>
  );
}
/** Hausaufgabe: Wie? → Hausaufgabe, Termin, verteilen */
export const dialogHw: Scene = {
  frames: [fr(800, 330, 236), fr(900, 403, 140), fr(700, 403, 140, true), fr(900, 168, 179), fr(700, 168, 179, true), fr(900, 390, 278), fr(700, 390, 278, true), fr(2400, 390, 278)],
  render: (f) => (f >= 7 ? <AfterPage toast="2 Übungen sind Hausaufgabe für 5a bis Fr 2.10." /> : <DialogBody mode={f >= 2 ? "hw" : "free"} due={f >= 4} done={f === 6} />),
};
/** Freigeben: freiwillig, ohne Termin */
export const dialogFree: Scene = {
  frames: [fr(800, 330, 236), fr(900, 215, 140), fr(700, 215, 140, true), fr(900, 390, 278), fr(700, 390, 278, true), fr(2400, 390, 278)],
  render: (f) => (f >= 5 ? <AfterPage toast="2 Übungen sind für 5a freiwillig." /> : <DialogBody mode="free" due={false} done={f === 4} />),
};

// einzelne Kinder
const KIDS = ["Ben A.", "Emil S.", "Frieda L.", "Ida R.", "Jonas F.", "Lina K.", "Mats B.", "Mira T.", "Nele W.", "Paul H."];
export const dialogKids: Scene = {
  frames: [fr(800, 330, 236), fr(900, 239, 145), fr(700, 239, 145, true), fr(900, 159, 177), fr(600, 159, 177, true), fr(800, 287, 177), fr(600, 287, 177, true), fr(800, 159, 205), fr(600, 159, 205, true), fr(900, 390, 278), fr(700, 390, 278, true), fr(2000, 390, 278)],
  render: (f) => {
    const picked = [f >= 4 ? 0 : -1, f >= 6 ? 2 : -1, f >= 8 ? 5 : -1];
    const count = picked.filter((i) => i >= 0).length;
    const kids = (n: number) => (n === 1 ? "1 Schüler:in" : `${n} Schüler:innen`);
    if (f >= 11) return <AfterPage toast="2 Übungen sind Hausaufgabe für 3 Schüler:innen." />;
    return (
      <Behind><Dlg x={DX} y={DY} w={460} h={262} title="2 Übungen verteilen" sub="Kapitel 1 · Natürliche Zahlen und Größen">
        <Field y={56} label="Wie?"><ChipRow y={52}><span className="tt-chip">Freiwillig anbieten</span><span className="tt-chip on">Hausaufgabe</span></ChipRow></Field>
        <Field y={96} label="Schüler:innen"><ChipRow y={92}><span className="tt-seg"><span className={f < 2 ? "on" : ""}>Ganze Klasse</span><span className={f >= 2 ? "on" : ""}>Einzelne Schüler:innen</span></span>{f >= 2 && <span className="tt-tag kids">{count ? kids(count) + " gewählt" : "noch niemand"}</span>}</ChipRow></Field>
        {f >= 2 && KIDS.map((name, index) => (
          <Abs key={name} x={80 + (index % 5) * 64} y={124 + Math.floor(index / 5) * 28} w={58} className={"tt-chip" + (picked.includes(index) ? " on" : "")} style={{ justifyContent: "center", padding: 0 }}>{name}</Abs>
        ))}
        <Abs x={80} y={190} w={360} className="tt-m">{f >= 2 ? "Nur diese Schüler:innen bekommen die Hausaufgabe." : "Alle Schüler:innen der Klasse bekommen die Hausaufgabe."}</Abs>
        <Btn x={150} y={222} w={76} h={28}>Abbrechen</Btn>
        <Btn x={232} y={222} w={216} h={28} primary style={f === 10 ? { transform: "scale(.96)" } : undefined}>{count ? `An ${kids(count)} verteilen` : "Verteilen"}</Btn>
      </Dlg></Behind>
    );
  },
};

// ---------------------------------------------------------------------------
// Stand der Klasse (Aufgaben-Reiter): „fehlt: …“, Stand öffnen

function TaskRow({ y, title, kicker, tags, right, missing, free = false, fade = false }: { y: number; title: string; kicker: string; tags: React.ReactNode; right?: React.ReactNode; missing?: string; free?: boolean; fade?: boolean }) {
  return (
    <Abs x={16} y={y} w={528} h={62} className="tt-card" style={{ opacity: fade ? 0 : 1, transition: "opacity .5s", paddingRight: 130 }}>
      <span className="tt-m">{kicker}</span>
      <b className="tt-h2">{title}</b>
      <span className="tt-row">{tags}{missing && <span className="tt-m">{missing}</span>}</span>
      {right}
      {free && null}
    </Abs>
  );
}
const OPEN_KIDS: [string, string, "z" | "w" | "n"][] = [
  ["Ben A.", "noch nicht begonnen", "z"],
  ["Frieda L.", "nur selbst gewählt", "w"],
  ["Jonas F.", "3 von 8 Aufgaben", "w"],
];
/** Seite „Stand“ einer Hausaufgabe, innerhalb der Klassenseite (kein Dialog mehr) */
function HwStand() {
  return (
    <div className="tt-in">
      <Abs x={16} y={130} w={528} h={56} className="tt-card" />
      <Abs x={26} y={134} className="tt-m">‹ Alle Aufgaben</Abs>
      <Abs x={26} y={145} className="tt-m" style={{ fontSize: 8.5, fontWeight: 800, letterSpacing: ".06em", color: "var(--accent-strong)" }}>HAUSAUFGABE</Abs>
      <Abs x={26} y={156} className="tt-h2">Zahlen auf eine vorgegebene Stelle runden</Abs>
      <Abs x={26} y={171} className="tt-m">bis Fr 23.10. · noch 2 Tage · Stufe leicht · 8 Aufgaben</Abs>
      <Abs x={16} y={190} w={258} h={54} className="tt-card" style={{ padding: "6px 10px", gap: 3 }}>
        <b className="tt-h2">6 von 10 erledigt</b>
        <Bar value={0.6} w={236} />
        <span className="tt-m" style={{ fontSize: 8.5 }}>6 erledigt · 1 angefangen · 1 nur selbst gewählt · 2 nicht begonnen</span>
      </Abs>
      <Abs x={282} y={190} w={262} h={54} className="tt-card" style={{ padding: "6px 10px", gap: 3 }}>
        <b className="tt-h2">Stand in dieser Übung</b>
        <Seg4 v={[40, 30, 10, 20]} w={240} />
        <span className="tt-m" style={{ fontSize: 8.5 }}>4 sicher · 3 auf dem Weg · 1 noch schwierig · 2 noch nicht geübt</span>
      </Abs>
      <Abs x={16} y={249} className="tt-h2">Noch offen (4)</Abs>
      {OPEN_KIDS.map(([name, pill, st], i) => (
        <Abs key={name} x={16} y={263 + i * 16} w={528} h={14} className="tt-row" style={{ padding: "0 10px", gap: 8 }}>
          <b className="tt-h2" style={{ width: 70 }}>{name}</b><Tag>{pill}</Tag><span style={{ flex: 1 }} /><Sym st={st} />
        </Abs>
      ))}
    </div>
  );
}
export const classTasks: Scene = {
  frames: [fr(800, 330, 250), fr(900, 458, 195), fr(700, 458, 195, true), fr(1500, 150, 212), fr(2600, 100, 270)],
  render: (f) => (
    <Win nav="Klassen">
      <ClassPage tab="aufgaben">
        {f < 3 ? (
          <>
            <Abs x={16} y={132} className="tt-h2">Offene Hausaufgaben · 2</Abs>
            <TaskRow y={150} kicker="ÜBUNG · 1.3 Runden" title="Zahlen auf eine vorgegebene Stelle runden" tags={<Tag tone="hw">Hausaufgabe bis Fr 23.10.</Tag>} missing="fehlt: Ben A., Frieda L., Nele W. +1"
              right={<><Abs x={312} y={8} className="tt-b">6 von 10 erledigt</Abs><Abs x={312} y={24}><Bar value={0.6} w={100} /></Abs><Btn x={388} y={34} w={108} h={22} ghost><ListChecks size={11} aria-hidden="true" /> Hausaufgabe ansehen ›</Btn><Abs x={500} y={34} w={22} h={22} className="tt-btn ghost"><MoreHorizontal size={12} aria-hidden="true" /></Abs></>} />
            <TaskRow y={218} kicker="ÜBUNG · 1.1 Daten erheben" title="Häufigkeitstabellen aus Strichlisten erstellen" tags={<><Tag tone="hw">Hausaufgabe bis Mo 26.10.</Tag><Tag tone="kids">nur für 4 Schüler:innen</Tag></>} missing="fehlt: Frieda L., Jonas F."
              right={<><Abs x={312} y={8} className="tt-b">1 von 4 erledigt</Abs><Abs x={312} y={24}><Bar value={0.25} w={100} /></Abs></>} />
          </>
        ) : <HwStand />}
      </ClassPage>
    </Win>
  ),
};

/** Nicht mehr anbieten: ⋯ → Menü → Zeile verschwindet */
export const revoke: Scene = {
  frames: [fr(800, 330, 250), fr(900, 527, 195), fr(700, 527, 195, true), fr(900, 440, 270), fr(700, 440, 270, true), fr(2200, 440, 270)],
  render: (f) => (
    <Win nav="Klassen">
      <ClassPage tab="aufgaben">
        <Abs x={16} y={132} className="tt-h2">Freiwillig · {f >= 5 ? 0 : 1}</Abs>
        <TaskRow y={150} kicker="ÜBUNG · 1.2 Natürliche Zahlen" title="Zahlen in die Stellenwerttafel eintragen" tags={<Tag tone="free"><LockOpen size={9} aria-hidden="true" /> frei</Tag>} fade={f >= 5}
          right={<><Btn x={388} y={34} w={108} h={22} ghost><ListChecks size={11} aria-hidden="true" /> Ansehen ›</Btn><Abs x={500} y={34} w={22} h={22} className="tt-btn ghost"><MoreHorizontal size={12} aria-hidden="true" /></Abs></>} />
        {f >= 2 && f < 5 && (
          <Abs x={372} y={212} w={172} className="tt-menu">
            <span>Schüler:innen ändern …</span><span>Bearbeiten</span><span className={f >= 3 ? "on" : ""}>Nicht mehr anbieten …</span>
          </Abs>
        )}
        {f >= 5 && <Toast x={150} y={272} w={260}>Nicht mehr freiwillig</Toast>}
      </ClassPage>
    </Win>
  ),
};

// ---------------------------------------------------------------------------
// Sicht der Kinder: neue Übung unter „Zum Üben“

export const kidFree: Scene = {
  frames: [still(1100), still(900), still(2600)],
  render: (f) => (
    <>
      <Abs x={30} y={90} w={190} className="tt-m tt-b">Lehrkraft</Abs>
      <Abs x={30} y={108} w={190} h={62} className="tt-card on"><b className="tt-h2">Für 5a freiwillig</b><span className="tt-m">Kapitel 1 · Natürliche Zahlen und Größen</span></Abs>
      <Abs x={30} y={186} w={190} className="tt-m">Die Schüler:innen sehen es sofort unter „Als Nächstes“, ohne Termin und ohne Pflicht.</Abs>
      <Abs x={260} y={10} w={270} h={300} className="tt-kidscr">
        <Abs x={0} y={0} w={270} h={34} style={{ background: "var(--surface)", borderBottom: "1px solid var(--line)", padding: "9px 14px", fontWeight: 800 }}>Hallo Emil!</Abs>
        <Abs x={14} y={44} className="tt-h2 tt-row">Hausaufgaben</Abs>
        <KidCard y={66} kicker="HAUSAUFGABE" title="Zahlen runden" tag={<Tag tone="kids">bis Sa</Tag>} />
        <Abs x={14} y={136} className="tt-h2">Als Nächstes</Abs>
        {f >= 1 && <KidCard y={156} kicker="KAPITEL · 5A" title="Natürliche Zahlen und Größen" tag={<Tag tone="free">Als Nächstes: Runden</Tag>} on />}
        <KidCard y={f >= 1 ? 226 : 156} kicker="ÜBUNGSPLAN · 5A" title="Zahlen im Kopf" tag={<Tag>Als Nächstes: Zahlenstrahl</Tag>} />
      </Abs>
    </>
  ),
};
function KidCard({ y, kicker, title, tag, on = false }: { y: number; kicker: string; title: string; tag: React.ReactNode; on?: boolean }) {
  return (
    <Abs x={14} y={y} w={242} h={62} className={"tt-card" + (on ? " on tt-slide" : "")} style={{ transition: "top .4s", gap: 2, padding: "6px 10px" }}>
      <span className="tt-m">{kicker}</span><b className="tt-h2">{title}</b><span>{tag}</span>
    </Abs>
  );
}
