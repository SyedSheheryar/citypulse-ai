// Production database helper — runs Prisma against Neon Postgres using
// prisma/schema.production.prisma, reading DATABASE_URL from .env.production
// (gitignored; copy .env.production.example and paste the Neon string there).
//
// Usage:
//   npm run db:push:prod   create/update tables in Neon
//   npm run seed:prod      seed demo data (RESETS all app data — see warning)
//
// Safety: refuses to run if DATABASE_URL is missing or points at a local
// SQLite file, so it can never touch the local dev database by accident.
import { readFileSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const envPath = path.join(root, ".env.production");

if (!existsSync(envPath)) {
  console.error(
    "Missing .env.production — copy .env.production.example to .env.production\n" +
      "and paste your Neon DATABASE_URL into it (it is gitignored, never commit it)."
  );
  process.exit(1);
}

for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
  if (m && !line.trim().startsWith("#")) {
    process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const url = process.env.DATABASE_URL || "";
if (!/^postgres(ql)?:\/\//.test(url)) {
  console.error(
    "DATABASE_URL in .env.production is not a Postgres URL. Paste the Neon\n" +
      "connection string (starts with postgresql://) and try again."
  );
  process.exit(1);
}

const schema = "prisma/schema.production.prisma";
const prismaCli = path.join(root, "node_modules", "prisma", "build", "index.js");
const tsxCli = path.join(root, "node_modules", "tsx", "dist", "cli.mjs");

function run(args) {
  const r = spawnSync(process.execPath, args, { stdio: "inherit", cwd: root, env: process.env });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

// The generated client must match the production schema before push/seed.
run([prismaCli, "generate", "--schema", schema]);

const cmd = process.argv[2];
if (cmd === "push") {
  run([prismaCli, "db", "push", "--schema", schema]);
} else if (cmd === "seed") {
  console.log(
    "\nWARNING: seeding RESETS the production database — all existing users,\n" +
      "issues, reports and timelines are deleted and replaced with demo data.\n" +
      "Run this once after first deploy, not after real reports exist.\n"
  );
  run([tsxCli, "prisma/seed.ts"]);
} else {
  console.error("Usage: node scripts/prod.mjs <push|seed>");
  process.exit(1);
}
