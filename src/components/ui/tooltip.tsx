import { RayaThemeScope } from "@/app/providers/raya-theme-provider"
import * as React from "react"
import { cn } from "@/lib/utils"
import { Tooltip as TooltipPrimitive } from "radix-ui"

function TooltipProvider({
  delayDuration = 400,
  skipDelayDuration = 300,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Provider>) {
  return (
    <TooltipPrimitive.Provider
      data-slot="tooltip-provider"
      delayDuration={delayDuration}
      skipDelayDuration={skipDelayDuration}
      {...props}
    />
  )
}

function Tooltip({
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Root>) {
  // Self-provided (8 Dec 2026): the app has no root TooltipProvider, so a Tooltip outside an explicit provider crashed the page.
  // Each Tooltip brings its own provider (the current shadcn pattern); an outer provider's delays still apply to its own tree.
  return <TooltipProvider>
    <TooltipPrimitive.Root data-slot="tooltip" {...props} />
  </TooltipProvider>
}

function TooltipTrigger({
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Trigger>) {
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />
}

function TooltipContent({
  className,
  collisionPadding = 8,
  sideOffset = 8,
  children,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Content>) {
  return (
    <TooltipPrimitive.Portal>
      <RayaThemeScope className="raya-overlay-theme">
        <TooltipPrimitive.Content
          data-slot="tooltip-content"
          collisionPadding={collisionPadding}
          sideOffset={sideOffset}
          className={cn(
            "raya-tooltip",
            className
          )}
          {...props}
        >
          {children}
          <TooltipPrimitive.Arrow className="raya-tooltip__arrow" width={10} height={5} />
        </TooltipPrimitive.Content>
      </RayaThemeScope>
    </TooltipPrimitive.Portal>
  )
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider }
