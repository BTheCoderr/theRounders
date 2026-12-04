import {runScheduledPeriodScores} from "../../lib/persistence/scheduleRun";

/** Score by period (quarters/halves/periods) for finished games, with a bounded backfill. */
export default async function handler(_request:Request):Promise<Response>{
 return runScheduledPeriodScores();
}
export const config={schedule:"55 * * * *"};
