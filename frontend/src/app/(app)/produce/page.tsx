"use client";

import { useCallback, useEffect, useState } from "react";
import { Alert } from "@/components/alert";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { EmptyState } from "@/components/empty-state";
import { Pagination } from "@/components/pagination";
import { RequireRole } from "@/components/require-role";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { api, ApiError } from "@/lib/api";
import { KENYA_COUNTIES } from "@/lib/counties";
import { kes } from "@/lib/format";
import type { Paginated } from "@/lib/types";

const UNITS = ["KG", "BAG", "CRATE", "TONNE", "LITRE", "PIECE"] as const;

type Unit = (typeof UNITS)[number];

interface ProduceListing {
  id: string;
  cropType: string;
  quantity: string;
  unit: Unit;
  price: string;
  location: string;
  county: string;
  imageUrl: string | null;
  description: string | null;
  isAvailable: boolean;
}

interface ProduceFormValues {
  cropType: string;
  quantity: string;
  unit: Unit;
  price: string;
  location: string;
  county: string;
  imageUrl: string;
  description: string;
}

const EMPTY_FORM: ProduceFormValues = {
  cropType: "",
  quantity: "",
  unit: "KG",
  price: "",
  location: "",
  county: "",
  imageUrl: "",
  description: "",
};

function apiMessages(error: unknown): string[] {
  if (error instanceof ApiError) return error.messages;
  return [error instanceof Error ? error.message : "Something went wrong. Please try again."];
}

function formValues(listing?: ProduceListing): ProduceFormValues {
  if (!listing) return EMPTY_FORM;
  return {
    cropType: listing.cropType,
    quantity: String(Number(listing.quantity)),
    unit: listing.unit,
    price: String(Number(listing.price)),
    location: listing.location,
    county: listing.county,
    imageUrl: listing.imageUrl ?? "",
    description: listing.description ?? "",
  };
}

function produceUpdate(values: ProduceFormValues, original: ProduceFormValues) {
  const body: Record<string, string | number> = {};
  for (const key of ["cropType", "quantity", "unit", "price", "location", "county", "imageUrl", "description"] as const) {
    if (values[key] === original[key]) continue;
    if ((key === "imageUrl" || key === "description") && values[key] === "") continue;
    body[key] = key === "quantity" || key === "price" ? Number(values[key]) : values[key];
  }
  return body;
}

