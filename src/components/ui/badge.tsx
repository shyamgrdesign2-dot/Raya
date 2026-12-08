import type { ComponentProps } from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"
import { cn } from "@/lib/utils"

const badgeVariants = cva("raya-tag", {
  variants: {
    variant: {
      default: "raya-tag--primary",
      primary: "raya-tag--primary",
      secondary: "",
      neutral: "",
      destructive: "raya-tag--error",
      error: "raya-tag--error",
      success: "raya-tag--success",
      warning: "raya-tag--warning",
      info: "raya-tag--info",
      ai: "raya-tag--ai",
      count: "raya-tag--count",
      outline: "",
      ghost: "",
      link: "",
    },
  },
  defaultVariants: { variant: "default" },
})

function Badge({ className, variant = "default", asChild = false, ...props }:
  ComponentProps<"span"> & VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"

  return <Comp data-slot="badge" data-variant={variant} className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
