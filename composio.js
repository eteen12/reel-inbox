import fs from "node:fs";
import { randomBytes } from "node:crypto";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { auth } from "@modelcontextprotocol/sdk/client/auth.js";
const url = new URL("https://connect.composio.dev/mcp");
const redirectUrl = "http://127.0.0.1:55740/composio/callback";
const path = ".local/operator.json";
fs.mkdirSync(".local", { recursive: true, mode: 0o700 });
const data = fs.existsSync(path) ? JSON.parse(fs.readFileSync(path)) : {};
function save(k, v) {
  data[k] = v;
  fs.writeFileSync(path + ".tmp", JSON.stringify(data), { mode: 0o600 });
  fs.renameSync(path + ".tmp", path);
}
let destination, client;
const provider = {
  redirectUrl,
  clientMetadata: {
    client_name: "Reel Inbox Local",
    redirect_uris: [redirectUrl],
    token_endpoint_auth_method: "none",
    grant_types: ["authorization_code", "refresh_token"],
    response_types: ["code"],
    scope: "openid profile email offline_access",
  },
  state: () => {
    save("state", randomBytes(32).toString("hex"));
    return data.state;
  },
  clientInformation: () => data.client,
  saveClientInformation: (v) => save("client", v),
  tokens: () => data.tokens,
  saveTokens: (v) => save("tokens", v),
  saveCodeVerifier: (v) => save("verifier", v),
  codeVerifier: () => data.verifier,
  redirectToAuthorization: (u) => {
    destination = u.href;
  },
};
export const connected = () => !!data.tokens;
export async function login() {
  destination = null;
  await auth(provider, { serverUrl: url });
  return destination;
}
export async function finish({ code, state }) {
  if (!state || state !== data.state || typeof code !== "string")
    throw Error("Invalid callback");
  save("state", null);
  if (
    (await auth(provider, { serverUrl: url, authorizationCode: code })) !==
    "AUTHORIZED"
  )
    throw Error("Authorization failed");
}
export async function graph(endpoint, query = {}, body) {
  if (!connected()) throw Error("Connect Composio first");
  try {
    if (!client) {
      const c = new Client({ name: "reel-inbox", version: "1.0.0" });
      await c.connect(
        new StreamableHTTPClientTransport(url, { authProvider: provider }),
      );
      client = c;
    }
    const r = await client.callTool({
      name: "COMPOSIO_PROXY_EXECUTE",
      arguments: {
        toolkit_slug: "instagram",
        method: body ? "POST" : "GET",
        endpoint: "https://graph.instagram.com/v23.0/" + endpoint,
        parameters: Object.entries(query).map(([name, value]) => ({
          name,
          value: String(value),
          type: "query",
        })),
        ...(body ? { body } : {}),
      },
    });
    const result = JSON.parse(r.content[0].text);
    if (
      !result.successful ||
      result.data?.status >= 400 ||
      result.data?.data?.error
    )
      throw Error("Instagram request failed");
    return result.data.data;
  } catch (e) {
    client = undefined;
    throw e;
  }
}
