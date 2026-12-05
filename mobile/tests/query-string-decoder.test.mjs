import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const queryString = require("query-string");
const decoder = JSON.parse(readFileSync(join(dirname(require.resolve("decode-uri-component")), "package.json"), "utf8"));

test("navigation query strings use the patched decoder", () => {
  assert.equal(decoder.version, "0.5.1");
  assert.equal(queryString.stringify({ author: "Jane", id: 42 }, { sort: false }), "author=Jane&id=42");
  const parsed = queryString.parse("a=hello%20world&b=1");
  assert.equal(parsed.a, "hello world");
  assert.equal(parsed.b, "1");

  const started = Date.now();
  const hostile = queryString.parse(`q=${"%".repeat(4000)}`);
  assert.equal(typeof hostile.q, "string");
  assert.ok(Date.now() - started < 1000);
});
