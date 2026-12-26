export function pausiert(): boolean;
export function beiPause(tu: (an: boolean) => void): () => void;
export function pausiere(an: boolean, wurzel?: ShadowRoot | null): void;
