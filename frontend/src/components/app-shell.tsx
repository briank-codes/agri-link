"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/format";
import type { Role } from "@/lib/types";
import { Button } from "@/components/ui/button";

// Add one line here each time a page is built for a role.
const NAV: Record<Role, { href: string; label: string }[]> = {
     FARMER: [
    { href: "/dashboard", label: "Home" },
    { href: "/produce", label: "My produce" },
    { href: "/orders", label: "Orders" },
    { href: "/shop", label: "Agrovet shop" },
    { href: "/expenses", label: "Expenses" },
  ],
  BUYER: [
    { href: "/dashboard", label: "Home" },
    { href: "/marketplace", label: "Marketplace" },
    { href: "/orders", label: "My orders" },
  ],
    AGROVET: [
    { href: "/dashboard", label: "Home" },
    { href: "/agrovet-products", label: "My products" },
    { href: "/orders", label: "Orders" },
  ],
  ADMIN: [
    { href: "/dashboard", label: "Home" },
    { href: "/admin", label: "Users" },
  ],
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [unread, setUnread] = useState(0);

  // Re-check the unread count whenever the person moves to another page.
  useEffect(() => {
    if (!user) return;
    let active = true;
    api<{ unreadCount: number }>("/notifications")
      .then((res) => {
        if (active) setUnread(res.unreadCount);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user, pathname]);

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-10 border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
                   <Link href="/dashboard" className="flex items-center">
                       <Image
              src="/agri-connect-logo.png"
              alt="Agri-Connect"
              width={800}
              height={186}
              priority
              className="h-10 w-auto sm:h-12"
            /> 
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-gray-600 sm:inline">
              {user.fullName} ({ROLE_LABEL[user.role]})
            </span>
            <Button
              variant="ghost"
              onClick={() => {
                logout();
                router.push("/login");
              }}
            >
              Log out
            </Button>
          </div>
          <nav className="flex w-full gap-1 overflow-x-auto">
            {NAV[user.role].map((item) => {
              const active = pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium ${
                    active ? "bg-green-100 text-green-800" : "text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/notifications"
              className={`ml-auto whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium ${
                pathname === "/notifications" ? "bg-green-100 text-green-800" : "text-gray-700 hover:bg-gray-100"
              }`}
            >
              Notifications
              {unread > 0 && (
                <span className="ml-1.5 rounded-full bg-red-600 px-1.5 py-0.5 text-xs font-semibold text-white">
                  {unread}
                </span>
              )}
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl p-4">{children}</main>
    </div>
  );
}