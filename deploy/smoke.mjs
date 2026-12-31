// Run on the origin. Use a disposable, empty test inbox to check the public
// MCP transport without sending DMs or reading any user's private records.
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { db, hash, secret } from "../db.js";
import { publicBase } from "../auth.js";
const url = new URL(publicBase + "/mcp");
const metadata = await fetch(
  publicBase + "/.well-known/oauth-protected-resource/mcp",
  { signal: AbortSignal.timeout(20000) },
);
assert.equal(metadata.status, 200);
assert.equal((await metadata.json()).resource, url.href);
const auth = await fetch(
  publicBase + "/.well-known/oauth-authorization-server",
);
assert.equal((await auth.json()).token_endpoint, publicBase + "/token");
const unauthorized = await fetch(url, { method: "POST" });
assert.equal(unauthorized.status, 401);
assert.ok(unauthorized.headers.get("www-authenticate")?.includes(publicBase));
console.log("Public OAuth metadata and unauthenticated challenge OK");
const sender = "smoke-" + secret(),
  token = secret();
const c = new Client({ name: "reel-inbox-smoke", version: "1.0.0" });
await db.query("insert into inbox.people(sender) values ($1)", [sender]);
try {
  await db.query(
    "insert into inbox.sessions values ($1,'smoke',$2,'access',now()+interval '2 minutes')",
    [hash(token), sender],
  );
  await db.query(
    "insert into inbox.reels(sender,url,received) values ($1,'https://www.instagram.com/reel/test/',now())",
    [sender],
  );
  await c.connect(
    new StreamableHTTPClientTransport(url, {
      requestInit: {
        headers: { authorization: "Bearer " + token },
        redirect: "error",
      },
    }),
  );
  const { tools } = await c.listTools();
  console.log(
    "Connected:",
    tools.map((t) => t.name),
  );
  const call = async (name, args = {}) =>
    JSON.parse((await c.callTool({ name, arguments: args })).content[0].text);
  const rows = await call("list_reels");
  assert.equal(rows.length, 1);
  assert.equal(rows[0].url, "https://www.instagram.com/reel/test/");
  const guide = await call("prepare_reel_analysis", { id: rows[0].id });
  assert.ok(guide.instructions.join(" ").includes("faster-whisper"));
  await call("mark_processed", { id: rows[0].id });
  assert.deepEqual(await call("list_reels"), []);
  console.log("Public authenticated MCP read, instructions and write OK");
} finally {
  await db.query("delete from inbox.people where sender=$1", [sender]);
  await c.close();
  await db.end();
}
