import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const ceramicButtonVariants = cva(
  // Base styles
  "group/button inline-flex flex-none shrink-0 select-none transition relative data-[disabled]:cursor-not-allowed data-[disabled]:opacity-40 data-[pending]:pointer-events-none text-start overflow-hidden justify-between before:absolute before:inset-0 before:size-full before:bg-gradient-to-b before:transition-opacity rounded-[.375rem] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0066ff]",
  {
    variants: {
      variant: {
        default:
          "text-[#2b2b34] dark:text-[#f6f6f7] before:from-transparent before:from-30% before:to-black/[0.02] dark:before:to-black/[0.12] bg-white dark:bg-[#33333e] shadow-[inset_0_1px_0.5px_0_rgba(255,255,255,0.05),0_2px_2px_-1px_rgba(0,0,0,0.06),0_4px_4px_-2px_rgba(0,0,0,0.04),0_0_0_1px_rgba(0,0,0,0.1)] dark:shadow-[inset_0_1px_0.5px_0_rgba(255,255,255,0.05),0_2px_2px_-1px_rgba(0,0,0,0.16),0_4px_4px_-2px_rgba(0,0,0,0.24),0_0_0_1px_rgba(0,0,0,0.1)] hover:bg-[#fafafb] dark:hover:bg-[#3d3d4a] hover:before:opacity-0 active:before:opacity-0",
        black:
          "relative isolate items-center justify-center font-medium transition duration-300 ease-[cubic-bezier(0.4,0.36,0,1)] before:duration-300 before:ease-[cubic-bezier(0.4,0.36,0,1)] before:transition-opacity rounded-md shadow-[0_1px_rgba(255,255,255,0.07)_inset,0_1px_3px_rgba(17,24,39,0.2)] before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-md before:bg-gradient-to-b before:from-white/20 before:opacity-50 hover:before:opacity-100 after:pointer-events-none after:absolute after:inset-0 after:-z-10 after:rounded-md after:bg-gradient-to-b after:from-white/10 after:from-[46%] after:to-[54%] after:mix-blend-overlay text-sm h-[1.875rem] px-3 ring-1 bg-gray-900 text-white ring-gray-900",
        destructive:
          "bg-[#e02e2e] text-white before:from-white/20 shadow-[inset_0_1px_1px_0_rgba(255,255,255,0.12),0_2px_2px_-1px_rgba(0,0,0,0.16),0_4px_4px_-3px_rgba(0,0,0,0.24),0_0_0_1px_#cc2929] dark:shadow-[inset_0_1px_0.5px_0_rgba(255,255,255,0.16),0_2px_2px_-1px_rgba(0,0,0,0.16),0_4px_4px_-3px_rgba(0,0,0,0.24),0_0_0_1px_rgba(0,0,0,0.12)] hover:before:opacity-0 active:before:opacity-0 focus-visible:outline-[#0066ff]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface CeramicButtonProps
  extends
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof ceramicButtonVariants> {
  asChild?: boolean;
}

const CeramicButton = React.forwardRef<HTMLButtonElement, CeramicButtonProps>(
  ({ className, variant, children, ...props }, ref) => {
    const isBlackVariant = variant === "black";

    return (
      <button
        className={cn(ceramicButtonVariants({ variant, className }))}
        ref={ref}
        {...props}
      >
        {isBlackVariant ? (
          <>
            {children}
            <svg
              viewBox="0 0 10 10"
              aria-hidden="true"
              className="ml-2 h-2.5 w-2.5 flex-none opacity-60 group-hover/button:translate-x-6 group-hover/button:opacity-0 transition duration-300 ease-[cubic-bezier(0.4,0.36,0,1)]"
            >
              <path
                fill="currentColor"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.5"
                d="m7.25 5-3.5-2.25v4.5L7.25 5Z"
              />
            </svg>
            <svg
              viewBox="0 0 10 10"
              aria-hidden="true"
              className="-ml-2.5 h-2.5 w-2.5 flex-none -translate-x-2 opacity-0 group-hover/button:translate-x-0 group-hover/button:opacity-100 transition duration-300 ease-[cubic-bezier(0.4,0.36,0,1)]"
            >
              <path
                fill="currentColor"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.5"
                d="m7.25 5-3.5-2.25v4.5L7.25 5Z"
              />
            </svg>
          </>
        ) : (
          <span
            className="flex w-full items-center self-stretch whitespace-nowrap [justify-content:inherit] p-1.5"
            aria-hidden="false"
          >
            {children}
          </span>
        )}
      </button>
    );
  }
);

CeramicButton.displayName = "CeramicButton";

export { CeramicButton, ceramicButtonVariants };
