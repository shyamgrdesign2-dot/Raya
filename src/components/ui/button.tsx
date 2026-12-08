import type { ComponentProps } from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"
import { cn } from "@/lib/utils"

const buttonVariants = cva("raya-button", {
  variants: {
    variant: {
      default: "raya-button--solid",
      solid: "raya-button--solid",
      tonal: "raya-button--tonal",
      destructive: "raya-button--solid raya-button--error",
      outline: "raya-button--outline",
      secondary: "raya-button--tonal",
      ghost: "raya-button--ghost",
      link: "raya-button--link",
    },
    size: {
      default: "",
      md: "",
      xs: "raya-button--xs",
      sm: "raya-button--sm",
      lg: "raya-button--lg",
      icon: "raya-button--icon",
      "icon-xs": "raya-button--xs raya-button--icon",
      "icon-sm": "raya-button--sm raya-button--icon",
      "icon-lg": "raya-button--lg raya-button--icon",
    },
  },
  defaultVariants: { variant: "default", size: "default" },
})

type ButtonTheme = "primary" | "neutral" | "error" | "success" | "warning" | "ai"

type ButtonProps = ComponentProps<"button"> & VariantProps<typeof buttonVariants> & {
  asChild?: boolean
  theme?: ButtonTheme
}

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  theme,
  type,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button"
  const tone = theme ?? (variant === "destructive" ? "error" :
    variant === "outline" || variant === "secondary" || variant === "ghost" ? "neutral" : "primary")

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      data-tone={tone}
      className={cn(buttonVariants({ variant, size }), className)}
      type={asChild ? undefined : type}
      {...props}
    />
  )
}

export { Button, buttonVariants, type ButtonProps, type ButtonTheme }
