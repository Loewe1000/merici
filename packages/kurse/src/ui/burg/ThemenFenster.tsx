// Crypto-Castle: Bereiche und Themen einer Klasse wählen. Erst der Bereich, darin seine Themen. Im Kurs stehen alle vier Bereiche, auf der Seite
// eines Bereichs nur er selbst (nur). Die Schatzhöhle stellt Aufgaben zu allem, was dabei ist.
import { useEffect, useId, useState } from "react";
import type { ClassInfo } from "@app/src/shared/api-types";
import { apiRequest, errorMessage } from "@app/src/api";
import { Dialog, ErrorBox, formatClassName, Loading } from "@schule/kern/src/ui/common";
import { assignableClasses } from "@schule/kern/src/ui/assign/useDistribute";
import type { BurgBereichId } from "../../burg/ids";
import { schalteBereich, schalteHoehle, schalteThema, teileVon, teilVon } from "../../burg/schalten";
import type { BurgThemenwahl } from "../../shared/burg-types";
import { ClassChips } from "../teacher-course/CourseReleaseDialog";
import "./burg.css";

const adresse = (classId: string) => `/api/burg/klasse/${encodeURIComponent(classId)}/themen`;

/** Ohne classes lädt das Fenster die Klassen selbst */
export default function ThemenFenster({ nur, classes, classId = null, onClose, onDone }: { nur?: BurgBereichId; classes?: readonly ClassInfo[]; classId?: string | null; onClose: () => void; onDone: (classId: string, message: string) => void }) {
  const [eigene, setEigene] = useState<readonly ClassInfo[] | null>(classes ?? null);
  const [klasse, setKlasse] = useState<string | null>(classId ?? (classes?.length === 1 ? classes[0].id : null));
  const [daten, setDaten] = useState<BurgThemenwahl | null>(null);
  const [fehler, setFehler] = useState("");
  const [laeuft, setLaeuft] = useState(false);
  const [versuch, setVersuch] = useState(0);
  const [alle, setAlle] = useState(!nur);
  /** Themen, mit denen ein Bereich wieder dazukommt: was zuletzt gewählt war, sonst die Vorgabe */
  const [zuletzt, setZuletzt] = useState<string[]>([]);
  const kopf = useId();
  useEffect(() => {
    if (eigene) return;
    setFehler("");
    apiRequest<{ classes: ClassInfo[] } | ClassInfo[]>("GET", "/api/classes").then((r) => {
      const liste = assignableClasses(Array.isArray(r) ? r : r.classes, null);
      setEigene(liste);
      if (liste.length === 1) setKlasse(liste[0].id);
    }).catch((e) => setFehler(errorMessage(e)));
  }, [eigene, versuch]);
  useEffect(() => {
    if (!klasse) return undefined;
    let aktuell = true;
    setDaten(null);
    setFehler("");
    apiRequest<BurgThemenwahl>("GET", adresse(klasse), undefined, { cache: "no-store" }).then((d) => {
      if (!aktuell) return;
      const da = teileVon(d.wahl.themen);
      setZuletzt([...d.wahl.themen, ...d.vorgabe.themen.filter((id) => !da.includes(teilVon(id)))]);
      setDaten({ ...d, wahl: schalteHoehle(d.wahl, d.wahl.hoehle.length > 0) });
    }).catch((e) => { if (aktuell) setFehler(errorMessage(e)); });
    return () => { aktuell = false; };
  }, [klasse, versuch]);

  const info = eigene?.find((k) => k.id === klasse), name = info ? formatClassName(info.name) : "";
  const setze = (wahl: BurgThemenwahl["wahl"]) => {
    const da = teileVon(wahl.themen);
    setZuletzt((alt) => [...alt.filter((id) => !da.includes(teilVon(id))), ...wahl.themen]);
    setDaten((alt) => alt && { ...alt, wahl });
  };
  const speichern = async () => {
    if (!klasse || !daten) return;
    setLaeuft(true);
    setFehler("");
    try {
      await apiRequest("PUT", adresse(klasse), { wahl: daten.wahl });
      onDone(klasse, `Crypto-Castle: Auswahl für ${name} gespeichert.`);
    } catch (e) {
      setFehler(errorMessage(e));
      setLaeuft(false);
    }
  };
  const themen = daten?.wahl.themen ?? [], dabei = teileVon(themen), hoehle = !!daten?.wahl.hoehle.length;
  const bereiche = daten?.bereiche.filter((b) => alle || b.id === nur) ?? [], titel = !alle && daten?.bereiche.find((b) => b.id === nur)?.titel;
  const klassenName = eigene && eigene.length > 1 && classId === null ? "" : name;

  return (
    <Dialog title={titel ? `${titel}: Themen` : alle ? "Bereiche und Themen" : "Themen"} subtitle={`Crypto-Castle${klassenName && ` · ${klassenName}`}`} onClose={onClose} className="assign-dialog due-dialog" actions={<>
      {daten && fehler && <div className="burg-fehler"><ErrorBox message={fehler} /></div>}
      {eigene && !klasse && <p className="hint dialog-blocked" role="status"><span className="hint-text">{eigene.length ? "Wähle eine Klasse." : "Du hast noch keine Klasse."}</span></p>}
      <button type="button" className="button secondary" onClick={onClose}>Abbrechen</button>
      <button type="button" className="button primary" disabled={laeuft || !daten} onClick={() => void speichern()}>Speichern{name && `: ${name}`}</button>
    </>}>
      <div className="vt-settings">
        {eigene && eigene.length > 1 && classId === null && <ClassChips classes={eigene} value={klasse} onChange={(id) => { if (!laeuft) setKlasse(id); }} />}
        {fehler && !daten && <ErrorBox message={fehler} onRetry={() => setVersuch((n) => n + 1)} />}
        {!fehler && (!eigene || (klasse && !daten)) && <Loading />}
        {daten && (
          <>
            {bereiche.map((b) => {
              const teil = teilVon(b.themen[0].id), an = dabei.includes(teil), letzter = an && dabei.length === 1;
              const minuten = b.fest + b.themen.filter((t) => themen.includes(t.id)).reduce((n, t) => n + t.minuten, 0);
              return (
                <section key={b.id} className="burg-bereich" role="group" aria-labelledby={`${kopf}-${b.id}`}>
                  <label className="burg-wahl burg-wahl-bereich">
                    <input type="checkbox" checked={an} disabled={letzter} aria-describedby={letzter ? `${kopf}-letzter` : undefined} onChange={(e) => setze(schalteBereich(daten.wahl, teil, e.target.checked, zuletzt))} />
                    <h3 id={`${kopf}-${b.id}`}>{b.titel}</h3>
                    <span className="muted burg-minuten">{an ? `etwa ${minuten} min` : "nicht dabei"}</span>
                  </label>
                  {letzter && <p id={`${kopf}-letzter`} className="muted small-print burg-hinweis">Turm, Burghof oder Gruft bleibt immer dabei.</p>}
                  {an && b.themen.map((t) => (
                    <label key={t.id} className="burg-wahl">
                      <input type="checkbox" checked={themen.includes(t.id)} disabled={t.pflicht} onChange={(e) => setze({ ...daten.wahl, themen: schalteThema(b.themen, themen, t.id, e.target.checked) })} />
                      <span>{t.name}{t.pflicht && <span className="muted"> (gehört immer dazu)</span>}</span>
                      <span className="muted burg-minuten">{t.minuten} min</span>
                    </label>
                  ))}
                </section>
              );
            })}
            {alle && (
              <section className="burg-bereich" role="group" aria-labelledby={`${kopf}-hoehle`}>
                <label className="burg-wahl burg-wahl-bereich">
                  <input type="checkbox" checked={hoehle} onChange={(e) => setze(schalteHoehle(daten.wahl, e.target.checked))} />
                  <h3 id={`${kopf}-hoehle`}>Die Schatzhöhle</h3>
                  <span className="muted burg-minuten">{hoehle ? "Abschluss" : "nicht dabei"}</span>
                </label>
                {hoehle && <p className="muted small-print burg-hinweis">Stellt Aufgaben zu den Themen, die du oben gewählt hast.</p>}
              </section>
            )}
            <p className="muted small-print">Die Kinder sehen, was hier dabei ist, sobald du es freigibst. Du kannst die Auswahl jederzeit ändern, Gelöstes bleibt gelöst.</p>
            {!alle && <button type="button" className="link-button small burg-alle" onClick={() => setAlle(true)}>Alle Bereiche zeigen</button>}
          </>
        )}
      </div>
    </Dialog>
  );
}
