# Onboarding: the business card, and every way in

11 Nov 2026. Mothi: "visually show first time users with interactive cards, how raya is understanding your business and letting u build a tailor made crm for your needs. take inputs multimodal by both chat & voice based. and allow users to drop any unstructured data like docs, csv, images".

The onboarding itself is in `build-your-crm-2026-11-11.md`. The match against the call is in `suraj-match-2026-11-11.md`.

Prototype. Demo data in the browser. No backend, no model. Nothing is committed.

## 1. The cards a first-time user sees

| Card | What it shows | What you can do on it |
|---|---|---|
| Raya's plan | The steps Raya is taking, with the one it is on | Watch it move |
| What its pages say | The facts found on your company's site, each with its page | Yes, that is us. Or Not quite |
| Your business, as Raya understands it | 1 row per thing Raya needs to know: the answer, where it came from, what Raya adds because of it. A bar shows "3 of 4 known". A row it does not know says so | Change any row in place |
| A question | Each option says which problem it solves and what it adds. Some are ticked as suggestions | Tap, or press a letter, then Enter |
| Files | Each file you dropped, and what Raya could do with it | Read it |
| Your setup | 1 row per change. A list shows its fields as chips. A follow-up job shows its steps in order as chips | Untick what you do not want |
| The go-ahead | What will be built, with Build it and Not now | Build, put off, or Undo after |

The business card is new. It replaces a list of sentences. It fills in as the conversation goes: a row you answer later moves from "Not known yet" to its answer.

## 2. Ways in

| Way | How | Real or not |
|---|---|---|
| Type | The box, on every step | Real |
| Voice | The mic in the box. It writes what you say into the box. You send it | Real in Chrome, through the browser's own speech recognition. Other browsers get "Dictation needs Chrome" |
| A sheet | Drop, attach or paste a CSV or TSV | Real. Columns become fields, rows become records |
| A text doc | Drop a .txt, .md or .json | Real. It is read like something you said, and each row of the business card names the file |
| A PDF or Word file | Drop it | Not read. Raya keeps the name and says so |
| An image | Drop it | Not read. Raya keeps the name and says so |

The box has 1 attach button. The line under it says: "Type it, say it with the mic, or drop a file."

Raya never claims to have read a file it could not. A PDF, a Word file and an image need a parser or a model that can see. The prototype has neither.

## 3. Where each answer came from

Every row of the business card names its source, so a wrong read is easy to spot.

| Source | The row says |
|---|---|
| Your company's site | From "Per seat" on the pricing page |
| A file you dropped | From "by usage" in how-we-sell.md |
| Your own words | From "free trial" |
| An answer you picked | You said so |

## 4. Evidence, 11 Nov 2026

`BASE=http://localhost:5175/ node tests/build.test.mjs`: 58 of 58. 5 of them cover this:

- The box takes typing, the mic and files, and says so.
- A text doc is read, and each row names the file it came from.
- An image and a PDF are kept by name, and Raya says it cannot read them.
- Nothing is taken from a file Raya could not read.
- A dropped sheet is read as a sheet, and its rows and new field join the setup.

`tests/build-system.test.mjs`: 14 of 14, over 26 states at 2 widths, the dropped-files state included.

The sample files are in `tests/fixtures/drop`. The image and the PDF there are 4 bytes each, not real ones.

## 5. Not built

| Shown | Not built |
|---|---|
| The mic writes into the box | A voice conversation. Raya does not speak, and it does not listen on its own |
| Voice is checked by the control being there | A test that speaks. The suite cannot drive a microphone |
| Text docs are read by patterns | Reading meaning. A doc that says it another way is not understood |
| PDF, Word and images are kept by name | Reading them |
| 1 sheet at a time | Several sheets in 1 build |
| A text doc is read up to 20,000 characters | Longer docs |
