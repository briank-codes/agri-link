"use client";
import { useAuth } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/format";

export default function Dashboard() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <div className="space-y-4">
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
  );
}
