// Owns all browser state (tabs, active tab). The UI is only a view of this, so layout changes cannot lose it.
#pragma once
#include <string>
#include <vector>

#include "engine/engine.h"

namespace aven {

class BrowserCore : public EngineObserver {
 public:
  BrowserCore(Engine& engine, std::string chrome_url, std::string new_tab_url);

  void Start(void* host, Rect client);
  void Resize(Rect client);

  void OnViewState(ViewId view, const ViewState& state) override;
  void OnPopupRequested(ViewId opener, const std::string& url) override;
  void OnChromeCommand(ViewId chrome, const Command& command) override;

  static constexpr int kChromeHeight = 84;
  static constexpr size_t kMaxTabs = 100;

 private:
  struct Tab {
    int id;
    ViewId view;
    ViewState state;
  };
  Rect ContentRect() const;
  Tab* Find(int id);
  Tab* Active();
  void OpenTab(const std::string& url);
  void CloseTab(int id);
  void Activate(int id);
  void PushState();
  std::string StateJson() const;

  Engine& engine_;
  std::string chrome_url_, new_tab_url_;
  void* host_ = nullptr;
  Rect client_;
  ViewId chrome_ = kNoView;
  std::vector<Tab> tabs_;
  int active_ = 0, next_id_ = 1;
  bool ready_ = false;
};

}  // namespace aven
