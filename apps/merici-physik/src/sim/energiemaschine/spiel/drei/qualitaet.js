// Grafikstufen. „automatisch“ beginnt passend zum Gerät und geht bei anhaltend niedriger Bildrate eine Stufe herunter.
//  dichte: höchste Pixeldichte · schatten: Kantenlänge der Schattenkarte (0 = weiche Flecken statt berechneter Schatten)
export const STUFEN={
 hoch:{name:'Hoch',dichte:2,schatten:2048},
 mittel:{name:'Mittel',dichte:1.5,schatten:1024},
 sparsam:{name:'Sparsam',dichte:1,schatten:0},
};
const RANG=['sparsam','mittel','hoch'];
export const WAHL=[['automatisch','Automatisch'],['hoch','Hoch'],['mittel','Mittel'],['sparsam','Sparsam'],['flach','Flach (ohne 3D)']];

export function startStufe(gpu=''){
 if(/swiftshader|llvmpipe|software|basic render/i.test(gpu))return 'sparsam';
 // Das iPad meldet sich als Mac. Deshalb zählt die Haupteingabe, nicht der Gerätename.
 return navigator.maxTouchPoints>1&&matchMedia('(pointer: coarse)').matches?'mittel':'hoch';
}

// Wertet nur aufeinanderfolgende Bilder aus, die wirklich gezeichnet wurden. Der Stromsparmodus des iPads begrenzt
// jede Seite auf 30 Bilder je Sekunde: Bringt eine Stufe weniger nichts, gilt wieder die alte.
export class Waechter{
 constructor(stufe,wechsel){this.stufe=stufe;this.wechsel=wechsel;this.zeiten=[];this.vorher=null;this.fertig=false;}
 bild(dt){
  if(this.fertig||dt>.5)return;this.zeiten.push(dt);if(this.zeiten.length<90)return;
  const mitte=this.zeiten.sort((a,b)=>a-b)[45];this.zeiten=[];
  if(this.vorher){
   const {stufe,mitte:alt}=this.vorher;this.vorher=null;
   if(mitte>alt*.88){this.fertig=true;this.stufe=stufe;this.wechsel(stufe);return;}
  }
  const i=RANG.indexOf(this.stufe);if(mitte<=1/42||i<=0)return;
  this.vorher={stufe:this.stufe,mitte};this.stufe=RANG[i-1];this.wechsel(this.stufe);
 }
}
