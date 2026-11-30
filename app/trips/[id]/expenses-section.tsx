"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import Paper from "@mui/material/Paper";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import Alert from "@mui/material/Alert";
import FormGroup from "@mui/material/FormGroup";
import FormControlLabel from "@mui/material/FormControlLabel";
import Checkbox from "@mui/material/Checkbox";
import MenuItem from "@mui/material/MenuItem";
import RadioGroup from "@mui/material/RadioGroup";
import Radio from "@mui/material/Radio";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import { computeItemizedShares, type SplitLine } from "@/utils/split";

type ItemLine = { label: string; amount: string; userIds: string[] };

export type Member = { user_id: string; name: string };

export type RecordedPayment = { from_name: string; to_name: string; amount_cents: number };

export type Expense = {
  id: string;
  description: string;
  amount_cents: number;
  currency: string;
  created_at: string;
  paid_by: string;
  payer_name: string;
  shared_with: string[]; // names
  split_mode: string;
  breakdown: { name: string; share_cents: number }[];
  entered_amount_cents?: number | null;
  entered_currency?: string | null;
  fx_rate_to_trip?: number | null;
  fx_rate_date?: string | null;
};

export type RemovedExpense = {
  id: string;
  description: string;
  amount_cents: number;
  currency: string;
  paid_by: string;
  payer_name: string;
  removed_at: string;
};

export type Balance = { user_id: string; name: string; net_cents: number };
export type Settlement = { from: string; to: string; amount_cents: number };

const CURRENCIES = [
  "USD",
  "EUR",
  "GBP",
  "JPY",
  "CAD",
  "AUD",
  "CHF",
  "MXN",
];

function money(cents: number) {
  return `$${(cents / 100).toFixed(2)}`;
}

function amountWithCurrency(cents: number, currency: string) {
  return `${currency} ${(cents / 100).toFixed(2)}`;
}

// Shows what was actually paid, plus the trip-currency value it converted to
// when the payer entered a foreign currency.
function expenseAmount(e: {
  amount_cents: number;
  currency: string;
  entered_amount_cents?: number | null;
  entered_currency?: string | null;
}) {
  if (
    e.entered_currency &&
    e.entered_amount_cents != null &&
    e.entered_currency !== e.currency
  ) {
    return `${amountWithCurrency(e.entered_amount_cents, e.entered_currency)} (≈ ${amountWithCurrency(e.amount_cents, e.currency)})`;
  }
  return amountWithCurrency(e.amount_cents, e.currency);
}

