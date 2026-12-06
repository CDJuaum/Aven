#include "core/history_page.h"

#include <cctype>
#include <ctime>

#include "core/url.h"

namespace aven {

std::string HtmlEscape(std::string_view s) {
  std::string out;
  for (char c : s) {
    switch (c) {
      case '&': out += "&amp;"; break;
      case '<': out += "&lt;"; break;
      case '>': out += "&gt;"; break;
      case '"': out += "&quot;"; break;
      case '\'': out += "&#39;"; break;
      default: out += c;
    }
  }
  return out;
}

static int HexVal(char c) {
  if (c >= '0' && c <= '9') return c - '0';
  if (c >= 'a' && c <= 'f') return c - 'a' + 10;
  if (c >= 'A' && c <= 'F') return c - 'A' + 10;
  return -1;
}

std::string QueryParam(std::string_view query, std::string_view key) {
  size_t pos = 0;
  while (pos <= query.size()) {
    size_t amp = query.find('&', pos);
    std::string_view pair = query.substr(pos, amp == std::string_view::npos ? std::string_view::npos : amp - pos);
    size_t eq = pair.find('=');
    if (eq != std::string_view::npos && pair.substr(0, eq) == key) {
      std::string_view v = pair.substr(eq + 1);
      std::string out;
      for (size_t i = 0; i < v.size() && out.size() < 200; ++i) {
        if (v[i] == '+') out += ' ';
        else if (v[i] == '%' && i + 2 < v.size() + 0 && HexVal(v[i + 1]) >= 0 && HexVal(v[i + 2]) >= 0) {
          out += static_cast<char>(HexVal(v[i + 1]) * 16 + HexVal(v[i + 2]));
          i += 2;
        } else out += v[i];
      }
      return out;
    }
    if (amp == std::string_view::npos) break;
    pos = amp + 1;
  }
  return {};
}

std::string RenderHistoryItems(const std::vector<HistoryEntry>& entries) {
  if (entries.empty()) return "<li class=\"empty\">No history.</li>";
  std::string out;
  for (const HistoryEntry& e : entries) {
    char when[32] = "";
    const std::time_t t = static_cast<std::time_t>(e.last_visit);
    if (std::tm* tm = std::localtime(&t)) std::strftime(when, sizeof when, "%Y-%m-%d %H:%M", tm);
    const std::string url = HtmlEscape(e.url);
    const std::string title = HtmlEscape(e.title.empty() ? e.url : e.title);
    out += "<li><time>" + std::string(when) + "</time>";
    out += IsWebUrl(e.url) ? "<a href=\"" + url + "\">" + title + "</a>" : "<span>" + title + "</span>";
    out += "<small>" + url + "</small></li>\n";
  }
  return out;
}

}  // namespace aven
