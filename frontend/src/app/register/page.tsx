"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth, type RegisterInput } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { KENYA_COUNTIES } from "@/lib/counties";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Select } from "@/components/ui/select";

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState<RegisterInput>({
    email: "", password: "", fullName: "", role: "FARMER",
    phone: "", county: "", location: "", shopName: "", businessName: "",
  });
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const set = (k: keyof RegisterInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.value });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrors([]);
    setBusy(true);
    try {
      // Only send the fields that belong to the chosen role.
      const { role } = form;
      await register({
        email: form.email, password: form.password, fullName: form.fullName, role,
        phone: form.phone, location: form.location,
        ...(role !== "BUYER" ? { county: form.county } : {}),
        ...(role === "AGROVET" ? { shopName: form.shopName } : {}),
        ...(role === "BUYER" ? { businessName: form.businessName } : {}),
      });
      router.push("/dashboard");
    } catch (err) {
      setErrors(err instanceof ApiError ? err.messages : ["Something went wrong. Try again."]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-6">
      <h1 className="text-2xl font-bold text-green-800">Create account</h1>
      <form onSubmit={onSubmit} className="space-y-4">
        <Select
          label="I am a"
          name="role"
          value={form.role}
          onChange={set("role")}
          options={["FARMER", "BUYER", "AGROVET"]}
        />
        <Input label="Full name" name="fullName" value={form.fullName} onChange={set("fullName")} required />
        <Input label="Email" name="email" type="email" value={form.email} onChange={set("email")} required />
        <PasswordInput label="Password" name="password" value={form.password} onChange={set("password")} hint="At least 8 characters" required />
        <Input label="Phone (optional)" name="phone" value={form.phone} onChange={set("phone")} hint="e.g. 0712345678" />
        {form.role !== "BUYER" && (
          <Select
            label="County"
            name="county"
            value={form.county}
            onChange={set("county")}
            options={KENYA_COUNTIES}
            placeholder="Select your county"
            required
          />
        )}
        {form.role === "AGROVET" && (
          <Input label="Shop name" name="shopName" value={form.shopName} onChange={set("shopName")} required />
        )}
        {form.role === "BUYER" && (
          <Input label="Business name (optional)" name="businessName" value={form.businessName} onChange={set("businessName")} />
        )}
        {errors.length > 0 && (
          <ul className="list-disc space-y-1 rounded bg-red-50 p-2 pl-6 text-sm text-red-700">
            {errors.map((m) => <li key={m}>{m}</li>)}
          </ul>
        )}
        <Button type="submit" loading={busy} className="w-full">Create account</Button>
      </form>
      <p className="text-sm text-gray-600">
        Already registered? <Link href="/login" className="text-green-700 underline">Log in</Link>
      </p>
    </main>
  );
}
