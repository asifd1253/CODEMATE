const assert = require("node:assert/strict");
const test = require("node:test");
const express = require("express");
const User = require("../src/models/user");
const auth = require("../src/middlewares/authenticateUser");

test("profile photo onboarding", async (t) => {
  const app = express();
  const request = global.fetch;
  let current;
  let uploadFails = true;
  t.mock.method(User.prototype, "save", async function () {
    await this.validate();
    current = this;
  });
  t.mock.method(User.prototype, "getJWT", () => "test");
  t.mock.method(auth, "authenticateUser", (req, res, next) => {
    req.user = current;
    next();
  });
  const url = "https://res.cloudinary.com/example/image/upload/avatar.png";
  t.mock.method(global, "fetch", async () =>
    uploadFails
      ? new Response(null, { status: 400 })
      : Response.json({
          secure_url: url,
          width: 100,
          height: 100,
          resource_type: "image",
        }),
  );
  app.use(
    express.json(),
    require("../src/routes/authRouter"),
    require("../src/routes/profileRouter"),
    require("../src/routes/curUserRouter"),
  );
  const server = app.listen(0, "127.0.0.1");
  await require("node:events").once(server, "listening");
  t.after(() => server.close());
  const base = "http://127.0.0.1:" + server.address().port;
  const signup = await request(base + "/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      firstName: "Test",
      emailId: "test@example.com",
      password: "Test-Only123!",
      photoUrl: url,
    }),
  });
  assert.equal(signup.status, 201);
  assert.equal(current.photoUrl, undefined);
  assert.equal((await request(base + "/user/feed")).status, 403);
  const edit = (body) =>
    request(base + "/profile/edit", {
      method: "PATCH",
      ...(body instanceof FormData
        ? { body }
        : {
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          }),
    });
  assert.equal((await edit({})).status, 400);
  assert.equal((await edit({ photoUrl: url })).status, 400);
  current.photoUrl = User.photoFilter.$nin[1];
  assert.equal(current.toJSON().photoUrl, undefined);
  assert.equal((await edit({})).status, 400);
  const form = new FormData();
  form.append("profile", JSON.stringify({ firstName: "Test" }));
  form.set("photo", new Blob(["test"], { type: "text/plain" }), "test.txt");
  assert.equal((await edit(form)).status, 400);
  form.set(
    "photo",
    new Blob(["mock image"], { type: "image/png" }),
    "test.png",
  );
  assert.equal((await edit(form)).status, 400);
  assert.equal(current.photoUrl, undefined);
  uploadFails = false;
  const saved = await edit(form);
  const result = await saved.json();
  assert.equal(saved.status, 200, result.message);
  assert.equal(result.apiResult.photoUrl, url);
  assert.equal((await edit({ about: "Hello" })).status, 200);
  assert.equal(current.photoUrl, url);
});
