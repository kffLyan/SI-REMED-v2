"use client";

import { InputHTMLAttributes, forwardRef } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

// forwardRef digunakan agar komponen ini bisa difokuskan (focused) secara programatik jika diperlukan
export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className, ...props }, ref) => {
    return (
      <div className="space-y-1.5">
        {label && (
          <label className="block text-[11px] font-black text-ink uppercase tracking-wider">
            {label}
          </label>
        )}
        <input
          ref={ref}
          className={`input-bold ${
            error 
              ? "border-cherry focus:ring-2 focus:ring-cherry/50" 
              : ""
          } ${className || ""}`}
          {...props}
        />
        {/* Animasi halus saat error muncul */}
        {error && (
          <p className="text-[10px] font-bold text-cherry flex items-center gap-1 animate-fade-in">
            {error}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";