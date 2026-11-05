// Szenen: Lob (Reiter „Lob“, Stapel-Dialog „Lob schicken“, Lob-Vorlagen) und Schulüberblick der Verwaltung.
import { Award, Check, Circle, Eye, EyeOff, Heart, Plus, RotateCcw, Send, SkipForward, SlidersHorizontal } from "lucide-react";
import { Abs, fr, type Scene } from "@schule/kern/src/ui/tour/teacher/stage";
import { AVATAR_POS, Box, Btn, Crumb, Dlg, Tag, Win } from "@schule/kern/src/ui/tour/teacher/mini";
import { CLASS_TAB_POS, ClassPage, Uebersicht } from "./scenes-assign";
import { profil } from "@schule/kern/src/shared/profil";

// ---------------------------------------------------------------------------
// Von „Jetzt wichtig“ zum Dialog

const LOB_BTN: [number, number] = [310, 270];
export const praiseFromNow: Scene = {
  frames: [fr(900, 330, 290), fr(1200, 300, 266), fr(900, ...LOB_BTN), fr(700, ...LOB_BTN, true), fr(2600, ...LOB_BTN)],
  render: (f) => (
    <>
      <Win nav="Klassen"><Uebersicht hot={f >= 1 && f < 4 ? 3 : -1} /></Win>
      {f >= 4 && <BatchDialog />}
    </>
  ),
};

// ---------------------------------------------------------------------------
// Dialog „Lob schicken“ (Stapel)

const BATCH_KIDS: [string, string][] = [["Emil S.", "2 Anlässe"], ["Mats B.", "1 Anlass"], ["Ida R.", "1 Anlass"], ["Ben A.", "kein neuer Anlass"]];
function BatchDialog({ cur = 0, sent = 0, text = "Bei 2 Übungen bist du jetzt sicher, super!", sentence = false }: { cur?: number; sent?: number; text?: string; sentence?: boolean }) {
  const [name] = BATCH_KIDS[cur];
  return (
    <Dlg x={30} y={40} w={500} h={262} title="Lob schicken" sub="8 mit neuem Anlass · 1 ohne Anlass · 1 diese Woche schon gelobt">
      <Abs x={14} y={44} w={140} className="tt-m" style={{ fontSize: 9, whiteSpace: "nowrap" }}>Mit Anlass zuerst</Abs>
      {BATCH_KIDS.map(([n, m], i) => (
        <Abs key={n} x={14} y={62 + i * 32} w={140} h={28} className="tt-opt" style={{ flexDirection: "row", alignItems: "center", gap: 4, padding: "0 7px", borderColor: i === cur ? "var(--accent)" : undefined, background: i === cur ? "var(--accent-soft)" : undefined, opacity: i < sent ? 0.55 : 1 }}>
          <span style={{ flex: 1 }}><b className="tt-h2">{n}</b><br /><span className="tt-m" style={{ fontSize: 8.5 }}>{m}</span></span>
          {i < sent && <Check size={11} aria-hidden="true" />}
        </Abs>
      ))}
      <Abs x={166} y={44} className="tt-h2" style={{ fontSize: 13 }}>{name}</Abs>
      <Abs x={166} y={64} className="tt-m tt-b">Im Lob erwähnen</Abs>
      <Abs x={166} y={80} className="tt-row"><Box on /> Zahlen runden</Abs>
      <Abs x={166} y={98} className="tt-row"><Box on /> Zahlen in die Stellenwerttafel eintragen</Abs>
      <Abs x={166} y={122} w={316} h={52} className={"tt-card" + (sentence ? " on" : "")} style={{ padding: 7, boxShadow: "none" }}><span>{text}</span></Abs>
      <Abs x={166} y={178} className="tt-row" style={{ gap: 4 }}><span className="tt-chip" style={{ height: 18, fontSize: 9 }}>Anderer Satz</span><span className="tt-chip" style={{ height: 18, fontSize: 9 }}>Toll drangeblieben!</span></Abs>
      <Btn x={166} y={218} w={110} h={26} ghost><SkipForward size={10} aria-hidden="true" /> Ohne Lob weiter</Btn>
      <Btn x={282} y={218} w={200} h={26} primary><Send size={10} aria-hidden="true" /> Schicken und weiter</Btn>
    </Dlg>
  );
}
export const praiseBatch: Scene = {
  frames: [fr(900, 330, 290), fr(1400, 250, 111), fr(1200, 300, 138), fr(1300, 374, 231), fr(700, 374, 231, true), fr(1500, 374, 231), fr(2400, 374, 231)],
  render: (f) => (
    <Win nav="Klassen">
      <Uebersicht />
      <BatchDialog cur={f >= 5 ? 1 : 0} sent={f >= 5 ? 1 : 0} sentence={f === 2} text={f >= 5 ? "Mats, bei „Zahlen runden“ sieht man, dass sich das Üben lohnt." : "Bei 2 Übungen bist du jetzt sicher, super!"} />
    </Win>
  ),
};

