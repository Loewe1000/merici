// Namen der Bewegungsszenen (aus dem Bewegungslabor; bogen, aufziehauto, fahrrad kamen später dazu) – klein gehalten, damit Typen und Prüfungen sie laden können, ohne die Physik mitzuziehen.
export const SCENE_IDS = ["skatepark", "pendel", "flummi", "trampolin", "federpendel", "achterbahn", "kugelbahn", "bogen", "aufziehauto", "fahrrad"] as const;
export type SceneId = (typeof SCENE_IDS)[number];
export const isSceneId = (value: unknown): value is SceneId => typeof value === "string" && (SCENE_IDS as readonly string[]).includes(value);
