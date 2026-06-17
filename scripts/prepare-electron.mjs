/**
 * Stage the Next.js standalone server for Electron packaging.
 *
 * `next build` (with output: "standalone") emits `.next/standalone/` containing
 * `server.js` + a traced `node_modules`. This script completes that bundle so it
 * runs offline inside Electron:
 *   1. copy `.next/static` and `public` into the standalone tree (Next requires this),
 *   2. copy the generated Prisma client + native query engine,
 *   3. create a freshly-seeded SQLite template DB (copied to each user's data dir
 *      on first launch by electron/main.js).
 *
 * Run after `next build`:  node scripts/prepare-electron.mjs
 */
import { cpSync, existsSync, rmSync, mkdirSync, copyFileSync, readdirSync } from "node:fs";
import { execSync } from "node:child_process";
import path from "node:path";

const root = process.cwd();
const standalone = path.join(root, ".next", "standalone");

if (!existsSync(standalone)) {
  console.error("✗ .next/standalone not found. Run `npm run build` first (needs output: 'standalone').");
  process.exit(1);
}

const copy = (from, to) => {
  if (!existsSync(from)) return false;
  mkdirSync(path.dirname(to), { recursive: true });
  cpSync(from, to, { recursive: true });
  return true;
};

console.log("→ copying static assets + public/ into standalone");
copy(path.join(root, ".next", "static"), path.join(standalone, ".next", "static"));
copy(path.join(root, "public"), path.join(standalone, "public"));

console.log("→ copying Prisma client + query engine into standalone");
copy(path.join(root, "node_modules", ".prisma"), path.join(standalone, "node_modules", ".prisma"));
copy(path.join(root, "node_modules", "@prisma", "client"), path.join(standalone, "node_modules", "@prisma", "client"));

console.log("→ building a fresh seeded template database");
const templateInPrisma = path.join(root, "prisma", "template.db");
try {
  rmSync(templateInPrisma, { force: true });
  // Relative file: URL resolves against the schema dir (prisma/) → prisma/template.db.
  const env = { ...process.env, DATABASE_URL: "file:./template.db" };
  execSync("npx prisma db push --skip-generate --accept-data-loss", { stdio: "inherit", env });
  execSync("npx tsx prisma/seed.ts", { stdio: "inherit", env });
  const dest = path.join(standalone, "prisma", "template.db");
  mkdirSync(path.dirname(dest), { recursive: true });
  copyFileSync(templateInPrisma, dest);
  rmSync(templateInPrisma, { force: true });
  console.log(`✓ template DB staged at ${path.relative(root, dest)}`);
} catch (err) {
  console.error("✗ failed to build template DB:", err?.message || err);
  process.exit(1);
}

// Ship a copy of the Prisma schema (engine reads it for the datasource).
copy(path.join(root, "prisma", "schema.prisma"), path.join(standalone, "prisma", "schema.prisma"));

// ── Strip development-only artifacts so the installer never ships them ────────
// `next build` copies dev databases, the seed source (which contains demo/admin
// credentials) and the .env file into the standalone bundle. The packaged app
// seeds from template.db and gets DATABASE_URL/AUTH_SECRET injected by
// electron/main.js at runtime, so none of these belong in the release.
console.log("→ stripping development artifacts from the release bundle");
const stripped = [];
const prismaDir = path.join(standalone, "prisma");
if (existsSync(prismaDir)) {
  for (const name of readdirSync(prismaDir)) {
    const isStrayDb = (name.endsWith(".db") || name.endsWith(".db-journal")) && name !== "template.db";
    const isSeedSource = name === "seed.ts";
    if (isStrayDb || isSeedSource) {
      rmSync(path.join(prismaDir, name), { force: true });
      stripped.push("prisma/" + name);
    }
  }
}
for (const name of readdirSync(standalone)) {
  if (name === ".env" || name.startsWith(".env.")) {
    rmSync(path.join(standalone, name), { force: true });
    stripped.push(name);
  }
}
console.log(stripped.length ? `✓ removed: ${stripped.join(", ")}` : "✓ no dev artifacts present");

// Defense-in-depth: fail the build if any dev DB / .env survived.
const forbidden = ["prisma/dev.db", "prisma/dev.db-journal", "prisma/seed.ts", ".env"].filter((r) => existsSync(path.join(standalone, r)));
if (forbidden.length) {
  console.error("✗ release bundle still contains dev artifacts:", forbidden.join(", "));
  process.exit(1);
}

console.log("✓ standalone bundle ready for electron-builder (template.db + schema.prisma only)");
