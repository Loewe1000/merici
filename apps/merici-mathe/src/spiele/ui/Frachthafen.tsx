// Frachthafen (Regeln: ../frachthafen.ts). Container am Kai antippen: Der Kran hebt sie aufs Schiff. Antippen an Bord lädt
// wieder ab. Vor jeder Fahrt wählt man Küstenboot oder Sturmfrachter. „Ablegen“ fährt das Schiff auf die Hafenwaage: Passt das Gewicht, fährt es aus dem Hafen, sonst zeigt die
// Stellenwerttafel die eigene Rechnung Komma unter Komma.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { funken, wenigBewegung } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { Auftrag, Knopfleiste, Rueckmeldung, RundenKopf, useRunden, zufall, type Runden } from "./runden";
import { leseBest, merkeBest } from "./zufalls-bestwert";
import { FEHLER, RUNDEN, anBord, erzeugeFracht, fahrtPunkte, leer, tText, tafel, urteil, vergleich, wenigsteFahrten, type Fracht, type Ladung } from "../frachthafen";
import "./frachthafen.css";

const FARBEN = 6;

function Kiste({ t, farbe, onClick, disabled, label, klasse = "", id }: { t: number; farbe: number; onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void; disabled?: boolean; label: string; klasse?: string; id?: string }) {
  const inhalt = <><span className="fh-kiste-zahl">{tText(t)}</span><span className="fh-kiste-t">t</span></>;
  const k = `fh-kiste fh-f${farbe % FARBEN} ${klasse}`;
  return onClick
    ? <button type="button" data-kiste={id} className={k} onClick={onClick} disabled={disabled} aria-label={`${tText(t)} Tonnen ${label}`}>{inhalt}</button>
    : <span className={k + " fh-fest"}>{inhalt}</span>;
}

/** Wetter nach Schiff: das Küstenboot fährt bei ruhiger See, der Sturmfrachter in Sturm oder Nacht */
const WETTER = {
  klein: [{ key: "tag", name: "Sonnenfahrt" }, { key: "abend", name: "Abendfahrt" }],
  gross: [{ key: "sturm", name: "Sturmfahrt" }, { key: "nacht", name: "Nachtfahrt" }],
} as const;
type Wetter = (typeof WETTER)["klein" | "gross"][number];
interface Schiff { sauber: boolean; gross: boolean; punkte: number }

/** Himmel mit Kranschiene und der Flotte: je abgefahrenem Schiff eines am Horizont, mit Stern, wenn es beim ersten Wiegen passte */
function Himmel({ wetter, flotte }: { wetter: string; flotte: Schiff[] }) {
  const dunkel = wetter === "nacht";
  return (
    <>
      <svg className="fh-himmel" viewBox="0 0 600 90" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
        {dunkel ? (
          <g><path d="M548 14a18 18 0 1 0 22 28 22 22 0 0 1-22-28z" fill="#f4f0d0" />{[[60, 40], [130, 62], [220, 34], [300, 58], [390, 30], [470, 66], [510, 36]].map(([x, y]) => <circle key={x} className="fh-stern" cx={x} cy={y} r="2.2" fill="#fff" />)}</g>
        ) : wetter === "sturm" ? (
          <g fill="#5f6b7a"><ellipse cx="120" cy="40" rx="70" ry="22" /><ellipse cx="170" cy="30" rx="48" ry="22" /><ellipse cx="450" cy="44" rx="80" ry="24" /><ellipse cx="420" cy="30" rx="44" ry="20" /><path className="fh-blitz" d="M440 52l-14 22h10l-8 16 26-26h-11l9-12z" fill="#ffe66d" /></g>
        ) : (
          <circle cx="560" cy={wetter === "abend" ? 56 : 34} r="18" fill={wetter === "abend" ? "#ff7a3d" : "#ffd34d"} />
        )}
        <path d="M0 8h600" stroke="#c2571a" strokeWidth="9" />
        <path className="fh-moewe" d="M350 40q8-10 16 0q8-10 16 0" fill="none" stroke={dunkel ? "#aab" : "#fff"} strokeWidth="3.5" strokeLinecap="round" />
      </svg>
      {wetter === "sturm" && <div className="fh-regen" aria-hidden="true" />}
      <div className="fh-flotte" role="img" aria-label={`${flotte.length} Schiffe sind schon auf See`}>
        {flotte.map(({ sauber, gross }, i) => (
          <svg key={i} viewBox="0 0 60 36" className={"fh-fern" + (gross ? " fh-fern-gross" : "")}>
            <path d="M2 22h56l-10 12H12z" fill="#b23a3a" /><rect x="14" y="13" width="12" height="9" fill="#2459b8" /><rect x="28" y="13" width="12" height="9" fill="#237a43" />
            {sauber && <path d="M47 1l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#ffd34d" stroke="#8a5a00" />}
          </svg>
        ))}
      </div>
    </>
  );
}

