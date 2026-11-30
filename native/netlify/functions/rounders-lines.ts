import {runScheduledLines} from "../../lib/persistence/scheduleRun";

/** Daily college closing lines (CollegeFootballData / CollegeBasketballData); no-op without CFBD_API_KEY. */
export default async function handler(_request:Request):Promise<Response>{
 return runScheduledLines();
}
export const config={schedule:"40 9 * * *"};
