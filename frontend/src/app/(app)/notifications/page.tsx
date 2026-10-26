"use client";

import { useCallback, useEffect, useState } from "react";
import { Alert } from "@/components/alert";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api";
import type { AppNotification } from "@/lib/types";

function apiMessages(error: unknown): string[] {
  if (error instanceof ApiError) return error.messages;
  return [error instanceof Error ? error.message : "Something went wrong. Please try again."];
}

export default function NotificationsPage() {
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [reload, setReload] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(() => setReload((n) => n + 1), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    api<{ unreadCount: number; data: AppNotification[] }>("/notifications")
      .then((res) => {
        if (!active) return;
        setItems(res.data);
        setUnread(res.unreadCount);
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
  }, [reload]);

  async function markRead(n: AppNotification) {
    if (n.isRead) return;
    // Update the screen first so it feels instant, then tell the server.
    setItems((list) => list.map((i) => (i.id === n.id ? { ...i, isRead: true } : i)));
    setUnread((c) => Math.max(0, c - 1));
    try {
      await api(`/notifications/${n.id}/read`, { method: "PATCH" });
    } catch (e) {
      setError(apiMessages(e));
      refresh();
    }
  }

  async function markAllRead() {
    setBusy(true);
    setError(null);
    try {
      await api("/notifications/read-all", { method: "PATCH" });
      refresh();
    } catch (e) {
      setError(apiMessages(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-green-800">Notifications</h1>
          <p className="mt-1 text-sm text-gray-600">{unread > 0 ? `${unread} unread` : "You're all caught up."}</p>
        </div>
        {unread > 0 && (
          <Button variant="ghost" loading={busy} onClick={markAllRead}>
            Mark all as read
          </Button>
        )}
      </div>

      {error && <Alert variant="error" messages={error} />}
      {loading && <p className="text-sm text-gray-500">Loading...</p>}
      {!loading && !error && items.length === 0 && (
        <EmptyState title="No notifications yet" text="Order updates will show up here." />
      )}

      <ul className="space-y-2">
        {items.map((n) => (
          <li key={n.id}>
            <button
              type="button"
              onClick={() => markRead(n)}
              className={`w-full rounded-lg border p-4 text-left ${
                n.isRead ? "border-gray-200 bg-white" : "border-green-300 bg-green-50"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <p className={`text-sm text-gray-900 ${n.isRead ? "font-medium" : "font-bold"}`}>{n.title}</p>
                <span className="shrink-0 text-xs text-gray-500">{new Date(n.createdAt).toLocaleString()}</span>
              </div>
              <p className="mt-1 text-sm text-gray-700">{n.body}</p>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}