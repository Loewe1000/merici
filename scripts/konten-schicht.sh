# Gemeinsame Auswertung von KONTO_SCHICHT (und anderer Schalter: konto_env_wert NAME) für die Konto-Werkzeuge der Skripte (scripts/konten-test.sh,
# scripts/konten-produktion.sh) und die Prüfung vor dem Bau in scripts/deploy-merici-alle.sh.
# Der Server liefert nur die Zeilen „KONTO_SCHICHT=…“ (nie die übrige Umgebung mit Geheimnissen); ausgewertet wird hier, wie schalter.ts (Menge AN:
# an, ein, ja, true, 1, on; Groß- und Kleinschreibung, Leerzeichen und Anführungszeichen egal) und wie dotenv (optionales export, Anführungszeichen,
# Kommentarrest; bei Wiederholung gilt die letzte Zeile).
#   . scripts/konten-schicht.sh
#   wert="$(printf '%s\n' "$zeilen" | konto_schicht_wert)"; konto_schicht_an "$wert" && …

SCHICHT_AN=" an ein ja true 1 on "
konto_env_wert() {  # $1: Name; stdin: Zeilen aus .env oder docker inspect; Ausgabe: Wert der letzten Zeile mit diesem Namen, normalisiert (klein, ohne Rand und Anführungszeichen)
  local name="$1" zeile="" z
  while IFS= read -r z || [ -n "$z" ]; do
    z="${z%$'\r'}"
    case "$z" in
      *"$name"*) if printf '%s\n' "$z" | grep -Eq "^[[:space:]]*(export[[:space:]]+)?${name}[[:space:]]*="; then zeile="$z"; fi ;;
    esac
  done
  [ -n "$zeile" ] || return 0
  printf '%s\n' "$zeile" | sed -E \
    -e "s/^[[:space:]]*(export[[:space:]]+)?${name}[[:space:]]*=[[:space:]]*//" \
    -e "s/^\"([^\"]*)\".*\$/\\1/" -e "s/^'([^']*)'.*\$/\\1/" \
    -e 's/^#.*$//' -e 's/[[:space:]]+#.*$//' \
    | tr -d "\"'" | tr '[:upper:]' '[:lower:]' | sed -E 's/^[[:space:]]+//; s/[[:space:]]+$//'
}
konto_schicht_wert() { konto_env_wert KONTO_SCHICHT; }
konto_schicht_an() { case "$SCHICHT_AN" in *" $1 "*) [ -n "$1" ] ;; *) return 1 ;; esac; }
