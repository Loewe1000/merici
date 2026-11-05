// „Zu Trainingsplan hinzufügen“ aus der Sammelleiste: neuer oder bestehender eigener Plan. Öffnet den Plan-Editor mit
// den Übungen als Einträgen (je Katalog-Abschnitt eine Überschrift) – gespeichert wird erst dort.
import { useEffect, useState } from "react";
import { ListChecks, Plus } from "lucide-react";
import type { PracticeSheet, SheetSection } from "@app/src/shared/api-types";
import { api, errorMessage } from "@app/src/api";
import { Dialog, ErrorBox, Loading } from "../common";
import { openNewPlan, openPlanWith } from "../TeacherSheets";
import { defaultTitle, plural } from "@app/src/ui/assign/catalog";
import { planSectionsFromBlocks } from "./prefill";

export function AddToPlanDialog({ blockIds, label, onClose }: { blockIds: string[]; label: string; onClose: () => void }) {
  const [plans, setPlans] = useState<PracticeSheet[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    api.sheets().then((list) => setPlans(list.filter((sheet) => sheet.editable))).catch((err) => setError(errorMessage(err)));
  }, []);
  const [grouping, setGrouping] = useState<"mixed" | "each">("mixed");
  const count = (list: SheetSection[]) => list.reduce((sum, section) => sum + section.items.length, 0);
  const mixedSections = planSectionsFromBlocks(blockIds);
  const eachSections = planSectionsFromBlocks(blockIds, 40, false);
  // nur wählbar, wenn ganze Abschnitte dabei sind (sonst ist beides gleich)
  const choosable = count(mixedSections) !== count(eachSections);
  const sections = choosable && grouping === "each" ? eachSections : mixedSections;
  const entries = count(sections);
  return (
    <Dialog title="Zu Trainingsplan hinzufügen" onClose={onClose}>
      <p className="muted small-print">{label} · {plural(entries, "Eintrag", "Einträge")}. Du siehst den Plan danach und speicherst ihn dort.</p>
      {choosable && (
        <div className="segmented" role="radiogroup" aria-label="Einträge im Plan">
          <button type="button" role="radio" aria-checked={grouping === "each"} className={grouping === "each" ? "selected" : ""} onClick={() => setGrouping("each")}>Ein Eintrag je Übung</button>
          <button type="button" role="radio" aria-checked={grouping === "mixed"} className={grouping === "mixed" ? "selected" : ""} onClick={() => setGrouping("mixed")}>Ein gemischter Eintrag je Abschnitt</button>
        </div>
      )}
      <div className="pick-plans">
        <button type="button" className="pick-plan new" onClick={() => openNewPlan({ title: defaultTitle(blockIds), sections })}>
          <Plus size={20} aria-hidden="true" /> <span><strong>Neuer Trainingsplan</strong></span>
        </button>
        {error && <ErrorBox message={error} />}
        {!plans && !error && <Loading />}
        {plans?.map((sheet) => (
          <button key={sheet.id} type="button" className="pick-plan" onClick={() => openPlanWith(sheet.id, sections)}>
            <ListChecks size={20} aria-hidden="true" />
            <span><strong>{sheet.title}</strong><span className="muted small-print">{plural(sheet.sections.reduce((sum, section) => sum + section.items.filter((item) => item.kind !== "note").length, 0), "Eintrag", "Einträge")}</span></span>
          </button>
        ))}
      </div>
    </Dialog>
  );
}
