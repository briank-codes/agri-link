"use client";

import { useCallback, useEffect, useState } from "react";
import { Alert } from "@/components/alert";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { EmptyState } from "@/components/empty-state";
import { Pagination } from "@/components/pagination";
import { RequireRole } from "@/components/require-role";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { kes } from "@/lib/format";
import type { Order, OrderStatus, Paginated } from "@/lib/types";

type View = "received" | "placed";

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

  // Buyers only place orders, agrovets only receive them, farmers do both
  // (farmers receive orders from buyers and place orders with agrovets).
  const views: View[] =
    user?.role === "BUYER" ? ["placed"] : user?.role === "AGROVET" ? ["received"] : ["received", "placed"];
  const [chosenView, setChosenView] = useState<View | null>(null);
  const view: View = chosenView && views.includes(chosenView) ? chosenView : views[0];
  const asSeller = view === "received";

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
    if (!user) return;
    let active = true;
    setLoading(true);
    setLoadError(null);

    const query: Record<string, string | number> = { page, limit: 10 };
    if (status) query.status = status;

    api<Paginated<Order>>(`/orders/${view}`, { query })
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
  }, [user, page, status, reload, view]);

  function switchView(next: View) {
    setChosenView(next);
    setStatus("");
    setPage(1);
    setNotice(null);
    setOrders([]);
    setMeta(null);
  }

  async function changeStatus(order: Order, next: OrderStatus) {
    setBusyId(order.id);
    setNotice(null);
    try {
      await api(`/orders/${order.id}/status`, { method: "PATCH", body: { status: next } });
      setNotice({ variant: "success", messages: [`Order is now ${next.toLowerCase()}.`] });
      refresh();
    } catch (e) {
      setNotice({ variant: "error", messages: apiMessages(e) });
      refresh();
    } finally {
      setBusyId(null);
      setRejecting(null);
    }
  }

  const counterparty = (o: Order) => (asSeller ? o.buyer : o.seller);

  return (
    <section className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-green-800">{asSeller ? "Orders received" : "My orders"}</h1>
        <p className="mt-1 text-sm text-gray-600">
          {asSeller
            ? "Confirm or reject incoming orders, then mark them delivered."
            : "Track your orders. You can cancel an order until the seller confirms it."}
        </p>
      </div>

      {views.length > 1 && (
        <div className="flex gap-2 border-b border-gray-200">
          {views.map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => switchView(v)}
              className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium ${
                view === v ? "border-green-700 text-green-800" : "border-transparent text-gray-600 hover:text-gray-900"
              }`}
            >
              {v === "received" ? "Received" : "Placed by me"}
            </button>
          ))}
        </div>
      )}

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
              status === f.value ? "bg-green-700 text-white" : "border border-gray-300 bg-white text-gray-700 hover:bg-gray-100"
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
        <EmptyState
          title="No orders here"
          text={asSeller ? "When someone orders from you, it will show up here." : "Orders you place will show up here."}
        />
      )}

      <div className="space-y-3">
        {orders.map((o) => {
          const other = counterparty(o);
          return (
            <article key={o.id} className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-gray-900">
                    {o.items.map((i) => `${Number(i.quantity).toLocaleString()} × ${i.itemName}`).join(", ")}
                  </h2>
                  <p className="mt-1 text-sm text-gray-600">
                    {asSeller ? "From" : "Seller:"} {other.fullName}
                    {other.phone ? ` · ${other.phone}` : ""}
                  </p>
                  <p className="mt-1 text-sm font-medium text-gray-800">Total {kes(o.totalAmount)}</p>
                  <p className="mt-1 text-xs text-gray-500">
                    Order #{o.id.slice(-6)} · {new Date(o.createdAt).toLocaleString()}
                  </p>
                  {o.note && <p className="mt-2 rounded bg-gray-50 p-2 text-sm text-gray-700">Note: {o.note}</p>}
                </div>
                <StatusBadge status={o.status} />
              </div>

              {(o.status === "PENDING" || o.status === "CONFIRMED") && (
                <div className="mt-4 flex flex-wrap gap-2 border-t border-gray-100 pt-3">
                  {asSeller && o.status === "PENDING" && (
                    <>
                      <Button className="px-3 py-1.5" loading={busyId === o.id} onClick={() => changeStatus(o, "CONFIRMED")}>
                        Confirm
                      </Button>
                      <Button variant="danger" className="px-3 py-1.5" disabled={busyId === o.id} onClick={() => setRejecting(o)}>
                        Reject
                      </Button>
                    </>
                  )}
                  {!asSeller && o.status === "PENDING" && (
                    <Button variant="danger" className="px-3 py-1.5" disabled={busyId === o.id} onClick={() => setRejecting(o)}>
                      Cancel order
                    </Button>
                  )}
                  {o.status === "CONFIRMED" && (
                    <Button className="px-3 py-1.5" loading={busyId === o.id} onClick={() => changeStatus(o, "DELIVERED")}>
                      {asSeller ? "Mark delivered" : "Mark received"}
                    </Button>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>

      {meta && <Pagination meta={meta} onPageChange={setPage} />}

      <ConfirmDialog
        open={Boolean(rejecting)}
        title={asSeller ? "Reject this order?" : "Cancel this order?"}
        text={
          asSeller
            ? "The buyer will be told their order was rejected. This cannot be undone."
            : "The seller will be told you cancelled. This cannot be undone."
        }
        confirmLabel={asSeller ? "Reject order" : "Cancel order"}
        busy={busyId !== null}
        onConfirm={() => rejecting && changeStatus(rejecting, asSeller ? "REJECTED" : "CANCELLED")}
        onCancel={() => {
          if (busyId === null) setRejecting(null);
        }}
      />
    </section>
  );
}

export default function OrdersPage() {
  return (
    <RequireRole roles={["FARMER", "BUYER", "AGROVET"]}>
      <OrdersContent />
    </RequireRole>
  );
}