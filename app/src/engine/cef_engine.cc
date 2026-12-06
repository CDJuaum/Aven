#include "engine/cef_engine.h"

#include <windows.h>

#include <memory>
#include <vector>

#include "core/history_page.h"
#include "core/url.h"
#include "include/base/cef_callback.h"
#include "include/cef_app.h"
#include "include/cef_browser.h"
#include "include/cef_parser.h"
#include "include/wrapper/cef_helpers.h"
#include "include/wrapper/cef_stream_resource_handler.h"

namespace aven {
namespace {

bool StartsWith(const std::string& s, const char* p) { return s.rfind(p, 0) == 0; }

// Receives window.cefQuery requests. Only the Aven chrome view's main frame is trusted.
class QueryHandler : public CefMessageRouterBrowserSide::Handler {
 public:
  explicit QueryHandler(CefEngine* engine) : engine_(engine) {}

  bool OnQuery(CefRefPtr<CefBrowser> browser, CefRefPtr<CefFrame> frame, int64_t, const CefString& request, bool,
               CefRefPtr<Callback> callback) override {
    if (engine_->RoleOf(browser->GetIdentifier()) != ViewRole::Chrome || !frame->IsMain() ||
        !StartsWith(frame->GetURL().ToString(), kChromeOrigin)) {
      callback->Failure(403, "forbidden");
      return true;
    }
    Command cmd;
    if (!Parse(request.ToString(), &cmd)) {
      callback->Failure(400, "bad request");
      return true;
    }
    callback->Success("");
    if (auto* o = engine_->observer()) o->OnChromeCommand(browser->GetIdentifier(), cmd);
    return true;
  }

 private:
  // Allow-list: unknown commands and wrongly typed fields are rejected, never guessed at.
  static bool Parse(const std::string& json, Command* out) {
    if (json.size() > 4096) return false;
    CefRefPtr<CefValue> v = CefParseJSON(json, JSON_PARSER_RFC);
    if (!v || v->GetType() != VTYPE_DICTIONARY) return false;
    CefRefPtr<CefDictionaryValue> d = v->GetDictionary();
    if (!d->HasKey("cmd") || d->GetType("cmd") != VTYPE_STRING) return false;
    const std::string cmd = d->GetString("cmd");
    using T = Command::Type;
    if (cmd == "hello") out->type = T::Hello;
    else if (cmd == "back") out->type = T::Back;
    else if (cmd == "forward") out->type = T::Forward;
    else if (cmd == "reload") out->type = T::Reload;
    else if (cmd == "newTab") out->type = T::NewTab;
    else if (cmd == "openHistory") out->type = T::OpenHistory;
    else if (cmd == "clearHistory") out->type = T::ClearHistory;
    else if (cmd == "setHistory") {
      if (!d->HasKey("enabled") || d->GetType("enabled") != VTYPE_BOOL) return false;
      out->type = T::SetHistoryEnabled;
      out->flag = d->GetBool("enabled");
    }
    else if (cmd == "navigate") {
      if (!d->HasKey("input") || d->GetType("input") != VTYPE_STRING) return false;
      out->type = T::Navigate;
      out->text = d->GetString("input");
    } else if (cmd == "closeTab" || cmd == "activateTab") {
      if (!d->HasKey("tab") || d->GetType("tab") != VTYPE_INT) return false;
      out->type = cmd == "closeTab" ? T::CloseTab : T::ActivateTab;
      out->tab = d->GetInt("tab");
    } else {
      return false;
    }
    return true;
  }
  CefEngine* engine_;
};

// Serves files from ui_dir for aven://ui/ and aven://newtab/.
class UiSchemeFactory : public CefSchemeHandlerFactory {
 public:
  UiSchemeFactory(std::string dir, HistoryProvider history) : dir_(std::move(dir)), history_(std::move(history)) {}

