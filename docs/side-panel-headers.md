# Side-panel headers

Client, 9 Dec 2026: "define the header when you're opening this chat or whatever: what CTAs we need, and what should be tonal."
This is the rule for every surface that opens beside a thread. Thread shell only (`[data-thread-shell]`).

## What can open beside a thread, and how

| Panel | Opens from | Where | Closes with |
|---|---|---|---|
| **Chat column** | a card inside a chat (artifact card, file View, record link) or Ask on any page | left of the page, resizable (360 to 720px) | "Hide chat" (sidebar icon); Ask or ⌘J brings it back |
| **Artifact** (dashboard, doc, page) | artifact card in a reply; Artifacts page | main area, right of the chat column | solid × (back to the thread full width) |
| **File canvas** (CSV, table) | View on a file card | right of the thread | solid × or Esc |
| **Record** (deal, company, person) | record link in a reply or a list | right of the thread (`?peek=`) | solid × or Esc |

Rules: a sidebar link always opens its page full width and closes the chat column. The thread page itself never shrinks into
the column. Only one × is visible per panel, and the chat column never shows × while a page is beside it (it hides instead), so
the user never sees two × side by side.

## Header anatomy (one row, 52px, hairline under it)

```
[kind icon] Title  [status tag]                     [quiet icons…] [one tonal action] [⋮] [×]
            kind · owner · updated
```

| Part | Style | Notes |
|---|---|---|
| Kind icon | neutral, no tile in the chat column; title tile on full pages | tells what opened (dashboard, sheet, deal) |
| Title | 15px semibold, truncates | the object's own name |
| Status tag | **tonal tag** (neutral) | access or state: "Only you", "Shared", "Draft", "Read only" |
| Meta line | muted 12px, dot or bar separated | kind · owner · updated |
| Quiet actions | **tonal, icon only** (muted fill so they are visible), tooltip = label | at most 2 (Refresh, Download / Copy) |
| Main action | **tonal, with label** | one only: Share (artifact), Download (file canvas), Open in CRM (record) |
| ⋮ | ghost | everything else (Copy link, Details, Rename, Delete) |
| × | **solid** beside a thread: filled muted circle, full ink, 2px stroke, 32px | plain ghost × on a full page |

Never: a solid white primary in a side-panel header, two tonal buttons, labelled Refresh / Download buttons, or a × in the chat
column next to a page's ×.

## Per panel

| Panel | Tag | Quiet icons | Tonal action | ⋮ holds |
|---|---|---|---|---|
| Chat column | none (status line under title: "Ask Raya", "Working…") | History, New chat, Open full page | none | thread options (rename, pin, repeat, delete) |
| Artifact | "Only you" / "Shared" | Refresh, Download | Share | Copy link, Details, Delete |
| File canvas | none (meta: "Spreadsheet · CSV · 5 rows") | none | Download | none |
| Record | stage or status | Copy link | Open in CRM | Edit, Log activity |

Built: artifact header (`src/features/artifacts/index.jsx` `ArtifactDetailHeader`, `CloseArtifact`; `iconOnly` actions in
`src/components/patterns/page-frames.tsx`), chat column (`src/components/SideChat.jsx`, Hide chat), file canvas (CSS in
`thread-shell.css`). Record peek: to align next (`src/layouts/shell/record-peek.tsx`).
