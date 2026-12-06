// aven://history/ rendering helpers. Pure functions so they can be unit tested.
#pragma once
#include <string>
#include <string_view>
#include <vector>

#include "core/storage.h"

namespace aven {

std::string HtmlEscape(std::string_view s);
// Value of `key` in a URL query string ("a=1&q=x+y"), percent-decoded; empty if absent. Capped at 200 bytes.
std::string QueryParam(std::string_view query, std::string_view key);
// <li> items for the history template; titles and URLs are escaped, and only http(s) URLs become links.
std::string RenderHistoryItems(const std::vector<HistoryEntry>& entries);

}  // namespace aven
