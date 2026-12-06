# ADR 0001 — Chromium via CEF as the initial engine (proposed, gated)

Status: **Proposed.** Not accepted until the feasibility spike reports.

Context: Aven needs full web compatibility on Windows and Linux without building an engine. Electron and Tauri are excluded by the brief.

Decision (provisional): use Chromium through CEF behind a small C++ engine interface. The decision becomes final only after the spike in `docs/cef-feasibility.md`, including an owner-approved plan for Chromium security updates.

Consequences: Chromium-class memory floor; ongoing update burden; no proprietary codecs/Widevine by default; Aven owns all browser UI.
