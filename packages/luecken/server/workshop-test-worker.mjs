// Startdatei des Prüflauf-Kindprozesses (server/workshop-test-runner.ts). Der Kindprozess erbt die tsx-Lader des Servers
// nicht, darum meldet sich tsx hier selbst an und lädt dann die eigentliche TypeScript-Datei.
import { register } from "tsx/esm/api";

register();
await import("./workshop-test-worker.ts");
