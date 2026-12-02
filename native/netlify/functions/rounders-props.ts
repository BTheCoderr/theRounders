import {runScheduledProps} from "../../lib/persistence/scheduleRun";

/** Hourly NBA props: box scores, locking and grading. */
export default async function handler(_request:Request):Promise<Response>{
 return runScheduledProps();
}
export const config={schedule:"50 * * * *"};
