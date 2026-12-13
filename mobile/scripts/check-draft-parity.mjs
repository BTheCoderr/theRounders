import {readFileSync} from "node:fs";
const names=["engine","challenge","clock","records","progression","dynasty","quiz","hall","savedDraft","scout","identity","migration","catalog","restricted","clutch","historicalDraft","historical.generated","possessions","draftBoard","cosmetics","museumRecords","weekly","careerMilestones","franchiseIdentity","rivalries","seasonGrade"];
for(const name of names){const mobile=readFileSync(new URL("../src/draft/"+name+".ts",import.meta.url));const web=readFileSync(new URL("../../native/app/draft/"+name+".ts",import.meta.url));if(!mobile.equals(web))throw Error("Draft engine parity mismatch: "+name)}
console.log("Verified "+names.length+" shared engine modules.");
