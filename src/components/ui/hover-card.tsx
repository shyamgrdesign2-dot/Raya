import { RayaThemeScope } from "@/app/providers/raya-theme-provider"
import * as React from "react"
import { cn } from "@/lib/utils"
import { HoverCard as HoverCardPrimitive } from "radix-ui"

function HoverCard({
  ...props
}: React.ComponentProps<typeof HoverCardPrimitive.Root>) {
  return <HoverCardPrimitive.Root data-slot="hover-card" {...props} />
}

function HoverCardTrigger({
  ...props
}: React.ComponentProps<typeof HoverCardPrimitive.Trigger>) {
  return (
    <HoverCardPrimitive.Trigger data-slot="hover-card-trigger" {...props} />
  )
}

function HoverCardContent({
  className,
  children,
  align = "center",
  collisionPadding = 8,
  sideOffset = 4,
  ...props
}: React.ComponentProps<typeof HoverCardPrimitive.Content>) {
  return (
    <HoverCardPrimitive.Portal data-slot="hover-card-portal">
      <RayaThemeScope className="raya-overlay-theme">
        <HoverCardPrimitive.Content
          data-slot="hover-card-content"
          align={align}
          collisionPadding={collisionPadding}
          sideOffset={sideOffset}
          className={cn(
            "raya-popover",
            className
          )}
          {...props}
        >
          {children}
          <HoverCardPrimitive.Arrow className="raya-popover__arrow" width={10} height={5} />
        </HoverCardPrimitive.Content>
      </RayaThemeScope>
    </HoverCardPrimitive.Portal>
  )
}

export { HoverCard, HoverCardTrigger, HoverCardContent }
