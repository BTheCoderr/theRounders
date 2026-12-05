import {runScheduledHandicap} from "../../lib/persistence/scheduleRun";

/** Handicapping engine (shadow): decisions, grading and backfill every 20 minutes. */
export default async function handler(_request:Request):Promise<Response>{
 return runScheduledHandicap();
}
export const config={schedule:"7,27,47 * * * *"};
