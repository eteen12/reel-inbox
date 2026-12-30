import express from "express";
import { login, finish, connected, graph } from "./composio.js";
const app = express();
app.use((req, res, next) =>
  req.headers.host === "127.0.0.1:55740" ? next() : res.sendStatus(403),
);
app.get("/", async (req, res) => {
  if (connected()) return res.send("Already connected.");
  res.redirect(await login());
});
app.get("/composio/callback", async (req, res) => {
  await finish(req.query);
  const me = await graph("me", { fields: "username" });
  if (me.username !== "ebreitk.dev")
    return res.status(403).send("Wrong account. Polling disabled.");
  res.send("Connected @ebreitk.dev. You can close this tab.");
  server.close();
});
app.use((err, req, res, next) =>
  res.status(400).send("Connection failed. Please restart the login."),
);
const server = app.listen(55740, "127.0.0.1", () =>
  console.log("Open http://127.0.0.1:55740/"),
);
