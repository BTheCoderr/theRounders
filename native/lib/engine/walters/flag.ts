/**
 * Experimental feature flag for the Walters-inspired engine. Off unless
 * ROUNDERS_EXPERIMENTAL_WALTERS=1 is set. When off: shadow model ids are not accepted from
 * requests, the weekly shadow comparison does not run and the internal dashboard returns 404.
 * Backtests and research scripts may still evaluate the models directly (they never publish).
 */
export function waltersEnabled():boolean{
 const v=typeof process!=="undefined"?process.env.ROUNDERS_EXPERIMENTAL_WALTERS:undefined;
 return v==="1"||v==="true";
}
