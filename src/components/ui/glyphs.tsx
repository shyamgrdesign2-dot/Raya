import { threadShell } from "@/app/flags"
import type { ComponentProps } from "react"
import { Icon, type IconName, type IconProps, type IconSize, type IconVariant } from "@/components/icons"
import { cn } from "@/lib/utils"

type GlyphProps = Omit<IconProps, "name"> & { "data-icon"?: "inline-start" | "inline-end" }

function glyph(name: IconName, variant?: IconVariant) {
  return function Glyph({ "data-icon": position, ...props }: GlyphProps) {
    return <Icon size="sm" variant={variant} data-icon-position={position} {...props} name={name} />
  }
}

const ArrowDownIcon = glyph("down")
const ArrowLeft = glyph("left")
const ArrowRight = glyph("arrowR")
const CheckIcon = glyph("check", "bold")
const ChevronDownIcon = glyph("chev")
const ChevronLeftIcon = glyph("prev")
const ChevronRightIcon = glyph("right")
const ChevronUpIcon = glyph("chevUp")
const ChevronRight = ChevronRightIcon
const CircleCheckIcon = glyph("checkCircle", "bold")
const CopyIcon = glyph("copy")
const GripVerticalIcon = glyph("drag")
const InfoIcon = glyph("info", "bold")
const MinusIcon = glyph("minus")
const MoreIcon = glyph("more", "bold")
const OctagonXIcon = glyph("close-square", "bold")
const PanelLeftIcon = glyph("sidebar")
const SearchIcon = glyph("search")
const TriangleAlertIcon = glyph("warn", "bold")
const XIcon = glyph("x")

/* Drawer, sheet and dialog close (Dec 2026, the HMS reference rule): the user-supplied Iconsax Close Square, bold, verbatim path.
   A filled rounded square with the X cut out, in currentColor. Small inline dismisses keep the plain linear X (XIcon). */
const OVERLAY_CLOSE_PX: Record<IconSize, number> = { xs: 14, sm: 16, md: 20, lg: 24 }
function OverlayCloseIcon({ size = "md", className }: { size?: IconSize; className?: string }) {
  const px = OVERLAY_CLOSE_PX[size]
  // Thread shell (9 Dec 2026, client: "like Claude"): every overlay close is the plain X, one weight and size everywhere.
  if (threadShell) return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor"
    strokeWidth={1.75} strokeLinecap="round" focusable="false" aria-hidden="true" className={cn("shrink-0", className)} data-icon="overlay-x">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width={px} height={px} fill="none" focusable="false" aria-hidden="true"
    className={cn("shrink-0", className)} data-icon="close-square" data-variant="bold">
    <path fill="currentColor" d="M16.19 2H7.81C4.17 2 2 4.17 2 7.81V16.18C2 19.83 4.17 22 7.81 22H16.18C19.82 22 21.99 19.83 21.99 16.19V7.81C22 4.17 19.83 2 16.19 2ZM15.36 14.3C15.65 14.59 15.65 15.07 15.36 15.36C15.21 15.51 15.02 15.58 14.83 15.58C14.64 15.58 14.45 15.51 14.3 15.36L12 13.06L9.7 15.36C9.55 15.51 9.36 15.58 9.17 15.58C8.98 15.58 8.79 15.51 8.64 15.36C8.35 15.07 8.35 14.59 8.64 14.3L10.94 12L8.64 9.7C8.35 9.41 8.35 8.93 8.64 8.64C8.93 8.35 9.41 8.35 9.7 8.64L12 10.94L14.3 8.64C14.59 8.35 15.07 8.35 15.36 8.64C15.65 8.93 15.65 9.41 15.36 9.7L13.06 12L15.36 14.3Z" />
  </svg>
}

function SelectionDot({ className, ...props }: ComponentProps<"span">) {
  return <span aria-hidden="true" className={cn("raya-selection-dot", className)} {...props} />
}

export {
  ArrowDownIcon,
  ArrowLeft,
  ArrowRight,
  CheckIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRight,
  ChevronRightIcon,
  ChevronUpIcon,
  CircleCheckIcon,
  CopyIcon,
  GripVerticalIcon,
  InfoIcon,
  MinusIcon,
  MoreIcon,
  OctagonXIcon,
  OverlayCloseIcon,
  PanelLeftIcon,
  SearchIcon,
  SelectionDot,
  TriangleAlertIcon,
  XIcon,
}
