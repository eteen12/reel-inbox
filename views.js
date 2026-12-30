import { readFileSync } from "node:fs";
const repo = "https://github.com/eteen12/reel-inbox";
const policy = readFileSync(new URL("./PRIVACY.md", import.meta.url), "utf8")
  .trim()
  .split("\n\n")
  .map((block) => {
    const tag = block.startsWith("# ")
      ? "h1"
      : block.startsWith("## ")
        ? "h2"
        : "p";
    const text = block
      .replace(/^#+ /, "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(
        "@ebreitk.dev",
        '<a href="https://www.instagram.com/ebreitk.dev/" rel="noreferrer">@ebreitk.dev</a>',
      )
      .replace("INBOX DELETE", "<code>INBOX DELETE</code>")
      .replace(
        "open source",
        '<a href="' + repo + '" rel="noreferrer">open source</a>',
      );
    return "<" + tag + ">" + text + "</" + tag + ">";
  })
  .join("");
export function policyPage() {
  return page("<article>" + policy + "</article>");
}
const font = readFileSync(
  new URL(
    "./node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
    import.meta.url,
  ),
).toString("base64");
const arrow =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>';
const icon =
  '<svg width="26" height="26" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><rect x="2" y="3" width="28" height="26" rx="8"/><path d="M13 10v12l10-6z" fill="white"/></svg>';
const profile =
  '<a href="https://www.instagram.com/ebreitk.dev/" target="_blank" rel="noreferrer">@ebreitk.dev</a>';
function poster() {
  let trees = "";
  for (let i = 0; i < 52; i++) {
    const x = (i * 73) % 240,
      h = (12 + (Math.sin(i * 84) + 1) * 17) * (0.3 + Math.abs(110 - x) / 82),
      y = 282 - Math.abs(110 - x) * 0.28;
    trees +=
      '<path transform="translate(' +
      x +
      " " +
      y +
      ") scale(" +
      h / 50 +
      ')" d="M0 -50l-6 19h3l-6 14h4l-8 18h26L5-17h4L3-31h3Z"/>';
  }
  return `<svg class="poster" viewBox="0 0 240 320" xmlns="http://www.w3.org/2000/svg">
 <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#6f93b1"/><stop offset=".39" stop-color="#f4b194"/><stop offset=".62" stop-color="#ffd093"/><stop offset="1" stop-color="#477e91"/></linearGradient>
 <filter id="grain"><feTurbulence baseFrequency=".65" numOctaves="3" stitchTiles="stitch"/></filter></defs>
 <rect width="240" height="320" fill="url(#sky)"/><circle cx="153" cy="94" r="30" fill="#fff2cc"/>
 <path d="M0 125L48 94l20 11 26-18 21 21 9-3 15 18 43-22 9 4 49-28v110H0Z" fill="#ba8080"/>
 <path d="M0 91l19 10 20-30 14 18 9-3 20 30 11-7 32 27 13-5 11 10 28-22 5 5 33-37 25 19v78H0Z" fill="#705e73"/>
 <path fill="#ffd3b8" d="M39 71l14 18 9-3 20 30-24-18 6 12-18-16-9 6 6-13zM215 87l25 19v13l-22-20-10 12z"/>
 <path d="M0 118l48 12 30 24 37 10 33 5 27-19 65-37v82H0Z" fill="#394960"/>
 <path d="M0 194q125-20 240-2L230 320H0Z" fill="#569397"/>
 <path d="M0 195l77-5 114 2-99 6 82 4-125 4 101 4-38 5-49-5-63 12Z" fill="#a4c0b1"/>
 <path d="M0 146l38 18 91 21-129 18zM240 134l-73 37-39 6 112 15z" fill="#1c3845"/>
 <g fill="#122d34">${trees}<path d="M0 244l65 19 38 7 58-6 79-25v81H0Z"/></g>
 <rect width="240" height="320" filter="url(#grain)" opacity=".13"/>
 <path fill="white" d="M111 146v28l23-14z"/>
 </svg>`;
}
const avatar =
  '<img alt="" src="data:image/jpeg;base64,' +
  readFileSync(new URL("./profile.jpg", import.meta.url)).toString("base64") +
  '">';
const glyph = (path) =>
  `<svg width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round" fill="none" aria-hidden="true">${path}</svg>`;
