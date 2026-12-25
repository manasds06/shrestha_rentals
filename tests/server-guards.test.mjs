// Every server action is a public HTTP endpoint, whatever page shows it.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, globSync } from "node:fs";

// Actions a tenant may call. Everything else must require an admin.
const TENANT_ACTIONS = new Set([
  "sendMessage",
  "markThreadAsRead",
  "tenantMarkPaid",
  "submitMaintenanceRequest",
  "getSignedUrl",
]);
const TENANT_PAGES = new Set([
  "src/app/dashboard/page.tsx",
  "src/app/dashboard/rent/page.tsx",
  "src/app/dashboard/unit/page.tsx",
  "src/app/dashboard/maintenance/page.tsx",
  "src/app/dashboard/maintenance/new/page.tsx",
  "src/app/dashboard/messages/page.tsx",
]);

test("each server action checks the caller before anything else", () => {
  let seen = 0;
  for (const file of globSync("src/app/**/actions.ts")) {
    const source = readFileSync(file, "utf8");
    for (const chunk of source.split("export async function ").slice(1)) {
      const name = chunk.match(/^\w+/)[0];
      const firstAwait = chunk.match(/await (\w+)/)?.[1];
      const expected = TENANT_ACTIONS.has(name) ? "requireAuth" : "requireAdmin";
      assert.equal(firstAwait, expected, `${file}: ${name}`);
      seen++;
    }
  }
  assert.ok(seen >= 25, `only found ${seen} actions`);
});

test("each dashboard page checks the caller before anything else", () => {
  for (const file of globSync("src/app/dashboard/**/page.tsx")) {
    const body = readFileSync(file, "utf8").split("export default async function ")[1];
    const expected = TENANT_PAGES.has(file) ? "requireAuth" : "requireAdmin";
    assert.equal(body.match(/await (\w+)/)?.[1], expected, file);
  }
});

test("the service role client is only used by the invite action", () => {
  const users = globSync("src/**/*.{ts,tsx}").filter((f) =>
    readFileSync(f, "utf8").includes("lib/supabase/admin")
  );
  assert.deepEqual(users, ["src/app/dashboard/tenants/actions.ts"]);
});
