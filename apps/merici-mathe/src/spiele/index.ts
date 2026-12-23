// Lernspiele von Merici Mathe (Abschnitt „Knobeln und Spielen“ je Kapitel). Plan: docs/plan-knobeln/.
// Hier stehen nur Regeln und Angaben (ohne React), damit Browser und Server dieselbe Liste kennen. Die Oberfläche meldet
// src/spiele/ui/index.ts an. Ein Spiel = eine Übung im Katalog (ID „spiel-…“) im Abschnitt „Knobeln und Spielen“.
import { registriereSpiele, type SpielAnmeldung } from "@schule/kern/src/spiele";
import { ZIELSCHUSS_SPIELE } from "./zielschuss-spiele";
import { ZUGSPIELE_MATHE } from "./zugspiele";
import { BINGO_SPIELE } from "./bingo-spiele";
import { KURVENFLUG_SPIELE } from "./kurvenflug-spiele";
import { PAARE_SPIELE } from "./paare-spiele";
import { DOMINO_SPIELE } from "./domino-spiele";
import { ZUFALLSLABOR_SPIELE } from "./zufallslabor-spiele";
import { SPIELE_K10_3457 } from "./spiele-k10-3457";
import { Q_SPIELE_1_5 } from "./q-spiele-1-5";
import { KNOBEL_K6_SPIELE } from "./knobel-k6-spiele";
import { KLASSE5_SPIELE } from "./klasse5-spiele";
import { KL11_SPIELE } from "./kl11-spiele";
import { SPIELE_KLASSE_9_10 } from "./spiele-klasse-9-10";
import { GEOMETRIE_SPIELE } from "./geometrie-spiele";

import { Q_SPIELE } from "./q-spiele";
import { FALTWERKSTATT } from "./faltwerkstatt";
import { UBOOT_SPIELE } from "./uboot";

export const MATHE_SPIELE: SpielAnmeldung[] = [];

MATHE_SPIELE.push(...ZUGSPIELE_MATHE);
MATHE_SPIELE.push(...BINGO_SPIELE);
MATHE_SPIELE.push(...KURVENFLUG_SPIELE);
MATHE_SPIELE.push(...ZIELSCHUSS_SPIELE);
MATHE_SPIELE.push(...PAARE_SPIELE);
MATHE_SPIELE.push(...DOMINO_SPIELE);
MATHE_SPIELE.push(...ZUFALLSLABOR_SPIELE);
MATHE_SPIELE.push(...SPIELE_K10_3457);
MATHE_SPIELE.push(...Q_SPIELE_1_5);
MATHE_SPIELE.push(...KNOBEL_K6_SPIELE);
MATHE_SPIELE.push(...KLASSE5_SPIELE);
MATHE_SPIELE.push(...KL11_SPIELE);
MATHE_SPIELE.push(...SPIELE_KLASSE_9_10);
MATHE_SPIELE.push(...GEOMETRIE_SPIELE);
MATHE_SPIELE.push(...Q_SPIELE);
MATHE_SPIELE.push(FALTWERKSTATT);
MATHE_SPIELE.push(...UBOOT_SPIELE);
registriereSpiele(MATHE_SPIELE);
