# Deterministic AI in Raya

10 Nov 2026. Mothi: "is artifacts, data models, agents everything strictly following kognitos.com/deterministic-ai", then "Yes, build them".

Source: kognitos.com/deterministic-ai, read in full on 10 Nov 2026. It sets 4 tests: repeatable, traceable, replayable, honest about doubt. Its core rule: the model reads, versioned rules act, a person decides the doubtful cases.

Prototype. All data is demo data in the browser. No live model runs here.

## Where Raya stood before

| Area | Repeatable | Traceable | Replayable | Honest about doubt |
|---|---|---|---|---|
| Artifacts | Mostly | Partly | No | Partly |
| Data model | Mostly | Yes | No | Yes |
| Automations | Fixed steps yes, AI steps no | Yes | No | Partly |
| Agents | No | Partly | No | Partly |

## What was built

5 gaps, 1 shared module: `src/record.js`.

| Gap | Built | Where |
|---|---|---|
| 1. Recipe versions and replay | Each recipe has a version. Each artifact keeps what it read, a record, and its past records. Replay runs that version on the saved input | `src/artifacts.js` `RECIPE_VER`, `readRecipe`, `replayPage` |
| 2. Decision record per run | Each automation run started here keeps its input, its settings, and a record: id, rule version, input and result fingerprints | `src/pages/Automations.jsx` `recordRun`, `replayRun` |
| 3. Threshold and always-a-person | 1 level per automation. A value from an AI step is written alone only when the field is Auto and the step clears the level | `src/record.js` `writeMode`, Settings tab |
| 4. Agent versions | A change to prompt, rules from chat, tools or tuning is a new version. Each run keeps the version it ran under | `src/record.js` `withSpec`, `src/store.jsx` |
| 5. Golden tests | 1 fixed input, 1 fingerprint per recipe. A result that moves without a version bump fails | `tests/determinism.test.mjs`, `tests/golden/recipes.json` |

## How each part works

**The record.** `capture(state, fn)` runs a rule and keeps the top-level parts of state it read. The result is worked out a second time from the saved copy. So the stored output is the output of exactly the stored input.

**Fingerprints.** `hashOf` gives 8 hex characters over a value with its keys in A to Z order. It compares 2 results. It is not a security hash.

**The clock is input.** A recipe reads the time from its input, not from the machine. A deal's days in stage are the same on replay.

**Confidence is a level.** High: someone said it. Medium: inferred. Low: no evidence. It is never a model score or a percentage. This keeps the rule in `src/jobs.js` from 18 Oct 2026, and the rule that Raya never invents a number. The Kognitos page uses a percent threshold. Raya uses a level threshold: High only, Medium and up, or Never.

**Always a person.** Emails and new records wait for approval at any level. A field set to "You only" does too. A field that is not Auto goes to Approvals at any level.

**Runs show what they did.** The Runs drawer used to work out an old run again from today's data. A run started here now shows its saved input and settings.

## What a person sees

- Artifact, More, Details: a Record row. Recipe, version, input and result fingerprints, reads on record, and Replay.
- Automation, Runs, open a run: a Decision record card. Id, rule and version, the level, how many items went to a person, and Replay. Each AI step states its confidence and why.
- Automation, Settings: "When Raya is not sure" with the level, and "Always a person" with 2 locked rows.
- Agent, Settings: "Instructions, version N" with the last 5 versions, what changed, and runs per version.

## Evidence

`BASE=http://localhost:5175/ node tests/determinism.test.mjs`, 10 Nov 2026: 24 of 24 passed.

| Test | Check | Result |
|---|---|---|
| Repeatable | 11 recipes match the golden fingerprints | Pass |
| Repeatable | Same input, same result, twice | Pass |
| Repeatable | Same input, same result, with the browser clock 9 days on | Pass |
| Traceable | Every artifact carries recipe, version, both fingerprints and its input | Pass |
| Replayable | All 11 artifacts replay to the same result after a save and load | Pass |
| Replayable | After a deal closes, the old artifact still replays the same | Pass |
| Replayable | A changed result or a changed input shows as different | Pass |
| Replayable | Another recipe version, or no saved input, is refused with the reason | Pass |
| Doubt | Threshold table: 3 levels against 3 settings | Pass |
| Doubt | Auto field: written alone only when the AI step clears the level | Pass |
| Agents | Pause is not a version. A new prompt is version 2, with who and what | Pass |
| In the app | Artifact Replay says "Same result" | Pass |
| In the app | Run now, open the run, Replay says "Same result" | Pass |

The 9-day check found 1 real bug. "Promises from meetings" read the demo meetings from code, and their dates move with today. Meetings are now part of the input.

## Honesty ledger: what this does not do

| Kognitos asks | Raya today | Gap |
|---|---|---|
| Append-only records | Records live in the browser. An artifact keeps 50 records, an agent 20 versions | Needs a server |
| Replay any past decision | Only the latest read of an artifact keeps its full input. Older reads keep fingerprints | Needs a server |
| Replay any run | Automation runs live in memory for 1 session. Sample runs have no saved input | Needs a server |
| Old rule versions stay runnable | An automation keeps every version's steps. A recipe keeps only its current code, so an artifact from an older recipe version is refused, not replayed | Needs versioned recipe code |
| Every write comes from a versioned rule | True for automations. An agent still drafts from a prompt at run time. A person approves each write | By design. Agents are versioned, not deterministic |
| Model confidence with calibration | No model. Levels come from demo evidence, fixed per record and step | Needs a live model and labelled cases |
| Shadow-mode replay of real traffic | None | Needs real traffic |
| The data model's Change names its rule | Not built. A Change has who, source and time, not a rule version | Open |
| Stable ids on replay | Change ids still use a random number | Open |

Also not captured as input: seed lists in code that do not move with the date (past deals, companies, contacts). They change only when the code does, so the recipe version covers them.

## Rules from here

1. A recipe whose result changes for the same input gets a version bump in `RECIPE_VER`. Then run the suite with `UPDATE=1`.
2. A new recipe or step reads the time from `state.clock`, never from the machine.
3. Confidence stays a level until a live model gives a score that has been checked against labelled cases.
