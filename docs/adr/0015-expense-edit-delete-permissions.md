# ADR-0015: Only the payer can edit or delete an expense

## Date and status
2026-11-29. Accepted. Implements the deferred "tighten expense permissions" item.

## Context
Expenses are shared financial truth — a trip's balances are computed from them.
Until now, **any trip member could edit or delete ANY expense**: the UI showed a
Delete button to everyone, and the database `"Update expenses"` / `"Delete
expenses"` row-level-security policies allowed anyone who passed
`can_access_trip` (owner **or** member). That means a member who *owes* money on
an expense could make it disappear, and anyone could alter what someone else
recorded. Delete is a soft-delete (the row is kept with a `deleted_at` timestamp
and can be restored), which limits the damage, but the permission is still far
too broad for money data.

## Options
- Leave it open (any member can edit/delete any expense):
  - Good: simplest; nothing to build.
  - Bad: a debtor can erase a debt; expenses are not trustworthy.
- Payer-only (only the person who paid can edit/delete their expense), no
  organizer override:
  - Good: an expense can only be changed by the person who owns it; matches how
    people reason about "my receipt"; one simple, predictable rule.
  - Bad: if a payer leaves the trip, nobody can clean up their stray expense
    (mitigated — soft-delete keeps history; an organizer override can be added
    later if it is ever actually needed).
- Payer-or-organizer:
  - Good: the organizer can tidy up.
  - Bad: the organizer could silently change members' money — more power than
    money actions should carry. The organizer's authority belongs on trip
    decisions (ADR-0007 decide), not on other people's expenses.

## Decision
Only the person who **paid** an expense may edit or delete it. This applies to
members **and** the organizer alike — for expenses specifically, there is no
organizer override. Enforced in two layers (the same belt-and-suspenders pattern
as ADR-0007's organizer-only decide):

1. **UI** (`app/trips/[id]/expenses-section.tsx`): the Delete and Restore buttons
   render only when `expense.paid_by === currentUserId`.
2. **Database** (`supabase/migrations/20261129000000_expense_owner_permissions.sql`):
   the expenses `UPDATE` and `DELETE` policies require `paid_by = auth.uid()`.
   Because soft-delete and restore are `UPDATE`s, this single rule covers delete,
   restore, and any future "edit the amount" feature.

Viewing and adding expenses are unchanged — any trip member can still do both.
Settlements, splits, ideas, and other tables are out of scope for this decision.

## Consequences
- Easier: expenses are trustworthy — only their owner can change or remove them;
  a member can no longer erase a cost they owe.
- Harder / to watch: there is no built-in way for an organizer to remove another
  person's stray expense; if that becomes a real need, add a narrow organizer
  override in a follow-up ADR. The in-app "edit an expense" feature does not yet
  exist; when it is built it will automatically inherit this payer-only rule via
  the `UPDATE` policy.
- Deployment: the UI change ships with the next Vercel deploy, but the database
  rule only takes effect once this migration is applied to the live Supabase
  project (the UI hides the buttons immediately; the RLS policy is what actually
  enforces it against anyone who bypasses the UI).
