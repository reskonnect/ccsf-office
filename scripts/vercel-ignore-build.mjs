import { execFileSync } from "node:child_process";

const branch = process.env.VERCEL_GIT_COMMIT_REF ?? "";
const blockedBranch = /^(journal|docs|planning)-/.test(branch);

if (blockedBranch) {
  console.log(`Skipping Vercel build for non-deploying branch: ${branch}`);
  process.exit(0);
}

let changedFiles;

try {
  changedFiles = execFileSync(
    "git",
    ["diff-tree", "--root", "--no-commit-id", "--name-only", "-r", "HEAD"],
    { encoding: "utf8" },
  )
    .split(/\r?\n/)
    .map((file) => file.trim())
    .filter(Boolean);
} catch (error) {
  console.error("Could not inspect the commit; continuing with the Vercel build.", error);
  process.exit(1);
}

const isNonRuntimeFile = (file) =>
  file.startsWith("docs/") ||
  file.startsWith(".github/") ||
  file.startsWith("supabase/migrations/") ||
  file.endsWith(".md");

if (changedFiles.length > 0 && changedFiles.every(isNonRuntimeFile)) {
  console.log("Skipping Vercel build: this commit changes only non-runtime files.");
  process.exit(0);
}

console.log("Runtime-relevant changes detected; continuing with the Vercel build.");
process.exit(1);
