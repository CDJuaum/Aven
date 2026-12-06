# Design and interaction spec (v0.1)

Reference implementation: `prototype/` (run `npm run dev`). The prototype is the visual source of truth; this document records intent and decisions. Tokens: `prototype/src/styles/tokens.css`.

## Principles
Calm, minimal, premium, cohesive. The page is the focus. One continuous chrome surface (no boxed panels), a single violet accent, 1 px separators, 8–12 px radii, almost no shadow (only on floating menus and the auto-hide sidebar), no glow, motion 120–200 ms.

## Window anatomy
| Layout | Rows | Chrome height over the page |
|---|---|---|
| Horizontal tabs (default) | Tab strip 38 px · toolbar 40 px | 78 px |
| Vertical tabs | Toolbar 40 px; tabs live in the full-height sidebar | 40 px |
| Distraction-free | None; revealed on demand | 0 px |

Toolbar: sidebar toggle · back / forward / reload · **centred omnibox (max 640 px)** · bookmark · downloads · menu. Window controls sit top-right (tab strip, or toolbar in vertical layout). The page edge is flush; no inset frames.

## Tabs
- Pill tabs on the shared chrome surface; the active tab uses the secondary surface with a 1 px separator ring. No inverted corners.
- Favicon, title, loading spinner (replaces favicon), audio indicator (also the mute button), close on hover and for the active tab. Middle-click closes.
- Pinned tabs: favicon-only, always first, 34 px. Audio shown as a small badge.
- Drag to reorder (live swap); pinned and unpinned groups do not mix. Dragging out of the strip (new window) is out of scope for the prototype.
- Context menu: new tab to the right, reload, duplicate, pin/unpin, mute/unmute, close others, reopen closed, close.
- Overflow: tabs shrink to 40 px (favicon-only), then the strip scrolls (mouse wheel scrolls horizontally). A "search tabs" button at the right opens a searchable list including recently closed tabs.
- Vertical layout uses the same data and the same context menu; pinned tabs become a grid above the list.

## Sidebar
| Mode | Behaviour |
|---|---|
| Off | Not present (horizontal layout only) |
| Expanded | 248 px, in layout |
| Collapsed | 52 px icon rail, in layout |
| Auto-hide | 0 px; slides over the page from an 8 px left-edge hot zone or the toggle button, hides after the pointer leaves (280 ms). **Never resizes the page.** |

Content: workspace switcher (optional), pinned sites (horizontal layout) or new-tab + pinned tabs + tab list (vertical layout), bookmarks tree, downloads and settings at the foot. Narrow windows condense Expanded to Collapsed automatically (< 860 px) without changing the saved setting.

## Distraction-free mode
All chrome hidden; the page fills the window. A 44 × 3 px handle at the top edge hints at the reveal. Moving to the top edge slides in the tab strip and toolbar over the page; the left edge summons the sidebar. Chrome stays visible while a menu is open or the omnibox is focused. Toggle from the menu or Settings; the prototype's control bar also has it.

## Floating UI
Menus 232 px, 12 px radius, soft shadow, 30 px items, shortcut hints right-aligned in tertiary text. Omnibox dropdown: open tabs, history, search; keyboard navigation is specified, not yet in the prototype. Downloads popover: file, progress, status.

## Workspaces
Optional (Settings → Layout, default off). Three sample workspaces filter the tab list; the switcher lives in the sidebar. Tabs belong to exactly one workspace. Complexity cost is low only if tabs/session stay in a single flat model with a `workspace` field (as prototyped).

## Responsiveness (window width)
`xs` < 640 · `s` < 860 · `m` < 1120 · `l` ≥ 1120. xs hides forward, bookmark and downloads buttons (still in the menu) and the strip logo; s hides the bookmark button and condenses the sidebar. Visually checked in the prototype at 520, 720 and a 1440 px viewport (fit); 960 and 1280 were not reviewed individually. At 520 the strip scrolls and the active tab is kept at 120 px; it is still cramped and a candidate for rework.

## Themes
System, light, dark. Tokens only; sample web pages style themselves independently.

## Accessibility (specified; partly implemented)
Accessible names on all controls, 2 px accent focus ring, roles for tabs/menus/radio groups, reduced-motion respected. Not yet done: full roving-tabindex keyboard navigation in the tab strip and menus, screen-reader testing, forced-colours mode.

## Not in the prototype
Real browsing, keyboard shortcuts, real downloads/bookmarks, tab drag between windows, tab groups, split view, PiP, find-in-page, zoom per site, permission prompts, reader mode, profiles.

## Open design questions
1. Active-tab treatment: pill (as prototyped) vs. connected-to-toolbar tab.
    - pill
2. Should the horizontal layout's sidebar default to Off (prototype) or Collapsed?
    - off 
3. Should "pinned sites" (shortcuts) and "pinned tabs" be the same concept?
    - They solve different problems:
        - Pinned tabs: Existing browser tabs that stay attached to the tab strip and retain their browsing state.
        - Pinned sites: Shortcuts to websites, accessible from the sidebar or bookmarks area.
    Don't merge these into one feature.
4. Distraction-free reveal: top-edge hover only, or also a keyboard shortcut and a floating pill?
    - All three but configurable
        - Top-edge hover: primary way to reveal browser controls.
        - Keyboard shortcut: essential, especially for keyboard-oriented users.
        - Floating pill: optional, subtle and preferably only shown when controls are hidden.
    The floating pill shouldn't permanently obstruct webpage content.
5. Omnibox: show host only (prototyped, with path dimmed) vs. full URL on hover.
    - As prototyped, full url on interaction
6. Bookmarks bar: omit by default (prototype) or optional toggle?
    - optional, normally off
7. Tab search: dropdown from the strip (prototyped) vs. command-palette style.
    - Keep the prototyped dropdown. It's contextually appropriate and doesn't require opening an entirely different interface. A command palette can separately provide global search across tabs, history, bookmarks and commands. Don't make tab search dependent on the command palette.
8. Accent colour user choice: keep a single violet or allow a few?
    - Few options should be fine, default to violet