function Tafel({ werte, fracht }: { werte: number[]; fracht: Fracht }) {
  const t = tafel(werte, fracht.ziel);
  return (
    <div className="fh-tafel" role="group" aria-label="Deine Rechnung">
      <p className="fh-tafel-titel">An Bord</p>
      {t.zeilen.map((z, i) => <p key={i}><span className="fh-plus">{i > 0 ? "+" : ""}</span>{z.text}<span className="fh-null">{z.nullen}</span></p>)}
      <p className="fh-summe"><span className="fh-plus">=</span>{t.summe}</p>
      <p className="fh-soll"><span className="fh-plus">Soll</span>{t.ziel}</p>
    </div>
  );
}

interface HafenProps { f: Fracht; gross: boolean; r: Runden; wetter: Wetter; punkte: number; rekord: number | null; flotte: Schiff[]; abgefahren: (s: Schiff) => void }

function Hafen({ f, gross, r, wetter, punkte, rekord, flotte, abgefahren }: HafenProps) {
  const [l, setL] = useState<Ladung>(leer);
  const [fahrten, setFahrten] = useState(0);
  const [bestweg] = useState(() => wenigsteFahrten(f));
  /** "faehrt": richtig, das Schiff legt ab; "schwer"/"leicht": gewogen und falsch */
  const [lage, setLage] = useState<"" | "faehrt" | "schwer" | "leicht">("");
  const [tafelWerte, setTafelWerte] = useState<number[] | null>(null);
  const uhr = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (uhr.current) clearTimeout(uhr.current); }, []);
  const see = useRef<HTMLDivElement>(null);
  const hafen = useRef<HTMLDivElement>(null);
  const haken = useRef<HTMLDivElement>(null);
  /** Container, den der Kran gerade holt: wohin (data-kiste) und von wo */
  const flug = useRef<{ id: string; von: DOMRect } | null>(null);
  const gewogen = useRef(false);
  const richtig = useRef(r.richtig);
  richtig.current = r.richtig;
  const sperre = r.wartet || r.vorbei || lage === "faehrt";

  // Der Kranhaken fährt zum Container, hebt ihn an und setzt ihn ab (eine Kopie fliegt, die echte Kiste wartet unsichtbar)
  useLayoutEffect(() => {
    const fl = flug.current;
    flug.current = null;
    const h = hafen.current;
    if (!fl || !h || wenigBewegung()) return;
    const ziel = h.querySelector<HTMLElement>(`[data-kiste="${fl.id}"]`);
    if (!ziel) return;
    const rahmen = h.getBoundingClientRect(), nach = ziel.getBoundingClientRect();
    const x = nach.left - rahmen.left, y = nach.top - rahmen.top, vx = fl.von.left - rahmen.left, vy = fl.von.top - rahmen.top;
    const hoch = Math.max(20, Math.min(y, vy) - 80);
    const kopie = ziel.cloneNode(true) as HTMLElement;
    kopie.removeAttribute("data-kiste");
    kopie.setAttribute("aria-hidden", "true");
    Object.assign(kopie.style, { position: "absolute", left: `${x}px`, top: `${y}px`, width: `${nach.width}px`, height: `${nach.height}px`, margin: "0", zIndex: "6", pointerEvents: "none" });
    h.appendChild(kopie);
    ziel.style.visibility = "hidden";
    const zeit = { duration: 750, easing: "ease-in-out" };
    const weg = [[vx, vy], [vx, hoch], [x, hoch], [x, y]];
    const lauf = kopie.animate(weg.map(([a, b]) => ({ transform: `translate(${a - x}px, ${b - y}px)` })), zeit);
    haken.current?.animate(weg.map(([a, b]) => ({ transform: `translateX(${a + nach.width / 2}px)`, height: `${b}px`, opacity: 1 })), zeit);
    const fertig = () => { kopie.remove(); ziel.style.visibility = ""; };
    lauf.onfinish = fertig;
    return () => { lauf.cancel(); fertig(); };
  }, [l]);

  const hole = (id: string, neu: Ladung, knopf: HTMLElement) => {
    if (sperre) return;
    flug.current = { id, von: knopf.getBoundingClientRect() };
    setFahrten((n) => n + 1);
    aendere(neu);
  };
  const aendere = (neu: Ladung) => {
    if (sperre) return;
    klang("plopp");
    setL(neu); setLage(""); setTafelWerte(null);
  };
  const umschalten = (liste: number[], i: number) => (liste.includes(i) ? liste.filter((x) => x !== i) : [...liste, i]);
  const ablegen = () => {
    if (sperre) return;
    const werte = anBord(f, l);
    if (!werte.length) { r.info("Das Schiff ist leer. Lade zuerst Container."); return; }
    if (f.art === "umladen" && !l.ab.length && !l.dazu.length) { r.info("Lade zuerst um. Tippe einen Container an."); return; }
    setTafelWerte(werte);
    const erstes = !gewogen.current;
    gewogen.current = true;
    const v = vergleich(f, l);
    if (v !== 0) { setLage(v > 0 ? "schwer" : "leicht"); r.falsch(urteil(f, l)); return; }
    setLage("faehrt");
    const kran = erstes && fahrten <= bestweg;
    const p = fahrtPunkte(gross, erstes, kran);
    const lob = `${urteil(f, l)} ${p} Punkte${kran ? ", mit Kran-Bonus" : ""}!`;
    abgefahren({ sauber: erstes, gross, punkte: p });
    r.gut(lob);
    klang("fanfare");
    if (see.current) funken(see.current, { anzahl: 20, weite: 150 });
    uhr.current = setTimeout(() => richtig.current(lob), 2200);
  };

  const bordAnzahl = anBord(f, l).length + f.links.length;
  return (
    <div className="fh-brett">
      <Auftrag kennzahl={<>{wetter.name} · Kran <strong>{fahrten}</strong> · Bonus bis {bestweg} · Punkte <strong>{punkte}</strong>{rekord !== null && <> · Rekord {Math.max(rekord, punkte)}</>}</>}
        angaben={f.art === "umladen" ? "Tippe an Bord zum Abladen und am Kai zum Laden." : "Tippe am Kai zum Laden. An Bord tippst du zum Abladen."}>
        {f.art === "laden" && <>Lade genau <strong className="fh-ziel">{tText(f.ziel)} t</strong> auf das Schiff.</>}
        {f.art === "gleich" && <>Lade rechts genau so schwer wie links, dann liegt das Schiff gerade.</>}
        {f.art === "umladen" && <>Lade um, bis genau <strong className="fh-ziel">{tText(f.ziel)} t</strong> an Bord sind.</>}
      </Auftrag>
      <Rueckmeldung r={r} />

      <div className="fh-flaeche">
        <div className={"fh-hafen fh-w-" + wetter.key} ref={hafen}>
          <div className="fh-haken" ref={haken} aria-hidden="true" />
          <div className={"fh-see" + (lage ? " fh-" + lage : "")} ref={see}>
            <Himmel wetter={wetter.key} flotte={flotte} />
            <div className="fh-schiff" style={{ ["--tief" as string]: `${Math.min(12, bordAnzahl * 2)}px` }}>
              <div className={"fh-deck" + (f.art === "gleich" ? " fh-zwei" : "")}>
                {f.art === "gleich" && (
                  <div className="fh-raum" role="group" aria-label="Ladung links">
                    {f.links.map((t, i) => <Kiste key={i} t={t} farbe={i + 3} label="links" />)}
                  </div>
                )}
                <div className="fh-raum" role="group" aria-label={f.art === "gleich" ? "Ladung rechts" : "An Bord"}>
                  {f.bord.map((t, i) => (l.ab.includes(i) ? null : <Kiste key={"b" + i} id={"b" + i} t={t} farbe={i + 3} label="abladen" disabled={sperre} onClick={(e) => hole("b" + i, { ...l, ab: [...l.ab, i] }, e.currentTarget)} />))}
                  {l.dazu.map((i) => <Kiste key={"k" + i} id={"k" + i} t={f.kai[i]} farbe={i} label="abladen" disabled={sperre} onClick={(e) => hole("k" + i, { ...l, dazu: umschalten(l.dazu, i) }, e.currentTarget)} />)}
                  {anBord(f, l).length === 0 && <span className="fh-hier">hier laden</span>}
                </div>
              </div>
              <svg className="fh-rumpf" viewBox="0 0 600 70" preserveAspectRatio="none" aria-hidden="true">
                <path d="M0 6h600l-46 58H52z" fill="#b23a3a" />
                <path d="M0 6h600l-9 12H10z" fill="#f4f0e6" />
                <g fill="#fbe9a6"><circle cx="150" cy="38" r="7" /><circle cx="230" cy="38" r="7" /><circle cx="310" cy="38" r="7" /><circle cx="390" cy="38" r="7" /><circle cx="470" cy="38" r="7" /></g>
              </svg>
            </div>
            <div className="fh-wasser" aria-hidden="true" />
          </div>

          <div className="fh-kai" role="group" aria-label="Container am Kai">
            {f.bord.map((t, i) => (l.ab.includes(i) ? <Kiste key={"b" + i} id={"b" + i} klasse="fh-von-bord" t={t} farbe={i + 3} label="wieder laden" disabled={sperre} onClick={(e) => hole("b" + i, { ...l, ab: l.ab.filter((x) => x !== i) }, e.currentTarget)} /> : null))}
            {f.kai.map((t, i) => (l.dazu.includes(i)
              ? <span key={i} className="fh-luecke" aria-hidden="true" />
              : <Kiste key={i} id={"k" + i} t={t} farbe={i} label="laden" disabled={sperre} onClick={(e) => hole("k" + i, { ...l, dazu: umschalten(l.dazu, i) }, e.currentTarget)} />))}
          </div>
        </div>
        {tafelWerte && <Tafel werte={tafelWerte} fracht={f} />}
      </div>

      <Knopfleiste>
        <button type="button" className="button" disabled={sperre || (!l.ab.length && !l.dazu.length)} onClick={() => aendere(leer())}>Alles zurück</button>
        <button type="button" className="button primary" disabled={sperre} onClick={ablegen}>Ablegen</button>
      </Knopfleiste>
    </div>
  );
}

