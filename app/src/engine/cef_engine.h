// CEF adapter for aven::Engine. All CEF types stay inside this module.
#pragma once
#include <functional>
#include <map>
#include <string>

#include "engine/engine.h"
#include "include/cef_client.h"
#include "include/cef_scheme.h"
#include "include/wrapper/cef_message_router.h"

namespace aven {

constexpr const char* kChromeOrigin = "aven://ui/";
constexpr const char* kNewTabOrigin = "aven://newtab/";
constexpr const char* kHistoryOrigin = "aven://history/";

// Renders the <li> items for aven://history/ for a search query. Called off the UI thread.
using HistoryProvider = std::function<std::string(const std::string& query)>;

// Serves the built UI from ui_dir under aven://, with a restrictive CSP.
void RegisterUiScheme(const std::string& ui_dir, HistoryProvider history);

class CefEngine : public Engine,
                  public CefClient,
                  public CefLifeSpanHandler,
                  public CefDisplayHandler,
                  public CefLoadHandler,
                  public CefRequestHandler {
 public:
  CefEngine();
  void SetObserver(EngineObserver* observer) { observer_ = observer; }

  // Engine
  ViewId CreateView(void* parent, Rect bounds, ViewRole role, const std::string& url) override;
  void SetBounds(ViewId view, Rect bounds) override;
  void SetVisible(ViewId view, bool visible) override;
  void Navigate(ViewId view, const std::string& url) override;
  void GoBack(ViewId view) override;
  void GoForward(ViewId view) override;
  void Reload(ViewId view) override;
  void CloseView(ViewId view) override;
  void CloseAll() override;
  void PostToChrome(ViewId chrome, const std::string& json) override;

  // CefClient
  CefRefPtr<CefLifeSpanHandler> GetLifeSpanHandler() override { return this; }
  CefRefPtr<CefDisplayHandler> GetDisplayHandler() override { return this; }
  CefRefPtr<CefLoadHandler> GetLoadHandler() override { return this; }
  CefRefPtr<CefRequestHandler> GetRequestHandler() override { return this; }
  bool OnProcessMessageReceived(CefRefPtr<CefBrowser>, CefRefPtr<CefFrame>, CefProcessId, CefRefPtr<CefProcessMessage>) override;

  // CefLifeSpanHandler
  bool OnBeforePopup(CefRefPtr<CefBrowser>, CefRefPtr<CefFrame>, int, const CefString& target_url, const CefString&,
                     cef_window_open_disposition_t, bool, const CefPopupFeatures&, CefWindowInfo&, CefRefPtr<CefClient>&,
                     CefBrowserSettings&, CefRefPtr<CefDictionaryValue>&, bool*) override;
  void OnBeforeClose(CefRefPtr<CefBrowser>) override;

  // CefDisplayHandler
  void OnAddressChange(CefRefPtr<CefBrowser>, CefRefPtr<CefFrame>, const CefString& url) override;
  void OnTitleChange(CefRefPtr<CefBrowser>, const CefString& title) override;

  // CefLoadHandler
  void OnLoadingStateChange(CefRefPtr<CefBrowser>, bool loading, bool can_back, bool can_forward) override;

  // CefRequestHandler
  bool OnBeforeBrowse(CefRefPtr<CefBrowser>, CefRefPtr<CefFrame>, CefRefPtr<CefRequest>, bool, bool) override;
  void OnRenderProcessTerminated(CefRefPtr<CefBrowser>, TerminationStatus, int, const CefString&) override;

  ViewRole RoleOf(int id) const;  // unknown ids are Content (least privilege)
  EngineObserver* observer() const { return observer_; }

 private:
  struct View {
    CefRefPtr<CefBrowser> browser;
    ViewRole role;
    ViewState state;
  };
  View* Find(int id);
  void Notify(int id);

  std::map<int, View> views_;
  CefRefPtr<CefMessageRouterBrowserSide> router_;
  EngineObserver* observer_ = nullptr;

  IMPLEMENT_REFCOUNTING(CefEngine);
};

}  // namespace aven
