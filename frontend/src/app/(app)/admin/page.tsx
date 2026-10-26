"use client";

import { useCallback, useEffect, useState } from "react";
import { Alert } from "@/components/alert";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { EmptyState } from "@/components/empty-state";
import { Pagination } from "@/components/pagination";
import { RequireRole } from "@/components/require-role";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/format";
import type { AdminUser, Paginated } from "@/lib/types";

type VerifiedFilter = "" | "false" | "true";

const VERIFIED_FILTERS: { value: VerifiedFilter; label: string }[] = [
  { value: "", label: "All" },
  { value: "false", label: "Unverified" },
  { value: "true", label: "Verified" },
];

const ROLES = ["FARMER", "BUYER", "AGROVET", "ADMIN"];

function apiMessages(error: unknown): string[] {
  if (error instanceof ApiError) return error.messages;
  return [error instanceof Error ? error.message : "Something went wrong. Please try again."];
}

function AdminContent() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [meta, setMeta] = useState<Paginated<AdminUser>["meta"] | null>(null);
  const [page, setPage] = useState(1);
  const [verified, setVerified] = useState<VerifiedFilter>("false");
  const [role, setRole] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [reload, setReload] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string[] | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deactivating, setDeactivating] = useState<AdminUser | null>(null);
  const [notice, setNotice] = useState<{ variant: "error" | "success"; messages: string[] } | null>(null);

  const refresh = useCallback(() => setReload((n) => n + 1), []);

  // Wait 400ms after typing stops before searching.
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);

    const query: Record<string, string | number> = { page, limit: 20 };
    if (verified) query.isVerified = verified;
    if (role) query.role = role;
    if (search.trim()) query.search = search.trim();

    api<Paginated<AdminUser>>("/admin/users", { query })
      .then((res) => {
        if (!active) return;
        setUsers(res.data);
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
  }, [page, verified, role, search, reload]);

  async function setFlag(target: AdminUser, flag: "verify" | "active", value: boolean) {
    setBusyId(target.id);
    setNotice(null);
    try {
      await api(`/admin/users/${target.id}/${flag}`, { method: "PATCH", body: { value } });
      const what =
        flag === "verify" ? (value ? "verified" : "unverified") : value ? "reactivated" : "deactivated";
      setNotice({ variant: "success", messages: [`${target.fullName} is now ${what}.`] });
      refresh();
    } catch (e) {
      setNotice({ variant: "error", messages: apiMessages(e) });
    } finally {
      setBusyId(null);
      setDeactivating(null);
    }
  }

  return (
    <section className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-green-800">Users</h1>
        <p className="mt-1 text-sm text-gray-600">Verify new accounts and deactivate accounts that break the rules.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {VERIFIED_FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => {
              setVerified(f.value);
              setPage(1);
            }}
            className={`rounded-full px-3 py-1 text-sm font-medium ${
              verified === f.value
                ? "bg-green-700 text-white"
                : "border border-gray-300 bg-white text-gray-700 hover:bg-gray-100"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="grid gap-3 rounded-lg border border-gray-200 bg-white p-4 sm:grid-cols-2">
        <Input
          label="Search"
          placeholder="Name, email or phone"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <Select
          label="Role"
          placeholder="All roles"
          options={ROLES}
          value={role}
          onChange={(e) => {
            setRole(e.target.value);
            setPage(1);
          }}
        />
      </div>

      {notice && <Alert variant={notice.variant} messages={notice.messages} />}
      {loadError && <Alert variant="error" messages={loadError} />}
      {loading && <p className="text-sm text-gray-500">Loading users...</p>}

      {!loading && !loadError && users.length === 0 && (
        <EmptyState title="No users found" text="Try a different filter or search." />
      )}

      <div className="space-y-3">
        {users.map((u) => {
          const isMe = u.id === me?.id;
          return (
            <article key={u.id} className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-gray-900">
                    {u.fullName} {isMe && <span className="text-xs font-normal text-gray-500">(you)</span>}
                  </h2>
                  <p className="mt-1 text-sm text-gray-600">
                    {ROLE_LABEL[u.role]} · {u.email}
                    {u.phone ? ` · ${u.phone}` : ""}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">Joined {new Date(u.createdAt).toLocaleDateString()}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                      u.isVerified ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"
                    }`}
                  >
                    {u.isVerified ? "Verified" : "Unverified"}
                  </span>
                  {!u.isActive && (
                    <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-medium text-red-800">
                      Deactivated
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-gray-100 pt-3">
                {u.isVerified ? (
                  <Button
                    variant="ghost"
                    className="px-3 py-1.5"
                    loading={busyId === u.id}
                    onClick={() => setFlag(u, "verify", false)}
                  >
                    Remove verification
                  </Button>
                ) : (
                  <Button className="px-3 py-1.5" loading={busyId === u.id} onClick={() => setFlag(u, "verify", true)}>
                    Verify
                  </Button>
                )}
                {!isMe && u.role !== "ADMIN" &&
                  (u.isActive ? (
                    <Button
                      variant="danger"
                      className="px-3 py-1.5"
                      disabled={busyId === u.id}
                      onClick={() => setDeactivating(u)}
                    >
                      Deactivate
                    </Button>
                  ) : (
                    <Button
                      variant="ghost"
                      className="px-3 py-1.5"
                      loading={busyId === u.id}
                      onClick={() => setFlag(u, "active", true)}
                    >
                      Reactivate
                    </Button>
                  ))}
              </div>
            </article>
          );
        })}
      </div>

      {meta && <Pagination meta={meta} onPageChange={setPage} />}

      <ConfirmDialog
        open={Boolean(deactivating)}
        title="Deactivate this account?"
        text={`${deactivating?.fullName ?? "This user"} will no longer be able to use the platform. You can reactivate them later.`}
        confirmLabel="Yes, deactivate"
        busy={busyId !== null}
        onConfirm={() => deactivating && setFlag(deactivating, "active", false)}
        onCancel={() => {
          if (busyId === null) setDeactivating(null);
        }}
      />
    </section>
  );
}

export default function AdminPage() {
  return (
    <RequireRole roles={["ADMIN"]}>
      <AdminContent />
    </RequireRole>
  );
}