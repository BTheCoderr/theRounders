import {runScheduledWaltersShadow} from "../../lib/persistence/scheduleRun";

/** Weekly shadow comparison for NFL (internal only; no effect on picks or public pages). */
export default async function handler(_request:Request):Promise<Response>{
 return runScheduledWaltersShadow("NFL");
}
export const config={schedule:"10 15 * * 2"};
