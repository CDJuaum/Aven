#pragma once
#include <memory>
#include <string>

#include "core/storage.h"

namespace aven {

// path may be ":memory:". Returns nullptr if the database cannot be opened or migrated.
std::unique_ptr<Storage> OpenSqliteStorage(const std::string& path);

}  // namespace aven
