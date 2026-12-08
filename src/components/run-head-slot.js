import { createContext } from 'react'

/* The answer head's slot for a run's 1-line work log (Shell.jsx Answer provides it; RunCard and OutboundRunLive portal into it).
   Null outside the shell thread, or when the reply has no head. Its own module, so Outputs and OutboundRun both read it without a cycle. */
export const RunHeadSlot = createContext(null)
/* True inside a shell thread answer, head or not: the run uses the structured reply (work log) instead of the legacy chips and cards. */
export const ShellReply = createContext(false)
