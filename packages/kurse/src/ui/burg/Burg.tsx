/**
 * Crypto-Castle: die Seite eines Bereichs in Merici. Sie zeigt den Stand und öffnet das Spiel im selben Tab (eigene Seite, packages/crypto-castle).
 * Lehrkräfte bekommen dazu die Übersicht ihrer Klassen, die Fundstücke als PDF und die Lösungen.
 */
import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, EyeOff, FileText, KeyRound, Laptop, ListChecks, Play, Users } from "lucide-react";
import { apiRequest } from "@app/src/api";
import { ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { useKursMelden, type KursStelle } from "@schule/kern/src/ui/useKursMelden";
import { mitBasis } from "@schule/kern/src/basis";
import type { BurgBereichId } from "../../burg/ids";
import { BURG_TEXT } from "../../burg/texte";
import type { BurgUebersicht } from "../../shared/burg-types";
import { Button, ButtonLink, IconButton, Meter, MoreMenu, Segmented, useToast } from "../course/ds";
import KlasseFenster from "./KlasseFenster";
import ThemenFenster from "./ThemenFenster";
import "./burg.css";

/** n: beim ersten Mal „csa“ (alle Kapitel neu, mit Erklärungen) oder „0“ (üben); danach weiß es der Spielstand */
const spielAdresse = (ordner: string, bereich: BurgBereichId, n: "" | "csa" | "0") => mitBasis(`/${ordner}index.html?konto=${bereich}${n && `&n=${n}`}`);
/** Ohne Maus lässt sich die Figur nicht steuern */
const ohneMaus = () => typeof matchMedia === "function" && !matchMedia("(any-pointer: fine)").matches;

export default function Burg({ bereich, stelle, titel, lehrkraft, onBack }: { bereich: BurgBereichId; stelle: Omit<KursStelle, "art">; titel: string; lehrkraft: boolean; onBack: () => void }) {
  const [daten, setDaten] = useState<BurgUebersicht | null>(null);
  const [fehler, setFehler] = useState("");
  const [art, setArt] = useState<"neu" | "ueben">("neu");
  const [fenster, setFenster] = useState<"klasse" | "themen" | null>(null);
  const toast = useToast();
  const { oeffne: melde, dialog } = useKursMelden(lehrkraft ? "lehrkraft" : "kind");
  const laden = useCallback(() => {
    setFehler("");
    apiRequest<BurgUebersicht>("GET", "/api/burg", undefined, { cache: "no-store" }).then(setDaten).catch((e: Error) => setFehler(e.message));
  }, []);
  useEffect(() => {
    laden();
    // Zurück aus dem Spiel über den Zurück-Knopf des Browsers: Die Seite kommt aus dem Speicher, der Stand ist alt
    const wieder = (e: PageTransitionEvent) => { if (e.persisted) laden(); };
    window.addEventListener("pageshow", wieder);
    return () => window.removeEventListener("pageshow", wieder);
  }, [laden]);

  const plan = daten?.plaene[bereich];
  const stand = daten?.staende[bereich];
  return (
    <main className="ui-page ui-page--narrow burg" id="main">
      <header className="burg-kopf">
        <IconButton label="Zurück zum Kurs" onClick={onBack}><ChevronLeft size={24} aria-hidden="true" /></IconButton>
        <div><p className="ui-kicker">Crypto-Castle</p><h1>{titel}</h1></div>
        <MoreMenu label="Mehr" items={[{ label: "Fehler melden", onSelect: () => melde({ ...stelle, art: "spiel" }) }]} />
      </header>
      {dialog}
      <img className="burg-bild" src={mitBasis("/welten/burg.webp")} alt="" width={1280} height={800} />
      <p className="ui-text">{BURG_TEXT[bereich]}</p>
      {fehler && <ErrorBox message={fehler} onRetry={laden} />}
      {!daten && !fehler && <Loading />}
      {daten && !stand && <div className="ui-notice ui-notice--info"><span>Diesen Bereich hat deine Lehrkraft noch nicht freigegeben.</span></div>}
      {daten && stand && plan && (
        <>
          <section className="burg-stand" aria-label="Dein Stand">
            <Meter value={stand.geloest} total={stand.von} unit="Aufgaben gelöst" />
            <p className="ui-meta">{stand.geschafft ? "Geschafft! Du kannst dich weiter umsehen oder in der Burg neu beginnen." : stand.dran && stand.zuletzt ? `Als Nächstes: ${stand.dran}` : `Dauert ungefähr ${zeit(art === "neu" ? plan.neu : plan.ueben)}. Du kannst jederzeit aufhören, dein Stand bleibt gespeichert.`}</p>
            {bereich !== "burg-hoehle" && <p className="ui-meta">Themen: {plan.themen.join(" · ")}</p>}
          </section>
          {!stand.zuletzt && (
            <section className="burg-art">
              <Segmented label="Wie möchtest du spielen?" value={art} onChange={setArt} options={[{ id: "neu", label: "Neu lernen" }, { id: "ueben", label: "Üben" }]} />
              <p className="ui-meta">{art === "neu" ? "Die Burg erklärt dir alles, was du brauchst, bevor du es anwendest." : "Du kennst die Verfahren schon. Die Erklärungen stehen nur zum Nachschlagen im Notizbuch."}</p>
            </section>
          )}
          {ohneMaus() && <div className="ui-notice ui-notice--info"><Laptop size={20} aria-hidden="true" /><span>Für die Burg brauchst du einen Computer mit Maus und Tastatur. Melde dich dort in Merici an und öffne diese Seite.</span></div>}
          <ButtonLink variant="primary" size="big" icon={<Play size={20} aria-hidden="true" />} href={spielAdresse(daten.ordner, bereich, stand.zuletzt ? "" : art === "ueben" ? "0" : "csa")}>{stand.geschafft ? "Burg ansehen" : stand.zuletzt ? "Weiterspielen" : "Losgehen"}</ButtonLink>
        </>
      )}
      {lehrkraft && daten && plan && (
        <section className="ui-section burg-lehrkraft">
          <h2>Für Lehrkräfte</h2>
          {daten.abgewaehlt.includes(bereich) && <div className="ui-notice ui-notice--info"><EyeOff size={20} aria-hidden="true" /><span>Diesen Bereich hast du abgewählt. Deine Klassen sehen ihn nicht, du kannst ihn trotzdem ausprobieren.</span></div>}
          <p className="ui-meta">Im Spiel findest du unter „Spielstand“ das Lehrkraft-Werkzeug. Damit springst du zu jeder Station, gespeichert wird dabei nichts. Die Kinder füllen in der Burg Fundstücke aus, am iPad oder auf Papier. Was dabei ist, wählst du je Klasse. Du selbst spielst alle Themen deiner Klassen.</p>
          <div className="burg-knoepfe">
            <Button icon={<ListChecks size={18} aria-hidden="true" />} onClick={() => setFenster("themen")}>{bereich === "burg-hoehle" ? "Bereiche und Themen" : "Themen wählen"}</Button>
            <Button icon={<Users size={18} aria-hidden="true" />} onClick={() => setFenster("klasse")}>Stand der Klasse</Button>
            {plan.fundstuecke.map((nr) => <ButtonLink key={nr} target="_blank" rel="noreferrer" icon={<FileText size={18} aria-hidden="true" />} href={mitBasis(`/${daten.ordner}fund/${nr}.pdf`)}>Fundstück {nr[1]}</ButtonLink>)}
            <ButtonLink target="_blank" rel="noreferrer" icon={<KeyRound size={18} aria-hidden="true" />} href={mitBasis("/api/burg/loesungen.pdf")}>Lösungen</ButtonLink>
          </div>
        </section>
      )}
      <p className="ui-meta burg-quelle">Nach dem Escape-Room „The Mystery of Crypto-Castle“ von Tobias Fuchs und Dr. Wolfgang Pfeffer, Lizenz CC BY-NC-SA 4.0.</p>
      {fenster === "klasse" && <KlasseFenster bereich={bereich} titel={titel} onClose={() => setFenster(null)} />}
      {fenster === "themen" && <ThemenFenster nur={bereich === "burg-hoehle" ? undefined : bereich} onClose={() => setFenster(null)} onDone={(_, text) => { setFenster(null); toast.show({ text }); laden(); }} />}
    </main>
  );
}

const zeit = (minuten: number) => { const h = Math.round(minuten / 30) / 2; return h < 1 ? "eine halbe Stunde" : h === 1 ? "eine Stunde" : `${String(h).replace(".", ",")} Stunden`; };
