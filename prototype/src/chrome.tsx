import { useEffect, useRef, useState, type DragEvent, type MouseEvent, type ReactNode, type RefObject } from 'react';
import symbolUrl from '../../brand/svg/aven-symbol.svg?url';
import { Icon, type IconName } from './icons';
import { WORKSPACES, type Action, type Tab, type WsId } from './model';

type Dispatch = (a: Action) => void;
export type DragRef = RefObject<number | null>;

/* ---------- small shared pieces ---------- */

export function Favicon({ tab, size = 16 }: { tab: Tab; size?: number }) {
  if (tab.loading) return <span className="fav spin" style={{ width: size, height: size }} aria-label="Loading" />;
  if (tab.site === 'newtab') return <img className="fav" src={symbolUrl} width={size} height={size} alt="" />;
  if (tab.site === 'settings') return <span className="fav fav-icon"><Icon n="sliders" size={size} /></span>;
  return (
    <span className="fav fav-letter" style={{ width: size, height: size, background: `hsl(${tab.hue} 52% 46%)`, fontSize: size * 0.62 }}>{tab.letter}</span>
  );
}

export function WindowControls() {
  return (
    <div className="wc" aria-hidden="true">
      <span><Icon n="min" size={14} /></span><span><Icon n="max" size={12} /></span><span className="x"><Icon n="close" size={14} /></span>
    </div>
  );
}

export function IconBtn({ n, label, onClick, on, disabled, className = '', size = 18, fill }: {
  n: IconName; label: string; onClick?: (e: MouseEvent<HTMLButtonElement>) => void; on?: boolean; disabled?: boolean; className?: string; size?: number; fill?: boolean;
}) {
  return (
    <button className={`tb-btn ${on ? 'on' : ''} ${className}`} aria-label={label} title={label} aria-pressed={on} disabled={disabled} onClick={onClick}>
      <Icon n={n} size={size} fill={fill} />
    </button>
  );
}

/* ---------- tabs ---------- */

interface TabItemProps {
  tab: Tab; active: boolean; vertical?: boolean; dispatch: Dispatch; dragRef: DragRef;
  onContext: (e: MouseEvent, id: number) => void;
}

export function TabItem({ tab, active, vertical, dispatch, dragRef, onContext }: TabItemProps) {
  const [dragging, setDragging] = useState(false);
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => { if (active) el.current?.scrollIntoView({ inline: 'nearest', block: 'nearest' }); }, [active]);
  const speaker = tab.audible || tab.muted;
  const onOver = (e: DragEvent) => {
    e.preventDefault();
    const from = dragRef.current;
    if (from !== null && from !== tab.id) dispatch({ type: 'move', id: from, overId: tab.id });
  };
  return (
    <div
      ref={el} role="tab" aria-selected={active} tabIndex={0} draggable
      className={`tab ${active ? 'active' : ''} ${tab.pinned ? 'pinned' : ''} ${vertical ? 'v' : ''} ${dragging ? 'dragging' : ''}`}
      title={`${tab.title}\n${tab.url}`}
      onClick={() => dispatch({ type: 'activate', id: tab.id })}
      onAuxClick={(e) => { if (e.button === 1) dispatch({ type: 'close', id: tab.id }); }}
      onContextMenu={(e) => onContext(e, tab.id)}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') dispatch({ type: 'activate', id: tab.id }); }}
      onDragStart={(e) => { dragRef.current = tab.id; setDragging(true); e.dataTransfer.effectAllowed = 'move'; }}
      onDragEnd={() => { dragRef.current = null; setDragging(false); }}
      onDragOver={onOver}
    >
      <Favicon tab={tab} />
      {!tab.pinned && <span className="tab-title">{tab.title}</span>}
      {!tab.pinned && speaker && (
        <button className={`tab-mini ${tab.muted ? 'muted' : ''}`} aria-label={tab.muted ? 'Unmute tab' : 'Mute tab'}
          onClick={(e) => { e.stopPropagation(); dispatch({ type: 'mute', id: tab.id }); }}>
          <Icon n={tab.muted ? 'speakerOff' : 'speaker'} size={14} />
        </button>
      )}
      {tab.pinned && speaker && <span className={`pin-badge ${tab.muted ? 'muted' : ''}`}><Icon n={tab.muted ? 'speakerOff' : 'speaker'} size={10} sw={2} /></span>}
      {!tab.pinned && (
        <button className="tab-mini tab-close" aria-label="Close tab" onClick={(e) => { e.stopPropagation(); dispatch({ type: 'close', id: tab.id }); }}>
          <Icon n="close" size={13} />
        </button>
      )}
    </div>
  );
}

