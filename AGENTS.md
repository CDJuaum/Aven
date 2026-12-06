# AGENTS.md — Aven development rules

Aven is a desktop browser (Windows + Linux). Production implementation was approved by the owner on 2026-12-06 (see `docs/adr/0004-production-start.md`). The prototype in `prototype/` stays the design reference; the shipping app lives in `app/`.

## Scope gates
- CEF is approved as the engine. Keep it behind `app/src/engine/`; no networking stack or JS runtime of our own.
- No cloud services, accounts, telemetry, AI features or background services in the MVP without approval.
- Do not rename the project or change the brand direction without discussing it first.
- Never claim functionality that does not exist (README, docs, UI copy, commit messages).

## Stack (proposed, not yet committed)
CEF/Chromium engine · C++ core · CMake · React + TypeScript (strict) · Vite · SQLite · typed, validated IPC · Playwright for UI tests. Electron and Tauri are out of scope. The core must stay independent of React; keep the engine abstraction small.

## Code
- TypeScript `strict`, plus `noUncheckedIndexedAccess`. No `any`; validate at trust boundaries (IPC, storage, web content).
- Prefer established libraries; justify every new dependency in the PR. The prototype currently depends only on React.
- Chrome colours come from `prototype/src/styles/tokens.css` tokens only. No raw hex in components.
- Comment the why, not the what. Record known limits as `shortcut: <limit>, <when to upgrade>`.
- Do not commit build output, `node_modules`, secrets, personal data or large binaries. Brand PNG/ICO are generated; regenerate with `cd tools/brand && npm install && npm run build`.

## Design rules
- The page is the focus. Chrome is compact, calm, minimal; one accent colour; 1 px separators; radii 8–12 px.
- Avoid heavy cards, permanent panels, glow, large gradients, decorative motion. Motion 120–200 ms, respect `prefers-reduced-motion`.
- Every control has an accessible name and a visible 2 px focus ring. Contrast: text ≥ 4.5:1 (3:1 for large text and icons).
- Light, dark and system themes must both work for any chrome change. Check the narrow window sizes (`data-size`).
- Layout switches (horizontal/vertical tabs, sidebar mode, distraction-free) must never lose tab or session state.

## Performance and safety rules
- Performance targets are benchmarked against equivalent Chromium browsers on real workloads; never present targets as results.
- Never discard or suspend tabs that play audio, are in a call, are downloading, or hold unsaved input.
- Respect licences: Chromium/CEF are not relicensed by Aven. Update `NOTICE.md` when adding third-party code or fonts.

## Verification
- Prototype: `cd prototype && npm run build` (type-check + build) must pass. Look at changes in the browser in both themes.
- Brand: regenerate assets after editing `tools/brand/build.mjs` and review the PNGs at 16, 32 and 256 px.
