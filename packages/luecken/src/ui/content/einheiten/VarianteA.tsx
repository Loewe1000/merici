// TEST, Variante A „Ein Tastenfeld“: ein Feld für die ganze Größe wie auf Papier, darunter fest angedockt unser eigenes
// Tastenfeld (links Ziffern, rechts ganze Einheiten). Keine Systemtastatur, Brüche als Bruch. Die Belegung ist immer
// dieselbe, `units` wird nicht verwendet.
import { useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { GroesseAnzeige } from "./anzeige";
import { useTastenfeldPlatz } from "./platz";
import { einheitFehlt, type EinheitVariante, type EinheitVarianteProps } from "./typen";
import { ZiffernBlock } from "./ziffern";
import { EINHEITEN, VORSAETZE, druecke, einheitText, erlaubt, gesprochen, laden, punktDavor, type Aktion, type Modell, type Tok, type Zone } from "./varianteA-modell";
import "./VarianteA.css";

/** eine Seite der Einheit, so wie sie auf Papier stünde */
function Seite({ toks }: { toks: readonly Tok[] }) {
  const teile: ReactNode[] = [];
  toks.forEach((x, i) => {
    if (punktDavor(toks, i)) teile.push(<span key={`p${i}`} className="ea-punkt">·</span>);
    if (x.t === "hoch") teile.push(<sup key={i}>{x.s === "²" ? "2" : "3"}</sup>);
    else if (x.t === "mal") teile.push(<span key={i} className="ea-punkt">·</span>);
    else if (x.t === "roh" && x.s === "/") teile.push(<span key={i} className="ea-punkt">pro</span>);
    else teile.push(<span key={i}>{x.s}</span>);
    // Vorsatz ohne Einheit: der freie Platz bleibt sichtbar
    if (x.t === "vor" && toks[i + 1]?.t !== "ein") teile.push(<span key={`l${i}`} className="ea-luecke ea-luecke-klein" />);
  });
  return <>{teile}</>;
}

const Marke = () => <span className="ea-marke" />;

interface TastenProps { m: Modell; tu: (a: Aktion) => void; zu: () => void; pruefen: () => void; /** null = es gibt nur ein Feld */ naechstes: (() => void) | null }

function Taste({ name, onClick, aus = false, art = "", children }: { name: string; onClick: () => void; aus?: boolean; art?: string; children: ReactNode }) {
  // aria-disabled statt disabled: der Fokus bleibt, wo er ist
  return <button type="button" className={"ea-taste" + (art ? ` ${art}` : "")} aria-label={name} aria-disabled={aus || undefined} onClick={aus ? undefined : onClick}>{children}</button>;
}

function Einheitenseite({ m, tu, zu, pruefen, naechstes }: TastenProps) {
  const bruch = m.unten === null ? { wort: "Bruch", name: "Bruchstrich" } : m.zone === "oben" ? { wort: "↓ unten", name: "Weiter im Nenner, unter dem Bruchstrich" } : { wort: "↑ oben", name: "Weiter im Zähler, über dem Bruchstrich" };
  return (
    <div className="ea-einheiten">
      <p className="ea-hinweis" aria-hidden="true">Erst der Vorsatz (farbig), dann die Einheit.</p>
      <div className="ea-raster">
        <div className="ea-g ea-g-pre" role="group" aria-label="Vorsätze">
          <span className="ea-gtitel" aria-hidden="true">Vorsatz</span>
          {VORSAETZE.map(([s, name]) => <Taste key={s} art="ea-vor" name={`Vorsatz ${name}`} onClick={() => tu({ a: "vor", s })}>{s}</Taste>)}
        </div>
        {EINHEITEN.map((g) => (
          <div key={g.g} className={`ea-g ea-g-${g.g}`} role="group" aria-label={g.name}>
            {g.tasten.map(([s, name]) => <Taste key={s} name={name} onClick={() => tu({ a: "ein", s })}>{s}</Taste>)}
          </div>
        ))}
        <div className="ea-g ea-g-fun" role="group" aria-label="Bruch, Hochzahl, Klammern">
          <Taste art="ea-fn ea-bruchtaste" name={bruch.name} onClick={() => tu({ a: "bruch" })}>
            <span className="ea-bruchbild" aria-hidden="true"><i /><i /></span>
            <span className="ea-klein">{bruch.wort}</span>
          </Taste>
          <Taste art="ea-fn" name="hoch 2" aus={!erlaubt(m, "hoch")} onClick={() => tu({ a: "hoch", s: "²" })}><span className="ea-kasten" /><sup>2</sup></Taste>
          <Taste art="ea-fn" name="hoch 3" aus={!erlaubt(m, "hoch")} onClick={() => tu({ a: "hoch", s: "³" })}><span className="ea-kasten" /><sup>3</sup></Taste>
          <Taste art="ea-fn" name="Malpunkt" aus={!erlaubt(m, "mal")} onClick={() => tu({ a: "mal" })}>·</Taste>
          <Taste art="ea-fn ea-klammer" name="Klammer auf" aus={!erlaubt(m, "auf")} onClick={() => tu({ a: "auf" })}>(</Taste>
          <Taste art="ea-fn ea-klammer" name="Klammer zu" aus={!erlaubt(m, "zu")} onClick={() => tu({ a: "zu" })}>)</Taste>
        </div>
        <button type="button" className="ea-taste ea-fn ea-weg" aria-label="Löschen" onClick={() => tu({ a: "weg" })}>⌫</button>
        <div className="ea-aktionen">
          <button type="button" className="ea-zu" onClick={zu}><span className="ea-chevron" aria-hidden="true" />Tastenfeld zu</button>
          {naechstes && <button type="button" aria-label="Nächstes Feld" onClick={naechstes}>Feld ↓</button>}
          <button type="button" className="ea-pruefen" onClick={pruefen}>Prüfen</button>
        </div>
      </div>
    </div>
  );
}

function View({ value, unit, onChange, onEnter, editable, label, name }: EinheitVarianteProps) {
  const id = useId();
  const feld = useRef<HTMLDivElement>(null);
  const pad = useRef<HTMLDivElement>(null);
  const spaet = useRef<number | undefined>(undefined);
  const [offen, setOffen] = useState(false);
  const [blatt, setBlatt] = useState<"zahl" | "einheit">("zahl");
  // gibt es noch ein Feld auf der Seite? Das Tastenfeld kann es verdecken, deshalb führt eine Taste dorthin
  const [mehrere, setMehrere] = useState(false);
  // Modell samt dem Text, den es zuletzt geschrieben oder gelesen hat; kommt etwas anderes herein, wird neu gelesen
  const [stand, setStand] = useState(() => ({ m: laden(value, unit), value, unit }));
  let m = stand.m;
  if (stand.value !== value || stand.unit !== unit) {
    m = laden(value, unit);
    setStand({ m, value, unit });
  }
  const da = editable && offen;
  useTastenfeldPlatz(feld, pad, da);
  useEffect(() => () => window.clearTimeout(spaet.current), []);
  // Das Feld wächst beim Schreiben (Bruch): es muss über dem Tastenfeld bleiben
  useEffect(() => {
    const el = feld.current, p = pad.current;
    if (!da || !el || !p || el.getBoundingClientRect().bottom + 8 <= p.getBoundingClientRect().top) return;
    el.style.scrollMarginBottom = `${p.offsetHeight + 16}px`;
    el.scrollIntoView({ block: "nearest" });
  }, [da, value, unit, blatt, m.zone]);

  const tu = (a: Aktion) => {
    const neu = druecke(m, a);
    const next = { value: neu.value, unit: einheitText(neu) };
    setStand({ m: neu, ...next });
    if (next.value !== value || next.unit !== unit) onChange(next);
  };

  if (!editable) return <GroesseAnzeige label={label} value={value} unit={unit} />;

  const auf = () => {
    window.clearTimeout(spaet.current);
    if (!offen) setBlatt(value && m.ziel === "einheit" ? "einheit" : "zahl");
    setMehrere(document.querySelectorAll(".ea-feld").length > 1);
    setOffen(true);
  };
  const naechstes = () => {
    const alle = [...document.querySelectorAll<HTMLElement>(".ea-feld")];
    alle[(alle.indexOf(feld.current!) + 1) % alle.length]?.focus({ preventScroll: true });
  };
  const zu = () => { window.clearTimeout(spaet.current); setOffen(false); feld.current?.blur(); };
  const pruefen = () => { zu(); onEnter(); };
  const verlassen = (e: FocusEvent) => {
    const nach = e.relatedTarget as Node | null;
    if (nach && (nach === feld.current || pad.current?.contains(nach))) return;
    window.clearTimeout(spaet.current);
    // ein Feld daneben übernimmt sofort; sonst erst nach dem Antippen schließen, damit nichts unter dem Finger wegrutscht
    if ((nach as Element | null)?.classList?.contains("ea-feld")) setOffen(false);
    else spaet.current = window.setTimeout(() => setOffen(false), 180);
  };
  const tastatur = (e: KeyboardEvent) => {
    if (e.key === "Tab" || e.metaKey || (e.ctrlKey && !e.altKey)) return;
    e.stopPropagation();
    if (e.key === "Escape") { e.preventDefault(); zu(); return; }
    if (e.key === "Enter") { e.preventDefault(); pruefen(); return; }
    const c = e.key === "Dead" && (e.code === "Backquote" || e.code === "IntlBackslash") ? "^" : e.key;
    let a: Aktion | null = null;
    if (c === "Backspace" || c === "Delete") a = { a: "weg" };
    else if ((c === "ArrowUp" || c === "ArrowDown") && m.unten) a = { a: "ziel", ziel: "einheit", zone: c === "ArrowUp" ? "oben" : "unten" };
    else if (c.length === 1) a = { a: "tippen", c };
    if (!a) return;
    e.preventDefault();
    setOffen(true);
    tu(a);
  };
  const hin = (ziel: "zahl" | "einheit", zone?: Zone) => { setBlatt(ziel); tu({ a: "ziel", ziel, zone }); };

  const marke = (wo: "zahl" | Zone) => da && (wo === "zahl" ? m.ziel === "zahl" : m.ziel === "einheit" && m.zone === wo);
  const zahlTeile = m.value.split("·10^");
  const leer = !m.value && !m.oben.length && m.unten === null;

  return (
    <div className="ea-wurzel">
      {label && <span className="ea-label" id={`${id}-label`} onClick={() => feld.current?.focus()}>{label}</span>}
      <div
        ref={feld}
        className={"ea-feld" + (da ? " ea-an" : "")}
        role="textbox"
        tabIndex={0}
        inputMode="none"
        aria-label={`${name}: Größe mit Einheit`}
        onFocus={auf}
        onClick={auf}
        onBlur={verlassen}
        onKeyDown={tastatur}
      >
        <span className="ea-sr">{gesprochen(m)}</span>
        <span className="ea-bild" aria-hidden="true">
          {leer && !da ? <span className="ea-leer">Zahl und Einheit</span> : (
            <>
              <span className="ea-zahl" onClick={() => hin("zahl")}>
                {m.value
                  ? <span>{zahlTeile[0]}{zahlTeile.length > 1 && <>·10<sup>{zahlTeile[1] || <span className="ea-luecke ea-luecke-klein" />}</sup></>}</span>
                  : <span className="ea-platz">Zahl</span>}
                {marke("zahl") && <Marke />}
              </span>
              {m.unten === null ? (
                <span className="ea-einheit" onClick={() => hin("einheit", "oben")}>
                  {m.oben.length ? <Seite toks={m.oben} /> : !marke("oben") && <span className="ea-platz ea-platz-einheit">Einheit</span>}
                  {marke("oben") && (m.oben.length ? <Marke /> : <span className="ea-luecke ea-luecke-an"><Marke /></span>)}
                </span>
              ) : (
                <span className="ea-bruch">
                  {(["oben", "unten"] as const).map((z) => {
                    const toks = z === "oben" ? m.oben : m.unten!;
                    return (
                      <span key={z} className={`ea-${z}`} onClick={() => hin("einheit", z)}>
                        {toks.length
                          ? <><Seite toks={toks} />{marke(z) && <Marke />}</>
                          : marke(z) ? <span className="ea-luecke ea-luecke-an"><Marke /></span> : z === "oben" ? <span>1</span> : <span className="ea-luecke" />}
                      </span>
                    );
                  })}
                </span>
              )}
            </>
          )}
        </span>
      </div>
      {da && createPortal(
        <div
          ref={pad}
          className={`ea-pad ea-blatt-${blatt}`}
          role="group"
          aria-label={`Tastenfeld für ${name}`}
          // der Fokus bleibt im Feld
          onPointerDown={(e) => e.preventDefault()}
          onMouseDown={(e) => e.preventDefault()}
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Escape") zu(); }}
          onBlur={verlassen}
          onFocus={() => window.clearTimeout(spaet.current)}
        >
          <div className="ea-kopf">
            <div className="ea-reiter" role="group" aria-label="Seite des Tastenfelds">
              <button type="button" aria-pressed={blatt === "zahl"} onClick={() => hin("zahl")}>Zahl</button>
              <button type="button" aria-pressed={blatt === "einheit"} onClick={() => hin("einheit")}>Einheit</button>
            </div>
            <button type="button" className="ea-zu" aria-label="Tastenfeld zu" onClick={zu}><span className="ea-chevron" aria-hidden="true" /></button>
            {mehrere && <button type="button" aria-label="Nächstes Feld" onClick={naechstes}>Feld ↓</button>}
            <button type="button" className="ea-pruefen" onClick={pruefen}>Prüfen</button>
          </div>
          <div className="ea-innen">
            <div className="ea-zahlseite">
              <ZiffernBlock onTaste={(z) => tu({ a: "ziffer", z })} />
              <button type="button" className="ea-weiter" onClick={() => hin("einheit")}>Weiter zur Einheit</button>
            </div>
            <Einheitenseite m={m} tu={tu} zu={zu} pruefen={pruefen} naechstes={mehrere ? naechstes : null} />
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}

export const VARIANTE_A: EinheitVariante = {
  id: "A",
  erinnerung: einheitFehlt,
  name: "Ein Tastenfeld",
  idee: "Zahl und Einheit stehen in einem Feld, getippt auf unserem eigenen Tastenfeld mit Ziffern links und ganzen Einheiten rechts.",
  View,
};
