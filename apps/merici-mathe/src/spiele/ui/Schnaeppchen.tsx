// Schnäppchenjagd (Oberfläche). Regeln: ../prozent-bingo.ts. Ein Laden mit Markise, Regal, Theke mit Händler Kalle,
// Kasse mit Kassenbon, Sparschwein mit dem Taschengeld und einem Wunsch, für den am Ende noch Geld da sein muss.
// Fehlkäufe kosten echtes Geld, Rechenfehler Trinkgeld, statt Herzen.
// Nach einem Fehler erscheint der Prozentstreifen als Bild zum Nachrechnen (ohne die Lösung), nach Erfolg vollständig.
import { useEffect, useMemo, useRef, useState, type ReactElement } from "react";
import { Delete } from "lucide-react";
import { funken, wenigBewegung } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { denkanstoss, einkaeufe, erklaerung, euro, kasse, kosten, loesung, LOHN, PLAN, schildText, WAREN, WUENSCHE, type Angebot, type Runde, type WareId } from "../prozent-bingo";
import { Auftrag, Rueckmeldung, RundenKopf, useRunden, zahl, zufall, type Runden } from "./runden";
import "./schnaeppchen.css";

export function Schnaeppchenjagd({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: PLAN[stufe].length, fehler: 0, onFertig, pause: 4200 });
  const liste = useMemo(() => einkaeufe(stufe, zufall()), [stufe]);
  const nr = useMemo(() => Math.floor(Math.random() * WUENSCHE.length), [liste]);
  const wunsch = WUENSCHE[nr];
  const k = useMemo(() => kasse(liste, wunsch.preis), [liste, wunsch]);
  const [geld, setGeld] = useState(k.start);
  const geldRef = useRef(geld);
  const [korb, setKorb] = useState<WareId[]>([]);
  const schwein = useRef<HTMLDivElement>(null);
  /** so viel Geld braucht man noch, wenn man ab Einkauf `ab` immer richtig liegt */
  const bedarf = (ab: number) => wunsch.preis + liste.slice(ab).reduce((s, x) => s + kosten(x), 0);
  /** Geld buchen; false, wenn es für den Wunsch nicht mehr reichen kann */
  const buche = (delta: number, gekauft?: WareId) => {
    geldRef.current += delta;
    setGeld(geldRef.current);
    if (gekauft) setKorb((x) => [...x, gekauft]);
    if (schwein.current && delta > 0) funken(schwein.current, { anzahl: 16, weite: 80, farben: ["var(--star, #e8a800)", "#f2c14e", "#d99a1c"] });
    return geldRef.current >= bedarf(gekauft ? r.runde + 1 : r.runde);
  };
  const rest = geld - bedarf(korb.length);
  return (
    <div className="sj">
      <RundenKopf r={r} />
      <div className="sj-markise" aria-hidden="true">
        {Array.from({ length: 16 }, (_, i) => <i key={i} />)}
        <span>SCHNÄPPCHENJAGD</span>
      </div>
      <Einkauf key={r.runde} runde={liste[Math.min(r.runde, liste.length - 1)]} r={r} buche={buche} trinkgeld={k.trinkgeld} letzte={r.runde === liste.length - 1}
        wunschName={wunsch.name} wunsch={<Wunsch nr={nr} teile={korb.length} von={liste.length} />} />
      <div className="sj-boden">
        <div className="sj-schwein" ref={schwein}>
          <Sparschwein key={geld} />
          <p>Taschengeld: <strong>{euro(geld)}</strong></p>
        </div>
        <p className={"sj-spielraum" + (rest < k.trinkgeld ? " knapp" : "")}>
          <span>{wunsch.name}: {euro(wunsch.preis)}</span>
          <span>Spielraum für Fehler: <strong>{euro(Math.max(0, rest))}</strong></span>
          <i aria-hidden="true"><b style={{ width: `${Math.max(0, Math.min(100, (rest / k.spielraum) * 100))}%` }} /></i>
        </p>
        <div className="sj-korb" role="img" aria-label={`Im Einkaufskorb: ${korb.length} Sachen`}>
          {korb.map((w, i) => <Ware key={i} id={w} />)}
          {!korb.length && <span>Dein Korb ist noch leer.</span>}
        </div>
      </div>
    </div>
  );
}

