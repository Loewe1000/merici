// „Weiter im Kurs“ auf der Startseite: das nächste offene Pflicht-Level, wenn ein Kurs offen ist (sonst nichts).
import { useEffect, useState } from "react";
import { ChevronRight, Compass } from "lucide-react";
import { apiRequest } from "@app/src/api";
import { href } from "@app/src/ui/router";
import "./course-continue.css";

interface Next { taskId: string; title: string; chapterTitle: string; course: string; number: number }

export function CourseContinue() {
  const [next, setNext] = useState<Next | null>(null);
  useEffect(() => {
    let live = true;
    apiRequest<{ next: Next | null }>("GET", "/api/course/next", undefined, { headers: { "X-Figur": "nutrotto" } })
      .then((answer) => { if (live) setNext(answer.next); })
      .catch(() => { /* Kurse sind freiwillig: ohne Antwort bleibt der Bereich weg */ });
    return () => { live = false; };
  }, []);
  if (!next) return null;
  return (
    <section className="section" aria-labelledby="course-heading">
      <h2 id="course-heading" className="kid-h2">Weiter im Kurs</h2>
      <a className="course-continue" href={href.kursLevel(next.taskId)}>
        <Compass size={28} aria-hidden="true" />
        <span className="course-continue__text">
          <span className="course-continue__title">{next.title}</span>
          <span className="course-continue__sub">{next.chapterTitle ? `Kapitel ${next.number} · ${next.chapterTitle}` : "Nutrottos Garten"}</span>
        </span>
        <ChevronRight className="chapter-chevron" size={22} aria-hidden="true" />
      </a>
    </section>
  );
}
