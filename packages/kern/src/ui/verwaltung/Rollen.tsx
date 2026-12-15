// Verwaltung → Rollen (Paket 17.2): Tabelle Person × Fach mit den Rollen als Marken, Bearbeiten je Zelle im Dialog, Filter nach Fach und Rolle.
// Plattform-Admins sehen alle Fächer und vergeben alle Rollen (auch Fach-Admin), Fach-Admins sehen nur ihre Fächer und vergeben dort die Fachrechte und
// MCP. Admins aus der Betreibereinstellung tragen eine eigene Marke und lassen sich nicht entziehen. Sich selbst etwas geben geht nur über eine
// Zweitbestätigung (Freigaben oben). Daten: GET/PUT /api/verwaltung/rollen (kern/server/konto/rollen-routes.ts).
import { useCallback, useEffect, useMemo, useState } from "react";
import { Lock, Pencil } from "lucide-react";
import { fachName } from "../../shared/konto-types";
import type { FreigabeZeile } from "../../shared/konto-admin-types";
import { rollenName, ROLLEN_TEXT, type RollenFach, type RollenMatrix, type RollenPerson, type RollenZelle } from "../../shared/verwaltung-types";
import { Freigaben, SuchFeld } from "../AdminKonten";
import { Dialog, ErrorBox, Loading } from "../common";
import { fehlerSicht, FRISCH_HINWEIS } from "../konto-admin-text";
import { Select } from "../Select";
import { AusfallHinweis } from "./Ausfall";
import { rollenApi } from "./quelle";
import { passt, rollenDerZelle, setzbar } from "./rollen-logik";
import "../roles.css";
import "../konto-admin.css";

/** Text der Mitteilung nach dem Speichern */
function ergebnisText(n: { geaendert: number; wartet: number }): string {
  const teile: string[] = [];
  if (n.geaendert) teile.push(n.geaendert === 1 ? "1 Änderung gespeichert." : `${n.geaendert} Änderungen gespeichert.`);
  if (n.wartet) teile.push("Ihre eigene Rolle wirkt erst, wenn eine zweite Plattform-Admin-Person sie bestätigt.");
  return teile.join(" ") || "Nichts geändert.";
}

function Zelle({ z, fach, onBearbeiten, name }: { z: RollenZelle | undefined; fach: RollenFach; name: string; onBearbeiten: () => void }) {
  if (!z) return <span className="vw-keine-lehrkraft">keine Lehrkraft</span>;
  const rollen = rollenDerZelle(z, fach.katalog);
  const stift = `Rollen von ${name || "ohne Namen"} in ${fachName(fach.fach)} bearbeiten`;
  return (
    <span className="vw-rollen-zelle">
      <span className="vw-marken">
        {rollen.length === 0 && <span className="vw-keine-rolle">keine Rolle</span>}
        {rollen.map((r) => r === "admin" && z.adminQuelle === "betrieb"
          ? <span key={r} className="rl-implicit rl-admin" title="durch den Betreiber festgelegt, hier nicht änderbar">Fach-Admin <Lock size={13} aria-hidden="true" /><span className="visually-hidden"> (durch den Betreiber festgelegt)</span></span>
          : <span key={r} className={"rl-implicit" + (r === "admin" ? " rl-admin" : "")}>{rollenName(r)}</span>)}
      </span>
      <button type="button" className="vw-stift" onClick={onBearbeiten} title={stift} aria-label={stift}><Pencil size={17} aria-hidden="true" /></button>
    </span>
  );
}

