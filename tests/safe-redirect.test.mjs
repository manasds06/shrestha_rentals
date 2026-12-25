import test from "node:test";
import assert from "node:assert/strict";
import { safeRedirectPath } from "../src/lib/safe-redirect.ts";

const origin = "https://rentals.example";

test("keeps paths on this site", () => {
  assert.equal(safeRedirectPath("/dashboard/rent?filter=paid", origin), "/dashboard/rent?filter=paid");
});

test("falls back for anything that could leave this site", () => {
  for (const next of [null, "", "@evil.com", ".evil.com", "//evil.com", "/\\evil.com", "/\t/evil.com", "https://evil.com", "javascript:alert(1)"]) {
    assert.equal(safeRedirectPath(next, origin), "/dashboard", String(next));
  }
});
