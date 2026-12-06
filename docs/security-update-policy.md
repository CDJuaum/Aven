# Security update policy (proposed)

Status: **proposal; nothing here is implemented.** Targets below are goals to be measured, not guarantees. No browser downstream of Chromium can have zero lag, because Chrome ships fixes first; the aim is a small, bounded, automatic lag, and refusing to distribute if we cannot sustain it.

## Principles
1. Security updates outrank features. A release that cannot be kept current is not distributed.
2. Track Chromium stable through CEF. Chrome now ships a milestone about every 2 weeks and CEF stable skips some of them (measured in `docs/spike-report.md`), so the rule is: take every CEF stable build, including point releases, as soon as it exists, and track the gap to Chrome.
3. Automate everything except approval.
4. Keep CEF usage thin and behind the engine interface so milestone upgrades stay cheap.
5. Prefer stock CEF builds. A custom CEF build (for codecs) makes every update a from-source Chromium build and is a deliberate, costly exception.

## Pipeline
| Step | Description |
|---|---|
| Watch | Scheduled job polls the CEF stable build index; alerts also from Chrome stable release notes and the `cef-announce` list. |
| Bump | Bot opens a change pinning the new CEF version and checksum. |
| Verify | CI builds Windows x64 and Linux x64, runs unit, integration and UI tests, and smoke-tests the sandbox. |
| Approve | A human reviews and approves; no auto-merge to release. |
| Ship | Signed builds published to the update channel; staged rollout, with a rollback path. |
| Enforce | The app has a minimum-safe-version floor: it warns, then blocks use, when too old. |

## Response targets (to be validated)
| Trigger | Target from CEF build availability |
|---|---|
| Chrome reports an exploit in the wild | Hotfix released within 48–72 hours |
| Routine stable or security point release | Within 7 days |
| New CEF stable milestone | Within 7 days of CEF publishing it. Measured CEF lag behind Chrome on new milestones was 12–30 days, so users are exposed during that gap unless a fix also lands in the older branch (unverified). |

Measure and publish actual lag per release once shipping. If targets are repeatedly missed, stop distributing until the gap is fixed.

## Distribution
- Windows: signed installer and a signed in-app updater.
- Linux: package repositories (deb, rpm) and Flatpak, with update metadata so the OS updates the browser.
- Update channel integrity: signed manifests, HTTPS, pinned keys; signing keys held offline or in a hardware-backed store.

## Dependencies and ownership
- Name a maintainer on call for update releases and a backup. Capacity is the main risk, not tooling.
- Also track our own dependencies (React, SQLite, build tooling) and Linux system libraries we rely on.
- Never ship with `--no-sandbox` or reduced web security flags.

## Codecs and Widevine interaction
Enabling H.264/AAC requires a custom CEF build and patent licensing, which conflicts with principle 5. Default plan: launch on stock CEF without H.264/AAC and Widevine, measure real site failures in the spike, then decide. Widevine requires Google's CDM binaries and licence terms (unverified requirements). Do not use third-party prebuilt CEF binaries of unknown provenance.

## Measured (see `docs/spike-report.md`)
- CEF point-release lag behind Chrome: median 1.7 days, maximum 24.3 days (89 releases).
- New-milestone lag: 12–30 days, and some milestones have no CEF stable build at all.

## Unverified, check in the spike
- Actual lag between a Chromium security release and the matching CEF stable build, over several releases.
- Whether CEF stable builds track every Chromium security point release.
- Update-channel and Flatpak sandbox behaviour.