function BearbeitenDialog({ person, fach, ich, zweitbestaetigung, onClose, onGespeichert }: {
  person: RollenPerson; fach: RollenFach; ich: string; zweitbestaetigung: boolean; onClose: () => void; onGespeichert: (text: string) => void;
}) {
  const z = person.zellen[fach.fach]!;
  const vorher = useMemo(() => new Set(rollenDerZelle(z, fach.katalog)), [z, fach.katalog]);
  const [wahl, setWahl] = useState<Set<string>>(() => new Set(vorher));
  const [busy, setBusy] = useState(false);
  const [fehler, setFehler] = useState<{ text: string; frisch: boolean } | null>(null);
  const selbst = person.person === ich;
  const rollen = setzbar(fach);
  const betrieb = z.admin && z.adminQuelle === "betrieb";
  // Sich selbst etwas geben heißt anfragen: Der Knopf sagt das, sobald ein neues Häkchen dabei ist
  const anfrage = selbst && zweitbestaetigung && rollen.some((r) => wahl.has(r) && !vorher.has(r));
  const entzug = rollen.some((r) => !wahl.has(r) && vorher.has(r));

  async function speichern() {
    setBusy(true);
    setFehler(null);
    const n = { geaendert: 0, wartet: 0 };
    try {
      for (const rolle of rollen) {
        const vergeben = wahl.has(rolle);
        if (vergeben === vorher.has(rolle)) continue;
        const a = await rollenApi.setzen({ fach: fach.fach, person: person.person, rolle, vergeben });
        if ("wartet" in a) n.wartet += 1;
        else if (a.geaendert) n.geaendert += 1;
      }
      onGespeichert(ergebnisText(n));
    } catch (err) {
      const f = fehlerSicht(err);
      // was schon gespeichert ist, zeigt die Tabelle nach dem Schließen (sie lädt dann neu)
      setFehler({ text: (n.geaendert || n.wartet ? ergebnisText(n) + " " : "") + f.text, frisch: f.frisch });
      setBusy(false);
    }
  }

  return (
    <Dialog
      title={`${person.name || "ohne Namen"} in ${fachName(fach.fach)}`}
      subtitle="Rollen in diesem Fach"
      onClose={onClose}
      actions={<>
        <button type="button" className="button secondary" onClick={onClose} disabled={busy}>Abbrechen</button>
        <button type="button" className="button primary" data-autofocus onClick={() => void speichern()} disabled={busy}>{busy ? "Einen Moment …" : !anfrage ? "Speichern" : entzug ? "Speichern und anfragen" : "Anfrage senden"}</button>
      </>}
    >
      {selbst && (
        <p className="muted">{zweitbestaetigung
          ? "Das sind Ihre eigenen Rollen. Was Sie sich selbst geben, wirkt erst nach der Bestätigung durch eine zweite Plattform-Admin-Person. Die Anfrage gilt 24 Stunden, danach muss sie neu gestellt werden."
          : "Das sind Ihre eigenen Rollen. Sich selbst etwas zu geben, braucht eine zweite Plattform-Admin-Person. Entziehen geht sofort."}</p>
      )}
      {person.gesperrt && <p className="muted">Diese Person ist gesperrt. Ihre Rollen bleiben stehen, wirken aber nicht.</p>}
      <ul className="vw-rollen-wahl">
        {rollen.map((r) => {
          const gesperrt = r === "admin" && betrieb;
          return (
            <li key={r}>
              <label className="rl-only">
                <input
                  type="checkbox" checked={wahl.has(r)} disabled={busy || gesperrt}
                  onChange={(e) => setWahl((alt) => { const neu = new Set(alt); if (e.target.checked) neu.add(r); else neu.delete(r); return neu; })}
                />
                {rollenName(r)}
              </label>
              <span className="muted small-print">{gesperrt ? "aus der Betreibereinstellung, hier nicht entziehbar" : ROLLEN_TEXT[r] ?? ""}</span>
            </li>
          );
        })}
      </ul>
      {!fach.darfAdmin && <p className="muted small-print">Fach-Admin vergeben nur Plattform-Admins.</p>}
      {fehler && <ErrorBox message={fehler.frisch ? `${fehler.text} ${FRISCH_HINWEIS}` : fehler.text} />}
    </Dialog>
  );
}

