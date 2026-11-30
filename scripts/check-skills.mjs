// Gate-check for the Claude Skills (Week 5 homework item #3).
//
// Every skill under .claude/skills/ must keep a valid frontmatter "ID card":
// a `---` block at the top with a non-empty `name` and `description`.
// If that block is missing or incomplete, the skill silently stops working —
// so this check fails the build, and a push that breaks a skill cannot pass.
//
// Plain Node, no dependencies. Run with: node scripts/check-skills.mjs

import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const SKILLS_DIR = join(".claude", "skills");
const REQUIRED_FIELDS = ["name", "description"];

// Pull the frontmatter block (between the first two `---` lines) and read
// each "key: value" line from it. Returns {} if there is no frontmatter.
function parseFrontmatter(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return {};
  const fields = {};
  for (const line of match[1].split(/\r?\n/)) {
    const m = line.match(/^(\w+):\s*(.*)$/);
    if (m) fields[m[1]] = m[2].trim();
  }
  return fields;
}

function main() {
  if (!existsSync(SKILLS_DIR)) {
    console.error(`❌ No skills directory found at ${SKILLS_DIR}`);
    process.exit(1);
  }

  // Each skill is a folder with a SKILL.md inside it.
  const skillDirs = readdirSync(SKILLS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);

  if (skillDirs.length === 0) {
    console.error(`❌ No skills found under ${SKILLS_DIR}`);
    process.exit(1);
  }

  const problems = [];

  for (const name of skillDirs) {
    const file = join(SKILLS_DIR, name, "SKILL.md");
    if (!existsSync(file)) {
      problems.push(`${name}: missing SKILL.md`);
      continue;
    }
    const fields = parseFrontmatter(readFileSync(file, "utf8"));
    for (const field of REQUIRED_FIELDS) {
      if (!fields[field]) {
        problems.push(`${name}: frontmatter is missing a non-empty "${field}"`);
      }
    }
  }

  if (problems.length > 0) {
    console.error("❌ Claude Skills gate-check FAILED:");
    for (const p of problems) console.error(`   - ${p}`);
    process.exit(1);
  }

  console.log(`✅ Claude Skills gate-check passed (${skillDirs.length} skills: ${skillDirs.join(", ")}).`);
}

main();