export function TabStrip({ tabs, activeId, dispatch, dragRef, onContext, ws, onTabSearch }: {
  tabs: Tab[]; activeId: number; dispatch: Dispatch; dragRef: DragRef; ws: WsId;
  onContext: (e: MouseEvent, id: number) => void; onTabSearch: (e: MouseEvent<HTMLButtonElement>) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // Keep the active tab visible when the strip is resized (window width changes).
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => el.querySelector('[aria-selected=true]')?.scrollIntoView({ inline: 'nearest', block: 'nearest' }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div className="tabstrip">
      <img className="strip-mark" src={symbolUrl} width="18" height="18" alt="Aven" />
      <div className="tabs" role="tablist" ref={ref}
        onWheel={(e) => { if (ref.current && Math.abs(e.deltaY) > Math.abs(e.deltaX)) ref.current.scrollLeft += e.deltaY; }}>
        {tabs.map((t) => <TabItem key={t.id} tab={t} active={t.id === activeId} dispatch={dispatch} dragRef={dragRef} onContext={onContext} />)}
      </div>
      <IconBtn n="plus" label="New tab" className="new-tab" onClick={() => dispatch({ type: 'new', ws })} />
      <div className="strip-fill" />
      <IconBtn n="chevronDown" label="Search tabs" onClick={onTabSearch} />
      <WindowControls />
    </div>
  );
}

/* ---------- omnibox ---------- */

const HISTORY: [string, string][] = [
  ['Dispatch — Essays', 'dispatch.example/essays'],
  ['Forge — CLI reference', 'forge.example/docs/cli'],
  ['Playbill — Harbour Sessions', 'playbill.example/c/harbour-sessions'],
];

export function Omnibox({ tab, tabs, dispatch, onFocusChange }: { tab: Tab; tabs: Tab[]; dispatch: Dispatch; onFocusChange: (f: boolean) => void }) {
  const [focus, setFocus] = useState(false);
  const [q, setQ] = useState('');
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => onFocusChange(focus), [focus, onFocusChange]);
  useEffect(() => { if (focus) input.current?.select(); }, [focus]);
  const [host = '', ...rest] = tab.url.replace('aven://', '').split('/');
  const internal = tab.url.startsWith('aven://');
  const needle = q.trim().toLowerCase();
  const open = tabs.filter((t) => t.id !== tab.id && (!needle || (t.title + t.url).toLowerCase().includes(needle))).slice(0, 4);
  const hist = HISTORY.filter(([t, u]) => !needle || (t + u).toLowerCase().includes(needle)).slice(0, 3);
  const go = (v: string) => { setFocus(false); input.current?.blur(); if (v.trim()) dispatch({ type: 'navigate', id: tab.id, url: v.trim() }); };
  return (
    <div className="omni">
      {!focus ? (
        <button className="omni-field" onClick={() => { setQ(tab.url); setFocus(true); }} aria-label="Address bar">
          <Icon n={internal ? 'shield' : 'lock'} size={14} />
          <span className="omni-url"><b>{internal ? `aven://${host}` : host}</b>{rest.length > 0 && <i>/{rest.join('/')}</i>}</span>
        </button>
      ) : (
        <div className="omni-field focus">
          <Icon n="search" size={14} />
          <input ref={input} autoFocus value={q} spellCheck={false} placeholder="Search or enter address"
            onChange={(e) => setQ(e.target.value)} onBlur={() => setFocus(false)}
            onKeyDown={(e) => { if (e.key === 'Enter') go(q); if (e.key === 'Escape') setFocus(false); }} />
        </div>
      )}
      {focus && (
        <div className="omni-pop" onMouseDown={(e) => e.preventDefault()}>
          {needle && <button className="sug" onClick={() => go(q)}><Icon n="search" size={15} /><span>Search for <b>“{q.trim()}”</b></span></button>}
          {open.length > 0 && <h6>Open tabs</h6>}
          {open.map((t) => <button key={t.id} className="sug" onClick={() => { setFocus(false); dispatch({ type: 'activate', id: t.id }); }}><Favicon tab={t} size={15} /><span>{t.title}</span><small>Switch to tab</small></button>)}
          {hist.length > 0 && <h6>{needle ? 'History' : 'Frequently visited'}</h6>}
          {hist.map(([t, u]) => <button key={u} className="sug" onClick={() => go(u)}><Icon n="history" size={15} /><span>{t}</span><small>{u}</small></button>)}
        </div>
      )}
    </div>
  );
}

