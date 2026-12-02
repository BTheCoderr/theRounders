import {NextResponse} from "next/server";
import {archiveConfigured} from "../../../lib/persistence/history";
import {playsRecord,recentPlays} from "../../../lib/persistence/plays";

export const dynamic="force-dynamic";
/** Public plays ledger: our locked number vs the line shortly before each game, graded against that line. */
export async function GET(){
 if(!archiveConfigured())return NextResponse.json({ready:false,reason:"Storage is not configured."},{status:503});
 try{
  const [record,plays]=await Promise.all([playsRecord(),recentPlays(60)]);
  return NextResponse.json({ready:true,record,plays,notes:[
   "Each official pick is checked against the line about 10-75 minutes before the start, using the projection locked earlier.",
   "NFL plays use Billy Walters' Chapter 22 star system; NBA and college plays need a 3-point gap (a tracking rule, not a proven edge). NHL and MLB lines are recorded only.",
   "Units are graded at an assumed -110. Closing line value compares our line with the last line before the start.",
   "Past results do not imply future profitability."]},{headers:{"Cache-Control":"public, max-age=300"}});
 }catch{
  return NextResponse.json({ready:false,reason:"The plays ledger is temporarily unavailable."},{status:503,headers:{"Cache-Control":"no-store"}});
 }
}
