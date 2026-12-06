import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type MouseEvent } from 'react';
import { DownloadsPop, Menu, Sidebar, TabSearchPop, TabStrip, Toolbar, type MenuItem } from './chrome';
import { Icon } from './icons';
import {
  DEFAULT_SETTINGS, INITIAL_STATE, reducer, sortTabs,
  type Settings, type SidebarMode, type TabLayout, type ThemePref,
} from './model';
import { Page } from './pages';

type Size = 'xs' | 's' | 'm' | 'l';
type MenuState =
  | { kind: 'main' | 'downloads' | 'tabsearch'; x: number; y: number }
  | { kind: 'tab'; x: number; y: number; id: number };

const WIDTHS: [string, number | null][] = [['Fit', null], ['1280', 1280], ['960', 960], ['720', 720], ['520', 520]];

function Seg<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="demo-grp">
      <span>{label}</span>
      <div className="seg" role="radiogroup" aria-label={label}>
        {options.map(([v, l]) => <button key={v} role="radio" aria-checked={value === v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>{l}</button>)}
      </div>
    </div>
  );
}

export default function App() {
  const [st, dispatch] = useReducer(reducer, INITIAL_STATE);
  const [s, setS] = useState<Settings>(DEFAULT_SETTINGS);
  const set = useCallback((p: Partial<Settings>) => setS((o) => ({ ...o, ...p })), []);
  const [ws, setWs] = useState<'personal' | 'work' | 'research'>('personal');
  const [width, setWidth] = useState<number | null>(null);
  const [size, setSize] = useState<Size>('l');
  const [box, setBox] = useState({ w: 1200, h: 700 });
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [peek, setPeek] = useState(false);
  const [reveal, setReveal] = useState(false);
  const [omniFocus, setOmniFocus] = useState(false);
  const [starred, setStarred] = useState<Record<number, boolean>>({});
  const [zoom, setZoom] = useState(100);
  const [sysDark, setSysDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches);
  const win = useRef<HTMLDivElement>(null);
  const drag = useRef<number | null>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const m = matchMedia('(prefers-color-scheme: dark)');
    const f = () => setSysDark(m.matches);
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  const theme = s.theme === 'system' ? (sysDark ? 'dark' : 'light') : s.theme;

  useEffect(() => {
    const el = win.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const w = e?.contentRect.width ?? 1200;
      setBox({ w, h: e?.contentRect.height ?? 700 });
      setSize(w < 640 ? 'xs' : w < 860 ? 's' : w < 1120 ? 'm' : 'l');
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { setMenu(null); setPeek(false); } };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, []);

  // Loading spinners settle on their own so the loading state is visible but never stuck.
  const loadingKey = st.tabs.filter((t) => t.loading && t.id !== 9).map((t) => t.id).join();
  useEffect(() => {
    const ids = loadingKey ? loadingKey.split(',').map(Number) : [];
    const h = window.setTimeout(() => ids.forEach((id) => dispatch({ type: 'loading', id, on: false })), 1300);
    return () => clearTimeout(h);
  }, [loadingKey]);

  const vertical = s.layout === 'vertical';
  const visible = useMemo(() => sortTabs(st.tabs).filter((t) => !s.workspaces || t.ws === ws), [st.tabs, s.workspaces, ws]);
  const active = st.tabs.find((t) => t.id === st.activeId) ?? st.tabs[0]!;

  // Effective sidebar mode: vertical tabs need it; distraction-free forces it to auto-hide; narrow windows condense it.
  let eff: SidebarMode = s.sidebar;
  if (vertical && eff === 'off') eff = 'expanded';
  if (s.focus && eff !== 'off') eff = 'auto';
  if (s.focus && vertical) eff = 'auto';
  if (eff === 'expanded' && (size === 'xs' || size === 's')) eff = 'collapsed';
  const overlay = eff === 'auto';
  const sidebarShown = eff !== 'off';

  const openAt = (kind: 'main' | 'downloads' | 'tabsearch', e: MouseEvent<HTMLElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    const w = win.current!.getBoundingClientRect();
    setMenu({ kind, x: kind === 'main' ? b.right - w.left - 250 : b.left - w.left - (kind === 'downloads' ? 280 : 300), y: b.bottom - w.top + 6 });
  };
  const onTabContext = (e: MouseEvent, id: number) => {
    e.preventDefault();
    const w = win.current!.getBoundingClientRect();
    setMenu({ kind: 'tab', x: e.clientX - w.left, y: e.clientY - w.top, id });
  };
  const reload = () => { dispatch({ type: 'loading', id: active.id, on: true }); };
  const toggleSidebar = () => {
    if (eff === 'off') set({ sidebar: 'expanded' });
    else if (overlay) setPeek((p) => !p);
    else set({ sidebar: eff === 'expanded' ? 'collapsed' : 'expanded' });
  };
  const sidebarLeave = () => { clearTimeout(timer.current); timer.current = window.setTimeout(() => setPeek(false), 280); };
  const sidebarEnter = () => { clearTimeout(timer.current); setPeek(true); };
  const chromeShown = !s.focus || reveal || !!menu || omniFocus;
  const onSite = (letter: string) => {
    const t = st.tabs.find((x) => x.letter === letter);
    if (t) dispatch({ type: 'activate', id: t.id }); else dispatch({ type: 'new', ws });
  };

  const items = (): MenuItem[] => {
    if (!menu) return [];
    if (menu.kind === 'tab') {
      const t = st.tabs.find((x) => x.id === menu.id);
      if (!t) return [];
      return [
        { label: 'New tab to the right', icon: 'plus', onClick: () => dispatch({ type: 'new', ws: t.ws }) },
        { label: 'Reload', icon: 'reload', onClick: () => dispatch({ type: 'loading', id: t.id, on: true }), shortcut: 'Ctrl R' },
        { label: 'Duplicate', icon: 'copy', onClick: () => dispatch({ type: 'duplicate', id: t.id }) },
        { label: t.pinned ? 'Unpin tab' : 'Pin tab', icon: 'pin', onClick: () => dispatch({ type: 'pin', id: t.id }) },
        { label: t.muted ? 'Unmute site' : 'Mute site', icon: t.muted ? 'speaker' : 'speakerOff', onClick: () => dispatch({ type: 'mute', id: t.id }), disabled: !t.audible && !t.muted },
        { sep: true },
        { label: 'Close other tabs', onClick: () => dispatch({ type: 'closeOthers', id: t.id }) },
        { label: 'Reopen closed tab', icon: 'history', onClick: () => dispatch({ type: 'reopen' }), shortcut: 'Ctrl Shift T', disabled: st.closed.length === 0 },
        { sep: true },
        { label: 'Close tab', icon: 'close', onClick: () => dispatch({ type: 'close', id: t.id }), shortcut: 'Ctrl W' },
      ];
    }
    if (menu.kind === 'main') {
      return [
        { label: 'New tab', icon: 'plus', shortcut: 'Ctrl T', onClick: () => dispatch({ type: 'new', ws }) },
        { label: 'New window', icon: 'window', shortcut: 'Ctrl N' },
        { label: 'Reopen closed tab', icon: 'history', shortcut: 'Ctrl Shift T', onClick: () => dispatch({ type: 'reopen' }), disabled: st.closed.length === 0 },
        { sep: true },
        { label: 'Bookmarks', icon: 'bookmark', shortcut: 'Ctrl Shift O' },
        { label: 'History', icon: 'history', shortcut: 'Ctrl H' },
        { label: 'Downloads', icon: 'download', shortcut: 'Ctrl J' },
        { sep: true },
        { row: (
          <><span>Zoom</span><span className="zoom"><button aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(50, z - 10))}>−</button><b>{zoom}%</b><button aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(200, z + 10))}>+</button></span></>
        ) },
        { sep: true },
        { label: 'Vertical tabs', checked: vertical, onClick: () => set({ layout: vertical ? 'horizontal' : 'vertical' }) },
        { label: 'Sidebar', icon: 'sidebar', checked: s.sidebar !== 'off' && !vertical, onClick: () => set({ sidebar: s.sidebar === 'off' ? 'expanded' : 'off' }), disabled: vertical },
        { label: 'Distraction-free mode', icon: 'focus', shortcut: 'Ctrl Shift F', onClick: () => set({ focus: !s.focus }), checked: s.focus },
        { row: (
          <><span>Theme</span><span className="seg sm">{(['system', 'light', 'dark'] as ThemePref[]).map((t) => <button key={t} className={s.theme === t ? 'on' : ''} aria-label={t} onClick={() => set({ theme: t })}><Icon n={t === 'system' ? 'window' : t === 'light' ? 'sun' : 'moon'} size={14} /></button>)}</span></>
        ) },
        { sep: true },
        { label: 'Settings', icon: 'sliders', shortcut: 'Ctrl ,', onClick: () => dispatch({ type: 'openSettings', ws }) },
      ];
    }
    return [];
  };

  const Sb = sidebarShown && (
    <Sidebar
      mode={eff === 'collapsed' ? 'collapsed' : 'expanded'} overlay={overlay} peek={peek} vertical={vertical}
      tabs={visible} activeId={st.activeId} dispatch={dispatch} dragRef={drag} onContext={onTabContext}
      wsOn={s.workspaces} ws={ws} setWs={(w) => { setWs(w); const f = st.tabs.find((t) => t.ws === w); if (f) dispatch({ type: 'activate', id: f.id }); }}
      onTabSearch={(e) => openAt('tabsearch', e)} onSettings={() => dispatch({ type: 'openSettings', ws })} onDownloads={(e) => openAt('downloads', e)}
      onLeave={sidebarLeave} onSite={onSite}
    />
  );
  const toolbar = (
    <Toolbar tab={active} tabs={visible} dispatch={dispatch} vertical={vertical} onSidebar={toggleSidebar} sidebarOn={eff === 'expanded' || (overlay && peek)}
      starred={!!starred[active.id]} onStar={() => setStarred((o) => ({ ...o, [active.id]: !o[active.id] }))}
      onMenu={(e) => openAt('main', e)} onDownloads={(e) => openAt('downloads', e)} onReload={reload} onOmniFocus={setOmniFocus} />
  );
  const chromeCls = `chrome ${s.focus ? 'float' : ''} ${chromeShown ? 'shown' : ''}`;
  const stage = (
    <div className="stage" data-theme={theme}>
      <div className="demo" role="toolbar" aria-label="Prototype controls">
        <b className="demo-title">Prototype controls</b>
        <Seg<ThemePref> label="Theme" value={s.theme} onChange={(theme) => set({ theme })} options={[['system', 'System'], ['light', 'Light'], ['dark', 'Dark']]} />
        <Seg<TabLayout> label="Tabs" value={s.layout} onChange={(layout) => set({ layout })} options={[['horizontal', 'Horizontal'], ['vertical', 'Vertical']]} />
        <Seg<SidebarMode> label="Sidebar" value={s.sidebar} onChange={(sidebar) => set({ sidebar })} options={[['off', 'Off'], ['expanded', 'Expanded'], ['collapsed', 'Collapsed'], ['auto', 'Auto-hide']]} />
        <Seg<string> label="Focus" value={s.focus ? 'on' : 'off'} onChange={(v) => set({ focus: v === 'on' })} options={[['off', 'Off'], ['on', 'Distraction-free']]} />
        <Seg<string> label="Workspaces" value={s.workspaces ? 'on' : 'off'} onChange={(v) => set({ workspaces: v === 'on' })} options={[['off', 'Off'], ['on', 'On']]} />
        <Seg<string> label="Window" value={String(width ?? 'Fit')} onChange={(v) => setWidth(v === 'Fit' ? null : Number(v))} options={WIDTHS.map(([l, w]) => [String(w ?? 'Fit'), l])} />
      </div>
      <div className="desk">
        <div className="win" ref={win} data-theme={theme} data-layout={s.layout} data-size={size} data-focus={s.focus} data-sidebar={eff}
          style={{ width: width ? `min(${width}px, 100%)` : '100%' }}
          onMouseDown={(e) => { if (menu && !(e.target as HTMLElement).closest('.menu')) setMenu(null); }}>
          {!vertical && (
            <div className={chromeCls} onMouseLeave={() => setReveal(false)}>
              <TabStrip tabs={visible} activeId={st.activeId} dispatch={dispatch} dragRef={drag} onContext={onTabContext} ws={ws} onTabSearch={(e) => openAt('tabsearch', e)} />
              {toolbar}
            </div>
          )}
          <div className="body">
            {sidebarShown && !overlay && Sb}
            <div className="main">
              {vertical && <div className={chromeCls} onMouseLeave={() => setReveal(false)}>{toolbar}</div>}
              <div className="viewport" style={{ ['--zoom' as string]: zoom / 100 }}>
                <div className="page-scroll"><div className="zoomer"><Page tab={active} s={s} set={set} /></div></div>
              </div>
            </div>
            {sidebarShown && overlay && Sb}
            {overlay && <div className="hot hot-left" onMouseEnter={sidebarEnter} />}
          </div>
          {s.focus && <div className="hot hot-top" onMouseEnter={() => setReveal(true)} onMouseLeave={(e) => { if (!(e.relatedTarget as HTMLElement | null)?.closest?.('.chrome')) setReveal(false); }}><i className="handle" /></div>}
          {menu && (menu.kind === 'main' || menu.kind === 'tab') && <Menu items={items()} x={menu.x} y={menu.y} bounds={box} onClose={() => setMenu(null)} />}
          {menu?.kind === 'downloads' && <DownloadsPop x={menu.x} y={menu.y} bounds={box} />}
          {menu?.kind === 'tabsearch' && <TabSearchPop x={menu.x} y={menu.y} bounds={box} tabs={visible} closed={st.closed} dispatch={dispatch} onClose={() => setMenu(null)} />}
        </div>
      </div>
    </div>
  );
  return stage;
}
