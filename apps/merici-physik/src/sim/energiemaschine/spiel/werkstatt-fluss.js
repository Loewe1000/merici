import {GERAETE} from './daten.js';
import * as Zn from './zeichnen.js';
import {wasserwege,umgebungsEnergie} from './werkstatt-zeichnen.js';
import {lichtkegel,zeichneLichtkegel} from './licht.js';
import {port as weltPort,vektor} from './geometrie.js';
// Ein gemeinsamer Renderer für die Werkstatt und den Vektor-Export.
export function zeichneUebertragungen(ctx,S,t=0,wk=true){
 const ausPunkt=g=>weltPort(g,'aus'),einPunkt=g=>weltPort(g,'ein',S.verbindungen.find(v=>v.nach===g)?.art),verbindungVon=g=>S.verbindungen.find(v=>v.von===g);
 wasserwege(ctx,S,t,wk);
  const grund = wk ? '#3a3632' : undefined;
  for (const v of S.verbindungen) {
    if (!v.nach) continue;
    const energie=(v.von.leistung??1)*(S.umgebung?v.von.energieWeiter??1:1),t=v.von.flussZeit??S.flussZeit??0;
    if (v.art === 'kabel') Zn.zeichneKabel(ctx, v.pfad, { fluss: v.fluss, puls: v.puls, t, grund, energie });
    else if (v.art === 'riemen') Zn.zeichneRiemen(ctx, ausPunkt(v.von), GERAETE[v.von.typ].scheibe, einPunkt(v.nach), GERAETE[v.nach.typ].scheibe, { fluss: (v.fluss || v.puls !== null) && !v.leerlauf, t, grund, energie });
    else if (v.art === 'seil') { const a = ausPunkt(v.von); const e = einPunkt(v.nach); Zn.zeichneSeil(ctx, a, [e[0], e[1] - (v.nach.hub ?? 0) * 90], { fluss: v.fluss || v.puls !== null,t,energie }); }
    else if (v.art === 'wind' && v.von.aktiv) {
      Zn.zeichneLuftstrom(ctx, ausPunkt(v.von), einPunkt(v.nach), 1, v.von.flussZeit??0, wk, (v.von.leistung??1)*(S.umgebung?v.von.energieWeiter??1:1));
    }
  }
  for (const g of S.geraete) if (g.aktiv&&(g.typ==='kerze'||g.typ==='heizplatte'&&(verbindungVon(g)?.art==='aufwind'||!verbindungVon(g)?.nach))) {
    const v = verbindungVon(g), a = ausPunkt(g);
    const y = v?.nach ? v.nach.typ==='windrad'?weltPort(v.nach,'ein','aufwind')[1]:v.nach.y + GERAETE[v.nach.typ].box[1]/2 : Math.max(20, a[1]-200);
    Zn.zeichneAufwind(ctx, a, [a[0], y], t, wk, (g.leistung??1)*(S.umgebung?g.energieWeiter??1:1));
  }
  for (const v of S.verbindungen) if (v.art === 'wind' && !v.nach && v.von.aktiv) { const a = ausPunkt(v.von),dir=vektor(v.von,[1,0]); Zn.zeichneLuftstrom(ctx, a, [a[0]+dir[0]*700,a[1]+dir[1]*700], 1, v.von.flussZeit??0, wk, (v.von.leistung??1)*(S.umgebung?v.von.energieWeiter??1:1)); }
  for(const g of S.geraete)if(['lampe','sonne'].includes(g.typ)&&g.aktiv)zeichneLichtkegel(ctx,lichtkegel(g,S.geraete),wk,t,(g.leistung??1)*(S.umgebung?g.energieWeiter??1:1));
  umgebungsEnergie(ctx,S,t,wk);
}
