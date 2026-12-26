// Ein Level eines Simulations-Kurses in Schritten (kern/ablauf.ts): Neben dem Versuch steht nur, was gerade dran ist, darunter ein Hauptknopf und „Tipp“.
// Am Ende Rückmeldung, Verständnisfrage und weiter zum nächsten Level. Der Fortschritt geht über die Schnittstelle in fortschritt.ts.
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Check, Lightbulb, Plus, X } from "lucide-react";
import { useKursMelden, type MeldendePerson } from "@schule/kern/src/ui/useKursMelden";
import { UnitMath } from "@schule/luecken/src/ui/content/unitMath";
import { RichText } from "../../ui/content/richText";
import { SymbolMath } from "../../ui/content/symbolMath";
import { levelStart, messplanStimmt, pruefeLevel, type Eingabe, type KursKapitel, type KursLevel, type Pruefung } from "../kern/kurs";
import type { KursEintrag } from "../kurse";
import { folgeLevel, aktualisiere } from "./fortschritt";
import { fortschrittSpeicher } from "./speicher";
import { SIMS } from "../registry";
import type { Messtabelle, SimZustand } from "../kern/typen";
import { fehltNoch, messStand, misstErst, schritteVon, wartetAufMessung } from "../kern/ablauf";
import { SimPlayer, type LaborApi } from "../ui/SimPlayer";
import { Auswahl } from "./Auswahl";
import { Kapitelschluss } from "./Kapitelschluss";
import { levelAusEntwurf, levelEntwurf } from "./entwurf";
import { leseEntwurf } from "./serverSpeicher";
import { useEntwurf } from "./useEntwurf";
import { parseZahl } from "./zahl";
import "./kursui.css";

