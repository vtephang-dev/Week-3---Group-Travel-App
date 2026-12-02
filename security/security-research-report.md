# Security Research Report — Database Layer

_Group Travel App (Next.js + Supabase + Vercel) — Week 6 Coding Challenge._
_Focus layer: **Database** (PostgreSQL via Supabase, including Row-Level Security)._

## Introduction

This report focuses on the **Database layer** of the Group Travel App, a Next.js
application that uses a Supabase (PostgreSQL) database to store all of its data —
trips, members, expenses, splits, and settlement records. The database layer is
where the application's most sensitive information lives, including who owes money
to whom, so protecting it is critical: a single weakness here could let an
attacker read or change other people's financial and personal data. This report
describes what the database layer is, the kinds of attacks that threaten it (such
as SQL injection and broken access control), the challenges of securing it, and
the secure-coding principles from OWASP that help defend against those attacks.


## Layer

At the **Database layer**, the application stores and retrieves all of its
persistent data. For the Group Travel App this layer is a **PostgreSQL** database
hosted by **Supabase**. From a software standpoint, the data is organized into
**tables** (such as `trips`, `trip_members`, `expenses`, `expense_splits`, and
`settlements`) linked by **foreign keys**, and the application reads and writes
that data using **SQL queries** sent through the Supabase client library. The
database is also responsible for enforcing the rules that keep data correct and
safe: column **types and constraints** (for example, money stored as whole-cent
integers), database **functions and triggers** (such as the `can_access_trip`
function and the organizer-only "decided" trigger), and **Row-Level Security
(RLS)** policies that decide which rows each signed-in user is allowed to see or
change. In short, the database is the application's **single source of truth**,
and it is the **last line of defense** for who can access what.

