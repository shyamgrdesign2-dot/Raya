import { FALLIBLE } from '../../data'
import './fallible-note.css'

/* The safety note under every chat box: the AI shield (rounded bulk ai-shield) and 1 line, tiny and faint on purpose.
   1 component for Home, a thread and an agent chat, so the note reads the same everywhere. */
export function FallibleNote({ className }) {
  return (
    <p data-fallible-note="" className={className}>
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" aria-hidden="true" focusable="false">
        <path opacity=".4" d="M20.92 6.73 20.9 11.12c0 4.89-3.55 9.47-8.4 10.81-.33.09-.69.09-1.02 0C6.63 20.59 3.08 16.01 3.08 11.12V6.73c0-.82.63-1.75 1.39-2.06l5.57-2.28a5.2 5.2 0 0 1 3.91 0l5.57 2.28c.77.31 1.4 1.24 1.4 2.06Z" fill="currentColor" />
        <path d="m15.81 12.36-1.13.31a2.85 2.85 0 0 0-2.01 2.01l-.31 1.13c-.1.38-.63.38-.72 0l-.31-1.13a2.85 2.85 0 0 0-2.01-2.01l-1.13-.31c-.38-.1-.38-.63 0-.72l1.13-.31a2.85 2.85 0 0 0 2.01-2.01l.31-1.13c.1-.38.63-.38.72 0l.31 1.13a2.85 2.85 0 0 0 2.01 2.01l1.13.31c.38.1.38.63 0 .72Z" fill="currentColor" />
      </svg>
      {FALLIBLE}
    </p>
  )
}
