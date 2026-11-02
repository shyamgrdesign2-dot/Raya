# ADR: Conductor OSS as the workflow format, no server

> **Superseded for journeys, 19 Oct 2026:** `adr-agentic-journeys.md`. The node mapping below now applies only to mechanical custom jobs.

Date: 18 Oct 2026. Decided by: Mothi. Status: superseded the same day (see Update).

## Context
The workflow builder (custom jobs) needed a real workflow model. Mothi asked for Conductor OSS, latest release v3.32.5 (published 25 Sep 2026, github.com/conductor-oss/conductor). Raya is a frontend-only prototype by an earlier decision (16 Oct 2026). This Mac has no Docker and no Java runtime, so a Conductor server would need new installs.

## Options considered
1. Conductor format now, run a server later.
2. Run a local Conductor v3.32.5 server now (Java 21 or Docker), builder calls its REST API.
3. Conductor format only, no server. **Chosen.**

## Decision
- Every workflow is stored as a Conductor WorkflowDef (schemaVersion 2, tasks with taskReferenceName, type, inputParameters).
- Node mapping: AI step, send email, Slack message = SIMPLE workers (raya_ai_generate, raya_send_email, raya_slack_message); If/Else = SWITCH; For each = DO_WHILE; Human approval = HUMAN; Wait = WAIT; Stop if false = SWITCH with a TERMINATE default; webhook out = HTTP.
- Triggers stay Raya metadata next to the definition: Conductor starts workflows via REST, not from a trigger field.
- Runs stay simulated in the browser. The builder offers "View as Conductor JSON" (copy, download) and says no Conductor server is connected.

## Consequences
- Any workflow can be exported and registered on a Conductor server later without reshaping.
- The SIMPLE worker names are placeholders: no workers exist. A real build must implement them.
- Revisit if Raya gets a backend. Reopening this needs Mothi's call, not a session's.

## Update, 18 Oct 2026 (Mothi)
Mothi changed direction: the frontend builds a strong builder UI only, and a backend/AI engineer handles Conductor OSS. The UI shows no Conductor JSON view and no Conductor wording. The frontend keeps its own workflow model; mapping it to Conductor is the backend engineer's job. The node mapping above stays as a reference for that handoff.
