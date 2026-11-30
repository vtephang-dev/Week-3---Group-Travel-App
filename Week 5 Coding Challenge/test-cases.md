# Week 5 — Manual Test Case Scenarios

App under test: **Group Travel App** — https://week-3-group-travel-app.vercel.app/
Tested by hand on the live (production) app, on both desktop and phone, using two
real accounts on separate browsers/devices.

**Roles / test accounts**
- **Organizer** — a registered account that creates and runs the trip.
- **Member** — a second registered account with a *different* email, signed in on a separate browser/device.

---

## TC-01 — Organizer creates a trip, adds an expense, and invites a member

| | |
|---|---|
| **Test case ID** | TC-01 |
| **Scenario** | A new organizer signs in, creates a trip, records an expense while they are the only member, and invites someone to join. |
| **Related requirements** | Trips (create/list), Expenses & splitting (ADR-0009), Named invites (ADR-0005) |

**Pre-conditions**
1. The app is live and reachable on Vercel.
2. The organizer has a registered account and is **signed in**.
3. The organizer is the **only member** of the trip at this point (no one else has joined yet).

**Steps to follow**
1. From the dashboard, use **"Add a trip"**: enter a name, destination, start/end dates, and main currency; submit.
2. On the trip page, open the **Expenses** tab.
3. Add an expense: enter a description and amount, choose **Evenly** split, and save. (Only the organizer is a member, so it splits to the organizer alone.)
4. Open the **Members** tab; invite a second person by **email**, and copy the **join link**.
5. Return to **Expenses** and view the **balance / summary**.

**Expected results**
1. The new trip **opens directly** and also appears in the dashboard "Your trips" list.
2. The expense **saves** and lists as **"Paid by \<organizer\>"**.
3. The invite shows as **pending**, and the **join link is copyable**.
4. The balance/summary reflects the recorded expense.

**Actual results** — **PASS**
1. The trip was created and opened directly; it appeared in "Your trips". ✅
2. The even-split expense (split to the organizer only) **saved** and listed correctly. ✅
3. The invite went to **pending**; the copy-link button worked. ✅
4. The balance displayed as expected. ✅

**Results table**

| Step | What you did | What should happen | What actually happened | Pass/Fail |
|---|---|---|---|---|
| 1 | Create a trip (name, destination, dates, currency) and submit | Trip opens directly and appears in "Your trips" | Trip opened directly and appeared in the list | ✅ Pass |
| 2 | Add an even-split expense while the only member | Expense saves, listed "Paid by \<organizer\>" | Saved and listed correctly | ✅ Pass |
| 3 | Invite a member by email and copy the join link | Invite shows pending; join link is copyable | Invite went to pending; copy-link worked | ✅ Pass |
| 4 | View the balance / summary | Balance reflects the recorded expense | Balance displayed as expected | ✅ Pass |

**Pass percentage:** 4 of 4 steps passed (100%).

**Status:** ✅ Pass
**Notes (UX, non-blocking):** returning to the dashboard shows the "Add a trip" form above the trip list (change-list #3); the Expenses page is visually cluttered (#18).

---

## TC-02 — Invited member joins, is split with, settles up, and is correctly restricted

| | |
|---|---|
| **Test case ID** | TC-02 |
| **Scenario** | A second person accepts an invite, sees the shared trip, is assigned a custom split, settles their balance, and is blocked from an organizer-only action. |
| **Related requirements** | Invite acceptance (ADR-0012), RLS/data visibility, Custom split (ADR-0009), Settle-up payments, Organizer-only decide (ADR-0007) |

**Pre-conditions**
1. TC-01 has run: a trip exists with a pending invite / join link.
2. The member has a **registered account with a different email**, signed in on a **separate browser/device**.
3. The organizer has recorded a **custom-split** expense that assigns the member a share of **$36.71**.

**Steps to follow**
1. As the member, open the **join link** (or accept the pending invite from the dashboard).
2. Open the trip and confirm you can see the **trip details** and the organizer's **existing expense**.
3. Open the **Expenses** tab and view your **balance** (what you owe).
4. In **"Record a payment you made"**, select the organizer, enter the owed amount, and click **Record**.
5. Go to the **Ideas** tab and attempt to **Decide** an idea.

**Expected results**
1. Accepting the invite **adds the member to the trip**; the member can see shared trip data (RLS permits members only).
2. The balance shows the member **owes the organizer** the share amount.
3. Recording the payment **settles the balance to zero**.
4. The member **cannot decide** an idea — the control is **not available** to non-organizers (enforced in the UI and the database).

**Actual results** — **PASS**
1. The member accepted and saw the shared trip, tabs, and the organizer's expense. ✅
2. The balance showed the **member owes the organizer $36.71** (settle-up suggestion correct). ✅
3. After recording the payment, the balance **settled to zero** ("settled up"). ✅
4. The member had **no Decide button**; the organizer-only rule held (UI hidden + database trigger). ✅

**Results table**

| Step | What you did | What should happen | What actually happened | Pass/Fail |
|---|---|---|---|---|
| 1 | Open the join link / accept the pending invite | Member is added and can see shared trip data | Accepted; saw the shared trip, tabs, and the organizer's expense | ✅ Pass |
| 2 | View your balance (what you owe) | Shows the member owes the organizer the $36.71 share | Showed member owes the organizer $36.71 | ✅ Pass |
| 3 | Record the payment you made to the organizer | Balance settles to zero | Settled to zero ("settled up") | ✅ Pass |
| 4 | Attempt to Decide an idea as a non-organizer | No Decide control is available (UI + database) | No Decide button; organizer-only rule held | ✅ Pass |

**Pass percentage:** 4 of 4 steps passed (100%).

**Status:** ✅ Pass
**Notes (UX, non-blocking):** no onboarding prompt to set display name / home currency on first join (#15); the "settled up" status is hard to notice (#19).

---

### Summary
Both scenarios **passed** — all core functionality works across the organizer and member roles, on desktop and phone. No functional defects were found. Observations gathered during testing are tracked separately in [docs/qa-change-list.md](../docs/qa-change-list.md) as UX improvements and backlog, not test failures.

**Overall pass percentage:** 2 of 2 scenarios passed (100%); 8 of 8 step checks passed.
