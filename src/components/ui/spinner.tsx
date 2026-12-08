import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"
import { RayaLoader, type RayaLoaderSize, type RayaLoaderState } from "./raya-loader"

type SpinnerProps = ComponentProps<"span"> & {
  size?: RayaLoaderSize
  state?: RayaLoaderState
  tone?: "ai" | "current"
}

function Spinner({
  className,
  size = 16,
  state = "working",
  tone = "current",
  "aria-label": label = "Loading",
  ...props
}: SpinnerProps) {
  return (
    <span data-slot="spinner" role="status" aria-label={label} className={cn("raya-spinner", className)} {...props}>
      <RayaLoader size={size} state={state} tone={tone} />
    </span>
  )
}

export { Spinner }
