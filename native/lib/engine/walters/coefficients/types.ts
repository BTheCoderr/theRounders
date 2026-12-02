import type {EngineSport} from "../../models.ts";

/**
 * Versioned coefficient sets for the Walters-inspired engine.
 *
 * Every set says where its numbers came from, which season they describe, which sport they belong
 * to and how far they have been verified. Book numbers and numbers the Rounders fitted from our own
 * data are separate sets and are never mixed silently:
 *  - "book-verified": read from the user's copy of Billy Walters, "Gambler", Chapter 22 (screen
 *    recording of the pages, 2 Dec 2026), and checked where the book shows its arithmetic.
 *  - "book-interpreted": printed in the book, but how to apply it (which team, which games) is our
 *    reading of a short table label. The interpretation is written next to the entry.
 *  - "book-incomplete": the book has the table but the recording does not show every row.
 *  - "rounders-fitted": learned by the Rounders from our own archive, walk-forward.
 *  - "rounders-assumption": our own configurable choice, not from the book and not fitted.
 */
export type Verification="book-verified"|"book-interpreted"|"book-incomplete"|"rounders-fitted"|"rounders-assumption";
export type Origin="book"|"rounders";
/** Who receives a factor: the home team, the visitor, the team in the situation, or its opponent. */
export type Beneficiary="home"|"visitor"|"team"|"opponent";
export type FactorFamily="S"|"W"|"E";

export type FactorEntry={
 key:string;family:FactorFamily;label:string;
 /** Value in the family's units (S/W table units, or points for families measured in points). */
 units:number|null;           // null = "Variable" in the book (needs matchup knowledge)
 beneficiary:Beneficiary|null; // null = the book does not say which side benefits
 verification:Verification;note?:string;
 /** Overrides the family conversion for this entry (Walters: each QB W-factor is worth 0.15 points). */
 pointsPerUnit?:number;
};
/** Spread points for one entry of a set. */
export const entryPoints=(set:CoefficientSet,e:FactorEntry)=>e.units===null?null:e.units*(e.pointsPerUnit??set.pointsPerUnit[e.family]??0);
export type CoefficientSet={
 id:string;version:string;sport:EngineSport;season:string;origin:Origin;source:string;verification:Verification;
 /** Points per unit for each family (Walters: 5 S-factor points = 1 point-spread point). */
 pointsPerUnit:Partial<Record<FactorFamily,number>>;
 factors:FactorEntry[];
 notes:string[];
};

const VERIFICATIONS:Verification[]=["book-verified","book-interpreted","book-incomplete","rounders-fitted","rounders-assumption"];
/** Structural checks. Returns a list of problems; empty means the set is usable. */
export function validateCoefficientSet(set:CoefficientSet):string[]{
 const errs:string[]=[];
 if(!/^\d+\.\d+\.\d+$/.test(set.version))errs.push("version must be semver");
 if(!set.source.trim())errs.push("source is required");
 if(!VERIFICATIONS.includes(set.verification))errs.push("unknown verification "+set.verification);
 if(set.origin==="book"&&set.verification==="rounders-fitted")errs.push("a book set cannot be rounders-fitted");
 if(set.origin==="rounders"&&set.verification.startsWith("book"))errs.push("a rounders set cannot claim book verification");
 for(const [f,v] of Object.entries(set.pointsPerUnit))if(!(Number.isFinite(v)&&v!>0&&v!<=1))errs.push(`pointsPerUnit.${f} must be in (0,1]`);
 const seen=new Set<string>();
 for(const e of set.factors){
  if(seen.has(e.key))errs.push("duplicate factor "+e.key);seen.add(e.key);
  if(!VERIFICATIONS.includes(e.verification))errs.push(e.key+": unknown verification");
  if(set.origin==="rounders"&&e.verification.startsWith("book"))errs.push(e.key+": book verification inside a rounders set");
  if(e.units!==null&&(!Number.isFinite(e.units)||Math.abs(e.units)>20))errs.push(e.key+": units out of range");
  // A value without a stated side is allowed only when documented (the book's E-factors): it is not scored in book mode.
  if(e.units!==null&&e.units!==0&&e.beneficiary===null&&e.verification!=="rounders-fitted"&&!e.note)errs.push(e.key+": a non-zero value without a beneficiary must explain why");
  if(set.pointsPerUnit[e.family]===undefined&&e.pointsPerUnit===undefined)errs.push(e.key+": no pointsPerUnit for family "+e.family);
  if(e.pointsPerUnit!==undefined&&!(e.pointsPerUnit>0&&e.pointsPerUnit<=1))errs.push(e.key+": pointsPerUnit must be in (0,1]");
 }
 return errs;
}
/** Guard against applying one sport's coefficients to another (e.g. NFL book factors to the NBA). */
export function assertSport(set:CoefficientSet,sport:EngineSport){
 if(set.sport!==sport)throw new Error(`Coefficient set ${set.id} is for ${set.sport}, not ${sport}`);
 return set;
}
