// „Lädt …“ für Werkstatt-Übungen: dauert der Abruf ungewöhnlich lange, steht dort „Lädt noch …“ (statt „gibt es nicht“).
import { Loading } from "@schule/kern/src/ui/common";
import { useWorkshopSlow } from "./workshopLoader";

export function WorkshopLoading() {
  const slow = useWorkshopSlow();
  return <Loading text={slow ? "Lädt noch …" : "Lädt …"} />;
}
