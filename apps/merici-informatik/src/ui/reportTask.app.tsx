// Weiche: Aufgabenansicht einer Meldung in der Verwaltung. Gemeinsam mit Musik in packages/luecken (ui/reports/ReportTask.tsx);
// hier kommt dazu, wie frühere Aufgaben der Informatik in die Schritte-Form kommen.
import { lueckenReportTeile } from "@schule/luecken/src/ui/reports/ReportTask";
import { gemeinsameForm } from "../content/kodier/luecken";
import type { Report } from "../shared/api-types";

/** Beschriftung der Kennung in den Rohdaten */
export const RAW_ID_LABEL = "Übung";

export const { ReportTaskView, ReportFocus, compareOf, canCompare, FOCUS_SHOWS_TASK } = lueckenReportTeile<Report>(gemeinsameForm);
