// Matrix der Klasse (Paket 11, Plan 8.3 B): Zeilen = Kinder (alphabetisch oder nach Name, zuletzt aktiv, Hinweisen), Spalten = Fächer im Einsatz.
// Zellen zeigen Zustand als Symbol plus Wort (nie Farbe allein) mit den vier Wochenbalken daneben, darunter sichtbar die Aufgaben (zwei feste Einheiten,
// die nie mitten in der Angabe umbrechen) und Kurs-Level getrennt, nie addiert (nie nur im Tooltip: der fehlt auf Tablets und im Druck). Zusatzspalten:
// aktive Fächer, offene Hausaufgaben, letzte Aktivität, Hinweise. Jede Zelle hat zwei feste Zeilen (Zustand mit Balken, darunter die Aufgaben), die nie
// umbrechen; die Tabelle hat feste Spaltenbreiten (colgroup). Unter 1200 px stehen „Aktiv in“ und die offenen Hausaufgaben als Zweitzeile beim Namen.
// Kinder ohne Verknüpfung stehen darunter als schlanke Liste mit dem Knopf „Verknüpfung vorschlagen“; ein Konto steht nur dort, in der Hauptzeile
// des vermutlich gleichen Kindes verweist die Zelle darauf. Die Namensspalte bleibt beim Scrollen stehen. Unter 900 px wird jede Zeile eine Karte:
// das Kind als Überschrift mit einer Zeile Zusammenfassung, aufgeklappt seine Fächer untereinander (nur CSS, data-label nennt das Fach); Fächer ohne das Kind fehlen dort.
import { useState, type CSSProperties } from "react";
import { ChevronDown } from "lucide-react";
import { fachName } from "../../shared/konto-types";
import type { KlasseGesamt, MatrixZeile, UebersichtHinweis } from "../../shared/kennzahlen";
import { VierWochen, zelleHatBalken } from "./charts";
import { useUebersichtAdressen } from "./adressenKontext";
import { datumKurz, hinweiseKurz, klassenAnzeige, standText, zelleAufgaben, zelleTitel, zelleZeilen, zustandKurz, zustandSymbol } from "./text";

export interface MatrixProps {
  klasse: KlasseGesamt;
  zeilen: readonly MatrixZeile[];
  ohneKonto: readonly MatrixZeile[];
  onVorschlag: (zeile: MatrixZeile) => void;
  /** nur Kinder zeigen, zu denen es einen Hinweis gibt, der nicht „läuft gut“ heißt */
  nurAuffaellig?: boolean;
}

const hinweiseDerZeile = (hinweise: readonly UebersichtHinweis[], zeile: MatrixZeile) => hinweise.filter((h) => h.zeile === zeile.schluessel);

/** Legende der Zellen: einmal über der Matrix, eingeklappt (Schwellen wie in regeln.ts: aktiv bis 7 Schultage, gelegentlich bis 20) */
export function MatrixLegende() {
  return (
    <details className="ue-details ue-regeln no-print">
      <summary>Legende der Matrix</summary>
      <ul>
        <li>● aktiv: in den letzten 7 Schultagen geübt. ◐ „vor 12 Schultagen“: gelegentlich, zuletzt vor 8 bis 20 Schultagen. ○ „23 Schultage ruhig“: länger als 20 Schultage nicht geübt.</li>
        <li>Die erste Zahl („gesamt“) zählt die Aufgaben des ganzen Schuljahres, „0 in 4 Wo.“ die der letzten vier Wochen. Die vier Balken zeigen die Aufgaben je Woche, die älteste Woche links.</li>
        <li>Ein „·“ heißt: Das Kind ist in diesem Fach nicht eingetragen. „offen“ heißt: Das Konto steht unten in der Liste ohne Verknüpfung oder bei „Vermutlich doppelt“.</li>
      </ul>
    </details>
  );
}

// Fachspalten schmal (Zustand, darunter die Balken bei Bedarf und die Aufgaben je eine Zeile), damit bei 1024 px vier Fächer ohne Wischen passen
const BREITE = { kind: 164, fach: 154, aktiv: 60, ha: 114, zuletzt: 98, hinweise: 84 };

/** Zur Zeile eines Kindes in der Hauptliste springen und sie kurz markieren (kein Anker, denn die Adresse der Seite besteht aus dem Hash) */
function zeigeZeile(id: string) {
  const el = document.getElementById(`ue-zeile-${id}`);
  if (!el) return;
  el.scrollIntoView({ block: "center" });
  el.classList.add("ue-markiert");
  window.setTimeout(() => el.classList.remove("ue-markiert"), 2500);
}

