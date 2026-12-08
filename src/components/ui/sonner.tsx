import type { CSSProperties } from "react"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { RayaThemeScope, useTheme } from "@/app/providers/raya-theme-provider"
import { CircleCheckIcon, InfoIcon, OctagonXIcon, TriangleAlertIcon } from "@/components/ui/glyphs"
import { Spinner } from "@/components/ui/spinner"

function Toaster(props: ToasterProps) {
  const { resolvedScheme } = useTheme()

  return (
    <RayaThemeScope className="raya-overlay-theme">
      <Sonner
        theme={resolvedScheme}
        position="bottom-right"
        visibleToasts={3}
        duration={4000}
        icons={{
          success: <CircleCheckIcon />,
          info: <InfoIcon />,
          warning: <TriangleAlertIcon />,
          error: <OctagonXIcon />,
          loading: <Spinner aria-hidden="true" />,
        }}
        style={{
          "--normal-bg": "var(--toast)",
          "--normal-text": "var(--toast-foreground)",
          "--normal-border": "var(--toast-border)",
          "--border-radius": "var(--raya-radius-lg)",
        } as CSSProperties}
        {...props}
      />
    </RayaThemeScope>
  )
}

export { Toaster }