function Angebot({ f, gross, onClick, disabled }: { f: Fracht; gross: boolean; onClick: () => void; disabled: boolean }) {
  const kisten = gross ? [0, 1, 2] : [0, 1];
  return (
    <button type="button" className={"fh-angebot " + (gross ? "fh-angebot-gross" : "fh-angebot-klein")} onClick={onClick} disabled={disabled}>
      <svg viewBox="0 0 160 70" aria-hidden="true">
        {kisten.map((i) => <rect key={i} x={(gross ? 41 : 54) + i * 27} y="18" width="24" height="20" rx="2" fill={["#2f6fd6", "#e0701b", "#2f9e57"][i]} />)}
        <path d={gross ? "M14 38h132l-16 22H30z" : "M36 38h88l-14 20H50z"} fill="#b23a3a" />
        <path d={gross ? "M0 56q10-12 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0v14H0z" : "M0 58q10-5 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0v12H0z"} fill="#1684c4" />
      </svg>
      <span className="fh-angebot-name">{gross ? "Sturmfrachter" : "Küstenboot"}</span>
      <span className="fh-angebot-ziel">{f.art === "gleich" ? `Gegengewicht zu ${f.links.map(tText).join(" t und ")} t` : `Ziel ${tText(f.ziel)} t`}</span>
      <span className="fh-angebot-punkte">{fahrtPunkte(gross, true, false)} Punkte</span>
      <span>{gross ? "Schwerer. Wiegst du falsch, gibt es nur 100." : "Leichter und sicherer."}</span>
    </button>
  );
}