const call = glyph(
  '<path d="M7 3H4q-2 0-1 5c2 7 6 11 13 13q5 1 5-1v-4l-5-2-2 2q-4-2-6-6l2-2Z"/>',
);
const camera = glyph(
  '<path d="M3 7h4l2-3h6l2 3h4q1 0 1 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 1-2Z"/><circle cx="12" cy="13" r="4"/>',
);
const video = glyph(
  '<rect x="2" y="5" width="13" height="14" rx="4"/><path d="M15 10l7-4v12l-7-4"/>',
);
const mic = glyph(
  '<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/>',
);
const gallery = glyph(
  '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="m4 18 6-7 9 9"/><circle cx="15" cy="8" r="1"/>',
);
const plus = glyph('<circle cx="12" cy="12" r="9"/><path d="M8 12h8m-4-4v8"/>');
const phone = `<aside aria-hidden="true"><div class="phone">
 <div class="bar">9:41<i></i><svg width="53" height="14" viewBox="0 0 53 14" fill="white"><path d="M0 12V9h3v3zm4 0V7h3v5zm4 0V4h3v8zm4 0V2h3v10zM18 5q7-6 14 0l-7 7Z"/><rect x="35" y="3" rx="2" width="16" height="9" fill="none" stroke="white"/><rect x="36.5" y="4.5" rx="1" width="13" height="6"/></svg></div>
 <div class="contact">${glyph('<path d="m15 4-8 8 8 8"/>')}${avatar}<b>ebreitk.dev</b>${call}${video}</div>
 <div class="chat"><div class="intro">${avatar}<b>Ethan Breitkreutz Gutiérrez</b>ebreitk.dev · Instagram</div>
 <div class="sent">INBOX ••••••••</div>
 <div class="reply">${avatar}<div class="response">Connected! Share a reel here, then ask your AI to list your reels.</div></div>
 <div class="media">${poster()}<b>Alpine evenings</b></div></div>
 <div class="compose"><span>${camera}</span>Message…<i></i>${mic}${gallery}${plus}</div>
 </div></aside>`;
