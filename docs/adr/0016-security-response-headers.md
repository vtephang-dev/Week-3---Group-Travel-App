# ADR-0016: Add security response headers (anti-clickjacking + CSP backstop)

## Date and status
2026-12-07. Accepted. Implements Finding 1 of the Week 6 pentest (`security/pentest-report.md`).

## Context
Our Week 6 penetration test found the app was sending **no security hardening
headers at all**. Because there was no anti-framing header, an attacker could load
our app inside a hidden iframe and trick a logged-in user into clicking a real
button they didn't mean to (clickjacking). There was also no Content-Security-Policy
to act as a backstop if an XSS hole were ever introduced. (HTTPS and HSTS were
already correctly set.)

## Options
- Option 1 — Do nothing, leave the headers missing:
  - Good: zero work.
  - Bad: the clickjacking door stays open. Not acceptable.
- Option 2 — Add the headers in `next.config.ts`:
  - Good: a few lines in one file; lives in the code where it's reviewable;
    applies to every page automatically.
  - Bad: CSP needs careful tuning for a Next.js app, so it has to be rolled out in
    report-only mode first.
- Option 3 — Add them elsewhere (custom middleware, or Vercel dashboard config):
  - Good: also works.
  - Bad: more moving parts, harder to see in the code, easy to forget.

## Decision
We add the five hardening headers in `next.config.ts` (Option 2), applied to every
route. We chose this because it's a few lines in one file, lives in the code where
it's reviewable, and covers the whole app automatically.

- `X-Frame-Options: DENY` — the clickjacking fix (no framing, enforced immediately)
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- `Content-Security-Policy-Report-Only: default-src 'self'; frame-ancestors 'none'`
  — rolled out in **report-only** first so it can't break the app; we will tune it,
  then enforce.

## Consequences
- Easier: clickjacking is closed — an attacker can no longer frame the app to trick
  users into losing data or making changes they didn't intend. Every page now ships
  with safer defaults.
- Harder / to watch: CSP is only in **report-only** mode — it watches but does not
  block yet, so it needs tuning before we enforce it. Finding 2 (the JS-readable
  session cookie, `sb-<ref>-auth-token` not flagged HttpOnly) is still open and
  tracked as a separate backlog item.
- What's next: deploy to Vercel so the **live** site gets these headers (they are
  currently confirmed only on localhost); later, tune and enforce CSP; schedule the
  HttpOnly refactor (Finding 2).