type Laune = "normal" | "freut" | "ertappt";

interface EinkaufProps {
  runde: Runde; r: Runden; letzte: boolean; trinkgeld: number; wunschName: string; wunsch: ReactElement;
  buche: (delta: number, gekauft?: WareId) => boolean;
}

function Einkauf({ runde, r, buche, trinkgeld, letzte, wunschName, wunsch }: EinkaufProps) {
  const [gewaehlt, setGewaehlt] = useState<number | null>(runde.art === "vergleich" ? null : 0);
  // check: erst Stimmt/Schwindel entscheiden
  const [urteil, setUrteil] = useState(false);
  const [eingabe, setEingabe] = useState("");
  const [hilfe, setHilfe] = useState(false);
  const [fertig, setFertig] = useState(false);
  const [pleite, setPleite] = useState(false);
  const rRef = useRef(r);
  rRef.current = r;
  const uhr = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (uhr.current) clearTimeout(uhr.current); }, []);
  const gesperrt = fertig || pleite || r.wartet || r.vorbei;
  const kasseOffen = !fertig && !pleite && (runde.art === "vorher" || (runde.art === "vergleich" && gewaehlt !== null) || (runde.art === "check" && urteil));
  const name = WAREN[runde.ware].name;
  const zuviel = runde.art === "vergleich" && gewaehlt !== null ? kosten(runde, gewaehlt) - kosten(runde) : 0;

  const spaeter = (tun: () => void, ms: number) => { uhr.current = setTimeout(tun, wenigBewegung() ? Math.min(ms, 900) : ms); };
  const reichtNicht = () => {
    rRef.current.info(`Für ${wunschName === "Zelt" ? "das Zelt" : wunschName === "Gitarre" ? "die Gitarre" : "den Drachen"} reicht das Geld nicht mehr.`);
    spaeter(() => rRef.current.beenden(false), 2400);
  };
  /** Rechenfehler: Denkanstoß zeigen, Kalle nimmt Trinkgeld */
  const fehlgriff = (text: string) => {
    setHilfe(true);
    r.falsch(`${text} Kalle nimmt sich ${euro(trinkgeld)} Trinkgeld.`);
    if (!buche(-trinkgeld)) { setPleite(true); spaeter(reichtNicht, 2200); } // sofort sperren
  };

  /** der Einkauf ist bezahlt */
  const bezahlt = (text: string, extra = 0) => {
    setFertig(true);
    setHilfe(false);
    let meldung = text;
    // in einem Zug buchen: erst mit der Belohnung zählt, ob es noch reicht
    const reicht = buche(extra - kosten(runde, gewaehlt ?? 0), runde.ware);
    if (runde.art === "vergleich" && zuviel > 0) {
      const b = runde.angebote[runde.bester];
      meldung = `Bezahlt. Aber bei ${b.laden} hätte es nur ${euro(b.preis)} gekostet: ${euro(zuviel)} draufgezahlt.`;
      r.daneben(meldung);
    } else klang("treffer");
    // nach Fehlkauf kein grüner Haken: der Satz steht neutral da
    const weiter = () => { rRef.current.richtig(meldung); if (zuviel > 0) rRef.current.info(meldung); };
    // erst den Kassenbon lesen lassen, wenn danach das Finale kommt
    if (!reicht) { r.info(meldung); spaeter(reichtNicht, 2600); return; }
    if (letzte) { r.info(meldung); spaeter(weiter, 2400); }
    else weiter();
  };

  const waehle = (i: number) => {
    if (gesperrt || runde.art !== "vergleich" || gewaehlt !== null) return;
    setGewaehlt(i);
    klang("plopp");
    r.info("Abgemacht! Jetzt zur Kasse.");
  };

  const entscheide = (stimmt: boolean) => {
    if (gesperrt || runde.art !== "check" || urteil) return;
    const ehrlich = runde.behauptet === runde.wahr;
    if (stimmt !== ehrlich) {
      fehlgriff(stimmt ? "Prüf nach: Rechne aus, wie viel Euro das Schild verspricht." : "Doch nicht geschwindelt? Rechne nach, wie viel Euro der Rabatt wäre.");
      return;
    }
    if (ehrlich) bezahlt(`Stimmt, das Schild ist ehrlich. ${erklaerung(runde)}`);
    else { setUrteil(true); setHilfe(false); r.gut("Erwischt! Das Schild schwindelt. Wie viel Prozent sind es wirklich?"); }
  };

  const ok = () => {
    if (gesperrt || !kasseOffen || !eingabe) return;
    const x = Number(eingabe);
    const g = gewaehlt ?? 0;
    if (x !== loesung(runde, g)) { setEingabe(""); fehlgriff(denkanstoss(runde, x, g)); return; }
    if (runde.art === "check") { bezahlt(`Richtig! ${erklaerung(runde)} Kalle zahlt dir ${euro(LOHN)} Schweigegeld.`, LOHN); return; }
    // Kalles falschen Tipp durchschaut
    if (runde.art === "vergleich" && runde.tipp !== undefined && runde.tipp !== runde.bester && g === runde.bester) {
      bezahlt(`Richtig! ${erklaerung(runde, g)} Kalles Tipp durchschaut: ${euro(LOHN)} für dich.`, LOHN);
      return;
    }
    bezahlt(`Richtig! ${erklaerung(runde, g)}`);
  };
  const taste = (t: string) => {
    if (gesperrt || !kasseOffen) return;
    setEingabe((e) => (t === "weg" ? e.slice(0, -1) : (e + t).replace(/^0+(?=\d)/, "").slice(0, 4)));
  };
  const okRef = useRef({ ok, taste });
  okRef.current = { ok, taste };
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) okRef.current.taste(e.key);
      else if (e.key === "Backspace") okRef.current.taste("weg");
      else if (e.key === "Enter") okRef.current.ok();
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);

  // Händler Kalle prahlt, freut sich über Fehler und wird beim Schwindeln rot
  const geschwindelt = runde.art === "check" && runde.wahr !== runde.behauptet;
  const daneben = r.meldung?.art === "falsch";
  const tipp = runde.art === "vergleich" ? runde.tipp : undefined;
  const tippFalsch = runde.art === "vergleich" && tipp !== undefined && tipp !== runde.bester;
  const laune: Laune = (geschwindelt && (urteil || fertig)) || (tippFalsch && fertig && zuviel === 0) ? "ertappt" : daneben ? "freut" : "normal";
  const spruch = fertig
    ? geschwindelt ? "Ist ja gut, ich häng ein neues Schild auf."
      : tipp !== undefined ? (tippFalsch ? (zuviel === 0 ? "Mist, du hast nachgerechnet!" : "Danke, dass du mir glaubst!") : "Siehst du, ich kann auch ehrlich.")
        : zuviel > 0 ? "Hehe, schönes Geschäft für mich." : "Verkauft! Schönen Tag noch."
    : urteil ? "Oh. Erwischt. Verrechnet, ehrlich!"
      : daneben ? "Hehe, danke für das Trinkgeld."
        : runde.art === "vergleich"
          ? gewaehlt === null
            ? tipp !== undefined ? `Mein Geheimtipp: ${runde.angebote[tipp].laden}! Vertrau mir.` : "Alles Schnäppchen! Schau nur, die tollen Schilder."
            : "Gute Wahl. Was macht das an der Kasse?"
          : runde.art === "check" ? "Nur heute! So billig war es noch nie!"
            : runde.hoch ? "Alles wird teurer, sogar bei mir." : "Das alte Schild? Äh, das ist mir abgefallen.";

  const zweiStreifen = hilfe && !fertig && runde.art === "vergleich" && gewaehlt !== null && runde.angebote[gewaehlt].art === "doppelt";
  const einheit = runde.art === "check" ? "%" : "€";
  const frage = runde.art === "vergleich"
    ? gewaehlt === null ? `${runde.ware === "kopfhoerer" ? "" : runde.ware === "lampe" ? "Eine " : "Ein "}${name} in drei Läden: Wo kaufst du am billigsten?` : "Kasse: Wie viel Euro bezahlst du hier?"
    : runde.art === "check"
      ? urteil ? "Wie viel Prozent Rabatt sind es wirklich?" : "Stimmt das Rabattschild?"
      : runde.hoch ? "Was kostete es vor der Preiserhöhung?" : "Der alte Preis ist abgerissen. Was kostete es vorher?";

  return (
    <div className={"sj-einkauf" + (zweiStreifen ? " eng" : "")}>
      <Auftrag>{frage}</Auftrag>
      <Rueckmeldung r={r} />
      <div className={"sj-theke " + runde.art}>
        <div className="sj-regal">
          {runde.art === "vergleich" && runde.angebote.map((a, i) => (
            <button key={a.laden} type="button" className={"sj-angebot" + (gewaehlt === i ? (fertig && i !== runde.bester ? " falsch" : " gewaehlt") : "") + (fertig && i === runde.bester ? " gewaehlt" : "") + (!fertig && gewaehlt !== null && gewaehlt !== i ? " leise" : "")}
              onClick={() => waehle(i)} aria-disabled={gesperrt || gewaehlt !== null}>
              {tipp === i && <span className="sj-tipp">Kalles Tipp</span>}
              <span className="sj-laden">{a.laden}</span>
              <Ware id={runde.ware} />
              <span className="sj-preisschild">{euro(a.alt)}</span>
              <span className={"sj-rabatt " + a.art}>{schildText(a)}</span>
              {fertig && <span className={"sj-endpreis" + (i === runde.bester ? " gut" : "")}>{euro(a.preis)} zu zahlen</span>}
            </button>
          ))}
          {runde.art === "check" && (
            <div className="sj-angebot solo">
              <span className="sj-laden">Blitzangebot</span>
              <Ware id={runde.ware} />
              <span className="sj-preise"><span className="sj-preisschild durch">{euro(runde.alt)}</span><span className="sj-preisschild neu">{euro(runde.neu)}</span></span>
              <span className={"sj-rabatt prozent" + (urteil || (fertig && runde.wahr !== runde.behauptet) ? " luege" : "")}>
                {runde.doppel ? <>{runde.doppel[0]} % und dann noch {runde.doppel[1]} %.<br />Zusammen </> : null}{runde.behauptet} % Rabatt!
              </span>
            </div>
          )}
          {runde.art === "vorher" && (
            <div className="sj-angebot solo">
              <span className="sj-laden">{runde.hoch ? "Teurer geworden" : "Sonderposten"}</span>
              <Ware id={runde.ware} />
              <span className="sj-preise"><span className={"sj-preisschild" + (fertig ? " durch" : " fehlt")}>{fertig ? euro(runde.alt) : "? €"}</span><span className="sj-preisschild neu">{euro(runde.neu)}</span></span>
              <span className={"sj-rabatt " + (runde.hoch ? "euro" : "prozent")}>{runde.hoch ? `um ${runde.p} % erhöht` : `${runde.p} % Rabatt`}</span>
            </div>
          )}
        </div>

        {zweiStreifen ? (
          // die zwei Streifen brauchen Platz: sie liegen auf der Theke, Kalle duckt sich so lange
          <div className="sj-theke-vorn sj-doppel"><Streifen runde={runde} gewaehlt={gewaehlt} fertig={fertig} /></div>
        ) : (
          <div className="sj-theke-vorn">
            <Haendler laune={laune} />
            <p className="sj-blase" key={spruch}>{spruch}</p>
          </div>
        )}

        <div className="sj-rechts">
          {runde.art === "check" && !urteil && !fertig && !pleite && (
            <div className="sj-urteil">
              <button type="button" className="sj-stimmt" onClick={() => entscheide(true)} disabled={gesperrt}>Stimmt</button>
              <button type="button" className="sj-schwindel" onClick={() => entscheide(false)} disabled={gesperrt}>Schwindel!</button>
            </div>
          )}
          {kasseOffen && (
            <div className="sj-kasse">
              <div className="sj-display" role="status" aria-label="Kasse">{eingabe ? zahl(Number(eingabe)) : <span>?</span>} <small>{einheit}</small></div>
              <div className="sj-tasten">
                {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((t) => <button key={t} type="button" onClick={() => taste(t)}>{t}</button>)}
                <button type="button" onClick={() => taste("weg")} aria-label="Löschen"><Delete size={24} aria-hidden="true" /></button>
                <button type="button" onClick={() => taste("0")}>0</button>
                <button type="button" className="ok" onClick={ok} disabled={!eingabe || gesperrt}>OK</button>
              </div>
            </div>
          )}
          {fertig && <Kassenbon runde={runde} genommen={gewaehlt ?? 0} />}
          {(hilfe || fertig) && !zweiStreifen && !(fertig && runde.art === "vergleich") && <div className="sj-hilfe"><Streifen runde={runde} gewaehlt={gewaehlt} fertig={fertig} /></div>}
          {runde.art === "vergleich" && gewaehlt === null && <p className="sj-hinweis">Gekauft ist gekauft: Rechne zuerst, dann tippe auf ein Angebot.</p>}
          {!kasseOffen && !fertig && !hilfe && runde.art !== "vorher" && wunsch}
          {fertig && wunsch}
        </div>
      </div>
    </div>
  );
}

