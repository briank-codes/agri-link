"use client";

import { useEffect, useState } from "react";
import { Alert } from "@/components/alert";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { EmptyState } from "@/components/empty-state";
import { Pagination } from "@/components/pagination";
import { RequireRole } from "@/components/require-role";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, ApiError } from "@/lib/api";
import { kes } from "@/lib/format";
import type { Expense, ExpenseCategory, ExpenseSummary, Paginated } from "@/lib/types";

const CATEGORIES: ExpenseCategory[] = [
  "SEED",
  "FERTILIZER",
  "PESTICIDE",
  "LABOR",
  "TRANSPORT",
  "EQUIPMENT",
  "WATER",
  "OTHER",
];

const fieldClass =
  "w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-green-700 focus:outline-none";

type ExpensePage = Paginated<Expense> & { totalAmount: string };

const label = (c: string) => c.charAt(0) + c.slice(1).toLowerCase();
const today = () => new Date().toISOString().slice(0, 10);

function apiMessages(error: unknown): string[] {
  if (error instanceof ApiError) return error.messages;
  return [error instanceof Error ? error.message : "Something went wrong. Please try again."];
}

/* ───────────── Add / edit dialog ───────────── */

function ExpenseDialog({
  expense,
  onClose,
  onSaved,
}: {
  expense: Expense | null; // null = add
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [category, setCategory] = useState<ExpenseCategory>(expense?.category ?? "SEED");
  const [amount, setAmount] = useState(expense ? String(Number(expense.amount)) : "");
  const [season, setSeason] = useState(expense?.season ?? "");
  const [description, setDescription] = useState(expense?.description ?? "");
  const [date, setDate] = useState(expense ? expense.incurredAt.slice(0, 10) : today());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string[] | null>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !busy) onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  async function submit() {
    if (busy) return;
    const problems: string[] = [];
    const amt = Number(amount);
    if (!/^\d+(\.\d{1,2})?$/.test(amount) || !(amt > 0)) {
      problems.push("Enter an amount greater than 0 (up to 2 decimal places).");
    }
    if (season.trim().length < 3 || season.trim().length > 40) {
      problems.push("Season must be 3 to 40 characters, for example 2026-long-rains.");
    }
    if (description.length > 200) problems.push("Description can be at most 200 characters.");
    if (problems.length) {
      setError(problems);
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const body = {
        category,
        amount: amt,
        season: season.trim(),
        description: expense ? description.trim() : description.trim() || undefined,
        incurredAt: date || undefined,
      };
      await api(expense ? `/expenses/${expense.id}` : "/expenses", {
        method: expense ? "PUT" : "POST",
        body,
      });
      onSaved(expense ? "Expense updated." : "Expense added.");
    } catch (e: unknown) {
      setError(apiMessages(e));
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4"
      onMouseDown={() => !busy && onClose()}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="expense-dialog-title"
        className="w-full max-w-md space-y-4 rounded-lg bg-white p-5 shadow-xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div>
          <h2 id="expense-dialog-title" className="text-lg font-semibold text-gray-900">
            {expense ? "Edit expense" : "Add expense"}
          </h2>
          <p className="mt-1 text-xs text-gray-500">
            Don&apos;t record purchases you made through Agri-Connect. They are counted in your profit automatically.
          </p>
        </div>

        {error && <Alert variant="error" messages={error} />}

        <div className="space-y-1">
          <label htmlFor="expense-category" className="block text-sm font-medium text-gray-700">
            Category
          </label>
          <select
            id="expense-category"
            value={category}
            onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
            className={fieldClass}
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {label(c)}
              </option>
            ))}
          </select>
        </div>

        <Input
          label="Amount (KES)"
          name="amount"
          type="number"
          inputMode="decimal"
          min={0}
          step="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <Input
          label="Season"
          name="season"
          value={season}
          onChange={(e) => setSeason(e.target.value)}
          hint="For example 2026-long-rains. Use the same text each time so expenses group together."
        />
        <Input label="Date" name="incurredAt" type="date" value={date} onChange={(e) => setDate(e.target.value)} />

        <div className="space-y-1">
          <label htmlFor="expense-description" className="block text-sm font-medium text-gray-700">
            Description (optional)
          </label>
          <textarea
            id="expense-description"
            rows={2}
            maxLength={200}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={fieldClass}
          />
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="ghost" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button loading={busy} onClick={submit}>
            {expense ? "Save changes" : "Add expense"}
          </Button>
        </div>
      </section>
    </div>
  );
}

