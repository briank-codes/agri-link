import type { InputHTMLAttributes } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string };

export function Input({ label, hint, id, className = "", ...rest }: Props) {
  const inputId = id ?? rest.name;
  return (
    <div className="space-y-1">
      <label htmlFor={inputId} className="block text-sm font-medium text-gray-700">
        {label}
      </label>
      <input
        id={inputId}
        {...rest}
        className={`w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-green-700 focus:outline-none ${className}`}
      />
      {hint && <p className="text-xs text-gray-500">{hint}</p>}
    </div>
  );
}
