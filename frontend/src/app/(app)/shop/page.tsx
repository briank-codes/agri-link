"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Alert } from "@/components/alert";
import { EmptyState } from "@/components/empty-state";
import { Pagination } from "@/components/pagination";
import { RequireRole } from "@/components/require-role";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, ApiError } from "@/lib/api";
import { kes } from "@/lib/format";
import type { AgrovetProduct, Paginated } from "@/lib/types";

type Filters = { search: string; category: string };
const EMPTY_FILTERS: Filters = { search: "", category: "" };

const fieldClass =
  "w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-green-600 focus:outline-none focus:ring-1 focus:ring-green-600";

function apiMessages(error: unknown): string[] {
  if (error instanceof ApiError) return error.messages;
  return [error instanceof Error ? error.message : "Something went wrong. Please try again."];
}

const shopName = (p: AgrovetProduct) => p.agrovet.agrovetProfile?.shopName ?? p.agrovet.fullName;

/* ───────────── Order dialog ───────────── */

function AgrovetOrderDialog({
  product,
  onClose,
  onSuccess,
}: {
  product: AgrovetProduct;
  onClose: () => void;
  onSuccess: (message: string) => void;
}) {
  const [quantity, setQuantity] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string[] | null>(null);

  const qty = Number(quantity);
  const validQty = /^\d+$/.test(quantity) && qty >= 1;
  const total = validQty ? (Math.round(Number(product.price) * qty * 100) / 100).toFixed(2) : null;

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !busy) onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  async function submit() {
    if (busy) return;
    if (!validQty) {
      setError(["Enter a whole number of 1 or more."]);
      return;
    }
    if (qty > product.stock) {
      setError([`Only ${product.stock} ${product.unitLabel} in stock.`]);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api("/orders/agrovet", {
        method: "POST",
        body: { agrovetProductId: product.id, quantity: qty },
      });
      onSuccess(`Order placed: ${qty} ${product.unitLabel} of ${product.name} from ${shopName(product)}.`);
    } catch (e: unknown) {
      setError(apiMessages(e));
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onMouseDown={() => !busy && onClose()}>
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="shop-order-title"
        className="w-full max-w-md space-y-4 rounded-lg bg-white p-5 shadow-xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div>
          <h2 id="shop-order-title" className="text-lg font-semibold text-gray-900">
            Order {product.name}
          </h2>
          <p className="mt-1 text-sm text-gray-600">
            {kes(product.price)} / {product.unitLabel} · {product.stock} in stock
          </p>
          <p className="text-sm text-gray-500">
            {shopName(product)}
            {product.agrovet.agrovetProfile ? ` · ${product.agrovet.agrovetProfile.county}` : ""}
          </p>
        </div>

        {error && <Alert variant="error" messages={error} />}

        <Input
          label={`Quantity (${product.unitLabel})`}
          name="quantity"
          type="number"
          inputMode="numeric"
          min={1}
          step={1}
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          hint={`Whole numbers only. Maximum ${product.stock}.`}
          autoFocus
        />

        <div className="flex items-center justify-between rounded-md bg-green-50 px-3 py-2">
          <span className="text-sm text-gray-700">Estimated total</span>
          <span className="font-bold text-green-800">{total ? kes(total) : "-"}</span>
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="ghost" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button loading={busy} onClick={submit}>
            Place order
          </Button>
        </div>
      </section>
    </div>
  );
}

/* ───────────── Page ───────────── */

