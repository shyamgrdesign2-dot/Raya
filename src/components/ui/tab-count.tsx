/* TabCount: the count beside a tab label, drawn as a small pill tag (after the HMS reference). Neutral at rest; inside a selected
   tab it takes the active tab's ink (tab-count.css). Use it for every new tab set. */
export function TabCount({ value, label }: { value: number | string; label?: string }) {
  return <span data-tab-count="" aria-label={label}>{value}</span>
}