export function Frachthafen({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: RUNDEN[stufe], fehler: FEHLER[stufe], onFertig, pause: 900 });
  const [angebote] = useState(() => {
    const rnd = zufall();
    return Array.from({ length: RUNDEN[stufe] }, (_, i) => [false, true].map((gross) => erzeugeFracht(rnd, stufe, i, gross)));
  });
  /** je Runde: welches Schiff (noch keins: Auswahl zeigen) */
  const [wahl, setWahl] = useState<boolean[]>([]);
  const [flotte, setFlotte] = useState<Schiff[]>([]);
  const [rekord] = useState(() => leseBest(`domino-dezimal.${stufe}`));
  const punkte = flotte.reduce((s, x) => s + x.punkte, 0);
  useEffect(() => { if (punkte) merkeBest(`domino-dezimal.${stufe}`, punkte); }, [punkte, stufe]);
  const i = Math.min(r.runde, RUNDEN[stufe] - 1);
  const gross = wahl[i];
  return (
    <div className="fh-spiel">
      <RundenKopf r={r} />
      {gross === undefined ? (
        <div className="fh-brett">
          <Auftrag kennzahl={<>Punkte <strong>{punkte}</strong>{rekord !== null && <> · Rekord {Math.max(rekord, punkte)}</>}</>}
            angaben="Kran-Bonus: 50 Punkte, wenn du mit möglichst wenigen Fahrten beim ersten Wiegen triffst.">
            Welches Schiff belädst du?
          </Auftrag>
          <div className="fh-angebote">
            {[false, true].map((g) => <Angebot key={String(g)} f={angebote[i][+g]} gross={g} disabled={r.vorbei} onClick={() => { klang("plopp"); setWahl((w) => { const n = [...w]; n[i] = g; return n; }); }} />)}
          </div>
        </div>
      ) : (
        <Hafen key={i} f={angebote[i][+gross]} gross={gross} r={r} wetter={WETTER[gross ? "gross" : "klein"][i % 2]} punkte={punkte} rekord={rekord} flotte={flotte} abgefahren={(s) => setFlotte((x) => [...x, s])} />
      )}
    </div>
  );
}

export function FrachthafenVorschau() {
  return (
    <svg className="spiel-vorschau" viewBox="0 0 330 110" role="img" aria-label="Vorschau: ein Schiff mit Containern">
      <rect width="330" height="110" rx="14" fill="#bfe3f6" />
      {([["3,4", "#2f6fd6", 100], ["1,25", "#e0701b", 162], ["0,8", "#2f9e57", 224]] as const).map(([t, f, x]) => (
        <g key={t}><rect x={x} y="34" width="58" height="34" rx="4" fill={f} /><text x={x + 29} y="56" textAnchor="middle" fontSize="15" fontWeight="700" fill="#fff">{t}</text></g>
      ))}
      <path d="M62 68h250l-26 30H90z" fill="#b23a3a" />
      <path d="M36 110V14h60M70 14v26" fill="none" stroke="#c2571a" strokeWidth="6" />
      <path d="M0 92q20-10 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0V110H0z" fill="#1684c4" />
    </svg>
  );
}
