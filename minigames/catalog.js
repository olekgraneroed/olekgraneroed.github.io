export const GAMES=[
 {id:'01',title:'Kontorstolcurling',about:'Sikt på blinken, velg kraft og lås kastet. Stolene slippes samtidig. Den som stopper nærmest midten, vinner.',keys:['Dra bakover og slipp','Piler: sikt og kraft','Enter: lås kast'],unit:'fra senter',targets:[190,115,65],low:true,kind:'distance'},
 {id:'02',title:'Måke i sivil',about:'Stjel pommes frites uten å vekke oppsikt. Du får to gjett på hvilke måker som er rivaler. Se etter den som plutselig spurter mot grillpølsa.',keys:['Piler / WASD','Mellomrom: sprint','Klikk / E + Enter: gjett'],unit:'poeng',targets:[6,13,21]},
 {id:'03',title:'Ta pantelappen og løp',about:'Hold inne for å pante. Hvis maskinen går i rødt og låser seg, forsvinner usikret pant. Du får tre forsøk på å time lappen.',keys:['Hold mellomrom: pant','Enter: ta lappen'],unit:'kr sikret',targets:[12,29,46]},
 {id:'04',title:'Den sofaen går fint inn',about:'Flyttefolka går av seg selv. Flytt og vri sofaen gjennom tre porter. Hvert karmtreff koster nesten et sekund.',keys:['← / →: flytt','Q / E: vri'],targets:[14500,13500,12000],low:true,kind:'time'},
 {id:'05',title:'Årets ansatt-bildet',about:'Fire bilder, null køkultur. Hopp opp på hvitevarene og få mest mulig av ansiktet innenfor ramma. Midten gir bonus.',keys:['Piler / WASD','Mellomrom: hopp'],unit:'fotopoeng',targets:[90,190,310]},
 {id:'06',title:'Null tillit i heisen',about:'Bløff om hvor du skal, og velg deretter i skjul. Personheis: +2. Gullheis: +6 helt alene. Vareheis: +4 hvis dere er nøyaktig to.',keys:['1 · Person','2 · Gull','3 · Vare'],unit:'etasjer',targets:[6,10,16]},
 {id:'07',title:'Han skulle bare ha én boks lapskaus',about:'Du har åtte sekunder til å vri opptil to hyller. Start så et ras og se om du velter flere bokser enn Børre.',keys:['Klikk / 1–9: velg','Q / E: vri','Mellomrom: dytt'],unit:'bokser veltet',targets:[15,28,45]},
 {id:'08',title:'DJ Hvitevare',about:'Treff nota akkurat når den passerer lysstreken. Presise treff bygger kombo. Hold pulsen når komp og guiding tar pause.',keys:['Mellomrom / trykk på banen','Velg et instrument før du starter'],unit:'rytme-poeng',targets:[650,1800,3550]},
 {id:'09',title:'Dagens dessert er dere',about:'Hold deg tett på kirsebæret for å sanke poeng. Fatet tipper etter vekta, så et velplassert dytt kan sende hele selskapet utfor.',keys:['Piler / WASD','Mellomrom: dytt'],unit:'kirsebærpoeng',targets:[12,26,39]},
 {id:'10',title:'Gratis parkering utløper NÅ',about:'Trill forbi sofaen og boksene. Målstreken stopper ikke klokka. Du må stå helt stille i den turkise ruten i vognskuret.',keys:['← / →: styr','Mellomrom: brems','↓: rygg'],targets:[16000,10000,7100],low:true,kind:'time'}
];
export const byId=Object.fromEntries(GAMES.map(g=>[g.id,g]));
export const ALL=GAMES.map(g=>g.id);
export const MAX=30;
export function validList(value){return Array.isArray(value)?value.filter(k=>typeof k==='string'&&Object.hasOwn(byId,k)).slice(0,MAX):[]}
export function metric(g,r){const v=r?.value;if(v===null||!Number.isFinite(v))return 'Ingen gyldig tid';if(g.kind==='time')return (v/1000).toFixed(2).replace('.',',')+' s';return Math.round(v).toLocaleString('nb-NO')+' '+g.unit}
export function score(g,r){
 if(r?.value===null||!Number.isFinite(r?.value))return 0;
 const v=r.value,[a,b,c]=g.targets;
 // Normalize to a common 1000-point scale with medal gates at 400 / 650 / 850.
 const knots=g.low?[[0,1000],[c,850],[b,650],[a,400],[a*2.5,0]]:[[0,0],[a,400],[b,650],[c,850],[c*1.33,1000]];
 if(v<=knots[0][0])return knots[0][1];if(v>=knots.at(-1)[0])return knots.at(-1)[1];
 const i=knots.findIndex(k=>k[0]>=v),[x,y]=knots[i-1],[nx,ny]=knots[i];
 return Math.round(y+(ny-y)*(v-x)/(nx-x));
}
export function medal(s){return s>=850?'Gull':s>=650?'Sølv':s>=400?'Bronse':s?'Fullført':'Ingen medalje'}
