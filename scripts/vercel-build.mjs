import { spawnSync } from "node:child_process";

const branch = process.env.VERCEL_GIT_COMMIT_REF;
const isLumoPreview = process.env.VERCEL_ENV === "preview" && branch === "backend/chats-foundation";
const migrationsExplicitlyAllowed = process.env.LUMO_ALLOW_PREVIEW_MIGRATIONS === "true";

function run(command, args) {
  const result = spawnSync(command, args, {
    stdio: "inherit",
    shell: process.platform === "win32",
    env: process.env,
  });

  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

if (isLumoPreview && migrationsExplicitlyAllowed) {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required before LUMO preview migrations can run.");
  }
  console.log("Applying Prisma migrations to the explicitly enabled LUMO development Preview database.");
  run("npx", ["prisma", "migrate", "deploy"]);
} else if (isLumoPreview) {
  console.log("Skipping database migrations: LUMO_ALLOW_PREVIEW_MIGRATIONS is not enabled for this Preview branch.");
}

run("npx", ["next", "build"]);
