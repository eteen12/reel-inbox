import { landing, policyPage } from "../views.js";
import { writeFileSync } from "node:fs";
const target = process.argv[2];
const html = landing()
  .replace(
    /<form[^>]*>.*?<\/form>/,
    '<button id="copy">Copy MCP URL</button><small><code id="endpoint"></code></small><script>const endpoint="https://ebreitk-reels.vercel.app/mcp";document.querySelector("#endpoint").textContent=endpoint;const btn=document.querySelector("#copy");btn.onclick=async()=>{try{await navigator.clipboard.writeText(endpoint);btn.textContent="Copied";setTimeout(()=>btn.textContent="Copy MCP URL",2200)}catch{btn.textContent="Copy the URL below"}}</script>',
  )
  .replace(
    "to connect.</small>",
    "and add the URL to your AI app as an MCP connector. Send the code it shows you by Instagram DM.</small>",
  )
  .replace(
    "</style>",
    "code{overflow-wrap:anywhere}small{max-width:390px}</style>",
  );
writeFileSync(target + "/index.html", html);
writeFileSync(target + "/privacy.html", policyPage());
