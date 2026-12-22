// „Kind öffnen“ im Kopf der Klassenseite: Namen der Klasse filtern, mit Pfeiltasten und Eingabe (oder Antippen) zur Seite
// des Kindes. Breit ein Suchfeld, schmal (unter 900 px) ein Lupen-Knopf, der es aufklappt.
import { useEffect, useId, useMemo, useState, type KeyboardEvent } from "react";
import { Search } from "lucide-react";
import { href, navigate } from "@app/src/ui/router";
import { BEGRIFF } from "../shared/begriffe";
import { Pop } from "./layout";
import "./kid-search.css";

interface Kid { id: string; name: string }

const fold = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("de");

function KidField({ classId, students, inline, onDone }: { classId: string; students: readonly Kid[]; inline: boolean; onDone?: () => void }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  // eingebettet im Aufklapp-Feld ist die Liste immer da; im Kopf nur, solange das Feld benutzt wird
  const [open, setOpen] = useState(!inline);
  const listId = useId();
  const sorted = useMemo(() => [...students].sort((a, b) => a.name.localeCompare(b.name, "de")), [students]);
  const hits = useMemo(() => { const needle = fold(query.trim()); return needle ? sorted.filter((kid) => fold(kid.name).includes(needle)) : sorted; }, [sorted, query]);
  const current = Math.min(active, hits.length - 1);
  useEffect(() => { if (open && current >= 0) document.getElementById(`${listId}-${current}`)?.scrollIntoView({ block: "nearest" }); }, [open, current, listId]);

  const choose = (kid: Kid) => {
    setOpen(false);
    setQuery("");
    onDone?.();
    navigate(href.teacherStudent(classId, kid.id, "kapitel", "alle", { from: { kind: "ueberblick" } }));
  };
  const onKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) { setOpen(true); return; }
      if (hits.length) setActive((current + (event.key === "ArrowDown" ? 1 : -1) + hits.length) % hits.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (open && hits[current]) choose(hits[current]);
    } else if (event.key === "Escape" && inline && open) {
      setOpen(false);
      setQuery("");
    }
  };

  return (
    <div className="kid-search-field">
      <label className="kid-search-box">
        <Search size={18} aria-hidden="true" />
        <input
          type="search"
          role="combobox"
          aria-label={`${BEGRIFF.schuelerin} öffnen`}
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && current >= 0 ? `${listId}-${current}` : undefined}
          autoComplete="off"
          autoFocus={!inline}
          placeholder={`${BEGRIFF.schuelerin} suchen`}
          value={query}
          onChange={(event) => { setQuery(event.target.value); setActive(0); setOpen(true); }}
          onFocus={() => { setActive(0); setOpen(true); }}
          onClick={() => setOpen(true)}
          onBlur={() => { if (inline) setOpen(false); }}
          onKeyDown={onKey}
        />
      </label>
      {open && (
        <ul id={listId} className="kid-search-list" role="listbox" aria-label={BEGRIFF.schuelerinnen}>
          {hits.map((kid, index) => (
            <li
              key={kid.id}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === current}
              className={"kid-search-option" + (index === current ? " on" : "")}
              // das Feld behält den Fokus, sonst schließt die Liste vor dem Klick
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(kid)}
            >
              {kid.name}
            </li>
          ))}
          {!hits.length && <li className="kid-search-none" role="presentation">Niemand gefunden</li>}
        </ul>
      )}
    </div>
  );
}

export function KidSearch({ classId, students }: { classId: string; students: readonly Kid[] }) {
  if (!students.length) return null;
  return (
    <>
      <span className="kid-search-wide"><KidField key={classId} classId={classId} students={students} inline /></span>
      <span className="kid-search-narrow">
        <Pop label={`${BEGRIFF.schuelerin} öffnen`} className="kid-search-pop" button={<Search size={20} aria-hidden="true" />}>
          {(close) => <KidField key={classId} classId={classId} students={students} inline={false} onDone={close} />}
        </Pop>
      </span>
    </>
  );
}
