// Assembles what Cloudflare Pages publishes: the files of public/ plus the bundled worker at dist/_worker.js.
import { cpSync, rmSync, mkdirSync, writeFileSync } from "node:fs";
import { build } from "esbuild";
const here = new URL(".", import.meta.url);
const out = new URL("dist/", here);
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(new URL("public/", here), out, { recursive: true });
await build({ entryPoints: [new URL("src/worker.js", here).pathname], outfile: new URL("_worker.js", out).pathname, bundle: true, format: "esm", target: "es2022", minify: false });
// Files under /assets never need the worker.
writeFileSync(new URL("_routes.json", out), JSON.stringify({ version: 1, include: ["/*"], exclude: ["/assets/*"] }));
// With a 404.html Pages answers an unknown file with a real 404 instead of the admin page.
writeFileSync(new URL("404.html", out), `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page introuvable · Confiance</title><body style="font-family:system-ui,sans-serif;background:#f5f6fa;color:#101828;display:grid;place-items:center;min-height:100vh;margin:0"><main style="text-align:center;padding:24px"><h1 style="color:#081a51;font-size:22px">Page introuvable</h1><p>Cette adresse n'existe pas. <a href="/" style="color:#2b4bb5">Télécharger Confiance</a></p></main></body></html>\n`);
console.log("built", out.pathname);