/* ───────────── Page ───────────── */

function ExpensesContent() {
  // Profit card (date range)
  const [range, setRange] = useState({ from: "", to: "" });
  const [summary, setSummary] = useState<ExpenseSummary | null>(null);
  const [summaryError, setSummaryError] = useState<string[] | null>(null);

  // List (season + category)
  const [draftSeason, setDraftSeason] = useState("");
  const [season, setSeason] = useState("");
  const [category, setCategory] = useState<"" | ExpenseCategory>("");
  const [page, setPage] = useState(1);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [meta, setMeta] = useState<Paginated<Expense>["meta"] | null>(null);
  const [totalAmount, setTotalAmount] = useState("0");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string[] | null>(null);

  const [reload, setReload] = useState(0);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<Expense | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ variant: "error" | "success"; messages: string[] } | null>(null);

  // Debounce the season text box, then go back to page 1
  useEffect(() => {
    const timer = setTimeout(() => {
      setSeason(draftSeason.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [draftSeason]);

  // Summary
  useEffect(() => {
    let active = true;
    setSummaryError(null);
    const query: Record<string, string> = {};
    if (range.from) query.from = range.from;
    if (range.to) query.to = range.to;
    api<ExpenseSummary>("/expenses/summary", { query })
      .then((res) => {
        if (active) setSummary(res);
      })
      .catch((e: unknown) => {
        if (active) setSummaryError(apiMessages(e));
      });
    return () => {
      active = false;
    };
  }, [range, reload]);

  // List
  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);
    const query: Record<string, string | number> = { page, limit: 10 };
    if (season) query.season = season;
    if (category) query.category = category;
    api<ExpensePage>("/expenses", { query })
      .then((res) => {
        if (!active) return;
        if (res.data.length === 0 && page > 1) {
          setPage(page - 1);
          return;
        }
        setExpenses(res.data);
        setMeta(res.meta);
        setTotalAmount(res.totalAmount);
      })
      .catch((e: unknown) => {
        if (active) setLoadError(apiMessages(e));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, season, category, reload]);

  async function confirmDelete() {
    if (!deleting) return;
    setBusy(true);
    setNotice(null);
    try {
      await api(`/expenses/${deleting.id}`, { method: "DELETE" });
      setNotice({ variant: "success", messages: ["Expense deleted."] });
      setReload((n) => n + 1);
    } catch (e) {
      setNotice({ variant: "error", messages: apiMessages(e) });
    } finally {
      setBusy(false);
      setDeleting(null);
    }
  }

  function saved(message: string) {
    setAdding(false);
    setEditing(null);
    setNotice({ variant: "success", messages: [message] });
    setReload((n) => n + 1);
  }

  const hasListFilters = season !== "" || category !== "" || draftSeason !== "";
  const profitColor =
    summary?.status === "PROFIT" ? "text-green-800" : summary?.status === "LOSS" ? "text-red-700" : "text-gray-800";

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-green-800">Expenses and profit</h1>
          <p className="mt-1 text-sm text-gray-600">Track what you spend on the farm and see if you are making a profit.</p>
        </div>
        <Button
          onClick={() => {
            setNotice(null);
            setAdding(true);
          }}
        >
          Add expense
        </Button>
      </div>

      {notice && <Alert variant={notice.variant} messages={notice.messages} />}

      {/* Profit card */}
      <div className="space-y-4 rounded-lg border border-gray-200 bg-white p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-40">
            <Input
              label="From"
              name="from"
              type="date"
              value={range.from}
              onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))}
            />
          </div>
          <div className="w-40">
            <Input
              label="To"
              name="to"
              type="date"
              value={range.to}
              onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))}
            />
          </div>
          {(range.from || range.to) && (
            <Button variant="ghost" onClick={() => setRange({ from: "", to: "" })}>
              All time
            </Button>
          )}
        </div>

        {summaryError && <Alert variant="error" messages={summaryError} />}

        {summary && (
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-md bg-gray-50 p-3">
                <p className="text-xs text-gray-500">Revenue ({summary.deliveredOrders} delivered)</p>
                <p className="text-lg font-bold text-gray-900">{kes(summary.totalRevenue)}</p>
              </div>
              <div className="rounded-md bg-gray-50 p-3">
                <p className="text-xs text-gray-500">Expenses</p>
                <p className="text-lg font-bold text-gray-900">{kes(summary.totalExpenses)}</p>
              </div>
              <div className="rounded-md bg-gray-50 p-3">
                <p className="text-xs text-gray-500">Agrovet purchases</p>
                <p className="text-lg font-bold text-gray-900">{kes(summary.agrovetSpend)}</p>
              </div>
              <div className="rounded-md bg-gray-50 p-3">
                <p className="text-xs text-gray-500">
                  {summary.status === "LOSS" ? "Loss" : summary.status === "PROFIT" ? "Profit" : "Break even"}
                  {summary.profitMarginPercent !== null && ` (${summary.profitMarginPercent}% margin)`}
                </p>
                <p className={`text-lg font-bold ${profitColor}`}>{kes(summary.profit)}</p>
              </div>
            </div>
            <p className="text-xs text-gray-500">
              Revenue counts only orders marked delivered. Profit = revenue minus expenses minus agrovet purchases.
            </p>

            {summary.expensesByCategory.length > 0 && (
              <ul className="flex flex-wrap gap-2">
                {summary.expensesByCategory.map((c) => (
                  <li key={c.category} className="rounded-full bg-green-50 px-3 py-1 text-xs text-green-800">
                    {label(c.category)}: {kes(c.total)}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>

      {/* List filters */}
      <div className="grid gap-3 rounded-lg border border-gray-200 bg-white p-4 sm:grid-cols-3">
        <input
          type="search"
          placeholder="Filter by season, e.g. 2026-long-rains"
          aria-label="Filter by season"
          value={draftSeason}
          onChange={(e) => setDraftSeason(e.target.value)}
          className={fieldClass}
        />
        <select
          aria-label="Filter by category"
          value={category}
          onChange={(e) => {
            setCategory(e.target.value as "" | ExpenseCategory);
            setPage(1);
          }}
          className={fieldClass}
        >
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {label(c)}
            </option>
          ))}
        </select>
        {hasListFilters && (
          <Button
            variant="ghost"
            onClick={() => {
              setDraftSeason("");
              setSeason("");
              setCategory("");
              setPage(1);
            }}
          >
            Clear filters
          </Button>
        )}
      </div>

      {meta && meta.total > 0 && (
        <p className="text-sm text-gray-700">
          {meta.total} expense{meta.total === 1 ? "" : "s"} · total{" "}
          <span className="font-semibold">{kes(totalAmount)}</span>
        </p>
      )}

      {loadError && <Alert variant="error" messages={loadError} />}
      {loading && <p className="text-sm text-gray-500">Loading expenses...</p>}
      {!loading && !loadError && expenses.length === 0 && (
        <EmptyState
          title="No expenses found"
          text={hasListFilters ? "Nothing matches those filters." : "Add your first expense to start tracking your profit."}
        />
      )}

      <div className="space-y-3">
        {expenses.map((e) => (
          <article key={e.id} className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-gray-200 bg-white p-4">
            <div>
              <p className="font-semibold text-gray-900">
                {label(e.category)} · {kes(e.amount)}
              </p>
              {e.description && <p className="mt-1 text-sm text-gray-700">{e.description}</p>}
              <p className="mt-1 text-xs text-gray-500">
                {e.season} · {new Date(e.incurredAt).toLocaleDateString()}
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="ghost"
                className="px-3 py-1.5"
                onClick={() => {
                  setNotice(null);
                  setEditing(e);
                }}
              >
                Edit
              </Button>
              <Button variant="danger" className="px-3 py-1.5" onClick={() => setDeleting(e)}>
                Delete
              </Button>
            </div>
          </article>
        ))}
      </div>

      {meta && <Pagination meta={meta} onPageChange={setPage} />}

      {(adding || editing) && (
        <ExpenseDialog
          key={editing?.id ?? "new"}
          expense={editing}
          onClose={() => {
            setAdding(false);
            setEditing(null);
          }}
          onSaved={saved}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this expense?"
        text="It will be removed from your totals and your profit calculation. This cannot be undone."
        confirmLabel="Delete"
        busy={busy}
        onConfirm={confirmDelete}
        onCancel={() => {
          if (!busy) setDeleting(null);
        }}
      />
    </section>
  );
}

export default function ExpensesPage() {
  return (
    <RequireRole roles={["FARMER"]}>
      <ExpensesContent />
    </RequireRole>
  );
}