/** Pure helpers for OddsPapi market definitions (no I/O, so they can be unit tested). */
type Obj=Record<string,unknown>;
const arr=(b:unknown):Obj[]=>Array.isArray(b)?b as Obj[]:b&&typeof b==="object"&&Array.isArray((b as {data?:unknown}).data)?(b as {data:Obj[]}).data:[];
/** Market ids present in a stored odds response (every bookmaker, every fixture). */
export function marketIdsIn(body:unknown):Set<string>{
 const out=new Set<string>();
 for(const f of arr(body)){
  const books=(f.bookmakerOdds??{}) as Record<string,{markets?:Record<string,unknown>}>;
  for(const b of Object.values(books))for(const k of Object.keys(b?.markets??{}))out.add(k);
 }
 return out;
}
/**
 * Only the market definitions we use: those whose id appears in our odds (the full list has every
 * sport and is too big to store in time). Keeps the whole definition of each kept market.
 */
export function compactMarkets(body:unknown,seen:ReadonlySet<string>){
 const all=arr(body);
 const keep=all.filter(m=>{const i=m.marketId??m.id;return i!==undefined&&seen.has(String(i));});
 // Nothing matched (unexpected shape): keep a small sample so the shape can be checked; not counted as success.
 const sample=keep.length?undefined:Array.isArray(body)?body.slice(0,5):body&&typeof body==="object"?Object.fromEntries(Object.entries(body as Record<string,unknown>).slice(0,5)):body;
 return {total:all.length,kept:keep.length,markets:keep,...(sample!==undefined?{sample}:{})};
}

