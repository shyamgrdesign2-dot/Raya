import type { ComponentProps, ReactNode } from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const alertVariants = cva("raya-alert", {
  variants: {
    variant: {
      default: "",
      info: "",
      success: "raya-alert--success",
      warning: "raya-alert--warning",
      destructive: "raya-alert--error",
      error: "raya-alert--error",
      ai: "raya-alert--ai",
    },
  },
  defaultVariants: { variant: "default" },
})

type AlertProps = ComponentProps<"div"> & VariantProps<typeof alertVariants> & { icon?: ReactNode }

function Alert({ className, variant, icon, children, ...props }: AlertProps) {
  return (
    <div data-slot="alert" role="alert" className={cn(alertVariants({ variant }), className)} {...props}>
      {icon && <span data-slot="alert-icon" aria-hidden="true">{icon}</span>}
      {children}
    </div>
  )
}

function AlertTitle(props: ComponentProps<"div">) {
  return <div data-slot="alert-title" {...props} />
}

function AlertDescription(props: ComponentProps<"div">) {
  return <div data-slot="alert-description" {...props} />
}

export { Alert, AlertTitle, AlertDescription }
