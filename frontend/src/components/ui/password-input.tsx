"use client";

import { useState } from "react";
import type { InputHTMLAttributes } from "react";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { label: string; hint?: string };

export function PasswordInput({ label, hint, id, className = "", ...rest }: Props) {
  const [visible, setVisible] = useState(false);
  const inputId = id ?? rest.name;
  return (
    <div className="space-y-1">
      <label htmlFor={inputId} className="block text-sm font-medium text-gray-700">
        {label}
      </label>
      <div className="relative">
        <input
          id={inputId}
          {...rest}
          type={visible ? "text" : "password"}
          className={`w-full rounded-md border border-gray-300 py-2 pl-3 pr-16 text-sm text-gray-900 focus:border-green-700 focus:outline-none ${className}`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded px-2 py-1 text-xs font-medium text-green-800 hover:bg-gray-100"
        >
          {visible ? "Hide" : "Show"}
        </button>
      </div>
      {hint && <p className="text-xs text-gray-500">{hint}</p>}
    </div>
  );
}
