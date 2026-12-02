/** iPhone setup helpers (PLAN.md §4). The "Tempo" shortcut is generated and signed by
 *  scripts/build-shortcut.mjs and served from public/shortcuts/. */

/** Opens the Shortcuts app. */
export const SHORTCUTS_APP_URL = 'shortcuts://';

/** True when running as an installed Home Screen app. */
export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  if (nav.standalone === true) return true;
  return typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches;
}

/** The app's own address, e.g. `https://name.github.io/tempo/`. */
export function appUrl(): string {
  if (typeof window === 'undefined') return 'https://<user>.github.io/tempo/';
  return `${window.location.origin}${import.meta.env.BASE_URL}`;
}

/** The signed shortcut file. Opening it on an iPhone offers "Add Shortcut". */
export function shortcutFileUrl(): string {
  return `${appUrl()}shortcuts/Tempo.shortcut`;
}
