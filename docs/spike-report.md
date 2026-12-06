# CEF spike report (Windows, interim)

Date: 2026-12-06. Status: **interim.** Windows only, one machine, single runs. Linux, 8 GB hardware, multi-tab memory, Chrome/Brave comparison and input-method/DPI/drag tests are **not done**. Spike code is throwaway and kept locally (not in this repository).

## Setup
- Windows 11 Pro, 61.6 GB RAM (not the 8/16 GB reference), Visual Studio 2022 Build Tools, CMake.
- CEF `158.0.7+g8900448+chromium-158.0.8127.108` (standard windows64 build, 371 MB download, SHA1 verified against the index).
- The stock `cefsimple` target configured and built in about 32 s (including the wrapper library). `libcef.dll` is 288 MB; the Release output is roughly 370 MB.

## Result 1 — Update lag is larger than assumed (measured)
Data: CEF build index (stable channel, Windows, file timestamps) compared with Chrome stable release times from Chromium Dash. Approximate: the CEF timestamp is when the file was published, not necessarily when the matching fix was released upstream.

- **Chrome now ships a milestone about every 2 weeks** (e.g. 153 → 159 between 2026-08-26 and 2026-11-18).
- **CEF stable skips milestones**: no stable build exists for 153, 155, 157 or 159. For milestones that did get one, the first build arrived 12–30 days after Chrome's (148: 30 d, 149: 26, 150: 20, 151: 13, 152: 24, 154: 12, 156: 14, 158: 15).
- Chrome 159 became stable on 2026-11-18; at the time of the check (2026-12-06, 18 days later) CEF had no 159 build.
- **Point releases are fast**: where CEF has the exact Chromium version (89 matches), the median lag is 1.7 days, the maximum 24.3 days.

Consequences: the policy target "new milestone within 14 days" cannot be met with stock CEF builds; "never skip a milestone" is not possible either, because CEF skips them. What can be controlled is how quickly we take each CEF point release. Whether Chrome's fixes for a newer milestone are also in CEF's older-milestone point releases is **unknown** and decides how long users are exposed; this needs checking against Chromium security bulletins before any release.

## Result 2 — Codecs and DRM (measured in a stock 158 build)
H.264: no (also through MSE). AAC: no. HEVC: no. VP9: yes. AV1: yes. Opus: yes. MP3: yes. Widevine: unavailable (`NotSupportedError`). Sites that serve only H.264/AAC, or require Widevine, will not play.

## Result 3 — Chrome UI integration: unresolved on CEF Views
Goal: one window hosting a UI browser view (78 px) above the page view, plus a sidebar floating over the page.
- Attempt A, vertical box layout with flex: the UI view received the entire window height and the page view zero height, even though the UI view's preferred, minimum and height-for-width sizes were all 78 px (confirmed by logging that the delegate was queried). Not explained.
- Attempt B, overlay controllers with custom bounds: the bounds were reported correctly (UI 1084×78, page 1084×643) but nothing rendered.
- Not attempted: native Win32 child-window hosting (`SetAsChild`) with our own layout, panels nested in a panel, or windowless rendering. The sidebar overlay and the console-message IPC were coded but never exercised, so neither the overlay nor typed IPC is demonstrated.
- Verdict: **not proven and not disproven.** Views layout is more finicky than expected. The next attempt should use the known-working native child-window path on Windows and check the overlay case separately.

## Result 4 — Sandbox
Child processes (renderer, GPU, utility) were launched without a `--no-sandbox` flag in this build, so the sandbox appears enabled. Integrity level and effectiveness were not verified. The CEF docs state that from M138 the sandbox library is no longer distributed as a static library; the setup differs from older guidance.

## Result 5 — First memory and CPU numbers (not a benchmark)
One run each, same Wikipedia page, 10 s idle after 12 s load, Windows working set and private bytes summed over the process tree:

| | Processes | Working set | Private | Idle CPU |
|---|---|---|---|---|
| Spike shell (3 views, UI + page + sidebar, layout broken) | 8 | 483 MB | 256 MB | 0.12 % |
| Edge (fresh profile, extensions off) | 12 | 747 MB | 419 MB | 0.56 % |

The shells are not equivalent (the spike has no browser features), so this shows only that a bare CEF shell is lighter than a full browser, not what Aven will cost. Chrome and Brave are not installed on this machine.

## Go / no-go (interim)
- **Engine: conditional go.** CEF builds quickly, Chromium compatibility is real, point-release lag is small.
- **Blockers to resolve before a final go:** (1) the chrome-above-page integration; (2) the update-lag question above, which affects the security promise; (3) the media policy.
- **Next:** Windows child-window integration test; install WSL or use a Linux machine for the Linux half; 8 GB measurements; 1/10/30-tab memory runs against Chrome, Edge and Brave; repeat runs for variance.
