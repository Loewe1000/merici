import type { Task } from "../engine.ts";
import { raketeFlugTasks } from "./raketeTasksFlug.ts";
import { raketeAusweichenTasks } from "./raketeTasksAusweichen.ts";
import { raketeFunkTasks } from "./raketeTasksFunk.ts";
import { raketeKryptoTasks } from "./raketeTasksKrypto.ts";
import { raketeSicherTasks } from "./raketeTasksSicher.ts";

export {
  raketeFlugTasks,
  raketeAusweichenTasks,
  raketeFunkTasks,
  raketeKryptoTasks,
  raketeSicherTasks,
};

/**
 * Alle Aufgaben der Rakete in Kapitelreihenfolge: Kurs durchs Asteroidenfeld, Sensoren und
 * Ausweichmanöver, Der Funkraum, Geheime Funksprüche, Sparsam und sicher funken.
 */
export const raketeTasks: Task[] = [
  ...raketeFlugTasks,
  ...raketeAusweichenTasks,
  ...raketeFunkTasks,
  ...raketeKryptoTasks,
  ...raketeSicherTasks,
];
