// Seite einer Spiel-Übung (Abschnitt „Knobeln und Spielen“): zeigt das Einzelspiel statt der Stufenwahl der Übungen.
// Bewusst eigene Datei: Spiele haben keinen Player und keine Server-Pause. Diese Datei und src/spiele/** laden nichts aus
// pause.tsx und rufen keine Pause-Anfragen (Test: src/spiele/anbindung.test.ts). Im Spiel heißt das Anhalten „Spiel anhalten“ (P oder Esc),
// die Server-Pause der Übungen heißt weiter „Pause der Übung“.
import type { ReactNode } from "react";
import { SpielBereich } from "@schule/kern/src/ui/spiele/SpielBereich";
import { spielZuBlock } from "@schule/kern/src/spiele";
import { BackLink } from "@schule/kern/src/ui/layout";
import { Breadcrumb } from "@schule/kern/src/ui/common";
import { draftsVisible, isDraftBlockId, locateBlock } from "../content";
import { href } from "./router";
import { RichText } from "./content/richText";
import "../spiele/ui";

export function SpielSeite({ blockId, role, back }: { blockId: string; role: "student" | "teacher"; /** aus einer Klasse geöffnet: Rückweg statt Brotkrume */ back?: { href: string; label: string } }) {
  const location = locateBlock(blockId);
  const spiel = spielZuBlock(blockId);
  const shell = (className: string, children: ReactNode) => (back ? <div className="block-in-class">{children}</div> : <main className={className}>{children}</main>);
  const crumbs = (items: Parameters<typeof Breadcrumb>[0]["items"]) => (back ? <BackLink href={back.href} label={back.label} /> : <Breadcrumb items={items} />);
  // Entwurf: für Kinder, die Kindersicht und Lehrkräfte ohne Recht wie eine unbekannte Übung
  if (!location || !spiel || (isDraftBlockId(blockId) && !(role === "teacher" && draftsVisible()))) {
    return shell("page narrow", <>{crumbs([{ label: "Übungen", href: href.home() }])}<p className="calm-note">Diese Übung ist gerade nicht verfügbar.</p></>);
  }
  const { chapter, section, block } = location;
  return shell("page" + (role === "student" ? " kid-page" : ""), (
    <>
      {crumbs([
        { label: "Übungen", href: role === "teacher" ? href.tryout() : href.home() },
        { label: `Kapitel ${chapter.number}`, href: href.chapter(chapter.id) },
        { label: section.number ? `${section.number} ${section.title}` : section.title, href: href.chapter(chapter.id) },
      ])}
      <div className="spiel-seite">
        <h1 className="block-title"><RichText text={block.title} /></h1>
        <p className="block-description"><RichText text={block.description} /></p>
        <SpielBereich spiel={spiel} angemeldet={role === "student" || role === "teacher"} />
      </div>
    </>
  ));
}
