// Crypto-Castle: Themen einer Klasse wählen. Aus Turm, Burghof und Gruft einzelne Themen, dazu, was davon in der Schatzhöhle vorkommt.
import { useEffect, useId, useState } from "react";
import type { ClassInfo } from "@app/src/shared/api-types";
import { apiRequest, errorMessage } from "@app/src/api";
import { Dialog, ErrorBox, formatClassName, Loading } from "@schule/kern/src/ui/common";
import { assignableClasses } from "@schule/kern/src/ui/assign/useDistribute";
import type { BurgTeil, BurgThema } from "../../burg/stand";
import type { BurgThemenwahl } from "../../shared/burg-types";
import { ClassChips } from "../teacher-course/CourseReleaseDialog";
import "./burg.css";

const adresse = (classId: string) => `/api/burg/klasse/${encodeURIComponent(classId)}/themen`;

/** An: mit allem, was das Thema braucht. Aus: ohne alles, was darauf aufbaut */
export function schalteThema(alle: readonly BurgThema[], gewaehlt: readonly string[], id: string, an: boolean): string[] {
  const menge = new Set(gewaehlt), offen = [id];
  for (let jetzt = offen.pop(); jetzt; jetzt = offen.pop()) {
    if (an) menge.add(jetzt); else menge.delete(jetzt);
    offen.push(...(an ? alle.find((t) => t.id === jetzt)?.braucht ?? [] : alle.filter((t) => t.braucht?.includes(jetzt!)).map((t) => t.id)).filter((x) => menge.has(x) !== an));
  }
  return [...menge];
}

/** Ohne classes lädt das Fenster die Klassen selbst */
export default function ThemenFenster({ classes, classId = null, onClose, onDone }: { classes?: readonly ClassInfo[]; classId?: string | null; onClose: () => void; onDone: (classId: string, message: string) => void }) {
  const [eigene, setEigene] = useState<readonly ClassInfo[] | null>(classes ?? null);
  const [klasse, setKlasse] = useState<string | null>(classId ?? (classes?.length === 1 ? classes[0].id : null));
  const [daten, setDaten] = useState<BurgThemenwahl | null>(null);
  const [fehler, setFehler] = useState("");
  const [laeuft, setLaeuft] = useState(false);
  const [versuch, setVersuch] = useState(0);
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
    apiRequest<BurgThemenwahl>("GET", adresse(klasse), undefined, { cache: "no-store" }).then((d) => { if (aktuell) setDaten(d); }).catch((e) => { if (aktuell) setFehler(errorMessage(e)); });
    return () => { aktuell = false; };
  }, [klasse, versuch]);

  const info = eigene?.find((k) => k.id === klasse), name = info ? formatClassName(info.name) : "";
  const setze = (neu: Partial<BurgThemenwahl["wahl"]>) => setDaten((alt) => alt && { ...alt, wahl: { ...alt.wahl, ...neu } });
  const speichern = async () => {
    if (!klasse || !daten) return;
    setLaeuft(true);
    setFehler("");
    try {
      await apiRequest("PUT", adresse(klasse), { wahl: daten.wahl });
      onDone(klasse, `Crypto-Castle: Themen für ${name} gespeichert.`);
    } catch (e) {
      setFehler(errorMessage(e));
      setLaeuft(false);
    }
  };
  const themen = daten?.wahl.themen ?? [], hoehle = daten?.wahl.hoehle ?? [];

  return (
    <Dialog title="Themen wählen" subtitle={`Crypto-Castle${eigene && eigene.length > 1 && classId === null ? "" : name && ` · ${name}`}`} onClose={onClose} className="assign-dialog due-dialog" actions={<>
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
            {daten.bereiche.map((b) => {
              const minuten = b.fest + b.themen.filter((t) => themen.includes(t.id)).reduce((n, t) => n + t.minuten, 0);
              return (
                <section key={b.id} className="burg-themen" role="group" aria-labelledby={`${kopf}-${b.id}`}>
                  <h3 id={`${kopf}-${b.id}`}>{b.titel} <span className="muted">etwa {minuten} min</span></h3>
                  {b.themen.map((t) => (
                    <label key={t.id} className="burg-thema">
                      <input type="checkbox" checked={themen.includes(t.id)} disabled={t.pflicht} onChange={(e) => setze({ themen: schalteThema(b.themen, themen, t.id, e.target.checked) })} />
                      <span>{t.name}{t.pflicht && <span className="muted"> (immer dabei)</span>}</span>
                      <span className="muted burg-minuten">{t.minuten} min</span>
                    </label>
                  ))}
                </section>
              );
            })}
            <section className="burg-themen" role="group" aria-labelledby={`${kopf}-hoehle`}>
              <h3 id={`${kopf}-hoehle`}>Die Schatzhöhle</h3>
              <p className="muted small-print">Aus welchen Bereichen stellt sie Aufgaben? Es kommen nur die Themen von oben vor.</p>
              {daten.bereiche.map((b) => {
                const teil = b.themen[0].id[0] as BurgTeil, an = hoehle.includes(teil);
                return (
                  <label key={b.id} className="burg-thema">
                    <input type="checkbox" checked={an} disabled={an && hoehle.length === 1} onChange={(e) => setze({ hoehle: e.target.checked ? [...hoehle, teil] : hoehle.filter((x) => x !== teil) })} />
                    <span>{b.titel}</span>
                  </label>
                );
              })}
            </section>
            <p className="muted small-print">Du kannst die Themen jederzeit ändern. Gelöste Aufgaben bleiben gelöst.</p>
          </>
        )}
      </div>
    </Dialog>
  );
}
