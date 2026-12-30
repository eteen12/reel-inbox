import { test } from "node:test";
import assert from "node:assert/strict";
import { app } from "./server.js";
import { base } from "./auth.js";
import { handle } from "./instagram.js";
import { db, secret, hash } from "./db.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
test("follower pairing, OAuth PKCE, private queue, processing and erasure", async (t) => {
  const srv = app.listen(Number(new URL(base).port), "127.0.0.1");
  const sender = "999" + Date.now(),
    other = sender + "1",
    replies = [];
  let follows = false;
  const api = async (path, q, b) => {
    if (b) {
      replies.push(b.message.text);
      return { message_id: "mock" };
    }
    return { is_user_follow_business: follows };
  };
  const dm = (message, shares) =>
    handle(
      {
        id: secret(),
        message,
        shares,
        from: { id: sender },
        created_time: new Date().toISOString(),
      },
      api,
    );
  const post = (path, data, form = false) =>
    fetch(base + path, {
      method: "POST",
      headers: {
        "content-type": form
          ? "application/x-www-form-urlencoded"
          : "application/json",
      },
      body: form ? new URLSearchParams(data) : JSON.stringify(data),
    });
  const uri = "http://127.0.0.1:9910/callback";
  const client = await (
    await post("/register", {
      redirect_uris: [uri],
      token_endpoint_auth_method: "none",
      grant_types: ["authorization_code", "refresh_token"],
    })
  ).json();
  t.after(async () => {
    await db.query("delete from inbox.people where sender=any($1)", [
      [sender, other],
    ]);
    await db.query("delete from inbox.clients where id=$1", [client.client_id]);
    srv.close();
    await db.end();
  });
  assert.ok(client.client_id);
  const verifier = secret();
  const params = new URLSearchParams({
    response_type: "code",
    client_id: client.client_id,
    redirect_uri: uri,
    code_challenge: Buffer.from(hash(verifier), "hex").toString("base64url"),
    code_challenge_method: "S256",
    state: "sample",
  });
  const html = await (await fetch(base + "/authorize?" + params)).text();
  const pin = html.match(/INBOX (\d{8})/)[1],
    ticket = html.match(/ticket:'([A-Za-z0-9_-]+)'/)[1];
  await dm("hello");
  await dm("https://www.instagram.com/reel/ignored/");
  assert.equal(replies.length, 0);
  await dm("INBOX " + pin);
  assert.match(replies[0], /Follow/);
  assert.equal((await post("/pair", { pin, ticket })).status, 202);
  follows = true;
  await dm("INBOX " + pin);
  const redirect = new URL(
    (await (await post("/pair", { pin, ticket })).json()).url,
  );
  assert.equal(redirect.searchParams.get("state"), "sample");
  const grant = {
    grant_type: "authorization_code",
    code: redirect.searchParams.get("code"),
    client_id: client.client_id,
    redirect_uri: uri,
    code_verifier: verifier,
  };
  assert.equal(
    (await post("/token", { ...grant, code_verifier: secret() }, true)).status,
    400,
  );
  const tokens = await (await post("/token", grant, true)).json();
  assert.ok(tokens.access_token);
  assert.equal((await post("/token", grant, true)).status, 400);
  await dm("", {
    data: [{ link: "https://www.instagram.com/reel/sample/?igsh=123" }],
  });
  await dm("https://instagram.com/reel/sample/");
  await db.query("insert into inbox.people(sender) values ($1)", [other]);
  const foreign = (
    await db.query(
      "insert into inbox.reels(sender,url,received) values ($1,'https://www.instagram.com/p/private/',now()) returning id",
      [other],
    )
  ).rows[0].id;
  const c = new Client({ name: "test", version: "1" });
  await c.connect(
    new StreamableHTTPClientTransport(new URL(base + "/mcp"), {
      requestInit: {
        headers: { Authorization: "Bearer " + tokens.access_token },
      },
    }),
  );
  const call = async (name, args = {}) =>
    JSON.parse((await c.callTool({ name, arguments: args })).content[0].text);
  assert.match(c.getInstructions(), /prepare_reel_analysis/);
  const catalog = (await c.listTools()).tools;
  assert.match(
    catalog.find((t) => t.name === "list_reels").description,
    /prepare_reel_analysis/,
  );
  const rows = await call("list_reels");
  const guide = await call("prepare_reel_analysis", { id: rows[0].id });
  assert.deepEqual(guide.reel, rows[0]);
  for (const term of [
    "ffmpeg",
    "fps=1/2",
    "-ar 16000",
    "built-in transcription",
    "pip install faster-whisper",
    "from faster_whisper import WhisperModel",
    'wave.open("speech.wav"',
    'compute_type="int8"',
    "visual-only",
  ]) {
    assert.ok(c.getInstructions().includes(term));
    assert.ok(guide.instructions.join(" ").includes(term));
  }
  assert.match(guide.instructions.join(" "), /video-analyzer/);
  assert.match(guide.instructions.join(" "), /inaccessible items pending/);
  assert.deepEqual(await call("list_reels"), rows);
  assert.equal(rows.length, 1);
  for (const name of [
    "get_reel",
    "prepare_reel_analysis",
    "mark_processed",
    "delete_reel",
  ])
    assert.equal(await call(name, { id: foreign }), null);
  await call("mark_processed", { id: rows[0].id });
  assert.equal((await call("list_reels")).length, 0);
  assert.equal((await call("search_reels", { query: "sample" })).length, 1);
  await dm("INBOX DELETE");
  assert.equal(
    (
      await post(
        "/token",
        {
          grant_type: "refresh_token",
          refresh_token: tokens.refresh_token,
          client_id: client.client_id,
        },
        true,
      )
    ).status,
    400,
  );
  await c.close();
});
test("extract canonical links without tracking data or foreign hosts", async () => {
  const { links } = await import("./instagram.js");
  assert.deepEqual(
    links({
      message:
        "https://instagram.com.evil.test/reel/NO/ https://instagram.com/p/OK/?share=123",
      shares: {
        data: [{ link: "https://www.instagram.com/reel/abc-123/?igsh=xyz" }],
      },
    }),
    [
      "https://www.instagram.com/p/OK/",
      "https://www.instagram.com/reel/abc-123/",
    ],
  );
});
