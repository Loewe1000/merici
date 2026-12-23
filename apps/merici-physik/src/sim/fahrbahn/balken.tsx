// Energiebalken: Name und Wert in einer Zeile, der Balken darunter über die ganze Breite (auch in schmalen Karten sichtbar).
export function EnergieBalken({ name, wert, max, farbe }: { name: string; /** J */ wert: number; max: number; farbe: string }) {
  return (
    <div style={{ marginBottom: 8, fontSize: ".9rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
        <span>{name}</span>
        <span style={{ whiteSpace: "nowrap" }}>{(wert * 1000).toFixed(1).replace(".", ",")} mJ</span>
      </div>
      <div style={{ height: 12, background: "var(--line)", borderRadius: 4 }}>
        <div style={{ height: "100%", width: `${Math.min(100, (100 * wert) / max)}%`, background: farbe, borderRadius: 4 }} />
      </div>
    </div>
  );
}
