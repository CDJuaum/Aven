// Turns omnibox text into a navigable URL. Pure C++, no engine dependency.
#pragma once
#include <optional>
#include <string>
#include <string_view>

namespace aven {

// Returns an http(s) URL, or nullopt for empty/oversized input and for any
// non-web scheme (file:, javascript:, data:, aven:, ...). Free text becomes a search URL.
std::optional<std::string> ResolveInput(std::string_view input);

// True for http:// and https:// URLs only. Use at every trust boundary that accepts a URL.
bool IsWebUrl(std::string_view url);

}  // namespace aven
