-- =========================================================
-- Expense edit/delete permissions (ADR-0015)
-- Only the person who PAID an expense may change or remove it.
-- Everyone on the trip can still VIEW and ADD expenses.
--
-- Delete and Restore are both soft-delete UPDATEs (they set or
-- clear deleted_at), so restricting UPDATE to the payer covers
-- delete, restore, and any future "edit the amount" feature.
-- The hard DELETE policy is tightened to match, for defense in
-- depth. Replaces the over-permissive policies from
-- 20261115000000_mvp_features.sql (which allowed any trip member).
-- =========================================================

drop policy if exists "Update expenses" on public.expenses;
create policy "Update own expenses"
  on public.expenses for update
  using (paid_by = auth.uid())
  with check (paid_by = auth.uid());

drop policy if exists "Delete expenses" on public.expenses;
create policy "Delete own expenses"
  on public.expenses for delete
  using (paid_by = auth.uid());
