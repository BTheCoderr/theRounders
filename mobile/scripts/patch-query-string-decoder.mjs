import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const file = resolve(dirname(fileURLToPath(import.meta.url)), "../node_modules/query-string/index.js");
const needle = "const decodeComponent = require('decode-uri-component');";
const replacement = `const decodeComponentModule = require('decode-uri-component');
const decodeComponent = typeof decodeComponentModule === 'function' ? decodeComponentModule : decodeComponentModule.default;`;

if (!existsSync(file)) {
  console.log("query-string is not installed; decoder interop patch skipped.");
  process.exit(0);
}

const source = readFileSync(file, "utf8");
if (source.includes(replacement)) {
  process.exit(0);
}
if (!source.includes(needle)) {
  console.error("query-string decoder call site changed; refusing to leave the vulnerable import in place.");
  process.exit(1);
}
writeFileSync(file, source.replace(needle, replacement));
