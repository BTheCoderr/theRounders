import test from "node:test";import assert from "node:assert/strict";import {inflateSync} from "node:zlib";import {readFileSync} from "node:fs";
for(const kind of ["ball","trophy","jersey","board"])test("arena "+kind+" is a valid shared PNG",()=>{
 const path="arena-"+kind+".ts";
 const a=readFileSync(new URL("../app/draft/"+path,import.meta.url),"utf8");
 const b=readFileSync(new URL("../../mobile/src/draft/"+path,import.meta.url),"utf8");
 assert.equal(a,b);
 const match=a.match(/data:image\/png;base64,([A-Za-z0-9+/=]+)/);assert.ok(match);
 const png=Buffer.from(match[1],"base64");assert.equal(png.subarray(0,8).toString("hex"),"89504e470d0a1a0a");
 const width=png.readUInt32BE(16),height=png.readUInt32BE(20);assert.equal(width,320);assert.equal(height,180);
 const data=[];let i=8;while(i<png.length){const n=png.readUInt32BE(i);if(png.toString("ascii",i+4,i+8)==="IDAT")data.push(png.subarray(i+8,i+8+n));i+=12+n}
 const raw=inflateSync(Buffer.concat(data));assert.equal(raw.length,(width+1)*height);
 assert.ok(new Set(raw).size>10);
});

import {classicLobbyArt,dynastyLobbyArt,dailyLobbyArt,hoopLobbyArt} from "../app/draft/lobbyArt.ts";
test("lobby artwork uses original resolution-independent vector illustrations",()=>{
 const assets=[classicLobbyArt,dynastyLobbyArt,dailyLobbyArt,hoopLobbyArt];
 assert.equal(new Set(assets).size,4);
 for(const art of assets){
  assert.ok(art.startsWith("data:image/svg+xml;charset=utf-8,"));
  const markup=decodeURIComponent(art.split(",")[1]);
  assert.match(markup,/viewBox="0 0 960 540"/);
  assert.match(markup,/<\/svg>$/);
  assert.doesNotMatch(markup,/<image|<script|<foreignObject|base64/);
 }
});