/** Prozentstreifen: 100 % ist der Ausgangspreis. Vor der Lösung nur das, was bekannt ist */
function Streifen({ runde, gewaehlt, fertig }: { runde: Runde; gewaehlt: number | null; fertig: boolean }) {
  if (runde.art === "vergleich") {
    if (gewaehlt === null) return null;
    const a: Angebot = runde.angebote[gewaehlt];
    if (a.art === "euro") return <Balken titel={`${euro(a.euro)} weniger`} grund={a.alt} anteil={(a.preis / a.alt) * 100} werte={fertig} verdeckt />;
    if (a.art === "doppelt") {
      const z = (a.alt * (100 - a.p)) / 100;
      return (
        <>
          <Balken titel={`1. Schritt: ${a.p} % weg`} grund={a.alt} anteil={100 - a.p} werte={fertig} />
          <Balken titel={`2. Schritt: ${a.p2} % weg`} grund={fertig ? z : null} anteil={100 - a.p2} werte={fertig} />
        </>
      );
    }
    return <Balken titel={`${a.p} % Rabatt`} grund={a.alt} anteil={100 - a.p} werte={fertig} />;
  }
  if (runde.art === "check") return <Balken titel="Was wirklich bezahlt wird" grund={runde.alt} anteil={100 - runde.wahr} werte={fertig} bekannt={euro(runde.neu)} verdeckt />;
  if (runde.hoch) return <Balken titel="Alter Preis = 100 %" grund={fertig ? runde.alt : null} anteil={100 + runde.p} werte={fertig} bekannt={euro(runde.neu)} zeigeProzent />;
  return <Balken titel="Alter Preis = 100 %" grund={fertig ? runde.alt : null} anteil={100 - runde.p} werte={fertig} bekannt={euro(runde.neu)} zeigeProzent />;
}

