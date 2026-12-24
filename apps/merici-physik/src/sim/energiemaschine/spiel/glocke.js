export const AUSKLANG=1.8;
export function glockenAusklang(g,t){
 const alter=t-g.anschlagZeit;
 return Number.isFinite(alter)&&alter>=0&&alter<AUSKLANG?Math.exp(-2*alter)*(1-alter/AUSKLANG):0;
}
export function glockenSchwung(g,t){const a=glockenAusklang(g,t);return a>0?.3*a*Math.sin((t-g.anschlagZeit)*14):0;}
