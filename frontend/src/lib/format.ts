export function kes(value: string | number | null | undefined): string {
  const n = Number(value ?? 0);
  return new Intl.NumberFormat("en-KE", { style: "currency", currency: "KES" }).format(n);
}

export const ROLE_LABEL: Record<string, string> = {
  FARMER: "Farmer",
  BUYER: "Buyer",
  AGROVET: "Agrovet",
  ADMIN: "Admin",
};
