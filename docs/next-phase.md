# Recommended next phase

Nothing below starts without explicit approval.

## Phase 1 — Feasibility spike (1–2 weeks, throwaway)
Goal: a go / no-go on CEF with a measured basis. Scope and checks are listed in `docs/cef-feasibility.md#spike-plan-proposed-requires-approval`. Deliverable: a short report with build notes for Windows and Linux, a chrome-integration verdict (React view above page view), sandbox results, a codec/DRM matrix, and a first benchmark against Chrome, Edge and Brave. No production architecture is committed in this phase.

## Phase 2 — Foundations (if go)
- Repository build: CMake + CEF fetch script (pinned version, checksum), Vite UI bundle, CI for Windows + Linux.
- Core skeleton with the engine interface, SQLite schema (tabs, session, settings, bookmarks), typed IPC with generated types and validation.
- Prototype chrome migrated to talk to a mocked core; Playwright tests for the layout matrix (tab layout × sidebar mode × focus × theme × width).
- Security baseline: sandbox on, CSP for the chrome UI, update pipeline design.

## Phase 3 — Usable alpha
Tabs, navigation, omnibox, bookmarks, downloads, session restore with lazy loading, tab discarding with the safety rules, settings. Internal use only; benchmarks tracked per commit.

## Decisions needed from the owner first
1. Approve or amend the spike scope, and who owns Chromium-update maintenance long term.
2. Licence (MPL-2.0 proposed) and a trademark policy.
3. Whether the "Aven" name stands after the clearance notes (`docs/naming-check.md`).
4. Media policy: ship without H.264/AAC and Widevine at first, or budget for licensing.
5. Answers to the design questions in `docs/design-spec.md`.
