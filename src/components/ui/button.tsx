import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F45A8] focus-visible:ring-offset-2 min-h-[44px] cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-[#6F45A8] text-white shadow-sm hover:bg-[#452568] active:scale-[0.99]",
        secondary:
          "bg-[#EDE1FF] text-[#452568] hover:bg-[#DCC8FA] border border-[#DCC8FA]",
        blush:
          "bg-[#FCEAF3] text-[#452568] hover:bg-[#F8D7E9] border border-[#F8D7E9]",
        outline:
          "border border-[#DCC8FA] bg-white text-[#292235] hover:bg-[#FFF8FC]",
        ghost: "text-[#292235] hover:bg-[#EDE1FF]/60",
        destructive:
          "bg-[#B91C1C] text-white hover:bg-[#991B1B] shadow-sm",
        success:
          "bg-[#146C43] text-white hover:bg-[#0F5132] shadow-sm",
      },
      size: {
        default: "px-5 py-2.5",
        sm: "min-h-[38px] px-3.5 py-1.5 text-xs rounded-lg",
        lg: "min-h-[50px] px-7 py-3 text-base rounded-2xl",
        icon: "h-11 w-11 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
