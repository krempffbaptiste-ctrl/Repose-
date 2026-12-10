import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "./slot";
import { cn } from "@/lib/utils";
import type { ButtonHTMLAttributes } from "react";

const baseVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium transition-all duration-200 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] cursor-pointer select-none",
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-foreground hover:opacity-90 shadow-sm",
        secondary: "bg-surface text-foreground border border-border hover:bg-surface-2",
        ghost: "text-foreground hover:bg-surface-2",
        accent: "bg-accent text-white hover:opacity-90 dark:text-ink",
        danger: "bg-danger text-white hover:opacity-90 dark:text-ink",
        link: "text-foreground underline underline-offset-4 hover:opacity-80 rounded-none",
      },
      size: { sm: "h-9 px-4 text-sm", md: "h-11 px-5 text-sm", lg: "h-13 px-7 text-base", icon: "h-10 w-10" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

/** cva + tailwind-merge so a passed className (e.g. a custom background) reliably overrides the variant. */
export function buttonVariants(opts: VariantProps<typeof baseVariants> & { className?: string } = {}) {
  const { className, ...v } = opts;
  return cn(baseVariants(v), className);
}

type Props = ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof baseVariants> & { asChild?: boolean };
export function Button({ className, variant, size, asChild, ...props }: Props) {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
