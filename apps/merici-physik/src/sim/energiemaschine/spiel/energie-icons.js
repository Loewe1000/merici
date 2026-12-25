// Kleine, dekorative SVG-Zeichen. Die ausgeschriebenen Namen bleiben maßgeblich.
const zeichen = {
  elektrisch: '<path d="m14 2-9 12h6l-1 8 9-12h-6z"/>',
  thermisch: '<path d="M10 14.5V5a3 3 0 0 1 6 0v9.5a5 5 0 1 1-6 0Z"/><path d="M13 8v9"/><circle cx="13" cy="18" r="1.5"/><path d="M5 6h2M5 10h2"/>',
  bewegung: '<path d="M3 12h18m-6-6 6 6-6 6M3 6h5M3 18h5"/>',
  strahlung: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  chemisch: '<path d="m8 8 7 2m-7 0 3 7m5-4-2 4"/><circle cx="5" cy="8" r="3"/><circle cx="18" cy="11" r="3"/><circle cx="12" cy="20" r="2"/>',
  spann: '<path d="M2 12h3l2-7 3 14 3-14 3 14 3-7h3M2 8v8M22 8v8"/>',
  schall: '<path d="M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  hoehe: '<path d="M3 21h18M6 17V4m-3 3 3-3 3 3"/><rect x="13" y="4" width="7" height="7" rx="1"/><path d="M16.5 15v2m0 2v2"/>',
};
export const ENERGIE_AKZENT = {elektrisch:'#9a741b',thermisch:'#b24e42',bewegung:'#267894',strahlung:'#ad7020',chemisch:'#5b7d38',spann:'#78609f',schall:'#a24f80',hoehe:'#5c69a3'};
export function energieIcon(k) {
  return `<svg class="energie-icon" style="color:var(--energie-symbol-farbe,${ENERGIE_AKZENT[k]})" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${zeichen[k] ?? ''}</svg>`;
}

export const ENERGIE_KURZ={elektrisch:"elektrisch",thermisch:"thermisch",bewegung:"Bewegung",strahlung:"Strahlung",chemisch:"chemisch",spann:"Spannenergie",hoehe:"Höhe",schall:"Schall"};
