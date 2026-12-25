import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { emailConfigured, sendEmail } from "../src/lib/email.ts";
import { rentReminder } from "../src/lib/rent-reminder.ts";
import { isOverdue } from "../src/lib/rent.ts";

const email = { to: "tenant@example.test", replyTo: "landlord@example.test", subject: "S", text: "T", idempotencyKey: "k" };

// Every request goes to this stand-in server, never to Resend.
async function withServer(status, run) {
  const requests = [];
  const server = createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    requests.push({ path: req.url, headers: req.headers, body: JSON.parse(body) });
    res.writeHead(status).end("{}");
  }).listen(0, "127.0.0.1");
  await once(server, "listening");
  process.env.RESEND_API_URL = `http://127.0.0.1:${server.address().port}`;
  try {
    await run(requests);
  } finally {
    server.closeAllConnections();
    server.close();
  }
}
function configure(key, from) {
  process.env.RESEND_API_KEY = key;
  process.env.RENT_EMAIL_FROM = from;
}

test("nothing is sent unless both settings are present", () =>
  withServer(200, async (requests) => {
    for (const [key, from] of [["", ""], ["key", ""], ["", "a@example.test"]]) {
      configure(key, from);
      assert.equal(emailConfigured(), false);
      assert.match((await sendEmail(email)).error, /not set up/);
    }
    assert.equal(requests.length, 0);
  }));

test("a configured email goes to the tenant, with replies to the landlord", () =>
  withServer(200, async (requests) => {
    configure("key", "Rentals <rent@example.test>");
    assert.deepEqual(await sendEmail(email), {});
    const [{ path, headers, body }] = requests;
    assert.equal(path, "/emails");
    assert.equal(headers.authorization, "Bearer key");
    assert.equal(headers["idempotency-key"], "k");
    assert.ok(headers["user-agent"]);
    assert.deepEqual(body, { from: "Rentals <rent@example.test>", to: ["tenant@example.test"], reply_to: "landlord@example.test", subject: "S", text: "T" });
  }));

test("a refused or unreachable service is reported", async () => {
  configure("key", "rent@example.test");
  await withServer(422, async () => assert.match((await sendEmail(email)).error, /422/));
  assert.match((await sendEmail(email)).error, /could not be reached/);
});

test("the reminder says what is owed, and mentions a part payment only if there was one", () => {
  const details = { tenantName: "Tina", landlordName: "Lee", home: "Unit 1, 9 New Rd", dueDate: "Jun 01, 2026", owing: "$600.00" };
  const plain = rentReminder(details);
  assert.equal(plain.subject, "Rent reminder: $600.00 was due Jun 01, 2026");
  assert.match(plain.text, /^Hi Tina,\n\n.*\$600\.00 in rent for Unit 1, 9 New Rd/);
  assert.doesNotMatch(plain.text, /already been received|undefined/);
  assert.match(rentReminder({ ...details, received: "$400.00" }).text, /\$400\.00 of this payment has already been received/);
});

test("only unpaid, past-due rent the tenant has not marked paid is overdue", () => {
  const payment = (over) => ({ due_date: "2026-06-01", amount_due: 1000, amount_paid: 0, status: "pending", tenant_marked_paid: false, admin_confirmed: false, ...over });
  const today = "2026-06-02";
  assert.equal(isOverdue(payment(), today), true);
  assert.equal(isOverdue(payment({ status: "partial", amount_paid: 400 }), today), true);
  assert.equal(isOverdue(payment(), "2026-06-01"), false);
  assert.equal(isOverdue(payment({ status: "partial", amount_paid: 400 }), "2026-06-01"), false);
  assert.equal(isOverdue(payment({ tenant_marked_paid: true }), today), false);
  assert.equal(isOverdue(payment({ status: "paid" }), today), false);
});