export function Matrix({ klasse, zeilen, ohneKonto, onVorschlag, nurAuffaellig = false }: MatrixProps) {
  const { href: uebersichtHref } = useUebersichtAdressen();
  /** schmale Fenster: aufgeklappte Karten (breit zeigt die Tabelle immer alles, der Druck auch) */
  const [offen, setOffen] = useState<ReadonlySet<string>>(new Set());
  const klappen = (s: string) => setOffen((alt) => { const neu = new Set(alt); if (!neu.delete(s)) neu.add(s); return neu; });
  // Spalten: Fächer im Einsatz und Fächer, die nicht antworten (damit der Ausfall sichtbar bleibt)
  const spalten = klasse.faecher.map((f, index) => ({ f, index })).filter(({ f }) => f.imEinsatz || f.status === "nicht-erreichbar" || f.status === "wird-gerechnet");
  if (spalten.length === 0 || zeilen.length + ohneKonto.length === 0) return <p className="muted">Für diese Klasse liegen noch keine Daten vor.</p>;
  const klein = (t: string) => t.trim().toLocaleLowerCase("de");
  // Namen, die mehrmals vorkommen (zwei Konten, auch in verschiedenen Fächern): die Zeile nennt dazu ihre Fächer
  const zaehler = new Map<string, number>();
  for (const z of [...zeilen, ...ohneKonto]) zaehler.set(klein(z.name), (zaehler.get(klein(z.name)) ?? 0) + 1);
  const faecherDerZeile = (z: MatrixZeile): string => {
    if (z.nurFach) return fachName(z.nurFach.fach);
    return spalten.filter(({ index }) => { const c = z.zellen[index]; return !!c && c.zustand !== "nicht-im-einsatz"; }).map(({ f }) => fachName(f.fach)).join(", ");
  };
  // Ein Konto steht genau einmal: Gehört ein Konto ohne Verknüpfung (unten) vermutlich zu einer Hauptzeile, verweist diese Zeile darauf
  const passtZu = (oben: MatrixZeile, unten: MatrixZeile) => klein(oben.name) === klein(unten.name) || (!!unten.evtlDasselbe && klein(unten.evtlDasselbe).includes(klein(oben.name)));
  const untenFuer = (oben: MatrixZeile) => ohneKonto.filter((u) => u.nurFach && passtZu(oben, u));
  const obenFuer = (unten: MatrixZeile) => zeilen.filter((o) => passtZu(o, unten));
  /** Fächer mit einem Konto des Kindes (als Spaltennummern) */
  const spaltenVon = (z: MatrixZeile) => spalten.filter(({ index }) => { const c = z.zellen[index]; return !!c && c.zustand !== "nicht-im-einsatz"; }).map(({ index }) => index);
  /**
   * Zwei Zeilen mit demselben Namen: Die mit den meisten Fächern gilt als erste, die andere nennt sie und ihre Fächer. Teilen beide ein Fach, sind es dort
   * zwei Konten, also vermutlich zwei Kinder; dann nennt jede Zeile nur ihre Fächer.
   */
  const ersteZeile = (z: MatrixZeile): MatrixZeile | null => {
    const gleiche = zeilen.filter((o) => klein(o.name) === klein(z.name));
    const erste = gleiche.reduce((a, b) => (spaltenVon(b).length > spaltenVon(a).length ? b : a), gleiche[0] ?? z);
    return erste === z || spaltenVon(erste).some((i) => spaltenVon(z).includes(i)) ? null : erste;
  };
  const teiltFach = (z: MatrixZeile) => zeilen.some((o) => o !== z && klein(o.name) === klein(z.name) && spaltenVon(o).some((i) => spaltenVon(z).includes(i)));
  /**
   * Vermutlich doppelt: Kinder, deren Name in einem anderen Fach schon mit mehr Fächern in der Tabelle steht. Sie wären dort eine zweite, fast leere Zeile
   * desselben Kindes und stehen deshalb unter der Tabelle.
   */
  const doppelte = zeilen.filter((z) => (zaehler.get(klein(z.name)) ?? 0) > 1 && untenFuer(z).length === 0 && !z.evtlDasselbe && ersteZeile(z) !== null);
  const auffaellig = new Set(klasse.hinweise.filter((h) => !h.positiv).map((h) => h.zeile));
  const gezeigt = zeilen.filter((z) => !doppelte.includes(z) && (!nurAuffaellig || auffaellig.has(z.schluessel)));
  const zeile = (z: MatrixZeile) => {
    const hw = hinweiseDerZeile(klasse.hinweise, z);
    const link = z.personId ? uebersichtHref.kind(z.personId) : z.nurFach ? uebersichtHref.kindEinesFachs(z.nurFach.fach, z.nurFach.kindId) : undefined;
    const doppelt = (zaehler.get(klein(z.name)) ?? 0) > 1;
    const unten = untenFuer(z);
    const zweite = doppelte.filter((d) => ersteZeile(d) === z);
    const untenFaecher = new Set([...unten.map((u) => u.nurFach!.fach), ...zweite.flatMap((d) => spaltenVon(d).map((i) => klasse.faecher[i]!.fach))]);
    // Nenner: Fächer, in denen das Kind ein Konto hat (nicht die Fächer der Klasse)
    const eigene = z.zellen.filter((c) => !!c && c.zustand !== "nicht-im-einsatz").length;
    const auf = offen.has(z.schluessel);
    const aktivText = eigene > 0 ? `${z.aktiveFaecher}\u00a0von\u00a0${eigene}` : "";
    return (
      <tr key={z.schluessel} id={`ue-zeile-${z.schluessel}`} className={auf ? "ue-auf" : undefined}>
        <th scope="row" className="ue-name">
          {link ? <a href={link}>{z.name}</a> : z.name}
          {untenFaecher.size > 0 && <span className="ue-plakette ue-konto2" title={`Ein weiteres Konto mit diesem Namen ist noch nicht verknüpft (${[...untenFaecher].map(fachName).join(", ")}), es steht unten in der Liste`}>nicht verknüpft</span>}
          {z.evtlDasselbe ? <span className="ue-klein ue-zusatz">{z.evtlDasselbe}</span> : null}
          {doppelt && unten.length === 0 && teiltFach(z) && <span className="ue-plakette ue-konto2" title="Mehrere Konten mit diesem Namen im selben Fach, vermutlich verschiedene Kinder.">gleicher Name, {faecherDerZeile(z)}</span>}
          {z.unsicher && <span className="ue-klein ue-zusatz">keine Anmeldung in diesem Schuljahr</span>}
          <span className="ue-klein ue-zusatz ue-nur-schmal">{[aktivText ? `${aktivText.replace(/\u00a0/g, " ")} Fächern aktiv` : "", z.hausaufgabenOffen > 0 ? `${z.hausaufgabenOffen} ${z.hausaufgabenOffen === 1 ? "Hausaufgabe" : "Hausaufgaben"} offen` : ""].filter(Boolean).map((t) => <span key={t}>{t}</span>)}{hw.length > 0 && <span className="ue-nur-karte">{hw.length} {hw.length === 1 ? "Hinweis" : "Hinweise"}</span>}</span>
          <button type="button" className="ue-klappe no-print" aria-expanded={auf} aria-label={`Einzelheiten zu ${z.name}`} onClick={() => klappen(z.schluessel)}><ChevronDown size={20} aria-hidden="true" /></button>
        </th>
        {spalten.map(({ f, index }) => {
          const c = z.zellen[index] ?? null;
          if (!c) {
            if (f.status !== "ok") return <td key={f.fach} data-label={fachName(f.fach)} className="ue-zelle leer">fehlt</td>;
            if (untenFaecher.has(f.fach)) return <td key={f.fach} data-label={fachName(f.fach)} className="ue-zelle leer"><span className="ue-plakette ue-konto2" title="Das Konto dieses Fachs steht unten in der Liste ohne Verknüpfung">offen</span></td>;
            return <td key={f.fach} data-label={fachName(f.fach)} className="ue-zelle leer ue-ohne-fach"><span className="ue-platz" title="nicht in diesem Fach" aria-hidden="true">·</span><span className="sr-only">nicht in diesem Fach</span></td>;
          }
          const aufgaben = zelleAufgaben(c);
          return (
            <td key={f.fach} data-label={fachName(f.fach)} className={"ue-zelle " + c.zustand} title={zelleTitel(c)}>
              <span className="ue-zust"><span><span aria-hidden="true" className="ue-sym">{zustandSymbol(c.zustand)}</span> {zustandKurz(c.zustand, c.ruhigSeit)}</span>{zelleHatBalken(c) && <VierWochen wochen={c.wochen} />}</span>
              {aufgaben.length > 0 && <span className="ue-aufgaben">{aufgaben.map((t) => <span key={t}>{t.replace(/\sgesamt$/, "")}{/\sgesamt$/.test(t) && <span className="ue-wort">{"\u00a0gesamt"}</span>}</span>)}</span>}
              {zelleZeilen(c).map((t) => <span key={t} className="ue-klein ue-zusatz">{t}</span>)}
            </td>
          );
        })}
        <td className="ue-zahl-spalte ue-schmal-aus">{aktivText}</td>
        <td className="ue-zahl-spalte ue-schmal-aus">{z.hausaufgabenOffen > 0 ? z.hausaufgabenOffen : ""}</td>
        <td className="ue-zahl-spalte ue-zuletzt" data-label="letzte Aktivität">{datumKurz(z.letzteAktivitaet, true)}</td>
        <td className="ue-hin" data-label="Hinweise" title={hw.map((h) => h.text).join("\n")}>{hw.length > 0 ? <span aria-label={`${hw.length} Hinweise: ${hw.map((h) => h.text).join(" ")}`}><span aria-hidden="true">ⓘ</span> {hinweiseKurz(hw.length)}</span> : null}</td>
      </tr>
    );
  };
  /** Zeile der Liste ohne Verknüpfung: Name, Fach, Zustand in einer Zeile, Vermutung mit Sprung zur Hauptzeile, Knopf ohne Umbruch */
  const ohneZeile = (z: MatrixZeile) => {
    const fach = z.nurFach?.fach;
    const index = klasse.faecher.findIndex((f) => f.fach === fach);
    const c = index >= 0 ? z.zellen[index] ?? null : null;
    const oben = obenFuer(z);
    return (
      <li key={z.schluessel} className="ue-ohne-zeile">
        <span className="ue-ohne-name">
          {(() => { const link = z.nurFach ? uebersichtHref.kindEinesFachs(z.nurFach.fach, z.nurFach.kindId) : undefined; return link ? <a href={link}>{z.name}</a> : z.name; })()}
          {fach && <span className="ue-plakette ue-konto2">nur in {fachName(fach)}</span>}
        </span>
        <span className="ue-ohne-info">
          {c ? <><span aria-hidden="true" className={"ue-sym " + c.zustand}>{zustandSymbol(c.zustand)}</span> {zustandKurz(c.zustand, c.ruhigSeit)}</> : null}
          {c && zelleAufgaben(c).length > 0 ? <span className="ue-klein"> · {zelleAufgaben(c).join(" · ")}</span> : null}
        </span>
        <span className="ue-ohne-wie ue-klein">
          {oben.length > 0
            ? <>Möglicherweise wie{" "}{oben.map((o, i) => <span key={o.schluessel}>{i > 0 ? ", " : ""}<button type="button" className="link-button small no-print" onClick={() => zeigeZeile(o.schluessel)}>{o.name}{faecherDerZeile(o) ? ` (${faecherDerZeile(o)})` : ""}</button><span className="ue-nur-druck-inline">{o.name}{faecherDerZeile(o) ? ` (${faecherDerZeile(o)})` : ""}</span></span>)}</>
            : z.evtlDasselbe ?? ""}
        </span>
        {z.nurFach && <span className="ue-ohne-knopf no-print"><button type="button" className="button secondary small" title="Der Vorschlag geht an die Plattform-Admins, sie entscheiden" onClick={() => onVorschlag(z)}>Verknüpfung vorschlagen</button></span>}
      </li>
    );
  };
  /** Zeile der vermutlich doppelten Kinder: wie eine Zeile ohne Verknüpfung, aber mit eigenem Konto und ohne Vorschlag (verbinden können Plattform-Admins) */
  const doppelZeile = (z: MatrixZeile) => {
    const erste = ersteZeile(z)!;
    const c = z.zellen[spaltenVon(z)[0] ?? -1] ?? null;
    const name = `${erste.name} (${faecherDerZeile(erste)})`;
    return (
      <li key={z.schluessel} className="ue-ohne-zeile">
        <span className="ue-ohne-name">{z.personId ? <a href={uebersichtHref.kind(z.personId)}>{z.name}</a> : z.name}<span className="ue-plakette ue-konto2">{faecherDerZeile(z)}</span></span>
        <span className="ue-ohne-info">
          {c && <><span aria-hidden="true" className={"ue-sym " + c.zustand}>{zustandSymbol(c.zustand)}</span> {zustandKurz(c.zustand, c.ruhigSeit)}</>}
          {c && zelleAufgaben(c).length > 0 ? <span className="ue-klein"> · {zelleAufgaben(c).join(" · ")}</span> : null}
        </span>
        <span className="ue-ohne-wie ue-klein">gehört vermutlich zu{" "}<button type="button" className="link-button small no-print" onClick={() => zeigeZeile(erste.schluessel)}>{name}</button><span className="ue-nur-druck-inline">{name}</span></span>
      </li>
    );
  };
  // Mindestbreite mit und ohne die Zusatzspalten „Aktiv in“ und „Offene Hausaufgaben“ (die unter 1200 px als Zweitzeile beim Namen stehen)
  const schmaleBreite = BREITE.kind + spalten.length * BREITE.fach + BREITE.zuletzt + BREITE.hinweise;
  const gesamtBreite = schmaleBreite + BREITE.aktiv + BREITE.ha;
  const druckTitel = `${klassenAnzeige(klasse.name, klasse.jahrgang)}, ${standText(klasse.stand)}`;
  const tabelle = (liste: readonly MatrixZeile[], beschriftung: string) => (
    <div className="ue-matrix-wrap">
      <table className="ue-matrix" style={{ "--ue-min": `${gesamtBreite}px`, "--ue-min-schmal": `${schmaleBreite}px` } as CSSProperties}>
        <caption className="sr-only">{beschriftung}</caption>
        <colgroup>
          <col className="c-kind" style={{ width: BREITE.kind }} />
          {spalten.map(({ f }) => <col key={f.fach} className="c-fach" style={{ width: BREITE.fach }} />)}
          <col className="c-zahl ue-schmal-aus" style={{ width: BREITE.aktiv }} /><col className="c-zahl ue-schmal-aus" style={{ width: BREITE.ha }} /><col className="c-zahl" style={{ width: BREITE.zuletzt }} /><col className="c-hin" style={{ width: BREITE.hinweise }} />
        </colgroup>
        <thead>
          <tr className="ue-druck-zeile"><th colSpan={spalten.length + 5} scope="colgroup">{druckTitel}</th></tr>
          <tr>
            <th scope="col" className="ue-name">Kind</th>
            {spalten.map(({ f }) => <th key={f.fach} scope="col">{fachName(f.fach)}{f.status !== "ok" ? <span className="ue-klein ue-zusatz">{f.status === "wird-gerechnet" ? "rechnet noch" : f.status === "nicht-erreichbar" ? "nicht erreichbar" : ""}</span> : <span className="ue-klein ue-zusatz ue-spalte-was">gesamt · in 4 Wo.</span>}</th>)}
            <th scope="col" className="ue-zahl-spalte ue-schmal-aus">Aktiv in</th>
            <th scope="col" className="ue-zahl-spalte ue-schmal-aus">Offene Hausaufgaben</th>
            <th scope="col" className="ue-zahl-spalte">letzte Aktivität</th>
            <th scope="col">Hinweise</th>
          </tr>
        </thead>
        <tbody>{liste.map((z) => zeile(z))}</tbody>
      </table>
    </div>
  );
  return (
    <>
      {gezeigt.length > 0 && <button type="button" className="link-button small no-print ue-alle-karten" onClick={() => setOffen(offen.size > 0 ? new Set() : new Set(gezeigt.map((z) => z.schluessel)))}>{offen.size > 0 ? "Alle Kinder zuklappen" : "Alle Kinder aufklappen"}</button>}
      {gezeigt.length > 0 && tabelle(gezeigt, "Kinder der Klasse nach Fächern")}
      {nurAuffaellig && gezeigt.length === 0 && <p className="muted">Zu keinem Kind der Klasse gibt es zurzeit einen Hinweis.</p>}
      {!nurAuffaellig && ohneKonto.length > 0 && (
        <div className="ue-ohne-konto">
          <h3 className="ue-h3" id="ue-ohne-verknuepfung">Ohne Verknüpfung zwischen den Fächern ({ohneKonto.length})</h3>
          <p className="ue-klein" style={{ margin: 0 }}>Diese Konten konnten nicht sicher einem Konto in den anderen Fächern zugeordnet werden und stehen deshalb je Fach einzeln.<span className="no-print"> „Verknüpfung vorschlagen“ bittet die Plattform-Admins, sie zusammenzuführen.</span></p>
          <ul className="ue-ohne-liste" aria-label="Konten ohne Verknüpfung zwischen den Fächern">{ohneKonto.map((z) => ohneZeile(z))}</ul>
        </div>
      )}
      {!nurAuffaellig && doppelte.length > 0 && (
        <div className="ue-ohne-konto">
          <h3 className="ue-h3">Vermutlich doppelt ({doppelte.length})</h3>
          <p className="ue-klein" style={{ margin: 0 }}>Gleicher Name mit eigenem Konto in einem anderen Fach. Sicher ist das nicht. Verbinden können die Plattform-Admins unter „Konten“.</p>
          <ul className="ue-ohne-liste" aria-label="Vermutlich doppelte Kinder">{doppelte.map((z) => doppelZeile(z))}</ul>
        </div>
      )}
    </>
  );
}
