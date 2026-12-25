// Kursseiten mit den Kursen dieser App. Wird nachgeladen.
import { lazy } from "react";
import { KursSeite, type KursExtra, type LevelAnsichten } from "@schule/kurse/src/ui/kinderkurs/KursSeite";
import { KURSE } from "./kurse";
import { SPIELE } from "./spielwerk/spiele";

const Murmelbahn = lazy(() => import("./murmelbahn/Murmelbahn").then((m) => ({ default: m.Murmelbahn })));
const Lernspiel = lazy(() => import("./spielwerk/Lernspiel").then((m) => ({ default: m.Lernspiel })));
const ansichten: LevelAnsichten = {
  ...Object.fromEntries(SPIELE.map((k) => [k.id, Lernspiel])),
  ...Object.fromEntries(KURSE.filter((k) => k.id.startsWith("murmelbahn-")).map((k) => [k.id, Murmelbahn])),
  "term-transporter": lazy(() => import("./term-transporter/TermTransporter").then((m) => ({ default: m.TermTransporter }))),
};

const extras: Readonly<Record<string, KursExtra>> = {
  "term-transporter": {
    id: "zu-zweit",
    titel: "Zu zweit spielen",
    text: "Fünf Spiele an zwei Geräten, gegeneinander oder miteinander.",
    Ansicht: lazy(() => import("./term-transporter/ZuZweit").then((m) => ({ default: m.ZuZweit }))),
  },
};

export function KurseMathe(props: { kurs?: string; level?: string; jahrgaenge?: readonly number[] | null; lehrkraft?: boolean }) {
  // Zu zweit geht nur mit Konto: Der Server bringt Kinder einer Klasse zusammen
  const angemeldet = props.lehrkraft || !!props.jahrgaenge;
  return <KursSeite kurse={KURSE} ansichten={ansichten} extras={angemeldet ? extras : undefined} {...props} />;
}
