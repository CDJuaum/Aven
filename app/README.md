# Aven Browser app (Windows first)

Native shell: C++ core + CEF engine adapter + React chrome. Pre-alpha; see [../docs/architecture.md](../docs/architecture.md).

```
src/core/      engine-independent state and URL logic (tab model, input -> URL); unit tested
src/engine/    engine interface + CEF adapter; the only code that touches CEF
src/storage/   SQLite implementation of the core's Storage interface (history, session, settings)
src/platform/  native host window (Win32)
third_party/   SQLite amalgamation (public domain, unmodified)
ui/            React + TypeScript chrome, served from the aven:// scheme
```

## Build (Windows, Visual Studio 2022 Build Tools, CMake 3.21+, Node 20+)
```powershell
..\scripts\fetch-cef.ps1                      # prints the CEF root
cd ui; npm install; npm run build; cd ..
cmake -S . -B build -G "Visual Studio 17 2022" -A x64 -DAVEN_CEF_ROOT=<CEF root, forward slashes>
cmake --build build --config Release --target aven url_test core_test storage_test
build\Release\aven.exe
```

## Security model (implemented)
- Sandbox on (bootstrap.exe + DLL layout); the build refuses to configure without it.
- `aven://ui/` (chrome) is the only origin with the `window.cefQuery` bridge; web pages never get it.
- Commands are allow-listed and type-checked in C++, then range-checked in the core.
- Content views may load only http(s), `aven://newtab/` and `about:blank`; popups become new tabs.
- Omnibox input is resolved by `ResolveInput`: non-web schemes are rejected, never searched.

## Persistence
- Profile: `%LOCALAPPDATA%\Aven\User Data` (cookies, cache, `aven.db`). Never inside the repo.
- `aven.db` (SQLite, WAL, schema versioned with `PRAGMA user_version`; a database from a newer Aven is left untouched): history, last session, settings.
- Session restore is lazy: restored tabs have no renderer until first shown.
- History records http(s) pages only, counts a visit once per load, can be paused (toolbar dot) and cleared (two clicks). `aven://history/` is server-rendered with escaped text and has no script. If the database cannot be opened the browser runs without persistence.
- Tests: `url_test`, `core_test` (fake engine and storage), `storage_test`.

## Known limits (shortcut notes in code)
Single window; no omnibox suggestions (history is a page only); storage writes run on the UI thread; history capped at 50,000 rows; no bookmarks, downloads, permissions UI, favicons, find, devtools or auto-update; fixed search engine; ASCII install path only; no Linux.
