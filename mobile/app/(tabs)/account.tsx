import React,{useState} from "react";
import {Alert,KeyboardAvoidingView,Linking,Platform,Pressable,ScrollView,Text,TextInput} from "react-native";
import {SafeAreaView} from "react-native-safe-area-context";
import Constants from "expo-constants";
import {authConfigured,useAuth} from "../../src/auth";
import {apiOrigin} from "../../src/api";
import {theme} from "../../src/theme";
import {Card,Disclaimer,ui} from "../../src/ui";

const open=(url:string)=>void Linking.openURL(url).catch(()=>Alert.alert("Link unavailable",url));
export default function AccountScreen(){
 const {session,ready,sendCode,verifyCode,signInWithPassword,signOut,deleteAccount}=useAuth();
 const [email,setEmail]=useState(""),[code,setCode]=useState(""),[password,setPassword]=useState(""),[step,setStep]=useState<"email"|"code"|"password">("email");
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState(""),[error,setError]=useState("");
 const run=async(fn:()=>Promise<void>)=>{setBusy(true);setError("");setNotice("");try{await fn();}catch(e){setError(e instanceof Error?e.message:"Something went wrong.");}finally{setBusy(false);}};
 const validEmail=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
 const confirmDelete=()=>Alert.alert("Delete your account?","This permanently deletes your sign-in and account records. It cannot be undone.",[
  {text:"Cancel",style:"cancel"},
  {text:"Delete account",style:"destructive",onPress:()=>void run(async()=>{await deleteAccount();setNotice("Your account was deleted.");setStep("email");setCode("");})}]);
 return <SafeAreaView style={ui.screen} edges={["top"]}>
  <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==="ios"?"padding":undefined}>
  <ScrollView contentContainerStyle={ui.content} keyboardShouldPersistTaps="handled">
   <Text style={ui.h1}>Account</Text>
   <Text style={ui.muted}>An account is optional. Every pick, rating and record in the app works without signing in.</Text>
   {!ready?null:session?<Card>
    <Text style={ui.muted}>Signed in as</Text><Text style={ui.h2}>{session.email||"your account"}</Text>
    <Pressable accessibilityRole="button" style={ui.button} disabled={busy} onPress={()=>void run(signOut)}><Text style={ui.buttonText}>Sign out</Text></Pressable>
   </Card>:!authConfigured?<Card><Text style={ui.muted}>Sign-in is not available in this build.</Text></Card>:<Card>
    <Text style={ui.h2}>Sign in or create an account</Text>
    <TextInput style={ui.input} value={email} onChangeText={setEmail} placeholder="you@example.com" placeholderTextColor={theme.muted}
     autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType="emailAddress" autoComplete="email" accessibilityLabel="Email" editable={step==="email"}/>
    {step==="email"?<>
     <Pressable accessibilityRole="button" style={[ui.primary,(!validEmail||busy)&&{opacity:0.5}]} disabled={!validEmail||busy}
      onPress={()=>void run(async()=>{await sendCode(email);setStep("code");setNotice("We emailed you a 6-digit code. You can also tap the link in the email on this phone.");})}>
      <Text style={ui.primaryText}>{busy?"Sending…":"Email me a code"}</Text></Pressable>
     <Pressable accessibilityRole="button" onPress={()=>setStep("password")}><Text style={{color:theme.accent,fontWeight:"700"}}>Have a password? Sign in with it</Text></Pressable>
    </>:step==="code"?<>
     <TextInput style={ui.input} value={code} onChangeText={t=>setCode(t.replace(/\D/g,"").slice(0,8))} placeholder="6-digit code" placeholderTextColor={theme.muted}
      keyboardType="number-pad" textContentType="oneTimeCode" autoComplete="one-time-code" accessibilityLabel="Sign-in code"/>
     <Pressable accessibilityRole="button" style={[ui.primary,(code.length<6||busy)&&{opacity:0.5}]} disabled={code.length<6||busy}
      onPress={()=>void run(async()=>{await verifyCode(email,code);setCode("");setStep("email");})}><Text style={ui.primaryText}>{busy?"Checking…":"Sign in"}</Text></Pressable>
     <Pressable accessibilityRole="button" onPress={()=>{setStep("email");setCode("");setNotice("");}}><Text style={{color:theme.accent,fontWeight:"700"}}>Use a different email</Text></Pressable>
    </>:<>
     <TextInput style={ui.input} value={password} onChangeText={setPassword} placeholder="Password" placeholderTextColor={theme.muted} secureTextEntry textContentType="password" autoComplete="password" accessibilityLabel="Password"/>
     <Pressable accessibilityRole="button" style={[ui.primary,(!validEmail||!password||busy)&&{opacity:0.5}]} disabled={!validEmail||!password||busy}
      onPress={()=>void run(async()=>{await signInWithPassword(email,password);setPassword("");setStep("email");})}><Text style={ui.primaryText}>{busy?"Signing in…":"Sign in"}</Text></Pressable>
     <Pressable accessibilityRole="button" onPress={()=>{setStep("email");setPassword("");}}><Text style={{color:theme.accent,fontWeight:"700"}}>Email me a code instead</Text></Pressable>
    </>}
   </Card>}
   {notice?<Text style={[ui.muted,{color:theme.success}]} accessibilityLiveRegion="polite">{notice}</Text>:null}
   {error?<Text style={ui.warn} accessibilityLiveRegion="assertive">{error}</Text>:null}
   {session?<Card><Text style={ui.h2}>Delete account</Text>
    <Text style={ui.muted}>Permanently deletes your sign-in and account records. The public pick record is not personal data and stays.</Text>
    <Pressable accessibilityRole="button" style={[ui.button,{borderWidth:1,borderColor:theme.danger}]} disabled={busy} onPress={confirmDelete}><Text style={[ui.buttonText,{color:theme.danger}]}>Delete my account</Text></Pressable>
   </Card>:null}
   <Card>
    <Text style={ui.h2}>About</Text>
    <Text style={ui.muted}>The Rounders is a sports analytics app: model ratings, win probabilities and a public record of every pick. It does not accept wagers, hold money or connect to sportsbook accounts.</Text>
    {[["Privacy policy",apiOrigin+"/privacy"],["Terms of use",apiOrigin+"/terms"],["How the model works",apiOrigin+"/methodology"],["Support",apiOrigin+"/support"]].map(([label,url])=>
     <Pressable key={label} accessibilityRole="link" onPress={()=>open(url)} style={{minHeight:44,justifyContent:"center"}}><Text style={{color:theme.accent,fontWeight:"700"}}>{label}</Text></Pressable>)}
    <Pressable accessibilityRole="link" onPress={()=>open("tel:18004263537")} style={{minHeight:44,justifyContent:"center"}}><Text style={{color:theme.accent,fontWeight:"700"}}>Problem gambling help: 1-800-GAMBLER</Text></Pressable>
    <Text style={ui.fine}>Version {Constants.expoConfig?.version??"1.0.0"}</Text>
   </Card>
   <Disclaimer/>
  </ScrollView>
  </KeyboardAvoidingView>
 </SafeAreaView>;
}
