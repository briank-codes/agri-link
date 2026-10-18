"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";

export default function Dashboard() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  if (loading || !user) return <main className="p-8 text-gray-500">Loading...</main>;

  return (
    <main className="mx-auto max-w-2xl space-y-4 p-6">
      <h1 className="text-2xl font-bold text-green-800">Welcome, {user.fullName}</h1>
      <p className="text-gray-600">Signed in as {user.role.toLowerCase()} ({user.email})</p>
      <Button variant="ghost" onClick={() => { logout(); router.push("/login"); }}>Log out</Button>
    </main>
  );
}
