export const market:Record<string,{min:number;max:number;source:string}>={
 'Amstel Latão':{min:499,max:550,source:'Masters / Pit Stop'},
 'Antarctica Latão':{min:549,max:549,source:'VR (conferir volume)'},
 'Bohemia Latão':{min:479,max:549,source:'Masters / Pit Stop / VR'},
 'Brahma Latão':{min:479,max:550,source:'Masters / Pit Stop / VR'},
 'Skol Latão':{min:499,max:550,source:'Pit Stop / VR'},
 'Spaten Latão':{min:549,max:649,source:'Masters / Pit Stop / VR'},
 'Original Latão':{min:549,max:649,source:'Masters / Pit Stop / VR'},
 'Stella Latão':{min:519,max:649,source:'Masters / Pit Stop / VR'},
 'Budweiser Latão':{min:549,max:549,source:'Pit Stop'},
 'Petra Latão':{min:419,max:419,source:'Pit Stop'},
 'Duplo Malte Latão':{min:549,max:549,source:'Pit Stop'},
 'BG Latão':{min:469,max:499,source:'Masters / Pit Stop / VR'},
 'Corona Latão':{min:749,max:749,source:'Pit Stop'},
 'Coca Cola 2L':{min:950,max:1350,source:'Ponto da Cerveja / Masters / Pit Stop / VR / Bebidas BH'},
 'Brahma Zero 350':{min:439,max:439,source:'Pit Stop'},
 'Michelob 350':{min:499,max:499,source:'Pit Stop (confirmar Ultra)'},
};
export function suggestPrice(reference:number,percent:number,name:string){
 const raw=Math.round(reference*(1+percent/100));const range=market[name];
 const candidates=[Math.floor(raw/50)*50,Math.ceil(raw/50)*50];
 candidates.sort((a,b)=>Math.abs(a-raw)-Math.abs(b-raw)||(range?Math.abs(a-(range.min+range.max)/2)-Math.abs(b-(range.min+range.max)/2):a-b));
 const low=range?Math.ceil(range.min/50)*50:0,high=range?Math.floor(range.max/50)*50:0;
 const marketRounded=range?(low<=high?Math.max(low,Math.min(high,candidates[0])):Math.round((range.min+range.max)/100)*50):null;
 return{raw,rounded:candidates[0],range,marketRounded,outside:range?candidates[0]<range.min||candidates[0]>range.max:false};
}
