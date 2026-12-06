# Next milestones

Handoff for a new session. Read `AGENTS.md`, `app/README.md` and `docs/adr/0004-production-start.md` first. Production implementation is approved; the AGENTS.md scope gates (no accounts, cloud, telemetry, AI, background services) still hold.

## Where the code is (2026-12-06)
Windows-only shell in `app/` (C++20, CMake, CEF 158 stock, sandbox on) with a React chrome in `app/ui/`.
- Done: multi-tab window, navigation, popups as tabs, validated typed IPC (`aven://ui/` only), persistent profile, SQLite history, pause/clear history, lazy session restore, `aven://history/`.
- Tests: `url_test`, `core_test` (fake engine and storage), `storage_test`. UI checks so far were done by driving the chrome over DevTools (`--remote-debugging-port`), not Playwright.
- Build: `scripts/fetch-cef.ps1` (untested), then see `app/README.md`. The spike's CEF copy at `D:\Projects\aven-spike\cef\...` also works as `AVEN_CEF_ROOT` (forward slashes in the path).
- Gotchas: write C/C++ string literals containing backslashes with the Edit tool, shell heredocs can eat them; kill `aven.exe` before rebuilding (locked DLL); never kill all `node` processes; capture only Aven's own window (PrintWindow), never the full screen; delete test profiles under `%LOCALAPPDATA%\Aven` after tests.

## Known gaps to fix first (small)
1. Restore filter: only restore/save `http(s)`, `aven://newtab/`, `aven://history/` URLs; anything else becomes a new tab.
2. Omnibox suggestions from history (needs an overlay or a taller chrome view; the chrome view is 84 px).
3. Playwright tests for the chrome UI against a mocked bridge, and a CI workflow (Windows now, Linux later).
4. Verify `scripts/fetch-cef.ps1` end to end on a clean checkout.
5. Non-ASCII install and profile paths (currently replaced with `?`); use wide strings end to end.
6. Move storage writes off the UI thread (single writer thread); replace the 50,000-row cap with age-based pruning.

## Milestone A — Downloads and permissions
- Download manager in the core: `CefDownloadHandler`, save location, progress, pause/cancel, open-folder, a downloads view. Never discard a tab that is downloading (AGENTS.md rule).
- Permission requests (camera, mic, geolocation, notifications) with a per-site prompt and a stored decision; deny by default; clear on "clear site data".
- Certificate errors: block with an interstitial; no click-through for HSTS sites.
- Done when: unit tests for the permission store, a manual matrix on a real site, nothing silently granted.

## Milestone B — Bookmarks, suggestions, find
- Bookmarks table and UI (optional bookmarks bar, off by default), pinned sites vs pinned tabs kept separate (design-spec answer 3).
- Omnibox suggestions: history + bookmarks, host-only display with full URL on interaction (design-spec answer 5).
- Find in page; zoom per site; keyboard shortcuts (new tab, close, reopen closed, switch tab, focus omnibox).

## Milestone C — Tab strip features
- Pinned tabs, drag reorder, vertical tabs, sidebar modes, distraction-free reveal (top-edge hover, shortcut, optional pill), per design spec. Layout changes must never lose tab or session state.
- Tab discarding with the safety rules in `docs/architecture.md` (never discard audio, calls, downloads, unsaved input; unknown means do not discard).
- Light/dark/system theme in the real chrome, accent choices (default violet), narrow-width behaviour (`data-size`).

## Milestone D — Update and security pipeline
- Scheduled job that polls the CEF stable index and opens a version-bump PR (`docs/security-update-policy.md`), signed Windows installer and updater, minimum-safe-version floor.
- Open question to settle with Chromium bulletins: whether older CEF point releases carry fixes for newer Chrome milestones.
- Sandbox integrity-level check; keep `--no-sandbox` impossible.

## Milestone E — Linux
Needs WSL or a Linux machine (owner decision, on hold). Port `platform/host_window` and the engine view embedding (GTK/X11/Wayland question), packaging (deb, rpm, Flatpak), re-run the sandbox and layout spike there first.

## Measurements still owed
8 GB and 16 GB hardware, 1/10/30-tab memory vs Chrome, Edge and Brave, idle CPU, start-up and tab-switch latency, variance runs. Untested: high DPI, IME, resize drag, focus across views, z-order over video. Never present targets as results.

## Open owner decisions
- Trademark clearance for "Aven Browser" (USPTO TSDR, EUIPO, WIPO, UK; attorney review) before any public release; trademark policy; DCO or CLA before outside contributions.
- Media policy (working default: stock CEF, no H.264/AAC, no Widevine, measure breakage first).
- Default search engine (currently hard-coded DuckDuckGo) and history-on-by-default.
- Chromium-update maintainer is the owner; set up the alerts in Milestone D.