/** `verdeckt`: der Anteil selbst ist gesucht; vor der Lösung wird er auch nicht in wahrer Länge gezeichnet.
 *  Die Beschriftung steht als Text über und unter dem Balken, damit sie auch schmal gut lesbar bleibt */
function Balken({ titel, grund, anteil, werte, bekannt, zeigeProzent, verdeckt }: { titel: string; grund: number | null; anteil: number; werte: boolean; bekannt?: string; zeigeProzent?: boolean; verdeckt?: boolean }) {
  const zu = verdeckt && !werte;
  const max = Math.max(100, anteil);
  const x = (p: number) => (p / max) * 100;
  // ohne „werte“: nur die gegebene Zahl und die 10-%-Stütze, der gefragte Wert bleibt offen
  const anteilText = werte || zeigeProzent ? `${zahl(Math.round(anteil))} %` : "? %";
  const unten = bekannt ?? (werte && grund !== null ? euro((grund * anteil) / 100) : "? €");
  const stelle = x(anteil);
  const lage = stelle > 66 ? { right: `${100 - stelle}%` } : stelle < 34 ? { left: `${stelle}%` } : { left: `${stelle}%`, transform: "translateX(-50%)" };
  return (
    <div className="sj-streifen" role="img" aria-label={`Prozentstreifen. 100 Prozent sind ${grund === null ? "gesucht" : euro(grund)}`}>
      <p className="sj-titel">{titel}</p>
      <div className="sj-oben">
        {grund !== null && !werte && <span>10 % = {zahl(grund / 10)} €</span>}
        <span className="voll" style={{ right: `${100 - x(100)}%` }}>{grund === null ? "? €" : euro(grund)} = 100 %</span>
      </div>
      <div className="sj-bahn">
        <div className="ganz" style={{ width: `${x(100)}%` }} />
        {!zu && <div className="teil" style={{ width: `${stelle}%` }} />}
        {Array.from({ length: Math.floor(max / 10) }, (_, i) => <i key={i} style={{ left: `${x((i + 1) * 10)}%` }} />)}
      </div>
      <div className="sj-unten">
        {zu ? <span>{bekannt ? `Du zahlst ${bekannt}. Welcher Teil fehlt?` : "Wie viel bleibt übrig?"}</span> : <span style={lage}>{unten} = {anteilText}</span>}
      </div>
    </div>
  );
}

