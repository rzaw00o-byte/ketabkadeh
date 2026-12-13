export type ThemePreference = "system" | "light" | "dark";
export const THEME_KEY = "ketabkadeh-theme";
export const THEME_EVENT = "ketabkadeh:theme";

export function parseTheme(value: unknown): ThemePreference {
  return value === "light" || value === "dark" ? value : "system";
}

// Runs in the document head, before the first paint. CSS handles system mode.
export const themeBootstrap = `(function () { try {
  var theme = localStorage.getItem(${JSON.stringify(THEME_KEY)});
  if (theme === "light" || theme === "dark") {
    document.documentElement.setAttribute("data-theme", theme);
  }
} catch (_) { /* storage may be unavailable */ } })();`;

export function getTheme(): ThemePreference {
  return parseTheme(document.documentElement.dataset.theme);
}

function applyTheme(preference: ThemePreference) {
  if (preference === "system") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = preference;
}

export function setTheme(preference: ThemePreference) {
  applyTheme(preference);
  try {
    if (preference === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, preference);
  } catch { /* the current tab still works without storage */ }
  window.dispatchEvent(new Event(THEME_EVENT));
}

export function subscribeTheme(notify: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key !== THEME_KEY && event.key !== null) return;
    if (event.storageArea !== localStorage) return;
    applyTheme(parseTheme(event.newValue));
    notify();
  }
  window.addEventListener(THEME_EVENT, notify);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(THEME_EVENT, notify);
    window.removeEventListener("storage", onStorage);
  };
}
