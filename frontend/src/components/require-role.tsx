"use client";
import { useAuth } from "@/lib/auth";
import type { Role } from "@/lib/types";

export function RequireRole({ roles, children }: { roles: Role[]; children: React.ReactNode }) {
  const { user } = useAuth();
  if (!user) return null;
  if (!roles.includes(user.role)) {
    return <p className="rounded bg-red-50 p-3 text-sm text-red-700">You do not have access to this page.</p>;
  }
  return <>{children}</>;
}
