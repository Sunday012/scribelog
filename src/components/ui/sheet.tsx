import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ChevronRight, X, type LucideIcon } from "lucide-react";
import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;

export function SheetCardTrigger({ label, icon: Icon }: { label: string; icon: LucideIcon }) {
  return (
    <SheetTrigger asChild>
      <button type="button" className="panel flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:border-[var(--brand)]! focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)] sm:px-5">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand)]"><Icon aria-hidden className="size-4" /></span>
        <span className="min-w-0 flex-1 text-sm font-semibold text-[#24352c]">{label}</span>
        <ChevronRight aria-hidden className="size-5 shrink-0 text-[var(--brand)]" />
      </button>
    </SheetTrigger>
  );
}

export function SheetContent({ title, description, children, closeDisabled, className }: {
  title: string;
  description?: string;
  children: ReactNode;
  closeDisabled?: boolean;
  className?: string;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-[70] bg-[#10231c]/45 motion-safe:animate-fade-in" />
      <DialogPrimitive.Content {...(!description ? { "aria-describedby": undefined } : {})} onOpenAutoFocus={(event) => {
        event.preventDefault();
        heading.current?.focus();
      }} className={cn("animate-sheet-in fixed inset-y-0 right-0 z-[71] flex h-dvh w-full max-w-lg flex-col border-l border-[#e3e9e5] bg-white shadow-2xl outline-none", className)}>
        <header className="relative shrink-0 border-b border-[#e3e9e5] px-5 py-5 pr-14 sm:px-6 sm:pr-16">
          <DialogPrimitive.Title ref={heading} tabIndex={-1} className="font-display text-xl font-semibold text-[#17271f] outline-none">{title}</DialogPrimitive.Title>
          {description && <DialogPrimitive.Description className="mt-1 text-sm leading-6 text-[#65736b]">{description}</DialogPrimitive.Description>}
          <SheetClose disabled={closeDisabled} className="absolute right-4 top-4 grid size-9 place-items-center rounded-full text-[#52635a] hover:bg-[#f0f3f1] focus-visible:outline-2 focus-visible:outline-[var(--brand)] disabled:opacity-50" aria-label="Close sheet">
            <X className="size-4" />
          </SheetClose>
        </header>
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
