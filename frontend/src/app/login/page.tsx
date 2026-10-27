"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await login(email, password);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof ApiError ? err.messages.join(", ") : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-6">
      <h1 className="text-2xl font-bold text-green-800">Log in</h1>
      <form onSubmit={onSubmit} className="space-y-4">
        <Input label="Email" name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <PasswordInput label="Password" name="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {error && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>}
        <Button type="submit" loading={busy} className="w-full">Log in</Button>
      </form>
      <p className="text-sm">
        <Link href="/forgot-password" className="text-green-700 underline">Forgot password?</Link>
      </p>
      <p className="text-sm text-gray-600">
        No account? <Link href="/register" className="text-green-700 underline">Create one</Link>
      </p>
    </main>
  );
}
