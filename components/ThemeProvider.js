'use client';

import { createContext, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

const STORAGE_KEY = 'vendo-theme-preferences';
const DEFAULT_THEMES = {
  light: { mode: 'light', background: '#f4f3ec', surface: '#ffffff', text: '#171916', accent: '#c9f43a' },
  dark: { mode: 'dark', background: '#171916', surface: '#22241f', text: '#f1f1ec', accent: '#c9f43a' },
};
const COLOR_FIELDS = ['background', 'surface', 'text', 'accent'];
const COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

function normalizePreferences(value) {
  const mode = value?.mode === 'dark' ? 'dark' : 'light';
  const defaults = DEFAULT_THEMES[mode];
  return {
    mode,
    ...Object.fromEntries(COLOR_FIELDS.map((field) => [
      field,
      typeof value?.[field] === 'string' && COLOR_PATTERN.test(value[field]) ? value[field] : defaults[field],
    ])),
  };
}

function readableAccentText(hex) {
  const channels = hex.slice(1).match(/.{2}/g).map((channel) => parseInt(channel, 16) / 255);
  const luminance = channels
    .map((channel) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4))
    .reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
  return luminance > 0.179 ? '#171916' : '#ffffff';
}

function applyPreferences(root, preferences) {
  root.dataset.themeMode = preferences.mode;
  root.dataset.themeReady = 'true';
  root.style.setProperty('--ink', preferences.text);
  root.style.setProperty('--paper', preferences.background);
  root.style.setProperty('--surface', preferences.surface);
  root.style.setProperty('--white', preferences.surface);
  root.style.setProperty('--lime', preferences.accent);
  root.style.setProperty('--on-accent', readableAccentText(preferences.accent));
  root.style.setProperty('--muted', `color-mix(in srgb, ${preferences.text} 62%, ${preferences.background})`);
  root.style.setProperty('--line', `color-mix(in srgb, ${preferences.text} 16%, ${preferences.background})`);
  root.style.setProperty('--page-alt', `color-mix(in srgb, ${preferences.background} 94%, ${preferences.text})`);
  root.style.setProperty('--surface-alt', `color-mix(in srgb, ${preferences.surface} 90%, ${preferences.text})`);
}

export default function ThemeProvider({ children }) {
  const pathname = usePathname();
  const preferencesRef = useRef(DEFAULT_THEMES.light);
  const revisionRef = useRef(0);
  const accountIdRef = useRef(null);
  const [preferences, setPreferences] = useState(DEFAULT_THEMES.light);
  const [accountId, setAccountId] = useState('');
  const [revision, setRevision] = useState(0);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  function setCurrentPreferences(value) {
    const normalized = normalizePreferences(value);
    preferencesRef.current = normalized;
    setPreferences(normalized);
  }

  useEffect(() => {
    if (!ready) {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) setCurrentPreferences(JSON.parse(saved));
      } catch {
        setSaveMessage('Could not load saved theme from this browser.');
      }
    }

    let active = true;
    async function loadAccountPreferences() {
      try {
        const response = await fetch('/api/users/me/theme');
        if (response.status === 401) {
          accountIdRef.current = null;
          setAccountId('');
          return;
        }
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Unable to load account theme.');

        if (!active) return;
        const nextAccountId = result.data.userId;
        if (accountIdRef.current !== nextAccountId) {
          accountIdRef.current = nextAccountId;
          setAccountId(nextAccountId);
          revisionRef.current = 0;
          setRevision(0);
          setCurrentPreferences(result.data.themePreferences);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizePreferences(result.data.themePreferences)));
        }
      } catch (error) {
        if (active) {
          setSaveMessage(error.message || 'Could not load account theme.');
        }
      } finally {
        if (active) setReady(true);
      }
    }

    loadAccountPreferences();
    return () => {
      active = false;
    };
  }, [pathname]);

  useEffect(() => {
    applyPreferences(document.documentElement, preferences);
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
    } catch {
      setSaveMessage('Theme could not be saved in this browser.');
    }
  }, [preferences, ready]);

  useEffect(() => {
    if (!accountId || revision === 0) return undefined;
    const timeout = setTimeout(async () => {
      setSaveMessage('Saving to your account…');
      try {
        const response = await fetch('/api/users/me/theme', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ themePreferences: preferences }),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Unable to save account theme.');
        setSaveMessage('Theme saved to your account.');
      } catch (error) {
        setSaveMessage(error.message || 'Could not save theme to your account.');
      }
    }, 350);

    return () => clearTimeout(timeout);
  }, [accountId, preferences, revision]);

  function updatePreferences(changes) {
    const next = normalizePreferences({ ...preferencesRef.current, ...changes });
    preferencesRef.current = next;
    setPreferences(next);
    revisionRef.current += 1;
    setRevision(revisionRef.current);
    setSaveMessage(accountId ? 'Saving to your account…' : 'Saved in this browser. Sign in to sync across devices.');
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      setSaveMessage('Theme could not be saved in this browser.');
    }
  }

  function selectMode(mode) {
    updatePreferences({ ...DEFAULT_THEMES[mode], mode, accent: preferencesRef.current.accent });
  }

  function resetPreferences() {
    updatePreferences(DEFAULT_THEMES[preferencesRef.current.mode]);
  }

  return (
    <>
      {children}
      <div className="theme-control">
        {open&&<section className="theme-panel" aria-label="Theme customization">
          <div className="theme-panel-heading"><div><p>APPEARANCE</p><h2>Customize theme</h2></div><button type="button" onClick={()=>setOpen(false)} aria-label="Close theme settings">×</button></div>
          <div className="theme-mode-options" role="group" aria-label="Color mode">
            <button type="button" className={preferences.mode==='light'?'active':''} aria-pressed={preferences.mode==='light'} disabled={!ready} onClick={()=>selectMode('light')}>☀ Day</button>
            <button type="button" className={preferences.mode==='dark'?'active':''} aria-pressed={preferences.mode==='dark'} disabled={!ready} onClick={()=>selectMode('dark')}>☾ Night</button>
          </div>
          <div className="theme-color-fields">
            {COLOR_FIELDS.map((field)=><label key={field}>{field[0].toUpperCase()+field.slice(1)}<input type="color" value={preferences[field]} disabled={!ready} onChange={event=>updatePreferences({[field]:event.target.value})} /></label>)}
          </div>
          <button type="button" className="theme-reset" disabled={!ready} onClick={resetPreferences}>Reset {preferences.mode} theme</button>
          <p className="theme-save-status" role="status">{saveMessage||(!ready?'Loading saved theme…':accountId?'Changes sync to your account.':'Sign in to sync your theme across devices.')}</p>
        </section>}
        <button className="theme-launcher" type="button" aria-expanded={open} aria-label="Open theme customization" onClick={()=>setOpen(value=>!value)}>◐ Theme</button>
      </div>
    </>
  );
}
