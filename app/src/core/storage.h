// What the core needs from persistence. Implemented by SQLite (storage/); faked in tests.
#pragma once
#include <cstdint>
#include <string>
#include <vector>

namespace aven {

struct HistoryEntry {
  std::string url, title;
  int64_t last_visit = 0;  // unix seconds
  int visits = 0;
};

struct SavedTab {
  std::string url, title;
};
struct SavedSession {
  std::vector<SavedTab> tabs;
  int active = 0;  // index into tabs
  bool operator==(const SavedSession&) const = default;
};
inline bool operator==(const SavedTab& a, const SavedTab& b) { return a.url == b.url && a.title == b.title; }

class Storage {
 public:
  virtual ~Storage() = default;
  // new_visit=false only refreshes the title of an already-counted visit.
  virtual void RecordVisit(const std::string& url, const std::string& title, int64_t now, bool new_visit) = 0;
  // Empty query returns the most recent entries. Newest first.
  virtual std::vector<HistoryEntry> SearchHistory(const std::string& query, int limit) = 0;
  virtual void ClearHistory() = 0;
  virtual void SaveSession(const SavedSession& session) = 0;
  virtual SavedSession LoadSession() = 0;
  virtual bool HistoryEnabled() = 0;
  virtual void SetHistoryEnabled(bool enabled) = 0;
};

}  // namespace aven
