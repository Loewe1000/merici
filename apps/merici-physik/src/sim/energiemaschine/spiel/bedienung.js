// Einheitliche, beschriftete SVG-Symbole für die Spielwerkzeuge.
const pfade={
 pruefen:'m4 12 5 5L20 6',
 folgen:'M9 3H3v6M15 3h6v6M3 15v6h6M21 15v6h-6M8 12h8M12 8v8',
 speichern:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',schritt:'m4 5 11 7-11 7ZM20 5v14',
 start:'m9 5 11 7-11 7Z',neustart:'M20 10a8 8 0 1 0-2 8M20 4v6h-6',
 pause:'M8 5v14M16 5v14',zeitlupe:'M9 2h6M12 2v3M18 5l2 2M20 13a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM12 9v4l-3 2',
 leeren:'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7M14 10v7',
 stopp:'M6 6h12v12H6Z',redo:'m16 4 5 5-5 5M21 9H11a7 7 0 0 0 0 14',bauen:'m4 16 12-12 4 4L8 20H4ZM13 7l4 4',undo:'m8 4-5 5 5 5M3 9h10a7 7 0 0 1 0 14',
 zurueck:'m15 5-7 7 7 7',
 umgebung:'M6 20c-6-5 6-8 0-14M12 18c-6-5 6-8 0-14M18 20c-6-5 6-8 0-14',
 pumpe:'M12 3C9 8 5 11 5 15a7 7 0 0 0 14 0c0-4-4-7-7-12ZM8 15h8',
 diagramm:'M3 5h6v6H3ZM15 13h6v6h-6M9 8h9v5',weiter:'M4 12h16m-6-6 6 6-6 6',
 einstellungen:'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
 pdf:'M6 3h8l4 4v14H6ZM14 3v4h4M9 13h6M9 17h4',
 level:'M3 3h6v6H3ZM15 3h6v6h-6ZM3 15h6v6H3ZM15 15h6v6h-6Z',
 hilfe:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM9 9a3 3 0 1 1 5 2c-2 1-2 2-2 3M12 17h.01'
};
export function symbol(name){return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${pfade[name]??pfade.hilfe}"/></svg>`;}
export function knopf(el,name,text,kompakt=false){
 const kurz={leeren:'Leeren',bauen:'Bauen',folgen:'Folgen',schritt:'Schritt',speichern:'PNG',pumpe:'Pumpe aus',hilfe:'Hilfe',pruefen:'Prüfen',diagramm:'Beschriften',weiter:'Weiter',pdf:'PDF'};
 const label=kompakt?(el.id==='start'?(name==='start'?'Starten':'Neu starten'):(kurz[name]??text)):text;
 const key=`${name}/${text}/${kompakt}`;if(el.dataset.symbol!==key||!el.querySelector('svg')){el.innerHTML=symbol(name)+`<span${kompakt?' class="knopf-text"':''}>${label}</span>`;el.dataset.symbol=key;}
 el.classList.toggle('icon-knopf',kompakt);el.setAttribute('aria-label',text);el.title=text;
}