From a **network standpoint**, the database does not run on the user's device — it
runs on Supabase's servers and is reached over the network. The browser and the
Next.js server talk to it through Supabase's API over **HTTPS/TLS**, so data is
**encrypted while it travels**. Each request carries an **authentication token**
(the Supabase anon key plus the signed-in user's JWT), which the database uses
together with its RLS policies to decide what that user is allowed to do. The raw
PostgreSQL port is **not exposed directly** to the public internet; all access is
mediated by Supabase's API layer, which is an important part of keeping the
database secure.


## Vulnerabilities
<!-- Every kind of vulnerability at this layer: SQL injection, broken access control / RLS misconfiguration, privilege escalation, sensitive data exposure, weak auth/authorization at the DB, etc. How attackers get in and the consequences. -->

The database layer can be attacked from several angles. Below are the main
categories of vulnerability that apply to this application — how an attacker gets
in, and what the consequences would be.

### SQL Injection
SQL injection happens when user-supplied input is placed directly into a SQL query
instead of being treated as data. An attacker types database commands into a
normal input field (for example a trip name or a search box); if the query is
built by gluing strings together, the database runs the attacker's commands.
**How they get in:** any place where input reaches a raw SQL statement — a custom
query, a database function, or an `rpc()` call that concatenates text.
**Consequences:** the attacker can read every row, change or delete data, bypass
login, or run administrative commands. This app largely avoids it by using the
Supabase client, which sends **parameterized queries** (input is always treated as
data, never as commands), but any hand-written SQL or database function remains a
risk.

### Broken Access Control (Authorization)
Broken access control means the database does not correctly enforce *who* may see
or change each row. At this layer it usually comes from **missing or mis-written
Row-Level Security (RLS) policies**. **How they get in:** a logged-in user simply
requests data or sends an update that should be refused, and the database allows
it because the policy is too loose or absent. **Consequences:** users read or
modify other people's data. **Real example from this app:** before ADR-0015, the
`expenses` UPDATE/DELETE policies used `can_access_trip`, which allows *any* trip
member, so any member could edit or delete *any* expense — someone who owed money
could erase the debt. The fix restricted those policies to the payer
(`paid_by = auth.uid()`). Broken Access Control is **#1 on the OWASP Top 10**.

### Privilege Escalation
Privilege escalation is when a user gains powers they should not have — for
example acting as an administrator. **How they get in:** the most common
database-layer mistake is exposing the Supabase **`service_role` key** (which
bypasses *all* RLS) in client-side code or a public repo, or writing a
`SECURITY DEFINER` database function that runs with elevated rights without
restricting what it does. **Consequences:** a complete bypass of every access
rule — the attacker can read and change every row in every table.

### Sensitive Data Exposure
This is when private data is readable by people who should not see it — through a
too-permissive read (`SELECT`) policy, data stored without encryption, or error
messages that leak details. **How they get in:** an over-broad RLS `SELECT`
policy, or sensitive values kept in plain text. **Consequences:** leakage of
personal and financial information (who owes whom, email addresses, etc.), which
is both a privacy harm and a possible legal problem.

### Broken Authentication and Key Management
The database trusts the tokens and keys that reach it, so if those are weak or
leaked, its rules can be bypassed. **How they get in:** a leaked API key, a weak
or long-lived JWT, or secrets committed to the repository. **Consequences:** an
attacker holding a valid key or token is treated as a legitimate user — or, with
the wrong key, as an administrator.


## Challenges of Securing This Layer

The biggest challenge at the database layer is that its main defense — Row-Level
Security — is powerful but **easy to get wrong, and it fails silently**. Every
table needs its own policies for every operation (select, insert, update,
delete), so the surface area is large, and a single forgotten table or a policy
that is slightly too broad will quietly expose data with **no error message** to
warn anyone. This is exactly what happened in this app before ADR-0015: a policy
that looked reasonable (`can_access_trip`) was too loose for a sensitive
operation, and nothing flagged it. Because the database is the *last* line of
defense, a mistake here is especially dangerous — if developers assume the user
interface already blocks an action (for example by hiding a button) but never
enforce the same rule in the database, the protection is only skin-deep and can
be bypassed by anyone who talks to the database directly.

Several other factors make this layer hard to fully protect. The Supabase
**`service_role` key bypasses all RLS**, so a single leak of that key — in client
code, a public repository, or a log — undoes every policy at once, and keeping it
perfectly contained is difficult. Access control is also **hard to test**:
proving a rule works means testing as *different* users and confirming that
forbidden actions are actually refused (negative testing), which teams often skip
in favor of the "happy path." There is a constant **tension between security and
functionality** — policies that are too strict break legitimate features (for
instance, the decision to give the organizer no override on expenses), while
policies that are too loose expose data, and finding the balance takes judgment.
Finally, policies must be **kept in sync as the schema changes**; a new migration
that adds a table without enabling RLS, or alters a column a policy depends on,
can open a gap that is easy to miss.


## How to Fix The Vulnerabilities

Each vulnerability above has a matching defense. The overall goal is **defense in
depth** — enforce the same rule in more than one place so no single mistake
exposes the data.

### Use Parameterized Queries (prevents SQL injection)
Always let the Supabase client (or a parameterized query) send user input as
**data, never as part of the SQL command**, and never build queries by
concatenating strings. Inside database functions, avoid dynamic SQL; if it is
unavoidable, use safe quoting and set a fixed `search_path`. **Rule of thumb:**
treat all input as untrusted.

### Enforce Access Control in the Database (RLS done right)
**Enable RLS on every table** and write an explicit policy for each operation
(select, insert, update, delete). Scope each policy to the row's owner using
`auth.uid()`, and **default to denying** access unless a policy allows it (least
privilege). Enforce the rule in the database, not only in the UI — hiding a button
is a convenience, but the database policy is what actually protects the data. This
app's ADR-0015 fix (restricting expense edits/deletes to the payer) is an example
of doing this correctly.

### Protect Privileged Keys and Functions (prevents privilege escalation)
Keep the **`service_role` key server-side only** — in environment variables, never
in client code or the repository. Use the anon key plus the user's JWT in the
browser. Write `SECURITY DEFINER` functions narrowly, with a fixed `search_path`
and the smallest possible scope, so they cannot be abused to bypass RLS.

### Protect Sensitive Data (encryption and data minimization)
Rely on **TLS** so data is encrypted in transit (Supabase provides this) and on
encryption at rest for stored data. **Store only what is needed** (data
minimization), never keep secrets in plain text, and keep RLS `SELECT` policies
narrow so each user sees only their own data. Make sure error messages do not leak
internal details.

### Manage Secrets and Authentication
Keep all keys and secrets **out of the repository** (use environment variables,
`.gitignore`, and automated secret scanning), rotate keys if they are ever
exposed, and keep sessions/JWTs short-lived. Lean on the platform's authentication
(Supabase Auth) rather than rolling your own.

### What Teams Should Follow
Development and product teams should treat security as part of the normal
workflow, not an afterthought: follow the **OWASP Cheat Sheet Series** for each
topic, review RLS policies on **every schema change or migration**, write
**negative tests** that confirm forbidden actions are refused, run automatic
checks in CI (as this project now does), and record important security decisions
in ADRs so the reasoning is not lost. Applying **least privilege** and **defense
in depth** at every step is what keeps the database layer trustworthy.
