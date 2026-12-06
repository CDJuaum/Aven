// BrowserCore against a fake engine and fake storage: session restore, laziness, history rules, command validation.
#include <cstdio>
#include <map>
#include <string>
#include <vector>

#include "core/browser_core.h"
#include "core/history_page.h"

using namespace aven;

static int failures = 0;
#define CHECK(c) do { if (!(c)) { std::printf("FAIL line %d: %s\n", __LINE__, #c); ++failures; } } while (0)

struct FakeEngine : Engine {
  int next = 1;
  std::map<ViewId, std::string> urls;
  std::map<ViewId, bool> visible;
  std::string last_chrome_json;
  ViewId CreateView(void*, Rect, ViewRole, const std::string& url) override { urls[next] = url; return next++; }
  void SetBounds(ViewId, Rect) override {}
  void SetVisible(ViewId v, bool b) override { visible[v] = b; }
  void Navigate(ViewId v, const std::string& u) override { urls[v] = u; }
  void GoBack(ViewId) override {}
  void GoForward(ViewId) override {}
  void Reload(ViewId) override {}
  void CloseView(ViewId v) override { urls.erase(v); }
  void CloseAll() override { urls.clear(); }
  void PostToChrome(ViewId, const std::string& j) override { last_chrome_json = j; }
};

struct FakeStorage : Storage {
  std::vector<std::tuple<std::string, std::string, bool>> visits;
  SavedSession session;
  bool enabled = true;
  int clears = 0;
  void RecordVisit(const std::string& u, const std::string& t, int64_t, bool nv) override { visits.emplace_back(u, t, nv); }
  std::vector<HistoryEntry> SearchHistory(const std::string&, int) override { return {}; }
  void ClearHistory() override { ++clears; }
  void SaveSession(const SavedSession& s) override { session = s; }
  SavedSession LoadSession() override { return session; }
  bool HistoryEnabled() override { return enabled; }
  void SetHistoryEnabled(bool e) override { enabled = e; }
};

static int Chrome() { return 1; }  // the chrome view is always the first view the core creates

int main() {
  {  // fresh start: one new-tab tab
    FakeEngine e; FakeStorage s;
    BrowserCore c(e, &s, "aven://ui/", "aven://newtab/");
    c.Start(nullptr, {0, 0, 800, 600});
    CHECK(e.urls.size() == 2);  // chrome + one tab
    CHECK(e.urls[2] == "aven://newtab/");
  }
  {  // restore: only the active tab gets a view
    FakeEngine e; FakeStorage s;
    s.session = {{{"https://a.test/", "A"}, {"https://b.test/", "B"}, {"https://c.test/", "C"}}, 1};
    BrowserCore c(e, &s, "aven://ui/", "aven://newtab/");
    c.Start(nullptr, {0, 0, 800, 600});
    CHECK(e.urls.size() == 2);
    CHECK(e.urls[2] == "https://b.test/");
    c.OnChromeCommand(Chrome(), {Command::Type::Hello, "", 0, false});
    CHECK(e.last_chrome_json.find("\"title\":\"A\"") != std::string::npos);  // unloaded tabs keep their saved title
    c.OnChromeCommand(Chrome(), {Command::Type::ActivateTab, "", 3, false});  // tab ids 1..3 -> third
    CHECK(e.urls.size() == 3 && e.urls[3] == "https://c.test/");
    CHECK(s.session.active == 2 && s.session.tabs.size() == 3);
  }
  {  // history: counted once per URL load, title refreshes do not recount, paused means nothing recorded
    FakeEngine e; FakeStorage s;
    BrowserCore c(e, &s, "aven://ui/", "aven://newtab/");
    c.Start(nullptr, {0, 0, 800, 600});
    ViewState st; st.url = "https://x.test/"; st.title = "X"; st.loading = false;
    c.OnViewState(2, st);
    st.title = "X2"; c.OnViewState(2, st);
    CHECK(s.visits.size() == 2 && std::get<2>(s.visits[0]) && !std::get<2>(s.visits[1]));
    st.loading = true; st.url = "https://y.test/"; c.OnViewState(2, st);
    CHECK(s.visits.size() == 2);  // still loading
    c.OnChromeCommand(Chrome(), {Command::Type::SetHistoryEnabled, "", 0, false});
    st.loading = false; c.OnViewState(2, st);
    CHECK(s.visits.size() == 2 && !s.enabled);
    st.url = "aven://newtab/"; c.OnViewState(2, st);
    CHECK(s.visits.size() == 2);  // internal pages are never history
  }
  {  // trust boundary: commands from non-chrome views are ignored; bad input never navigates
    FakeEngine e; FakeStorage s;
    BrowserCore c(e, &s, "aven://ui/", "aven://newtab/");
    c.Start(nullptr, {0, 0, 800, 600});
    c.OnChromeCommand(2, {Command::Type::Navigate, "https://evil.test/", 0, false});
    CHECK(e.urls[2] == "aven://newtab/");
    c.OnChromeCommand(Chrome(), {Command::Type::Navigate, "file:///C:/secret", 0, false});
    CHECK(e.urls[2] == "aven://newtab/");
    c.OnChromeCommand(Chrome(), {Command::Type::ClearHistory, "", 0, false});
    CHECK(s.clears == 1);
    c.OnChromeCommand(Chrome(), {Command::Type::CloseTab, "", 99, false});  // unknown id: no effect
    CHECK(e.urls.size() == 2);
  }
  {  // works with no storage at all
    FakeEngine e;
    BrowserCore c(e, nullptr, "aven://ui/", "aven://newtab/");
    c.Start(nullptr, {0, 0, 800, 600});
    c.OnChromeCommand(Chrome(), {Command::Type::OpenHistory, "", 0, false});
    CHECK(e.urls.size() == 3);
  }
  // history page helpers
  CHECK(HtmlEscape("<a href=\"x\">&'") == "&lt;a href=&quot;x&quot;&gt;&amp;&#39;");
  CHECK(QueryParam("a=1&q=hello+w%C3%B6rld&z=2", "q") == "hello w\xC3\xB6rld");
  CHECK(QueryParam("x=1", "q").empty());
  CHECK(QueryParam("q=%zz", "q") == "%zz");
  {
    std::string html = RenderHistoryItems({{"https://a.test/\"><script>", "<b>t</b>", 0, 1}, {"javascript:alert(1)", "bad", 0, 1}});
    CHECK(html.find("<script>") == std::string::npos && html.find("<b>") == std::string::npos);
    CHECK(html.find("href=\"javascript") == std::string::npos);  // non-web URLs are never links
  }
  std::printf(failures ? "%d failure(s)\n" : "core_test ok\n", failures);
  return failures ? 1 : 0;
}
