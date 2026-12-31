import https from "node:https";
export const config = { api: { bodyParser: false } };
export default async function handler(req, res) {
  const path = new URL(req.url, "https://local.invalid");
  if (
    !/^\/(mcp|authorize|token|pair|register|revoke|\.well-known\/oauth-(authorization-server|protected-resource)(\/mcp)?)$/.test(
      path.pathname,
    )
  )
    return res.status(404).end();
  res.setHeader("Cache-Control", "no-store");
  const tls = JSON.parse(process.env.REEL_ORIGIN);
  const headers = { host: process.env.REEL_HOST };
  if (req.headers["x-vercel-forwarded-for"])
    headers["x-forwarded-for"] =
      req.headers["x-vercel-forwarded-for"].split(",")[0];
  for (const k of [
    "authorization",
    "content-type",
    "accept",
    "mcp-protocol-version",
    "origin",
    "last-event-id",
  ])
    if (req.headers[k]) headers[k] = req.headers[k];
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 102400) return res.status(413).end();
    chunks.push(chunk);
  }
  const body = Buffer.concat(chunks);
  if (body.length) headers["content-length"] = body.length;
  await new Promise((resolve) => {
    const fail = () => {
      if (!res.headersSent) res.statusCode = 502;
      res.end();
      resolve();
    };
    const proxy = https.request(
      {
        ...tls,
        port: 8443,
        servername: "reel-origin.internal",
        method: req.method,
        path: path.pathname + path.search,
        headers,
        timeout: 15000,
      },
      (up) => {
        res.statusCode = up.statusCode;
        for (const k of [
          "content-type",
          "www-authenticate",
          "location",
          "content-security-policy",
          "allow",
          "retry-after",
        ])
          if (up.headers[k]) res.setHeader(k, up.headers[k]);
        up.on("error", fail).on("end", resolve).pipe(res);
      },
    );
    proxy.on("timeout", () => proxy.destroy()).on("error", fail);
    proxy.end(body);
  });
}
