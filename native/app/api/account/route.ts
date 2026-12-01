import {NextResponse} from "next/server";
import {planForRequest,subscriptionsFor} from "../../../lib/billing/server";
import {PLANS} from "../../../lib/billing/plans";
import {billingMode} from "../../../lib/billing/stripe";
import {userFromRequest} from "../../../lib/billing/server";
import {deleteAccount} from "../../../lib/billing/deleteAccount";

export const dynamic="force-dynamic";
export async function GET(req:Request){
 const {plan,user}=await planForRequest(req);
 if(!user)return NextResponse.json({signedIn:false,plan:"free"},{headers:{"Cache-Control":"no-store"}});
 const subs=await subscriptionsFor(user.id).catch(()=>[]);
 return NextResponse.json({signedIn:true,email:user.email,plan,planName:PLANS[plan].name,
  subscriptions:subs.map(s=>({plan:s.plan,status:s.status,currentPeriodEnd:s.current_period_end,cancelAtPeriodEnd:s.cancel_at_period_end})),
  testMode:billingMode()!=="live"},{headers:{"Cache-Control":"no-store"}});
}

/** Permanently delete the signed-in account. Body must be {"confirm":"DELETE"}. */
export async function DELETE(req:Request){
 const user=await userFromRequest(req);
 if(!user)return NextResponse.json({error:"Sign in to delete your account."},{status:401,headers:{"Cache-Control":"no-store"}});
 let body:{confirm?:string}={};try{body=await req.json();}catch{/* empty */}
 if(body.confirm!=="DELETE")return NextResponse.json({error:"Confirmation required."},{status:400,headers:{"Cache-Control":"no-store"}});
 try{
  const r=await deleteAccount(user);
  return NextResponse.json({deleted:true,cancelledSubscriptions:r.cancelled},{headers:{"Cache-Control":"no-store"}});
 }catch{
  return NextResponse.json({error:"Account deletion failed. Nothing was charged; try again or email support."},{status:500,headers:{"Cache-Control":"no-store"}});
 }
}
