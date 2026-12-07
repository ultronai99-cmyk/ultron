"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface UltronButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "destructive" | "glass";
  size?: "sm" | "md" | "lg";
}

export function UltronButton({
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: UltronButtonProps) {
  const variantClasses: Record<
    NonNullable<UltronButtonProps["variant"]>,
    string
  > = {
    primary:
      "bg-gradient-to-r from-[#FF7A1A] via-[#FFB067] to-[#FF7A1A] text-[#060912] font-semibold shadow-[0_6px_22px_rgba(255,122,26,0.34)] hover:brightness-105 active:scale-[0.98]",
    secondary:
      "bg-white text-[#0E1424] border border-[#E3E6EF] font-semibold hover:bg-[#F7F8FC] shadow-sm active:scale-[0.98]",
    destructive:
      "border-[1.5px] border-[#DC2626] bg-[#DC2626]/10 text-[#DC2626] font-semibold hover:bg-[#DC2626] hover:text-white active:scale-[0.98]",
    glass:
      "border border-[var(--border)] bg-white/5 text-white hover:bg-white/10 active:scale-[0.98]",
  };

  const sizeClasses: Record<NonNullable<UltronButtonProps["size"]>, string> = {
    sm: "h-8 px-3 text-xs rounded-full",
    md: "h-10 px-4 text-sm rounded-full",
    lg: "h-11 px-5 text-sm rounded-full",
  };

  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer",
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
