#include <cstdio>
#include <cstdlib>
#include <string>

#include "storage/sqlite_storage.h"

using namespace aven;
static int failures = 0;
#define CHECK(c) do { if (!(c)) { std::printf("FAIL line %d: %s\n", __LINE__, #c); ++failures; } } while (0)

int main(int argc, char** argv) {
  const std::string path = argc > 1 ? argv[1] : "storage_test.db";
  std::remove(path.c_str());
  {
    auto s = OpenSqliteStorage(path);
    CHECK(s);
    s->RecordVisit("https://a.test/", "Alpha", 100, true);
    s->RecordVisit("https://a.test/", "Alpha 2", 200, true);
    s->RecordVisit("https://b.test/100%_x", "Beta", 150, true);
    s->RecordVisit("https://b.test/100%_x", "Beta new title", 160, false);
    auto all = s->SearchHistory("", 10);
    CHECK(all.size() == 2 && all[0].url == "https://a.test/" && all[0].visits == 2 && all[0].title == "Alpha 2");
    CHECK(all[1].visits == 1 && all[1].title == "Beta new title");
    CHECK(s->SearchHistory("beta", 10).size() == 1);
    CHECK(s->SearchHistory("%", 10).size() == 1);   // wildcard is literal: only the URL containing '%'
    CHECK(s->SearchHistory("_", 10).size() == 1);
    CHECK(s->SearchHistory("nomatch", 10).empty());
    CHECK(s->SearchHistory("' OR 1=1 --", 10).empty());  // bound parameter, not SQL
    s->SaveSession({{{"https://a.test/", "A"}, {"aven://newtab/", "New Tab"}}, 1});
    s->SetHistoryEnabled(false);
  }
  {  // reopen: everything persisted
    auto s = OpenSqliteStorage(path);
    CHECK(s);
    CHECK(!s->HistoryEnabled());
    SavedSession ses = s->LoadSession();
    CHECK(ses.tabs.size() == 2 && ses.active == 1 && ses.tabs[1].url == "aven://newtab/");
    CHECK(s->SearchHistory("", 10).size() == 2);
    s->ClearHistory();
    CHECK(s->SearchHistory("", 10).empty());
    CHECK(s->LoadSession().tabs.size() == 2);  // clearing history leaves the session alone
  }
  CHECK(OpenSqliteStorage("Z:/definitely/not/a/dir/x.db") == nullptr);
  std::remove(path.c_str());
  std::printf(failures ? "%d failure(s)\n" : "storage_test ok\n", failures);
  return failures ? 1 : 0;
}
