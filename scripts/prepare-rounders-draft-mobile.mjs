// Assemble a game-only Expo project without copying analytics screens, credentials or routes.
// Output is for private local QA unless rights clearance and a separate EAS identity are verified.
import {cpSync,existsSync,mkdirSync,readFileSync,writeFileSync} from "node:fs";
import {resolve,dirname,relative,isAbsolute} from "node:path";
import {fileURLToPath} from "node:url";
import {execFileSync} from "node:child_process";
const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const source=resolve(root,"mobile");
const dest=resolve(process.argv[2]??resolve(root,".rounders-draft-mobile"));
if(existsSync(dest))throw Error("Choose a new empty staging directory: "+dest);
const rel=relative(root,dest);
if(!rel||(!rel.startsWith("..")&&!isAbsolute(rel)&&rel!==".rounders-draft-mobile"))throw Error("Use .rounders-draft-mobile or a directory outside the repository");
execFileSync("python3",[resolve(root,"scripts/import_historical_draft.py")],{stdio:"inherit"});
mkdirSync(resolve(dest,"app"),{recursive:true});mkdirSync(resolve(dest,"src"),{recursive:true});mkdirSync(resolve(dest,"assets"),{recursive:true});
cpSync(resolve(source,"src/draft"),resolve(dest,"src/draft"),{recursive:true});
cpSync(resolve(source,"assets/icon.png"),resolve(dest,"assets/icon.png"));
for(const name of ["package-lock.json","tsconfig.json"])cpSync(resolve(source,name),resolve(dest,name));
const pkg=JSON.parse(readFileSync(resolve(source,"package.json"),"utf8"));
// Preserve package dependency versions and the lockfile; remove analytics and parent-repo scripts.
pkg.scripts={start:"expo start",typecheck:"tsc --noEmit",ios:"expo start --ios",android:"expo start --android"};
writeFileSync(resolve(dest,"package.json"),JSON.stringify(pkg,null,2)+"\n");
const config={expo:{name:"Rounders Draft",slug:"rounders-draft",scheme:"roundersdraft",version:"1.0.0",orientation:"portrait",userInterfaceStyle:"dark",newArchEnabled:true,backgroundColor:"#060D19",owner:"bferrell514",icon:"./assets/icon.png",ios:{supportsTablet:false,bundleIdentifier:"com.bthecoderr.roundersdraft",infoPlist:{ITSAppUsesNonExemptEncryption:false},config:{usesNonExemptEncryption:false}},android:{package:"com.bthecoderr.roundersdraft"},plugins:["expo-router"],experiments:{typedRoutes:true}}};
writeFileSync(resolve(dest,"app.json"),JSON.stringify(config,null,2)+"\n");
writeFileSync(resolve(dest,"app/index.tsx"),'import DraftRoom from "../src/draft/DraftRoom";\nexport default function Game(){return <DraftRoom standalone/>}\n');
writeFileSync(resolve(dest,"app/_layout.tsx"),'import {Stack} from "expo-router";\nimport {StatusBar} from "expo-status-bar";\nimport {GestureHandlerRootView} from "react-native-gesture-handler";\nimport {SafeAreaProvider} from "react-native-safe-area-context";\nexport default function Layout(){return <GestureHandlerRootView style={{flex:1,backgroundColor:"#060D19"}}><SafeAreaProvider><StatusBar style="light"/><Stack screenOptions={{headerShown:false,contentStyle:{backgroundColor:"#060D19"}}}/></SafeAreaProvider></GestureHandlerRootView>}\n');
writeFileSync(resolve(dest,".gitignore"),"node_modules/\n.expo/\n.env*\n");
writeFileSync(resolve(dest,"PRIVATE_QA_ONLY.md"),"This game-only staging project contains uncleared historical data. Do not distribute, run EAS signing, or submit to Apple. The bundle ID is proposed and unregistered. No EAS project ID has been assigned.\n");
console.log("Game-only Expo QA project staged at "+dest+". No analytics routes, backend credentials, or existing EAS project ID copied. Signing and distribution remain blocked.");
