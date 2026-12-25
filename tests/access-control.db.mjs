// Proves what a tenant can and cannot do, straight against the database API
// with a tenant's own session, which is what an attacker would use.
//
// Creates and deletes users, so it only runs against a local Supabase.
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const url = process.env.TEST_SUPABASE_URL ?? "";
const anonKey = process.env.TEST_SUPABASE_ANON_KEY;
const serviceKey = process.env.TEST_SUPABASE_SERVICE_ROLE_KEY;
if (!["127.0.0.1", "localhost"].includes(URL.canParse(url) ? new URL(url).hostname : "")) {
  throw new Error("Refusing to run: TEST_SUPABASE_URL must be a local Supabase.");
}

const options = { auth: { persistSession: false, autoRefreshToken: false } };
const service = createClient(url, serviceKey, options);
const anon = createClient(url, anonKey, options);
const run = randomUUID().slice(0, 8);

const users = {};
const clients = {};
let property;
const units = {};
const leases = {};
const payments = {};
const requests = {};
const docs = {};

async function must(query) {
  const { data, error } = await query;
  assert.equal(error, null, error?.message);
  return data;
}
const insert = (table, row) => must(service.from(table).insert(row).select().single());
const read = (table, id) => must(service.from(table).select("*").eq("id", id).single());

async function addUser(name) {
  const email = `${name}-${run}@example.test`;
  const password = randomUUID();
  const { user } = await must(
    service.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: name, role: "admin" } })
  );
  users[name] = user.id;
  clients[name] = createClient(url, anonKey, options);
  await must(clients[name].auth.signInWithPassword({ email, password }));
}

async function addDoc(key, unit, tenant, type) {
  const path = `${property.id}/${unit.id}/${type}/${key}-${run}.txt`;
  await must(service.storage.from("documents").upload(path, new Blob([key]), { contentType: "text/plain" }));
  docs[key] = await insert("documents", {
    unit_id: unit.id, property_id: property.id, tenant_id: tenant, document_type: type,
    name: key, file_url: path, uploaded_by: users.landlord,
  });
}

before(async () => {
  for (const name of ["landlord", "alice", "bob", "former", "stranger"]) await addUser(name);
  await must(service.from("users").update({ role: "admin" }).eq("id", users.landlord));

  property = await insert("properties", {
    address: `Test ${run}`, city: "Testville", province: "ON", property_type: "detached", purchase_price: 1,
    purchase_date: "2020-01-01", mortgage_amount: 1, mortgage_balance: 1, monthly_mortgage_payment: 1, interest_rate: 1,
  });
  for (const [name, unit, status] of [["former", "one", "terminated"], ["alice", "one", "active"], ["bob", "two", "active"]]) {
    units[unit] ??= await insert("units", { property_id: property.id, unit_name: unit, bedrooms: 1, bathrooms: 1, monthly_rent: 1000 });
    leases[name] = await insert("leases", {
      unit_id: units[unit].id, tenant_id: users[name], start_date: "2026-01-01", end_date: "2026-12-31",
      monthly_rent: 1000, deposit_amount: 1000, status,
    });
    payments[name] = await insert("rent_payments", { lease_id: leases[name].id, due_date: "2026-02-01", amount_due: 1000 });
    requests[name] = await insert("maintenance_requests", { unit_id: units[unit].id, tenant_id: users[name], title: name, description: name });
    await insert("utilities", {
      property_id: property.id, unit_id: units[unit].id, utility_type: "gas", provider: name, monthly_amount: 1, paid_by: "tenant", due_day_of_month: 1,
    });
  }
  await insert("expenses", { property_id: property.id, category: "repair", amount: 1, expense_date: "2026-01-01", description: "x" });
  await must(service.storage.from("receipts").upload(`${property.id}/${run}.txt`, new Blob(["r"]), { contentType: "text/plain" }));

  await addDoc("former-id", units.one, users.former, "id");
  await addDoc("unattributed-lease", units.one, null, "lease");
  await addDoc("house-rules", units.one, null, "other");
  await addDoc("alice-lease", units.one, users.alice, "lease");
  await addDoc("bob-id", units.two, users.bob, "id");
});

after(async () => {
  const paths = Object.values(docs).map((d) => d.file_url);
  if (paths.length) await service.storage.from("documents").remove(paths);
  if (property) {
    await service.storage.from("receipts").remove([`${property.id}/${run}.txt`]);
    await service.from("documents").delete().eq("property_id", property.id);
    await service.from("properties").delete().eq("id", property.id);
  }
  for (const id of Object.values(users)) await service.auth.admin.deleteUser(id);
});

test("signup metadata cannot grant admin", async () => {
  assert.equal((await read("users", users.alice)).role, "tenant");
});

test("a tenant cannot make themselves admin", async () => {
  const { error } = await clients.alice.from("users").update({ role: "admin" }).eq("id", users.alice);
  assert.ok(error);
  assert.equal((await read("users", users.alice)).role, "tenant");
});

