import type {EngineSport} from "../../models.ts";
import {NFL_BOOK_2022} from "./nflBook2022.ts";
import {assertSport,validateCoefficientSet,type CoefficientSet} from "./types.ts";

/**
 * Registry of book coefficient sets by sport. Only the NFL has Walters book values (Chapter 22 is
 * written for the NFL); every other sport has none, so its situational terms are fitted from our own
 * data and NFL values are never borrowed.
 */
const BOOK_SETS:Partial<Record<EngineSport,CoefficientSet>>={NFL:NFL_BOOK_2022};
const checked=new Set<string>();
export function bookSetFor(sport:EngineSport):CoefficientSet|null{
 const s=BOOK_SETS[sport];if(!s)return null;
 if(!checked.has(s.id)){const errs=validateCoefficientSet(s);if(errs.length)throw new Error(`${s.id} is invalid: ${errs.join("; ")}`);checked.add(s.id);}
 return assertSport(s,sport);
}
export const allBookSets=()=>Object.values(BOOK_SETS) as CoefficientSet[];
export * from "./types.ts";
