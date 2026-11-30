export type Session={access_token:string;refresh_token:string;expires_at:number;email?:string};
/** Pull tokens out of a therounders://auth#access_token=... magic-link URL; null unless well formed. */
export function sessionFromUrl(url:string):Session|null{
 const frag=url.includes("#")?url.slice(url.indexOf("#")+1):url.includes("?")?url.slice(url.indexOf("?")+1):"";
 const p=new URLSearchParams(frag);const at=p.get("access_token");
 if(!at||!/^[A-Za-z0-9._-]{20,4096}$/.test(at))return null;
 return {access_token:at,refresh_token:p.get("refresh_token")||"",expires_at:Number(p.get("expires_at"))||Math.floor(Date.now()/1000)+Number(p.get("expires_in")||3600)};
}
