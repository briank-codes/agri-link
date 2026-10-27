"use client";

import { useCallback, useEffect, useState } from "react";
import { Alert } from "@/components/alert";
import {AgrovetProductForm} from "@/components/agrovet-product-form";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { EmptyState } from "@/components/empty-state";
import { Pagination } from "@/components/pagination";
import { RequireRole } from "@/components/require-role";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api";
import { kes } from "@/lib/format";
import type { AgrovetProduct, Paginated } from "@/lib/types";

function apiMessages(error: unknown): string[] {
  if (error instanceof ApiError) return error.messages;
  return [error instanceof Error ? error.message : "Something went wrong. Please try again."];
}

function ProductsPageContent() {
  const [products, setProducts] = useState<AgrovetProduct[]>([]);
  const [meta, setMeta] = useState<Paginated<AgrovetProduct>["meta"] | null>(null);
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string[] | null>(null);
  const [deleteProduct, setDeleteProduct] = useState<AgrovetProduct | null>(null);
  const [formProduct, setFormProduct] = useState<AgrovetProduct | null | undefined>(undefined);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ variant: "error" | "success"; messages: string[] } | null>(null);

  const refresh = useCallback(() => setReload((n) => n + 1), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);
    api<Paginated<AgrovetProduct>>("/agrovet-products/mine", { query: { page, limit: 12 } })
      .then((res) => {
        if (!active) return;
        if (page > Math.max(1, res.meta.totalPages)) {
          setPage(Math.max(1, res.meta.totalPages));
          return;
        }
        setProducts(res.data);
        setMeta(res.meta);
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
  }, [page, reload]);

  async function toggleAvailability(product: AgrovetProduct) {
    setBusyId(product.id);
    setNotice(null);
    try {
      await api<AgrovetProduct>(`/agrovet-products/${product.id}`, {
        method: "PUT",
        body: { isAvailable: !product.isAvailable },
      });
      refresh();
    } catch (e) {
      setNotice({ variant: "error", messages: apiMessages(e) });
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!deleteProduct) return;
    setDeleteBusy(true);
    setNotice(null);
    try {
      const res = await api<{ deleted: boolean; archived?: boolean; message?: string }>(
        `/agrovet-products/${deleteProduct.id}`,
        { method: "DELETE" },
      );
      setDeleteProduct(null);
      setNotice({
        variant: "success",
        messages: [res.archived && res.message ? res.message : "Product deleted."],
      });
      refresh();
    } catch (e) {
      setNotice({ variant: "error", messages: apiMessages(e) });
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <section className="space-y-5">
     <div className="flex flex-wrap items-center justify-between gap-3">
  <div>
    <h1 className="text-2xl font-bold text-green-800">My products</h1>
    <p className="mt-1 text-sm text-gray-600">Manage the farm inputs your shop sells.</p>
  </div>
  <Button onClick={() => setFormProduct(null)}>Add product</Button>
</div><div className="flex flex-wrap items-center justify-between gap-3">
  <div>
    <h1 className="text-2xl font-bold text-green-800">My products</h1>
    <p className="mt-1 text-sm text-gray-600">Manage the farm inputs your shop sells.</p>
  </div>
  <Button onClick={() => setFormProduct(null)}>Add product</Button>
</div>
      {notice && <Alert variant={notice.variant} messages={notice.messages} />}

      {loading ? (
        <p className="rounded-lg bg-white p-6 text-center text-sm text-gray-600">Loading your products...</p>
      ) : loadError ? (
        <div className="space-y-3">
          <Alert variant="error" messages={loadError} />
          <Button variant="ghost" onClick={refresh}>Try again</Button>
        </div>
      ) : products.length === 0 ? (
      <EmptyState
  title="No products yet"
  text="Add your first product so farmers can find it."
  action={<Button onClick={() => setFormProduct(null)}>Add product</Button>}
/>
      ) : (
        <>
          <div className="space-y-3">
            {products.map((p) => (
              <article key={p.id} className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-semibold text-gray-900">{p.name}</h2>
                    {p.category && <p className="mt-1 text-sm text-gray-600">{p.category}</p>}
                    <p className="mt-1 text-sm font-medium text-gray-800">{kes(p.price)} per {p.unitLabel}</p>
                    <p className="mt-1 text-sm text-gray-600">
                      {p.stock === 0 ? "Sold out" : `${p.stock.toLocaleString()} in stock`}
                    </p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${p.isAvailable ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-700"}`}>
                    {p.isAvailable ? "Visible" : "Hidden"}
                  </span>
                </div>
                <div className="mt-4 flex flex-wrap gap-2 border-t border-gray-100 pt-3">
                  <Button
                    variant="ghost"
                    className="px-3 py-1.5"
                    disabled={busyId === p.id}
                    loading={busyId === p.id}
                    onClick={() => toggleAvailability(p)}
                  >
                    {p.isAvailable ? "Hide" : "Show"}
                  </Button>
                  <Button variant="ghost" className="px-3 py-1.5" onClick={() => setFormProduct(p)}>
  Edit
</Button>
               <Button variant="danger" className="px-3 py-1.5" onClick={() => setDeleteProduct(p)}>
                    Delete
                  </Button>
                </div>
              </article>
            ))}
          </div>
          {meta && <Pagination meta={meta} onPageChange={setPage} />}
        </>
      )}
{formProduct !== undefined && (
  <AgrovetProductForm
    key={formProduct?.id ?? "new"}
    product={formProduct ?? undefined}
    onClose={() => setFormProduct(undefined)}
    onSaved={() => {
      setFormProduct(undefined);
      setNotice({ variant: "success", messages: [formProduct ? "Product updated." : "Product created."] });
      refresh();
    }}
  />
)}
      <ConfirmDialog
        open={Boolean(deleteProduct)}
        title="Delete product?"
        text="If this product has past orders it will be hidden instead of deleted."
        confirmLabel="Delete product"
        busy={deleteBusy}
        onConfirm={confirmDelete}
        onCancel={() => {
          if (!deleteBusy) setDeleteProduct(null);
        }}
      />
    </section>
  );
}

export default function AgrovetProductsPage() {
  return (
    <RequireRole roles={["AGROVET"]}>
      <ProductsPageContent />
    </RequireRole>
  );
}
