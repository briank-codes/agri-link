"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";

function ResetForm() {
  const token = useSearchParams().get("token");
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!token) {
    return (
      <p className="rounded bg-red-50 p-2 text-sm text-red-700">
        This reset link is incomplete. <Link href="/forgot-password" className="underline">Request a new one</Link>.
      </p>
    );
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrors([]);
    if (password !== confirm) {
      setErrors(["Passwords do not match"]);
      return;
    }
    setBusy(true);
    try {
      await api("/auth/reset-password", { method: "POST", body: { token, password } });
      setDone(true);
      setTimeout(() => router.push("/login"), 2000);
    } catch (err) {
      if (err instanceof ApiError && err.status === 429) {
        setErrors(["Too many attempts. Please wait a minute and try again."]);
      } else {
        setErrors(err instanceof ApiError ? err.messages : ["Something went wrong. Try again."]);
      }
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return <p className="rounded bg-green-50 p-2 text-sm text-green-800">Password updated. Taking you to log in...</p>;
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <PasswordInput label="New password" name="password" value={password} onChange={(e) => setPassword(e.target.value)} hint="At least 8 characters" required />
      <PasswordInput label="Confirm new password" name="confirm" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
      {errors.length > 0 && (
        <div className="space-y-1 rounded bg-red-50 p-2 text-sm text-red-700">
          <ul className="list-disc pl-5">{errors.map((m) => <li key={m}>{m}</li>)}</ul>
          {errors.some((m) => m.includes("Invalid or expired")) && (
            <Link href="/forgot-password" className="underline">Request a new link</Link>
          )}
        </div>
      )}
      <Button type="submit" loading={busy} className="w-full">Set new password</Button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-6">
      <h1 className="text-2xl font-bold text-green-800">Choose a new password</h1>
      <Suspense fallback={<p className="text-gray-500">Loading...</p>}>
        <ResetForm />
      </Suspense>
    </main>
  );
}
