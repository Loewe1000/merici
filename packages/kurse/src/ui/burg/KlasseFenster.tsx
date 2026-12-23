// Crypto-Castle: Stand einer Klasse in einem Bereich. Alphabetisch, ohne Rangliste. Hängt ein Kind fest, trägt die Lehrkraft die Aufgabe als gelöst ein.
import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "@app/src/api";
import { ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { Select } from "@schule/kern/src/ui/Select";
import type { BurgBereichId } from "../../burg/stand";
import type { BurgKind } from "../../shared/burg-types";
import { Button, ConfirmDialog, Dialog, EmptyState, Meter, Segmented, useToast } from "../course/ds";

interface Klasse { id: string; name: string }

export default function KlasseFenster({ bereich, titel, onClose }: { bereich: BurgBereichId; titel: string; onClose: () => void }) {
  const [klassen, setKlassen] = useState<Klasse[] | null>(null);
  const [klasse, setKlasse] = useState("");
  const [kinder, setKinder] = useState<BurgKind[] | null>(null);
  const [fehler, setFehler] = useState("");
  const [frage, setFrage] = useState<{ kind: BurgKind; aufgabe: string } | null>(null);
  const toast = useToast();
  const ladeKlassen = useCallback(() => {
    setFehler("");
    apiRequest<{ classes: Klasse[] } | Klasse[]>("GET", "/api/classes").then((r) => { const l = Array.isArray(r) ? r : r.classes; setKlassen(l); setKlasse((alt) => alt || (l[0]?.id ?? "")); }).catch((e: Error) => setFehler(e.message));
  }, []);
  useEffect(ladeKlassen, [ladeKlassen]);
  const ladeKinder = useCallback(() => {
    if (!klasse) return undefined;
    let aktuell = true;
    setFehler("");
    apiRequest<{ kinder: BurgKind[] }>("GET", `/api/burg/klasse/${encodeURIComponent(klasse)}`, undefined, { cache: "no-store" }).then((r) => { if (aktuell) setKinder(r.kinder); }).catch((e: Error) => { if (aktuell) setFehler(e.message); });
    return () => { aktuell = false; };
  }, [klasse]);
  useEffect(() => { setKinder(null); return ladeKinder(); }, [ladeKinder]);

  const weiter = () => {
    if (!frage) return;
    const { kind, aufgabe } = frage;
    setFrage(null);
    apiRequest("POST", `/api/burg/klasse/${encodeURIComponent(klasse)}/weiter`, { kind: kind.id, bereich, aufgabe })
      .then(() => toast.show({ text: `„${aufgabe}“ ist für ${kind.name} gelöst.` }))
      .catch((e: Error) => toast.show({ text: e.message, duration: 8000 }))
      .finally(ladeKinder);
  };

  return (
    <>
      <Dialog title="Stand der Klasse" subtitle={titel} size="full" onClose={onClose}>
        {fehler && <ErrorBox message={fehler} onRetry={klassen ? ladeKinder : ladeKlassen} />}
        {klassen?.length === 0 && <EmptyState title="Du hast noch keine Klasse" />}
        {klassen && klassen.length > 1 && (klassen.length <= 4
          ? <Segmented label="Klasse" value={klasse} onChange={setKlasse} options={klassen.map((k) => ({ id: k.id, label: k.name }))} />
          : <Select aria-label="Klasse" value={klasse} onChange={setKlasse} options={klassen.map((k) => ({ value: k.id, label: k.name }))} />)}
        {klasse && !kinder && !fehler && <Loading />}
        {kinder?.length === 0 && <EmptyState title="In dieser Klasse sind noch keine Kinder" />}
        {!!kinder?.length && (
          <div className="burg-rolle">
            <table className="burg-tabelle">
              <thead><tr><th scope="col">Name</th><th scope="col">Aufgaben</th><th scope="col">Gerade dran</th><th scope="col">Spielzeit</th><th scope="col">Zuletzt</th><th scope="col"><span className="ui-visually-hidden">Weiterhelfen</span></th></tr></thead>
              <tbody>{kinder.map((k) => {
                const s = k.bereiche[bereich];
                return (
                  <tr key={k.id}>
                    <th scope="row">{k.name}</th>
                    {s ? <>
                      <td><Meter value={s.geloest} total={s.von} unit="" /></td>
                      <td>{s.dran ?? "geschafft"}</td>
                      <td>{s.minuten} min</td>
                      <td>{s.zuletzt ? new Date(s.zuletzt).toLocaleDateString("de-DE") : "–"}</td>
                      <td>{s.dran && <Button size="small" variant="ghost" onClick={() => setFrage({ kind: k, aufgabe: s.dran! })}>Weiterhelfen</Button>}</td>
                    </> : <td colSpan={5} className="ui-muted">noch nicht gespielt</td>}
                  </tr>
                );
              })}</tbody>
            </table>
          </div>
        )}
      </Dialog>
      {frage && <ConfirmDialog title={`„${frage.aufgabe}“ überspringen?`} text={`Die Aufgabe gilt dann für ${frage.kind.name} als gelöst. Ist die Burg gerade offen, muss die Seite dort einmal neu geladen werden.`} confirmLabel="Als gelöst eintragen" onConfirm={weiter} onCancel={() => setFrage(null)} />}
    </>
  );
}
