import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export function DialogContent({ children, className, aboveSheet = false }: { children: ReactNode; className?: string; aboveSheet?: boolean }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className={cn("fixed inset-0 bg-[#10231c]/45 backdrop-blur-[3px] data-[state=open]:animate-fade-in", aboveSheet ? "z-[80]" : "z-50")} />
      <DialogPrimitive.Content className={cn("fixed left-1/2 top-1/2 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-white/60 bg-white p-6 shadow-2xl outline-none", aboveSheet ? "z-[81]" : "z-50", className)}>
        {children}
        <DialogPrimitive.Close className="absolute right-4 top-4 rounded-full p-1.5 text-[#718078] transition hover:bg-[#f0f3f1] hover:text-[#24352e]" aria-label="Close"><X className="size-4" /></DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export function DialogHeader({ title, description }: { title: string; description: string }) {
  return <div className="mb-6 pr-8"><DialogPrimitive.Title className="font-display text-xl font-semibold text-[#17271f]">{title}</DialogPrimitive.Title><DialogPrimitive.Description className="mt-1.5 text-sm leading-6 text-[#6b7771]">{description}</DialogPrimitive.Description></div>;
}
