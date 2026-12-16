import type { AktivitaetMeldung, AktivitaetStand } from "../shared/konto-types.ts";

/** Grund für das Ende: Inaktivität, anderswo abgemeldet, inzwischen eine andere Person am Gerät */
export type EndeGrund = "leerlauf" | "abgemeldet" | "anderes-konto";
export type Antwort = AktivitaetStand | { weg: EndeGrund };
export type Frage = (meldung: AktivitaetMeldung | null) => Promise<Antwort>;
export interface Uhr { jetzt(): number; in(f: () => void, ms: number): unknown; weg(t: unknown): void }
export interface AblaufOptionen {
  frage: Frage; app?: boolean; uhr?: Uhr;
  zeige(endeAm: number | null): void; verdecke(an: boolean): void; sichern(): void; ende(grund: EndeGrund): void; rufe(): void;
}
export interface Ablauf {
  start(): Promise<void>; eingabe(): void; weiter(): Promise<boolean>; sehNach(): Promise<void>;
  vorbei(): boolean; warnt(): boolean; geraet(): "bleiben" | "app" | null; befristet(): boolean; stopp(): void;
}
export interface WaechterOptionen { frage: Frage; ende(grund: EndeGrund): void; abmelden(): unknown; name?: string | null; lehrkraft?: boolean }
export interface Waechter { geraet(): "bleiben" | "app" | null; stopp(): void }
type Speicher = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export const KANAL: string;
export const SICHERN: "merici-sichern";
export const HAKEN_SCHLUESSEL: string;
export const WARNUNG_MS: number;
export const PAUSE_MS: number;
export const EINGABEN: readonly string[];
export function warnungVor(minuten: number): number;
export function istApp(fenster?: unknown): boolean;
export function sichere(fenster?: Window): Promise<void>;
export function beiSichern(f: () => unknown, fenster?: Window): () => void;
export function meldeUngespeichert(satz: string | (() => string | null)): () => void;
export function offeneTexte(): string[];
export function fragAndereTabs(o?: { sichern?: boolean; antwort?: number; hoechstens?: number }): Promise<string[]>;
export function frageVerlust(dokument: Document, texte: readonly string[]): Promise<boolean>;
export function frageUeberall(dokument: Document, o?: { lehrkraft?: boolean; iserv?: boolean }): Promise<boolean>;
export function vorAbmelden(fenster?: Window, weitere?: () => readonly string[]): Promise<boolean>;
export function merkeHaken(speicher: Speicher, an: boolean, jetzt?: number): void;
export function holeHaken(speicher: Speicher, jetzt?: number): boolean;
export function restText(ms: number): string;
export function restZeile(ms: number): string;
export function ansage(ms: number): string;
export function dauerText(minuten: number): string;
export function hakenText(minuten: number, lehrkraft?: boolean): string;
export function iservText(lehrkraft?: boolean): string;
export function erzeugeAblauf(o: AblaufOptionen): Ablauf;
export function erzeugeFrage(dokument: Document, o: { name?: string | null; lehrkraft?: boolean; weiter(): unknown; abmelden(): unknown }): { zeige(ende: number): void; offen(texte: readonly string[]): void; schliesse(): void };
export function rufeAndereTabs(): void;
export function starteWaechter(o: WaechterOptionen, fenster?: Window): Waechter;
