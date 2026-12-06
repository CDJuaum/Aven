# CEF feasibility (technical gate)

Status: **desk assessment only. Nothing has been built or measured.** Items marked ⚠ are from memory or secondary sources and must be verified against CEF's own documentation or by a spike before they inform a decision.

> Interim spike results (Windows) are in [spike-report.md](spike-report.md): update lag is larger than assumed, stock codecs are limited, and the chrome-above-page integration is not yet proven.

## Verdict

CEF is a credible engine for Aven and the best fit for the stated constraints (Windows + Linux, real Chromium compatibility, C++ core, no Electron/Tauri). It is **not free**: Aven would become a Chromium downstream, and the long-term cost is keeping up with Chromium security releases and owning the browser UI. Recommend a time-boxed spike (see `docs/next-phase.md`) before any production commitment.

## What CEF gives and costs

| Area | Finding |
|---|---|
| Distribution | Prebuilt binary distributions per Chromium milestone are published by the CEF project's automated builder (`cef-builds.spotifycdn.com`) for Windows and Linux, including `cef_binary` with CMake support. Building Chromium/CEF from source is a multi-hour, 100 GB+ exercise ⚠ and should be avoided unless codecs or patches force it. |
| Release cadence | CEF branches track Chromium milestones. Updating a CEF branch is a manual process, so there is a lag between a Chromium security release and the matching CEF build (CEF docs). A 2026 Chromium proposal for a two-week release schedule has CEF maintainers saying most embedders will not adopt it, which suggests a lag risk if upstream accelerates. |
| Security updates | Aven must ship a rebuilt app for every Chromium security release. Needs automated CI, signed installers and an updater (not in the MVP scope today; see open questions). This is the largest ongoing cost and the main security risk of the whole architecture. |
| UI model | CEF can render Chromium content in a native window you own. Two styles exist: *Chrome style* (full Chrome UI) and *Alloy style* (minimal embedder-driven UI). Since M128 the old Alloy *bootstrap* is removed and Alloy style runs on the Chrome bootstrap; whether Alloy style remains supported long term should be checked in current release notes ⚠. Aven wants its own chrome, so it must confirm the Alloy-style path (or a CEF Views/web-UI path) is stable. |
| Own React chrome | Two options: (a) the toolbar/tab strip/sidebar are a separate CEF browser view (React) composited above the page view, with typed IPC to the C++ core; (b) native widgets. Option (a) matches the plan. **Unproven:** input focus, z-order for overlays (sidebar over the page), drag-and-drop of tabs, IME, high-DPI, and window-drag regions on both OSes. This is the key spike question. |
| Multi-process | Chromium's browser/renderer/GPU/network processes apply. Each tab is at least one renderer, so memory is Chromium-class by default; any "lightweight" claim must come from tab discarding and lazy startup, not from CEF itself. An extra browser process for the React chrome adds a measurable base cost. |
| Sandbox | Windows: the sandbox needs the same executable to serve browser and subprocesses and linking `cef_sandbox`; the CEF docs say that from M138 `cef_sandbox` is no longer distributed as a static library, so the setup differs by version ⚠. Linux: Chromium uses the user-namespace sandbox where available, else the setuid helper; several distributions restrict unprivileged user namespaces (e.g. AppArmor policies), which breaks the sandbox unless packaged correctly ⚠. Never ship with `--no-sandbox`. |
| Codecs / DRM | Stock CEF builds do not include proprietary codecs (H.264, AAC). Enabling them needs a custom build and a patent licence for the user's use. Widevine (Netflix, Spotify web, etc.) needs Google's CDM binaries under Google's terms. Without both, mainstream video sites may fail. **This is a product-level risk**, not just a build task. |
| Packaging | Windows: installer (MSIX/NSIS/WiX), code signing, auto-update. Linux: `.deb`/`.rpm`/AppImage/Flatpak; Flatpak interacts with the Chromium sandbox ⚠. App size is roughly Chromium's (hundreds of MB unpacked ⚠). |
| Platforms | Windows 10/11 x64 and Linux x64 (X11 and Wayland via Ozone) are supported targets. ARM64 and Wayland polish ⚠ vary by CEF version. |
| Features CEF does not give | Sync, extensions (limited), password manager, translation, the full download/permissions/site-settings UI, safe-browsing coverage and update service. Each is Aven's to build or to omit. Every omission is a visible gap against Chrome/Edge. |
| Alternatives | Embedding another engine is possible later through the small engine abstraction; WebView2 (Windows-only) and QtWebEngine (Chromium, LGPL/GPL-compatible, heavier framework) are the realistic alternatives. Electron/Tauri are excluded by the brief. |

## Risks (ranked)

1. **Security-update treadmill.** Falling behind Chromium on a browser is a user-safety problem. Mitigation: CI that rebuilds on each CEF stable bump, update channel, and a policy that the product is not distributed if it cannot be kept current.
2. **Chrome UI integration is unproven** (overlays, focus, drag, IME, DPI). Mitigation: spike with a throwaway shell before choosing.
3. **Codec/DRM gap** makes the browser feel broken on mainstream media sites. Mitigation: decide product policy early (see open questions).
4. **"Lightweight" is hard** on Chromium. Mitigation: define benchmarks first; compare against Chrome/Edge/Brave with identical workloads; claim nothing until measured.
5. **Linux sandbox and packaging variance** across distributions.
6. **Small team vs. Chromium API churn** between milestones.

## Spike plan (proposed, requires approval)

Time-box 1–2 weeks, throwaway code on a branch, no production architecture.

1. Fetch the current CEF stable for Windows x64 and Linux x64; build the stock `cefsimple` and the Aven shell with CMake on both OSes. Record time, size, issues.
2. Prove: a native window hosting (a) a page browser view and (b) a separate React UI view above it; typed message round-trip; sidebar overlay over the page; tab drag; window drag regions; HiDPI; IME input.
3. Sandbox on: Windows and two Linux distributions (Ubuntu with default AppArmor user-namespace restrictions, Fedora).
4. Measure baseline: cold start, idle CPU, RSS with 1/10/30 tabs against Chrome, Edge and Brave on the same machine (8 GB and 16 GB). Report with variance; do not publish as results until repeatable.
5. Codec/DRM matrix: which of the target sites fail on a stock build.
6. Measure CEF's lag behind Chromium security releases over several releases (see `docs/security-update-policy.md`).
7. Write the go / no-go note, including the update-maintenance plan and a cost estimate.

## Sources used (secondary; verify)
- [CEF branches and building](https://chromiumembedded.github.io/cef/branches_and_building), [CEF sandbox setup](https://chromiumembedded.github.io/cef/sandbox_setup), [CEF Chromium update notes](https://chromiumembedded.github.io/cef/chromium_update.html)
- [cef-announce: Alloy bootstrap](https://groups.google.com/g/cef-announce/c/s1WaovAopFo), [Chromium Linux sandbox README](https://chromium.googlesource.com/chromium/src/+/refs/heads/main/sandbox/linux/README.md)
- [chromium-dev: two-week release schedule thread](https://groups.google.com/a/chromium.org/g/embedder-dev/c/DBjcYGHPm_s), [CEF issue 3559 (codecs)](https://github.com/chromiumembedded/cef/issues/3559), [chromium-dev: proprietary codecs](https://groups.google.com/a/chromium.org/g/chromium-dev/c/9EqnUb2fDvg)

## Sources to verify against

CEF documentation (`chromiumembedded.github.io/cef`: branches and building, sandbox setup, runtime styles), the CEF release notes and the `cef-announce` list, Chromium's Linux sandbox docs.