export function RollenSeite() {
  const [daten, setDaten] = useState<RollenMatrix | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [suche, setSuche] = useState("");
  const [fach, setFach] = useState("");
  const [rolle, setRolle] = useState("");
  const [bearbeiten, setBearbeiten] = useState<{ person: string; fach: string } | null>(null);
  const [meldung, setMeldung] = useState<string | null>(null);
  const [aktionsFehler, setAktionsFehler] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const laden = useCallback(async () => {
    setFehler(null);
    try { setDaten(await rollenApi.matrix()); } catch (err) { setFehler(fehlerSicht(err).text); }
  }, []);
  useEffect(() => { void laden(); }, [laden]);

  const sichtbar = useMemo(() => (daten?.faecher ?? []).filter((f) => f.status !== "kein-zugriff"), [daten]);
  const ok = sichtbar.filter((f) => f.status === "ok");
  const spalten = fach ? ok.filter((f) => f.fach === fach) : ok;
  const personen = useMemo(() => (daten?.personen ?? []).filter((p) => passt(p, { suche, fach, rolle }, ok)), [daten, suche, fach, rolle, ok]);
  const alleRollen = [...new Set(ok.flatMap((f) => ["admin", ...f.katalog, "mcp"]))];

  const freigabeZeilen: FreigabeZeile[] | null = daten ? daten.freigaben.map((f) => ({
    id: f.id, art: "rolle-vergeben", personen: [{ rolle: "person", person: f.id }], fachPersonen: [], angefragtAm: f.angefragtAm, verfaelltAm: f.verfaelltAm, eigene: f.eigene,
  })) : null;
  const freigabeText = (id: string) => {
    const f = daten?.freigaben.find((x) => x.id === id);
    return f ? `${f.name || "ohne Namen"}: ${rollenName(f.rolle)} in ${fachName(f.fach)}` : "";
  };
  const freigabeAktion = async (aufruf: () => Promise<unknown>, text: string) => {
    setBusy(true);
    setMeldung(null);
    setAktionsFehler(null);
    try { await aufruf(); setMeldung(text); await laden(); } catch (err) { const f = fehlerSicht(err); setAktionsFehler(f.frisch ? `${f.text} ${FRISCH_HINWEIS}` : f.text); } finally { setBusy(false); }
  };

  /** Admins aus der Betreibereinstellung in einem Fach (sie lassen sich hier nicht entziehen) */
  const betrieb = (f: string) => (daten?.personen ?? []).filter((p) => p.zellen[f]?.admin && p.zellen[f]?.adminQuelle === "betrieb").length;
  const offen = bearbeiten && daten ? { person: daten.personen.find((p) => p.person === bearbeiten.person), fach: ok.find((f) => f.fach === bearbeiten.fach) } : null;

  return (
    <section className="section rl-page" aria-label="Rollen je Fach">
      {fehler && <ErrorBox message={fehler} onRetry={() => void laden()} />}
      {!daten && !fehler && <Loading />}
      {meldung && <p className="notice notice-ok" role="status">{meldung}</p>}
      {aktionsFehler && <ErrorBox message={aktionsFehler} />}
      {daten && (
        <>
          {freigabeZeilen && freigabeZeilen.length > 0 && (
            <Freigaben
              kompakt zeilen={freigabeZeilen} fehler={null} onRetry={() => void laden()} busy={busy} nameVon={freigabeText}
              onBestaetigen={(f) => void freigabeAktion(() => rollenApi.bestaetigen(f.id), "Bestätigt und vergeben.")}
              onAblehnen={(f) => void freigabeAktion(() => rollenApi.ablehnen(f.id), f.eigene ? "Zurückgenommen." : "Abgelehnt.")}
            />
          )}
          <AusfallHinweis faecher={sichtbar.filter((f) => f.status === "nicht-erreichbar").map((f) => f.fach)} folge={(n) => `Rollen in ${n} fehlen in der Tabelle, die übrigen Fächer lassen sich bearbeiten.`} />
          <div className="rl-tools">
            <SuchFeld label="Lehrkraft suchen" value={suche} onChange={setSuche} placeholder="Name" />
            <label className="field ka-fach">
              <span>Fach</span>
              <Select highlight={fach !== ""} value={fach} onChange={setFach} options={[{ value: "", label: "alle Fächer" }, ...ok.map((f) => ({ value: f.fach, label: fachName(f.fach) }))]} />
            </label>
            <label className="field ka-fach">
              <span>Rolle</span>
              <Select highlight={rolle !== ""} value={rolle} onChange={setRolle} options={[{ value: "", label: "alle Rollen" }, ...alleRollen.map((r) => ({ value: r, label: rollenName(r) }))]} />
            </label>
          </div>
          <details className="ka-aufklapp vw-rollen-legende">
            <summary>Was die Rollen bedeuten</summary>
            <dl className="vw-rollen-erklaerung">
              {["admin", "review", "author", "moderator", "topics", "mcp"].filter((r) => alleRollen.includes(r)).map((r) => (
                <div key={r}><dt>{rollenName(r)}</dt><dd>{ROLLEN_TEXT[r]}{r === "admin" ? " Vergeben nur Plattform-Admins." : ""}</dd></div>
              ))}
              <div><dt className="vw-keine-lehrkraft">keine Lehrkraft</dt><dd>Die Person ist im Fach nicht als Lehrkraft angelegt. Das ändert sich mit ihrer ersten Anmeldung dort.</dd></div>
              <div><dt><Lock size={14} aria-hidden="true" /><span className="visually-hidden">Schloss</span></dt><dd>Vom Betreiber in der Einstellung des Servers festgelegt, hier nicht änderbar.</dd></div>
            </dl>
          </details>
          {personen.length === 0 ? <p className="muted">Keine Lehrkraft gefunden.</p> : (
            <div className="vw-rollen-rahmen" role="region" aria-label="Rollen der Lehrkräfte je Fach" tabIndex={0}>
            <table className="rl-table vw-rollen-tabelle">
              <thead>
                <tr>
                  <th scope="col">Lehrkraft</th>
                  {spalten.map((f) => <th scope="col" key={f.fach} className="rl-col">{fachName(f.fach)}<span className="rl-count">{f.adminZahl === 1 ? "1 Admin" : `${f.adminZahl} Admins`}</span>{betrieb(f.fach) > 0 && <span className="vw-fest">{f.adminZahl === 1 ? "vom Betreiber" : `davon ${betrieb(f.fach)} vom Betreiber`}</span>}</th>)}
                </tr>
              </thead>
              <tbody>
                {personen.map((p) => (
                  <tr key={p.person}>
                    <th scope="row" className="rl-name">
                      <strong>{p.name || "ohne Namen"}{p.person === daten.ich ? " (Sie)" : ""}</strong>
                      {p.gesperrt && <span className="muted small-print">gesperrt</span>}
                    </th>
                    {spalten.map((f) => (
                      <td key={f.fach} data-label={fachName(f.fach)}>
                        <Zelle z={p.zellen[f.fach]} fach={f} name={p.name} onBearbeiten={() => { setMeldung(null); setBearbeiten({ person: p.person, fach: f.fach }); }} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          )}
          {ok.some((f) => f.ohnePerson > 0) && (
            <p className="muted small-print">
              Lehrkräfte ohne gemeinsames Konto (lokale Konten, Einladungen) stehen nur in der Verwaltung ihres Fachs: {ok.filter((f) => f.ohnePerson > 0).map((f) => `${fachName(f.fach)} ${f.ohnePerson}`).join(", ")}.
            </p>
          )}
        </>
      )}
      {offen?.person && offen.fach && (
        <BearbeitenDialog
          person={offen.person} fach={offen.fach} ich={daten!.ich} zweitbestaetigung={daten!.zweitbestaetigung}
          onClose={() => { setBearbeiten(null); void laden(); }}
          onGespeichert={(text) => { setBearbeiten(null); setMeldung(text); void laden(); }}
        />
      )}
    </section>
  );
}
