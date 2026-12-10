import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => {
  return (
    <input
      type={type}
      className={cn(
        "flex min-h-[44px] w-full rounded-xl border border-[#DCC8FA] bg-white px-3.5 py-2 text-sm text-[#292235] placeholder:text-[#665B72]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F45A8] disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        "flex min-h-[100px] w-full rounded-xl border border-[#DCC8FA] bg-white px-3.5 py-2.5 text-sm text-[#292235] placeholder:text-[#665B72]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F45A8] disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Textarea.displayName = "Textarea";

export const NativeSelect = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => {
  return (
    <select
      className={cn(
        "flex min-h-[44px] w-full rounded-xl border border-[#DCC8FA] bg-white px-3.5 py-2 text-sm text-[#292235] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F45A8] disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      ref={ref}
      {...props}
    >
      {children}
    </select>
  );
});
NativeSelect.displayName = "NativeSelect";

export function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("animate-pulse rounded-xl bg-[#EDE1FF]/70", className)}
      {...props}
    />
  );
}