// ---------------------------------------------------------------------------
// Lob-Vorlagen

const GROUNDS: [string, string, string[]][] = [
  ["Übungen jetzt sicher", "Seit Montag der letzten Woche sicher geworden", ["{anzahl} Übungen kannst du jetzt sicher, stark!", "Bei {übungen} bist du jetzt sicher, super!"]],
  ["Deutlich besser geworden", "In einer Übung auf derselben Stufe deutlich öfter ohne Lösungsweg gelöst", ["Bei {übungen} bist du deutlich besser geworden, stark!"]],
  ["An vielen Tagen geübt", "In den letzten 7 Tagen an mindestens 3 Tagen geübt", ["An {tage} Tagen diese Woche drangeblieben. Das zahlt sich aus."]],
];
export const praiseTemplates: Scene = {
  frames: [fr(900, 330, 290), fr(900, 318, 138), fr(700, 318, 138, true), fr(1400, 300, 150), fr(1000, 440, 190), fr(700, 440, 190, true), fr(2600, 300, 150)],
  render: (f) => (
    <Win nav="Klassen">
      <ClassPage tab="lob">
        <Btn x={380} y={134} w={70} h={22} ghost on={f === 2}>Vorlagen …</Btn>
        <Btn x={454} y={134} w={90} h={22} primary><Award size={10} aria-hidden="true" /> Lob schicken …</Btn>
      </ClassPage>
      {f >= 2 && (
        <Dlg x={50} y={36} w={460} h={270} title="Lob-Vorlagen" sub="Deine Sätze für das Lob (nur du siehst sie)">
          <Abs x={14} y={42} w={430} className="tt-m" style={{ fontSize: 9, whiteSpace: "nowrap" }}>Mehrere Sätze je Grund wechseln sich ab. Der Satz bleibt änderbar.</Abs>
          {GROUNDS.slice(0, 2).map(([g, hint, lines], gi) => (
            <Abs key={g} x={14} y={gi === 0 ? 58 : 142} w={430} h={gi === 0 ? 80 : 58} className="tt-card" style={{ padding: "5px 8px", gap: 3, boxShadow: "none" }}>
              <span className="tt-row"><b className="tt-h2">{g}</b><span className="tt-m" style={{ fontSize: 8.5 }}>· Startwerte</span></span>
              <span className="tt-m" style={{ fontSize: 8.5 }}>{hint}</span>
              {lines.map((l) => <span key={l} className="tt-card" style={{ padding: "2px 6px", fontSize: 9.5, boxShadow: "none", borderRadius: 6 }}>{l}</span>)}
            </Abs>
          ))}
          <Abs x={14} y={206} className="tt-row" style={{ gap: 4 }}><span className="tt-btn" style={{ width: 92, height: 18 }}><Plus size={9} aria-hidden="true" /> Satz hinzufügen</span>{["{name}", "{anzahl}", "{übungen}"].map((p, i) => <span key={p} className={"tt-chip" + (f >= 5 && i === 2 ? " on" : "")} style={{ height: 18, fontSize: 9 }}>{p}</span>)}<span className="tt-m" style={{ fontSize: 9 }}><RotateCcw size={9} aria-hidden="true" /> Startwerte</span></Abs>
          <Btn x={296} y={232} w={70} h={24}>Abbrechen</Btn>
          <Btn x={372} y={232} w={72} h={24} primary>Speichern</Btn>
        </Dlg>
      )}
    </Win>
  ),
};

// ---------------------------------------------------------------------------
// Reiter „Lob“ der Klasse

const SENT: { day: string; name: string; reason: string; msg?: string; st: "thanked" | "opened" | "new" }[] = [
  { day: "Heute", name: "Emil S.", reason: "Übungen jetzt sicher", msg: "Bei 2 Übungen bist du jetzt sicher, super!", st: "new" },
  { day: "Gestern", name: "Mats B.", reason: "An vielen Tagen geübt", st: "thanked" },
  { day: "Gestern", name: "Ida R.", reason: "persönlicher Satz", st: "opened" },
];
export const praiseTab: Scene = {
  frames: [fr(900, 330, 290), fr(900, ...CLASS_TAB_POS.lob), fr(700, ...CLASS_TAB_POS.lob, true), fr(1500, 330, 250), fr(900, 318, 160), fr(700, 318, 160, true), fr(2600, 330, 250)],
  render: (f) => {
    const only = f >= 5;
    return (
      <Win nav="Klassen">
        {f < 2 ? <Uebersicht /> : (
          <ClassPage tab="lob">
            <Btn x={380} y={134} w={70} h={22} ghost>Vorlagen …</Btn>
            <Btn x={454} y={134} w={90} h={22} primary><Award size={10} aria-hidden="true" /> Lob schicken …</Btn>
            <Abs x={16} y={162} className="tt-row" style={{ gap: 5 }}>{["Alle", "Diese Woche", "Noch nicht geöffnet"].map((c, i) => <span key={c} className={"tt-chip" + ((only ? 2 : 0) === i ? " on" : "")} style={{ height: 20 }}>{c}</span>)}</Abs>
            <Abs x={440} y={162} w={104} h={20} className="tt-chip" style={{ justifyContent: "center", padding: 0 }}>Alle Schüler:innen ▾</Abs>
            {SENT.filter((r) => !only || r.st === "new").map((r, i) => (
              <Abs key={r.name} x={16} y={190 + i * 40} w={528} h={36} className="tt-card tt-in" style={{ flexDirection: "row", alignItems: "center", gap: 8, padding: "0 10px", boxShadow: "none" }}>
                <span style={{ width: 50 }}><b className="tt-h2">{r.name}</b><br /><span className="tt-m" style={{ fontSize: 8.5 }}>{r.day}</span></span>
                <span style={{ flex: 1, minWidth: 0, fontSize: 10 }}>{r.reason}{r.msg && <><br /><span className="tt-m" style={{ fontSize: 8.5 }}>„{r.msg}“</span></>}</span>
                <span className="tt-row" style={{ gap: 3, fontSize: 9.5, color: r.st === "thanked" ? "var(--good-strong)" : "var(--muted)", fontWeight: 700 }}>
                  {r.st === "thanked" ? <><Heart size={10} aria-hidden="true" /> hat sich gefreut</> : r.st === "opened" ? <><Check size={10} aria-hidden="true" /> geöffnet</> : <><Circle size={10} aria-hidden="true" /> noch nicht geöffnet</>}
                </span>
                <span className="tt-m" style={{ fontSize: 9, textDecoration: "underline" }}>Zurückziehen</span>
              </Abs>
            ))}
          </ClassPage>
        )}
      </Win>
    );
  },
};

// ---------------------------------------------------------------------------
// Schulüberblick (Verwaltung, nur Admins)