/* ---------- toolbar ---------- */

export function Toolbar({ tab, tabs, dispatch, vertical, onSidebar, sidebarOn, starred, onStar, onMenu, onDownloads, onReload, onOmniFocus }: {
  tab: Tab; tabs: Tab[]; dispatch: Dispatch; vertical: boolean; onSidebar: () => void; sidebarOn: boolean;
  starred: boolean; onStar: () => void; onMenu: (e: MouseEvent<HTMLButtonElement>) => void;
  onDownloads: (e: MouseEvent<HTMLButtonElement>) => void; onReload: () => void; onOmniFocus: (f: boolean) => void;
}) {
  return (
    <div className="toolbar">
      <IconBtn n="sidebar" label="Toggle sidebar" onClick={onSidebar} on={sidebarOn} className="sb-toggle" />
      <div className="nav">
        <IconBtn n="back" label="Back" disabled={tab.site === 'newtab'} />
        <IconBtn n="forward" label="Forward" disabled />
        <IconBtn n="reload" label="Reload" onClick={onReload} />
      </div>
      <Omnibox tab={tab} tabs={tabs} dispatch={dispatch} onFocusChange={onOmniFocus} />
      <div className="actions">
        <IconBtn n="star" label={starred ? 'Remove bookmark' : 'Bookmark this page'} onClick={onStar} on={starred} fill={starred} className="opt star" />
        <IconBtn n="download" label="Downloads" onClick={onDownloads} className="opt" />
        <IconBtn n="dots" label="Menu" onClick={onMenu} />
      </div>
      {vertical && <WindowControls />}
    </div>
  );
}

/* ---------- sidebar ---------- */

const BOOKMARKS: { folder: string; items: [string, string, number, string][] }[] = [
  { folder: 'Reading', items: [['Dispatch', 'dispatch.example', 28, 'D'], ['Slow web notes', 'slowweb.example', 150, 'S'], ['Longform weekly', 'longform.example', 340, 'L']] },
  { folder: 'Tools', items: [['Forge docs', 'forge.example', 205, 'F'], ['Mapline', 'mapline.example', 150, 'M'], ['Ledger', 'ledger.example', 50, 'L']] },
];
const PINNED_SITES: [string, number, string][] = [['Dispatch', 28, 'D'], ['Forge', 205, 'F'], ['Playbill', 340, 'P'], ['Mapline', 150, 'M']];