  CefRefPtr<CefResourceHandler> Create(CefRefPtr<CefBrowser>, CefRefPtr<CefFrame>, const CefString&,
                                       CefRefPtr<CefRequest> request) override {
    CefURLParts parts;
    if (!CefParseURL(request->GetURL(), parts)) return nullptr;
    const std::string host = CefString(&parts.host).ToString();
    std::string path = CefString(&parts.path).ToString();
    if (path.find("..") != std::string::npos || path.find('\\') != std::string::npos ||
        path.find('%') != std::string::npos || path.find(':') != std::string::npos)
      return nullptr;
    if (path == "/" || path.empty()) {
      if (host == "ui") path = "/index.html";
      else if (host == "newtab") path = "/newtab.html";
      else if (host == "history") path = "/history.html";
      else return nullptr;
    }
    const size_t dot = path.rfind('.');
    if (dot == std::string::npos) return nullptr;
    CefRefPtr<CefStreamReader> stream = CefStreamReader::CreateForFile(dir_ + path);
    if (!stream) return nullptr;
    const bool is_history = host == "history" && path == "/history.html";
    if (is_history) {
      // Fill the static template with server-rendered, escaped items; the page itself runs no script.
      std::string html = ReadAll(stream);
      const std::string q = QueryParam(CefString(&parts.query).ToString(), "q");
      Replace(html, "<!--AVEN_QUERY-->", HtmlEscape(q));
      Replace(html, "<!--AVEN_HISTORY-->", history_ ? history_(q) : std::string());
      stream = CefStreamReader::CreateForData(html.data(), html.size());
    }
    CefResponse::HeaderMap headers;
    headers.insert({"Content-Security-Policy",
                    std::string("default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; "
                                "img-src 'self' data:; connect-src 'none'; base-uri 'none'; form-action ") +
                        (is_history ? "'self'" : "'none'")});
    return new CefStreamResourceHandler(200, "OK", CefGetMimeType(path.substr(dot + 1)), headers, stream);
  }