test("a tenant can edit their own phone, and nobody else's row", async () => {
  await must(clients.alice.from("users").update({ phone: "1" }).eq("id", users.alice));
  await clients.alice.from("users").update({ phone: "2" }).eq("id", users.bob);
  assert.equal((await read("users", users.alice)).phone, "1");
  assert.equal((await read("users", users.bob)).phone, null);
});

test("a tenant reads only their own rows", async () => {
  const ids = async (table) => (await must(clients.alice.from(table).select("*"))).map((r) => r.id).sort();
  assert.deepEqual(await ids("users"), [users.alice]);
  assert.deepEqual(await ids("leases"), [leases.alice.id]);
  assert.deepEqual(await ids("rent_payments"), [payments.alice.id]);
  assert.deepEqual(await ids("maintenance_requests"), [requests.alice.id]);
  assert.deepEqual(await ids("units"), [units.one.id]);
  assert.deepEqual(await ids("documents"), [docs["alice-lease"].id, docs["house-rules"].id].sort());
  assert.deepEqual(await ids("properties"), []);
  assert.deepEqual(await ids("expenses"), []);
  const utilities = await must(clients.alice.from("utilities").select("unit_id"));
  assert.ok(utilities.length > 0 && utilities.every((u) => u.unit_id === units.one.id));
});

test("someone who is not signed in, or has no lease, reads nothing", async () => {
  for (const table of ["users", "properties", "units", "leases", "rent_payments", "utilities", "maintenance_requests", "expenses", "documents", "messages"]) {
    assert.deepEqual((await anon.from(table).select("*")).data ?? [], [], `anon ${table}`);
    if (table !== "users") assert.deepEqual(await must(clients.stranger.from(table).select("*")), [], `stranger ${table}`);
  }
  assert.deepEqual(await must(clients.stranger.rpc("get_landlord")), []);
  assert.deepEqual(await must(clients.stranger.rpc("get_my_units")), []);
  assert.ok((await anon.rpc("get_my_units")).error);
});

test("a tenant sees the address of their own unit, without the property's finances", async () => {
  const mine = await must(clients.alice.rpc("get_my_units"));
  assert.deepEqual(mine, [{ lease_id: leases.alice.id, unit_id: units.one.id, unit_name: "one", address: property.address, city: "Testville" }]);
});

test("a lease cannot have two payments for the same due date", async () => {
  const { error } = await clients.landlord.from("rent_payments").insert({ lease_id: leases.bob.id, due_date: "2026-02-01", amount_due: 1 });
  assert.equal(error?.code, "23505");
});

test("a tenant cannot change leases, payments, units, documents or requests, even their own", async () => {
  const attempts = [
    ["leases", leases, { monthly_rent: 1 }],
    ["rent_payments", payments, { status: "paid", admin_confirmed: true }],
    ["rent_payments", payments, { reminded_on: "2026-02-02" }],
    ["maintenance_requests", requests, { status: "closed" }],
  ];
  for (const [table, rows, change] of attempts) {
    for (const name of ["alice", "bob"]) {
      await clients.alice.from(table).update(change).eq("id", rows[name].id);
      await clients.alice.from(table).delete().eq("id", rows[name].id);
      assert.deepEqual(await read(table, rows[name].id), rows[name], `${table} ${name}`);
    }
  }
  for (const doc of Object.values(docs)) {
    await clients.alice.from("documents").update({ tenant_id: users.alice }).eq("id", doc.id);
    await clients.alice.from("documents").delete().eq("id", doc.id);
    assert.deepEqual(await read("documents", doc.id), doc);
  }
  await clients.alice.from("units").update({ monthly_rent: 1 }).eq("id", units.one.id);
  assert.equal((await read("units", units.one.id)).monthly_rent, 1000);
});

test("a tenant cannot insert admin records", async () => {
  const rows = {
    leases: { unit_id: units.two.id, tenant_id: users.alice, start_date: "2026-01-01", end_date: "2026-12-31", monthly_rent: 1, deposit_amount: 1 },
    rent_payments: { lease_id: leases.alice.id, due_date: "2026-03-01", amount_due: 0 },
    units: { property_id: property.id, unit_name: "x", bedrooms: 1, bathrooms: 1, monthly_rent: 1 },
    expenses: { property_id: property.id, category: "repair", amount: 1, expense_date: "2026-01-01", description: "x" },
    documents: { tenant_id: users.alice, document_type: "id", name: "x", file_url: docs["bob-id"].file_url, uploaded_by: users.alice },
  };
  for (const [table, row] of Object.entries(rows)) {
    assert.ok((await clients.alice.from(table).insert(row)).error, table);
  }
});

test("mark_rent_paid only flags the caller's own open payment", async () => {
  assert.ok((await clients.alice.rpc("mark_rent_paid", { payment_id: payments.bob.id })).error);
  assert.ok((await anon.rpc("mark_rent_paid", { payment_id: payments.bob.id })).error);
  assert.deepEqual(await read("rent_payments", payments.bob.id), payments.bob);

  await must(clients.alice.rpc("mark_rent_paid", { payment_id: payments.alice.id }));
  assert.deepEqual(await read("rent_payments", payments.alice.id), { ...payments.alice, tenant_marked_paid: true });

  const settled = await insert("rent_payments", { lease_id: leases.alice.id, due_date: "2026-04-01", amount_due: 1, status: "paid", admin_confirmed: true });
  await must(clients.alice.rpc("mark_rent_paid", { payment_id: settled.id }));
  assert.equal((await read("rent_payments", settled.id)).tenant_marked_paid, false);
});

