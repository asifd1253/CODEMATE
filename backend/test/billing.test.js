const test = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID, createHmac } = require("node:crypto");
const { once } = require("node:events");
const mongoose = require("mongoose");
const express = require("express");
const cookieParser = require("cookie-parser");
const User = require("../src/models/user");
const Membership = require("../src/models/Membership");
const { router, webhook } = require("../src/routes/billingRouter");
const { config, signed } = require("../src/utils/razorpay");
const { summary } = require("../src/utils/membership");
const port = Number(process.env.BILLING_TEST_PORT);
const sign = (text, key) =>
  createHmac("sha256", key).update(text).digest("hex");

test("signatures require original bytes, and paid access expires", () => {
  const key = randomUUID();
  assert.ok(signed(Buffer.from("abc"), sign("abc", key), key));
  assert.ok(!signed(Buffer.from("abc "), sign("abc", key), key));
  assert.ok(!signed("abc", "xx", key));
  assert.equal(
    summary({ status: "active", paidUntil: new Date(0) }).premium,
    false,
  );
  assert.equal(summary({ status: "authenticated" }).premium, false);
});

test(
  "test-mode subscriptions, checkout, renewals, cancellation, tickets and filters",
  { skip: !port },
  async (t) => {
    assert.ok(Number.isInteger(port) && port > 0 && port <= 65535);
    const secret = randomUUID(),
      hook = randomUUID();
    Object.assign(process.env, {
      JWT_SECRET: randomUUID(),
      RAZORPAY_MODE: "test",
      RAZORPAY_ENABLED: "false",
      RAZORPAY_KEY_ID: "rzp_test_example",
      RAZORPAY_PLAN_ID: "plan_abc",
      RAZORPAY_KEY_SECRET: secret,
      RAZORPAY_WEBHOOK_SECRET: hook,
    });
    const db = "billing_test_" + randomUUID().replaceAll("-", "");
    await mongoose.connect("mongodb://127.0.0.1:" + port + "/" + db, {
      serverSelectionTimeoutMS: 4000,
    });
    t.after(async () => {
      if (mongoose.connection.name === db)
        await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    });
    await Membership.init();
    const app = express();
    app.post(
      "/billing/webhook",
      express.raw({ type: "application/json" }),
      webhook,
    );
    app.use(express.json(), cookieParser());
    app.use("/billing", router);
    app.use("/support", require("../src/routes/supportRouter"));
    app.use(require("../src/routes/curUserRouter"));
    const server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    t.after(() => {
      server.closeAllConnections();
      server.close();
    });
    const url = "http://127.0.0.1:" + server.address().port;
    async function account(name, skill) {
      return User.create({
        firstName: name,
        emailId: name + "@example.com",
        password: "Test-Only123!",
        skills: [skill],
        photoUrl: "https://example.com/avatar.png",
      });
    }
    const a = await account("Jamie", "Java"),
      b = await account("Riley", "React");
    await account("Sam", "Java");
    const localFetch = global.fetch;
    const request = (path, body, user = a, headers = {}) =>
      localFetch(url + path, {
        method: body ? "POST" : "GET",
        headers: {
          "Content-Type": "application/json",
          "X-CodeMate-Billing": "1",
          cookie: user ? "loginToken=" + user.getJWT() : "",
          ...headers,
        },
        body: body ? JSON.stringify(body) : undefined,
      });
    let calls = 0,
      amount = 19900;
    const remote = {
      id: "sub_initial",
      plan_id: "plan_abc",
      quantity: 1,
      total_count: 12,
      paid_count: 0,
      status: "created",
    };
    t.mock.method(global, "fetch", async (path, options) => {
      assert.ok(path.startsWith("https://api.razorpay.com/v1/"));
      if (path.endsWith("/plans/plan_abc"))
        return Response.json({
          id: "plan_abc",
          period: "monthly",
          interval: 1,
          item: { amount, currency: "INR" },
        });
      if (path.endsWith("/subscriptions")) {
        calls++;
        const body = JSON.parse(options.body);
        assert.equal(body.plan_id, remote.plan_id);
        assert.equal(body.total_count, 12);
      } else if (path.endsWith("/cancel")) {
        assert.equal(JSON.parse(options.body).cancel_at_cycle_end, false);
        remote.status = "cancelled";
      } else assert.ok(path.endsWith("/subscriptions/" + remote.id));
      return Response.json(remote);
    });
    const subscribe = () =>
      request("/billing/subscribe", { consent: true, amount: 1, plan: "fake" });
    assert.equal((await request("/billing/status", null, null)).status, 401);
    assert.equal((await subscribe()).status, 503);
    process.env.RAZORPAY_ENABLED = "true";
    assert.equal((await subscribe()).status, 503);
    amount = 9900;
    assert.equal((await request("/billing/subscribe", {})).status, 400);
    assert.equal((await request("/user/feed?skill=React")).status, 403);
    const responses = await Promise.all([subscribe(), subscribe()]);
    assert.ok(responses.some((r) => r.status === 200));
    assert.equal((await (await subscribe()).json()).subscription, remote.id);
    assert.equal(calls, 1);
    const verify = {
      razorpay_subscription_id: remote.id,
      razorpay_payment_id: "pay_test",
      razorpay_signature: sign("pay_test|" + remote.id, secret),
    };
    assert.equal((await request("/billing/verify", verify, b)).status, 400);
    assert.equal(
      (
        await request("/billing/verify", {
          ...verify,
          razorpay_signature: "0".repeat(64),
        })
      ).status,
      400,
    );
    assert.equal(
      (await (await request("/billing/verify", verify)).json()).premium,
      false,
    );
    remote.status = "active";
    remote.paid_count = 1;
    remote.current_end = Math.floor(Date.now() / 1000) + 86400;
    assert.equal(
      (await (await request("/billing/verify", verify)).json()).premium,
      true,
    );
    const feed = await (await request("/user/feed?skill=react")).json();
    assert.deepEqual(
      feed.apiResult.map((x) => x.firstName),
      ["Riley"],
    );
    assert.equal((await subscribe()).status, 409);
    const event = {
      event: "subscription.charged",
      payload: { subscription: { entity: { id: remote.id } } },
    };
    const deliver = (signature) =>
      request("/billing/webhook", event, null, {
        "X-Razorpay-Signature": signature,
      });
    assert.equal((await deliver("bad")).status, 400);
    remote.paid_count++;
    remote.current_end += 86400;
    for (let i = 0; i < 2; i++)
      assert.equal(
        (await deliver(sign(JSON.stringify(event), hook))).status,
        204,
      );
    assert.equal(
      (await Membership.findOne({ user: a._id })).paidUntil.getTime(),
      remote.current_end * 1000,
    );
    assert.equal(
      (await request("/billing/cancel", { reference: remote.id }, b)).status,
      409,
    );
    const stopped = await (
      await request("/billing/cancel", { reference: remote.id })
    ).json();
    assert.equal(stopped.status, "cancelled");
    assert.equal(stopped.premium, true);
    assert.equal((await subscribe()).status, 409);
    process.env.RAZORPAY_MODE = "live";
    assert.equal(config().enabled, false);
    assert.equal(
      (await (await request("/billing/access")).json()).premium,
      false,
    );
    const ticket = await request(
      "/support",
      {
        email: "user@example.com",
        message: "Please check billing",
        category: "Billing",
      },
      null,
      { "X-CodeMate-Support": "1" },
    );
    assert.equal(ticket.status, 201);
    assert.ok(
      await mongoose
        .model("SupportTicket")
        .exists({ _id: (await ticket.json()).reference }),
    );
  },
);
