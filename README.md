<p align="center">
  <img src="brand/svg/aven-logo-on-light.svg#gh-light-mode-only" alt="Aven" width="320">
  <img src="brand/svg/aven-logo-on-dark.svg#gh-dark-mode-only" alt="Aven" width="320">
</p>

# Aven

A modern, lightweight desktop browser focused on performance, usability and a refined browsing experience.

> **Status: pre-alpha, design phase.** There is no browser yet. This repository currently contains the brand identity, product and architecture assessment, and a **visual UI prototype** (React, no browser engine). Nothing here browses the web.

## Direction

- Fast by default, lightweight by design, customisable without becoming complicated.
- The website is the interface's focus; browser chrome stays compact and quiet.
- Windows and Linux. 8 GB RAM is the baseline, 16 GB the reference.
- Compact horizontal tabs by default, vertical tabs as an alternative, an optional sidebar (expanded, collapsed, auto-hide) and an optional distraction-free mode.

Planned (not built, not committed): Chromium through [CEF](https://cef-builds.spotifycdn.com/) as the engine, a C++ core, a React + TypeScript interface, SQLite storage. CEF is gated behind a feasibility spike; see [docs/cef-feasibility.md](docs/cef-feasibility.md).

## Try the prototype

Tested with Node.js 24.

```sh
cd prototype
npm install
npm run dev
```

Use the **Prototype controls** bar to switch theme, tab layout, sidebar mode, distraction-free mode, workspaces and window width. Everything is simulated: tabs, pages and downloads are sample data.

## Repository layout

| Path | Contents |
|---|---|
| `prototype/` | Vite + React + TypeScript UI prototype of the main window |
| `brand/` | Logo set: SVG sources, PNG exports, ICO files |
| `tools/brand/` | Script that generates every brand asset from code |
| `docs/` | Assessments, design spec, brand guide, ADRs |
| `AGENTS.md` | Development rules for contributors and coding agents |

## Documentation

- [Brand guide](docs/brand-guide.md) · [Naming check](docs/naming-check.md)
- [CEF feasibility](docs/cef-feasibility.md) · [Architecture](docs/architecture.md) · [Licensing](docs/licensing.md)
- [Security update policy](docs/security-update-policy.md) · [CEF spike report (interim)](docs/spike-report.md)
- [Design spec and open questions](docs/design-spec.md) · [Next phase](docs/next-phase.md)
- [Architecture decision records](docs/adr)

## Licence

**No licence has been granted yet**, so all rights are reserved for now. The recommendation is the Mozilla Public License 2.0 for Aven's own code, pending the owner's decision; see [docs/licensing.md](docs/licensing.md). The Aven name and logos would not be covered by a code licence (see [brand/README.md](brand/README.md)). Chromium and CEF, if adopted, remain under their own licences and are **not** relicensed by Aven; see [NOTICE.md](NOTICE.md).
