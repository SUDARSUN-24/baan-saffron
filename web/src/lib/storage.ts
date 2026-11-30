/** localStorage / sessionStorage that never throws (private mode, blocked storage, iframes). */
function make(kind: 'localStorage' | 'sessionStorage') {
  const s = () => { try { return window[kind]; } catch { return null; } };
  return {
    get(key: string): string | null { try { return s()?.getItem(key) ?? null; } catch { return null; } },
    set(key: string, value: string) { try { s()?.setItem(key, value); } catch { /* ignore */ } },
    remove(key: string) { try { s()?.removeItem(key); } catch { /* ignore */ } },
    getJSON<T>(key: string, fallback: T): T {
      try { const v = s()?.getItem(key); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; }
    },
    setJSON(key: string, value: unknown) { try { s()?.setItem(key, JSON.stringify(value)); } catch { /* ignore */ } },
  };
}
export const storage = make('localStorage');
export const session = make('sessionStorage');
