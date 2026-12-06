# Licensing recommendation

Not legal advice; confirm with a lawyer before a public release that bundles Chromium.

## Recommendation: Mozilla Public License 2.0 (MPL-2.0) for Aven's own code

| Option | For | Against |
|---|---|---|
| **MPL-2.0** *(chosen 2026-12-06)* | File-level copyleft: improvements to Aven's files stay open, but Aven can be combined with differently licensed code (including BSD-licensed CEF/Chromium) in a larger work. Includes a patent grant. Used by Firefox, so it is familiar for browsers. | Weaker "keep it open" guarantee than GPL; some contributors dislike file-level copyleft. |
| Apache-2.0 | Permissive, patent grant, simple, compatible with BSD. | Anyone can ship a closed fork without contributing back. |
| BSD-3-Clause | Matches CEF/Chromium exactly. | No patent grant; same closed-fork openness as Apache. |
| GPL-3.0 | Strongest copyleft. | Friction with some third-party components; discourages some embedders and distribution channels. |

**Decision:** the owner chose MPL-2.0 on 2026-12-06 and `LICENSE` is in the repository root. Before accepting outside contributions, decide on a DCO or CLA, since later relicensing needs contributors' consent.

## Chromium and CEF are not relicensed

- CEF is BSD-3-Clause. Chromium is BSD-3-Clause plus a large set of third-party components under their own licences (LGPL FFmpeg, MPL, MIT, Apache, and others).
- Aven's licence applies only to code written for Aven. Bundled CEF/Chromium binaries keep their licences, and their notices must be reproduced.
- If Aven ever distributes FFmpeg with proprietary codecs, the LGPL obligations for FFmpeg and the patent-licence requirements for H.264/AAC apply separately.
- Widevine CDM is proprietary (Google's terms); it is downloaded or bundled under those terms and is not covered by any Aven licence.

## Required for any release that bundles Chromium/CEF

1. A generated third-party notice file (the equivalent of `chrome://credits`) shipped in-app and in the installer.
2. Chromium/CEF copyright and licence texts retained.
3. A written source-offer or source-availability statement for LGPL components, if applicable.
4. Trademark hygiene: do not use "Chrome", "Chromium" or "Google" marks in a way that implies endorsement.

## Brand

The Aven name and logo are not licensed by MPL-2.0. A trademark policy (what forks may and may not call themselves) should be written before the first public release. See `brand/README.md`.

## Fonts

Geist is SIL OFL 1.1: it may be bundled and used freely; the OFL text must travel with it (done in `prototype/src/assets/fonts/OFL.txt`). Do not sell the font by itself.
