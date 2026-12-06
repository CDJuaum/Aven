#include "storage/sqlite_storage.h"

#include <mutex>

#include "sqlite3.h"

namespace aven {
namespace {

constexpr int kSchemaVersion = 1;
constexpr int kMaxHistoryRows = 50000;  // shortcut: crude row cap, replace with age-based pruning

struct Stmt {
  sqlite3_stmt* s = nullptr;
  Stmt(sqlite3* db, const char* sql) { sqlite3_prepare_v2(db, sql, -1, &s, nullptr); }
  ~Stmt() { sqlite3_finalize(s); }
  explicit operator bool() const { return s != nullptr; }
  void Text(int i, const std::string& v) { sqlite3_bind_text(s, i, v.data(), static_cast<int>(v.size()), SQLITE_TRANSIENT); }
  std::string Col(int i) const {
    const unsigned char* t = sqlite3_column_text(s, i);
    return t ? std::string(reinterpret_cast<const char*>(t), static_cast<size_t>(sqlite3_column_bytes(s, i))) : std::string();
  }
};

class SqliteStorage : public Storage {
 public:
  ~SqliteStorage() override { sqlite3_close(db_); }

  bool Open(const std::string& path) {
    if (sqlite3_open_v2(path.c_str(), &db_, SQLITE_OPEN_READWRITE | SQLITE_OPEN_CREATE | SQLITE_OPEN_FULLMUTEX, nullptr) != SQLITE_OK)
      return false;
    Exec("PRAGMA journal_mode=WAL");
    Exec("PRAGMA synchronous=NORMAL");
    return Migrate();
  }

  void RecordVisit(const std::string& url, const std::string& title, int64_t now, bool new_visit) override {
    std::lock_guard l(mu_);
    Stmt s(db_, new_visit
        ? "INSERT INTO history(url,title,visits,last_visit) VALUES(?1,?2,1,?3) "
          "ON CONFLICT(url) DO UPDATE SET title=?2, visits=visits+1, last_visit=?3"
        : "UPDATE history SET title=?2, last_visit=?3 WHERE url=?1");
    if (!s) return;
    s.Text(1, url);
    s.Text(2, title);
    sqlite3_bind_int64(s.s, 3, now);
    sqlite3_step(s.s);
  }

  std::vector<HistoryEntry> SearchHistory(const std::string& query, int limit) override {
    std::lock_guard l(mu_);
    std::string like = "%";
    for (char c : query) {  // escape LIKE wildcards so user text is literal
      if (c == '%' || c == '_' || c == '\\') like += '\\';
      like += c;
    }
    like += '%';
    Stmt s(db_, "SELECT url,title,visits,last_visit FROM history WHERE url LIKE ?1 ESCAPE '\\' OR title LIKE ?1 ESCAPE '\\' "
                "ORDER BY last_visit DESC LIMIT ?2");
    std::vector<HistoryEntry> out;
    if (!s) return out;
    s.Text(1, like);
    sqlite3_bind_int(s.s, 2, limit);
    while (sqlite3_step(s.s) == SQLITE_ROW)
      out.push_back({s.Col(0), s.Col(1), sqlite3_column_int64(s.s, 3), sqlite3_column_int(s.s, 2)});
    return out;
  }

  void ClearHistory() override {
    std::lock_guard l(mu_);
    Exec("DELETE FROM history");
    Exec("PRAGMA wal_checkpoint(TRUNCATE)");  // so deleted pages do not linger in the -wal file
  }

  void SaveSession(const SavedSession& session) override {
    std::lock_guard l(mu_);
    Exec("BEGIN");
    Exec("DELETE FROM session_tabs");
    int pos = 0;
    for (const SavedTab& t : session.tabs) {
      Stmt s(db_, "INSERT INTO session_tabs(pos,url,title) VALUES(?1,?2,?3)");
      if (!s) continue;
      sqlite3_bind_int(s.s, 1, pos++);
      s.Text(2, t.url);
      s.Text(3, t.title);
      sqlite3_step(s.s);
    }
    SetSetting("active_tab", std::to_string(session.active));
    Exec("COMMIT");
  }

  SavedSession LoadSession() override {
    std::lock_guard l(mu_);
    SavedSession out;
    Stmt s(db_, "SELECT url,title FROM session_tabs ORDER BY pos");
    while (s && sqlite3_step(s.s) == SQLITE_ROW) out.tabs.push_back({s.Col(0), s.Col(1)});
    const std::string a = GetSetting("active_tab", "0");
    out.active = a.size() < 6 && !a.empty() && a.find_first_not_of("0123456789") == std::string::npos ? std::stoi(a) : 0;
    if (out.active < 0 || out.active >= static_cast<int>(out.tabs.size())) out.active = 0;
    return out;
  }

  bool HistoryEnabled() override {
    std::lock_guard l(mu_);
    return GetSetting("history_enabled", "1") != "0";
  }
  void SetHistoryEnabled(bool enabled) override {
    std::lock_guard l(mu_);
    SetSetting("history_enabled", enabled ? "1" : "0");
  }

 private:
  void Exec(const char* sql) { sqlite3_exec(db_, sql, nullptr, nullptr, nullptr); }

  std::string GetSetting(const char* key, const char* fallback) {
    Stmt s(db_, "SELECT value FROM settings WHERE key=?1");
    if (!s) return fallback;
    s.Text(1, key);
    return sqlite3_step(s.s) == SQLITE_ROW ? s.Col(0) : std::string(fallback);
  }
  void SetSetting(const char* key, const std::string& value) {
    Stmt s(db_, "INSERT INTO settings(key,value) VALUES(?1,?2) ON CONFLICT(key) DO UPDATE SET value=?2");
    if (!s) return;
    s.Text(1, key);
    s.Text(2, value);
    sqlite3_step(s.s);
  }

  bool Migrate() {
    int version = 0;
    {
      Stmt s(db_, "PRAGMA user_version");
      if (!s || sqlite3_step(s.s) != SQLITE_ROW) return false;
      version = sqlite3_column_int(s.s, 0);
    }
    if (version > kSchemaVersion) return false;  // database written by a newer Aven: do not touch it
    if (version < 1) {
      Exec("BEGIN");
      Exec("CREATE TABLE history(url TEXT PRIMARY KEY, title TEXT NOT NULL, visits INTEGER NOT NULL, last_visit INTEGER NOT NULL)");
      Exec("CREATE INDEX history_last_visit ON history(last_visit DESC)");
      Exec("CREATE TABLE session_tabs(pos INTEGER PRIMARY KEY, url TEXT NOT NULL, title TEXT NOT NULL)");
      Exec("CREATE TABLE settings(key TEXT PRIMARY KEY, value TEXT NOT NULL)");
      Exec(("PRAGMA user_version=" + std::to_string(kSchemaVersion)).c_str());
      Exec("COMMIT");
    }
    Exec(("DELETE FROM history WHERE url IN (SELECT url FROM history ORDER BY last_visit DESC LIMIT -1 OFFSET " +
          std::to_string(kMaxHistoryRows) + ")").c_str());
    return true;
  }

  sqlite3* db_ = nullptr;
  std::mutex mu_;
};

}  // namespace

std::unique_ptr<Storage> OpenSqliteStorage(const std::string& path) {
  auto s = std::make_unique<SqliteStorage>();
  if (!s->Open(path)) return nullptr;
  return s;
}

}  // namespace aven
