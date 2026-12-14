// Texte, die Server und Oberfläche gemeinsam brauchen (eine Quelle, damit sie nicht auseinanderlaufen): der Server nennt sie in der
// Antwort (server/konto/sitzung.ts), die Oberfläche zeigt sie nach einer Weiterleitung mit ?anmeldung=gesperrt (src/ui/loginNotice.ts).

export const GESPERRT_TEXT = "Dieses Konto ist gesperrt. Bitte wende dich an die Schule.";
