"use client";

import { useState } from "react";
import { Alert } from "@/components/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, ApiError } from "@/lib/api";
import type { AgrovetProduct } from "@/lib/types";

interface FormValues {
  name: string;
  category: string;
  unitLabel: string;
  price: string;
  stock: string;
  imageUrl: string;
}

const EMPTY: FormValues = { name: "", category: "", unitLabel: "", price: "", stock: "", imageUrl: "" };

function toValues(p?: AgrovetProduct): FormValues {
  if (!p) return EMPTY;
  return {
    name: p.name,
    category: p.category ?? "",
    unitLabel: p.unitLabel,
    price: String(Number(p.price)),
    stock: String(p.stock),
    imageUrl: p.imageUrl ?? "",
  };
}

// Create: the four required keys always; category and imageUrl only when not empty.
// price and stock are numbers because the DTO uses @IsNumber and @IsInt.
function buildCreateBody(values: FormValues): Record<string, string | number> {
  return {
    name: values.name,
    unitLabel: values.unitLabel,
    price: Number(values.price),
    stock: Number(values.stock),
    ...(values.category ? { category: values.category } : {}),
    ...(values.imageUrl ? { imageUrl: values.imageUrl } : {}),
  };
}

// Edit: send only fields that changed (same idea as produceUpdate).
function buildUpdateBody(values: FormValues, original: FormValues) {
  const body: Record<string, string | number> = {};
  for (const key of ["name", "category", "unitLabel", "price", "stock", "imageUrl"] as const) {
    if (values[key] === original[key]) continue;
    if ((key === "category" || key === "imageUrl") && values[key] === "") continue;
    body[key] = key === "price" || key === "stock" ? Number(values[key]) : values[key];
  }
  return body;
}

function messages(error: unknown): string[] {
  if (error instanceof ApiError) return error.messages;
  return [error instanceof Error ? error.message : "Something went wrong. Please try again."];
}

export function AgrovetProductForm({
  product,
  onClose,
  onSaved,
}: {
  product?: AgrovetProduct;
  onClose: () => void;
  onSaved: () => void;
}) {
  const initial = toValues(product);
  const [values, setValues] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string[] | null>(null);

  function set<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (product) {
        const body = buildUpdateBody(values, initial);
        if (Object.keys(body).length === 0) {
          onClose();
          return;
        }
        await api<AgrovetProduct>(`/agrovet-products/${product.id}`, { method: "PUT", body });
      } else {
        await api<AgrovetProduct>("/agrovet-products", { method: "POST", body: buildCreateBody(values) });
      }
      onSaved();
    } catch (e) {
      setError(messages(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-black/40 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-form-title"
        className="mx-auto my-6 w-full max-w-2xl rounded-lg bg-white p-5 shadow-xl sm:p-6"
      >
        <div className="mb-5 flex items-start justify-between gap-3">
          <h2 id="product-form-title" className="text-lg font-semibold text-gray-900">
            {product ? "Edit product" : "Add product"}
          </h2>
          <Button variant="ghost" className="px-3 py-1.5" disabled={busy} onClick={onClose}>
            Close
          </Button>
        </div>
        {error && <div className="mb-4"><Alert variant="error" messages={error} /></div>}
        <form className="space-y-4" onSubmit={submit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Product name" name="name" value={values.name} minLength={2} required onChange={(e) => set("name", e.target.value)} />
            <Input label="Category (optional)" name="category" value={values.category} onChange={(e) => set("category", e.target.value)} />
            <Input label="Unit" name="unitLabel" hint="For example: 50kg bag, litre, piece" value={values.unitLabel} required onChange={(e) => set("unitLabel", e.target.value)} />
            <Input label="Price per unit (KES)" name="price" type="number" min="0.01" step="0.01" value={values.price} required onChange={(e) => set("price", e.target.value)} />
            <Input label="Stock" name="stock" type="number" min="0" step="1" value={values.stock} required onChange={(e) => set("stock", e.target.value)} />
            <Input label="Image URL (optional)" name="imageUrl" type="url" value={values.imageUrl} onChange={(e) => set("imageUrl", e.target.value)} />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" disabled={busy} onClick={onClose}>Cancel</Button>
            <Button type="submit" loading={busy}>{product ? "Save changes" : "Create product"}</Button>
          </div>
        </form>
      </section>
    </div>
  );
}
