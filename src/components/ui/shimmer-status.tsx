/* Live status text for an agent at work ("Thinking", "Searching", "Writing"): the word shimmers in the AI colours and 3 dots
   pulse after it. Used in the thread's answer head while a reply is pending. Still under prefers-reduced-motion.
   announce false: inside a control that already names it (the work log toggle), so no live region and the word stays readable. */
export function ShimmerStatus({ label, announce = true }: { label: string; announce?: boolean }) {
  return (
    <span data-shimmer-status="" role={announce ? 'status' : undefined} aria-label={announce ? label : undefined}>
      <span data-shimmer-status-text="" aria-hidden={announce ? 'true' : undefined}>{label}</span>
      <span data-shimmer-status-dots="" aria-hidden="true"><i /><i /><i /></span>
    </span>
  )
}