test("a tenant files requests for their own unit only, without admin fields", async () => {
  const request = { unit_id: units.one.id, tenant_id: users.alice, title: "t", description: "d", priority: "low" };
  await must(clients.alice.from("maintenance_requests").insert(request));
  for (const change of [
    { unit_id: units.two.id }, { tenant_id: users.bob }, { status: "resolved" },
    { admin_notes: "approved" }, { created_at: "2020-01-01" },
  ]) {
    assert.ok((await clients.alice.from("maintenance_requests").insert({ ...request, ...change })).error, JSON.stringify(change));
  }
  const former = { ...request, tenant_id: users.former };
  assert.ok((await clients.former.from("maintenance_requests").insert(former)).error, "former tenant");
});

test("messages stay between one tenant and the landlord, and cannot be forged", async () => {
  const landlord = await must(clients.alice.rpc("get_landlord").single());
  assert.deepEqual(Object.keys(landlord).sort(), ["full_name", "id"]);

  const { landlord: admin, alice, bob } = users;
  await must(clients.alice.from("messages").insert({ sender_id: alice, recipient_id: admin, content: "from alice" }));
  await must(clients.landlord.from("messages").insert({ sender_id: admin, recipient_id: alice, content: "notice" }));

  assert.deepEqual(await must(clients.bob.from("messages").select("*")), []);
  assert.equal((await must(clients.alice.from("messages").select("*"))).length, 2);

  for (const row of [
    { sender_id: alice, recipient_id: bob, content: "to a tenant" },
    { sender_id: admin, recipient_id: alice, content: "posing as landlord" },
    { sender_id: alice, recipient_id: admin, content: "backdated", created_at: "2020-01-01" },
  ]) {
    assert.ok((await clients.alice.from("messages").insert(row)).error, row.content);
  }
  assert.ok((await clients.landlord.from("messages").insert({ sender_id: alice, recipient_id: admin, content: "posing" })).error);

  const received = await must(service.from("messages").select("*").eq("recipient_id", alice).single());
  assert.ok((await clients.alice.from("messages").update({ content: "rent waived" }).eq("id", received.id)).error);
  assert.ok((await clients.alice.from("messages").update({ sender_id: alice }).eq("id", received.id)).error);
  await must(clients.alice.from("messages").update({ read: true }).eq("id", received.id));
  assert.deepEqual(await read("messages", received.id), { ...received, read: true });
});

test("files open only for the tenant whose document row allows it", async () => {
  const canOpen = async (client, key) => {
    const bucket = client.storage.from("documents");
    const direct = await bucket.download(docs[key].file_url);
    const signed = await bucket.createSignedUrl(docs[key].file_url, 60);
    assert.equal(!direct.error, !signed.error, `${key}: download and signed URL disagree`);
    return !direct.error;
  };
  const access = {};
  for (const name of ["alice", "bob", "former", "stranger", "landlord"]) {
    access[name] = [];
    for (const key of Object.keys(docs)) if (await canOpen(clients[name], key)) access[name].push(key);
  }
  assert.deepEqual(access, {
    alice: ["house-rules", "alice-lease"],
    bob: ["bob-id"],
    former: ["former-id"],
    stranger: [],
    landlord: Object.keys(docs),
  });
  for (const key of Object.keys(docs)) assert.equal(await canOpen(anon, key), false, `anon ${key}`);

  const publicUrl = service.storage.from("documents").getPublicUrl(docs["bob-id"].file_url).data.publicUrl;
  assert.equal((await fetch(publicUrl)).ok, false, "bucket is public");
});

test("a tenant cannot write files or reach receipts", async () => {
  const documents = clients.alice.storage.from("documents");
  assert.ok((await documents.upload(`${property.id}/x-${run}.txt`, new Blob(["x"]))).error);
  await documents.remove([docs["alice-lease"].file_url, docs["bob-id"].file_url]);
  await documents.update(docs["alice-lease"].file_url, new Blob(["forged"]));
  const file = await must(service.storage.from("documents").download(docs["alice-lease"].file_url));
  assert.equal(await file.text(), "alice-lease");
  await must(service.storage.from("documents").download(docs["bob-id"].file_url));

  const receipts = clients.alice.storage.from("receipts");
  assert.ok((await receipts.download(`${property.id}/${run}.txt`)).error);
  assert.deepEqual((await receipts.list(property.id)).data ?? [], []);
});

test("the landlord can still do the job", async () => {
  await must(clients.landlord.from("rent_payments").update({ status: "paid", admin_confirmed: true }).eq("id", payments.bob.id));
  await must(clients.landlord.from("maintenance_requests").update({ admin_notes: "on it" }).eq("id", requests.bob.id));
  assert.equal((await read("rent_payments", payments.bob.id)).status, "paid");
  assert.equal((await read("maintenance_requests", requests.bob.id)).admin_notes, "on it");
});
