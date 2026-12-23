import { schoolColors } from "../../../course/theme";
import { useFigur } from "../../../course/useFigur";

/**
 * Nutrotto bzw. Nutrina als Zeichnung für die beiden Tisch-Welten (KI-Labor, Datenarchiv): schaut über die untere Kante und
 * reagiert auf den Ausgang des Laufs. Farben wie die 3D-Figur. Bewegung über CSS (ki.css), bei reduzierter Bewegung nur die Miene.
 */
const RAND = "#2b2218";
/** Wie LOOK_COLORS in gardenAssets/nutrottoLook.ts; von dort käme three.js mit, das diese beiden Welten nicht brauchen. */
const FARBEN = {
  nutrotto: { fur: "#98765a", furDark: "#795a46", muzzle: "#dfc4a0", scarf: schoolColors.blue },
  nutrina: { fur: "#a8805f", furDark: "#85644c", muzzle: "#e7d0ae", scarf: "#d4524a" },
};

export function TischFigur({ laune, ding }: { laune: "ruhig" | "froh" | "ratlos"; ding: "lupe" | "stempel" }) {
  const look = useFigur();
  const c = FARBEN[look];
  return (
    <svg className={`tisch-figur is-${laune}`} viewBox="0 0 132 118" aria-hidden="true" focusable="false">
      <g className="tisch-figur-koerper">
        <path d="M22 118C20 92 34 78 60 78S100 92 98 118Z" fill={c.fur} stroke={RAND} strokeWidth="1.6" />
        <path d="M42 118C41 100 48 92 60 92S79 100 78 118Z" fill={c.muzzle} />
        <ellipse cx="60" cy="82" rx="28" ry="8.5" fill={c.scarf} stroke={RAND} strokeWidth="1.5" />
        <path d="M66 87 76 107 61 100Z" fill={c.scarf} stroke={RAND} strokeWidth="1.4" strokeLinejoin="round" />
        <g className="tisch-figur-kopf">
          <circle cx="35" cy="38" r="7" fill={c.furDark} stroke={RAND} strokeWidth="1.5" />
          <circle cx="85" cy="38" r="7" fill={c.furDark} stroke={RAND} strokeWidth="1.5" />
          <ellipse cx="60" cy="52" rx="29" ry="26" fill={c.fur} stroke={RAND} strokeWidth="1.7" />
          {look === "nutrina" && (
            <g>
              {[0, 1, 2, 3, 4].map((i) => (
                <circle key={i} cx={36 + Math.cos(i * 1.2566) * 5.4} cy={31 + Math.sin(i * 1.2566) * 5.4} r="4" fill="#d4524a" stroke="#a8332c" strokeWidth=".8" />
              ))}
              <circle cx="36" cy="31" r="2.9" fill="#f2c53d" />
            </g>
          )}
          <ellipse cx="60" cy="65" rx="17" ry="11.5" fill={c.muzzle} stroke={RAND} strokeWidth="1.3" />
          <ellipse cx="60" cy="58" rx="5" ry="3.6" fill="#1d1a17" />
          <circle cx="58.4" cy="57" r="1.1" fill="#fff" opacity=".8" />
          <rect x="54.8" y="67.5" width="5" height="7.6" rx="1.4" fill="#f08a24" stroke={RAND} strokeWidth=".9" />
          <rect x="60.2" y="67.5" width="5" height="7.6" rx="1.4" fill="#f08a24" stroke={RAND} strokeWidth=".9" />
          <path d="M44 62 26 57M44 66 25 67M76 62 94 57M76 66 95 67" stroke={RAND} strokeWidth="1.1" strokeLinecap="round" opacity=".8" />
          {laune === "froh" ? (
            <path d="M43 48Q48.5 41 54 48M66 48Q71.5 41 77 48" fill="none" stroke="#1d1a17" strokeWidth="3" strokeLinecap="round" />
          ) : (
            <>
              <circle cx="48.5" cy="46" r="5" fill="#fff" stroke={RAND} strokeWidth=".9" />
              <circle cx="71.5" cy="46" r="5" fill="#fff" stroke={RAND} strokeWidth=".9" />
              <g className="tisch-figur-blick">
                <circle cx="47" cy="46" r="3" fill="#1d1a17" />
                <circle cx="70" cy="46" r="3" fill="#1d1a17" />
                <circle cx="46" cy="44.8" r="1" fill="#fff" />
                <circle cx="69" cy="44.8" r="1" fill="#fff" />
              </g>
              {laune === "ratlos" && <path d="M42 38.5 53 35.5M67 35.5 78 38.5" stroke={RAND} strokeWidth="2.2" strokeLinecap="round" />}
              {look === "nutrina" && <path d="M43 42 39 39M45.5 40 43 36M77 42 81 39M74.5 40 77 36" stroke="#1d1a17" strokeWidth="1.5" strokeLinecap="round" />}
            </>
          )}
        </g>
      </g>
      {/* Pfoten auf der Kante, die rechte hält Lupe oder Stempel */}
      <ellipse cx="32" cy="112" rx="10" ry="7" fill={c.furDark} stroke={RAND} strokeWidth="1.4" />
      <g className="tisch-figur-hand">
        {ding === "lupe" ? (
          <>
            <path d="M101 104 108 90" stroke="#97623a" strokeWidth="6" strokeLinecap="round" />
            <circle cx="114" cy="76" r="14" fill="#dff1f3" fillOpacity=".55" stroke="#c98a1e" strokeWidth="4" />
            <path d="M106 73A9 9 0 0 1 112 67.5" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          </>
        ) : (
          <>
            <rect x="95" y="100" width="27" height="8" rx="2" fill="#97623a" stroke={RAND} strokeWidth="1.3" />
            <path d="M103 100C104 92 102 88 105 84H112C115 88 113 92 114 100Z" fill="#c98f55" stroke={RAND} strokeWidth="1.3" />
            <circle cx="108.5" cy="80" r="6.5" fill="#e6b97e" stroke={RAND} strokeWidth="1.3" />
          </>
        )}
        <ellipse cx="100" cy="108" rx="10" ry="7" fill={c.furDark} stroke={RAND} strokeWidth="1.4" />
      </g>
    </svg>
  );
}