function ProduceForm({
  listing,
  onClose,
  onSaved,
}: {
  listing?: ProduceListing;
  onClose: () => void;
  onSaved: () => void;
}) {
  const initial = formValues(listing);
  const [values, setValues] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string[] | null>(null);

  function update<K extends keyof ProduceFormValues>(key: K, value: ProduceFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const body = listing
      ? produceUpdate(values, initial)
      : {
          cropType: values.cropType,
          quantity: Number(values.quantity),
          unit: values.unit,
          price: Number(values.price),
          location: values.location,
          county: values.county,
          ...(values.imageUrl ? { imageUrl: values.imageUrl } : {}),
          ...(values.description ? { description: values.description } : {}),
        };

    try {
      if (listing) {
        if (Object.keys(body).length === 0) {
          onClose();
          return;
        }
        await api<ProduceListing>(`/produce/${listing.id}`, { method: "PUT", body });
      } else {
        await api<ProduceListing>("/produce", { method: "POST", body });
      }
      onSaved();
    } catch (requestError) {
      setError(apiMessages(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-black/40 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="produce-form-title"
        className="mx-auto my-6 w-full max-w-2xl rounded-lg bg-white p-5 shadow-xl sm:p-6"
      >
        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            <h2 id="produce-form-title" className="text-lg font-semibold text-gray-900">
              {listing ? "Edit produce listing" : "Add produce listing"}
            </h2>
            <p className="mt-1 text-sm text-gray-600">Share the details buyers need to know.</p>
          </div>
          <Button variant="ghost" className="px-3 py-1.5" disabled={busy} onClick={onClose}>
            Close
          </Button>
        </div>
        {error && <div className="mb-4"><Alert variant="error" messages={error} /></div>}
        <form className="space-y-4" onSubmit={submit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Crop type" name="cropType" value={values.cropType} minLength={2} required onChange={(e) => update("cropType", e.target.value)} />
            <Input label="Quantity" name="quantity" type="number" min="0.01" step="0.01" value={values.quantity} required onChange={(e) => update("quantity", e.target.value)} />
            <Select label="Unit" name="unit" options={UNITS} value={values.unit} onChange={(e) => update("unit", e.target.value as Unit)} />
            <Input label="Price per unit (KES)" name="price" type="number" min="0.01" step="0.01" value={values.price} required onChange={(e) => update("price", e.target.value)} />
            <Input label="Location" name="location" value={values.location} minLength={2} required onChange={(e) => update("location", e.target.value)} />
            <Select label="County" name="county" options={KENYA_COUNTIES} placeholder="Choose a county" value={values.county} required onChange={(e) => update("county", e.target.value)} />
            <Input label="Image URL (optional)" name="imageUrl" type="url" value={values.imageUrl} onChange={(e) => update("imageUrl", e.target.value)} />
          </div>
          <div className="space-y-1">
            <label htmlFor="description" className="block text-sm font-medium text-gray-700">Description (optional)</label>
            <textarea
              id="description"
              name="description"
              value={values.description}
              maxLength={500}
              rows={3}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-green-700 focus:outline-none"
              onChange={(e) => update("description", e.target.value)}
            />
            <p className="text-xs text-gray-500">{values.description.length}/500 characters</p>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" disabled={busy} onClick={onClose}>Cancel</Button>
            <Button type="submit" loading={busy}>{listing ? "Save changes" : "Create listing"}</Button>
          </div>
        </form>
      </section>
    </div>
  );
}

function ProducePageContent() {
  const [listings, setListings] = useState<ProduceListing[]>([]);
  const [meta, setMeta] = useState<Paginated<ProduceListing>["meta"] | null>(null);
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string[] | null>(null);
  const [formListing, setFormListing] = useState<ProduceListing | null | undefined>(undefined);
  const [deleteListing, setDeleteListing] = useState<ProduceListing | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [busyListingId, setBusyListingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ variant: "error" | "success"; messages: string[] } | null>(null);

  const refresh = useCallback(() => setReload((current) => current + 1), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);
    api<Paginated<ProduceListing>>("/produce/my-produce", { query: { page, limit: 12 } })
      .then((response) => {
        if (!active) return;
        if (page > Math.max(1, response.meta.totalPages)) {
          setPage(Math.max(1, response.meta.totalPages));
          return;
        }
        setListings(response.data);
        setMeta(response.meta);
      })
      .catch((error: unknown) => {
        if (active) setLoadError(apiMessages(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, reload]);

  async function toggleAvailability(listing: ProduceListing) {
    setBusyListingId(listing.id);
    setNotice(null);
    try {
      await api<ProduceListing>(`/produce/${listing.id}`, {
        method: "PUT",
        body: { isAvailable: !listing.isAvailable },
      });
      refresh();
    } catch (error) {
      setNotice({ variant: "error", messages: apiMessages(error) });
    } finally {
      setBusyListingId(null);
    }
  }

  async function deleteProduce() {
    if (!deleteListing) return;
    setDeleteBusy(true);
    setNotice(null);
    try {
      const response = await api<{ deleted: boolean; archived?: boolean; message?: string }>(
        `/produce/${deleteListing.id}`,
        { method: "DELETE" },
      );
      setDeleteListing(null);
      setNotice({
        variant: "success",
        messages: [response.archived && response.message ? response.message : "Produce listing deleted."],
      });
      refresh();
    } catch (error) {
      setNotice({ variant: "error", messages: apiMessages(error) });
    } finally {
      setDeleteBusy(false);
    }
  }

  const openCreate = () => setFormListing(null);

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-green-800">My produce</h1>
          <p className="mt-1 text-sm text-gray-600">Manage your produce listings and availability.</p>
        </div>
        <Button onClick={openCreate}>Add produce</Button>
      </div>

      {notice && <Alert variant={notice.variant} messages={notice.messages} />}

      {loading ? (
        <p className="rounded-lg bg-white p-6 text-center text-sm text-gray-600">Loading your produce...</p>
      ) : loadError ? (
        <div className="space-y-3">
          <Alert variant="error" messages={loadError} />
          <Button variant="ghost" onClick={refresh}>Try again</Button>
        </div>
      ) : listings.length === 0 ? (
        <EmptyState
          title="No produce listings yet"
          text="Add your first listing to make it available to buyers."
          action={<Button onClick={openCreate}>Add produce</Button>}
        />
      ) : (
        <>
          <div className="space-y-3">
            {listings.map((listing) => (
              <article key={listing.id} className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-semibold text-gray-900">{listing.cropType}</h2>
                    <p className="mt-1 text-sm text-gray-600">
                      {Number(listing.quantity).toLocaleString()} {listing.unit} · {listing.county}
                    </p>
                    <p className="mt-1 text-sm font-medium text-gray-800">{kes(listing.price)} per {listing.unit.toLowerCase()}</p>
                    <p className="mt-1 text-sm text-gray-600">{listing.location}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${listing.isAvailable ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-700"}`}>
                    {listing.isAvailable ? "Available" : "Unavailable"}
                  </span>
                </div>
                <div className="mt-4 flex flex-wrap gap-2 border-t border-gray-100 pt-3">
                  <Button
                    variant="ghost"
                    className="px-3 py-1.5"
                    disabled={busyListingId === listing.id}
                    loading={busyListingId === listing.id}
                    onClick={() => toggleAvailability(listing)}
                  >
                    Mark {listing.isAvailable ? "unavailable" : "available"}
                  </Button>
                  <Button variant="ghost" className="px-3 py-1.5" onClick={() => setFormListing(listing)}>
                    Edit
                  </Button>
                  <Button className="bg-red-700 px-3 py-1.5 hover:bg-red-800" onClick={() => setDeleteListing(listing)}>
                    Delete
                  </Button>
                </div>
              </article>
            ))}
          </div>
          {meta && <Pagination meta={meta} onPageChange={setPage} />}
        </>
      )}

      {formListing !== undefined && (
        <ProduceForm
          key={formListing?.id ?? "new"}
          listing={formListing ?? undefined}
          onClose={() => setFormListing(undefined)}
          onSaved={() => {
            setFormListing(undefined);
            setNotice({ variant: "success", messages: [formListing ? "Produce listing updated." : "Produce listing created."] });
            refresh();
          }}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleteListing)}
        title="Delete produce listing?"
        text="This listing will be removed from your produce."
        confirmLabel="Delete listing"
        busy={deleteBusy}
        onConfirm={deleteProduce}
        onCancel={() => {
          if (!deleteBusy) setDeleteListing(null);
        }}
      />
    </section>
  );
}

export default function ProducePage() {
  return (
    <RequireRole roles={["FARMER"]}>
      <ProducePageContent />
    </RequireRole>
  );
}
