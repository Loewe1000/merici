// ERZEUGT von scripts/gen-workshop-schema.ts aus src/content/types.ts – nicht von Hand ändern.
// Erlaubte Felder je Knotenart (t) und Lückenart (gap) für den Prüflauf der Aufgaben-Werkstatt.
export const NODE_KEYS: Record<string, readonly string[]> = {
  "arrowdiag": [
    "arrows",
    "keyAs",
    "left",
    "leftName",
    "ovals",
    "right",
    "rightName",
    "t"
  ],
  "balance": [
    "boxLabel",
    "keyAs",
    "left",
    "right",
    "t",
    "tilt"
  ],
  "bars": [
    "axisStep",
    "keyAs",
    "labels",
    "mark",
    "max",
    "orientation",
    "t",
    "title",
    "unit",
    "values"
  ],
  "boxplot": [
    "axis",
    "draw",
    "keyAs",
    "plots",
    "t"
  ],
  "chance": [
    "devices",
    "keyAs",
    "t"
  ],
  "choice": [
    "answer",
    "cardNames",
    "cards",
    "egal",
    "free",
    "keyAs",
    "mistakes",
    "multiple",
    "options",
    "t"
  ],
  "clock": [
    "h",
    "keyAs",
    "label",
    "m",
    "t"
  ],
  "column": [
    "build",
    "entry",
    "follow",
    "keyAs",
    "rows",
    "rules",
    "t",
    "verfahren"
  ],
  "constr": [
    "alt",
    "axes",
    "given",
    "keyAs",
    "prior",
    "show",
    "steps",
    "t"
  ],
  "coord": [
    "angles",
    "areas",
    "circles",
    "compass",
    "connect",
    "dots",
    "draw",
    "graphs",
    "grid",
    "hlines",
    "holes",
    "keyAs",
    "labelGaps",
    "lines",
    "place",
    "points",
    "polygons",
    "rights",
    "sliders",
    "slopes",
    "t",
    "vlines",
    "xLabel",
    "xLabelEvery",
    "xMax",
    "xMin",
    "xPi",
    "xStep",
    "xTicks",
    "yAxis",
    "yLabel",
    "yLabelEvery",
    "yMax",
    "yMin",
    "yNumbers",
    "yStep"
  ],
  "coord3": [
    "angle",
    "angles",
    "axes",
    "cuts",
    "depth",
    "dims",
    "grid",
    "guides",
    "keyAs",
    "lines",
    "noLabels",
    "numbers",
    "parts",
    "planes",
    "points",
    "rights",
    "rotatable",
    "segments",
    "spheres",
    "t",
    "vectors",
    "view"
  ],
  "crossnumber": [
    "across",
    "cells",
    "down",
    "keyAs",
    "numbers",
    "t"
  ],
  "dist": [
    "edges",
    "from",
    "highlight",
    "keyAs",
    "series",
    "showValues",
    "t",
    "to",
    "xLabel",
    "yLabel",
    "yMax",
    "yNumbers"
  ],
  "eqchain": [
    "decimals",
    "eval",
    "frac",
    "input",
    "keyAs",
    "start",
    "t"
  ],
  "figrow": [
    "cols",
    "items",
    "keyAs",
    "phoneCols",
    "t"
  ],
  "figure": [
    "angle",
    "compass",
    "grid",
    "height",
    "items",
    "keyAs",
    "place",
    "t",
    "tool",
    "width"
  ],
  "fourfold": [
    "cells",
    "colHeads",
    "corner",
    "keyAs",
    "rowHeads",
    "sumLabel",
    "t",
    "total"
  ],
  "grid": [
    "caption",
    "cols",
    "connect",
    "filled",
    "keyAs",
    "lines",
    "place",
    "points",
    "polygons",
    "rows",
    "shade",
    "snap",
    "t"
  ],
  "hist": [
    "discrete",
    "draw",
    "edges",
    "gaps",
    "heights",
    "keyAs",
    "marks",
    "t",
    "xLabel",
    "yLabel",
    "yMax",
    "yStep"
  ],
  "image": [
    "align",
    "alt",
    "caption",
    "frame",
    "keyAs",
    "side",
    "src",
    "t",
    "width"
  ],
  "info": [
    "keyAs",
    "show",
    "t",
    "text",
    "title"
  ],
  "map": [
    "from",
    "fromAt",
    "keyAs",
    "lengthCm",
    "scaleLabel",
    "scene",
    "t",
    "to",
    "toAt"
  ],
  "match": [
    "answer",
    "cardNames",
    "heads",
    "keyAs",
    "layout",
    "left",
    "leftCards",
    "mistakes",
    "right",
    "rightCards",
    "rightLabels",
    "t"
  ],
  "math": [
    "align",
    "arcs",
    "detour",
    "groups",
    "keyAs",
    "label",
    "slots",
    "t",
    "tex"
  ],
  "numberline": [
    "arrows",
    "dashed",
    "dots",
    "keyAs",
    "labelGaps",
    "line",
    "marks",
    "point",
    "ranges",
    "rows",
    "scale2",
    "t",
    "unit"
  ],
  "object": [
    "keyAs",
    "label",
    "name",
    "t",
    "width"
  ],
  "opchain": [
    "back",
    "fields",
    "keyAs",
    "ops",
    "t",
    "v",
    "values"
  ],
  "pie": [
    "colors",
    "draw",
    "guides",
    "keyAs",
    "labels",
    "showValues",
    "t",
    "title",
    "values"
  ],
  "placevalue": [
    "columns",
    "commaAfter",
    "keyAs",
    "rows",
    "t"
  ],
  "rule": [
    "keyAs",
    "steps",
    "t",
    "title"
  ],
  "share": [
    "common",
    "keyAs",
    "recipients",
    "shape",
    "t",
    "title",
    "wholes"
  ],
  "sketch": [
    "alt",
    "height",
    "items",
    "keyAs",
    "t",
    "width"
  ],
  "solid3d": [
    "alt",
    "angles",
    "axes",
    "axisNames",
    "columns",
    "cuts",
    "dims",
    "guides",
    "keyAs",
    "lines",
    "noFold",
    "noLabels",
    "numbers",
    "parts",
    "planes",
    "points",
    "rights",
    "rotatable",
    "segments",
    "spheres",
    "spread",
    "t",
    "vectors",
    "view"
  ],
  "solset": [
    "accept",
    "allLabel",
    "answer",
    "decimal",
    "elements",
    "fields",
    "keyAs",
    "lead",
    "lineForm",
    "mistakes",
    "noEmpty",
    "pairs",
    "round",
    "signed",
    "t",
    "tolerance"
  ],
  "sort": [
    "answer",
    "cards",
    "direction",
    "groups",
    "items",
    "keyAs",
    "mistakes",
    "placeHints",
    "t"
  ],
  "strip": [
    "colors",
    "draw",
    "keyAs",
    "labels",
    "scale",
    "scaleMax",
    "showValues",
    "t",
    "title",
    "values"
  ],
  "table": [
    "arrows",
    "chain",
    "copy",
    "even",
    "figHead",
    "figs",
    "head",
    "keyAs",
    "mark",
    "rowHeads",
    "rows",
    "t",
    "wall"
  ],
  "tally": [
    "keyAs",
    "rows",
    "t",
    "title"
  ],
  "text": [
    "bubble",
    "keyAs",
    "parts",
    "t"
  ],
  "tree": [
    "children",
    "endHead",
    "keyAs",
    "pick",
    "root",
    "t"
  ],
  "unitcircle": [
    "angle",
    "angleLabel",
    "keyAs",
    "lines",
    "mirror",
    "point",
    "points",
    "quadrants",
    "range",
    "show",
    "t"
  ],
  "wheel": [
    "keyAs",
    "pointer",
    "sectors",
    "showAngles",
    "t"
  ]
};
export const GAP_KEYS: Record<string, readonly string[]> = {
  "angle": [
    "answer",
    "at",
    "bothSides",
    "clockwise",
    "either",
    "fixedLength",
    "from",
    "gap",
    "label",
    "length",
    "tolerance"
  ],
  "bar": [
    "answer",
    "gap",
    "mistakes",
    "snap"
  ],
  "boxplot": [
    "answer",
    "gap",
    "label",
    "outliers",
    "snap",
    "tolerance"
  ],
  "circle": [
    "center",
    "centerTolerance",
    "gap",
    "label",
    "okRange",
    "r",
    "rMax",
    "rMin",
    "radiusHigh",
    "radiusLow",
    "sameRadiusAs",
    "tolerance"
  ],
  "curve": [
    "abschnitte",
    "achsenAsymptote",
    "answer",
    "bAt",
    "band",
    "fitTo",
    "gap",
    "handles",
    "kind",
    "label",
    "linear",
    "points",
    "snap",
    "snapY",
    "tangent",
    "throughOrigin",
    "tolerance",
    "upToShift",
    "xs",
    "zeros"
  ],
  "equation": [
    "answer",
    "exp",
    "form",
    "fraction",
    "gap",
    "ln",
    "mistakes",
    "powers",
    "roots",
    "vars",
    "width"
  ],
  "gridpoint": [
    "accept",
    "answer",
    "awayFrom",
    "distinctFrom",
    "gap",
    "label",
    "mistakes",
    "onCircles",
    "onLine",
    "rayFrom",
    "tolerance"
  ],
  "hist": [
    "answer",
    "fixed",
    "gap",
    "naive",
    "snap",
    "tolerance"
  ],
  "interval": [
    "answer",
    "form",
    "gap",
    "mistakes",
    "reals",
    "round",
    "union",
    "width"
  ],
  "knobel": [
    "ablauf",
    "anzeige",
    "brett",
    "formeln",
    "gap",
    "loesung",
    "regeln",
    "regelzeile",
    "tippFolgt",
    "tippJeLoesung",
    "ueberraschung",
    "ueberraschungen",
    "verlauf",
    "weiterspielen"
  ],
  "number": [
    "accept",
    "acceptMessage",
    "answer",
    "blank",
    "blankMessage",
    "blankMistake",
    "decimal",
    "distinct",
    "free",
    "gap",
    "ifEmpty",
    "mistakes",
    "money",
    "optional",
    "paste",
    "relTolerance",
    "role",
    "round",
    "roundLabel",
    "roundLenient",
    "roundSlack",
    "sample",
    "signed",
    "stamp",
    "sum",
    "tolerance",
    "unit",
    "width",
    "work"
  ],
  "pie": [
    "answer",
    "gap",
    "live",
    "scale",
    "snap",
    "tolerance"
  ],
  "point": [
    "answer",
    "gap",
    "mistakes",
    "snap",
    "tolerance"
  ],
  "select": [
    "accept",
    "answer",
    "differs",
    "follows",
    "gap",
    "mistakes",
    "options"
  ],
  "shade": [
    "answer",
    "cells",
    "exact",
    "gap",
    "mistakes"
  ],
  "slider": [
    "answer",
    "fn",
    "gap",
    "graphLabel",
    "hintHigh",
    "hintLow",
    "label",
    "max",
    "min",
    "mistakes",
    "start",
    "step",
    "tolerance"
  ],
  "strip": [
    "answer",
    "gap",
    "live",
    "snap",
    "tolerance"
  ],
  "term": [
    "answer",
    "cmd",
    "exact",
    "exp",
    "form",
    "fraction",
    "gap",
    "ln",
    "maxTerms",
    "mistakes",
    "pi",
    "powers",
    "roots",
    "trig",
    "upToConstant",
    "vars",
    "width"
  ],
  "unitpoint": [
    "accept",
    "answer",
    "gap",
    "snap",
    "tolerance"
  ]
};
export const NAMED_KEYS: Record<string, readonly string[]> = {
  "FracInline": [
    "frac"
  ],
  "Mistake": [
    "value",
    "message",
    "remark",
    "near",
    "above",
    "below",
    "why",
    "tag",
    "rule",
    "next",
    "nextShow",
    "row",
    "short",
    "code",
    "groupMessage",
    "mark"
  ],
  "MistakeDetail": [
    "why",
    "tag",
    "rule",
    "next",
    "nextShow",
    "row",
    "short",
    "code",
    "groupMessage",
    "mark"
  ],
  "PowInline": [
    "pow"
  ],
  "Step": [
    "instruction",
    "keyInstruction",
    "paste",
    "showIf",
    "content",
    "hint",
    "hintRetry",
    "explanation",
    "hintShow",
    "hintMore",
    "worked",
    "fullWay"
  ],
  "Task": [
    "blockId",
    "level",
    "intro",
    "steps",
    "key",
    "context",
    "parts",
    "seed",
    "rngState",
    "templateVersion"
  ],
  "WorkedLine": [
    "title",
    "text",
    "calc",
    "show",
    "math"
  ]
};
/** Pflichtfelder je Art ("t:table", "gap:number") */
export const REQUIRED_KEYS: Record<string, readonly string[]> = {
  "gap:angle": [
    "answer",
    "at",
    "from",
    "gap"
  ],
  "gap:bar": [
    "answer",
    "gap"
  ],
  "gap:boxplot": [
    "answer",
    "gap"
  ],
  "gap:circle": [
    "center",
    "gap",
    "r"
  ],
  "gap:curve": [
    "answer",
    "gap",
    "kind"
  ],
  "gap:equation": [
    "answer",
    "gap"
  ],
  "gap:gridpoint": [
    "answer",
    "gap",
    "label"
  ],
  "gap:hist": [
    "answer",
    "gap"
  ],
  "gap:interval": [
    "answer",
    "gap"
  ],
  "gap:knobel": [
    "brett",
    "gap",
    "loesung",
    "regeln"
  ],
  "gap:number": [
    "answer",
    "gap"
  ],
  "gap:pie": [
    "answer",
    "gap"
  ],
  "gap:point": [
    "answer",
    "gap",
    "tolerance"
  ],
  "gap:select": [
    "answer",
    "gap",
    "options"
  ],
  "gap:shade": [
    "answer",
    "cells",
    "gap"
  ],
  "gap:slider": [
    "answer",
    "fn",
    "gap",
    "max",
    "min",
    "start",
    "step"
  ],
  "gap:strip": [
    "answer",
    "gap"
  ],
  "gap:term": [
    "answer",
    "gap"
  ],
  "gap:unitpoint": [
    "answer",
    "gap"
  ],
  "t:arrowdiag": [
    "arrows",
    "left",
    "right",
    "t"
  ],
  "t:balance": [
    "left",
    "right",
    "t"
  ],
  "t:bars": [
    "axisStep",
    "labels",
    "max",
    "orientation",
    "t",
    "values"
  ],
  "t:boxplot": [
    "axis",
    "t"
  ],
  "t:chance": [
    "devices",
    "t"
  ],
  "t:choice": [
    "answer",
    "options",
    "t"
  ],
  "t:clock": [
    "h",
    "m",
    "t"
  ],
  "t:column": [
    "rows",
    "rules",
    "t"
  ],
  "t:constr": [
    "steps",
    "t"
  ],
  "t:coord": [
    "t",
    "xMax",
    "yMax"
  ],
  "t:coord3": [
    "t"
  ],
  "t:crossnumber": [
    "cells",
    "t"
  ],
  "t:dist": [
    "series",
    "t"
  ],
  "t:eqchain": [
    "input",
    "start",
    "t"
  ],
  "t:figrow": [
    "items",
    "t"
  ],
  "t:figure": [
    "height",
    "items",
    "t",
    "width"
  ],
  "t:fourfold": [
    "cells",
    "colHeads",
    "rowHeads",
    "t"
  ],
  "t:grid": [
    "cols",
    "rows",
    "t"
  ],
  "t:hist": [
    "edges",
    "t",
    "yMax",
    "yStep"
  ],
  "t:image": [
    "alt",
    "src",
    "t"
  ],
  "t:info": [
    "t",
    "text",
    "title"
  ],
  "t:map": [
    "from",
    "lengthCm",
    "scaleLabel",
    "t",
    "to"
  ],
  "t:match": [
    "answer",
    "left",
    "right",
    "t"
  ],
  "t:math": [
    "t",
    "tex"
  ],
  "t:numberline": [
    "line",
    "t"
  ],
  "t:object": [
    "name",
    "t"
  ],
  "t:opchain": [
    "back",
    "fields",
    "ops",
    "t",
    "v",
    "values"
  ],
  "t:pie": [
    "labels",
    "t"
  ],
  "t:placevalue": [
    "columns",
    "rows",
    "t"
  ],
  "t:rule": [
    "steps",
    "t",
    "title"
  ],
  "t:share": [
    "shape",
    "t",
    "wholes"
  ],
  "t:sketch": [
    "height",
    "items",
    "t",
    "width"
  ],
  "t:solid3d": [
    "t"
  ],
  "t:solset": [
    "answer",
    "t"
  ],
  "t:sort": [
    "answer",
    "direction",
    "items",
    "t"
  ],
  "t:strip": [
    "labels",
    "t"
  ],
  "t:table": [
    "rows",
    "t"
  ],
  "t:tally": [
    "rows",
    "t"
  ],
  "t:text": [
    "parts",
    "t"
  ],
  "t:tree": [
    "children",
    "t"
  ],
  "t:unitcircle": [
    "t"
  ],
  "t:wheel": [
    "sectors",
    "t"
  ]
};
/** erwartete Grundform je Feld und Art (nur eindeutige Felder) */
export const FIELD_SHAPES: Record<string, Record<string, "array" | "string" | "number" | "boolean" | "object">> = {
  "gap:angle": {
    "answer": "number",
    "at": "array",
    "bothSides": "boolean",
    "clockwise": "boolean",
    "either": "boolean",
    "fixedLength": "number",
    "from": "array",
    "gap": "string",
    "label": "string",
    "length": "number",
    "tolerance": "number"
  },
  "gap:bar": {
    "answer": "number",
    "gap": "string",
    "mistakes": "array",
    "snap": "number"
  },
  "gap:boxplot": {
    "answer": "object",
    "gap": "string",
    "label": "string",
    "outliers": "array",
    "snap": "number",
    "tolerance": "number"
  },
  "gap:circle": {
    "center": "array",
    "centerTolerance": "number",
    "gap": "string",
    "label": "string",
    "okRange": "array",
    "r": "number",
    "radiusHigh": "string",
    "radiusLow": "string",
    "rMax": "number",
    "rMin": "number",
    "sameRadiusAs": "number",
    "tolerance": "number"
  },
  "gap:curve": {
    "abschnitte": "array",
    "achsenAsymptote": "boolean",
    "answer": "object",
    "band": "object",
    "bAt": "number",
    "fitTo": "object",
    "gap": "string",
    "handles": "number",
    "kind": "string",
    "label": "string",
    "linear": "string",
    "points": "array",
    "snap": "number",
    "snapY": "number",
    "tangent": "object",
    "throughOrigin": "boolean",
    "tolerance": "number",
    "upToShift": "boolean",
    "xs": "array",
    "zeros": "array"
  },
  "gap:equation": {
    "answer": "string",
    "exp": "boolean",
    "form": "string",
    "fraction": "boolean",
    "gap": "string",
    "ln": "boolean",
    "mistakes": "array",
    "powers": "boolean",
    "roots": "boolean",
    "vars": "array",
    "width": "number"
  },
  "gap:gridpoint": {
    "accept": "array",
    "answer": "array",
    "awayFrom": "array",
    "distinctFrom": "array",
    "gap": "string",
    "label": "string",
    "mistakes": "array",
    "onCircles": "array",
    "onLine": "array",
    "rayFrom": "array",
    "tolerance": "number"
  },
  "gap:hist": {
    "answer": "array",
    "fixed": "array",
    "gap": "string",
    "naive": "array",
    "snap": "number",
    "tolerance": "number"
  },
  "gap:interval": {
    "answer": "string",
    "form": "string",
    "gap": "string",
    "mistakes": "array",
    "reals": "boolean",
    "round": "boolean",
    "union": "boolean",
    "width": "number"
  },
  "gap:knobel": {
    "ablauf": "object",
    "anzeige": "array",
    "brett": "object",
    "formeln": "boolean",
    "gap": "string",
    "loesung": "object",
    "regeln": "array",
    "regelzeile": "string",
    "tippFolgt": "boolean",
    "tippJeLoesung": "array",
    "ueberraschung": "string",
    "ueberraschungen": "array",
    "verlauf": "object",
    "weiterspielen": "boolean"
  },
  "gap:number": {
    "accept": "string",
    "acceptMessage": "string",
    "answer": "number",
    "blank": "boolean",
    "blankMessage": "string",
    "decimal": "boolean",
    "distinct": "string",
    "free": "boolean",
    "gap": "string",
    "mistakes": "array",
    "money": "boolean",
    "optional": "boolean",
    "paste": "boolean",
    "relTolerance": "number",
    "role": "string",
    "round": "number",
    "roundLabel": "string",
    "roundLenient": "boolean",
    "roundSlack": "number",
    "sample": "number",
    "signed": "boolean",
    "stamp": "string",
    "sum": "object",
    "tolerance": "number",
    "unit": "string",
    "width": "number",
    "work": "boolean"
  },
  "gap:pie": {
    "answer": "array",
    "gap": "string",
    "live": "boolean",
    "scale": "string",
    "snap": "number",
    "tolerance": "number"
  },
  "gap:point": {
    "answer": "number",
    "gap": "string",
    "mistakes": "array",
    "snap": "number",
    "tolerance": "number"
  },
  "gap:select": {
    "accept": "array",
    "answer": "number",
    "gap": "string",
    "mistakes": "array",
    "options": "array"
  },
  "gap:shade": {
    "answer": "number",
    "cells": "array",
    "exact": "array",
    "gap": "string",
    "mistakes": "array"
  },
  "gap:slider": {
    "answer": "number",
    "fn": "string",
    "gap": "string",
    "graphLabel": "string",
    "hintHigh": "string",
    "hintLow": "string",
    "label": "string",
    "max": "number",
    "min": "number",
    "mistakes": "array",
    "start": "number",
    "step": "number",
    "tolerance": "number"
  },
  "gap:strip": {
    "answer": "array",
    "gap": "string",
    "live": "boolean",
    "snap": "number",
    "tolerance": "number"
  },
  "gap:term": {
    "answer": "string",
    "cmd": "object",
    "exact": "boolean",
    "exp": "boolean",
    "form": "string",
    "fraction": "boolean",
    "gap": "string",
    "ln": "boolean",
    "maxTerms": "number",
    "mistakes": "array",
    "pi": "boolean",
    "powers": "boolean",
    "roots": "boolean",
    "trig": "boolean",
    "upToConstant": "boolean",
    "vars": "array",
    "width": "number"
  },
  "gap:unitpoint": {
    "accept": "array",
    "answer": "number",
    "gap": "string",
    "snap": "number",
    "tolerance": "number"
  },
  "t:arrowdiag": {
    "arrows": "array",
    "keyAs": "array",
    "left": "array",
    "leftName": "string",
    "ovals": "boolean",
    "right": "array",
    "rightName": "string",
    "t": "string"
  },
  "t:balance": {
    "boxLabel": "string",
    "keyAs": "array",
    "left": "object",
    "right": "object",
    "t": "string",
    "tilt": "string"
  },
  "t:bars": {
    "axisStep": "number",
    "keyAs": "array",
    "labels": "array",
    "mark": "array",
    "max": "number",
    "orientation": "string",
    "t": "string",
    "title": "string",
    "unit": "string",
    "values": "array"
  },
  "t:boxplot": {
    "axis": "object",
    "draw": "object",
    "keyAs": "array",
    "plots": "array",
    "t": "string"
  },
  "t:chance": {
    "devices": "array",
    "keyAs": "array",
    "t": "string"
  },
  "t:choice": {
    "answer": "array",
    "cardNames": "boolean",
    "cards": "array",
    "egal": "array",
    "free": "boolean",
    "keyAs": "array",
    "mistakes": "array",
    "multiple": "boolean",
    "options": "array",
    "t": "string"
  },
  "t:clock": {
    "h": "number",
    "keyAs": "array",
    "label": "string",
    "m": "number",
    "t": "string"
  },
  "t:column": {
    "build": "boolean",
    "entry": "array",
    "follow": "string",
    "keyAs": "array",
    "rows": "array",
    "rules": "array",
    "t": "string",
    "verfahren": "string"
  },
  "t:constr": {
    "alt": "string",
    "axes": "boolean",
    "given": "array",
    "keyAs": "array",
    "prior": "string",
    "steps": "array",
    "t": "string"
  },
  "t:coord": {
    "angles": "array",
    "areas": "array",
    "circles": "array",
    "compass": "array",
    "connect": "string",
    "dots": "array",
    "draw": "array",
    "graphs": "array",
    "grid": "boolean",
    "hlines": "array",
    "holes": "array",
    "keyAs": "array",
    "labelGaps": "array",
    "lines": "array",
    "place": "array",
    "points": "array",
    "polygons": "array",
    "rights": "array",
    "sliders": "array",
    "slopes": "array",
    "t": "string",
    "vlines": "array",
    "xLabel": "string",
    "xLabelEvery": "number",
    "xMax": "number",
    "xMin": "number",
    "xPi": "number",
    "xStep": "number",
    "xTicks": "array",
    "yAxis": "boolean",
    "yLabel": "string",
    "yLabelEvery": "number",
    "yMax": "number",
    "yMin": "number",
    "yNumbers": "boolean",
    "yStep": "number"
  },
  "t:coord3": {
    "angle": "number",
    "angles": "array",
    "axes": "object",
    "cuts": "array",
    "depth": "number",
    "dims": "array",
    "grid": "boolean",
    "guides": "string",
    "keyAs": "array",
    "lines": "array",
    "noLabels": "boolean",
    "numbers": "boolean",
    "parts": "array",
    "planes": "array",
    "points": "array",
    "rights": "array",
    "rotatable": "boolean",
    "segments": "array",
    "spheres": "array",
    "t": "string",
    "vectors": "array",
    "view": "object"
  },
  "t:crossnumber": {
    "across": "array",
    "cells": "array",
    "down": "array",
    "keyAs": "array",
    "numbers": "array",
    "t": "string"
  },
  "t:dist": {
    "edges": "array",
    "from": "number",
    "highlight": "array",
    "keyAs": "array",
    "series": "array",
    "showValues": "boolean",
    "t": "string",
    "to": "number",
    "xLabel": "string",
    "yLabel": "string",
    "yMax": "number",
    "yNumbers": "boolean"
  },
  "t:eqchain": {
    "decimals": "boolean",
    "eval": "object",
    "frac": "boolean",
    "input": "string",
    "keyAs": "array",
    "start": "string",
    "t": "string"
  },
  "t:figrow": {
    "cols": "number",
    "items": "array",
    "keyAs": "array",
    "phoneCols": "number",
    "t": "string"
  },
  "t:figure": {
    "angle": "object",
    "compass": "array",
    "grid": "boolean",
    "height": "number",
    "items": "array",
    "keyAs": "array",
    "place": "array",
    "t": "string",
    "tool": "string",
    "width": "number"
  },
  "t:fourfold": {
    "cells": "array",
    "colHeads": "array",
    "corner": "string",
    "keyAs": "array",
    "rowHeads": "array",
    "sumLabel": "string",
    "t": "string",
    "total": "number"
  },
  "t:grid": {
    "caption": "string",
    "cols": "number",
    "connect": "string",
    "filled": "array",
    "keyAs": "array",
    "lines": "array",
    "place": "array",
    "points": "array",
    "polygons": "array",
    "rows": "number",
    "shade": "object",
    "snap": "number",
    "t": "string"
  },
  "t:hist": {
    "discrete": "boolean",
    "draw": "object",
    "edges": "array",
    "gaps": "array",
    "heights": "array",
    "keyAs": "array",
    "marks": "array",
    "t": "string",
    "xLabel": "string",
    "yLabel": "string",
    "yMax": "number",
    "yStep": "number"
  },
  "t:image": {
    "align": "string",
    "alt": "string",
    "caption": "string",
    "frame": "boolean",
    "keyAs": "array",
    "side": "boolean",
    "src": "string",
    "t": "string",
    "width": "number"
  },
  "t:info": {
    "keyAs": "array",
    "show": "array",
    "t": "string",
    "text": "array",
    "title": "string"
  },
  "t:map": {
    "from": "string",
    "fromAt": "string",
    "keyAs": "array",
    "lengthCm": "number",
    "scaleLabel": "string",
    "scene": "string",
    "t": "string",
    "to": "string",
    "toAt": "string"
  },
  "t:match": {
    "answer": "array",
    "cardNames": "boolean",
    "heads": "array",
    "keyAs": "array",
    "layout": "string",
    "left": "array",
    "leftCards": "array",
    "mistakes": "array",
    "right": "array",
    "rightCards": "array",
    "rightLabels": "array",
    "t": "string"
  },
  "t:math": {
    "align": "string",
    "arcs": "array",
    "detour": "object",
    "groups": "array",
    "keyAs": "array",
    "label": "string",
    "slots": "array",
    "t": "string",
    "tex": "string"
  },
  "t:numberline": {
    "arrows": "array",
    "dashed": "array",
    "dots": "array",
    "keyAs": "array",
    "labelGaps": "array",
    "line": "object",
    "marks": "array",
    "point": "object",
    "ranges": "array",
    "rows": "array",
    "scale2": "object",
    "t": "string",
    "unit": "string"
  },
  "t:object": {
    "keyAs": "array",
    "label": "string",
    "name": "string",
    "t": "string",
    "width": "number"
  },
  "t:opchain": {
    "back": "array",
    "fields": "array",
    "keyAs": "array",
    "ops": "array",
    "t": "string",
    "v": "string",
    "values": "array"
  },
  "t:pie": {
    "colors": "array",
    "draw": "object",
    "guides": "number",
    "keyAs": "array",
    "labels": "array",
    "showValues": "boolean",
    "t": "string",
    "title": "string",
    "values": "array"
  },
  "t:placevalue": {
    "columns": "array",
    "commaAfter": "number",
    "keyAs": "array",
    "rows": "array",
    "t": "string"
  },
  "t:rule": {
    "keyAs": "array",
    "steps": "array",
    "t": "string",
    "title": "string"
  },
  "t:share": {
    "common": "boolean",
    "keyAs": "array",
    "recipients": "array",
    "shape": "string",
    "t": "string",
    "title": "string",
    "wholes": "array"
  },
  "t:sketch": {
    "alt": "string",
    "height": "number",
    "items": "array",
    "keyAs": "array",
    "t": "string",
    "width": "number"
  },
  "t:solid3d": {
    "alt": "string",
    "angles": "array",
    "axisNames": "array",
    "columns": "number",
    "cuts": "array",
    "dims": "array",
    "guides": "string",
    "keyAs": "array",
    "lines": "array",
    "noFold": "boolean",
    "noLabels": "boolean",
    "numbers": "boolean",
    "parts": "array",
    "planes": "array",
    "points": "array",
    "rights": "array",
    "rotatable": "boolean",
    "segments": "array",
    "spheres": "array",
    "t": "string",
    "vectors": "array",
    "view": "object"
  },
  "t:solset": {
    "accept": "string",
    "decimal": "boolean",
    "elements": "string",
    "fields": "number",
    "keyAs": "array",
    "lead": "string",
    "lineForm": "boolean",
    "mistakes": "array",
    "noEmpty": "boolean",
    "pairs": "boolean",
    "round": "number",
    "signed": "boolean",
    "t": "string",
    "tolerance": "number"
  },
  "t:sort": {
    "answer": "array",
    "cards": "array",
    "direction": "string",
    "groups": "array",
    "items": "array",
    "keyAs": "array",
    "mistakes": "array",
    "placeHints": "array",
    "t": "string"
  },
  "t:strip": {
    "colors": "array",
    "draw": "object",
    "keyAs": "array",
    "labels": "array",
    "scale": "boolean",
    "scaleMax": "number",
    "showValues": "boolean",
    "t": "string",
    "title": "string",
    "values": "array"
  },
  "t:table": {
    "arrows": "object",
    "chain": "object",
    "copy": "boolean",
    "even": "boolean",
    "figHead": "string",
    "figs": "array",
    "head": "array",
    "keyAs": "array",
    "mark": "array",
    "rowHeads": "boolean",
    "rows": "array",
    "t": "string",
    "wall": "boolean"
  },
  "t:tally": {
    "keyAs": "array",
    "rows": "array",
    "t": "string",
    "title": "string"
  },
  "t:text": {
    "bubble": "boolean",
    "keyAs": "array",
    "parts": "array",
    "t": "string"
  },
  "t:tree": {
    "children": "array",
    "endHead": "string",
    "keyAs": "array",
    "pick": "object",
    "root": "string",
    "t": "string"
  },
  "t:unitcircle": {
    "angle": "number",
    "angleLabel": "string",
    "keyAs": "array",
    "lines": "array",
    "mirror": "number",
    "point": "object",
    "points": "array",
    "quadrants": "boolean",
    "range": "array",
    "show": "array",
    "t": "string"
  },
  "t:wheel": {
    "keyAs": "array",
    "pointer": "boolean",
    "sectors": "array",
    "showAngles": "boolean",
    "t": "string"
  }
};
/** Felder eines typischen Fehlers (mistakes[]) je Art */
export const MISTAKE_KEYS_BY_KIND: Record<string, readonly string[]> = {
  "gap:bar": [
    "above",
    "below",
    "code",
    "groupMessage",
    "mark",
    "message",
    "near",
    "next",
    "nextShow",
    "remark",
    "row",
    "rule",
    "short",
    "tag",
    "value",
    "why"
  ],
  "gap:equation": [
    "code",
    "equation",
    "groupMessage",
    "mark",
    "message",
    "next",
    "nextShow",
    "remark",
    "row",
    "rule",
    "short",
    "tag",
    "why"
  ],
  "gap:gridpoint": [
    "at",
    "code",
    "groupMessage",
    "mark",
    "message",
    "next",
    "nextShow",
    "row",
    "rule",
    "short",
    "tag",
    "why"
  ],
  "gap:interval": [
    "code",
    "groupMessage",
    "interval",
    "mark",
    "message",
    "next",
    "nextShow",
    "remark",
    "row",
    "rule",
    "short",
    "tag",
    "why"
  ],
  "gap:number": [
    "above",
    "below",
    "code",
    "groupMessage",
    "mark",
    "message",
    "near",
    "next",
    "nextShow",
    "remark",
    "row",
    "rule",
    "short",
    "tag",
    "value",
    "why"
  ],
  "gap:point": [
    "above",
    "below",
    "code",
    "groupMessage",
    "mark",
    "message",
    "near",
    "next",
    "nextShow",
    "remark",
    "row",
    "rule",
    "short",
    "tag",
    "value",
    "why"
  ],
  "gap:select": [
    "code",
    "groupMessage",
    "mark",
    "message",
    "next",
    "nextShow",
    "option",
    "remark",
    "row",
    "rule",
    "short",
    "tag",
    "why"
  ],
  "gap:shade": [
    "code",
    "count",
    "groupMessage",
    "mark",
    "message",
    "next",
    "nextShow",
    "row",
    "rule",
    "short",
    "tag",
    "why"
  ],
  "gap:slider": [
    "above",
    "below",
    "code",
    "groupMessage",
    "mark",
    "message",
    "near",
    "next",
    "nextShow",
    "remark",
    "row",
    "rule",
    "short",
    "tag",
    "value",
    "why"
  ],
  "gap:term": [
    "code",
    "groupMessage",
    "mark",
    "message",
    "next",
    "nextShow",
    "remark",
    "row",
    "rule",
    "short",
    "tag",
    "term",
    "why"
  ],
  "t:choice": [
    "code",
    "groupMessage",
    "mark",
    "message",
    "next",
    "nextShow",
    "option",
    "row",
    "rule",
    "short",
    "tag",
    "why"
  ],
  "t:match": [
    "code",
    "groupMessage",
    "left",
    "mark",
    "message",
    "next",
    "nextShow",
    "right",
    "row",
    "rule",
    "short",
    "tag",
    "why"
  ],
  "t:solset": [
    "code",
    "groupMessage",
    "mark",
    "message",
    "next",
    "nextShow",
    "row",
    "rule",
    "short",
    "tag",
    "value",
    "why"
  ],
  "t:sort": [
    "code",
    "groupMessage",
    "mark",
    "message",
    "next",
    "nextShow",
    "order",
    "row",
    "rule",
    "short",
    "tag",
    "why"
  ]
};