 private:
  static std::string ReadAll(CefRefPtr<CefStreamReader> r) {
    std::string out;
    char buf[4096];
    size_t n;
    while ((n = r->Read(buf, 1, sizeof buf)) > 0) out.append(buf, n);
    return out;
  }
  static void Replace(std::string& s, const std::string& from, const std::string& to) {
    const size_t i = s.find(from);
    if (i != std::string::npos) s.replace(i, from.size(), to);
  }
  std::string dir_;
  HistoryProvider history_;
  IMPLEMENT_REFCOUNTING(UiSchemeFactory);
};

}  // namespace

void RegisterUiScheme(const std::string& ui_dir, HistoryProvider history) {
  CefRegisterSchemeHandlerFactory("aven", "ui", new UiSchemeFactory(ui_dir, history));
  CefRegisterSchemeHandlerFactory("aven", "newtab", new UiSchemeFactory(ui_dir, history));
  CefRegisterSchemeHandlerFactory("aven", "history", new UiSchemeFactory(ui_dir, history));
}

CefEngine::CefEngine() {
  CefMessageRouterConfig config;
  router_ = CefMessageRouterBrowserSide::Create(config);
  router_->AddHandler(new QueryHandler(this), false);
}

CefEngine::View* CefEngine::Find(int id) {
  auto it = views_.find(id);
  return it == views_.end() ? nullptr : &it->second;
}

ViewRole CefEngine::RoleOf(int id) const {
  auto it = views_.find(id);
  return it == views_.end() ? ViewRole::Content : it->second.role;
}

ViewId CefEngine::CreateView(void* parent, Rect b, ViewRole role, const std::string& url) {
  CEF_REQUIRE_UI_THREAD();
  CefWindowInfo info;
  info.SetAsChild(static_cast<HWND>(parent), CefRect(b.x, b.y, b.w, b.h));
  info.runtime_style = CEF_RUNTIME_STYLE_ALLOY;
  CefBrowserSettings settings;
  CefRefPtr<CefBrowser> browser = CefBrowserHost::CreateBrowserSync(info, this, "about:blank", settings, nullptr, nullptr);
  if (!browser) return kNoView;
  const int id = browser->GetIdentifier();
  views_[id] = {browser, role, {}};
  // Load after registering the role: the navigation policy in OnBeforeBrowse depends on it.
  browser->GetMainFrame()->LoadURL(url);
  return id;
}

void CefEngine::SetBounds(ViewId view, Rect b) {
  if (View* v = Find(view))
    SetWindowPos(v->browser->GetHost()->GetWindowHandle(), nullptr, b.x, b.y, b.w, b.h, SWP_NOZORDER | SWP_NOACTIVATE);
}

void CefEngine::SetVisible(ViewId view, bool visible) {
  if (View* v = Find(view)) {
    ShowWindow(v->browser->GetHost()->GetWindowHandle(), visible ? SW_SHOW : SW_HIDE);
    v->browser->GetHost()->WasHidden(!visible);  // lets Chromium stop rendering background tabs
    if (visible) v->browser->GetHost()->SetFocus(true);
  }
}

void CefEngine::Navigate(ViewId view, const std::string& url) {
  if (!IsWebUrl(url)) return;  // trust boundary: only http(s) leaves the core
  if (View* v = Find(view)) v->browser->GetMainFrame()->LoadURL(url);
}
void CefEngine::GoBack(ViewId view) { if (View* v = Find(view)) v->browser->GoBack(); }
void CefEngine::GoForward(ViewId view) { if (View* v = Find(view)) v->browser->GoForward(); }
void CefEngine::Reload(ViewId view) { if (View* v = Find(view)) v->browser->Reload(); }
void CefEngine::CloseView(ViewId view) { if (View* v = Find(view)) v->browser->GetHost()->CloseBrowser(true); }

void CefEngine::CloseAll() {
  std::vector<CefRefPtr<CefBrowser>> all;
  for (auto& [id, v] : views_) all.push_back(v.browser);
  for (auto& b : all) b->GetHost()->CloseBrowser(true);
}

void CefEngine::PostToChrome(ViewId chrome, const std::string& json) {
  View* v = Find(chrome);
  if (!v || v->role != ViewRole::Chrome) return;
  v->browser->GetMainFrame()->ExecuteJavaScript("window.__aven&&window.__aven.onState(" + json + ")", kChromeOrigin, 0);
}

bool CefEngine::OnProcessMessageReceived(CefRefPtr<CefBrowser> b, CefRefPtr<CefFrame> f, CefProcessId src,
                                         CefRefPtr<CefProcessMessage> m) {
  return router_->OnProcessMessageReceived(b, f, src, m);
}

bool CefEngine::OnBeforePopup(CefRefPtr<CefBrowser> browser, CefRefPtr<CefFrame>, int, const CefString& target_url,
                              const CefString&, cef_window_open_disposition_t, bool, const CefPopupFeatures&, CefWindowInfo&,
                              CefRefPtr<CefClient>&, CefBrowserSettings&, CefRefPtr<CefDictionaryValue>&, bool*) {
  if (RoleOf(browser->GetIdentifier()) == ViewRole::Content && observer_)
    observer_->OnPopupRequested(browser->GetIdentifier(), target_url.ToString());
  return true;  // never create a native popup window; the core decides (new tab)
}

void CefEngine::OnBeforeClose(CefRefPtr<CefBrowser> browser) {
  router_->OnBeforeClose(browser);
  views_.erase(browser->GetIdentifier());
  if (views_.empty()) CefQuitMessageLoop();
}

void CefEngine::Notify(int id) {
  View* v = Find(id);
  if (v && v->role == ViewRole::Content && observer_) observer_->OnViewState(id, v->state);
}

void CefEngine::OnAddressChange(CefRefPtr<CefBrowser> b, CefRefPtr<CefFrame> f, const CefString& url) {
  if (!f->IsMain()) return;
  if (View* v = Find(b->GetIdentifier())) { v->state.url = url.ToString(); Notify(b->GetIdentifier()); }
}
void CefEngine::OnTitleChange(CefRefPtr<CefBrowser> b, const CefString& title) {
  if (View* v = Find(b->GetIdentifier())) { v->state.title = title.ToString(); Notify(b->GetIdentifier()); }
}
void CefEngine::OnLoadingStateChange(CefRefPtr<CefBrowser> b, bool loading, bool back, bool fwd) {
  if (View* v = Find(b->GetIdentifier())) {
    v->state.loading = loading; v->state.can_back = back; v->state.can_forward = fwd;
    Notify(b->GetIdentifier());
  }
}

bool CefEngine::OnBeforeBrowse(CefRefPtr<CefBrowser> browser, CefRefPtr<CefFrame> frame, CefRefPtr<CefRequest> request,
                               bool, bool) {
  const std::string url = request->GetURL().ToString();
  const bool chrome = RoleOf(browser->GetIdentifier()) == ViewRole::Chrome;
  // Chrome views stay on our own UI; content views may only load the web or the new-tab page.
  const bool allowed = url == "about:blank" || (chrome ? StartsWith(url, kChromeOrigin)
                                                     : (IsWebUrl(url) || StartsWith(url, kNewTabOrigin) || StartsWith(url, kHistoryOrigin)));
  if (!allowed) return true;
  router_->OnBeforeBrowse(browser, frame);
  return false;
}

void CefEngine::OnRenderProcessTerminated(CefRefPtr<CefBrowser> b, TerminationStatus, int, const CefString&) {
  router_->OnRenderProcessTerminated(b);
}

}  // namespace aven
