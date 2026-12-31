import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { request } from "node:http";
import { buildApp } from "./server.js";
import { publicBase } from "./auth.js";
test("Public MCP discovery and unauthenticated challenge use the external HTTPS origin", async (t) => {
  const srv = buildApp(publicBase).listen(0, "127.0.0.1");
  await once(srv, "listening");
  t.after(() => srv.close());
  function get(path, method = "GET", host = new URL(publicBase).host) {
    return new Promise((resolve, reject) => {
      request(
        {
          hostname: "127.0.0.1",
          port: srv.address().port,
          path,
          method,
          headers: { host },
        },
        (r) => {
          let body = "";
          r.on("data", (b) => (body += b)).on("end", () =>
            resolve({ body, status: r.statusCode, headers: r.headers }),
          );
        },
      )
        .on("error", reject)
        .end();
    });
  }
  for (const suffix of ["", "/mcp", "?check=1"]) {
    const result = await get("/.well-known/oauth-protected-resource" + suffix);
    assert.equal(JSON.parse(result.body).resource, publicBase + "/mcp");
  }
  const oauth = JSON.parse(
    (await get("/.well-known/oauth-authorization-server")).body,
  );
  assert.equal(oauth.token_endpoint, publicBase + "/token");
  const denied = await get("/mcp", "POST");
  assert.equal(denied.status, 401);
  assert.ok(
    denied.headers["www-authenticate"].includes(
      publicBase + "/.well-known/oauth-protected-resource/mcp",
    ),
  );
  assert.equal((await get("/mcp", "POST", "invalid.example")).status, 403);
});