const style = `
@font-face{font-family:Inter;src:url(data:font/woff2;base64,${font}) format('woff2');font-weight:100 900;font-display:swap}
*{box-sizing:border-box}
body{margin:0;background:#fff;color:#0b0b0c;font:16px/1.55 Inter,Arial,sans-serif;letter-spacing:-.025em}
nav,main{width:min(1120px,88%);margin:auto}
nav,.brand,button,.bar,.contact,.compose,.copy,.cta{display:flex;align-items:center}
nav{height:88px;justify-content:space-between;font-size:14px}
.brand{gap:8px;font-weight:620;letter-spacing:-.06em;font-size:21px}
a{color:inherit;text-underline-offset:4px}nav a{text-decoration:none}a:hover{text-decoration:underline}
main{min-height:calc(100svh - 88px);padding:45px 4% 10vh;display:grid;grid-template-columns:1.25fr 1fr;align-items:center;gap:6%}
h1{font-size:clamp(58px,6.5vw,96px);line-height:1.03;font-weight:480;letter-spacing:-.077em;margin:0 0 26px}
h2{font-size:clamp(22px,2vw,30px);line-height:1.23;letter-spacing:-.053em;font-weight:470;margin:0 0 14px}
p{color:#54565a;max-width:395px;margin:0 0 30px;line-height:1.6}
button,.cta{width:fit-content;justify-content:center;font:550 15px Inter,Arial;letter-spacing:-.025em;gap:14px;border:none;border-radius:30px;color:white;background:#0c0c0d;cursor:pointer;padding:16px 24px;text-decoration:none;transition:background .2s}
button:hover,.cta:hover{background:#303034;text-decoration:none}
:focus-visible{outline:3px solid #4079e9;outline-offset:5px}
small{display:block;color:#686970;font-size:13px;margin-top:18px}
aside{display:grid;place-items:center}
img{border-radius:50%;object-fit:cover}
.creator{display:flex;align-items:center;gap:10px;font-weight:540}
.creator img{width:33px;height:33px}
.phone{color:#fafafa;background:#101113;width:290px;height:588px;border:9px solid #0a0a0b;border-radius:48px;box-shadow:0 0 0 2px #aaa,0 32px 65px -14px #15172140,0 8px 20px -10px #15172130;position:relative;overflow:hidden;letter-spacing:-.02em}
.bar{justify-content:space-between;padding:14px 21px 12px 24px;font-size:12px;font-weight:650}
.bar i{position:absolute;top:9px;left:50%;transform:translateX(-50%);background:black;width:82px;height:23px;border-radius:20px}
.contact{height:45px;padding:0 14px;gap:10px;border-bottom:1px solid #29292d;font-size:14px}
.contact b{margin-right:auto;font-weight:600}
.contact img{width:30px;height:30px}
.chat{padding:14px 12px 0;font-size:12px;line-height:1.35}
.intro{display:grid;justify-items:center;color:#a5a5ac;font-size:11px;margin-bottom:14px}
.intro img{width:56px;height:56px;margin-bottom:6px}
.intro b{font-size:13px;color:white;margin-bottom:2px;font-weight:600}
.sent,.response{width:fit-content;padding:8px 12px;border-radius:17px}
.sent{background:linear-gradient(125deg,#823bff,#5649ff);color:white;margin-left:auto}
.reply{display:flex;align-items:flex-end;gap:7px;margin:8px 0 12px}
.reply img{width:23px;height:23px}
.response{background:#27282c;max-width:183px}
.media{width:121px;position:relative;margin-left:auto}
.poster{display:block;border-radius:15px;width:100%}
.media b{position:absolute;bottom:10px;left:10px;font-size:10px;color:white;font-weight:550}
.compose{background:#242529;border-radius:24px;padding:4px 11px 4px 4px;gap:8px;color:#aaaab2;font-size:12px;position:absolute;bottom:22px;left:10px;right:10px}
.compose span{display:grid;place-items:center;background:#5653ff;border-radius:50%;width:29px;height:29px}
.compose svg{color:white}
.compose i{flex:1}
.phone:after{content:'';position:absolute;bottom:6px;left:32%;width:36%;height:4px;border-radius:5px;background:white}
.compact{display:block;min-height:auto;max-width:450px;padding:16vh 0 40px}
.compact h1{font-size:clamp(40px,5vw,58px);letter-spacing:-.061em}
.copy{justify-content:space-between;width:100%;border:1px solid #ddd;border-radius:16px;padding:8px 8px 8px 18px;margin-bottom:18px;gap:6px}
strong{font-size:clamp(16px,4.7vw,24px);font-weight:550;font-variant-numeric:tabular-nums}
.copy button{font-size:14px;padding:12px 18px}
#status{font-size:14px;display:flex;align-items:center;gap:9px}
#status:before{content:'';width:7px;height:7px;background:#188365;border-radius:50%}
footer{display:flex;justify-content:center;gap:24px;font-size:13px;color:#5b5d62;padding:24px 0 32px}
footer a{text-decoration:none}footer a:hover{text-decoration:underline}
main:has(article){max-width:640px;padding-top:6vh}article p{max-width:none}article h2{font-size:23px;margin:36px 0 10px}
article code{font-size:14px;white-space:nowrap}
main:not(.compact){min-height:calc(100svh - 164px);padding-bottom:5vh}
@media(max-width:760px){nav{height:70px;font-size:13px}.brand{font-size:18px}main{display:flex;flex-direction:column;align-items:stretch;padding:56px 0;gap:60px}h1{margin-bottom:20px;font-size:clamp(52px,14vw,76px)}p{font-size:15px}button{font-size:15px}.compact{padding-top:10vh}.phone{zoom:.88}}
`;
export function page(content, home = false) {
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Reel Inbox</title><style>${style}</style><body><nav><div class="brand">${icon}Reel Inbox</div><a class="creator" href="https://www.instagram.com/ebreitk.dev/" target="_blank" rel="noreferrer">${avatar}@ebreitk.dev</a></nav><main class="${home ? "" : "compact"}"><section>${content}</section>${home ? phone : ""}</main><footer><a href="/privacy" target="_blank" rel="noopener noreferrer">Privacy &amp; terms</a><a href="${repo}" target="_blank" rel="noopener noreferrer">GitHub ↗</a></footer></body></html>`;
}
export const landing = () =>
  page(
    `<h1>Reel Inbox.</h1><h2>Send a reel. Ask your AI.</h2><p>DM your favorite reels to ${profile}. Ask your AI to find a video, summarize it, or pull out the ideas you want to keep.</p><form method="post" action="/start"><button>Get a pairing code ${arrow}</button></form><small>Follow ${profile} to connect.</small>`,
    true,
  );
export function codePage(pin, ticket) {
  return page(`<h1>Link your inbox.</h1><p>Follow ${profile} on Instagram, then send this exact message by DM. Keep this tab open.</p>
<div class="copy"><strong>INBOX ${pin}</strong><button id="copy">Copy</button></div>
<div id="status" role="status">Waiting for your DM</div><small>Expires in 10 minutes. Only send a code you requested yourself.</small>
<script>
const copy=document.querySelector('#copy'),statusText=document.querySelector('#status')
copy.onclick=async()=>{try{await navigator.clipboard.writeText(document.querySelector('strong').textContent);copy.textContent='Copied';setTimeout(()=>copy.textContent='Copy',1800)}catch{const range=document.createRange();range.selectNodeContents(document.querySelector('strong'));getSelection().removeAllRanges();getSelection().addRange(range);copy.textContent='Selected'}}
async function poll(){
try{
 const r=await fetch('/pair',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pin:'${pin}',ticket:'${ticket}'})})
 if(r.status===410){statusText.textContent='Code expired. Reconnect from your app.';return}
 if(r.status===202)statusText.textContent='Waiting for your DM'
 else if(r.ok){location.replace((await r.json()).url);return}
 else throw Error()
}catch{statusText.textContent='Reconnecting…'}
setTimeout(poll,3000)
}
poll()</script>`);
}
