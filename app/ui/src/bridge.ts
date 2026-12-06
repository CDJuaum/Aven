// Typed edge of the chrome UI. The native side validates every command again; this only keeps the UI honest.
export interface TabView {
  id: number;
  title: string;
  url: string;
  loading: boolean;
  canBack: boolean;
  canForward: boolean;
}
export interface BrowserState {
  historyEnabled: boolean;
  active: number;
  tabs: TabView[];
}

export type Command =
  | { cmd: 'hello' | 'back' | 'forward' | 'reload' | 'newTab' | 'openHistory' | 'clearHistory' }
  | { cmd: 'setHistory'; enabled: boolean }
  | { cmd: 'navigate'; input: string }
  | { cmd: 'closeTab' | 'activateTab'; tab: number };

interface CefQuery {
  request: string;
  onSuccess?: (response: string) => void;
  onFailure?: (code: number, message: string) => void;
}
declare global {
  interface Window {
    cefQuery?: (q: CefQuery) => number;
    __aven?: { onState: (s: unknown) => void };
  }
}

export function send(command: Command): void {
  // shortcut: failures are dropped silently; surface them once there is a place to show errors.
  window.cefQuery?.({ request: JSON.stringify(command) });
}

// Validate state coming from native code before the UI trusts it.
export function parseState(raw: unknown): BrowserState | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as { active?: unknown; tabs?: unknown };
  if (typeof r.active !== 'number' || !Array.isArray(r.tabs)) return null;
  const tabs: TabView[] = [];
  for (const t of r.tabs as unknown[]) {
    if (typeof t !== 'object' || t === null) return null;
    const x = t as Record<string, unknown>;
    if (typeof x.id !== 'number' || typeof x.title !== 'string' || typeof x.url !== 'string') return null;
    tabs.push({ id: x.id, title: x.title, url: x.url, loading: x.loading === true, canBack: x.canBack === true, canForward: x.canForward === true });
  }
  return { historyEnabled: (raw as { historyEnabled?: unknown }).historyEnabled !== false, active: r.active, tabs };
}
