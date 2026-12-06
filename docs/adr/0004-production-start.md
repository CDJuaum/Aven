# ADR 0004: Start production implementation

Status: **Accepted 2026-12-06.** The owner approved moving from design to production implementation.

## Context
The Windows spike showed chrome-above-page works with native child windows, typed IPC works, and point-release lag is small (`docs/spike-report.md`). Open risks remain: Linux, memory benchmarks, CEF milestone lag, media codecs.

## Decision
- Build `app/`: engine-independent C++ core, a small engine interface, a CEF adapter, a Win32 host, and a React chrome served from a custom scheme.
- Windows first; Linux after the Linux spike.
- Stock CEF only, sandbox always on, no codec or DRM work yet.
- Scope gates from `AGENTS.md` still hold for accounts, cloud, telemetry and AI.

## First milestone (done)
Window with tab strip and toolbar, multi-tab, navigation, popup-to-tab, validated IPC, the unit-tested URL resolver. Verified by driving the chrome through DevTools; not yet a daily-driver browser (see `app/README.md`).
