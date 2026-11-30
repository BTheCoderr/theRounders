import {authAdmin,rest} from "../persistence/history";
import {stripe,stripeKey} from "./stripe";
import {subscriptionsFor,type SessionUser} from "./server";

/**
 * Permanent account deletion (App Store guideline 5.1.1(v); also offered on the website):
 *  1. cancel every live Stripe subscription immediately, so the person is never billed again;
 *  2. delete the account's subscription and customer rows;
 *  3. delete the Supabase Auth user (email and sessions).
 * Locked predictions and the public record are not personal data and are kept.
 */
const LIVE=new Set(["active","trialing","past_due","unpaid","incomplete"]);
export async function deleteAccount(user:SessionUser):Promise<{cancelled:number}>{
 const subs=await subscriptionsFor(user.id);
 let cancelled=0;
 // No Stripe key at all = no Stripe subscriptions to cancel. Any other key problem stops the
 // deletion, so a paying subscription is never orphaned (deleted rows, still billing).
 let billing=true;try{stripeKey();}catch(e){if(e instanceof Error&&/not configured/.test(e.message))billing=false;else throw e;}
 for(const s of subs){
  if(!LIVE.has(s.status))continue;
  if(!billing)throw new Error("Billing is not configured; cannot cancel an active subscription");
  try{await stripe("DELETE","subscriptions/"+encodeURIComponent(s.stripe_subscription_id));cancelled++;}
  catch(e){if(!/resource_missing|No such subscription|canceled/i.test(e instanceof Error?e.message:""))throw e;}
 }
 const id=encodeURIComponent(user.id);
 await rest("rounders_subscriptions?user_id=eq."+id,{method:"DELETE",headers:{Prefer:"return=minimal"}});
 await rest("rounders_customers?user_id=eq."+id,{method:"DELETE",headers:{Prefer:"return=minimal"}});
 const r=await authAdmin("users/"+id,{method:"DELETE"});
 if(!r.ok&&r.status!==404)throw new Error("Auth deletion failed ("+r.status+")");
 return {cancelled};
}
