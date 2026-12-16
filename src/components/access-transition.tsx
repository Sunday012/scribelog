import { useEffect, useRef } from "react";
import { ScribeMark } from "./brand-mark";

export function AccessTransition({ message, firstName }: { message?: string; firstName?: string }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);
  return (
    <main className="grid min-h-[100dvh] place-items-center bg-[#0b1511] px-6 text-center text-[#f3f6f3]">
      <div className="flex flex-col items-center gap-6" role="status">
        {!firstName && (
          <div className="grid size-14 place-items-center rounded-2xl border border-white/15 bg-[#1a3027]">
            <ScribeMark inverse className="size-9" />
          </div>
        )}
        <h1 ref={heading} tabIndex={-1} className={firstName ? "max-w-[90vw] break-words text-3xl font-medium tracking-tight outline-none sm:text-4xl" : "text-base font-medium text-[#acbcb2] outline-none"}>
          {firstName ? <>Hi <span aria-hidden="true">👋</span>, {firstName}</> : message}
        </h1>
      </div>
    </main>
  );
}

export function workspaceFirstName(fullName: string | undefined) {
  return fullName?.trim().split(/\s+/)[0] || "there";
}

export function enterDashboard() {
  window.setTimeout(() => window.location.replace("/dashboard"), 900);
}
