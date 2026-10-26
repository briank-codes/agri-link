"use client";

import { useCallback, useEffect, useState } from "react";
import { Alert } from "@/components/alert";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { EmptyState } from "@/components/empty-state";
import { Pagination } from "@/components/pagination";
import { RequireRole } from "@/components/require-role";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { kes } from "@/lib/format";
import type { Order, OrderStatus, Paginated } from "@/lib/types";

const STATUS_STYLE: Record<OrderStatus, string> = {
  PENDING: "bg-yellow-100 text-yellow-800",
  CONFIRMED: "bg-blue-100 text-blue-800",
  DELIVERED: "bg-green-100 text-green-800",
  REJECTED: "bg-red-100 text-red-800",
  CANCELLED: "bg-gray-100 text-gray-700",
};

const FILTERS: { value: "" | OrderStatus; label: string }[] = [
  { value: "", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CANCELLED", label: "Cancelled" },
];

function apiMessages(error: unknown): string[] {
  if (error instanceof ApiError) return error.messages;
  return [error instanceof Error ? error.message : "Something went wrong. Please try again."];
}

function OrdersContent() {
  const { user } = useAuth();
  const isFarmer = user?.role === "FARMER";
  const [orders, setOrders] = useState<Order[]>([]);
  const [meta, setMeta] = useState<Paginated<Order>["meta"] | null>(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<"" | OrderStatus>("");
  const [reload, setReload] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string[] | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<Order | null>(null);
  const [notice, setNotice] = useState<{ variant: "error" | "success"; messages: string[] } | null>(null);

  const refresh = useCallback(() => setReload((n) => n + 1), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);

    const query: Record<string, string | number> = { page, limit: 10 };
    if (status) query.status = status;

    api<Paginated<Order>>(isFarmer ? "/orders/farmer" : "/orders/buyer", { query })
      .then((res) => {
        if (!active) return;
        setOrders(res.data);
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
  }, [page, status, reload, isFarmer]);

  async function changeStatus(order: Order, next: OrderStatus) {
    setBusyId(order.id);
    setNotice(null);
    try {
      await api(`/orders/${order.id}/status`, { method: "PATCH", body: { status: next } });
      setNotice({ variant: "success", messages: [`Order is now ${next.toLowerCase()}.`] });
      refresh();
    } catch (e) {
      setNotice({ variant: "error", messages: apiMessages(e) });
    } finally {
      setBusyId(null);
      setRejecting(null);
    }
  }

  return (
    <section className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-green-800">{isFarmer ? "Orders received" : "My orders"}</h1>
        <p className="mt-1 text-sm text-gray-600">
          {isFarmer
            ? "Confirm or reject orders from buyers, then mark them delivered."
            : "Track your orders. You can cancel an order until the farmer confirms it."}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => {
              setStatus(f.value);
              setPage(1);
            }}
            className={`rounded-full px-3 py-1 text-sm font-medium ${
              status === f.value ? "bg-green-700 text-white" : "bg-white text-gray-700 border border-gray-300 hover:bg-gray-100"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {notice && <Alert variant={notice.variant} messages={notice.messages} />}
      {loadError && <Alert variant="error" messages={loadError} />}
      {loading && <p className="text-sm text-gray-500">Loading orders...</p>}

      {!loading && !loadError && orders.length === 0 && (
        <EmptyState title="No orders here" text={isFarmer ? "When buyers order your produce, it will show up here." : "Orders you place in the marketplace will show up here."} />
      )}

      <div className="space-y-3">
        {orders.map((o) => (
          <article key={o.id} className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold text-gray-900">
                  {o.items.map((i) => `${Number(i.quantity).toLocaleString()} × ${i.itemName}`).join(", ")}
                </h2>
                <p className="mt-1 text-sm text-gray-600">
                  {isFarmer ? "From" : "Farmer:"} {(isFarmer ? o.buyer : o.seller).fullName}
                  {(isFarmer ? o.buyer : o.seller).phone ? ` · ${(isFarmer ? o.buyer : o.seller).phone}` : ""}
                </p>
                <p className="mt-1 text-sm font-medium text-gray-800">Total {kes(o.totalAmount)}</p>
                <p className="mt-1 text-xs text-gray-500">
                  Order #{o.id.slice(-6)} · {new Date(o.createdAt).toLocaleString()}
                </p>
                {o.note && <p className="mt-2 rounded bg-gray-50 p-2 text-sm text-gray-700">Note: {o.note}</p>}
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_STYLE[o.status]}`}>
                {o.status.charAt(0) + o.status.slice(1).toLowerCase()}
              </span>
            </div>

            {(o.status === "PENDING" || o.status === "CONFIRMED") && (
              <div className="mt-4 flex flex-wrap gap-2 border-t border-gray-100 pt-3">
                {isFarmer && o.status === "PENDING" && (
                  <>
                    <Button className="px-3 py-1.5" loading={busyId === o.id} onClick={() => changeStatus(o, "CONFIRMED")}>
                      Confirm
                    </Button>
                    <Button variant="danger" className="px-3 py-1.5" disabled={busyId === o.id} onClick={() => setRejecting(o)}>
                      Reject
                    </Button>
                  </>
                )}
                {!isFarmer && o.status === "PENDING" && (
                  <Button variant="danger" className="px-3 py-1.5" disabled={busyId === o.id} onClick={() => setRejecting(o)}>
                    Cancel order
                  </Button>
                )}
                {o.status === "CONFIRMED" && (
                  <Button className="px-3 py-1.5" loading={busyId === o.id} onClick={() => changeStatus(o, "DELIVERED")}>
                    {isFarmer ? "Mark delivered" : "Mark received"}
                  </Button>
                )}
              </div>
            )}
          </article>
        ))}
      </div>

      {meta && <Pagination meta={meta} onPageChange={setPage} />}

      <ConfirmDialog
        open={Boolean(rejecting)}
        title={isFarmer ? "Reject this order?" : "Cancel this order?"}
        text={
          isFarmer
            ? "The buyer will be told their order was rejected. This cannot be undone."
            : "The farmer will be told you cancelled. This cannot be undone."
        }
        confirmLabel={isFarmer ? "Reject order" : "Cancel order"}
        busy={busyId !== null}
        onConfirm={() => rejecting && changeStatus(rejecting, isFarmer ? "REJECTED" : "CANCELLED")}
        onCancel={() => {
          if (busyId === null) setRejecting(null);
        }}
      />
    </section>
  );
}

export default function OrdersPage() {
  return (
    <RequireRole roles={["FARMER", "BUYER"]}>
      <OrdersContent />
    </RequireRole>
  );
}