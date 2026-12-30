# Reel Inbox

Send an Instagram reel by DM and ask your AI assistant to find it later. Built by [Ethan Breitkreutz Gutiérrez](https://www.instagram.com/ebreitk.dev/).

This is a self-hosted local pilot. The public repository contains the source code. It does not give you access to anyone’s inbox or a hosted MCP endpoint.

## How it works

A Node worker reads recent Instagram messages through Composio. A follower pairs by sending a short-lived code. The MCP server stores links in local Supabase Postgres and scopes every request to the paired sender. The assistant handles media analysis with its own tools. A saved link alone does not guarantee access to a video.

## Run your own copy

Use Node 24, npm and Docker. Keep the local database on loopback. Supabase development credentials are public defaults.

1. Run `npm ci`. Replace the demo handle `ebreitk.dev` across the source with your own professional Instagram handle. Update the display name, contact links, photo and privacy notice before running your own service.
2. Run `docker network create -o com.docker.network.bridge.host_binding_ipv4=127.0.0.1 reel-local` once, then `npm run db`. This starts the database through the Supabase CLI. Run `npm test` with this development database only.
3. Connect the operator’s Instagram account in Composio. Run `npm run connect` and open the printed local address to authorize. Only enable the worker on an account you control. It reads recent messages and sends real replies to inbox commands.
4. Run `IG_WORKER=1 npm start` on one machine. Run `node pairing.js` in another terminal. Keep both running. For development without Instagram polling use `npm start`.
5. Open [the pairing page](http://127.0.0.1:55743/) and send the displayed command from a separate account that follows the operator. Leave the page open until it confirms. Send a reel and run `npm run queue`. Polling can take five minutes.

Desktop MCP clients with dynamic registration and local OAuth callbacks can connect to `http://127.0.0.1:55741/mcp` directly. Cloud clients cannot reach localhost. Keep credentials in the ignored local directory private. Never expose the development ports publicly.

## Tools

- `list_reels` lists pending links by default. Use `status: "all"` for history.
- `get_reel` and `search_reels` retrieve a link by ID or search URLs.
- `prepare_reel_analysis` returns instructions for the agent, including FFmpeg and optional local speech transcription. It does not return video or audio.
- `mark_processed` and `delete_reel` change individual entries.

Message the operator with `INBOX DELETE` to erase your queue and revoke access. The command `INBOX DISCONNECT` also erases the queue. See [Privacy & terms](PRIVACY.md).

## License

The code is available under the [ISC license](LICENSE). The personal photo, name and branding are excluded from the code license. Replace them in your own deployment. Inter is distributed under the SIL Open Font License.
