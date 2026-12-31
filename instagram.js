import { graph } from "./composio.js";
import { db, one, hash } from "./db.js";
import { pending, pair, base, publicBase } from "./auth.js";
export function links(m) {
  const found = new Set();
  for (const text of [
    m.message,
    ...(m.shares?.data || []).map((s) => s.link),
  ]) {
    for (const match of (text || "").matchAll(
      /https:\/\/(?:www\.)?instagram\.com\/(?:reel|reels|p)\/([\w-]+)(?=[/?#\s]|$)/gi,
    )) {
      found.add(
        "https://www.instagram.com/" +
          (match[0].includes("/p/") ? "p" : "reel") +
          "/" +
          match[1] +
          "/",
      );
    }
  }
  return [...found];
}
export async function handle(m, api = graph) {
  const sender = m.from?.id;
  if (
    !sender ||
    !/^\d+$/.test(sender) ||
    m.from.username === "ebreitk.dev" ||
    !m.id
  )
    return;
  const command = (m.message || "")
    .trim()
    .match(/^inbox(?: +(\d{8}|disconnect|delete))?$/i);
  const urls = links(m);
  if (!command && !urls.length) return;
  const key = hash(m.id);
  if (await one("select 1 from inbox.events where digest=$1", [key])) return;
  const action = command?.[1]?.toLowerCase();
  const reply = async (text) => {
    const r = await api(
      "me/messages",
      {},
      { recipient: { id: sender }, message: { text } },
    );
    if (!r.message_id) throw Error("Reply failed");
  };
  const member = await one("select joined from inbox.people where sender=$1", [
    sender,
  ]);
  if (command) {
    if (action === "delete" || action === "disconnect") {
      if (!member) return;
      await db.query("delete from inbox.people where sender=$1", [sender]);
      await reply(
        "Disconnected. Your saved links and access tokens have been deleted.",
      );
    } else if (action && !pending(action)) {
      // Never treat an unrelated numeric DM as a pairing request.
      return;
    } else {
      const profile = await api(sender, { fields: "is_user_follow_business" });
      if (profile.is_user_follow_business !== true) {
        await reply(
          "Follow @ebreitk.dev, then send the same INBOX message again to connect.",
        );
      } else if (!action) {
        await reply(
          "Add this URL to your AI app as an MCP connector: " +
            (process.env.REEL_RELAY_IP ? publicBase : base) +
            "/mcp as a connector. DM the INBOX code shown there. After pairing, shared Instagram links are saved until you send INBOX DELETE.",
        );
      } else if (pair(action, sender)) {
        await db.query(
          "insert into inbox.people(sender,joined) values ($1,$2) on conflict do nothing",
          [sender, m.created_time],
        );
        await reply(
          "Connected! Share a reel here, then ask your AI to list your reels. Send INBOX DELETE to disconnect and erase your queue.",
        );
      }
    }
  } else if (member && new Date(m.created_time) >= member.joined) {
    for (const url of urls)
      await db.query(
        "insert into inbox.reels(sender,url,received) values ($1,$2,$3) on conflict do nothing",
        [sender, url, m.created_time],
      );
  } else return;
  await db.query(
    "insert into inbox.events(digest) values ($1) on conflict do nothing",
    [key],
  );
}
async function pageOf(api, endpoint, query) {
  // Large responses may be offloaded by Composio. Retry smaller pages.
  for (let limit = 4; limit >= 1; limit = Math.floor(limit / 2)) {
    const page = await api(endpoint, { ...query, limit });
    if (Array.isArray(page?.data)) return page;
  }
  throw Error("Instagram page omitted");
}
function cursor(page) {
  return page?.paging?.next && page.paging.cursors?.after;
}
export async function poll(since, api = graph) {
  const details = "from,message,created_time,shares";
  const fields = "updated_time,messages.limit(4){" + details + "}";
  let after,
    items = [];
  for (let i = 0; i < 10; i++) {
    const page = await pageOf(api, "me/conversations", {
      platform: "instagram",
      fields,
      ...(after ? { after } : {}),
    });
    for (const thread of page.data) {
      if (Date.parse(thread.updated_time) < since) continue;
      let messages = thread.messages;
      for (let j = 0; j < 10 && messages?.data?.length; j++) {
        for (const m of messages.data)
          if (Date.parse(m.created_time) >= since) items.push(m);
        if (
          !cursor(messages) ||
          Date.parse(messages.data.at(-1).created_time) < since
        )
          break;
        messages = await pageOf(
          api,
          encodeURIComponent(thread.id) + "/messages",
          { fields: details, after: cursor(messages) },
        );
      }
    }
    after = cursor(page);
    if (
      !after ||
      !page.data.length ||
      Date.parse(page.data.at(-1).updated_time) < since
    )
      break;
  }
  items.sort((a, b) => Date.parse(a.created_time) - Date.parse(b.created_time));
  for (const m of items) await handle(m, api);
}
