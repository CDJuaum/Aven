import { useState } from 'react';
import symbolUrl from '../../brand/svg/aven-symbol.svg?url';
import { Icon } from './icons';
import type { Settings, SidebarMode, TabLayout, ThemePref, Tab } from './model';

/* ---------- Sample websites (fictional; they style themselves, independent of the browser theme) ---------- */

function Article({ tab }: { tab: Tab }) {
  return (
    <div className="pg pg-article">
      <header className="a-head">
        <b>Dispatch</b>
        <nav><span>Essays</span><span>Field notes</span><span>Archive</span><span>About</span></nav>
        <button>Subscribe</button>
      </header>
      <article>
        <p className="a-kicker">Essay · 12 min read</p>
        <h1>{tab.title === 'New tab' ? 'The case for slower software' : tab.title}</h1>
        <p className="a-dek">Every year our tools get faster and our days get busier. A short argument for software that waits for us instead.</p>
        <p className="a-by"><i /> Mara Lindqvist <span>· Nov 28</span></p>
        <div className="a-hero" />
        <p>There is a particular kind of quiet that arrives when an application does exactly what you asked and then stops. No badge, no prompt to rate it, no suggestion that you might also enjoy something else. It is rare enough now that it feels like a luxury.</p>
        <p>We spent two decades making software respond in milliseconds. We did not spend the same effort asking what it should respond to. The result is tools that are very quick at interrupting us.</p>
        <blockquote>Speed is a property of the machine. Calm is a property of the design.</blockquote>
        <p>Consider the humble browser tab. It began as a way to keep a page open. It has become a to-do list, a reading queue, a memory aid and, for many people, a source of low-grade guilt. The tab bar that once held three items now holds sixty.</p>
        <h2>What slower could mean</h2>
        <p>Slower does not mean sluggish. It means deliberate: pages that load what you need first, background work that waits its turn, and interfaces that keep still while you read.</p>
        <p>None of this is exotic. It is mostly a matter of deciding, early, who the software is for.</p>
      </article>
    </div>
  );
}

function Docs({ tab }: { tab: Tab }) {
  return (
    <div className="pg pg-docs">
      <header className="d-head"><b>forge</b><span className="d-search">Search docs <kbd>/</kbd></span><span>v4.2</span></header>
      <div className="d-body">
        <nav className="d-nav">
          <h6>Start</h6><a className="on">Getting started</a><a>Installation</a><a>Project layout</a>
          <h6>Guides</h6><a>Routing</a><a>Data loading</a><a>Deployment</a><a>Testing</a>
          <h6>Reference</h6><a>CLI</a><a>Config</a><a>Release notes</a>
        </nav>
        <main>
          <p className="d-crumb">Start / Getting started</p>
          <h1>{tab.title.replace(' · Forge', '').replace('Forge Docs', 'Getting started')}</h1>
          <p>Forge is a small build tool for web apps. This guide takes about five minutes and ends with a running dev server.</p>
          <h2>Create a project</h2>
          <pre><code><span className="c"># scaffold into ./my-app</span>{'\n'}npm create forge@latest my-app{'\n'}cd my-app{'\n'}npm install{'\n'}npm run dev</code></pre>
          <p>Open <code>http://localhost:4000</code>. Edits are applied without a full reload.</p>
          <h2>Project layout</h2>
          <pre><code>my-app/{'\n'}├─ src/{'\n'}│  ├─ routes/{'\n'}│  └─ main.ts{'\n'}├─ forge.config.ts{'\n'}└─ package.json</code></pre>
        </main>
        <aside className="d-toc"><h6>On this page</h6><a className="on">Create a project</a><a>Project layout</a><a>Next steps</a></aside>
      </div>
    </div>
  );
}

