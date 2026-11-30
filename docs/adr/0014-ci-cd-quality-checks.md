# ADR-0014: CI/CD quality checks on every push

## Date and status
2026-11-29. Accepted.

## Context
Week 4 shipped the app to Vercel (auto-deploys on push to `main`). As we keep
changing it, we need to catch bugs and regressions before they reach the live
app, and keep the code to our UX/coding standards. We also want a push that
breaks our Week 1 Claude Skills to fail. We are on GitHub's free plan, so we do
not use branch protection. The outcome we want: every push runs automatic
checks, and a failing check warns us not to ship.

## Options
Which checks to run, guided by the testing pyramid (many small fast checks,
few big slow ones).

- Lean set — lint, unit (money) tests, build+typecheck, security scan, skills gate:
  - Good: fast, cheap, each ties to an MVP requirement, easy to keep green.
  - Bad: no integration or end-to-end coverage in CI yet.
- Add integration tests (against a test Supabase):
  - Good: proves code + database work together.
  - Bad: needs a test database and secrets wired into CI; real setup cost.
- Add Playwright end-to-end tests:
  - Good: highest confidence, drives the real UI.
  - Bad: slowest, flakiest, most setup; our two manual test cases already
    cover these journeys by hand, which the assignment also requires.

On the security scan specifically:
- Scan everything, fail on high/critical:
  - Good: widest coverage.
  - Bad: fails today on high/critical advisories that live only in dev/test
    tooling (vitest/tinypool/esbuild), which never ships to users; the fix is a
    breaking vitest upgrade that risks the 22 money tests.
- Scan production deps only (blocking) + full scan (report-only):
  - Good: blocks on what reaches users (currently clean); still surfaces
    dev-tool advisories for visibility without blocking merges.
  - Bad: a future dev-tool vulnerability won't fail the gate (only reported).

## Decision
Run the lean set on **every push** (and on pull requests into `main`), as one
GitHub Actions job `quality-checks`:

1. **Lint** (`npm run lint`) — coding standards.
2. **Money/unit tests** (`npm test`) — the split engine; UR-3.2.1 / UR-3.2.2.
3. **Build + typecheck** (`npm run build`) — regression gate. Given placeholder
   Supabase env values so it compiles; they connect to nothing real.
4. **Security** — `npm audit --omit=dev --audit-level=high` as a **blocking**
   gate (production deps), plus a full `npm audit` as **report-only**
   (`continue-on-error`). Supports UR-6.2.1 (trust in money features).
5. **Claude Skills gate-check** (`node scripts/check-skills.mjs`) — fails if a
   skill loses its frontmatter `name` or `description`, so a push cannot
   silently disable a Week 1 skill.

Start lean and add integration/E2E later. No branch protection (free plan); the
discipline is "red means stop, don't merge."

## Consequences
- Easier: every push proves the app still lints, tests, builds, is free of
  high/critical production vulnerabilities, and keeps its skills intact — before
  anything reaches the live app.
- Harder / to watch: build uses placeholder env, so it does not exercise real
  data paths; integration and E2E are not yet automated (covered by manual
  testing for now); dev-tool advisories are reported but not enforced.
- Next: push a change and watch the checks pass, then break one on purpose to
  confirm the gate works; revisit a non-breaking fix for the dev-tool advisories
  when vitest ships one. See the money test set in `utils/split.test.ts`.
