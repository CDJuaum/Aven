#include "platform/host_window.h"

#include <windows.h>

namespace aven {
namespace {

BrowserCore* g_core = nullptr;
Engine* g_engine = nullptr;

Rect ClientRect(HWND h) {
  RECT rc;
  GetClientRect(h, &rc);
  return {0, 0, rc.right, rc.bottom};
}

LRESULT CALLBACK Proc(HWND hwnd, UINT msg, WPARAM wp, LPARAM lp) {
  switch (msg) {
    case WM_SIZE:
      if (g_core && wp != SIZE_MINIMIZED) g_core->Resize(ClientRect(hwnd));
      return 0;
    case WM_CLOSE:
      if (g_engine) g_engine->CloseAll();  // the window goes away when the last browser has closed
      return 0;
    case WM_ERASEBKGND:
      return 1;
  }
  return DefWindowProcW(hwnd, msg, wp, lp);
}

}  // namespace

void HostWindow::Create(BrowserCore& core, Engine& engine) {
  g_core = &core;
  g_engine = &engine;
  WNDCLASSEXW wc = {sizeof(wc)};
  wc.lpfnWndProc = Proc;
  wc.hInstance = GetModuleHandleW(nullptr);
  wc.hCursor = LoadCursorW(nullptr, IDC_ARROW);
  wc.lpszClassName = L"AvenBrowserWindow";
  RegisterClassExW(&wc);
  HWND hwnd = CreateWindowExW(0, wc.lpszClassName, L"Aven Browser", WS_OVERLAPPEDWINDOW | WS_CLIPCHILDREN,
                              CW_USEDEFAULT, CW_USEDEFAULT, 1280, 800, nullptr, nullptr, wc.hInstance, nullptr);
  core.Start(hwnd, ClientRect(hwnd));
  ShowWindow(hwnd, SW_SHOW);
}

}  // namespace aven
