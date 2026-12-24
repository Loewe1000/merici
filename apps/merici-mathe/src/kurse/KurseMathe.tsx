// Kursseiten mit den Kursen dieser App. Wird nachgeladen.
import { lazy } from "react";
import { KursSeite, type LevelAnsichten } from "@schule/kurse/src/ui/kinderkurs/KursSeite";
import { KURSE } from "./kurse";

const ansichten: LevelAnsichten = {
  "term-transporter": lazy(() => import("./term-transporter/TermTransporter").then((m) => ({ default: m.TermTransporter }))),
};

export function KurseMathe(props: { kurs?: string; level?: string; jahrgaenge?: readonly number[] | null; lehrkraft?: boolean }) {
  return <KursSeite kurse={KURSE} ansichten={ansichten} {...props} />;
}
