// Cosmetic finishes only. No engine, draft-pool, or simulation modifiers.
export const finishes=[
 {id:"original",name:"Arena Original",cost:0,accent:"#FFC45B",base:"#102943",description:"The original navy and gold."},
 {id:"ice",name:"Glacier",cost:150,accent:"#91E9FF",base:"#123D56",description:"Ice-blue metallic trim."},
 {id:"ruby",name:"Ruby Court",cost:300,accent:"#FF8799",base:"#502335",description:"Deep red and rose-gold trim."},
 {id:"obsidian",name:"Obsidian",cost:500,accent:"#C9D1DF",base:"#252936",description:"Midnight graphite and silver."},
 {id:"royal",name:"Royal Reserve",cost:850,accent:"#D5B0FF",base:"#3C265E",description:"Royal violet collectible finish."},
 {id:"banner",name:"Banner Gold",cost:0,accent:"#FFE1A0",base:"#503B1D",description:"Championship gold and midnight."},
 {id:"heritage",name:"Heritage",cost:0,accent:"#F3D4A2",base:"#3D392D",description:"Vintage championship colors."},
 {id:"triple",name:"Three-Peat",cost:0,accent:"#93E3C2",base:"#143D36",description:"Emerald trim for a Dynasty."},
 {id:"perfect",name:"Perfect 82",cost:0,accent:"#FFFFFF",base:"#273C69",description:"Platinum finish for perfection."},
 {id:"weekly",name:"Weekly Warrior",cost:0,accent:"#FFAC70",base:"#47291E",description:"Copper trim for weekly champions."}
] as const;
export type FinishId=typeof finishes[number]["id"];
export function finishFor(id:unknown){return finishes.find(f=>f.id===id)??finishes[0]}
export type CosmeticWallet={coins:number;events:string[];finish?:FinishId};
export const exclusiveRequirements:Partial<Record<FinishId,string>>={banner:"Win a draft championship",heritage:"Win an Old School championship",triple:"Win three straight Dynasty titles in one career",perfect:"Finish a draft 82–0",weekly:"Complete three different weekly objectives"};
export function ownsFinish(p:CosmeticWallet,id:FinishId){
 if(id==="original")return true;
 if(id==="triple"){
  const titles=new Set(p.events.filter(e=>/^dynasty:\d+:title:\d+$/.test(e)));
  return [...titles].some(e=>{const parts=e.split(":");const year=Number(parts[3]);return titles.has(parts.slice(0,3).join(":")+":"+(year+1))&&titles.has(parts.slice(0,3).join(":")+":"+(year+2))});
 }
 if(id==="weekly")return new Set(p.events.filter(e=>/^weekly:\d{4}-\d{2}-\d{2}$/.test(e))).size>=3;
 return p.events.includes("cosmetic:"+id);
}
export function creditDraftFinishes<T extends CosmeticWallet>(p:T,records:readonly {mode:string;wins:number;champion:boolean}[]):T{
 const earned:FinishId[]=[];
 if(records.some(r=>r.champion))earned.push("banner");
 if(records.some(r=>r.champion&&r.mode==="oldschool"))earned.push("heritage");
 if(records.some(r=>r.wins===82))earned.push("perfect");
 const events=earned.filter(id=>!ownsFinish(p,id)).map(id=>"cosmetic:"+id).slice(0,Math.max(0,20000-p.events.length));
 return events.length?{...p,events:[...p.events,...events]}:p;
}
export function equippedFinish(p:CosmeticWallet){const f=finishFor(p.finish);return ownsFinish(p,f.id)?f:finishes[0]}
export function buyFinish<T extends CosmeticWallet>(p:T,id:FinishId):T{
 const f=finishes.find(f=>f.id===id);
 if(!f||exclusiveRequirements[id]||ownsFinish(p,id)||p.coins<f.cost||p.events.length>=20000)return p;
 return {...p,coins:p.coins-f.cost,events:[...p.events,"cosmetic:"+id],finish:id};
}
export function equipFinish<T extends CosmeticWallet>(p:T,id:FinishId):T{
 if(!finishes.some(f=>f.id===id)||!ownsFinish(p,id)||equippedFinish(p).id===id)return p;
 if(id==="original"){const next={...p};delete next.finish;return next}
 return {...p,finish:id};
}
