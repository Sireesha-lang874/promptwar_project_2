import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold tracking-wide border",
  {
    variants: {
      variant: {
        default: "bg-[#EDE1FF] text-[#452568] border-[#DCC8FA]",
        blush: "bg-[#FCEAF3] text-[#6F45A8] border-[#F8D7E9]",
        success: "bg-[#DCFCE7] text-[#146C43] border-[#BBF7D0]",
        warning: "bg-[#FEF3C7] text-[#9A3412] border-[#FDE68A]",
        critical: "bg-[#FEE2E2] text-[#B91C1C] border-[#FECACA]",
        neutral: "bg-slate-100 text-slate-700 border-slate-200",
        simulated: "bg-[#FCEAF3] text-[#452568] border-[#6F45A8]/40 border-dashed",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
