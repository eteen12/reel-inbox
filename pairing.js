import { page, landing, policyPage } from "./views.js";
import express from "express";
import { randomBytes, createHash } from "node:crypto";
import { writeFileSync, renameSync, mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
export const local = "http://127.0.0.1:55743";
export function pairingApp(
  base = "http://127.0.0.1:55741",
  save = saveSession,
) {
  const app = express();
  const callback = local + "/callback";
  const nonce = () => randomBytes(32).toString("base64url");
  const requests = new Map();
  let client;
  app.use((req, res, next) => {
    res.set({
      "Cache-Control": "no-store",
      "Referrer-Policy": "same-origin",
      "Content-Security-Policy":
        "default-src 'none'; frame-ancestors 'none'; style-src 'unsafe-inline'; font-src data:; img-src data:",
    });
    if (req.headers.host !== new URL(local).host) return res.sendStatus(403);
    next();
  });
  app.get("/privacy", (req, res) =>
    res
      .set(
        "Content-Security-Policy",
        "default-src 'none'; img-src data:; font-src data:; style-src 'unsafe-inline'; frame-ancestors 'none'",
      )
      .send(policyPage()),
  );
  app.get("/", (req, res) => res.send(landing()));
  app.post("/start", async (req, res) => {
    if (req.headers.origin !== local) return res.sendStatus(403);
    if (!client) {
      const r = await fetch(base + "/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_name: "Reel Inbox CLI",
          redirect_uris: [callback],
          token_endpoint_auth_method: "none",
          grant_types: ["authorization_code", "refresh_token"],
        }),
        signal: AbortSignal.timeout(20000),
      });
      if (!r.ok) throw Error();
      client = (await r.json()).client_id;
    }
    const state = nonce(),
      verifier = nonce();
    requests.clear();
    requests.set(state, verifier);
    setTimeout(() => requests.delete(state), 660000).unref();
    const query = new URLSearchParams({
      client_id: client,
      redirect_uri: callback,
      state,
      response_type: "code",
      code_challenge_method: "S256",
      code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    });
    res.redirect(303, base + "/authorize?" + query);
  });
  app.get("/callback", async (req, res) => {
    const { state, code } = req.query;
    const verifier = requests.get(state);
    if (!verifier || typeof code !== "string")
      return res
        .status(400)
        .send(
          page(
            '<h1>Code expired.</h1>This attempt expired or was replaced. <a href="/">Start again</a>',
          ),
        );
    requests.delete(state);
    const r = await fetch(base + "/token", {
      method: "POST",
      body: new URLSearchParams({
        client_id: client,
        redirect_uri: callback,
        grant_type: "authorization_code",
        code,
        code_verifier: verifier,
      }),
      signal: AbortSignal.timeout(20000),
    });
    if (!r.ok) {
      client = null;
      throw Error();
    }
    const tokens = await r.json();
    if (!tokens.access_token || !tokens.refresh_token) throw Error();
    save({ ...tokens, client_id: client, until: Date.now() + 3500000 });
    res.send(
      page(
        `<h1>You’re connected.</h1><p>Share a reel with @ebreitk.dev, then ask your AI to check your inbox.</p><a class="cta" href="https://www.instagram.com/ebreitk.dev/" rel="noreferrer">Open Instagram</a>`,
      ),
    );
  });
  app.use((err, req, res, next) =>
    res
      .status(502)
      .send(
        page(
          '<h1>Connection lost.</h1>Could not finish pairing. Check the Box tunnel and <a href="/">try again</a>.',
        ),
      ),
  );
  return app;
}
function saveSession(creds) {
  mkdirSync(".local", { recursive: true, mode: 0o700 });
  writeFileSync(".local/queue.tmp", JSON.stringify(creds), { mode: 0o600 });
  renameSync(".local/queue.tmp", ".local/queue.json");
}
if (import.meta.url === pathToFileURL(process.argv[1]).href)
  pairingApp().listen(55743, "127.0.0.1");