export function Sidebar({ mode, overlay, peek, vertical, tabs, activeId, dispatch, dragRef, onContext, wsOn, ws, setWs, onTabSearch, onSettings, onDownloads, onLeave, onSite }: {
  mode: 'expanded' | 'collapsed'; overlay: boolean; peek: boolean; vertical: boolean; tabs: Tab[]; activeId: number;
  dispatch: Dispatch; dragRef: DragRef; onContext: (e: MouseEvent, id: number) => void; wsOn: boolean; ws: WsId; setWs: (w: WsId) => void;
  onTabSearch: (e: MouseEvent<HTMLButtonElement>) => void; onSettings: () => void; onDownloads: (e: MouseEvent<HTMLButtonElement>) => void;
  onLeave: () => void; onSite: (letter: string) => void;
}) {
  const [open, setOpen] = useState<Record<string, boolean>>({ Reading: true });
  const collapsed = mode === 'collapsed' && !overlay;
  const pinned = tabs.filter((t) => t.pinned);
  const rest = tabs.filter((t) => !t.pinned);
  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : 'expanded'} ${overlay ? 'overlay' : ''} ${peek ? 'peek' : ''}`} onMouseLeave={onLeave} aria-label="Sidebar">
      {vertical && (
        <div className="sb-head">
          <img src={symbolUrl} width="20" height="20" alt="Aven" />
          {!collapsed && <span className="sb-grow" />}
        </div>
      )}
      <div className="sb-scroll">
        {wsOn && (
          <div className="ws" role="radiogroup" aria-label="Workspaces">
            {WORKSPACES.map((w) => (
              <button key={w.id} role="radio" aria-checked={ws === w.id} className={ws === w.id ? 'on' : ''} title={w.name} onClick={() => setWs(w.id)}>
                <i style={{ background: `hsl(${w.hue} 70% 68%)` }} />{!collapsed && w.name}
              </button>
            ))}
          </div>
        )}
        {vertical ? (
          <>
            <div className="sb-actions">
              <button className="sb-new" onClick={() => dispatch({ type: 'new', ws })} aria-label="New tab"><Icon n="plus" size={16} />{!collapsed && 'New tab'}</button>
              {!collapsed && <IconBtn n="search" label="Search tabs" onClick={onTabSearch} size={16} />}
            </div>
            {pinned.length > 0 && (
              <div className="pin-grid">
                {pinned.map((t) => <TabItem key={t.id} tab={t} active={t.id === activeId} dispatch={dispatch} dragRef={dragRef} onContext={onContext} />)}
              </div>
            )}
            <div className="v-tabs" role="tablist">
              {rest.map((t) => <TabItem key={t.id} tab={t} vertical active={t.id === activeId} dispatch={dispatch} dragRef={dragRef} onContext={onContext} />)}
            </div>
          </>
        ) : (
          <div className="sb-sec">
            {!collapsed && <h6>Pinned sites</h6>}
            <div className={collapsed ? 'sites rail' : 'sites'}>
              {PINNED_SITES.map(([n, h, l]) => (
                <button key={n} title={n} onClick={() => onSite(l)}><span className="fav fav-letter" style={{ width: 18, height: 18, background: `hsl(${h} 52% 46%)`, fontSize: 11 }}>{l}</span>{!collapsed && n}</button>
              ))}
            </div>
          </div>
        )}
        <div className="sb-sec">
          {!collapsed && <h6>Bookmarks</h6>}
          {collapsed ? (
            <button className="rail-btn" title="Bookmarks"><Icon n="bookmark" size={18} /></button>
          ) : (
            BOOKMARKS.map((f) => (
              <div key={f.folder}>
                <button className="folder" aria-expanded={!!open[f.folder]} onClick={() => setOpen({ ...open, [f.folder]: !open[f.folder] })}>
                  <Icon n="chevronRight" size={14} /><Icon n="folder" size={16} />{f.folder}
                </button>
                {open[f.folder] && f.items.map(([n, u, h, l]) => (
                  <button key={u} className="bm"><span className="fav fav-letter" style={{ width: 16, height: 16, background: `hsl(${h} 52% 46%)`, fontSize: 10 }}>{l}</span><span>{n}</span></button>
                ))}
              </div>
            ))
          )}
        </div>
      </div>
      <div className="sb-foot">
        <IconBtn n="download" label="Downloads" onClick={onDownloads} />
        <IconBtn n="sliders" label="Settings" onClick={onSettings} />
      </div>
    </aside>
  );
}

/* ---------- menus & popovers ---------- */

export interface MenuItem {
  label?: string; icon?: IconName; shortcut?: string; onClick?: () => void; sep?: boolean; checked?: boolean; danger?: boolean; disabled?: boolean; row?: ReactNode;
}

export function Menu({ items, x, y, bounds, onClose }: { items: MenuItem[]; x: number; y: number; bounds: { w: number; h: number }; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: x, top: y });
  useEffect(() => {
    const r = ref.current;
    if (r) setPos({ left: Math.max(8, Math.min(x, bounds.w - r.offsetWidth - 8)), top: Math.max(8, Math.min(y, bounds.h - r.offsetHeight - 8)) });
  }, [x, y, bounds.w, bounds.h, items.length]);
  return (
    <div className="menu" ref={ref} style={pos} role="menu" onContextMenu={(e) => e.preventDefault()}>
      {items.map((it, i) =>
        it.sep ? <div key={i} className="menu-sep" /> : it.row ? <div key={i} className="menu-row">{it.row}</div> : (
          <button key={i} role="menuitem" className={`menu-item ${it.danger ? 'danger' : ''}`} disabled={it.disabled} onClick={() => { it.onClick?.(); onClose(); }}>
            <span className="mi-ic">{it.checked ? <Icon n="check" size={15} /> : it.icon ? <Icon n={it.icon} size={16} /> : null}</span>
            <span className="mi-label">{it.label}</span>
            {it.shortcut && <kbd>{it.shortcut}</kbd>}
          </button>
        ))}
    </div>
  );
}

export function DownloadsPop({ x, y, bounds }: { x: number; y: number; bounds: { w: number; h: number } }) {
  const left = Math.max(8, Math.min(x, bounds.w - 328)), top = Math.min(y, bounds.h - 250);
  const rows: [string, string, number][] = [['forge-4.2.0-win-x64.zip', '38 of 45 MB · 12 s left', 84], ['dispatch-essays.pdf', '2.1 MB · Done', 100], ['tidal-rooms.mp3', '61 MB · Done', 100]];
  return (
    <div className="menu pop" style={{ left, top, width: 320 }}>
      <div className="pop-head"><b>Downloads</b><button>Open folder</button></div>
      {rows.map(([n, m, p]) => (
        <div className="dl" key={n}>
          <span className="dl-ic"><Icon n="download" size={16} /></span>
          <div><b>{n}</b><small>{m}</small>{p < 100 && <i className="bar"><u style={{ width: `${p}%` }} /></i>}</div>
        </div>
      ))}
    </div>
  );
}

export function TabSearchPop({ x, y, bounds, tabs, closed, dispatch, onClose }: {
  x: number; y: number; bounds: { w: number; h: number }; tabs: Tab[]; closed: Tab[]; dispatch: Dispatch; onClose: () => void;
}) {
  const [q, setQ] = useState('');
  const n = q.trim().toLowerCase();
  const hit = (t: Tab) => !n || (t.title + t.url).toLowerCase().includes(n);
  const left = Math.max(8, Math.min(x, bounds.w - 368)), top = y;
  return (
    <div className="menu pop" style={{ left, top, width: 360 }}>
      <label className="ts-input"><Icon n="search" size={15} /><input autoFocus placeholder="Search open tabs" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      <div className="ts-list">
        {tabs.filter(hit).map((t) => (
          <button key={t.id} className="sug" onClick={() => { dispatch({ type: 'activate', id: t.id }); onClose(); }}>
            <Favicon tab={t} size={15} /><span>{t.title}</span><small>{t.url.split('/')[0]}</small>
          </button>
        ))}
        {tabs.filter(hit).length === 0 && <p className="ts-empty">No matching tabs</p>}
        {closed.length > 0 && !n && <h6>Recently closed</h6>}
        {!n && closed.slice(0, 1).map((t) => (
          <button key={t.id} className="sug" onClick={() => { dispatch({ type: 'reopen' }); onClose(); }}><Icon n="history" size={15} /><span>{t.title}</span><small>Reopen</small></button>
        ))}
      </div>
    </div>
  );
}
