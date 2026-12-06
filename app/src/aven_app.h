#pragma once
#include <memory>
#include <string>

#include "core/browser_core.h"
#include "engine/cef_engine.h"
#include "include/cef_app.h"
#include "include/wrapper/cef_message_router.h"

namespace aven {

// Browser-process and renderer-process hooks. The same object is used in every process.
class AvenApp : public CefApp, public CefBrowserProcessHandler, public CefRenderProcessHandler {
 public:
  explicit AvenApp(std::string ui_dir);

  // CefApp
  void OnRegisterCustomSchemes(CefRawPtr<CefSchemeRegistrar> registrar) override;
  CefRefPtr<CefBrowserProcessHandler> GetBrowserProcessHandler() override { return this; }
  CefRefPtr<CefRenderProcessHandler> GetRenderProcessHandler() override { return this; }

  // CefBrowserProcessHandler
  void OnContextInitialized() override;

  // CefRenderProcessHandler
  void OnContextCreated(CefRefPtr<CefBrowser>, CefRefPtr<CefFrame>, CefRefPtr<CefV8Context>) override;
  void OnContextReleased(CefRefPtr<CefBrowser>, CefRefPtr<CefFrame>, CefRefPtr<CefV8Context>) override;
  bool OnProcessMessageReceived(CefRefPtr<CefBrowser>, CefRefPtr<CefFrame>, CefProcessId, CefRefPtr<CefProcessMessage>) override;

 private:
  std::string ui_dir_;
  CefRefPtr<CefEngine> engine_;
  std::unique_ptr<BrowserCore> core_;
  CefRefPtr<CefMessageRouterRendererSide> renderer_router_;

  IMPLEMENT_REFCOUNTING(AvenApp);
};

}  // namespace aven
