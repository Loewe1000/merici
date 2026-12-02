// Jahrgang 12/13 · Kapitel 8 (gA und eA): 8.1 Zufallsgröße/Erwartungswert, 8.2 Pfadregel
// Siehe docs/KATALOG-KLASSE-12.md, docs/EAGA.md und scratchpad q/DESIGN-KAP8.md.

import type { BlockDef } from "../types";
import { pruefenBlock } from "./util-k12-k8a-v1";
import { aufstellenBlock, saeulenBlock } from "./util-k12-k8a-v2";
import { haeufigkeitBlock, ereignisBlock } from "./util-k12-k8a-v3";
import { berechnenBlock, deutenBlock, fairesBlock } from "./util-k12-k8a-e1";
import { ergebnismengeBlock, schnittBlock, mindestensBlock } from "./util-k12-k8a-p1";
import { zaehlenBlock, verteilungBlock } from "./util-k12-k8a-p2";
import { erwartungswertBlock, gewinnspielBlock } from "./util-k12-k8a-p3";

export const k12VerteilungBaumBlocks: BlockDef[] = [pruefenBlock, aufstellenBlock, saeulenBlock, haeufigkeitBlock, ereignisBlock, berechnenBlock, deutenBlock, fairesBlock, ergebnismengeBlock, schnittBlock, mindestensBlock, zaehlenBlock, verteilungBlock, erwartungswertBlock, gewinnspielBlock];
