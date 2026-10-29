"use client";

import { useEffect, useState } from "react";
import { Alert } from "@/components/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, ApiError } from "@/lib/api";
import { kes } from "@/lib/format";
import type { ProduceListing } from "@/lib/types";

function apiMessages(error: unknown): string[] {
  if (error instanceof ApiError) return error.messages;
  return [error instanceof Error ? error.message : "Something went wrong. Please try again."];
}

export function OrderDialog({
  listing,
  onClose,
  onSuccess,
}: {
  listing: ProduceListing;
  onClose: () => void;
  onSuccess: (message: string) => void;
}) {
  const [quantity, setQuantity] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string[] | null>(null);

  const stock = Number(listing.quantity);
  const qty = Number(quantity);
  const validQty = quantity !== "" && Number.isFinite(qty) && qty > 0 && /^\d+(\.\d{1,2})?$/.test(quantity);
  const total = validQty ? (Math.round(Number(listing.price) * qty * 100) / 100).toFixed(2) : null;

  // Close on Escape (but not while a request is in flight)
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
      setError(["Enter a quantity greater than 0 (up to 2 decimal places)."]);
      return;
    }
    if (qty > stock) {
      setError([`Only ${stock.toLocaleString()} ${listing.unit} available.`]);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api("/orders", {
        method: "POST",
        body: {
          produceId: listing.id,
          quantity: qty,
          note: note.trim() || undefined,
        },
      });
      onSuccess(`Order placed for ${qty} ${listing.unit} of ${listing.cropType}.`);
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
        aria-labelledby="order-dialog-title"
        className="w-full max-w-md space-y-4 rounded-lg bg-white p-5 shadow-xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div>
          <h2 id="order-dialog-title" className="text-lg font-semibold text-gray-900">
            Order {listing.cropType}
          </h2>
          <p className="mt-1 text-sm text-gray-600">
            {kes(listing.price)} / {listing.unit.toLowerCase()} · {stock.toLocaleString()} {listing.unit} available
          </p>
          <p className="text-sm text-gray-500">
            {listing.farmer?.fullName ?? "Farmer"} · {listing.location}, {listing.county}
          </p>
        </div>

        {error && <Alert variant="error" messages={error} />}

        <Input
          label={`Quantity (${listing.unit})`}
          name="quantity"
          type="number"
          inputMode="decimal"
          min={0}
          step="0.01"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          hint={`Maximum ${stock.toLocaleString()} ${listing.unit}`}
          autoFocus
        />

        <div className="space-y-1">
          <label htmlFor="order-note" className="block text-sm font-medium text-gray-700">
            Note to farmer (optional)
          </label>
          <textarea
            id="order-note"
            rows={3}
            maxLength={300}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-green-700 focus:outline-none"
          />
          <p className="text-right text-xs text-gray-500">{note.length}/300</p>
        </div>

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