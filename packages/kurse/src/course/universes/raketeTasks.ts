import type { Task } from "../engine.ts";
import { raketeFlugTasks } from "./raketeTasksFlug.ts";
import { raketeAusweichenTasks } from "./raketeTasksAusweichen.ts";
import { raketeFunkTasks } from "./raketeTasksFunk.ts";
import { raketeKryptoTasks } from "./raketeTasksKrypto.ts";

export {
  raketeFlugTasks,
  raketeAusweichenTasks,
  raketeFunkTasks,
  raketeKryptoTasks,
};

/**
 * Alle Aufgaben der Rakete in Kapitelreihenfolge: Kurs durchs Asteroidenfeld, Sensoren und
 * Ausweichmanöver, Der Funkraum, Geheime Funksprüche.
 */
export const raketeTasks: Task[] = [
  ...raketeFlugTasks,
  ...raketeAusweichenTasks,
  ...raketeFunkTasks,
  ...raketeKryptoTasks,
];
