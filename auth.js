import { codePage } from "./views.js";
import { randomInt } from "node:crypto";
import { mcpAuthRouter } from "@modelcontextprotocol/sdk/server/auth/router.js";
import {
  InvalidGrantError,
  InvalidTokenError,
  InvalidRequestError,
} from "@modelcontextprotocol/sdk/server/auth/errors.js";
import { db, one, hash, secret } from "./db.js";

export const base =
  process.env.REEL_TEST === "1"
    ? "http://127.0.0.1:55742"
    : "http://127.0.0.1:55741";
export const publicBase = "https://ebreitk-reels.vercel.app";
const waiting = new Map(),
  codes = new Map();
function temporary(map, key, value, ms) {
  map.set(key, value);
  setTimeout(() => {
    if (map.get(key) === value) map.delete(key);
  }, ms).unref();
}
export const pairingActive = () => waiting.size > 0;
export function pending(pin) {
  return waiting.has(pin) && !waiting.get(pin).sender;
}
export function pair(pin, sender) {
  if (!pending(pin)) return false;
  waiting.get(pin).sender = sender;
  return true;
}
function check(resource) {
  if (resource && ![base + "/mcp", publicBase + "/mcp"].includes(resource.href))
    throw new InvalidRequestError("Wrong resource");
}
async function issue(client, sender) {
  const access = secret(),
    refresh = secret();
  await db.query(
    `insert into inbox.sessions values ($1,$3,$4,'access',now()+interval '1 hour'),($2,$3,$4,'refresh',now()+interval '30 days')`,
    [hash(access), hash(refresh), client, sender],
  );
  return {
    access_token: access,
    refresh_token: refresh,
    token_type: "Bearer",
    expires_in: 3600,
  };
}
export const provider = {
  clientsStore: {
    async registerClient(c) {
      for (const uri of c.redirect_uris) {
        const u = new URL(uri);
        if (
          [
            "https://claude.ai/api/mcp/auth_callback",
            "https://claude.com/api/mcp/auth_callback",
            "https://chatgpt.com/connector_platform_oauth_redirect",
          ].includes(uri) ||
          /^https:\/\/chatgpt\.com\/connector\/oauth\/[A-Za-z0-9_-]+$/.test(uri)
        )
          continue;
        if (
          !["127.0.0.1", "localhost", "[::1]"].includes(u.hostname) ||
          u.protocol !== "http:" ||
          u.username ||
          u.password ||
          u.hash
        )
          throw new InvalidRequestError("Unsupported callback URL");
      }
      await db.query("insert into inbox.clients values ($1,$2)", [
        c.client_id,
        c,
      ]);
      return c;
    },
    async getClient(id) {
      return (await one("select metadata from inbox.clients where id=$1", [id]))
        ?.metadata;
    },
  },
  async authorize(c, p, res) {
    check(p.resource);
    let pin;
    do {
      pin = String(randomInt(10000000, 100000000));
    } while (waiting.has(pin));
    const ticket = secret();
    temporary(waiting, pin, { ticket, p, client: c.client_id }, 600000);
    res
      .set({
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
        "Content-Security-Policy":
          "default-src 'none'; img-src data:; font-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'",
      })
      .send(codePage(pin, ticket));
  },
  async challengeForAuthorizationCode(c, code) {
    const v = codes.get(code);
    if (!v || v.client !== c.client_id) throw new InvalidGrantError();
    return v.p.codeChallenge;
  },
  async exchangeAuthorizationCode(c, code, verifier, redirect, resource) {
    check(resource);
    const v = codes.get(code);
    if (!v || v.client !== c.client_id || v.p.redirectUri !== redirect)
      throw new InvalidGrantError();
    codes.delete(code);
    return issue(v.client, v.sender);
  },
  async exchangeRefreshToken(c, token, scopes, resource) {
    check(resource);
    const v = await one(
      "delete from inbox.sessions where digest=$1 and client=$2 and kind='refresh' and expires>now() returning sender",
      [hash(token), c.client_id],
    );
    if (!v) throw new InvalidGrantError();
    return issue(c.client_id, v.sender);
  },
  async verifyAccessToken(token) {
    const v = await one(
      "select * from inbox.sessions where digest=$1 and kind='access' and expires>now()",
      [hash(token)],
    );
    if (!v) throw new InvalidTokenError();
    return {
      token,
      clientId: v.client,
      scopes: [],
      expiresAt: v.expires.getTime() / 1000,
      extra: { sender: v.sender },
    };
  },
  async revokeToken(c, { token }) {
    await db.query("delete from inbox.sessions where digest=$1 and client=$2", [
      hash(token),
      c.client_id,
    ]);
  },
};
export function setup(app, issuer = base) {
  app.use(
    mcpAuthRouter({
      provider,
      issuerUrl: new URL(issuer),
      resourceServerUrl: new URL(issuer + "/mcp"),
    }),
  );
  app.post("/pair", (req, res) => {
    const { pin, ticket } = req.body;
    const v = waiting.get(pin);
    res.set("Cache-Control", "no-store");
    if (!v || v.ticket !== ticket) return res.sendStatus(410);
    if (!v.sender) return res.sendStatus(202);
    waiting.delete(pin);
    const code = secret();
    temporary(codes, code, v, 60000);
    const url = new URL(v.p.redirectUri);
    url.searchParams.set("code", code);
    if (v.p.state) url.searchParams.set("state", v.p.state);
    res.json({ url: url.href });
  });
}
