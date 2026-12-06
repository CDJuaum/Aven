export type SiteKey = 'article' | 'docs' | 'video' | 'newtab' | 'settings';
export type WsId = 'personal' | 'work' | 'research';
export type ThemePref = 'system' | 'light' | 'dark';
export type TabLayout = 'horizontal' | 'vertical';
export type SidebarMode = 'off' | 'expanded' | 'collapsed' | 'auto';

export interface Tab {
  id: number;
  title: string;
  url: string;
  site: SiteKey;
  hue: number; // favicon colour
  letter: string;
  pinned: boolean;
  muted: boolean;
  audible: boolean;
  loading: boolean;
  ws: WsId;
}

export const WORKSPACES: { id: WsId; name: string; hue: number }[] = [
  { id: 'personal', name: 'Personal', hue: 268 },
  { id: 'work', name: 'Work', hue: 205 },
  { id: 'research', name: 'Research', hue: 155 },
];

export interface Settings {
  theme: ThemePref;
  layout: TabLayout;
  sidebar: SidebarMode;
  focus: boolean;
  workspaces: boolean;
  suspendMins: number;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  layout: 'horizontal',
  sidebar: 'off',
  focus: false,
  workspaces: false,
  suspendMins: 30,
};

const t = (
  id: number, title: string, url: string, site: SiteKey, hue: number, letter: string, ws: WsId,
  o: Partial<Tab> = {},
): Tab => ({ id, title, url, site, hue, letter, ws, pinned: false, muted: false, audible: false, loading: false, ...o });

export const INITIAL_TABS: Tab[] = [
  t(1, 'Forge Docs', 'forge.example/docs/getting-started', 'docs', 205, 'F', 'work', { pinned: true }),
  t(2, 'Tidal Rooms — live set', 'playbill.example/watch/tidal-rooms', 'video', 340, 'P', 'personal', { pinned: true, audible: true }),
  t(3, 'The case for slower software', 'dispatch.example/essays/slow-software', 'article', 28, 'D', 'personal'),
  t(4, 'Routing guide · Forge', 'forge.example/docs/routing', 'docs', 205, 'F', 'work'),
  t(5, 'New tab', 'aven://newtab', 'newtab', 268, 'A', 'personal'),
  t(6, 'How browsers got heavy', 'dispatch.example/essays/heavy-browsers', 'article', 28, 'D', 'research'),
  t(7, 'The long tail of small tools', 'dispatch.example/essays/small-tools', 'article', 28, 'D', 'research'),
  t(8, 'Night trains of Europe', 'playbill.example/watch/night-trains', 'video', 340, 'P', 'personal'),
  t(9, 'Release notes · Forge 4.2', 'forge.example/docs/releases', 'docs', 205, 'F', 'work', { loading: true }),
];

export interface State {
  tabs: Tab[];
  activeId: number;
  closed: Tab[];
  nextId: number;
}

export const INITIAL_STATE: State = { tabs: INITIAL_TABS, activeId: 3, closed: [], nextId: 10 };

export type Action =
  | { type: 'activate'; id: number }
  | { type: 'new'; ws: WsId }
  | { type: 'close'; id: number }
  | { type: 'closeOthers'; id: number }
  | { type: 'reopen' }
  | { type: 'duplicate'; id: number }
  | { type: 'pin'; id: number }
  | { type: 'mute'; id: number }
  | { type: 'move'; id: number; overId: number }
  | { type: 'loading'; id: number; on: boolean }
  | { type: 'navigate'; id: number; url: string }
  | { type: 'openSettings'; ws: WsId };

export const sortTabs = (tabs: Tab[]) => [...tabs.filter((x) => x.pinned), ...tabs.filter((x) => !x.pinned)];

export function reducer(s: State, a: Action): State {
  const idx = (id: number) => s.tabs.findIndex((x) => x.id === id);
  const map = (id: number, f: (x: Tab) => Tab) => ({ ...s, tabs: s.tabs.map((x) => (x.id === id ? f(x) : x)) });
  switch (a.type) {
    case 'activate':
      return { ...s, activeId: a.id };
    case 'new': {
      const tab = t(s.nextId, 'New tab', 'aven://newtab', 'newtab', 268, 'A', a.ws);
      return { ...s, tabs: [...s.tabs, tab], activeId: tab.id, nextId: s.nextId + 1 };
    }
    case 'openSettings': {
      const ex = s.tabs.find((x) => x.site === 'settings');
      if (ex) return { ...s, activeId: ex.id };
      const tab = t(s.nextId, 'Settings', 'aven://settings', 'settings', 268, 'S', a.ws);
      return { ...s, tabs: [...s.tabs, tab], activeId: tab.id, nextId: s.nextId + 1 };
    }
    case 'close': {
      const i = idx(a.id);
      if (i < 0) return s;
      const tab = s.tabs[i]!;
      const tabs = s.tabs.filter((x) => x.id !== a.id);
      if (tabs.length === 0) {
        const fresh = t(s.nextId, 'New tab', 'aven://newtab', 'newtab', 268, 'A', tab.ws);
        return { ...s, tabs: [fresh], activeId: fresh.id, nextId: s.nextId + 1, closed: [tab, ...s.closed].slice(0, 10) };
      }
      const activeId = s.activeId === a.id ? (tabs[Math.min(i, tabs.length - 1)]?.id ?? s.activeId) : s.activeId;
      return { ...s, tabs, activeId, closed: [tab, ...s.closed].slice(0, 10) };
    }
    case 'closeOthers': {
      const keep = s.tabs.filter((x) => x.id === a.id || x.pinned);
      return { ...s, tabs: keep, activeId: a.id, closed: [...s.tabs.filter((x) => !keep.includes(x)), ...s.closed].slice(0, 10) };
    }
    case 'reopen': {
      const [tab, ...rest] = s.closed;
      if (!tab) return s;
      return { ...s, tabs: [...s.tabs, tab], activeId: tab.id, closed: rest };
    }
    case 'duplicate': {
      const i = idx(a.id);
      const src = s.tabs[i];
      if (!src) return s;
      const copy: Tab = { ...src, id: s.nextId, pinned: false, loading: false };
      const tabs = [...s.tabs];
      tabs.splice(i + 1, 0, copy);
      return { ...s, tabs, activeId: copy.id, nextId: s.nextId + 1 };
    }
    case 'pin':
      return { ...map(a.id, (x) => ({ ...x, pinned: !x.pinned })) };
    case 'mute':
      return map(a.id, (x) => ({ ...x, muted: !x.muted }));
    case 'loading':
      return map(a.id, (x) => ({ ...x, loading: a.on }));
    case 'navigate':
      return map(a.id, (x) => ({ ...x, url: a.url, loading: true }));
    case 'move': {
      const from = idx(a.id), to = idx(a.overId);
      const src = s.tabs[from], dst = s.tabs[to];
      if (from < 0 || to < 0 || from === to || !src || !dst || src.pinned !== dst.pinned) return s;
      const tabs = [...s.tabs];
      tabs.splice(from, 1);
      tabs.splice(to, 0, src);
      return { ...s, tabs };
    }
  }
}
