import {runScheduledSharp} from "../../lib/persistence/scheduleRun";

/** OddsPapi (Pinnacle) discovery and one daily capture, stored raw for review; no-op without ODDSPAPI_API_KEY. */
export default async function handler(_request:Request):Promise<Response>{
 return runScheduledSharp();
}
export const config={schedule:"17,47 * * * *"};
