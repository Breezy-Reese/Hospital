process.env.AUTH_RATE_LIMIT = "3"; // must be set before the app loads
const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { start } = require("./helpers");

let call, stop;
before(async () => { ({ call, stop } = await start("hospital_ratelimit_test")); });
after(async () => { await stop(); });

describe("login rate limiting", () => {
  it("blocks repeated attempts with a clear message", async () => {
    const codes = [];
    for (let i = 0; i < 5; i++) {
      codes.push((await call("POST", "/auth/login", { body: { email: "nobody@test.com", password: "wrong-pass" } })).status);
    }
    assert.deepEqual(codes, [401, 401, 401, 429, 429]);
    const r = await call("POST", "/auth/login", { body: { email: "nobody@test.com", password: "x" } });
    assert.match(r.data.message, /too many/i);
  });

  it("does not limit normal API use", async () => {
    for (let i = 0; i < 10; i++) assert.equal((await call("GET", "/public/overview")).status, 200);
  });
});
