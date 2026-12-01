import React,{createContext,useCallback,useContext,useEffect,useMemo,useRef,useState} from "react";
import {AppState} from "react-native";
import * as Linking from "expo-linking";
import * as SecureStore from "expo-secure-store";
import {apiOrigin} from "./api";
import {sessionFromUrl,type Session} from "./authUrl";
export type {Session};

/**
 * Supabase email sign-in for the app. The session (access + refresh token) is kept in the iOS
 * Keychain via expo-secure-store, refreshed five minutes before it expires and whenever the app
 * returns to the foreground, so people stay signed in across launches.
 * Sign-in methods: a 6-digit email code (primary), the magic link opened on this device
 * (therounders://auth), or a password for accounts that have one (the App Review demo account).
 */
const KEY="rounders.session.v1";
export const SUPABASE_URL=(process.env.EXPO_PUBLIC_SUPABASE_URL||"").replace(/\/+$/,"");
const APIKEY=process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY||"";
export const authConfigured=Boolean(SUPABASE_URL&&APIKEY);
export const AUTH_REDIRECT="therounders://auth";

async function readSession():Promise<Session|null>{
 try{const raw=await SecureStore.getItemAsync(KEY);const s=raw?JSON.parse(raw) as Session:null;return s&&s.access_token?s:null;}catch{return null;}
}
async function writeSession(s:Session|null){
 try{if(s)await SecureStore.setItemAsync(KEY,JSON.stringify(s),{keychainAccessible:SecureStore.AFTER_FIRST_UNLOCK});else await SecureStore.deleteItemAsync(KEY);}catch{/* keychain unavailable */}
}
async function auth(path:string,init:RequestInit&{token?:string}={}){
 if(!authConfigured)throw new Error("Sign-in is not configured in this build.");
 const res=await fetch(SUPABASE_URL+"/auth/v1/"+path,{...init,headers:{apikey:APIKEY,"Content-Type":"application/json",...(init.token?{Authorization:"Bearer "+init.token}:{}),...init.headers}});
 const body=await res.json().catch(()=>({})) as Record<string,unknown>;
 if(!res.ok){
  const msg=String(body.msg||body.error_description||body.message||"");
  if(res.status===429)throw new Error("Too many attempts. Wait a minute and try again.");
  throw new Error(/expired|invalid/i.test(msg)?"That code is wrong or has expired. Request a new one.":"Sign-in failed. Try again.");
 }
 return body;
}
const toSession=(b:Record<string,unknown>,email?:string):Session=>({access_token:String(b.access_token),refresh_token:String(b.refresh_token||""),
 expires_at:Number(b.expires_at)||Math.floor(Date.now()/1000)+Number(b.expires_in||3600),
 email:(b.user as {email?:string}|undefined)?.email||email});

type Ctx={session:Session|null;ready:boolean;
 sendCode(email:string):Promise<void>;verifyCode(email:string,code:string):Promise<void>;signInWithPassword(email:string,password:string):Promise<void>;
 signOut():Promise<void>;deleteAccount():Promise<void>;};
const AuthContext=createContext<Ctx|null>(null);
export function useAuth(){const c=useContext(AuthContext);if(!c)throw new Error("AuthProvider missing");return c;}

export function AuthProvider({children}:{children:React.ReactNode}){
 const [session,setSession]=useState<Session|null>(null),[ready,setReady]=useState(false);
 const current=useRef<Session|null>(null);
 const save=useCallback(async(s:Session|null)=>{current.current=s;setSession(s);await writeSession(s);},[]);
 const refresh=useCallback(async()=>{
  const s=current.current;if(!s)return;
  if(s.expires_at-Date.now()/1000>300){
   if(!s.email){try{const u=await auth("user",{token:s.access_token}) as {email?:string};await save({...s,email:u.email});}catch{/* keep */}}
   return;
  }
  if(!s.refresh_token){await save(null);return;}
  try{await save(toSession(await auth("token?grant_type=refresh_token",{method:"POST",body:JSON.stringify({refresh_token:s.refresh_token})}),s.email));}
  catch{await save(null);}   // refresh token revoked or expired: sign out cleanly
 },[save]);
 useEffect(()=>{let alive=true;void readSession().then(async s=>{if(!alive)return;current.current=s;setSession(s);await refresh();if(alive)setReady(true);});return()=>{alive=false;};},[refresh]);
 useEffect(()=>{const sub=AppState.addEventListener("change",st=>{if(st==="active")void refresh();});const t=setInterval(()=>void refresh(),4*60*1000);return()=>{sub.remove();clearInterval(t);};},[refresh]);
 // Magic link opened on this device.
 const url=Linking.useURL();
 useEffect(()=>{if(!url||!url.startsWith(AUTH_REDIRECT))return;const s=sessionFromUrl(url);if(s){current.current=s;void save(s).then(refresh);}},[url,save,refresh]);
 const value=useMemo<Ctx>(()=>({session,ready,
  async sendCode(email){await auth("otp",{method:"POST",body:JSON.stringify({email:email.trim().toLowerCase(),create_user:true,options:{email_redirect_to:AUTH_REDIRECT}})});},
  async verifyCode(email,code){await save(toSession(await auth("verify",{method:"POST",body:JSON.stringify({type:"email",email:email.trim().toLowerCase(),token:code.trim()})}),email.trim().toLowerCase()));},
  async signInWithPassword(email,password){await save(toSession(await auth("token?grant_type=password",{method:"POST",body:JSON.stringify({email:email.trim().toLowerCase(),password})}),email.trim().toLowerCase()));},
  async signOut(){const s=current.current;if(s){try{await auth("logout",{method:"POST",token:s.access_token});}catch{/* still clear locally */}}await save(null);},
  async deleteAccount(){
   const s=current.current;if(!s)throw new Error("Sign in first.");
   const res=await fetch(apiOrigin+"/api/account",{method:"DELETE",headers:{Authorization:"Bearer "+s.access_token,"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify({confirm:"DELETE"})});
   if(!res.ok){const b=await res.json().catch(()=>({})) as {error?:string};throw new Error(b.error||"Account deletion failed. Try again or email support.");}
   await save(null);
  }}),[session,ready,save]);
 return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
