const assert = require("node:assert/strict");
const test = require("node:test");
const { once } = require("node:events");
const { randomUUID } = require("node:crypto");
const express = require("express");
const mongoose = require("mongoose");
const cookieParser = require("cookie-parser");
const User = require("../src/models/user");
const Connect = require("../src/models/Connect");
const Message = require("../src/models/Message");

// Run with CHAT_TEST_PORT set to a disposable local MongoDB instance.
const port = Number(process.env.CHAT_TEST_PORT);
test(
  "one-to-one chat, live delivery, private downloads and history",
  { skip: !port, timeout: 45000 },
  async (t) => {
    assert.ok(Number.isInteger(port) && port > 0 && port < 65536);
    process.env.JWT_SECRET = randomUUID();
    const db = "codemate_test_" + randomUUID().replaceAll("-", "");
    await mongoose.connect(`mongodb://127.0.0.1:${port}/${db}`, {
      serverSelectionTimeoutMS: 4000,
    });
    t.after(async () => {
      if (mongoose.connection.name === db)
        await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    });
    await Message.init();
    const app = express();
    app.use(
      express.json(),
      cookieParser(),
      require("../src/routes/authRouter"),
    );
    app.use("/chat", require("../src/routes/chatRouter"));
    app.use(require("../src/routes/curUserRouter"));
    const server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    t.after(() => {
      server.closeAllConnections();
      server.close();
    });
    const base = "http://127.0.0.1:" + server.address().port;
    async function account(firstName) {
      const response = await fetch(base + "/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName,
          emailId: firstName + "@example.com",
          password: "Sample-Pass12!",
        }),
      });
      assert.equal(response.status, 201);
      const { data } = await response.json();
      await User.updateOne(
        { _id: data._id },
        { photoUrl: "https://example.com/photo.jpg" },
      );
      return {
        id: data._id,
        cookie: response.headers.get("set-cookie").split(";")[0],
      };
    }
    const [a, b, c] = await Promise.all(
      ["Alex", "Blair", "Casey"].map(account),
    );
    const request = (user, path, body) =>
      fetch(base + "/chat/" + path, {
        method: body ? "POST" : "GET",
        headers: {
          cookie: user.cookie,
          "X-CodeMate-Chat": "1",
          ...(typeof body === "string"
            ? { "Content-Type": "application/json" }
            : {}),
        },
        body,
        signal: AbortSignal.timeout(10000),
      });
    const form = (text, size, clientId = randomUUID()) => {
      const body = new FormData();
      body.set("text", text);
      body.set("clientId", clientId);
      if (size)
        body.set("file", new Blob([Buffer.alloc(size, 65)]), "notes.txt");
      return body;
    };
    assert.equal((await fetch(base + "/chat/")).status, 401);
    assert.equal((await request(a, a.id)).status, 403);
    const link = await Connect.create({
      fromUserId: a.id,
      toUserId: b.id,
      status: "interested",
    });
    assert.equal((await request(a, b.id, form("pending"))).status, 403);
    assert.equal((await request(b, a.id)).status, 403);
    link.status = "accepted";
    await link.save();
    await Connect.create({
      fromUserId: b.id,
      toUserId: c.id,
      status: "accepted",
    });
    assert.equal((await request(a, b.id, form("  "))).status, 400);
    assert.equal((await request(a, b.id, form("x".repeat(4001)))).status, 400);
    assert.equal((await request(a, b.id, form("", 8388609))).status, 413);
    const activity = (state) => JSON.stringify({ state });
    assert.equal(
      (await request(c, a.id + "/activity", activity("typing"))).status,
      403,
    );
    assert.equal(
      (await request(a, b.id + "/activity", activity("bad"))).status,
      400,
    );
    const device = randomUUID();
    const other = randomUUID();
    const stream = await request(b, "events?device=" + other);
    const reader = stream.body.getReader();
    await reader.read();
    const next = async () =>
      Buffer.from((await reader.read()).value).toString();
    for (const state of ["typing", "recording", "idle"]) {
      assert.equal(
        (await request(a, b.id + "/activity", activity(state))).status,
        204,
      );
      const status = await next();
      assert.ok(status.includes(a.id) && status.includes(state));
    }
    const sender = await request(a, "events?device=" + device);
    const inbound = sender.body.getReader();
    await inbound.read();
    const id = randomUUID();
    const call = async (from, to, type, tab, extra = {}) =>
      (
        await request(
          from,
          to.id + "/call",
          JSON.stringify({ device: tab, id, type, video: true, ...extra }),
        )
      ).status;
    assert.equal(await call(a, c, "invite", device), 403);
    assert.equal(await call(a, b, "invite", device), 204);
    assert.match(await next(), /invite/);
    assert.equal(await call(c, b, "invite", device), 409);
    assert.equal(await call(b, a, "accept", other), 204);
    assert.match(await next(), /claimed/);
    assert.match(
      Buffer.from((await inbound.read()).value).toString(),
      /accept/,
    );
    assert.equal(await call(a, b, "offer", device, { sdp: "v=0 offer" }), 204);
    assert.match(await next(), /offer/);
    assert.equal(await call(b, a, "answer", other, { sdp: "v=0 answer" }), 204);
    assert.match(
      Buffer.from((await inbound.read()).value).toString(),
      /answer/,
    );
    assert.equal(await call(b, a, "ping", other), 204);
    assert.equal(await call(b, a, "end", randomUUID()), 410);
    assert.equal(await call(b, a, "end", other), 204);
    assert.match(await next(), /ended/);
    await inbound.cancel();
    const clientId = randomUUID();
    const send = await request(a, b.id, form("A file", 4, clientId));
    assert.equal(send.status, 201);
    const saved = await send.json();
    assert.equal(saved.contents, undefined);
    assert.equal(saved.sender, a.id);
    let received = await next();
    if (!received.includes("data: refresh")) received += await next();
    assert.match(received, /data: refresh/);
    await reader.cancel();
    const duplicate = await request(a, b.id, form("A file", 4, clientId));
    assert.equal((await duplicate.json())._id, saved._id);
    const history = await (await request(b, a.id)).json();
    assert.equal(history.messages.length, 1);
    assert.equal(history.messages[0].contents, undefined);
    const inbox = await (await request(b, "")).json();
    assert.equal(inbox[0].unread, 1);
    assert.equal(inbox[0].preview, "notes.txt");
    assert.equal(inbox[0].password, undefined);
    const file = "/files/" + saved._id;
    const download = await request(b, a.id + file);
    assert.match(download.headers.get("content-disposition"), /attachment/);
    assert.equal(await download.text(), "AAAA");
    assert.equal((await request(c, b.id + file)).status, 404);
    assert.equal((await request(c, a.id + file)).status, 403);
    assert.equal(
      (await request(b, a.id + "/read", JSON.stringify({ through: saved._id })))
        .status,
      204,
    );
    assert.equal((await (await request(b, "")).json())[0].unread, 0);
    await Message.insertMany(
      Array.from({ length: 40 }, (_, i) => ({
        sender: b.id,
        recipient: a.id,
        clientId: randomUUID(),
        text: String(i),
      })),
    );
    const newest = await (await request(a, b.id)).json();
    assert.equal(newest.more, true);
    assert.equal(newest.messages.length, 40);
    const earlier = await (
      await request(a, b.id + "?before=" + newest.messages[0]._id)
    ).json();
    assert.equal(earlier.messages[0]._id, saved._id);
    assert.equal(earlier.more, false);
    const audio = form("");
    audio.set("voice", "1");
    audio.set(
      "file",
      new Blob(["fixture"], { type: "audio/webm" }),
      "voice.webm",
    );
    const note = await (await request(b, a.id, audio)).json();
    assert.equal(note.file.voiceType, "audio/webm");
    assert.equal(
      (await (await request(a, "")).json())[0].preview,
      "Voice message",
    );
    assert.equal(
      await (await request(a, b.id + "/files/" + note._id)).text(),
      "fixture",
    );
    await link.deleteOne();
    assert.equal((await request(b, a.id + file)).status, 403);
    assert.equal((await request(a, b.id)).status, 403);
    const removed = await fetch(base + "/user/delete", {
      method: "DELETE",
      headers: { cookie: a.cookie, "Content-Type": "application/json" },
      body: JSON.stringify({ password: "Sample-Pass12!" }),
    });
    assert.equal(removed.status, 200);
    assert.equal(await Message.countDocuments(), 0);
  },
);
