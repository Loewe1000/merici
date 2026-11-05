/**
 * Gemeinsame Startseite der Apps (Fach wählen); Ziel von „Fach wechseln“ im Kontomenü.
 * Die Adresse kommt beim Bauen aus VITE_START_URL (Deploy: START_URL aus deploy.local.env, siehe deploy.example.env);
 * ohne Angabe führt der Eintrag zur Startseite desselben Servers („/“).
 */
export const START_URL: string = (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_START_URL || "/";
