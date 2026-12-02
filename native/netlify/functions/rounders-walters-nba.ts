import {runScheduledWaltersShadow} from "../../lib/persistence/scheduleRun";

/** Weekly shadow comparison for NBA (internal only; no effect on picks or public pages). */
export default async function handler(_request:Request):Promise<Response>{
 return runScheduledWaltersShadow("NBA");
}
export const config={schedule:"40 15 * * 2"};
