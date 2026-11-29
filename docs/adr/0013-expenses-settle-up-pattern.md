# ADR-0013: Settle up from the balance, and open an expense's breakdown in a dialog

## Date and status
November 28, 2026. Accepted.

## Context
Manual QA of the Expenses tab surfaced two problems. The page always showed a
"Record a payment" form at the bottom — confusing (an empty, broken-looking
dropdown when you're the only member) and disconnected from any context. And
each expense had an inline "how this was split" toggle that cluttered the list.

Two questions came out of it:
1. **Where should settling up live** — attached to a single expense, or to the
   balance between two people?
2. **How should an expense's breakdown be shown** — inline, or on demand?

This matters because a settle-up payment, in the data, is a **person-to-person**
record (the `settlements` table: `from_user`, `to_user`, `amount`). It clears
the **net balance** between two people across *all* their shared expenses — it
is not tied to one expense.

## Options
- **Record a payment inside each expense's dialog** (the first idea):
  - Good: contextual — the settle-up sits right where you see the cost.
  - Bad: a payment settles the net balance across *all* expenses, not one. Put
    on a single expense, it implies "I'm settling just this expense," which is
    misleading and doesn't match the data. Non-standard versus the apps people
    already know.
- **Settle up from the Balance summary; expenses open a read-only breakdown
  dialog** (chosen):
  - Good: matches the established splitting apps (Splitwise, Tricount); the
    payment is tied to the person/balance it actually clears; the expense dialog
    stays a clean, read-only detail view.
  - Bad: settling up is one step removed from the expense row (but it's where
    users expect it, next to "X pays Y").
- **Keep the always-visible standalone form**:
  - Good: nothing to build.
  - Bad: clutters the page; confusing empty state when solo; not contextual.

## Decision
Adopt the standard splitting-app pattern:

- **Click an expense → a dialog** shows its breakdown (paid by, split method,
  and each person's share). The inline toggle is removed.
- **Settle up from the Balance summary.** Each "fewest-payments" suggestion
  ("you pay *X* *\$Y*") is a button that opens a **pre-filled** "Record a
  payment" dialog, so recording a settle-up is one tap tied to the exact
  person and amount.
- **Remove the always-visible standalone record-payment form.**

Related, from the same QA pass: **"Delete trip" moved out of the Members tab
into an owner-only "Settings" tab** (the conventional Settings → Danger Zone
home). The red styling and confirmation dialog are unchanged.

## Consequences
- Easier: the Expenses page is far less cluttered; recording a payment is one
  tap from a suggestion that already names who and how much; the breakdown is
  there on demand without crowding the list.
- Correct by design: a recorded payment clears the **net** balance between two
  people, which is what the `settlements` data already represents.
- Harder / next:
  - The tappable settle-up button only appears for the person who **owes** (the
    `from` of the suggestion), because `recordPayment` always files the current
    user as the payer. Letting the person who is **owed** record a received
    payment is a later enhancement.
  - The breakdown dialog is **read-only**; there is still no "edit expense"
    (you delete and re-add). An edit flow could reuse this dialog later.
