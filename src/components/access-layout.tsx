import { Link } from "@tanstack/react-router";
import type { InputHTMLAttributes, ReactNode } from "react";
import { ScribeMark } from "./brand-mark";

export const accessPanelClass = "rounded-2xl border border-white/15 bg-[#101e18] shadow-2xl shadow-black/25";
export const accessActionClass = "flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#e1bb72] px-4 font-semibold text-[#111b15] hover:bg-[#f2ce89] disabled:opacity-60";

export function AccessLayout({ returning, children }: { returning?: boolean; children: ReactNode }) {
  return (
    <main className="min-h-[100dvh] bg-[#0b1511] text-[#f3f6f3] [background-image:radial-gradient(ellipse_at_50%_15%,#1a3027,transparent_58%)]">
      <header className="border-b border-white/10">
        <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link to="/" className="flex items-center gap-2.5 text-sm font-semibold"><ScribeMark inverse className="size-8" />Scribe Log</Link>
          <Link to={returning ? "/login" : "/returning"} className="text-sm text-[#d8c194] underline-offset-4 hover:underline">
            {returning ? "Activate a new church" : "Existing workspace"}
          </Link>
        </div>
      </header>
      <div className="mx-auto max-w-[560px] px-5 pb-16 pt-10 sm:pt-16">
        {children}
      </div>
    </main>
  );
}

export function AccessField({ label, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return <label className="grid gap-2 text-sm font-medium text-[#dce5dd]">
    {label}
    <input {...props} className="min-h-12 w-full rounded-lg border border-[#3c5047] bg-[#14231d] px-3.5 text-base text-[#f3f6f3] outline-none placeholder:text-[#8d9d93] focus:border-[#e1bb72] focus:ring-2 focus:ring-[#e1bb72]/30" />
  </label>;
}
