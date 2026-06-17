/**
 * Stage static assets + public/ into the Next standalone bundle.
 *
 * `next build` (output: "standalone") emits `.next/standalone/server.js` but does
 * NOT copy `.next/static` or `public/` into it — so running the standalone server
 * directly would 404 on every CSS/JS/image. This copies them in. Run automatically
 * by `npm start` so `node .next/standalone/server.js` serves a complete app.
 */
import { cpSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const standalone = path.join(root, ".next", "standalone");

if (!existsSync(path.join(standalone, "server.js"))) {
  console.error("✗ .next/standalone/server.js not found — run `npm run build` first.");
  process.exit(1);
}

const copy = (from, to) => {
  if (!existsSync(from)) return;
  mkdirSync(path.dirname(to), { recursive: true });
  cpSync(from, to, { recursive: true });
};

copy(path.join(root, ".next", "static"), path.join(standalone, ".next", "static"));
copy(path.join(root, "public"), path.join(standalone, "public"));
console.log("✓ staged static assets + public/ into .next/standalone");
