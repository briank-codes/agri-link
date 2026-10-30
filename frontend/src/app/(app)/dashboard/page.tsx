"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { kes, ROLE_LABEL } from "@/lib/format";
import type { ExpenseSummary, Paginated } from "@/lib/types";

type Tile = {
  key: string;
  label: string;
  href: string;
  hint: string;
  // resolves to the text shown on the tile
  load: () => Promise<string>;
  tone?: "normal" | "urgent";
};

// Count rows by asking for one row and reading meta.total
async function count(path: string, query: Record<string, string | number> = {}) {
  const res = await api<Paginated<unknown>>(path, { query: { ...query, page: 1, limit: 1 } });
  return String(res.meta.total);
}

function tilesFor(role: string): Tile[] {
  switch (role) {
    case "FARMER":
      return [
        {
          key: "pending",
          label: "Orders waiting for you",
          href: "/orders",
          hint: "Confirm or reject",
          tone: "urgent",
          load: () => count("/orders/received", { status: "PENDING" }),
        },
        {
          key: "deliver",
          label: "Orders to deliver",
          href: "/orders",
          hint: "Confirmed, not yet delivered",
          load: () => count("/orders/received", { status: "CONFIRMED" }),
        },
        {
          key: "listings",
          label: "My listings",
          href: "/produce",
          hint: "Produce you have listed",
          load: () => count("/produce/my-produce"),
        },
        {
          key: "profit",
          label: "Profit (all time)",
          href: "/expenses",
          hint: "Revenue minus costs",
          load: async () => kes((await api<ExpenseSummary>("/expenses/summary")).profit),
        },
      ];
    case "BUYER":
      return [
        {
          key: "pending",
          label: "Waiting for the farmer",
          href: "/orders",
          hint: "Pending orders",
          load: () => count("/orders/placed", { status: "PENDING" }),
        },
        {
          key: "confirmed",
          label: "On the way",
          href: "/orders",
          hint: "Confirmed orders",
          load: () => count("/orders/placed", { status: "CONFIRMED" }),
        },
        {
          key: "delivered",
          label: "Delivered",
          href: "/orders",
          hint: "Completed orders",
          load: () => count("/orders/placed", { status: "DELIVERED" }),
        },
      ];
    case "AGROVET":
      return [
        {
          key: "pending",
          label: "Orders waiting for you",
          href: "/orders",
          hint: "Confirm or reject",
          tone: "urgent",
          load: () => count("/orders/received", { status: "PENDING" }),
        },
        {
          key: "deliver",
          label: "Orders to deliver",
          href: "/orders",
          hint: "Confirmed, not yet delivered",
          load: () => count("/orders/received", { status: "CONFIRMED" }),
        },
        {
          key: "products",
          label: "My products",
          href: "/agrovet-products",
          hint: "Products in your shop",
          load: () => count("/agrovet-products/mine"),
        },
      ];
    default:
      return [];
  }
}

const QUICK_LINK: Record<string, { href: string; label: string } | undefined> = {
  FARMER: { href: "/shop", label: "Shop for farm supplies" },
  BUYER: { href: "/marketplace", label: "Browse the marketplace" },
  AGROVET: { href: "/agrovet-products", label: "Manage your products" },
  ADMIN: { href: "/admin", label: "Manage users" },
};

export default function Dashboard() {
  const { user } = useAuth();
  const [values, setValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const role = user?.role;

  useEffect(() => {
    if (!role) return;
    let active = true;
    setLoading(true);
    const tiles = tilesFor(role);
    // One failing tile must not break the rest, so settle them independently
    Promise.allSettled(tiles.map((t) => t.load())).then((results) => {
      if (!active) return;
      const next: Record<string, string> = {};
      results.forEach((r, i) => {
        next[tiles[i].key] = r.status === "fulfilled" ? r.value : "-";
      });
      setValues(next);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [role]);

  if (!user) return null;

  const tiles = tilesFor(user.role);
  const quick = QUICK_LINK[user.role];

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold text-green-800">Welcome, {user.fullName}</h1>
        <p className="text-gray-600">
          You are signed in as a {ROLE_LABEL[user.role].toLowerCase()} ({user.email}).
        </p>
        {!user.isVerified && user.role !== "ADMIN" && (
          <p className="rounded bg-yellow-50 p-3 text-sm text-yellow-800">
            Your account is awaiting verification by an administrator.
          </p>
        )}
      </div>

      {tiles.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {tiles.map((t) => {
            const value = values[t.key];
            const highlight = t.tone === "urgent" && value !== undefined && value !== "0" && value !== "-";
            return (
              <Link
                key={t.key}
                href={t.href}
                className={`block rounded-lg border bg-white p-4 shadow-sm hover:border-green-600 ${
                  highlight ? "border-yellow-400" : "border-gray-200"
                }`}
              >
                <p className="text-sm text-gray-600">{t.label}</p>
                <p className="mt-1 text-2xl font-bold text-gray-900">{loading ? "..." : (value ?? "-")}</p>
                <p className="mt-1 text-xs text-gray-500">{t.hint}</p>
              </Link>
            );
          })}
        </div>
      )}

      {quick && (
        <Link
          href={quick.href}
          className="inline-block rounded-md bg-green-700 px-4 py-2 text-sm font-medium text-white hover:bg-green-800"
        >
          {quick.label}
        </Link>
      )}
    </div>
  );
}