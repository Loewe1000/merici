// Nur für Tests, die eine Runde ohne Browser zeichnen; als Erstes einbinden (vor react). Die Entwicklungsfassung von React versiegelt Refs
// beim Zeichnen auf dem Server, die Lücken-Ansicht bindet ihre aber an den Rahmen (hooks/embed.ts): darum die Fassung wie im Betrieb.
process.env.NODE_ENV = "production";
export {};
