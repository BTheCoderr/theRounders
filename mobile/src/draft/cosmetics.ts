// Cosmetic finishes only. No engine, draft-pool, or simulation modifiers.
export const finishes=[
 {id:"original",name:"Arena Original",cost:0,accent:"#FFC45B",base:"#102943",description:"The original navy and gold."},
 {id:"ice",name:"Glacier",cost:150,accent:"#91E9FF",base:"#123D56",description:"Ice-blue metallic trim."},
 {id:"ruby",name:"Ruby Court",cost:300,accent:"#FF8799",base:"#502335",description:"Deep red and rose-gold trim."},
 {id:"obsidian",name:"Obsidian",cost:500,accent:"#C9D1DF",base:"#252936",description:"Midnight graphite and silver."},
 {id:"royal",name:"Royal Reserve",cost:850,accent:"#D5B0FF",base:"#3C265E",description:"Royal violet collectible finish."}
] as const;
export type FinishId=typeof finishes[number]["id"];
export function finishFor(id:unknown){return finishes.find(f=>f.id===id)??finishes[0]}
export type CosmeticWallet={coins:number;events:string[];finish?:FinishId};
export function ownsFinish(p:CosmeticWallet,id:FinishId){return id==="original"||p.events.includes("cosmetic:"+id)}
export function equippedFinish(p:CosmeticWallet){const f=finishFor(p.finish);return ownsFinish(p,f.id)?f:finishes[0]}
export function buyFinish<T extends CosmeticWallet>(p:T,id:FinishId):T{
 const f=finishes.find(f=>f.id===id);
 if(!f||ownsFinish(p,id)||p.coins<f.cost||p.events.length>=20000)return p;
 return {...p,coins:p.coins-f.cost,events:[...p.events,"cosmetic:"+id],finish:id};
}
export function equipFinish<T extends CosmeticWallet>(p:T,id:FinishId):T{
 if(!finishes.some(f=>f.id===id)||!ownsFinish(p,id)||equippedFinish(p).id===id)return p;
 if(id==="original"){const next={...p};delete next.finish;return next}
 return {...p,finish:id};
}
