import {NextResponse} from "next/server";
import {archiveConfigured} from "../../../lib/persistence/history";
import {listProps,propsRecord} from "../../../lib/persistence/props";
import {planForRequest} from "../../../lib/billing/server";
import {hasFeature} from "../../../lib/billing/plans";

export const dynamic="force-dynamic";
/**
 * NBA player props: projections locked before tip (Pro), plus the public graded record (free).
 * ?event=<id> for one game; otherwise every prop from the last 12 hours onward.
 */
export async function GET(req:Request){
 if(!archiveConfigured())return NextResponse.json({ready:false,reason:"Storage is not configured."},{status:503});
 const event=new URL(req.url).searchParams.get("event")||undefined;
 if(event!==undefined&&!/^\d{1,20}$/.test(event))return NextResponse.json({error:"Invalid event"},{status:400});
 try{
  const {plan}=await planForRequest(req);
  const [rows,record]=await Promise.all([listProps(event),propsRecord()]);
  const allowed=hasFeature(plan,"predictions.props");
  const players=new Set(rows.map(r=>r.player_id+"|"+r.event_id)).size;
  return NextResponse.json({ready:true,plan,locked:!allowed,players,record,
   props:allowed?rows:[],
   notes:["Projections are locked before tip-off and never edited, then graded from the box score.",
    "Over/under probabilities appear when a sportsbook line was captured at lock time.","Model estimates, not guarantees. No result here implies future profitability."]},
   {headers:{"Cache-Control":"private, no-store","Vary":"Authorization"}});
 }catch{
  return NextResponse.json({ready:false,reason:"Props are temporarily unavailable."},{status:503,headers:{"Cache-Control":"no-store"}});
 }
}
