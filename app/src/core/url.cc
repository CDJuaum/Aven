#include "core/url.h"

#include <algorithm>
#include <cctype>

namespace aven {
namespace {

constexpr size_t kMaxInput = 2048;
// shortcut: search engine is hard-coded, upgrade when settings/storage land.
constexpr std::string_view kSearchPrefix = "https://duckduckgo.com/?q=";

bool StartsWithNoCase(std::string_view s, std::string_view p) {
  return s.size() >= p.size() &&
         std::equal(p.begin(), p.end(), s.begin(), [](char a, char b) {
           return std::tolower(static_cast<unsigned char>(a)) == std::tolower(static_cast<unsigned char>(b));
         });
}

std::string PercentEncode(std::string_view s) {
  static const char* hex = "0123456789ABCDEF";
  std::string out;
  for (unsigned char c : s) {
    if (std::isalnum(c) || c == '-' || c == '_' || c == '.' || c == '~') {
      out += static_cast<char>(c);
    } else if (c == ' ') {
      out += '+';
    } else {
      out += '%';
      out += hex[c >> 4];
      out += hex[c & 15];
    }
  }
  return out;
}

// host[:port] where host is [A-Za-z0-9.-]+ and has a dot or is "localhost".
bool LooksLikeHost(std::string_view s, bool* local) {
  const size_t end = s.find_first_of("/?#");
  std::string_view hp = s.substr(0, end);
  std::string_view host = hp;
  const size_t colon = hp.find(':');
  if (colon != std::string_view::npos) {
    host = hp.substr(0, colon);
    std::string_view port = hp.substr(colon + 1);
    if (port.empty() || port.size() > 5 || !std::all_of(port.begin(), port.end(), [](unsigned char c) { return std::isdigit(c); }))
      return false;
  }
  if (host.empty() || !std::all_of(host.begin(), host.end(), [](unsigned char c) { return std::isalnum(c) || c == '.' || c == '-'; }))
    return false;
  if (host.front() == '.' || host.back() == '.' || host.front() == '-') return false;
  *local = host == "localhost";
  return *local || host.find('.') != std::string_view::npos;
}

}  // namespace

bool IsWebUrl(std::string_view url) {
  return (StartsWithNoCase(url, "http://") && url.size() > 7) || (StartsWithNoCase(url, "https://") && url.size() > 8);
}

std::optional<std::string> ResolveInput(std::string_view in) {
  while (!in.empty() && std::isspace(static_cast<unsigned char>(in.front()))) in.remove_prefix(1);
  while (!in.empty() && std::isspace(static_cast<unsigned char>(in.back()))) in.remove_suffix(1);
  if (in.empty() || in.size() > kMaxInput) return std::nullopt;
  if (in.find_first_of(std::string_view("\0\r\n", 3)) != std::string_view::npos) return std::nullopt;

  if (in.find("://") != std::string_view::npos && in.find(' ') == std::string_view::npos) {
    if (IsWebUrl(in)) return std::string(in);
    return std::nullopt;  // any other scheme is rejected, never searched
  }
  bool local = false;
  if (in.find(' ') == std::string_view::npos && LooksLikeHost(in, &local))
    return std::string(local ? "http://" : "https://") + std::string(in);
  return std::string(kSearchPrefix) + PercentEncode(in);
}

}  // namespace aven
