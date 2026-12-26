// Einstellungen eines Kurses für eine Klasse (Kopf der Kursseite der Lehrkraft), zum Beispiel „Brüche über 1“. Welche es gibt, meldet der
// Kurs an (shared/kurs-einstellung.ts). „Kind wählt“ heißt: nichts festgelegt. Gilt für die ganze Klasse.
import { useId, useRef, useState } from "react";
import { errorMessage } from "@app/src/api";
import { formatClassName } from "@schule/kern/src/ui/common";
import { Segment } from "@schule/kern/src/ui/controls";
import type { KursEinstellung, KursWerte } from "../../shared/kurs-einstellung";
import { courseTeacherApi } from "./api";

/** „1 1/3“ mit echtem Bruchstrich, alles andere als Text */
function Beispiel({ text }: { text: string }) {
  const [, ganz, z, n] = /^(?:(\d+) )?(\d+)\/(\d+)$/.exec(text) ?? [];
  if (!z) return <span className="tc-einst-beispiel">{text}</span>;
  return (
    <span className="tc-einst-beispiel">
      <span className="visually-hidden">, Beispiel {text}</span>
      <span aria-hidden="true" className="tc-einst-zahl">{ganz}<span className="tc-einst-bruch"><span>{z}</span><span>{n}</span></span></span>
    </span>
  );
}

interface Props {
  /** null: keine Klasse gewählt, dann nur ein Hinweis */
  klasse: { id: string; name: string } | null;
  courseId: string;
  einstellungen: readonly KursEinstellung[];
  /** festgelegte Werte dieses Kurses */
  werte: Readonly<Record<string, string>>;
  onChanged: (settings: KursWerte) => void;
}

export function KursEinstellungen({ einstellungen, ...rest }: Props) {
  return einstellungen.map((einstellung) => <Auswahl key={einstellung.id} einstellung={einstellung} {...rest} />);
}

/** Leerer Wert = „Kind wählt“ */
function Auswahl({ klasse, courseId, einstellung, werte, onChanged }: Omit<Props, "einstellungen"> & { einstellung: KursEinstellung }) {
  const id = useId();
  /** angetippt, aber noch nicht gespeichert: Die Auswahl zeigt es sofort */
  const [wunsch, setWunsch] = useState<string | null>(null);
  const ziel = useRef<string | null>(null);
  const [meldung, setMeldung] = useState<{ text: string; fehler?: boolean } | null>(null);

  async function setze(classId: string, name: string, neu: string) {
    const laeuft = ziel.current !== null;
    ziel.current = neu;
    setWunsch(neu);
    setMeldung(null);
    if (laeuft) return; // wird unten nachgereicht: Der letzte Klick gilt
    let ergebnis: typeof meldung, wert: string;
    do {
      wert = ziel.current ?? neu;
      try {
        onChanged((await courseTeacherApi.setting(classId, { courseId, settingId: einstellung.id, value: wert || null })).settings);
        ergebnis = { text: `Gespeichert für ${name}: ${einstellung.werte.find((w) => w.id === wert)?.titel ?? "Das Kind wählt"}.` };
      } catch (err) {
        ergebnis = { text: `Nicht gespeichert. ${errorMessage(err)}`, fehler: true };
      }
    } while (ziel.current !== wert);
    ziel.current = null;
    setWunsch(null);
    setMeldung(ergebnis);
  }

  return (
    <div className="tc-einst">
      <span className="tc-einst-titel" id={id}>{einstellung.titel}</span>
      {klasse ? (
        <>
          <Segment
            size="sm"
            className="tc-einst-wahl"
            aria-labelledby={id}
            value={wunsch ?? werte[einstellung.id] ?? ""}
            options={[{ value: "", label: "Kind wählt" }, ...einstellung.werte.map((wert) => ({ value: wert.id, label: <>{wert.titel}{wert.beispiel && <Beispiel text={wert.beispiel} />}</> }))]}
            onChange={(wert) => void setze(klasse.id, formatClassName(klasse.name), wert)}
          />
          {/* feste Zeile, damit beim Speichern nichts springt */}
          <p className={"tc-einst-meldung" + (meldung?.fehler ? " fehler" : "")} role="status">{meldung?.text}</p>
        </>
      ) : <span className="muted">Wähle oben eine Klasse, um das festzulegen. Sonst wählt das Kind.</span>}
    </div>
  );
}
