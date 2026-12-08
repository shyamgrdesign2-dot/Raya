/* Keycaps (8 Dec 2026, seventh review): a shortcut drawn as real keys, 1 small key per part ("⌘ K", "G T"), never as plain
   text. Styles live in src/app/styles/keycaps.css and read the --kbd-key-* tokens. */
// joined (twelfth review): 1 key for a whole chord ("⌘K"), for the top bar where 2 small keys read busy.
export function Keycaps({ keys, label, joined = false }: { keys: string; label?: string; joined?: boolean }) {
  const parts = joined ? [keys.replace(/\s+/g, '')] : keys.split(/\s+|(?<=⌘)/).filter(Boolean)
  return <span data-keycaps="" aria-label={label ?? `Shortcut ${keys}`}>
    {parts.map((part, index) => <kbd key={index} data-keycap="">{part}</kbd>)}
  </span>
}