function SchoolFrame({ children, hide = [] }: { children?: React.ReactNode; hide?: readonly string[] }) {
  void hide;
  return (
    <Win nav={null} menu>
      <Crumb items={["Verwaltung", "Schulüberblick"]} />
      <Abs x={16} y={58} className="tt-h1">Schulüberblick</Abs>
      <Abs x={392} y={56} w={152} h={22} className="tt-chip" style={{ justifyContent: "center", padding: 0 }}><SlidersHorizontal size={10} aria-hidden="true" /> Ansicht anpassen …</Abs>
      {children}
    </Win>
  );
}
const TILES_W: [string, string, string][] = [[`Aufgaben ${profil.gerechnet}`, "8.420", "↑ Vorwoche 7.900"], ["Runden", "1.310", "Vorwoche 1.420"], ["Aktive Kinder", "212", "von 260"], ["Übungen neu sicher", "96", "Vorwoche 71"]];
export const schoolWeek: Scene = {
  frames: [fr(900, 330, 290), fr(1200, 150, 140), fr(1500, 330, 262), fr(2600, 330, 262)],
  render: (f) => (
    <SchoolFrame>
      <Abs x={16} y={90} w={528} h={86} className="tt-card" />
      <Abs x={26} y={95} className="tt-h2">Diese Woche</Abs>
      {TILES_W.map(([l, v, b], i) => (
        <Abs key={l} x={26 + i * 130} y={112} w={122} h={56} className="tt-card" style={{ padding: "4px 8px", gap: 1, boxShadow: "none", background: f === 1 && i === 0 ? "var(--accent-soft)" : undefined }}>
          <span className="tt-m" style={{ fontSize: 9 }}>{l}</span><b style={{ fontSize: 17 }}>{v}</b><span className="tt-m" style={{ fontSize: 8.5 }}>{b}</span>
        </Abs>
      ))}
      <Abs x={16} y={184} w={528} h={126} className="tt-card" />
      <Abs x={26} y={189} className="tt-h2">Verlauf im Schuljahr</Abs>
      <Abs x={26} y={208} w={508} h={60} className="tt-row" style={{ alignItems: "flex-end", gap: 3 }}>
        {[10, 22, 30, 36, 40, 34, 42, 0, 0, 38, 44, 40, 46, 48, 52, 44, 50, 54, 46].map((h, i) => <i key={i} style={{ flex: 1, height: f >= 2 ? Math.max(h, 2) : 2, borderRadius: 2, background: h ? "var(--accent)" : "var(--surface-2)", transition: "height .7s ease" }} />)}
      </Abs>
      <Abs x={26} y={274} className="tt-m" style={{ fontSize: 9 }}>Wann wird geübt?</Abs>
      <Abs x={26} y={288} w={508} h={8} className="tt-row" style={{ gap: 1, borderRadius: 4, overflow: "hidden" }}>
        {[["var(--lv-mid)", 12], ["var(--accent)", 30], ["var(--lv-high)", 8], ["var(--accent-2)", 38], ["var(--line-strong)", 12]].map(([c, w], i) => <i key={i} style={{ flex: Number(w), height: 8, background: String(c) }} />)}
      </Abs>
    </SchoolFrame>
  ),
};
const CLASS_ROWS: [string, string, string, string, string][] = [["5a", "Frau Beispiel", "10", "8 von 10", "3"], ["5b", "Herr Muster", "24", "17 von 24", "1"], ["6c", "Frau Test", "27", "ruhig", "0"]];
export const schoolClasses: Scene = {
  frames: [fr(900, 330, 290), fr(1400, 300, 150), fr(1600, 150, 262), fr(2600, 330, 290)],
  render: (f) => (
    <SchoolFrame>
      <Abs x={16} y={90} w={528} h={96} className="tt-card" style={{ background: f === 1 ? "var(--accent-soft)" : undefined }} />
      <Abs x={26} y={95} className="tt-h2">Klassen</Abs>
      <Abs x={26} y={112} w={508} className="tt-row tt-m tt-b" style={{ fontSize: 8.5, gap: 6 }}><span style={{ width: 40 }}>Klasse</span><span style={{ width: 90 }}>Lehrkraft</span><span style={{ width: 50 }}>Kinder</span><span style={{ width: 90 }}>Aktiv diese Woche</span><span>Offene Hausaufgaben</span></Abs>
      {CLASS_ROWS.map(([c, t, n, a, h], i) => (
        <Abs key={c} x={26} y={128 + i * 18} w={508} className="tt-row" style={{ gap: 6, fontSize: 10, borderTop: "1px solid var(--line)", paddingTop: 2 }}>
          <b style={{ width: 40 }}>{c}</b><span style={{ width: 90 }}>{t}</span><span style={{ width: 50 }}>{n}</span><span style={{ width: 90 }}>{a === "ruhig" ? <Tag>ruhig</Tag> : a}</span><span>{h}</span>
        </Abs>
      ))}
      <Abs x={16} y={192} w={528} h={120} className="tt-card" style={{ background: f === 2 ? "var(--accent-soft)" : undefined }} />
      <Abs x={26} y={197} className="tt-h2">Übungen</Abs>
      <Abs x={26} y={214} className="tt-m tt-b" style={{ fontSize: 9 }}>Meistgeübt</Abs>
      <Abs x={290} y={214} className="tt-m tt-b" style={{ fontSize: 9 }}>Vielleicht hakelig</Abs>
      {["Zahlen runden", "Kopfrechnen: Addieren", "Bruchteile bestimmen"].map((t, i) => <Abs key={t} x={26} y={230 + i * 20} w={240} className="tt-row" style={{ gap: 6, fontSize: 10 }}><b>{i + 1}.</b><span style={{ flex: 1 }}>{t}</span><span className="tt-m">{[1840, 1520, 1190][i].toLocaleString("de-DE")}</span></Abs>)}
      {["Säulendiagramme lesen", "Textaufgaben Prozent"].map((t, i) => <Abs key={t} x={290} y={230 + i * 20} w={244} className="tt-row" style={{ gap: 6, fontSize: 10 }}><span style={{ flex: 1 }}>{t}</span><span className="tt-m">nur ein Hinweis</span></Abs>)}
    </SchoolFrame>
  ),
};
export const schoolView: Scene = {
  frames: [fr(900, 330, 290), fr(900, 468, 67), fr(700, 468, 67, true), fr(1500, 440, 130), fr(700, 528, 154), fr(700, 528, 154, true), fr(2600, 528, 154)],
  render: (f) => (
    <SchoolFrame>
      <Abs x={16} y={90} w={528} h={44} className="tt-card"><b className="tt-h2">Diese Woche</b></Abs>
      <Abs x={520} y={146} w={16} h={16} className="tt-row" style={{ color: "var(--muted)" }}>{f >= 5 ? <EyeOff size={12} aria-hidden="true" /> : <Eye size={12} aria-hidden="true" />}</Abs>
      {f >= 2 && f < 5 && (
        <Abs x={392} y={80} w={152} className="tt-menu tt-in">
          {["Diese Woche", "Verlauf im Schuljahr", "Klassen", "Übungen", "Seit Schuljahresbeginn"].map((t) => <span key={t}><Box on size={11} /> {t}</span>)}
        </Abs>
      )}
      <Abs x={16} y={140} w={528} h={90} className="tt-card" style={{ opacity: f >= 5 ? 0 : 1, transition: "opacity .4s" }}><b className="tt-h2">Seit Schuljahresbeginn (1.8.)</b><span className="tt-row" style={{ gap: 16, marginTop: 6 }}>{[["54.200", `Aufgaben ${profil.gerechnet}`], ["8.900", "Runden geübt"], ["236", "Kinder haben geübt"], ["412", "Lob-Karten verschickt"]].map(([v, l]) => <span key={l}><b style={{ fontSize: 15 }}>{v}</b><br /><span className="tt-m" style={{ fontSize: 9 }}>{l}</span></span>)}</span></Abs>
      {f >= 5 && <Abs x={16} y={150} w={528} className="tt-m tt-in" style={{ textAlign: "center" }}>„Seit Schuljahresbeginn“ ist ausgeblendet. Die Wahl gilt für dein Konto, auch am Beamer-Laptop.</Abs>}
    </SchoolFrame>
  ),
};
void AVATAR_POS;
