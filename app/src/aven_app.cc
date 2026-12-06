#include "aven_app.h"

#include <windows.h>

#include "platform/host_window.h"

namespace aven {

AvenApp::AvenApp(std::string ui_dir) : ui_dir_(std::move(ui_dir)) {
  CefMessageRouterConfig config;
  renderer_router_ = CefMessageRouterRendererSide::Create(config);
}

void AvenApp::OnRegisterCustomSchemes(CefRawPtr<CefSchemeRegistrar> registrar) {
  registrar->AddCustomScheme("aven", CEF_SCHEME_OPTION_STANDARD | CEF_SCHEME_OPTION_SECURE |
                                         CEF_SCHEME_OPTION_FETCH_ENABLED);
}

void AvenApp::OnContextInitialized() {
  RegisterUiScheme(ui_dir_);
  engine_ = new CefEngine();
  core_ = std::make_unique<BrowserCore>(*engine_, kChromeOrigin, kNewTabOrigin);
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
