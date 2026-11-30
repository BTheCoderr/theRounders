import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

import {sessionFromUrl} from "../src/authUrl.ts";
test("magic link tokens are read from the URL fragment only when well formed",()=>{
 const tok="a".repeat(40);
 const s=sessionFromUrl(`therounders://auth#access_token=${tok}&refresh_token=r1&expires_in=3600`);
 assert.equal(s.access_token,tok);assert.equal(s.refresh_token,"r1");assert.ok(s.expires_at>Date.now()/1000);
 assert.equal(sessionFromUrl("therounders://auth#access_token=bad token"),null);
 assert.equal(sessionFromUrl("therounders://auth"),null);
});
test("the app never sends sign-in tokens with data requests (no web-unlocked paid content)",()=>{
 const board=readFileSync(new URL("../src/board.ts",import.meta.url),"utf8");
 assert.ok(!/Authorization/.test(board));
 for(const f of ["../app/(tabs)/index.tsx","../app/(tabs)/markets.tsx","../src/components/ParityPanel.tsx","../src/components/PredictionsPanel.tsx"]){
  const s=readFileSync(new URL(f,import.meta.url),"utf8");
  assert.ok(!/Rounders Pro|\bPRO\b|"Pro"|pricing|checkout|Subscribe/i.test(s),f+" must not show purchase prompts");
 }
});
test("account deletion is reachable from the Account tab",()=>{
 const a=readFileSync(new URL("../app/(tabs)/account.tsx",import.meta.url),"utf8");
 assert.match(a,/Delete my account/);assert.match(a,/deleteAccount\(\)/);
 assert.match(readFileSync(new URL("../src/auth.tsx",import.meta.url),"utf8"),/method:"DELETE"/);
});
