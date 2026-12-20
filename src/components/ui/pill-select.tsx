import * as Select from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { useId } from "react";
import { cn } from "@/lib/utils";

type PillSelectProps = {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  labelClassName?: string;
  triggerClassName?: string;
  dark?: boolean;
};

export function PillSelect({
  label, value, onValueChange, options, placeholder, required, disabled,
  className, labelClassName, triggerClassName, dark = false,
}: PillSelectProps) {
  const id = useId();
  return <div className={cn("min-w-0", className)}>
    <label htmlFor={id} className={cn("mb-1.5 block text-sm font-medium", labelClassName)}>{label}</label>
    <Select.Root value={value} onValueChange={onValueChange} required={required} disabled={disabled}>
      <Select.Trigger id={id} className={cn(
        "group flex min-h-11 w-full min-w-0 items-center justify-between gap-3 rounded-full border px-4 text-left text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-55 [&>span:first-child]:truncate",
        dark
          ? "border-[#456357] bg-[#142b22] text-[#f3f6f3] focus-visible:outline-[#e1bb72]"
          : "border-[#d7e2db] bg-[#f4f8f5] text-[#24352c] hover:border-[var(--brand)]/45 hover:bg-[var(--brand-soft)] focus-visible:outline-[var(--brand)] data-[placeholder]:text-[#65736b]",
        triggerClassName,
      )}>
        <Select.Value placeholder={placeholder} />
        <Select.Icon asChild><ChevronDown aria-hidden="true" className={cn("size-4 shrink-0 transition-transform group-data-[state=open]:rotate-180", dark ? "text-[#e1bb72]" : "text-[var(--brand)]")} /></Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content position="popper" align="start" sideOffset={6} collisionPadding={12}
          className={cn(
            "z-[120] min-w-[var(--radix-select-trigger-width)] max-w-[var(--radix-select-content-available-width)] rounded-2xl border p-1.5 shadow-xl outline-none",
            dark ? "border-[#456357] bg-[#15271f] text-[#f3f6f3]" : "border-[#d7e2db] bg-white text-[#24352c]",
          )}>
          <Select.ScrollUpButton className="grid h-6 place-items-center"><ChevronUp aria-hidden className="size-4" /></Select.ScrollUpButton>
          <Select.Viewport className="max-h-[min(20rem,var(--radix-select-content-available-height))]">
            {options.map((option) => <Select.Item key={option.value} value={option.value}
              className={cn(
                "relative flex min-h-10 cursor-pointer items-center rounded-full py-2 pl-3.5 pr-10 text-sm outline-none",
                dark
                  ? "data-[highlighted]:bg-white/10 data-[state=checked]:text-[#e1bb72]"
                  : "data-[highlighted]:bg-[#edf3ef] data-[state=checked]:bg-[var(--brand-soft)] data-[state=checked]:text-[var(--brand)]",
              )}>
              <Select.ItemText>{option.label}</Select.ItemText>
              <Select.ItemIndicator className="absolute right-3.5"><Check aria-hidden="true" className="size-4" /></Select.ItemIndicator>
            </Select.Item>)}
          </Select.Viewport>
          <Select.ScrollDownButton className="grid h-6 place-items-center"><ChevronDown aria-hidden className="size-4" /></Select.ScrollDownButton>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  </div>;
}
