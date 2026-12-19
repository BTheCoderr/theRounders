import {creditRings} from "./museumRecords.ts";

import {parseDraft,serializeDraft,type SavedDraft} from "./savedDraft.ts";
import {creditDraftFinishes} from "./cosmetics.ts";
import {parseProgress,freshProgress,type Progress} from "./progression.ts";
import {parseRecords,type DraftRecord} from "./records.ts";
import {parseDynasty,serializeDynasty,type Dynasty} from "./dynasty.ts";
import {parseHall,parseDynastyHall,serializeDynastyHall} from "./hall.ts";
import {mergeCollection,discoveredPlayers} from "./catalog.ts";
import {parseRestricted,type RestrictedRecord} from "./restricted.ts";
export const storageKey="rounders.native.draft.v1";
export type Save={collection:string[];restricted:RestrictedRecord[];run:SavedDraft|null;progress:Progress;history:DraftRecord[];hall:DraftRecord[];dynasty:Dynasty|null;careers:Dynasty[]};
export function emptySave():Save{return {collection:[],restricted:[],run:null,progress:freshProgress(),history:[],hall:[],dynasty:null,careers:[]}}
export function encodeSave(s:Save){return JSON.stringify({version:1,collection:s.collection,restricted:s.restricted,run:s.run?serializeDraft(s.run):null,progress:JSON.stringify(s.progress),history:JSON.stringify(s.history),hall:JSON.stringify(s.hall),dynasty:s.dynasty?serializeDynasty(s.dynasty):null,careers:serializeDynastyHall(s.careers)})}
export function decodeSave(raw:string|null):Save{
 try{const x=JSON.parse(raw??"null");if(!x||x.version!==1)return emptySave();return {collection:mergeCollection(Array.isArray(x.collection)?x.collection:[],[...discoveredPlayers([...parseRecords(x.history),...parseHall(x.hall)])]),restricted:parseRestricted(JSON.stringify(x.restricted??[])),run:parseDraft(x.run),progress:creditRings(creditDraftFinishes(parseProgress(x.progress),[...parseRecords(x.history),...parseHall(x.hall)]),[...parseRecords(x.history),...parseHall(x.hall)]),history:parseRecords(x.history),hall:parseHall(x.hall),dynasty:parseDynasty(x.dynasty),careers:parseDynastyHall(x.careers)}}catch{return emptySave()}
}
