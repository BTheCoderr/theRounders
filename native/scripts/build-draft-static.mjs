// Build only the basketball game; never export the analytics application.
import {cpSync,mkdirSync,mkdtempSync,readFileSync,writeFileSync,rmSync,existsSync} from "node:fs";
import {tmpdir} from "node:os";
import {resolve,join,dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {execFileSync} from "node:child_process";
const native=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const output=resolve(process.argv[2]||"rounders-draft-dist");
const basePath=process.env.DRAFT_BASE_PATH||"";
if(basePath&&!/^\/[A-Za-z0-9_-]+$/.test(basePath))throw Error("Invalid Pages base path");
if(existsSync(output))throw Error("Output already exists; choose an empty destination");
execFileSync("python3",[resolve(native,"../scripts/import_historical_draft.py")],{stdio:"inherit"});
const work=mkdtempSync(join(tmpdir(),"rounders-draft-"));
try{
 for(const name of ["package.json","package-lock.json","tsconfig.json"])cpSync(join(native,name),join(work,name));
 mkdirSync(join(work,"app"));
 cpSync(join(native,"app","draft"),join(work,"app","draft"),{recursive:true});
 for(const mode of ["football","college"])rmSync(join(work,"app","draft",mode),{recursive:true,force:true});
 cpSync(join(native,"app","globals.css"),join(work,"app","globals.css"));
 writeFileSync(join(work,"app","layout.tsx"),`import "./globals.css";import type {Metadata} from "next";
 export const metadata:Metadata={title:"Rounders Draft",description:"Draft. Simulate. Build a legacy."};
 export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}`);
 writeFileSync(join(work,"app","page.tsx"),'export {default} from "./draft/page";');
 writeFileSync(join(work,"next.config.mjs"),"export default "+JSON.stringify({output:"export",trailingSlash:true,basePath,images:{unoptimized:true}}));
 const npm=process.platform==="win32"?"npm.cmd":"npm";
 execFileSync(npm,["ci"],{cwd:work,stdio:"inherit"});
 execFileSync(npm,["run","build"],{cwd:work,stdio:"inherit",env:{...process.env,NEXT_TELEMETRY_DISABLED:"1"}});
 for(const page of ["index.html","draft/index.html","draft/dynasty/index.html"])if(!existsSync(join(work,"out",page)))throw Error("Missing exported page: "+page);
 cpSync(join(work,"out"),output,{recursive:true});
 writeFileSync(join(output,".nojekyll"),"");
 console.log("Standalone Draft exported to "+output);
}finally{rmSync(work,{recursive:true,force:true})}
