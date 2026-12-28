// Packs the whole trainer into index.svg: an SVG whose only content is the page, in an inline frame.
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
process.chdir(new URL("..", import.meta.url).pathname);
const read = (f, enc = "utf8") => readFileSync(f, enc);
const app = execFileSync("npx", ["--yes", "esbuild@0.25.0", "js/app.js", "--bundle", "--format=esm", "--log-level=error"], { encoding: "utf8", maxBuffer: 1e8 });
const sf = "vendor/stockfish/stockfish-19-lite-single";
const data = JSON.stringify({ js: read(sf + ".js"), wasm: read(sf + ".wasm", "base64"), pieces: read("assets/pieces.svg") }).replace(/</g, "\\u003c");
const setup = `{const d=${data},url=(x,type)=>URL.createObjectURL(new Blob([x],{type}));
// The worker gets its wasm bytes from inside its own script, so this also works from disk.
const boot='self.fetch=async()=>new Response(Uint8Array.from(atob("'+d.wasm+'"),c=>c.charCodeAt(0)),{headers:{"Content-Type":"application/wasm"}});';
globalThis.EMBEDDED={pieces:d.pieces,js:url(boot+d.js,"text/javascript"),wasm:"embedded.wasm"}}`;
const swap = (s, a, b) => { if (!s.includes(a)) throw new Error("index.html no longer contains " + a); return s.replace(a, () => b); };
let html = read("index.html");
html = swap(html, '<link rel="stylesheet" href="style.css">', `<style>${read("style.css")}</style>`);
html = swap(html, '<script type="module" src="js/app.js"></script>', `<script>${setup}</script>\n<script type="module">${app.replace(/<\/script/g, "<\\/script")}</script>`);
const attr = html.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;").replace(/\t/g, "&#9;").replace(/\r/g, "&#13;").replace(/\n/g, "&#10;");
writeFileSync("index.svg", `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" style="background:#1a1b1e">
<title>Caro-Kann trainer</title>
<meta xmlns="http://www.w3.org/1999/xhtml" name="viewport" content="width=device-width,initial-scale=1"/>
<!-- Built by tools/build-svg.mjs. Includes Stockfish 19 lite (GPL-3.0), chess.js (BSD-2-Clause) and Staunty pieces by sadsnake1 (CC BY-NC-SA 4.0); see vendor/. -->
<foreignObject width="100%" height="100%">
<iframe xmlns="http://www.w3.org/1999/xhtml" title="Caro-Kann trainer" style="display:block;border:0;width:100%;height:100%" srcdoc="${attr}"></iframe>
</foreignObject>
</svg>
`);
