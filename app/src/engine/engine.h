// Small engine abstraction. The core talks only to this; CEF lives behind it (cef_engine.cc).
#pragma once
#include <string>

namespace aven {

using ViewId = int;
constexpr ViewId kNoView = -1;

struct Rect {
  int x = 0, y = 0, w = 0, h = 0;
};

// Chrome views host Aven's own UI and may send commands; Content views show web pages and may not.
enum class ViewRole { Chrome, Content };

struct ViewState {
  std::string url, title;
  bool loading = false, can_back = false, can_forward = false;
};

// Already validated and allow-listed by the engine adapter; the core still range-checks values.
struct Command {
  enum class Type { Hello, Navigate, Back, Forward, Reload, NewTab, CloseTab, ActivateTab, OpenHistory, ClearHistory, SetHistoryEnabled } type = Type::Hello;
  std::string text;  // Navigate: omnibox input
  int tab = 0;       // CloseTab / ActivateTab
  bool flag = false; // SetHistoryEnabled
};

class EngineObserver {
 public:
  virtual ~EngineObserver() = default;
  virtual void OnViewState(ViewId view, const ViewState& state) = 0;
  virtual void OnPopupRequested(ViewId opener, const std::string& url) = 0;
  virtual void OnChromeCommand(ViewId chrome, const Command& command) = 0;
};

class Engine {
 public:
  virtual ~Engine() = default;
  // parent is the native parent window (HWND on Windows).
  virtual ViewId CreateView(void* parent, Rect bounds, ViewRole role, const std::string& url) = 0;
  virtual void SetBounds(ViewId view, Rect bounds) = 0;
  virtual void SetVisible(ViewId view, bool visible) = 0;
  virtual void Navigate(ViewId view, const std::string& url) = 0;
  virtual void GoBack(ViewId view) = 0;
  virtual void GoForward(ViewId view) = 0;
  virtual void Reload(ViewId view) = 0;
  virtual void CloseView(ViewId view) = 0;
  virtual void CloseAll() = 0;
  // Calls window.__aven.onState(<json>) in a Chrome view.
  virtual void PostToChrome(ViewId chrome, const std::string& json) = 0;
};

}  // namespace aven
