# Third-party notices

Aven's own code is licensed under MPL-2.0 (see `LICENSE`). Third-party components below keep their own licences.

## Included today

| Component | Use | Licence |
|---|---|---|
| [Geist](https://github.com/vercel/geist-font) (Vercel / basement.studio) | Interface and wordmark typeface. Font file in `prototype/src/assets/fonts/`; wordmark in `brand/svg/` is outlined from Geist Medium. | SIL Open Font License 1.1 — see `prototype/src/assets/fonts/OFL.txt` |
| [React](https://react.dev) | Prototype UI | MIT |
| [Vite](https://vite.dev), TypeScript | Prototype tooling (dev dependencies) | MIT, Apache-2.0 |
| [opentype.js](https://github.com/opentypejs/opentype.js), [sharp](https://sharp.pixelplumbing.com) | Brand asset generation (dev dependencies, not shipped) | MIT, Apache-2.0 |

## Not included yet

Chromium and the Chromium Embedded Framework (BSD-3-Clause, plus the many licences of Chromium's own dependencies) are **not** part of this repository. If adopted, they will remain under their own licences and a complete third-party notice (the equivalent of `chrome://credits`) will ship with every build. See `docs/licensing.md`.

## SQLite
`app/third_party/sqlite/` is the unmodified SQLite amalgamation, in the public domain. See `app/third_party/sqlite/README.md` for the version and checksum.
