// Kursseiten mit den Kursen dieser App. Wird nachgeladen.
import { lazy } from "react";
import { KursSeite, type KursExtra, type LevelAnsichten } from "@schule/kurse/src/ui/kinderkurs/KursSeite";
import { KURSE } from "./kurse";
import { SPIELE } from "./spielwerk/spiele";
import { STUFENSPIELE, zuZweitSpiel } from "./stufenspiele/stufenspiele";

const Murmelbahn = lazy(() => import("./murmelbahn/Murmelbahn").then((m) => ({ default: m.Murmelbahn })));
const Lernspiel = lazy(() => import("./spielwerk/Lernspiel").then((m) => ({ default: m.Lernspiel })));
const Stufenspiel = lazy(() => import("./stufenspiele/Stufenspiel").then((m) => ({ default: m.Stufenspiel })));
const ZuZweit = lazy(() => import("./stufenspiele/ZuZweit").then((m) => ({ default: m.ZuZweit })));
const ansichten: LevelAnsichten = {
  ...Object.fromEntries(SPIELE.map((k) => [k.id, Lernspiel])),
  ...Object.fromEntries(STUFENSPIELE.map((k) => [k.id, Stufenspiel])),
  ...Object.fromEntries(KURSE.filter((k) => k.id.startsWith("murmelbahn-")).map((k) => [k.id, Murmelbahn])),
  "term-transporter": lazy(() => import("./term-transporter/TermTransporter").then((m) => ({ default: m.TermTransporter }))),
};

const extras: Readonly<Record<string, KursExtra>> = {
  ...Object.fromEntries(STUFENSPIELE.filter((k) => zuZweitSpiel(k.id)).map((k) => [k.id, {
    id: "zu-zweit", titel: "Zu zweit spielen", text: "Gegeneinander an zwei Geräten.", Ansicht: ZuZweit,
  }])),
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
