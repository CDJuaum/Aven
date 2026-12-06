#include "core/browser_core.h"

#include <algorithm>

#include "core/url.h"

namespace aven {
namespace {

void AppendJsonString(std::string& out, const std::string& s) {
  out += '"';
  for (unsigned char c : s) {
    switch (c) {
      case '"': out += "\\\""; break;
      case '\\': out += "\\\\"; break;
      case '\n': out += "\\n"; break;
      case '\r': out += "\\r"; break;
      case '\t': out += "\\t"; break;
      case '<': out += "\\u003c"; break;  // never lets page text close a <script> context
      default:
        if (c < 0x20) {
          static const char* hex = "0123456789abcdef";
          out += "\\u00";
          out += hex[c >> 4];
          out += hex[c & 15];
        } else {
          out += static_cast<char>(c);
        }
    }
  }
  out += '"';
}

}  // namespace

BrowserCore::BrowserCore(Engine& engine, std::string chrome_url, std::string new_tab_url)
    : engine_(engine), chrome_url_(std::move(chrome_url)), new_tab_url_(std::move(new_tab_url)) {}

Rect BrowserCore::ContentRect() const {
  return {0, kChromeHeight, client_.w, std::max(0, client_.h - kChromeHeight)};
}

void BrowserCore::Start(void* host, Rect client) {
  host_ = host;
  client_ = client;
  chrome_ = engine_.CreateView(host_, {0, 0, client_.w, kChromeHeight}, ViewRole::Chrome, chrome_url_);
  OpenTab(new_tab_url_);
}

void BrowserCore::Resize(Rect client) {
  client_ = client;
  if (chrome_ != kNoView) engine_.SetBounds(chrome_, {0, 0, client_.w, kChromeHeight});
  for (const Tab& t : tabs_) engine_.SetBounds(t.view, ContentRect());
}

BrowserCore::Tab* BrowserCore::Find(int id) {
  auto it = std::find_if(tabs_.begin(), tabs_.end(), [id](const Tab& t) { return t.id == id; });
  return it == tabs_.end() ? nullptr : &*it;
}
BrowserCore::Tab* BrowserCore::Active() { return Find(active_); }

void BrowserCore::OpenTab(const std::string& url) {
  if (tabs_.size() >= kMaxTabs) return;
  Tab t{next_id_++, kNoView, {}};
  t.view = engine_.CreateView(host_, ContentRect(), ViewRole::Content, url);
  t.state.url = url;
  tabs_.push_back(t);
  Activate(t.id);
}

void BrowserCore::Activate(int id) {
  if (!Find(id)) return;
  active_ = id;
  for (const Tab& t : tabs_) engine_.SetVisible(t.view, t.id == id);
  PushState();
}

void BrowserCore::CloseTab(int id) {
  auto it = std::find_if(tabs_.begin(), tabs_.end(), [id](const Tab& t) { return t.id == id; });
  if (it == tabs_.end()) return;
  if (tabs_.size() == 1) {  // closing the last tab closes the window
    engine_.CloseAll();
    return;
  }
  const size_t idx = static_cast<size_t>(it - tabs_.begin());
  engine_.CloseView(it->view);
  tabs_.erase(it);
  if (active_ == id) Activate(tabs_[std::min(idx, tabs_.size() - 1)].id);
  else PushState();
}

void BrowserCore::OnViewState(ViewId view, const ViewState& state) {
  for (Tab& t : tabs_) {
    if (t.view != view) continue;
    t.state = state;
    PushState();
    return;
  }
}

void BrowserCore::OnPopupRequested(ViewId, const std::string& url) {
  if (IsWebUrl(url)) OpenTab(url);
}

void BrowserCore::OnChromeCommand(ViewId chrome, const Command& c) {
  if (chrome != chrome_) return;  // only our own chrome view may drive the core
  using T = Command::Type;
  Tab* tab = Active();
  switch (c.type) {
    case T::Hello: ready_ = true; PushState(); break;
    case T::Navigate:
      if (auto url = ResolveInput(c.text); url && tab) engine_.Navigate(tab->view, *url);
      break;
    case T::Back: if (tab) engine_.GoBack(tab->view); break;
    case T::Forward: if (tab) engine_.GoForward(tab->view); break;
    case T::Reload: if (tab) engine_.Reload(tab->view); break;
    case T::NewTab: OpenTab(new_tab_url_); break;
    case T::CloseTab: CloseTab(c.tab); break;
    case T::ActivateTab: Activate(c.tab); break;
  }
}

void BrowserCore::PushState() {
  if (ready_ && chrome_ != kNoView) engine_.PostToChrome(chrome_, StateJson());
}

std::string BrowserCore::StateJson() const {
  std::string j = "{\"active\":" + std::to_string(active_) + ",\"tabs\":[";
  for (size_t i = 0; i < tabs_.size(); ++i) {
    const Tab& t = tabs_[i];
    if (i) j += ',';
    j += "{\"id\":" + std::to_string(t.id) + ",\"title\":";
    AppendJsonString(j, t.state.title);
    j += ",\"url\":";
    // Internal pages show an empty address bar.
    AppendJsonString(j, t.state.url.rfind("aven://", 0) == 0 ? std::string() : t.state.url);
    j += std::string(",\"loading\":") + (t.state.loading ? "true" : "false") +
         ",\"canBack\":" + (t.state.can_back ? "true" : "false") +
         ",\"canForward\":" + (t.state.can_forward ? "true" : "false") + "}";
  }
  return j + "]}";
}

}  // namespace aven
