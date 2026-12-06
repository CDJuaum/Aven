// Owns all browser state (tabs, active tab). The UI is only a view of this, so layout changes cannot lose it.
#pragma once
#include <string>
#include <vector>

#include "core/storage.h"
#include "engine/engine.h"

namespace aven {

class BrowserCore : public EngineObserver {
 public:
  // storage may be null: the browser then runs without persistence.
  BrowserCore(Engine& engine, Storage* storage, std::string chrome_url, std::string new_tab_url);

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
    std::string recorded_url;  // last URL counted as a history visit, to avoid double counting
  };
  Rect ContentRect() const;
  Tab* Find(int id);
  Tab* Active();
  Tab& OpenTab(const std::string& url, bool activate = true);
  void EnsureView(Tab& t);
  void SaveSession();
  void CloseTab(int id);
  void Activate(int id);
  void PushState();
  std::string StateJson() const;

  Engine& engine_;
  Storage* storage_;
  SavedSession last_saved_;
  bool history_enabled_ = true;
  std::string chrome_url_, new_tab_url_;
  void* host_ = nullptr;
  Rect client_;
  ViewId chrome_ = kNoView;
  std::vector<Tab> tabs_;
  int active_ = 0, next_id_ = 1;
  bool ready_ = false;
};

}  // namespace aven
