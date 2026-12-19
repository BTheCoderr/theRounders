import test from "node:test";
import assert from "node:assert/strict";
import {launchModes,lobbyTabs} from "../app/draft/launch.ts";
test("basketball-first release preserves dynasty and holds later sports",()=>{assert.equal(launchModes.basketball,true);assert.equal(launchModes.dynasty,true);assert.equal(launchModes.football,false);assert.equal(launchModes.college,false);assert.deepEqual(lobbyTabs,["play","quiz","rewards","profile"])});
