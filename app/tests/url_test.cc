#include <cstdio>
#include <string>

#include "core/url.h"

static int failures = 0;
static void Expect(const char* in, const char* want) {  // want == nullptr means rejected
  auto got = aven::ResolveInput(in);
  const bool ok = want ? (got && *got == want) : !got;
  if (!ok) {
    std::printf("FAIL %-32s got %s\n", in, got ? got->c_str() : "(rejected)");
    ++failures;
  }
}

int main() {
  Expect("example.com", "https://example.com");
  Expect("  example.com/a?b=1 ", "https://example.com/a?b=1");
  Expect("localhost:5173", "http://localhost:5173");
  Expect("https://a.org/x", "https://a.org/x");
  Expect("HTTP://A.ORG", "HTTP://A.ORG");
  Expect("hello world", "https://duckduckgo.com/?q=hello+world");
  Expect("cats", "https://duckduckgo.com/?q=cats");
  Expect("javascript:alert(1)", "https://duckduckgo.com/?q=javascript%3Aalert%281%29");
  Expect("javascript:a.b", "https://duckduckgo.com/?q=javascript%3Aa.b");
  Expect("file:///C:/x", nullptr);
  Expect("data://x", nullptr);
  Expect("aven://ui/index.html", nullptr);
  Expect("", nullptr);
  Expect("   ", nullptr);
  Expect("http://", nullptr);
  if (aven::IsWebUrl("javascript:1") || !aven::IsWebUrl("https://x.y")) { std::printf("FAIL IsWebUrl\n"); ++failures; }
  std::printf(failures ? "%d failure(s)\n" : "url_test ok\n", failures);
  return failures ? 1 : 0;
}
