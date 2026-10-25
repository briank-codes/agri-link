"use client";

import { useEffect, useState } from "react";
import { Alert } from "@/components/alert";
import { EmptyState } from "@/components/empty-state";
import { Pagination } from "@/components/pagination";
import { RequireRole } from "@/components/require-role";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { api, ApiError } from "@/lib/api";
import { KENYA_COUNTIES } from "@/lib/counties";
import { kes } from "@/lib/format";
import type { Paginated, ProduceListing } from "@/lib/types";

function apiMessages(error: unknown): string[] {
  if (error instanceof ApiError) return error.messages;
  return [error instanceof Error ? error.message : "Something went wrong. Please try again."];
}

function MarketplaceContent() {
  const [listings, setListings] = useState<ProduceListing[]>([]);
  const [meta, setMeta] = useState<Paginated<ProduceListing>["meta"] | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string[] | null>(null);

  // Filters
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [county, setCounty] = useState("");

  // Order modal state
  const [selectedListing, setSelectedListing] = useState<ProduceListing | null>(null);
  const [orderQuantity, setOrderQuantity] = useState("1");
  const [orderNote, setOrderNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [orderError, setOrderError] = useState<string[] | null>(null);
  const [orderSuccess, setOrderSuccess] = useState<string | null>(null);

  // Wait 400ms after typing stops before searching, so we don't call the API on every keystroke.
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    const query: Record<string, string | number> = { page, limit: 12 };
    if (search.trim()) query.search = search.trim();
    if (county) query.county = county;

    api<Paginated<ProduceListing>>("/produce", { query })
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
  }, [page, search, county]);

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedListing) return;
    setSubmitting(true);
    setOrderError(null);
    setOrderSuccess(null);

    try {
      await api("/orders", {
        method: "POST",
        body: {
          produceId: selectedListing.id,
          quantity: Number(orderQuantity),
          note: orderNote || undefined,
        },
      });
      setOrderSuccess("Order placed successfully! Check your orders tab.");
      setSelectedListing(null);
      setOrderQuantity("1");
      setOrderNote("");
    } catch (err: unknown) {
      setOrderError(apiMessages(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold text-gray-900">Marketplace</h1>
      </div>

      {/* Filter Bar */}
      <div className="grid gap-3 rounded-lg border border-gray-200 bg-white p-4 sm:grid-cols-3">
        <Input
          label="Search"
          placeholder="Crop, county or location"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <Select
          label="County"
          placeholder="All counties"
          options={KENYA_COUNTIES}
          value={county}
          onChange={(e) => {
            setCounty(e.target.value);
            setPage(1);
          }}
        />
        <div className="flex items-end">
          <Button
            variant="ghost"
            className="w-full"
            onClick={() => {
              setSearchInput("");
              setSearch("");
              setCounty("");
              setPage(1);
            }}
          >
            Clear filters
          </Button>
        </div>
      </div>

      {error && <Alert variant="error" messages={error} />}
      {orderSuccess && <Alert variant="success" messages={[orderSuccess]} />}
      {loading && <p className="text-sm text-gray-500">Loading produce...</p>}

      {!loading && !error && listings.length === 0 && (
        <EmptyState title="No produce found" text="Try adjusting your filters or search terms." />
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
                setSelectedListing(l);
                setOrderError(null);
              }}
            >
              Order Produce
            </Button>
          </article>
        ))}
      </div>

      {meta && <Pagination meta={meta} onPageChange={setPage} />}

      {/* Order Modal */}
      {selectedListing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md space-y-4 rounded-lg bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-gray-900">Order {selectedListing.cropType}</h2>
            <p className="text-sm text-gray-600">
              Price: {kes(selectedListing.price)} per {selectedListing.unit.toLowerCase()}
            </p>

            {orderError && <Alert variant="error" messages={orderError} />}

            <form onSubmit={handlePlaceOrder} className="space-y-4">
              <Input
                label={`Quantity (${selectedListing.unit})`}
                type="number"
                min="1"
                max={selectedListing.quantity}
                value={orderQuantity}
                onChange={(e) => setOrderQuantity(e.target.value)}
                required
              />

              <div className="text-sm font-medium text-gray-700">
                Estimated Total:{" "}
                <span className="font-bold text-green-800">
                  {kes(Number(selectedListing.price) * (Number(orderQuantity) || 0))}
                </span>
              </div>

              <div>
                <label htmlFor="order-note" className="mb-1 block text-sm font-medium text-gray-700">
                  Note to farmer (optional)
                </label>
                <textarea
                  id="order-note"
                  maxLength={300}
                  className="w-full rounded-md border border-gray-300 p-2 text-sm focus:border-green-500 focus:outline-none"
                  rows={2}
                  value={orderNote}
                  onChange={(e) => setOrderNote(e.target.value)}
                  placeholder="e.g. Delivery instructions..."
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <Button type="button" variant="ghost" onClick={() => setSelectedListing(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? "Placing Order..." : "Confirm Order"}
                </Button>
              </div>
            </form>
          </div>
        </div>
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