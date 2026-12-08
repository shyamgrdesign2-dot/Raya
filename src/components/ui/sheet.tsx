import { RayaThemeScope } from "@/app/providers/raya-theme-provider"
import * as React from "react"
import { cn } from "@/lib/utils"
import { Icon, type IconName } from "@/components/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { OverlayCloseIcon } from "@/components/ui/glyphs"
import { Dialog as SheetPrimitive } from "radix-ui"

function Sheet({ ...props }: React.ComponentProps<typeof SheetPrimitive.Root>) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />
}

function SheetTrigger({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Trigger>) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetClose({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Close>) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />
}

function SheetPortal({
  children,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Portal>) {
  return (
    <SheetPrimitive.Portal {...props}>
      <RayaThemeScope className="raya-overlay-theme">{children}</RayaThemeScope>
    </SheetPrimitive.Portal>
  )
}

function SheetOverlay({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Overlay>) {
  return (
    <SheetPrimitive.Overlay
      data-slot="sheet-overlay"
      className={cn(
        "raya-overlay",
        className
      )}
      {...props}
    />
  )
}

function SheetContent({
  className,
  children,
  side = "right",
  showCloseButton = true,
  showOverlay = true,
  expand,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Content> & {
  side?: "top" | "right" | "bottom" | "left"
  showCloseButton?: boolean
  showOverlay?: boolean
  /* Drawers that also live as a full page pass this: a linear expand icon beside the close opens it. Most drawers have none. */
  expand?: { label?: string; onSelect: () => void }
}) {
  const expandLabel = expand?.label ?? "Open full page"
  return (
    <SheetPortal>
      {showOverlay && <SheetOverlay />}
      <SheetPrimitive.Content
        data-slot="sheet-content"
        data-side={side}
        className={cn(
          "raya-sheet",
          className
        )}
        {...props}
      >
        {children}
        {/* Every drawer (the HMS reference rule): its own header, and top right an optional expand then the close, both tonal tiles. */}
        {(showCloseButton || expand) && <div data-slot="sheet-actions" className="raya-overlay-actions">
          {expand && <button type="button" data-slot="sheet-expand" className="raya-overlay-close" aria-label={expandLabel} title={expandLabel} onClick={expand.onSelect}>
            <Icon name="expand" size="md" variant="linear" />
          </button>}
          {showCloseButton && <SheetPrimitive.Close data-slot="sheet-close" className="raya-overlay-close" title="Close">
            <OverlayCloseIcon size="md" />
            <span className="sr-only">Close</span>
          </SheetPrimitive.Close>}
        </div>}
      </SheetPrimitive.Content>
    </SheetPortal>
  )
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      className={cn("raya-overlay-header", className)}
      {...props}
    />
  )
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn("raya-overlay-footer", className)}
      {...props}
    />
  )
}

/* Drawer title (8 Dec 2026 review): an optional icon tile, then the heading. The description sits beside it as an info tip. */
function SheetTitle({
  className,
  icon,
  children,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Title> & { icon?: IconName }) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn("raya-overlay-title", className)}
      {...props}
    >
      {icon && <span data-slot="sheet-title-icon" aria-hidden="true"><Icon name={icon} size="sm" variant="bulk" /></span>}
      {children}
    </SheetPrimitive.Title>
  )
}

/* Drawer description (8 Dec 2026 review: "it's not necessary that the drawer should have a subtext"). By default it is an info
   icon beside the title; hovering or focusing it shows the text in a tooltip. Screen readers still get it as the dialog's
   description. variant="text" keeps the old visible line for the rare drawer that needs it on screen. */
function SheetDescription({
  className,
  variant = "tip",
  children,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Description> & { variant?: "tip" | "text" }) {
  if (variant === "text") return (
    <SheetPrimitive.Description data-slot="sheet-description" className={cn("raya-overlay-description", className)} {...props}>
      {children}
    </SheetPrimitive.Description>
  )
  return <>
    <SheetPrimitive.Description data-slot="sheet-description" className="sr-only" {...props}>{children}</SheetPrimitive.Description>
    <Tooltip>
      <TooltipTrigger asChild>
        <button type="button" data-slot="sheet-info" aria-hidden="true" tabIndex={-1} className={className}>
          <Icon name="info" size="sm" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" align="start">{children}</TooltipContent>
    </Tooltip>
  </>
}

/* Drawer header, HMS reference pattern (8 Dec 2026): a back button on the far left (it closes this drawer, or returns to the
   drawer underneath when stacked), a full-height divider, then the icon tile, the title and its info tip. Drawers using it pass
   showCloseButton={false}, so there is no close or expand at the top right. */
function SheetNavHeader({
  onBack,
  backLabel = "Back",
  icon,
  title,
  description,
  actions,
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "title"> & {
  onBack: () => void
  backLabel?: string
  icon?: IconName
  title: React.ReactNode
  description?: React.ReactNode
  actions?: React.ReactNode
}) {
  // 8 Dec 2026 (user): the nav header shows no title icon. The prop stays so callers keep naming the drawer's icon.
  void icon
  return (
    <div data-slot="sheet-header" data-sheet-nav-header="" className={cn("raya-overlay-header", className)} {...props}>
      <button type="button" data-slot="sheet-back" aria-label={backLabel} title={backLabel} onClick={onBack}>
        <Icon name="prev" size="md" />
      </button>
      <span data-slot="sheet-header-divider" aria-hidden="true" />
      <div data-slot="sheet-nav-title">
        <SheetTitle>{title}</SheetTitle>
        {description && <SheetDescription>{description}</SheetDescription>}
      </div>
      {actions && <div data-slot="sheet-nav-actions">{actions}</div>}
    </div>
  )
}

function SheetBody({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sheet-body" className={cn("raya-overlay-body", className)} {...props} />
}

export {
  Sheet,
  SheetBody,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetNavHeader,
  SheetTitle,
  SheetDescription,
}
