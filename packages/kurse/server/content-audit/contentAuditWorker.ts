import { parentPort, workerData } from "node:worker_threads";
import { measureRuntime, type RuntimeRequest } from "./contentAuditRuntime.ts";

parentPort?.postMessage(measureRuntime(workerData as RuntimeRequest));
