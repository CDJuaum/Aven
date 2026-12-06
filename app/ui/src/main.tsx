import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { parseState, send, type BrowserState } from './bridge';
import './chrome.css';

function App() {
  const [state, setState] = useState<BrowserState>({ historyEnabled: true, active: 0, tabs: [] });
  const [confirmClear, setConfirmClear] = useState(false); // two-step clear: no modal dialog needed
  const [draft, setDraft] = useState<string | null>(null); // null = show the active tab's URL

  useEffect(() => {
    window.__aven = {
      onState: (raw) => {
        const s = parseState(raw);
        if (s) setState(s);
      },
    };
    send({ cmd: 'hello' });
  }, []);

  const tab = state.tabs.find((t) => t.id === state.active);

  return (
    <div className="chrome">
      <div className="tabs" role="tablist" aria-label="Tabs">
        {state.tabs.map((t) => (
          <div key={t.id} className={'tab' + (t.id === state.active ? ' active' : '')}>
            <button role="tab" aria-selected={t.id === state.active} className="tab-main" onClick={() => send({ cmd: 'activateTab', tab: t.id })}>
              {t.title || t.url || 'New Tab'}
            </button>
            <button className="icon" aria-label={`Close ${t.title || 'tab'}`} onClick={() => send({ cmd: 'closeTab', tab: t.id })}>×</button>
          </div>
        ))}
        <button className="icon" aria-label="New tab" onClick={() => send({ cmd: 'newTab' })}>+</button>
      </div>
      <form
        className="toolbar"
        onSubmit={(e) => {
          e.preventDefault();
          const input = (draft ?? tab?.url ?? '').trim();
          if (input) send({ cmd: 'navigate', input });
          setDraft(null);
        }}
      >
        <button type="button" className="icon" aria-label="Back" disabled={!tab?.canBack} onClick={() => send({ cmd: 'back' })}>←</button>
        <button type="button" className="icon" aria-label="Forward" disabled={!tab?.canForward} onClick={() => send({ cmd: 'forward' })}>→</button>
        <button type="button" className="icon" aria-label={tab?.loading ? 'Loading' : 'Reload'} onClick={() => send({ cmd: 'reload' })}>⟳</button>
        <input
          className="omnibox"
          aria-label="Address or search"
          spellCheck={false}
          value={draft ?? tab?.url ?? ''}
          onChange={(e) => setDraft(e.target.value)}
          onFocus={(e) => e.target.select()}
          onBlur={() => setDraft(null)}
        />
        <button type="button" className="icon" aria-label="History" title="History" onClick={() => send({ cmd: 'openHistory' })}>☰</button>
        <button
          type="button"
          className="icon"
          aria-label="Save history"
          aria-pressed={state.historyEnabled}
          title={state.historyEnabled ? 'History is on (click to pause)' : 'History is paused (click to resume)'}
          onClick={() => send({ cmd: 'setHistory', enabled: !state.historyEnabled })}
        >
          {state.historyEnabled ? '●' : '○'}
        </button>
        <button
          type="button"
          className={'icon' + (confirmClear ? ' danger' : '')}
          aria-label={confirmClear ? 'Confirm clear history' : 'Clear history'}
          title={confirmClear ? 'Click again to clear all history' : 'Clear history'}
          onBlur={() => setConfirmClear(false)}
          onClick={() => {
            if (confirmClear) send({ cmd: 'clearHistory' });
            setConfirmClear(!confirmClear);
          }}
        >
          {confirmClear ? '✓' : '⌫'}
        </button>
      </form>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
