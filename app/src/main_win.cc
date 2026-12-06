// Entry point for all Aven processes (browser, renderer, GPU, utility). Built as a DLL started by CEF's bootstrap.exe so
// the Windows sandbox stays enabled.
#include <windows.h>

#include <string>

#include "aven_app.h"
#include "include/cef_sandbox_win.h"
#include "include/cef_version_info.h"

namespace {

std::string UiDir() {
  wchar_t path[MAX_PATH];
  const DWORD n = GetModuleFileNameW(nullptr, path, MAX_PATH);  // bootstrap.exe lives next to the UI folder
  std::wstring dir(path, n);
  dir.resize(dir.find_last_of(L"\\/"));
  std::string out;
  for (wchar_t c : dir) out += static_cast<char>(c < 128 ? (c == L'\\' ? '/' : c) : '?');  // shortcut: ASCII install paths only, use CefString for full Unicode
  return out + "/ui";
}

int RunMain(HINSTANCE hInstance, void* sandbox_info) {
  CefMainArgs main_args(hInstance);
  CefRefPtr<aven::AvenApp> app(new aven::AvenApp(UiDir()));

  const int exit_code = CefExecuteProcess(main_args, app.get(), sandbox_info);
  if (exit_code >= 0) return exit_code;  // this was a child process

  CefSettings settings;
  settings.no_sandbox = false;  // policy: never ship with the sandbox off
  // shortcut: no cache_path, so the profile is in-memory; add a persistent profile with the storage layer.
  if (!CefInitialize(main_args, settings, app.get(), sandbox_info)) return CefGetExitCode();
  CefRunMessageLoop();
  CefShutdown();
  return 0;
}

}  // namespace

CEF_BOOTSTRAP_EXPORT int RunWinMain(HINSTANCE hInstance, LPWSTR, int, void* sandbox_info, cef_version_info_t*) {
  return RunMain(hInstance, sandbox_info);
}
