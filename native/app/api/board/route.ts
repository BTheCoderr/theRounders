import {NextResponse} from "next/server";
import {isEngineSport} from "../../../lib/engine/models";
import {archiveConfigured} from "../../../lib/persistence/history";
import {boardFor,boardGame} from "../../../lib/persistence/board";
import {planForRequest} from "../../../lib/billing/server";

export const dynamic="force-dynamic";
/**
 * The pick board: for every locked game, our moneyline, spread and total picks, each with a
 * probability, next to the market line the pick was locked against. `?event=` returns one game
 * with every model's number, the opening line and per-book prices. Gated by plan, server side.
 */
export async function GET(req:Request){
 const url=new URL(req.url);
 const sport=(url.searchParams.get("sport")||"NBA").toUpperCase(),event=url.searchParams.get("event");
 if(!isEngineSport(sport))return NextResponse.json({error:"Unsupported sport"},{status:400});
 if(event!==null&&!/^\d{1,20}$/.test(event))return NextResponse.json({error:"Invalid event"},{status:400});
 if(!archiveConfigured())return NextResponse.json({sport,ready:false,reason:"Storage is not configured."},{status:503});
 const headers={"Cache-Control":"private, no-store","Vary":"Authorization"};
 try{
  const {plan}=await planForRequest(req);
  if(event){
   const game=await boardGame(sport,event,plan);
   return game?NextResponse.json({sport,ready:true,plan,game},{headers}):NextResponse.json({sport,ready:false,reason:"That game has no locked pick."},{status:404,headers});
  }
  const board=await boardFor(sport,plan);
  return NextResponse.json({...board,ready:true,plan,
   notes:["Picks are locked before each game and never edited. Spread and total picks are made against the market line shown, captured when the pick locked.",
    "Probabilities are model estimates. Spread and total probabilities lean on the market, because a sharp line is hard to beat; anything above 52.4% at -110 is a positive expectation if the estimate is right.",
    "A play is a strong moneyline pick (70%+) or a spread or total where our number differs from the market by a threshold fixed in advance."]},{headers});
 }catch{
  return NextResponse.json({sport,ready:false,reason:"The board is temporarily unavailable."},{status:503,headers:{"Cache-Control":"no-store"}});
 }
}
