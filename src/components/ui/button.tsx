import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]/30 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-[var(--brand)] text-white shadow-sm hover:bg-[var(--brand-dark)] hover:shadow-md",
        outline: "border border-[#cfd8d2] bg-[#f7f9f7] text-[#27332f] shadow-[0_1px_1px_rgba(24,53,41,0.04)] hover:border-[var(--brand)]/35 hover:bg-[var(--brand-soft)] hover:text-[var(--brand)]",
        ghost: "text-[#59655f] hover:bg-[#edf2ee] hover:text-[#1f332b]",
        soft: "bg-[var(--brand-soft)] text-[var(--brand)] hover:bg-[var(--brand-muted)]",
      },
      size: { default: "h-10 px-4", sm: "h-8 rounded-lg px-3 text-xs", icon: "size-10 p-0" },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> { asChild?: boolean }

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
