export const teamPalettes=[
 {id:"midnight",name:"Midnight / Gold",home:"#102943",away:"#F5E9CA",accent:"#FFC45B",awayTrim:"#102943"},
 {id:"forest",name:"Forest / Mint",home:"#143D36",away:"#E4F3E8",accent:"#93E3C2",awayTrim:"#143D36"},
 {id:"crimson",name:"Crimson / Cream",home:"#65283C",away:"#F9E7DF",accent:"#FFADAC",awayTrim:"#65283C"},
 {id:"royal",name:"Royal / Silver",home:"#3C265E",away:"#EBE9F7",accent:"#D5B0FF",awayTrim:"#3C265E"},
 {id:"ocean",name:"Ocean / Ice",home:"#16455C",away:"#E0F5FF",accent:"#91E9FF",awayTrim:"#16455C"},
 {id:"graphite",name:"Graphite / Copper",home:"#292D38",away:"#F4E8D9",accent:"#FFB67B",awayTrim:"#292D38"}
] as const;
export const crestStyles=["shield","roundel","diamond"] as const;
export type FranchiseIdentity={name:string;palette:typeof teamPalettes[number]["id"];crest:typeof crestStyles[number]};
export const defaultFranchise:FranchiseIdentity={name:"Rounders",palette:"midnight",crest:"shield"};
export function parseFranchise(value:unknown):FranchiseIdentity|null{
 if(!value||typeof value!=="object")return null;
 const v=value as Partial<FranchiseIdentity>;
 if(typeof v.name!=="string"||!teamPalettes.some(p=>p.id===v.palette)||!crestStyles.some(c=>c===v.crest))return null;
 const name=v.name.normalize("NFKC").trim().replace(/ +/g," ");
 if(name.length<2||name.length>26||!/^\p{L}[\p{L}\p{N} .'-]*$/u.test(name))return null;
 return {name,palette:v.palette!,crest:v.crest!};
}
export function franchiseOf(p:{franchise?:FranchiseIdentity}){return parseFranchise(p.franchise)??defaultFranchise}
export function paletteFor(id:FranchiseIdentity["palette"]){return teamPalettes.find(p=>p.id===id)??teamPalettes[0]}
export function franchiseInitials(name:string){return name.split(/\s+/).map(s=>Array.from(s)[0]).slice(0,2).join("").toUpperCase().slice(0,3)}
export function saveFranchise<T extends {franchise?:FranchiseIdentity}>(p:T,value:unknown):T{
 const franchise=parseFranchise(value);if(!franchise)return p;
 return {...p,franchise};
}
