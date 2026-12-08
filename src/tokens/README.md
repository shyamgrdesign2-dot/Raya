# Raya tokens

The palette comes from the approved v4.2.1 color sheet. Primitive values, semantic colors, and component aliases have their own files. New UI reads semantic or component variables inside a `data-ui="v2"` scope. This keeps the legacy application's existing color variables intact during migration.

Layout, type and motion roles are available through the Tailwind bridge. The app uses locally served Manrope and Geist Mono. Use a semantic accent for a meaningful state, and pair state color with text or an icon.

Use `--selected-foreground` for text on the selected surface. Dark muted text meets the regular surface threshold and is below the APCA label target on the darker selected surface pair.
