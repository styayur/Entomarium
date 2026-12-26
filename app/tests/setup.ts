// Vitest setup — runs before every test file (and its module imports).
// jsdom normally exposes localStorage, but under some Node/jsdom combos the bare
// global is undefined at import time; the app modules read it during init, so we
// guarantee a working implementation without overriding a real one.
const g = globalThis as unknown as { localStorage?: Storage };
if (typeof g.localStorage === 'undefined') {
  const store = new Map<string, string>();
  g.localStorage = {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => void store.set(k, String(v)),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    get length() { return store.size; },
  } as Storage;
}
