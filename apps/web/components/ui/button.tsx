import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-full border bg-clip-padding text-[0.74rem] font-bold whitespace-nowrap uppercase tracking-[0.18em] transition-[background-color,border-color,color,box-shadow,transform] outline-none select-none focus-visible:border-ring focus-visible:ring-0 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "border-primary bg-accent text-primary-foreground shadow-[0_14px_28px_rgb(255_102_0_/_0.18)] hover:-translate-y-0.5 hover:bg-primary hover:shadow-[0_18px_34px_rgb(255_102_0_/_0.22)]",
        outline:
          "border-input bg-background text-foreground shadow-[0_8px_20px_rgb(16_24_40_/_0.06)] hover:bg-surface-highest",
        secondary:
          "border-border bg-secondary text-secondary-foreground shadow-[0_8px_20px_rgb(16_24_40_/_0.05)] hover:bg-surface-highest",
        ghost:
          "border-transparent bg-transparent text-foreground hover:border-border hover:bg-secondary",
        destructive:
          "border-accent bg-transparent text-accent shadow-[0_8px_20px_rgb(16_24_40_/_0.04)] hover:bg-accent hover:text-primary-foreground",
        link: "editorial-link h-auto rounded-none border-transparent bg-transparent px-0 py-0 text-foreground shadow-none hover:text-primary",
      },
      size: {
        default:
          "h-11 gap-2 px-5 has-data-[icon=inline-end]:pr-4 has-data-[icon=inline-start]:pl-4",
        xs: "h-8 gap-1.5 px-3 text-[0.68rem] has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-9 gap-1.5 px-4 text-[0.7rem] has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-13 gap-2 px-6 text-[0.78rem] has-data-[icon=inline-end]:pr-5 has-data-[icon=inline-start]:pl-5",
        icon: "size-11",
        "icon-xs": "size-8 [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-9",
        "icon-lg": "size-13",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : "button";

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
