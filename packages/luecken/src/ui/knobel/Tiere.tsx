// Huhn, Kaninchen, Käfer und Spinne von vorn, Zeichenfläche 100 × 100: Kopf über dem Zaun (y < 55), Beine darunter (y > 66), damit man sie zählen kann.
// x = Mitte (Standard 0: der Aufrufer schiebt), takt −1 bis 1 = Beine tippeln
export function Tier({ sorte, x = 0, takt = 0 }: { sorte: number; x?: number; takt?: number }) {
  const bein = (dx: number, i: number, breit: number) => <path key={i} className="bein" d={`M${dx},60V${88 - (i % 2 ? 1 : -1) * takt * 4}h${breit}`} />;
  const beine = (dx: number[]) => dx.map((d, i) => bein(d, i, d < 0 ? -5 : 5));
  return (
    <g className={`tier t${sorte}`} transform={`translate(${x} 0)`}>
      {sorte === 0 && <>
        {beine([-7, 7])}
        <path className="rumpf" d="M-17,52Q-19,72 0,73Q19,72 17,52Z" />
        <path className="kamm" d="M-8,22q-1,-9 4,-8q3,-6 6,0q6,-1 5,8Z" />
        <path className="kopf" d="M-14,58V34Q-14,19 0,19Q14,19 14,34V58Z" />
        <path className="schnabel" d="M-5,37L5,37L0,46Z" /><circle className="auge" cx={-6} cy={32} r={2.4} /><circle className="auge" cx={6} cy={32} r={2.4} />
      </>}
      {sorte === 1 && <>
        {beine([-15, -6, 6, 15])}
        <path className="rumpf" d="M-21,52Q-22,73 0,73Q22,73 21,52Z" />
        <path className="kopf" d="M-9,26Q-17,2 -8,3Q-2,5 -3,25ZM9,26Q17,2 8,3Q2,5 3,25Z" />
        <path className="kopf" d="M-18,42Q-18,23 0,23Q18,23 18,42Q18,58 0,58Q-18,58 -18,42Z" />
        <circle className="auge" cx={-7} cy={37} r={2.6} /><circle className="auge" cx={7} cy={37} r={2.6} /><path className="nase" d="M-3,43h6l-3,3.5ZM0,46v3" />
      </>}
      {sorte === 2 && <>
        {beine([-21, -13, -5, 5, 13, 21])}
        <path className="rumpf" d="M-24,56Q-24,74 0,74Q24,74 24,56Z" />
        <path className="fuehler" d="M-6,24Q-8,12 -15,10M6,24Q8,12 15,10" />
        <path className="kopf" d="M-22,58Q-22,31 0,31Q22,31 22,58Z" /><path className="kopf dunkel" d="M-12,36Q-11,21 0,21Q11,21 12,36Q0,42 -12,36Z" /><path className="naht" d="M0,40V58" />
        <circle className="punkt" cx={-11} cy={48} r={3.4} /><circle className="punkt" cx={11} cy={48} r={3.4} /><circle className="auge hell" cx={-5} cy={30} r={2.4} /><circle className="auge hell" cx={5} cy={30} r={2.4} />
      </>}
      {sorte === 3 && <>
        {beine([-29, -21, -13, -5, 5, 13, 21, 29])}
        <path className="rumpf" d="M-31,58Q-24,68 0,68Q24,68 31,58L22,54H-22Z" />
        <path className="kopf" d="M-19,42Q-19,22 0,22Q19,22 19,42Q19,59 0,59Q-19,59 -19,42Z" />
        {[[-9, 36, 4], [9, 36, 4], [-3, 31, 2.6], [3, 31, 2.6]].map(([cx, cy, r], i) => <g key={i}><circle className="weiss" cx={cx} cy={cy} r={r} /><circle className="auge" cx={cx} cy={cy} r={r * 0.45} /></g>)}
        <path className="mund" d="M-5,47q5,4 10,0" />
      </>}
    </g>
  );
}
