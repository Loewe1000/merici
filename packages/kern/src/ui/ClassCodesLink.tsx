// Klasseneinstellungen: Liste mit Name und Code je Kind herunterladen (Code = Pseudonym wie im Merici-Zugang für KI-Assistenten, kein Anmeldecode)
import { Download } from "lucide-react";
import { exportUrls } from "./lernstand/api";

export function ClassCodesLink({ classId }: { classId: string }) {
  return (
    <p className="muted small-print">
      <a href={exportUrls.classCodes(classId)} download><Download size={15} aria-hidden="true" /> Liste mit Codes herunterladen</a>
      {" "}(Name und Code je Schüler:in. Der Code bleibt für jedes Kind gleich, deshalb ist die Liste auch ohne Namen nicht anonym.)
    </p>
  );
}
