#include "aven_app.h"

#include <windows.h>

#include "core/history_page.h"
#include "platform/host_window.h"
#include "storage/sqlite_storage.h"

namespace aven {

AvenApp::AvenApp(std::string ui_dir, std::string profile_dir)
    : ui_dir_(std::move(ui_dir)), profile_dir_(std::move(profile_dir)) {
  CefMessageRouterConfig config;
  renderer_router_ = CefMessageRouterRendererSide::Create(config);
}

void AvenApp::OnRegisterCustomSchemes(CefRawPtr<CefSchemeRegistrar> registrar) {
  registrar->AddCustomScheme("aven", CEF_SCHEME_OPTION_STANDARD | CEF_SCHEME_OPTION_SECURE |
                                         CEF_SCHEME_OPTION_FETCH_ENABLED);
}

void AvenApp::OnContextInitialized() {
  // If the database cannot be opened the browser still runs, just without history or session restore.
  if (!profile_dir_.empty()) storage_ = OpenSqliteStorage(profile_dir_ + "/aven.db");
  Storage* storage = storage_.get();
  RegisterUiScheme(ui_dir_, [storage](const std::string& q) {
    return storage ? RenderHistoryItems(storage->SearchHistory(q, 200)) : std::string("<li class=\"empty\">History is unavailable.</li>");
  });
  engine_ = new CefEngine();
  core_ = std::make_unique<BrowserCore>(*engine_, storage, kChromeOrigin, kNewTabOrigin);
  engine_->SetObserver(core_.get());
  HostWindow::Create(*core_, *engine_);
}

// The JS bridge exists only in the Aven chrome UI, never in web pages or the new-tab page.
void AvenApp::OnContextCreated(CefRefPtr<CefBrowser> b, CefRefPtr<CefFrame> f, CefRefPtr<CefV8Context> c) {
  if (f->IsMain() && f->GetURL().ToString().rfind(kChromeOrigin, 0) == 0) renderer_router_->OnContextCreated(b, f, c);
}
void AvenApp::OnContextReleased(CefRefPtr<CefBrowser> b, CefRefPtr<CefFrame> f, CefRefPtr<CefV8Context> c) {
  renderer_router_->OnContextReleased(b, f, c);
}
bool AvenApp::OnProcessMessageReceived(CefRefPtr<CefBrowser> b, CefRefPtr<CefFrame> f, CefProcessId s,
                                       CefRefPtr<CefProcessMessage> m) {
  return renderer_router_->OnProcessMessageReceived(b, f, s, m);
}

}  // namespace aven
