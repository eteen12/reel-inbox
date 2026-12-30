// Local test client. Uses the same OAuth and MCP endpoints as any desktop agent.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { local } from "./pairing.js";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";

const base = "http://127.0.0.1:55741";
const file = ".local/queue.json";
mkdirSync(".local", { recursive: true, mode: 0o700 });
const post = async (path, body, form = false) => {
  const r = await fetch(base + path, {
    method: "POST",
    headers: {
      "Content-Type": form
        ? "application/x-www-form-urlencoded"
        : "application/json",
    },
    body: form ? new URLSearchParams(body) : JSON.stringify(body),
  });
  if (!r.ok)
    throw Error(path + " failed (" + r.status + "). Try npm run pair.");
  return r.json();
};
if (process.argv[2] === "pair" || !existsSync(file)) {
  console.log(
    "Open " + local + "/ on the Framework to pair, then run npm run queue.",
  );
  process.exit(0);
}
let creds = JSON.parse(readFileSync(file));
if (Date.now() > creds.until) {
  const { client_id, refresh_token } = creds;
  creds = {
    client_id,
    ...(await post(
      "/token",
      { client_id, refresh_token, grant_type: "refresh_token" },
      true,
    )),
  };
}
if (!creds.until)
  writeFileSync(
    file,
    JSON.stringify({ ...creds, until: Date.now() + 3500000 }),
    { mode: 0o600 },
  );
const client = new Client({ name: "reel-inbox-cli", version: "1" });
await client.connect(
  new StreamableHTTPClientTransport(new URL(base + "/mcp"), {
    requestInit: { headers: { Authorization: "Bearer " + creds.access_token } },
  }),
);
try {
  const [tool = "list_reels", args = "{}"] = process.argv.slice(2);
  const result = await client.callTool({
    name: tool,
    arguments: JSON.parse(args),
  });
  console.log(result.content[0].text);
  if (result.isError) process.exitCode = 1;
} finally {
  await client.close();
}
