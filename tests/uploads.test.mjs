import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileTooBig, MAX_UPLOAD_MB } from "../src/lib/uploads.ts";

const MB = 1024 * 1024;

test("a phone photo is accepted and an oversized file is explained", () => {
  assert.equal(fileTooBig({ size: 3 * MB }), "");
  assert.equal(fileTooBig({ size: MAX_UPLOAD_MB * MB }), "");
  assert.match(fileTooBig({ size: 6 * MB }), /6\.0 MB.*limit is 4 MB/);
});

// Otherwise a file the form accepts would crash the page
test("the server accepts requests larger than the biggest allowed file", () => {
  const { experimental } = createRequire(import.meta.url)("../next.config.js");
  assert.ok(parseInt(experimental.serverActions.bodySizeLimit) > MAX_UPLOAD_MB);
});