/** Kassenbon, der nach dem Kauf aus der Kasse kommt */
function Kassenbon({ runde, genommen }: { runde: Runde; genommen: number }) {
  const alt = runde.art === "vergleich" ? runde.angebote[genommen].alt : runde.alt;
  const neu = kosten(runde, genommen);
  const zeilen = runde.art === "vorher" && runde.hoch
    ? [["vorher", euro(alt)], [`plus ${runde.p} %`, euro(neu - alt)], ["bezahlt", euro(neu)]]
    : [["alter Preis", euro(alt)], ["Rabatt", "− " + euro(alt - neu)], ["bezahlt", euro(neu)]];
  const zuviel = neu - kosten(runde);
  return (
    <div className="sj-bon">
      <p className="sj-bon-kopf">KASSENBON · {WAREN[runde.ware].name}</p>
      <dl>{zeilen.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
      {zuviel > 0 && <p className="sj-zuviel">{euro(zuviel)} zu viel bezahlt</p>}
    </div>
  );
}

/** Bilder zu den Wünschen (Reihenfolge wie WUENSCHE) */
const WUNSCH_BILDER = [
  <><path d="M32 4 L54 26 L32 52 L10 26Z" className="f1" /><path d="M32 4 V52 M10 26 H54" className="s" /><path d="M32 52 q-8 6 0 10 t0 10" className="s" /><path d="M26 59 l6 3 -6 4z M38 69 l-6 3 6 4z" className="f2" /></>,
  <><path d="M4 66 L32 12 L60 66Z" className="f1" /><path d="M20 66 L32 38 L44 66Z" className="f2" /><path d="M32 12 V4 L44 8 32 12 M2 66 H62" className="s" /></>,
  <><path d="M32 30 c-9 0 -12 6 -10 11 c-9 3 -11 13 -7 20 c6 10 28 10 34 0 c4 -7 2 -17 -7 -20 c2 -5 -1 -11 -10 -11z" className="f1" /><circle cx="32" cy="50" r="7" className="f2" /><path d="M29 44 V8 M35 44 V8 M26 62 H38" className="s" /><rect x="26" y="2" width="12" height="10" rx="3" className="f2" /></>,
];

function Wunsch({ nr, teile, von }: { nr: number; teile: number; von: number }) {
  const w = WUENSCHE[nr];
  const bild = WUNSCH_BILDER[nr];
  const hoch = (76 * teile) / von;
  const fehlt = von - teile;
  return (
    <div className={"sj-wunsch" + (fehlt ? "" : " voll")}>
      <svg viewBox="0 0 64 76" aria-hidden="true">
        <defs><clipPath id="sj-fuellung"><rect x="0" y={76 - hoch} width="64" height={hoch} /></clipPath></defs>
        <g className="umriss">{bild}</g>
        <g clipPath="url(#sj-fuellung)">{bild}</g>
      </svg>
      <p><strong>Dein Wunsch: {w.name}</strong><br />{fehlt ? `Er kostet ${w.preis} €. Noch ${fehlt} ${fehlt === 1 ? "Einkauf" : "Einkäufe"}.` : "Alles eingekauft!"}</p>
    </div>
  );
}

/** Händler Kalle hinter seiner Theke */
function Haendler({ laune }: { laune: Laune }) {
  const mund = laune === "freut" ? "M28 46 Q36 56 44 46 Z" : laune === "ertappt" ? "M29 51 q3 -4 7 0 t7 0" : "M29 47 Q36 52 43 47";
  return (
    <svg className={"sj-kalle " + laune} viewBox="0 0 72 80" aria-hidden="true">
      <path d="M8 80 C8 62 20 58 36 58 C52 58 64 62 64 80Z" className="hemd" />
      <path d="M26 60 L36 80 L46 60Z" className="schuerze" />
      <circle cx="36" cy="36" r="23" className="haut" />
      <path d="M13 29 C13 4 59 4 59 29 C48 21 24 21 13 29Z" className="muetze" />
      <circle cx="28" cy="34" r="2.8" className="auge" /><circle cx="44" cy="34" r="2.8" className="auge" />
      <path d={laune === "ertappt" ? "M22 29 l10 -3 M50 29 l-10 -3" : "M23 27 h9 M40 27 h9"} className="strich" />
      <path d="M26 43 q5 -5 10 0 q5 -5 10 0" className="bart" />
      <path d={mund} className="mund" />
      {laune === "ertappt" && <><circle cx="21" cy="43" r="5" className="rot" /><circle cx="51" cy="43" r="5" className="rot" /><path d="M62 20 q6 9 0 11 q-6 -2 0 -11z" className="schweiss" /></>}
    </svg>
  );
}

export function Ware({ id }: { id: WareId }) {
  const bild: Record<WareId, ReactElement> = {
    fahrrad: <><circle cx="16" cy="42" r="12" className="rad" /><circle cx="48" cy="42" r="12" className="rad" /><path d="M16 42 L26 22 H42 L48 42 M26 22 L33 42 H16 M33 42 L42 22 L40 15 H47 M22 19 H30" className="rahmen" /></>,
    kopfhoerer: <><path d="M12 40 V32 C12 4 52 4 52 32 V40" className="rahmen" /><rect x="8" y="34" width="13" height="20" rx="6" className="teil" /><rect x="43" y="34" width="13" height="20" rx="6" className="teil" /></>,
    skateboard: <><path d="M6 30 Q10 40 20 40 H44 Q54 40 58 30" className="rahmen dick" /><circle cx="18" cy="47" r="5" className="teil" /><circle cx="46" cy="47" r="5" className="teil" /></>,
    rucksack: <><path d="M22 16 C22 4 42 4 42 16" className="rahmen" /><rect x="13" y="14" width="38" height="44" rx="13" className="teil" /><rect x="20" y="34" width="24" height="16" rx="5" className="hell" /></>,
    ball: <><circle cx="32" cy="32" r="25" className="hell" /><path d="M32 20 l11 8 -4 13 H25 l-4 -13z" className="dunkel" /><path d="M32 20 V7 M43 28 L55 23 M39 41 L47 52 M25 41 L17 52 M21 28 L9 23" className="rahmen" /></>,
    tablet: <><rect x="12" y="7" width="40" height="50" rx="6" className="dunkel" /><rect x="16" y="12" width="32" height="38" rx="2" className="teil" /><circle cx="32" cy="53.5" r="2" className="hell" /></>,
    lampe: <><path d="M20 8 H44 L52 30 H12Z" className="teil" /><path d="M32 30 V52 M20 56 H44" className="rahmen dick" /></>,
  };
  return <svg className="sj-ware" viewBox="0 0 64 64" role="img" aria-label={WAREN[id].name}>{bild[id]}</svg>;
}

function Sparschwein() {
  return (
    <svg className="sj-sau" viewBox="0 0 90 70" aria-hidden="true">
      <circle cx="46" cy="10" r="7" className="muenze" />
      <path d="M22 56 v10 h9 v-6 h22 v6 h9 v-11 c8 -5 12 -11 13 -15 h6 v-13 h-7 c-2 -4 -5 -7 -8 -9 l1 -10 -12 5 c-18 -7 -41 1 -45 17 -5 0 -7 -3 -7 -6 -4 4 -2 11 6 12 1 9 6 15 13 20z" className="sau" />
      <circle cx="66" cy="28" r="2.5" className="auge" />
      <path d="M38 21 h16" className="schlitz" />
    </svg>
  );
}

export function SchnaeppchenVorschau() {
  return (
    <div className="spiel-vorschau sj-vorschau" role="img" aria-label="Vorschau: zwei Angebote mit Rabattschildern und ein Sparschwein">
      <div className="sj-angebot"><Ware id="fahrrad" /><span className="sj-rabatt prozent">25 % Rabatt</span></div>
      <div className="sj-angebot"><Ware id="kopfhoerer" /><span className="sj-rabatt euro">15 € Rabatt</span></div>
      <Sparschwein />
    </div>
  );
}
