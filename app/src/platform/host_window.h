#pragma once
#include "core/browser_core.h"
#include "engine/engine.h"

namespace aven {

class HostWindow {
 public:
  // Creates the top-level window and starts the core inside it. Windows only for now.
  static void Create(BrowserCore& core, Engine& engine);
};

}  // namespace aven