function Video({ tab }: { tab: Tab }) {
  return (
    <div className="pg pg-video">
      <header className="v-head"><b>playbill</b><span className="v-search">Search</span></header>
      <div className="v-body">
        <div className="v-main">
          <div className="v-player">
            <div className="v-play"><Icon n="play" size={26} fill /></div>
            <div className="v-bar"><i /></div>
          </div>
          <h1>{tab.title}</h1>
          <p className="v-meta">Harbour Sessions · 48K views · 3 days ago</p>
        </div>
        <ul className="v-side">
          {['Glass Hours — ambient set', 'Rooftop radio, episode 14', 'A walk through Lisbon at dusk', 'Modular synth for beginners', 'Night trains of Europe'].map((t, i) => (
            <li key={t}><span style={{ background: `linear-gradient(135deg, hsl(${200 + i * 40} 40% 30%), hsl(${240 + i * 40} 45% 18%))` }} /><div><b>{t}</b><small>Harbour Sessions</small></div></li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function NewTab() {
  const sites = [['D', 'Dispatch', 28], ['F', 'Forge', 205], ['P', 'Playbill', 340], ['M', 'Mapline', 150], ['L', 'Ledger', 50], ['N', 'Notes', 268]] as const;
  return (
    <div className="pg pg-newtab">
      <img src={symbolUrl} alt="" width="64" height="64" />
      <div className="n-search"><Icon n="search" size={17} /> Search or enter address</div>
      <div className="n-sites">
        {sites.map(([l, n, h]) => (
          <div key={n}><span style={{ background: `hsl(${h} 55% 45%)` }}>{l}</span>{n}</div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Settings (internal page, uses browser tokens) ---------- */

function Seg<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="seg" role="radiogroup">
      {options.map(([v, label]) => (
        <button key={v} role="radio" aria-checked={value === v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>{label}</button>
      ))}
    </div>
  );
}

function Switch({ on, onChange, label, disabled }: { on: boolean; onChange?: (v: boolean) => void; label: string; disabled?: boolean }) {
  return <button role="switch" aria-checked={on} aria-label={label} disabled={disabled} className={'switch' + (on ? ' on' : '')} onClick={() => onChange?.(!on)}><i /></button>;
}

function Row({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return <div className="s-row"><div><b>{title}</b>{hint && <p>{hint}</p>}</div><div className="s-ctl">{children}</div></div>;
}

function LayoutCard({ kind, on, onClick }: { kind: TabLayout; on: boolean; onClick: () => void }) {
  return (
    <button className={'lay' + (on ? ' on' : '')} onClick={onClick} aria-pressed={on}>
      <svg viewBox="0 0 96 60" width="96" height="60" aria-hidden="true">
        <rect x="1" y="1" width="94" height="58" rx="5" className="l-win" />
        {kind === 'horizontal' ? (
          <><rect x="6" y="6" width="18" height="6" rx="2" className="l-hi" /><rect x="27" y="6" width="14" height="6" rx="2" className="l-lo" /><rect x="44" y="6" width="14" height="6" rx="2" className="l-lo" /><rect x="6" y="16" width="84" height="5" rx="2.5" className="l-lo" /></>
        ) : (
          <><rect x="6" y="6" width="20" height="48" rx="3" className="l-lo" /><rect x="9" y="10" width="14" height="5" rx="2" className="l-hi" /><rect x="9" y="18" width="14" height="5" rx="2" className="l-lo2" /><rect x="9" y="26" width="14" height="5" rx="2" className="l-lo2" /><rect x="30" y="6" width="60" height="5" rx="2.5" className="l-lo" /></>
        )}
      </svg>
      {kind === 'horizontal' ? 'Horizontal' : 'Vertical'}
    </button>
  );
}

const SETTINGS_NAV = ['General', 'Appearance', 'Layout', 'Performance', 'Privacy', 'Shortcuts'] as const;
type SettingsSection = (typeof SETTINGS_NAV)[number];

export function SettingsPage({ s, set }: { s: Settings; set: (p: Partial<Settings>) => void }) {
  const [sec, setSec] = useState<SettingsSection>('Layout');
  const vertical = s.layout === 'vertical';
  return (
    <div className="pg pg-settings">
      <nav>
        <h2>Settings</h2>
        {SETTINGS_NAV.map((n) => <button key={n} className={n === sec ? 'on' : ''} onClick={() => setSec(n)}>{n}</button>)}
      </nav>
      <main>
        <h1>{sec}</h1>
        {sec === 'Appearance' && (
          <section>
            <Row title="Theme" hint="System follows your operating system."><Seg<ThemePref> value={s.theme} onChange={(theme) => set({ theme })} options={[['system', 'System'], ['light', 'Light'], ['dark', 'Dark']]} /></Row>
            <Row title="Accent colour" hint="Violet is the default. More accents are planned."><span className="swatch" /></Row>
            <Row title="Interface font" hint="Geist, bundled with Aven."><span className="s-val">Geist</span></Row>
          </section>
        )}
        {sec === 'Layout' && (
          <section>
            <Row title="Tab layout" hint="Switching keeps every tab and your session exactly as they are.">
              <div className="lay-row"><LayoutCard kind="horizontal" on={!vertical} onClick={() => set({ layout: 'horizontal' })} /><LayoutCard kind="vertical" on={vertical} onClick={() => set({ layout: 'vertical' })} /></div>
            </Row>
            <Row title="Sidebar" hint={vertical ? 'Vertical tabs live in the sidebar, so it cannot be turned off.' : 'Optional. Auto-hide slides over the page without resizing it.'}>
              <Seg<SidebarMode> value={s.sidebar} onChange={(sidebar) => set({ sidebar })} options={[...(vertical ? [] : [['off', 'Off'] as [SidebarMode, string]]), ['expanded', 'Expanded'], ['collapsed', 'Collapsed'], ['auto', 'Auto-hide']]} />
            </Row>
            <Row title="Distraction-free mode" hint="Hides all browser chrome. Move to the top or left edge to bring it back."><Switch on={s.focus} onChange={(focus) => set({ focus })} label="Distraction-free mode" /></Row>
            <Row title="Workspaces" hint="Group tabs by context. Off by default."><Switch on={s.workspaces} onChange={(workspaces) => set({ workspaces })} label="Workspaces" /></Row>
          </section>
        )}
        {sec === 'Performance' && (
          <section>
            <Row title="Suspend background tabs" hint="Free memory from tabs you have not used for a while. They reload when you return."><Seg<string> value={String(s.suspendMins)} onChange={(v) => set({ suspendMins: Number(v) })} options={[['15', '15 min'], ['30', '30 min'], ['60', '1 hour'], ['0', 'Never']]} /></Row>
            <Row title="Never suspend" hint="Tabs playing audio or in a call, downloading, or with unsaved form input are always kept alive."><Switch on disabled label="Protected tabs" /></Row>
            <Row title="Restore session lazily" hint="Only the active tab loads at startup; the rest load when opened."><Switch on label="Lazy restore" /></Row>
          </section>
        )}
        {(sec === 'General' || sec === 'Privacy' || sec === 'Shortcuts') && <p className="s-later">This section is designed in a later phase.</p>}
      </main>
    </div>
  );
}

export function Page({ tab, s, set }: { tab: Tab; s: Settings; set: (p: Partial<Settings>) => void }) {
  switch (tab.site) {
    case 'article': return <Article tab={tab} />;
    case 'docs': return <Docs tab={tab} />;
    case 'video': return <Video tab={tab} />;
    case 'newtab': return <NewTab />;
    case 'settings': return <SettingsPage s={s} set={set} />;
  }
}
