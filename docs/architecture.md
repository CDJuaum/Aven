# Architecture assessment

Status: **proposal for review. Nothing here is implemented.** The stack below is a starting point, gated by the CEF spike (`docs/cef-feasibility.md`).

## Proposed shape

```
┌────────────────────────────── Aven process (C++) ──────────────────────────────┐
│  Browser core (C++)                                                              │
│   · tab / window / session model        · SQLite storage (sessions, bookmarks…)  │
│   · profile + settings                  · download manager, permissions          │
│   · typed IPC endpoint                  · Engine interface ──► CEF adapter       │
└───────────▲──────────────────────────────────────────────────▲────────────────┘
            │ validated, versioned messages                    │ CEF API
┌───────────┴───────────┐                          ┌────────────┴─────────────┐
│ Chrome UI (React+TS)  │                          │ Web content (Chromium)   │
│ tabs, toolbar, sidebar│                          │ one renderer per site    │
└───────────────────────┘                          └──────────────────────────┘
```

- **Core owns all state** (tabs, order, pinned, workspaces, session). The React UI is a view over core state, so changing layout (horizontal ↔ vertical, sidebar mode, distraction-free) is only a rendering change and can never lose tabs or session.
- **Engine abstraction:** a deliberately small C++ interface (`create_view`, `navigate`, `go_back/forward`, `reload`, `set_audio_muted`, `discard`, events: title, favicon, loading, audio, url, download, permission request). Written against what CEF provides, not speculative engines.
- **IPC:** a single schema (JSON Schema or generated TypeScript + C++ types) with validation on both sides; UI is untrusted input to the core, web content is untrusted input to everything.
- **SQLite:** WAL mode, one writer thread, schema migrations versioned; bookmarks, history (optional, off-by-default decisions TBD), session snapshots, settings. No sync, no accounts.
- **Build:** CMake for native, Vite for the UI (bundled to static assets loaded from a custom scheme); Playwright drives the UI against a mocked core; native unit tests + integration tests for core/engine.

## Performance plan (targets to be measured, not claims)

| Topic | Approach | How we will know |
|---|---|---|
| Startup | Show window and chrome before the engine finishes initialising; restore only the active tab eagerly. | Cold/warm start time vs Chrome/Edge/Brave on the same machines. |
| Idle CPU | No timers or polling in chrome; paint only on change; background services lazy. | Idle CPU over 10 min with 10 tabs. |
| Memory | Tab discarding after a configurable idle period; reload on activation; lightweight chrome (no heavy UI framework beyond React). | RSS/PSS per process with 1/10/30 tabs; compare with Chrome Memory Saver. |
| Tab switch | Keep the last N tabs' views warm; show a screenshot placeholder while a discarded tab reloads. | Switch latency p50/p95. |
| Session restore | Lazy: restore tab list and titles from SQLite, load a tab only when first shown. | Time to interactive with 50 saved tabs. |
| Background tabs | Throttle timers, pause rendering (engine feature), discard only when safe. | Battery/CPU delta on a laptop. |

**Discard safety rule (non-negotiable):** never discard a tab that is playing audio, in a call (camera/mic/screen share), downloading or uploading, holding unsaved form input or editing state, or pinned-and-protected by the user. Unknown state defaults to *do not discard*. The prototype shows this as a locked setting.

Reference hardware: 8 GB RAM baseline, 16 GB reference. No numbers are claimed until benchmarked on both.

## Security notes
- Sandbox on in every build; process-per-site-instance default; no `--no-sandbox` or `--disable-web-security`.
- Chrome UI loads only from a bundled custom scheme with a strict CSP; web content can never reach the IPC bridge.
- Updates: signed; automated Chromium-update pipeline is a launch blocker, not a later feature.

## Out of scope for the MVP (needs approval)
Accounts and sync, cloud services, telemetry, AI features, extensions, background services.

## Open architectural questions
1. React chrome as a separate CEF view vs. native widgets (decided by the spike).
2. Default history policy (store locally? off by default?).
3. Process model for the chrome UI view (separate process cost vs. in-process).
4. Update channel and hosting.