function ShopContent() {
  const [products, setProducts] = useState<AgrovetProduct[]>([]);
  const [meta, setMeta] = useState<Paginated<AgrovetProduct>["meta"] | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string[] | null>(null);
  const [ordering, setOrdering] = useState<AgrovetProduct | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [draft, setDraft] = useState<Filters>(EMPTY_FILTERS);
  const [applied, setApplied] = useState<Filters>(EMPTY_FILTERS);
  const hasFilters = draft.search !== "" || draft.category !== "";

  // Debounce the text inputs
  useEffect(() => {
    const timer = setTimeout(() => {
      setApplied((prev) =>
        prev.search === draft.search.trim() && prev.category === draft.category.trim()
          ? prev
          : { search: draft.search.trim(), category: draft.category.trim() },
      );
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [draft]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    const query: Record<string, string | number> = { page, limit: 12 };
    if (applied.search) query.search = applied.search;
    if (applied.category) query.category = applied.category;
    api<Paginated<AgrovetProduct>>("/agrovet-products", { query })
      .then((res) => {
        if (!active) return;
        setProducts(res.data);
        setMeta(res.meta);
      })
      .catch((e: unknown) => {
        if (active) setError(apiMessages(e));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applied, page]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-green-800">Agrovet shop</h1>
        <p className="mt-1 text-sm text-gray-600">Buy seeds, fertilizer and supplies from agrovets near you.</p>
      </div>

      <div className="grid gap-3 rounded-lg border border-gray-200 bg-white p-4 sm:grid-cols-3">
        <input
          type="search"
          placeholder="Search products..."
          aria-label="Search products"
          value={draft.search}
          onChange={(e) => setDraft((d) => ({ ...d, search: e.target.value }))}
          className={fieldClass}
        />
        <input
          type="text"
          placeholder="Category, e.g. Fertilizer"
          aria-label="Category"
          value={draft.category}
          onChange={(e) => setDraft((d) => ({ ...d, category: e.target.value }))}
          className={fieldClass}
        />
        {hasFilters && (
          <Button
            variant="ghost"
            onClick={() => {
              setDraft(EMPTY_FILTERS);
              setApplied(EMPTY_FILTERS);
              setPage(1);
            }}
          >
            Clear filters
          </Button>
        )}
      </div>

      {notice && (
        <div role="status" className="rounded-md bg-green-50 px-4 py-3 text-sm text-green-800">
          {notice}{" "}
          <Link href="/orders" className="font-medium underline">
            Track it under Orders
          </Link>
          .
        </div>
      )}
      {error && <Alert variant="error" messages={error} />}
      {loading && <p className="text-sm text-gray-500">Loading products...</p>}
      {!loading && !error && products.length === 0 && (
        <EmptyState
          title="No products found"
          text={hasFilters ? "Nothing matches those filters. Try a different search." : "Agrovets have not listed any products yet."}
        />
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((p) => {
          const soldOut = !p.isAvailable || p.stock <= 0;
          return (
            <article key={p.id} className="space-y-2 rounded-lg border border-gray-200 bg-white p-4">
              {p.imageUrl ? (
                <img src={p.imageUrl} alt={p.name} className="h-32 w-full rounded object-cover" />
              ) : (
                <div className="flex h-32 items-center justify-center rounded bg-green-50 text-3xl font-bold text-green-700">
                  {p.name.charAt(0).toUpperCase()}
                </div>
              )}
              <h2 className="font-semibold text-gray-900">{p.name}</h2>
              {p.category && <p className="text-xs text-gray-500">{p.category}</p>}
              <p className="text-lg font-bold text-green-800">
                {kes(p.price)} <span className="text-sm font-normal text-gray-600">/ {p.unitLabel}</span>
              </p>
              <p className="text-sm text-gray-600">{soldOut ? "Out of stock" : `${p.stock} in stock`}</p>
              <p className="text-sm text-gray-600">
                {shopName(p)}
                {p.agrovet.isVerified && (
                  <span className="ml-2 rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">
                    Verified
                  </span>
                )}
              </p>
              {p.agrovet.agrovetProfile && <p className="text-sm text-gray-500">{p.agrovet.agrovetProfile.county}</p>}
              <Button
                className="w-full"
                disabled={soldOut}
                onClick={() => {
                  setNotice(null);
                  setOrdering(p);
                }}
              >
                {soldOut ? "Out of stock" : "Order"}
              </Button>
            </article>
          );
        })}
      </div>

      {meta && <Pagination meta={meta} onPageChange={setPage} />}

      {ordering && (
        <AgrovetOrderDialog
          key={ordering.id}
          product={ordering}
          onClose={() => setOrdering(null)}
          onSuccess={(message) => {
            setOrdering(null);
            setNotice(message);
          }}
        />
      )}
    </div>
  );
}

export default function ShopPage() {
  return (
    <RequireRole roles={["FARMER"]}>
      <ShopContent />
    </RequireRole>
  );
}