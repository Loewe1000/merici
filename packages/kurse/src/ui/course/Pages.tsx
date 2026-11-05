// Einstieg der Kurs-Übersichten (wird von App.tsx nachgeladen, damit Üben und Lehrkraft-Bereich klein bleiben).
import type { Route } from "@app/src/ui/router";
import { ChapterPage, CoursesPage, WorldPage } from "./Overview";

export default function CoursePages({ route, userId }: { route: Route; userId: string }) {
  if (route.name === "courseWorld") return <WorldPage key={route.world} userId={userId} world={route.world} />;
  if (route.name === "courseChapter") return <ChapterPage key={route.chapterId} userId={userId} world={route.world} chapterId={route.chapterId} />;
  return <CoursesPage userId={userId} />;
}
