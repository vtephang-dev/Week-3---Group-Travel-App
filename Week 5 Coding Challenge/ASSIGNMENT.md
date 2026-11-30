# Week 5 Coding Challenge — Assignment (reference copy)

_Saved into the repo so the brief is never lost. The authoritative version is in
the course (Notion/Figma). Due date: Nov 23. Submit by emailing the Submission
Template to mdenner@techfleet.org._

## What we're doing
Add quality assurance to the app built and launched in Week 4. Set up a CI/CD
pipeline on GitHub so automatic checks run on every push, and run a short round
of manual testing on the live app.

## Basic homework (every student)
1. A CI/CD pipeline on GitHub Actions that runs automatically on **every** push.
2. The automatic checks come from your own MVP requirements (use cases + BDD
   scenarios from Week 2).
3. The Week 1 Claude Skills are **gate-checked** on every push, so a push that
   breaks them does not pass.
4. **Two test case scenarios**, written and run by hand on the live app, with
   results written down: pre-conditions, steps, expected results, actual results.
5. No branch protection needed (GitHub free plan).
6. A filled-out Submission Template.

## "Before you submit" checklist
- [ ] Push a change and watch the checks run on GitHub Actions.
- [ ] Break something on purpose, push it, and confirm the pipeline catches it
      (a check that should fail does fail).
- [ ] At least 3 new CI checks on the repo.
- [ ] Week 1 Claude Skills checked on every push.
- [ ] Both test case scenarios run by hand on the live app, results written down.
- [ ] Live app still works after the changes.

## How to submit
1. Save the Submission Template as `Week 5 Coding Challenge/SUBMISSION.md`.
2. Put changes on a new branch and open a pull request.
3. Merge the pull request into `main`.
4. Open the live app and check it still works.
5. Email mdenner@techfleet.org with the GitHub repo link (+ Vercel + DB diagram).

## Submission Template (fill in SUBMISSION.md)
**Links:** GitHub repo · Vercel app · database diagram.
**Documents:** any Notion/other doc links.
**What I Did:** ≥2 paragraphs, full technical detail. **NO AI — teacher checks.**
**What I Learned:** ≥2 paragraphs — what you learned, what you'd do differently,
how it helps future team work. **NO AI — teacher checks.**

## How this repo answers it
- Pipeline: `.github/workflows/ci.yml` (job `quality-checks`, runs on every push).
- Checks (5): lint · money/unit tests · build+typecheck · security scan
  (blocking production + report-only full) · Claude Skills gate-check.
- Skills gate: `scripts/check-skills.mjs`.
- Manual tests: `Week 5 Coding Challenge/test-cases.md` (TC-01 Organizer, TC-02 Member).
- Decision record: `docs/adr/0014-ci-cd-quality-checks.md`.
- MVP requirements the checks trace to: Notion "User Requirements" (UR-1.1.1 … UR-6.2.1).
