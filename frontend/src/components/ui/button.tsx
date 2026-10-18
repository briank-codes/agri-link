import type { ButtonHTMLAttributes } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  loading?: boolean;
  variant?: "primary" | "ghost";
};

export function Button({ loading, variant = "primary", className = "", children, disabled, ...rest }: Props) {
  const styles =
    variant === "primary"
      ? "bg-green-700 text-white hover:bg-green-800"
      : "border border-gray-300 text-gray-800 hover:bg-gray-100";
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={`rounded-md px-4 py-2 text-sm font-medium transition disabled:opacity-60 ${styles} ${className}`}
    >
      {loading ? "Please wait..." : children}
    </button>
  );
}