function addedOn(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export default function ExpensesSection({
  tripId,
  expenses,
  members,
  currentUserId,
  balances,
  settlements,
  recordedPayments,
  allSettled,
  tripCurrency,
  removedExpenses,
}: {
  tripId: string;
  expenses: Expense[];
  members: Member[];
  currentUserId: string;
  balances: Balance[];
  settlements: Settlement[];
  recordedPayments: RecordedPayment[];
  allSettled: boolean;
  tripCurrency: string;
  removedExpenses: RemovedExpense[];
}) {
  const router = useRouter();
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [payTo, setPayTo] = useState("");
  const [payAmount, setPayAmount] = useState("");
  // The expense whose breakdown dialog is open (click an expense to see it).
  const [detailExpense, setDetailExpense] = useState<(typeof expenses)[number] | null>(null);
  // The "record a payment" dialog, opened by tapping a settle-up suggestion.
  const [settleOpen, setSettleOpen] = useState(false);
  // Guards so a double-click can't record a payment twice or double-delete.
  const [paying, setPaying] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  async function recordPayment(e?: React.FormEvent) {
    e?.preventDefault();
    setError(null);
    const dollars = parseFloat(payAmount);
    if (isNaN(dollars) || dollars <= 0) return setError("Enter a valid payment amount.");
    if (!payTo) return setError("Choose who you paid.");
    setPaying(true);
    const supabase = createClient();
    const { error } = await supabase.from("settlements").insert({
      trip_id: tripId,
      from_user: currentUserId,
      to_user: payTo,
      amount_cents: Math.round(dollars * 100),
      currency: tripCurrency,
    });
    setPaying(false);
    if (error) return setError(error.message);
    setPayTo("");
    setPayAmount("");
    setSettleOpen(false);
    router.refresh();
  }
  // Who shares this expense — default everyone.
  const [shared, setShared] = useState<Set<string>>(
    new Set(members.map((m) => m.user_id)),
  );
  const [splitMode, setSplitMode] = useState<"even" | "custom" | "itemized">("even");
  // Currency the payer entered this expense in. Foreign currencies are supported
  // for the "even" split only (the common receipt case); custom / by-item entry
  // stays in the trip currency for now.
  const [expenseCurrency, setExpenseCurrency] = useState(tripCurrency);
  // Custom per-person amounts (dollar strings), keyed by user id.
  const [customAmounts, setCustomAmounts] = useState<Record<string, string>>({});
  // Itemized split: line items + tax/service/tip.
  const [itemLines, setItemLines] = useState<ItemLine[]>([
    { label: "", amount: "", userIds: [] },
  ]);
  const [taxStr, setTaxStr] = useState("");
  const [serviceStr, setServiceStr] = useState("");
  const [tipStr, setTipStr] = useState("");

  const toCents = (s: string) => {
    const v = parseFloat(s);
    return isNaN(v) ? 0 : Math.round(v * 100);
  };

  // Live preview of the itemized split (also used on save).
  const itemizedLines: SplitLine[] = itemLines
    .filter((l) => toCents(l.amount) > 0 && l.userIds.length > 0)
    .map((l) => ({ amount_cents: toCents(l.amount), user_ids: l.userIds }));
  const itemizedResult = computeItemizedShares(
    itemizedLines,
    toCents(taxStr),
    toCents(serviceStr),
    toCents(tipStr),
  );

  function updateLine(i: number, patch: Partial<ItemLine>) {
    setItemLines((prev) => prev.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  }
  function toggleLineUser(i: number, uid: string) {
    setItemLines((prev) =>
      prev.map((l, idx) => {
        if (idx !== i) return l;
        const has = l.userIds.includes(uid);
        return { ...l, userIds: has ? l.userIds.filter((x) => x !== uid) : [...l.userIds, uid] };
      }),
    );
  }
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const customSumCents = members.reduce((sum, m) => {
    const v = parseFloat(customAmounts[m.user_id] ?? "");
    return sum + (isNaN(v) ? 0 : Math.round(v * 100));
  }, 0);
  const targetCents = (() => {
    const d = parseFloat(amount);
    return isNaN(d) ? 0 : Math.round(d * 100);
  })();

  function toggle(uid: string) {
    setShared((prev) => {
      const next = new Set(prev);
      if (next.has(uid)) next.delete(uid);
      else next.add(uid);
      return next;
    });
  }

  async function removeExpense(id: string) {
    if (!window.confirm("Remove this expense? It's kept in history and can be restored.")) return;
    setError(null);
    setRemovingId(id);
    // Soft-delete: keep the row, mark when it was removed (never silently lost).
    const supabase = createClient();
    const { error } = await supabase.from("expenses").update({ deleted_at: new Date().toISOString() }).eq("id", id);
    setRemovingId(null);
    if (error) return setError(error.message);
    router.refresh();
  }

  async function restoreExpense(id: string) {
    setError(null);
    setRemovingId(id);
    const supabase = createClient();
    const { error } = await supabase.from("expenses").update({ deleted_at: null }).eq("id", id);
    setRemovingId(null);
    if (error) return setError(error.message);
    router.refresh();
  }

  async function addExpense(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (splitMode === "itemized") {
      if (itemizedLines.length === 0) {
        return setError("Add at least one item with an amount and at least one person.");
      }
      setLoading(true);
      const supabase = createClient();
      const { data: exp, error: expErr } = await supabase
        .from("expenses")
        .insert({
          trip_id: tripId,
          description,
          amount_cents: itemizedResult.total_cents,
          currency: tripCurrency,
          split_mode: "itemized",
          subtotal_cents: itemizedResult.subtotal_cents,
          tax_cents: toCents(taxStr),
          service_cents: toCents(serviceStr),
          tip_cents: toCents(tipStr),
        })
        .select("id")
        .single();
      if (expErr || !exp) {
        setLoading(false);
        return setError(expErr?.message ?? "Could not save expense.");
      }

      // Save each line and who had it.
      const validLines = itemLines.filter((l) => toCents(l.amount) > 0 && l.userIds.length > 0);
      for (const line of validLines) {
        const { data: ln, error: lnErr } = await supabase
          .from("expense_lines")
          .insert({ expense_id: exp.id, trip_id: tripId, label: line.label || "Item", amount_cents: toCents(line.amount) })
          .select("id")
          .single();
        if (lnErr || !ln) {
          setLoading(false);
          return setError(lnErr?.message ?? "Could not save a line item.");
        }
        const shareRows = line.userIds.map((uid) => ({ line_id: ln.id, user_id: uid, trip_id: tripId }));
        const { error: shErr } = await supabase.from("line_shares").insert(shareRows);
        if (shErr) {
          setLoading(false);
          return setError(shErr.message);
        }
      }

      // The per-person totals go into expense_splits (what balances read).
      const splitRows = Object.entries(itemizedResult.shares)
        .filter(([, c]) => c > 0)
        .map(([uid, c]) => ({ expense_id: exp.id, user_id: uid, trip_id: tripId, share_cents: c }));
      const { error: splitErr } = await supabase.from("expense_splits").insert(splitRows);
      setLoading(false);
      if (splitErr) return setError(splitErr.message);

      setDescription("");
      setItemLines([{ label: "", amount: "", userIds: [] }]);
      setTaxStr("");
      setServiceStr("");
      setTipStr("");
      setSplitMode("even");
      router.refresh();
      return;
    }

    const dollars = parseFloat(amount);
    if (isNaN(dollars) || dollars < 0) return setError("Enter a valid amount.");
    const enteredCents = Math.round(dollars * 100);

    // If the payer entered a foreign currency (even split only), convert the
    // total to the trip currency using a rate locked right now, and remember
    // what was actually paid so the number stays explainable later.
    let totalCents = enteredCents;
    let fxFields: {
      entered_amount_cents: number;
      entered_currency: string;
      fx_rate_to_trip: number;
      fx_rate_date: string;
    } | null = null;

    if (splitMode === "even" && expenseCurrency !== tripCurrency) {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/fx?from=${encodeURIComponent(expenseCurrency)}&to=${encodeURIComponent(tripCurrency)}`,
        );
        if (!res.ok) throw new Error("rate");
        const fx = (await res.json()) as { rate: number; rateDate: string };
        totalCents = Math.round(enteredCents * fx.rate);
        fxFields = {
          entered_amount_cents: enteredCents,
          entered_currency: expenseCurrency,
          fx_rate_to_trip: fx.rate,
          fx_rate_date: fx.rateDate,
        };
      } catch {
        setLoading(false);
        return setError(
          `Couldn't get today's ${expenseCurrency}→${tripCurrency} rate. Try again, or enter the amount in ${tripCurrency}.`,
        );
      }
    }

    // Build the per-person shares depending on the chosen split method.
    let rows: { user_id: string; share_cents: number }[];

    if (splitMode === "even") {
      const sharers = [...shared];
      if (sharers.length === 0) return setError("Pick at least one person to split with.");
      // Split evenly, giving leftover cents to the first few so it adds up exactly.
      const base = Math.floor(totalCents / sharers.length);
      let remainder = totalCents - base * sharers.length;
      rows = sharers.map((uid) => {
        let share = base;
        if (remainder > 0) {
          share += 1;
          remainder -= 1;
        }
        return { user_id: uid, share_cents: share };
      });
    } else {
      // Custom amounts (trip currency): each person's exact share must add up.
      if (customSumCents !== totalCents) {
        return setError(
          `Custom amounts add up to ${money(customSumCents)}, but the total is ${money(
            totalCents,
          )}. Please make them match.`,
        );
      }
      rows = members
        .map((m) => {
          const v = parseFloat(customAmounts[m.user_id] ?? "");
          return { user_id: m.user_id, share_cents: isNaN(v) ? 0 : Math.round(v * 100) };
        })
        .filter((r) => r.share_cents > 0);
      if (rows.length === 0) return setError("Enter at least one person's amount.");
    }

    setLoading(true);
    const supabase = createClient();

    const { data: exp, error: expErr } = await supabase
      .from("expenses")
      .insert({
        trip_id: tripId,
        description,
        amount_cents: totalCents,
        split_mode: splitMode,
        currency: tripCurrency,
        ...(fxFields ?? {}),
      })
      .select("id")
      .single();

    if (expErr || !exp) {
      setLoading(false);
      return setError(expErr?.message ?? "Could not save expense.");
    }

    const splitRows = rows.map((r) => ({
      expense_id: exp.id,
      user_id: r.user_id,
      trip_id: tripId,
      share_cents: r.share_cents,
    }));

    const { error: splitErr } = await supabase.from("expense_splits").insert(splitRows);
    setLoading(false);
    if (splitErr) return setError(splitErr.message);

    setDescription("");
    setAmount("");
    setExpenseCurrency(tripCurrency);
    setShared(new Set(members.map((m) => m.user_id)));
    setCustomAmounts({});
    setSplitMode("even");
    router.refresh();
  }

  const total = expenses.reduce((s, e) => s + e.amount_cents, 0);

  return (
    <Paper variant="outlined" sx={{ p: 3 }}>
      <Typography variant="h6" sx={{ mb: 2 }}>
        Expenses
      </Typography>

      {expenses.length === 0 ? (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          No expenses yet. Add one and choose who shares it.
        </Typography>
      ) : (
        <>
          <Stack spacing={1}>
            {expenses.map((e) => (
              <Box key={e.id}>
                <Stack direction="row" sx={{ alignItems: "flex-start", gap: 1 }}>
                  <Box
                    role="button"
                    tabIndex={0}
                    aria-label={`${e.description}, ${expenseAmount(e)}. View breakdown.`}
                    onClick={() => setDetailExpense(e)}
                    onKeyDown={(ev) => {
                      if (ev.key === "Enter" || ev.key === " ") {
                        ev.preventDefault();
                        setDetailExpense(e);
                      }
                    }}
                    sx={{
                      flexGrow: 1,
                      cursor: "pointer",
                      borderRadius: 1,
                      p: 0.5,
                      "&:hover": { bgcolor: "action.hover" },
                      "&:focus-visible": {
                        outline: "2px solid",
                        outlineColor: "primary.main",
                        outlineOffset: 2,
                      },
                    }}
                  >
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {e.description} — {expenseAmount(e)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                      {(e.shared_with.length > 0
                        ? `Paid by ${e.payer_name} · split with ${e.shared_with.join(", ")}`
                        : `Paid by ${e.payer_name}`) + ` · added ${addedOn(e.created_at)}`}
                    </Typography>
                    <Typography
                      variant="caption"
                      color="primary"
                      sx={{ display: "block" }}
                      aria-hidden="true"
                    >
                      View breakdown ›
                    </Typography>
                  </Box>
                  {e.paid_by === currentUserId && (
                    <Button
                      size="small"
                      color="error"
                      onClick={() => removeExpense(e.id)}
                      disabled={removingId === e.id}
                    >
                      {removingId === e.id ? "Removing…" : "Delete"}
                    </Button>
                  )}
                </Stack>
                <Divider sx={{ mt: 1 }} />
              </Box>
            ))}
          </Stack>
          <Typography variant="subtitle2" sx={{ mt: 2 }}>
            Total spent: {amountWithCurrency(total, tripCurrency)}
          </Typography>

          <Divider sx={{ my: 2 }} />
          <Box
            sx={{
              p: 2,
              mb: 2,
              borderRadius: 2,
              border: 1,
              borderColor: "primary.light",
              bgcolor: "action.hover",
            }}
          >
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
              Balance summary
            </Typography>
            {allSettled && (
              <Alert severity="success" sx={{ mb: 2 }}>
                All settled up — nobody owes anything. 🎉
              </Alert>
            )}
            <Stack spacing={0.5} sx={{ mb: 2 }}>
              {balances.map((b) => {
                const label =
                  b.net_cents > 0
                    ? `is owed ${money(b.net_cents)}`
                    : b.net_cents < 0
                      ? `owes ${money(-b.net_cents)}`
                      : "is settled up";
                return (
                  <Typography key={b.user_id} variant="body2">
                    {b.name}
                    {b.user_id === currentUserId ? " (you)" : ""} {label}
                  </Typography>
                );
              })}
            </Stack>

            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Settle up (fewest payments)
            </Typography>
            {settlements.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                Everyone&apos;s even. 🎉
              </Typography>
            ) : (
              <Stack spacing={0.5} sx={{ alignItems: "flex-start" }}>
                {settlements.map((s, i) => {
                  const myName = members.find((m) => m.user_id === currentUserId)?.name;
                  const toMember = members.find((m) => m.name === s.to);
                  if (s.from === myName && toMember) {
                    return (
                      <Button
                        key={i}
                        size="small"
                        variant="outlined"
                        sx={{ textTransform: "none" }}
                        onClick={() => {
                          setPayTo(toMember.user_id);
                          setPayAmount((s.amount_cents / 100).toFixed(2));
                          setError(null);
                          setSettleOpen(true);
                        }}
                      >
                        Record: you paid {s.to} {money(s.amount_cents)}
                      </Button>
                    );
                  }
                  return (
                    <Typography key={i} variant="body2">
                      <strong>{s.from}</strong> pays <strong>{s.to}</strong> {money(s.amount_cents)}
                    </Typography>
                  );
                })}
              </Stack>
            )}
          </Box>


          {recordedPayments.length > 0 && (
            <>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>
                Payments recorded
              </Typography>
              <Stack spacing={0.5} sx={{ mb: 2 }}>
                {recordedPayments.map((p, i) => (
                  <Typography key={i} variant="body2" color="text.secondary">
                    {p.from_name} paid {p.to_name} {money(p.amount_cents)}
                  </Typography>
                ))}
              </Stack>
            </>
          )}
        </>
      )}

      {removedExpenses.length > 0 && (
        <Box sx={{ mt: 2 }}>
          <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 0.5 }}>
            Removed costs (kept for the record)
          </Typography>
          <Stack spacing={0.5}>
            {removedExpenses.map((e) => (
              <Stack key={e.id} direction="row" sx={{ alignItems: "center", gap: 1 }}>
                <Chip label="Removed" size="small" variant="outlined" />
                <Typography variant="body2" color="text.secondary" sx={{ flexGrow: 1 }}>
                  {e.description} — {expenseAmount(e)} · paid by{" "}
                  {e.payer_name} · removed {addedOn(e.removed_at)}
                </Typography>
                {e.paid_by === currentUserId && (
                  <Button
                    size="small"
                    onClick={() => restoreExpense(e.id)}
                    disabled={removingId === e.id}
                  >
                    {removingId === e.id ? "Restoring…" : "Restore"}
                  </Button>
                )}
              </Stack>
            ))}
          </Stack>
        </Box>
      )}

      <Divider sx={{ my: 2 }} />
      <Typography variant="subtitle2" sx={{ mb: 1 }}>
        Add an expense
      </Typography>
      <Box component="form" onSubmit={addExpense}>
        <Stack spacing={2}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField
            label="What was it for?"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
            fullWidth
            size="small"
            placeholder="Dinner at the ramen place"
          />
          {splitMode !== "itemized" && (
            <>
              <Stack direction="row" spacing={1} sx={{ alignItems: "flex-start" }}>
                <TextField
                  label={`Amount (${splitMode === "even" ? expenseCurrency : tripCurrency})`}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                  size="small"
                  placeholder="48.50"
                  inputMode="decimal"
                  fullWidth
                />
                {splitMode === "even" && (
                  <TextField
                    label="Currency"
                    select
                    size="small"
                    value={expenseCurrency}
                    onChange={(e) => setExpenseCurrency(e.target.value)}
                    sx={{ minWidth: 110 }}
                  >
                    {Array.from(new Set([tripCurrency, ...CURRENCIES])).map((c) => (
                      <MenuItem key={c} value={c}>
                        {c}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              </Stack>
              {splitMode === "even" && expenseCurrency !== tripCurrency && (
                <Typography variant="caption" color="text.secondary">
                  Paid in {expenseCurrency}. We&apos;ll convert to {tripCurrency} at
                  today&apos;s rate and split that — everyone still settles up in{" "}
                  {tripCurrency}.
                </Typography>
              )}
            </>
          )}
          <Box>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
              How to split:
            </Typography>
            <RadioGroup
              row
              value={splitMode}
              onChange={(e) => {
                const mode = e.target.value as "even" | "custom" | "itemized";
                setSplitMode(mode);
                // Foreign currency is only for even splits; reset otherwise.
                if (mode !== "even") setExpenseCurrency(tripCurrency);
              }}
            >
              <FormControlLabel value="even" control={<Radio size="small" />} label="Evenly" />
              <FormControlLabel value="custom" control={<Radio size="small" />} label="Custom amounts" />
              <FormControlLabel value="itemized" control={<Radio size="small" />} label="By item" />
            </RadioGroup>

            {splitMode === "even" && (
              <>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                  Split with:
                </Typography>
                <FormGroup>
                  {members.map((m) => (
                    <FormControlLabel
                      key={m.user_id}
                      control={
                        <Checkbox
                          checked={shared.has(m.user_id)}
                          onChange={() => toggle(m.user_id)}
                          size="small"
                        />
                      }
                      label={m.user_id === currentUserId ? `${m.name} (you)` : m.name}
                    />
                  ))}
                </FormGroup>
              </>
            )}
            {splitMode === "custom" && (
              <Stack spacing={1}>
                {members.map((m) => (
                  <Stack
                    key={m.user_id}
                    direction="row"
                    sx={{ alignItems: "center", gap: 1 }}
                  >
                    <Typography variant="body2" sx={{ flexGrow: 1 }}>
                      {m.user_id === currentUserId ? `${m.name} (you)` : m.name}
                    </Typography>
                    <TextField
                      value={customAmounts[m.user_id] ?? ""}
                      onChange={(e) =>
                        setCustomAmounts((prev) => ({ ...prev, [m.user_id]: e.target.value }))
                      }
                      size="small"
                      placeholder="0.00"
                      inputMode="decimal"
                      sx={{ width: 110 }}
                    />
                  </Stack>
                ))}
                <Typography
                  variant="caption"
                  color={customSumCents === targetCents && targetCents > 0 ? "success.main" : "text.secondary"}
                >
                  Entered {money(customSumCents)} of {money(targetCents)}
                  {targetCents > 0 && customSumCents !== targetCents
                    ? ` · ${money(Math.abs(targetCents - customSumCents))} ${
                        customSumCents > targetCents ? "over" : "left"
                      }`
                    : ""}
                </Typography>
                {targetCents > 0 && customSumCents < targetCents && (
                  <Box
                    sx={{
                      mt: 0.5,
                      p: 1.5,
                      borderRadius: 1,
                      bgcolor: "action.hover",
                      border: 1,
                      borderColor: "primary.light",
                    }}
                  >
                    <Typography variant="body2" sx={{ mb: 1, fontWeight: 600 }}>
                      {money(targetCents - customSumCents)} left — put it on someone:
                    </Typography>
                    <Stack direction="row" sx={{ flexWrap: "wrap", gap: 1 }}>
                      {members.map((m) => (
                        <Button
                          key={m.user_id}
                          size="small"
                          variant="outlined"
                          onClick={() => {
                            const remainder = targetCents - customSumCents;
                            const currentCents = Math.round(
                              (parseFloat(customAmounts[m.user_id] ?? "") || 0) * 100,
                            );
                            setCustomAmounts((prev) => ({
                              ...prev,
                              [m.user_id]: ((currentCents + remainder) / 100).toFixed(2),
                            }));
                          }}
                        >
                          + {money(targetCents - customSumCents)} to{" "}
                          {m.user_id === currentUserId ? "you" : m.name}
                        </Button>
                      ))}
                    </Stack>
                  </Box>
                )}
              </Stack>
            )}
            {splitMode === "itemized" && (
              <Stack spacing={1.5}>
                <Typography variant="body2" color="text.secondary">
                  Add each item and tick who had it.
                </Typography>
                {itemLines.map((line, i) => (
                  <Box
                    key={i}
                    sx={{ p: 1, border: "1px solid", borderColor: "divider", borderRadius: 1 }}
                  >
                    <Stack direction="row" spacing={1} sx={{ mb: 0.5 }}>
                      <TextField
                        label="Item"
                        value={line.label}
                        onChange={(e) => updateLine(i, { label: e.target.value })}
                        size="small"
                        fullWidth
                        placeholder="Pizza"
                      />
                      <TextField
                        label={tripCurrency}
                        value={line.amount}
                        onChange={(e) => updateLine(i, { amount: e.target.value })}
                        size="small"
                        sx={{ width: 100 }}
                        placeholder="12.00"
                        inputMode="decimal"
                      />
                      {itemLines.length > 1 && (
                        <Button
                          size="small"
                          color="error"
                          aria-label={`Remove item ${i + 1}`}
                          onClick={() =>
                            setItemLines((prev) => prev.filter((_, idx) => idx !== i))
                          }
                        >
                          ✕
                        </Button>
                      )}
                    </Stack>
                    <Stack direction="row" sx={{ flexWrap: "wrap" }}>
                      {members.map((m) => (
                        <FormControlLabel
                          key={m.user_id}
                          control={
                            <Checkbox
                              size="small"
                              checked={line.userIds.includes(m.user_id)}
                              onChange={() => toggleLineUser(i, m.user_id)}
                            />
                          }
                          label={m.user_id === currentUserId ? `${m.name} (you)` : m.name}
                        />
                      ))}
                    </Stack>
                  </Box>
                ))}
                <Button
                  size="small"
                  onClick={() =>
                    setItemLines((prev) => [...prev, { label: "", amount: "", userIds: [] }])
                  }
                  sx={{ alignSelf: "flex-start" }}
                >
                  + Add item
                </Button>

                <Stack direction="row" spacing={1}>
                  <TextField
                    label={`Tax (${tripCurrency})`}
                    value={taxStr}
                    onChange={(e) => setTaxStr(e.target.value)}
                    size="small"
                    placeholder="0.00"
                    inputMode="decimal"
                  />
                  <TextField
                    label="Service"
                    value={serviceStr}
                    onChange={(e) => setServiceStr(e.target.value)}
                    size="small"
                    placeholder="0.00"
                    inputMode="decimal"
                  />
                  <TextField
                    label="Tip"
                    value={tipStr}
                    onChange={(e) => setTipStr(e.target.value)}
                    size="small"
                    placeholder="0.00"
                    inputMode="decimal"
                  />
                </Stack>

                <Box sx={{ p: 1, bgcolor: "action.hover", borderRadius: 1 }}>
                  <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
                    Each person pays (total {amountWithCurrency(itemizedResult.total_cents, tripCurrency)}):
                  </Typography>
                  {members.map((m) => {
                    const c = itemizedResult.shares[m.user_id] ?? 0;
                    if (c === 0) return null;
                    return (
                      <Typography key={m.user_id} variant="body2">
                        {m.user_id === currentUserId ? `${m.name} (you)` : m.name}:{" "}
                        {amountWithCurrency(c, tripCurrency)}
                      </Typography>
                    );
                  })}
                  {itemizedResult.total_cents === 0 && (
                    <Typography variant="body2" color="text.secondary">
                      Add items and tick who had them to see the split.
                    </Typography>
                  )}
                </Box>
              </Stack>
            )}
          </Box>
          <Button type="submit" variant="contained" disabled={loading} sx={{ alignSelf: "flex-start" }}>
            {loading ? "Adding…" : "Add expense"}
          </Button>
        </Stack>
      </Box>

      {/* Click an expense → see its breakdown */}
      <Dialog
        open={detailExpense !== null}
        onClose={() => setDetailExpense(null)}
        fullWidth
        maxWidth="xs"
      >
        {detailExpense && (
          <>
            <DialogTitle>
              {detailExpense.description} — {expenseAmount(detailExpense)}
            </DialogTitle>
            <DialogContent>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                Paid by {detailExpense.payer_name}
              </Typography>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ display: "block", mb: 1.5 }}
              >
                {detailExpense.split_mode === "custom"
                  ? "Split by custom amounts."
                  : detailExpense.split_mode === "itemized"
                    ? "Split by item, with tax, service and tip shared in proportion."
                    : "Split evenly."}
              </Typography>
              <Stack spacing={0.75}>
                {detailExpense.breakdown.map((b, i) => (
                  <Stack key={i} direction="row" sx={{ justifyContent: "space-between" }}>
                    <Typography variant="body2">{b.name}</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {amountWithCurrency(b.share_cents, detailExpense.currency)}
                    </Typography>
                  </Stack>
                ))}
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setDetailExpense(null)}>Close</Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* Tap a settle-up suggestion → record the payment */}
      <Dialog
        open={settleOpen}
        onClose={() => !paying && setSettleOpen(false)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>Record a payment</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            You paid {members.find((m) => m.user_id === payTo)?.name ?? "them"}. Adjust
            the amount if you only paid part of it.
          </Typography>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          <TextField
            label={`Amount (${tripCurrency})`}
            value={payAmount}
            onChange={(e) => setPayAmount(e.target.value)}
            size="small"
            fullWidth
            inputMode="decimal"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSettleOpen(false)} disabled={paying}>
            Cancel
          </Button>
          <Button variant="contained" onClick={() => recordPayment()} disabled={paying}>
            {paying ? "Recording…" : "Record"}
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
}
