"use client";

import { useEffect, useState } from "react";
import { Alert } from "@/components/alert";
import { EmptyState } from "@/components/empty-state";
import { OrderDialog } from "@/components/order-dialog";
import { Pagination } from "@/components/pagination";
import { RequireRole } from "@/components/require-role";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api";
import { kes } from "@/lib/format";
import type { Paginated, ProduceListing } from "@/lib/types";

type Filters = {
  search: string;
  county: string;
  minPrice: string;
  maxPrice: string;
  sort: "newest" | "price_asc" | "price_desc";
};

const EMPTY_FILTERS: Filters = {
  search: "",
  county: "",
  minPrice: "",
  maxPrice: "",
  sort: "newest",
};

const fieldClass =
  "w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-green-600 focus:outline-none focus:ring-1 focus:ring-green-600";

function apiMessages(error: unknown): string[] {
  if (error instanceof ApiError) return error.messages;
  return [error instanceof Error ? error.message : "Something went wrong. Please try again."];
}

function buildQuery(filters: Filters, page: number) {
  const query: Record<string, string | number> = { page, limit: 12 };
  if (filters.search.trim()) query.search = filters.search.trim();
  if (filters.county.trim()) query.county = filters.county.trim();
  if (filters.minPrice !== "") query.minPrice = Number(filters.minPrice);
  if (filters.maxPrice !== "") query.maxPrice = Number(filters.maxPrice);
  if (filters.sort !== "newest") query.sort = filters.sort;
  return query;
}

function MarketplaceContent() {
  const [listings, setListings] = useState<ProduceListing[]>([]);
  const [meta, setMeta] = useState<Paginated<ProduceListing>["meta"] | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string[] | null>(null);
  const [ordering, setOrdering] = useState<ProduceListing | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // draft = what the inputs show; applied = what the API call uses (after debounce)
  const [draft, setDraft] = useState<Filters>(EMPTY_FILTERS);
  const [applied, setApplied] = useState<Filters>(EMPTY_FILTERS);

  const hasFilters = JSON.stringify(applied) !== JSON.stringify(EMPTY_FILTERS);

  function update<K extends keyof Filters>(key: K, value: Filters[K]) {
    setDraft((d) => ({ ...d, [key]: value }));
  }

  function clearFilters() {
    setDraft(EMPTY_FILTERS);
    setApplied(EMPTY_FILTERS);
    setPage(1);
  }

  // Debounce: wait 400ms after the last change, then apply and go back to page 1
  useEffect(() => {
    const timer = setTimeout(() => {
      setApplied((prev) => (JSON.stringify(prev) === JSON.stringify(draft) ? prev : draft));
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [draft]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    api<Paginated<ProduceListing>>("/produce", { query: buildQuery(applied, page) })
      .then((res) => {
        if (!active) return;
        setListings(res.data);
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
      <h1 className="text-xl font-bold text-gray-900">Marketplace</h1>

      <div className="grid gap-3 rounded-lg border border-gray-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
        <input
          type="search"
          placeholder="Search crop, county..."
          aria-label="Search produce"
          value={draft.search}
          onChange={(e) => update("search", e.target.value)}
          className={`${fieldClass} lg:col-span-2`}
        />
        <input
          type="text"
          placeholder="County"
          aria-label="County"
          value={draft.county}
          onChange={(e) => update("county", e.target.value)}
          className={fieldClass}
        />
        <input
          type="number"
          min={0}
          placeholder="Min price"
          aria-label="Minimum price"
          value={draft.minPrice}
          onChange={(e) => update("minPrice", e.target.value)}
          className={fieldClass}
        />
        <input
          type="number"
          min={0}
          placeholder="Max price"
          aria-label="Maximum price"
          value={draft.maxPrice}
          onChange={(e) => update("maxPrice", e.target.value)}
          className={fieldClass}
        />
        <select
          aria-label="Sort by"
          value={draft.sort}
          onChange={(e) => update("sort", e.target.value as Filters["sort"])}
          className={`${fieldClass} sm:col-span-2 lg:col-span-2`}
        >
          <option value="newest">Newest first</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
        </select>
        {hasFilters && (
          <Button type="button" variant="ghost" onClick={clearFilters}>
            Clear filters
          </Button>
        )}
      </div>

      {notice && (
        <div role="status" className="rounded-md bg-green-50 px-4 py-3 text-sm text-green-800">
          {notice}
        </div>
      )}
      {error && <Alert variant="error" messages={error} />}
      {loading && <p className="text-sm text-gray-500">Loading...</p>}
      {!loading && !error && listings.length === 0 && (
        <EmptyState
          title="No produce found"
          text={
            hasFilters
              ? "Nothing matches those filters. Try widening your search."
              : "Farmers add new listings every day. Check back soon."
          }
        />
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {listings.map((l) => (
          <article key={l.id} className="space-y-2 rounded-lg border border-gray-200 bg-white p-4">
            {l.imageUrl ? (
              <img src={l.imageUrl} alt={l.cropType} className="h-32 w-full rounded object-cover" />
            ) : (
              <div className="flex h-32 items-center justify-center rounded bg-green-50 text-3xl font-bold text-green-700">
                {l.cropType.charAt(0).toUpperCase()}
              </div>
            )}
            <h2 className="font-semibold text-gray-900">{l.cropType}</h2>
            <p className="text-sm text-gray-600">
              {Number(l.quantity).toLocaleString()} {l.unit} available
            </p>
            <p className="text-lg font-bold text-green-800">
              {kes(l.price)} <span className="text-sm font-normal text-gray-600">/ {l.unit.toLowerCase()}</span>
            </p>
            <p className="text-sm text-gray-600">
              {l.farmer?.fullName ?? "Farmer"}
              {l.farmer?.isVerified && (
                <span className="ml-2 rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">
                  Verified
                </span>
              )}
            </p>
            <p className="text-sm text-gray-500">
              {l.location}, {l.county}
            </p>
            <Button
              className="w-full"
              onClick={() => {
                setNotice(null);
                setOrdering(l);
              }}
            >
              Order
            </Button>
          </article>
        ))}
      </div>

      {meta && <Pagination meta={meta} onPageChange={setPage} />}

      {ordering && (
        <OrderDialog
          key={ordering.id}
          listing={ordering}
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

export default function MarketplacePage() {
  return (
    <RequireRole roles={["BUYER"]}>
      <MarketplaceContent />
    </RequireRole>
  );
}