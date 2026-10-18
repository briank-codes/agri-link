export function kes(value: string | number | null | undefined): string {
  const n = Number(value ?? 0);
  return new Intl.NumberFormat("en-KE", { style: "currency", currency: "KES" }).format(n);
}