export function LevelAnsicht({ kurs, level, nummer: nr, vorschau = false, person }: { person: MeldendePerson; kurs: KursEintrag; kapitel: KursKapitel; level: KursLevel; /** Nummer im ganzen Kurs (über alle Kapitel gezählt) */ nummer?: number; /** Lehrkraft sieht das Level als Vorschau */ vorschau?: boolean }) {
  const def = SIMS[level.sim]!.def;
  const ziel = level.ziel;
  const speicher = fortschrittSpeicher();
  const { oeffne: melde, dialog } = useKursMelden(person);
  /** begonnenes Level von vorhin (nach dem Abmelden durch Inaktivität) */
  const [entwurf] = useState(() => levelAusEntwurf(def, level, leseEntwurf(level.id)));
  const [neustart, setNeustart] = useState(0);
  const [z, setZ] = useState<SimZustand>(() => entwurf?.zustand ?? levelStart(def, level));
  const [tab, setTab] = useState<Messtabelle>(entwurf?.tabelle ?? { zeilen: [] });
  /** auch Zeilen eines anderen Aufbaus, die gerade ausgeblendet sind */
  const alleZeilen = useRef<Messtabelle>(tab);
  const [tipps, setTipps] = useState(entwurf?.tipps ?? 0);
  const [pruefung, setPruefung] = useState<Pruefung | null>(null);
  const [text, setText] = useState(entwurf?.text ?? "");
  const [wahl, setWahl] = useState<number | null>(entwurf?.wahl ?? null);
  const [wahlFest, setWahlFest] = useState(entwurf?.wahlFest ?? false);
  const messplan = level.messplan;
  const [planWahl, setPlanWahl] = useState<(number | null)[]>(() => entwurf?.plan ?? messplan?.map(() => null) ?? []);
  const [planFest, setPlanFest] = useState(entwurf?.planFest ?? false);
  /** Wahl beim letzten Prüfen des Plans: nur sie wird markiert und erklärt, bis das Kind neu wählt */
  const [planGeprueft, setPlanGeprueft] = useState<(number | null)[] | null>(null);
  const schritte = useMemo(() => schritteVon(level), [level]);
  /** weitester Schritt, den Vorhersage und Messplan schon erlauben */
  const grenze = (wFest: boolean, pFest: boolean) => { const i = schritte.findIndex((s) => (s.art === "vermuten" && !wFest) || (s.art === "planen" && !pFest)); return i < 0 ? schritte.length - 1 : i; };
  const ersterVersuch = schritte.findIndex((s) => s.art === "tun");
  const [weit, setWeit] = useState(() => { const g = grenze(entwurf?.wahlFest ?? false, entwurf?.planFest ?? false); return Math.min(g, Math.max(entwurf?.schritt ?? 0, Math.min(g, ersterVersuch))); });
  const [nr0, setNr] = useState(weit);
  /** Hinweis über dem Hauptknopf: was noch fehlt, bevor es weitergeht */
  const [hinweis, setHinweis] = useState("");
  const [begruendung, setBegruendung] = useState<number | null>(entwurf?.begruendung ?? null);
  const [ursache, setUrsache] = useState<number | null>(entwurf?.ursache ?? null);
  /** Auswahl, die beim letzten Prüfen galt: nur dann wird sie als richtig oder falsch markiert */
  const [geprueft, setGeprueft] = useState<{ begruendung: number | null; ursache: number | null } | null>(null);
  const [verstanden, setVerstanden] = useState<number | null>(null);
  // „Noch nicht“ gilt für den geprüften Stand: verstellt das Kind danach etwas, verschwindet die alte Meldung
  const zBeimPruefen = useRef<SimZustand | null>(null);
  const tabBeimPruefen = useRef<Messtabelle | null>(null);
  useEffect(() => { if (pruefung && !pruefung.ok && ((zBeimPruefen.current && JSON.stringify(zBeimPruefen.current) !== JSON.stringify(z)) || (tabBeimPruefen.current && tabBeimPruefen.current !== tab))) setPruefung(null); }, [z, tab, pruefung]);
  const geschafft = pruefung?.ok === true;
  useEntwurf(level.id, () => (geschafft ? null : levelEntwurf(def, level, { zustand: z, tabelle: alleZeilen.current, text, wahl, wahlFest, begruendung, ursache, tipps, schritt: weit, ...(messplan ? { plan: planWahl, planFest } : {}) })));
  const werkzeuge = level.setup.werkzeuge ?? [];
  const folge = useMemo(() => folgeLevel(kurs.kapitel, level.id), [kurs, level.id]);
  const nummer = nr ?? kurs.kapitel.flatMap((k) => k.level).findIndex((l) => l.id === level.id) + 1;
  const schritt = schritte[nr0]!;
  const gehe = (i: number) => { setNr(i); setWeit((w) => Math.max(w, i)); setHinweis(""); setPruefung(null); };
  /** vor dem Versuch: zu sehen, aber noch nicht bedienbar */
  const gesperrtVorab = grenze(wahlFest, !messplan || planFest) < ersterVersuch;
  const zeigeTabelle = werkzeuge.includes("tabelle") || ziel.typ === "ergebnis" || ziel.typ === "messreihe" || ziel.typ === "kontrollreihe";
  const anzeige = ziel.typ === "ergebnis" ? ziel.anzeige : undefined;

  const pruefen = () => {
    const e: Eingabe = { zustand: z };
    if (ziel.typ === "ergebnis") { const v = parseZahl(text); e.ergebnis = anzeige ? v / anzeige.faktor : v; }
    if (ziel.typ === "messreihe" || ziel.typ === "kontrollreihe" || ziel.typ === "ergebnis" || ziel.typ === "vorhersage") e.tabelle = tab;
    if (ziel.typ === "vorhersage") { e.wahl = wahl ?? undefined; e.begruendung = begruendung ?? undefined; }
    if (ziel.typ === "fehlersuche") e.ursache = ursache ?? undefined;
    // ohne Antwort nur erinnern, das zählt nicht als Versuch
    const fehlt = ziel.typ === "vorhersage" && begruendung === null ? "Wähle zuerst eine Begründung."
      : ziel.typ === "fehlersuche" && ursache === null ? "Wähle zuerst, was falsch eingestellt war."
      : ziel.typ === "ergebnis" && !text.trim() ? "Gib zuerst eine Zahl ein." : "";
    if (fehlt) { setHinweis(fehlt); return; }
    setHinweis("");
    const p = pruefeLevel(level, def, e);
    zBeimPruefen.current = z;
    tabBeimPruefen.current = tab;
    setPruefung(p);
    setGeprueft({ begruendung, ursache });
    if (!p.zaehltNicht) aktualisiere(speicher, kurs.id, level.id, (a) => ({ versuche: a.versuche + 1, geschafft: p.ok, tipps: p.ok && !a.geschafft ? tipps : a.tipps }));
  };

  const von = () => {
    setNeustart((n) => n + 1);
    setPruefung(null); setGeprueft(null); setTab({ zeilen: [] }); setZ(levelStart(def, level)); setText(""); setBegruendung(null); setUrsache(null);
    const start = Math.min(grenze(wahlFest, planFest), ersterVersuch);
    setNr(start); setWeit(start); setHinweis("");
  };

  const planPruefen = () => {
    if (!messplan) return;
    if (planWahl.some((w) => w === null)) { setHinweis(planWahl.length > 1 ? "Beantworte zuerst alle Fragen." : "Beantworte zuerst die Frage."); return; }
    setHinweis("");
    setPlanGeprueft(planWahl);
    if (messplanStimmt(messplan, planWahl)) { setPlanFest(true); gehe(nr0 + 1); }
  };

  /** Markierung der gewählten Antwort, solange sie beim letzten Prüfen gewählt war */
  const urteil = (richtig: number, aktuell: number | null, beimPruefen: number | null | undefined): "richtig" | "falsch" | null =>
    aktuell !== null && beimPruefen === aktuell ? (aktuell === richtig ? "richtig" : "falsch") : null;
  const tippsEl = useRef<HTMLElement>(null);
  useEffect(() => { if (tipps > 0) tippsEl.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [tipps]);
  /** Fragen zum Plan nacheinander: sichtbar bis zur ersten unbeantworteten */
  const planOffen = messplan ? (planWahl.findIndex((w) => w === null) + messplan.length + 1) % (messplan.length + 1) : 0;
  const planEl = useRef<HTMLElement>(null);
  // nach dem Prüfen des Plans zur ersten falschen Antwort und ihrer Erklärung rollen
  useEffect(() => { planEl.current?.querySelector(".kurs-plan-erklaerung")?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [planGeprueft]);
  useEffect(() => { if (planOffen > 0 && !planGeprueft) planEl.current?.lastElementChild?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [planOffen, planGeprueft]);
  /** In der Vorhersage ist der Versuch schon zu sehen, aber noch nicht bedienbar */
  const alleRegler = useMemo(() => def.regler.map((r) => r.id), [def]);

  const stand = messStand(level, def, tab);
  const letzterSchritt = nr0 === schritte.length - 1;
  const wartet = zeigeTabelle && wartetAufMessung(level, def, schritt, tab);
  /** Regler, die irgendein Schritt nennt (undefined: ein Schritt zeigt alle) */
  const genannt = useMemo(() => { const tun = schritte.filter((s) => s.art === "tun"); return tun.every((s) => s.regler) ? tun.flatMap((s) => s.regler!) : undefined; }, [schritte]);
  const kurz = schritt.text;
  const ganzeAufgabe = <p className="kurs-aufgabe-text"><RichText text={level.aufgabe} /></p>;
  const ergebnisFeld = ziel.typ === "ergebnis" && (schritt.art === "auswerten" || (schritt.letzter && !misstErst(level)));

  const weiter = () => {
    if (schritt.art === "vermuten") { if (wahl === null) { setHinweis("Wähle zuerst, was du vermutest."); return; } setWahlFest(true); gehe(nr0 + 1); return; }
    if (schritt.art === "planen" && !planFest) { planPruefen(); return; }
    const fehlt = fehltNoch(level, def, schritt, z, tab);
    if (fehlt) { setHinweis(fehlt); return; }
    gehe(nr0 + 1);
  };
  // Der Hinweis gilt für den Stand, zu dem er kam
  const zText = JSON.stringify(z);
  useEffect(() => { setHinweis(""); }, [zText, tab, wahl, planWahl, begruendung, ursache, text]);

  const arbeit = (a: LaborApi) => (
    <>
      {nr0 === 0 && level.anknuepfung && <p className="kurs-anknuepfung"><RichText text={level.anknuepfung} /></p>}
      {schritt.art === "vermuten" || schritt.art === "tun" || schritt.art === "auswerten" || nr0 === 0 ? (kurz ? <p className="kurs-aufgabe-text"><RichText text={kurz} /></p> : ganzeAufgabe) : null}
      {nr0 === 0 && schritt.art !== "planen" && level.fragen?.vorher && <p className="kurs-frage"><strong>Überlege zuerst:</strong> <RichText text={level.fragen.vorher} /></p>}
      {schritt.art === "vermuten" && ziel.typ === "vorhersage" && <Auswahl def={ziel.vorhersage} saat={level.id + ":vorhersage"} wahl={wahl} fest={wahlFest} onWahl={setWahl} />}
      {schritt.art === "planen" && messplan && (
        <section ref={planEl} className="kurs-plan" aria-label="Messplan">
          {messplan.slice(0, planOffen + 1).map((f, i) => {
            const w = planWahl[i] ?? null;
            const geprueftW = w !== null && (planFest || planGeprueft?.[i] === w);
            return (
              <div key={i} className="kurs-plan-frage">
                <Auswahl def={f} saat={`${level.id}:plan:${i}`} wahl={w} fest={planFest} urteil={geprueftW ? (w === f.richtig ? "richtig" : "falsch") : null} onWahl={(neu) => setPlanWahl((alt2) => messplan.map((_, j) => (j === i ? neu : alt2[j] ?? null)))} />
                {geprueftW && w !== f.richtig && <p className="kurs-plan-erklaerung" role="status">{f.erklaerung ? <RichText text={f.erklaerung} /> : "Das passt noch nicht. Wähle neu."}</p>}
              </div>
            );
          })}
        </section>
      )}
      {schritt.letzter && ziel.typ === "zustand" && ziel.bedingungen.length > (kurz ? 1 : 0) && <ZielListe texte={ziel.bedingungen.map((b) => b.beschreibung)} pruefung={pruefung} />}
      {schritt.letzter && ziel.typ === "fehlersuche" && <ZielListe texte={ziel.bedingungen.map((b) => b.beschreibung)} pruefung={null} />}
      {schritt.letzter && !kurz && ziel.typ === "vorhersage" && ziel.versuch && <ZielListe texte={ziel.versuch.map((b) => b.beschreibung)} pruefung={null} />}
      {ziel.typ === "vorhersage" && wahl !== null && (schritt.art === "tun" || schritt.art === "erklaeren") && <p className="kurs-vermutung">Deine Vermutung: <RichText text={ziel.vorhersage.optionen[wahl]!} /></p>}
      {schritt.art === "tun" && schritt.letzter && (ziel.typ === "messreihe" || ziel.typ === "kontrollreihe") && stand && (
        <p className="kurs-messstand" role="status"><RichText text={ziel.beschreibung} />: <strong>{Math.min(stand.da, stand.soll)} von {stand.soll}</strong></p>
      )}
      {(schritt.art === "tun" || schritt.art === "auswerten") && a.tabelle}
      {ergebnisFeld && ziel.typ === "ergebnis" && (
        <div className="kurs-ergebnis">
          <label htmlFor="kurs-ergebnis-feld"><SymbolMath symbol={ziel.groesse} suffix=" =" /></label>
          <span className="kurs-feldgruppe">
            <input
              id="kurs-ergebnis-feld" className="kurs-zahlfeld" inputMode="decimal" autoComplete="off" value={text}
              placeholder="Zahl"
              aria-describedby="kurs-ergebnis-hilfe"
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") pruefen(); }}
            />
            {(anzeige?.einheit ?? ziel.einheit) && <span className="kurs-einheit"><UnitMath unit={anzeige?.einheit ?? ziel.einheit} slash={false} /></span>}
          </span>
          <p id="kurs-ergebnis-hilfe" className="muted small-print">Zehnerpotenzen schreibst du so: {zehnerBeispiel(ziel.wert * (anzeige?.faktor ?? 1))}. Das Ergebnis darf um {String(Number((ziel.relTol * 100).toPrecision(2))).replace(".", ",")} % abweichen.</p>
        </div>
      )}
      {schritt.art === "erklaeren" && ziel.typ === "vorhersage" && <Auswahl def={ziel.begruendung} saat={level.id + ":begruendung"} wahl={begruendung} onWahl={setBegruendung} urteil={urteil(ziel.begruendung.richtig, begruendung, geprueft?.begruendung)} />}
      {schritt.art === "ursache" && ziel.typ === "fehlersuche" && <Auswahl def={ziel.ursache} saat={level.id + ":ursache"} wahl={ursache} onWahl={setUrsache} urteil={urteil(ziel.ursache.richtig, ursache, geprueft?.ursache)} />}
      {tipps > 0 && !gesperrtVorab && (
        <section ref={tippsEl} className="kurs-tipps" aria-label="Tipps">
          <ol>{level.tipps.slice(0, tipps).map((t, i) => <li key={i}><span className="kurs-tipp-nr">Tipp {i + 1}</span> <RichText text={t} /></li>)}</ol>
        </section>
      )}
      {ergebnisFeld && a.fest && <details className="kurs-aufklapp"><summary>Eingestellte Werte</summary>{a.fest}</details>}
      {ergebnisFeld && a.daten}
      {messplan && planFest && schritt.art === "tun" && (
        <details className="kurs-aufklapp"><summary>Dein Messplan</summary><ul>{messplan.map((f, i) => <li key={i}><RichText text={f.optionen[f.richtig]!} /></li>)}</ul></details>
      )}
      {(kurz || (nr0 > 0 && schritt.art !== "tun" && schritt.art !== "auswerten")) && schritt.art !== "vermuten" && <details className="kurs-aufklapp"><summary>Ganze Aufgabe lesen</summary>{ganzeAufgabe}</details>}
    </>
  );

  const fertig = () => (
    <section className="kurs-fertig-teil" aria-label="Geschafft">
      <p className="kurs-rueck ok"><Check size={22} aria-hidden="true" /> <span>Geschafft{pruefung?.meldung ? <>. <RichText text={pruefung.meldung} /></> : ""}</span></p>
      {ziel.typ === "fehlersuche" && ziel.ursache.erklaerung && <p><RichText text={ziel.ursache.erklaerung} /></p>}
      {ziel.typ === "vorhersage" && ziel.begruendung.erklaerung && <p><RichText text={ziel.begruendung.erklaerung} /></p>}
      {level.fragen?.nachher && <p className="kurs-frage"><strong>Überlege:</strong> <RichText text={level.fragen.nachher} /></p>}
      {level.verstaendnis && (
        <div className="kurs-plan-frage">
          <Auswahl
            def={level.verstaendnis} saat={level.id + ":verstaendnis"}
            wahl={verstanden}
            fest={verstanden !== null}
            aufloesen={verstanden !== null}
            onWahl={(i) => { setVerstanden(i); aktualisiere(speicher, kurs.id, level.id, () => ({ verstanden: i === level.verstaendnis!.richtig, antwort: i })); }}
          />
          {verstanden !== null && (
            <p className={"kurs-rueck " + (verstanden === level.verstaendnis.richtig ? "ok" : "nein")} role="status">
              {verstanden === level.verstaendnis.richtig ? "Richtig. " : "Nicht ganz. "}{level.verstaendnis.erklaerung && <RichText text={level.verstaendnis.erklaerung} />}
            </p>
          )}
        </div>
      )}
      <Kapitelschluss kurs={kurs} levelId={level.id} />
    </section>
  );

  const fuss = (a: LaborApi) => geschafft ? (
    folge
      ? <a className="kr-haupt" href={`#/kurs/${kurs.id}/${folge}`}>Nächstes Level <ArrowRight size={20} aria-hidden="true" /></a>
      : <a className="kr-haupt" href={`#/kurs/${kurs.id}`}>Kurs fertig, zur Übersicht</a>
  ) : (
    <>
      {!gesperrtVorab && tipps < level.tipps.length && (
        <button type="button" className="kr-neben" onClick={() => setTipps(tipps + 1)}><Lightbulb size={18} aria-hidden="true" />{tipps === 0 ? "Tipp" : `Tipp ${tipps + 1}`}</button>
      )}
      {zeigeTabelle && schritt.art === "tun" && !wartet && <button type="button" className="kr-neben" aria-label="Noch einen Messwert übernehmen" onClick={a.messen}><Plus size={18} aria-hidden="true" />Messwert</button>}
      {wartet
        ? <button type="button" className="kr-haupt mt-uebernehmen" onClick={a.messen}>Messwert übernehmen</button>
        : letzterSchritt
          ? <button type="button" className="kr-haupt kurs-pruefen" onClick={pruefen}>Prüfen</button>
          : <button type="button" className="kr-haupt kurs-weiter-knopf" onClick={weiter}>{schritt.art === "vermuten" && !wahlFest ? "Festlegen" : schritt.art === "planen" && !planFest ? "Plan prüfen" : "Weiter"}</button>}
    </>
  );

  return (
    <main className="kurs-level">
      <SimPlayer
        key={neustart}
        simId={level.sim}
        start={neustart === 0 && entwurf ? entwurf.zustand : level.setup.start}
        ansicht={level.setup.ansicht}
        startTabelle={neustart === 0 ? entwurf?.tabelle : undefined}
        gesperrt={gesperrtVorab ? alleRegler : level.setup.gesperrt}
        modus={level.setup.schema ? "schema" : "real"}
        tabelle={zeigeTabelle}
        auswertung={werkzeuge.includes("auswertung")}
        auswertungen={level.setup.auswertungen}
        fehlerquellen={ziel.typ === "fehlersuche" || werkzeuge.includes("fehlerquellen")}
        spulendaten={werkzeuge.includes("spulendaten") || werkzeuge.includes("geraetedaten")}
        mindestMessungen={stand?.soll}
        ergebnisVerbergen={level.setup.ergebnisVerbergen}
        steigungVerbergen={level.setup.steigungVerbergen}
        onZustand={setZ}
        onTabelle={(t, alle) => { setTab(t); alleZeilen.current = alle; }}
        fehlersuche={ziel.typ === "fehlersuche"}
        anzeigen={level.anzeigen}
        vorhersage={gesperrtVorab}
        ohneErklaerung={level.setup.ohneErklaerung}
        labor={{
          titel: `${nummer}. ${level.titel}`,
          zurueck: { href: `#/kurs/${kurs.id}`, text: "Kurs" },
          vorschau: vorschau ? "So sehen es die Kinder. Als Lehrkraft sind alle Level offen." : undefined,
          schritte: schritte.length > 1 ? schritte.map((s, i) => ({ titel: s.titel, stand: geschafft || (i < weit && i !== nr0) ? "fertig" : i === nr0 ? "da" : "offen", erreichbar: !geschafft && i <= weit && i !== nr0 })) : undefined,
          onSchritt: gehe,
          schritt: { nr: nr0, regler: schritt.art === "vermuten" || schritt.art === "planen" ? [] : schritt.regler, genannt, bild: schritt.bild, dazu: schritt.art === "tun" ? schritt.dazu : undefined, ansicht: schritt.ansicht },
          messziel: stand?.soll,
          onVonVorn: von,
          onMelden: (stand, danach) => melde({
            id: kurs.id, titel: kurs.titel, level: { id: level.id, titel: level.titel }, art: "kurs",
            stand: [`Schritt: ${schritte[nr0]?.titel ?? nr0 + 1}`, tipps ? `Tipps offen: ${tipps}` : "", text ? `Eingabe: ${text}` : "", pruefung && !pruefung.ok ? `Rückmeldung: ${pruefung.meldung}` : "", stand].filter(Boolean).join("\n"),
          }, danach),
          inhalt: geschafft ? fertig : arbeit,
          meldung: hinweis ? <p><RichText text={hinweis} /></p> : pruefung && !pruefung.ok ? <p className="nein"><RichText text={pruefung.meldung} /></p> : undefined,
          fuss,
        }}
      />
      {dialog}
    </main>
  );
}

/** Beispiel zur Schreibweise: Vorzeichen des Exponenten wie beim Ergebnis, aber nie dessen Exponent (das Beispiel verrät nichts) */
function zehnerBeispiel(wert: number): string {
  const e = Math.floor(Math.log10(Math.abs(wert)));
  // kleine Ergebnisse bis 10⁻⁶ bekommen ein Beispiel in ihrer Nähe, sehr kleine eines weit unten
  const bsp = e < -6 ? (e === -8 ? -10 : -8) : e < 0 ? (e === -3 ? -5 : -3) : Math.abs(e - 3) <= 1 ? 6 : 3;
  return `2,5e${bsp} oder 2,5 · 10^${bsp}`;
}

function ZielListe({ texte, pruefung }: { texte: string[]; pruefung: Pruefung | null }) {
  const eintrag = (t: string, i: number) => {
    const teil = pruefung?.teile.find((x) => x.text === t);
    return (
      <li key={i} className={teil ? (teil.ok ? "ok" : "nein") : ""}>
        {teil ? (teil.ok ? <Check size={18} aria-label="erreicht" /> : <X size={18} aria-label="noch nicht" />) : <span className="kurs-punkt" aria-hidden="true" />}
        <span><RichText text={t} /></span>
      </li>
    );
  };
  return <ul className="kurs-ziele" aria-label="Das musst du erreichen">{texte.map(eintrag)}</ul>;
}
