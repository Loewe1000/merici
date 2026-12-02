// Einladungen (kern/server/invitations.ts): Tabelle. Angelegt über die Schema-Stufe der Apps (Mathe 49, Physik 48,
// Informatik 8), wie challengeSchemaSql. Rein additiv.
//
// invitations: ein Einladungscode je Zeile, im Klartext nirgends gespeichert (code_hash = HMAC-SHA256 mit Server-Geheimnis).
// - role: 'teacher' oder 'student'; class_id nur bei 'student' (Löschen der Klasse löscht die Einladung)
// - name: Name aus der Einladung (nur Kind, freiwillig); fehlt er, fragt das erste Einlösen danach
// - user_id: das beim ersten Einlösen angelegte Konto (gehört genau einer Person); redeemed_at = erstes Einlösen,
//   last_used_at = letzte Anmeldung. Wird das Konto gelöscht, bleibt redeemed_at stehen und der Code gilt nicht mehr.

export const invitationSchemaSql = `
  CREATE TABLE IF NOT EXISTS invitations (
    id            TEXT PRIMARY KEY,
    code_hash     TEXT NOT NULL UNIQUE,
    role          TEXT NOT NULL CHECK (role IN ('teacher', 'student')),
    label         TEXT NOT NULL,
    class_id      TEXT REFERENCES classes(id) ON DELETE CASCADE,
    name          TEXT,
    user_id       TEXT REFERENCES users(id) ON DELETE SET NULL,
    created_by    TEXT REFERENCES users(id) ON DELETE SET NULL,
    created_at    TEXT NOT NULL,
    expires_at    TEXT NOT NULL,
    redeemed_at   TEXT,
    last_used_at  TEXT,
    revoked_at    TEXT,
    CHECK ((role = 'student') = (class_id IS NOT NULL))
  );
  CREATE INDEX IF NOT EXISTS invitations_user ON invitations(user_id);
  CREATE INDEX IF NOT EXISTS invitations_created ON invitations(created_at);
`;
