/** iPhone setup helpers: install detection and the Shortcuts bridge links (PLAN.md §4).
 *  The iCloud links are placeholders until the two shortcuts are built by hand on an iPhone
 *  (Shortcuts → Share → Copy iCloud Link). Keep in sync with docs/SHORTCUTS_SETUP.md. */

/** TODO: replace with the iCloud link for the "Tempo Gate" shortcut. */
export const TEMPO_GATE_SHORTCUT_URL = 'TODO';
/** TODO: replace with the iCloud link for the "Tempo Unlock" shortcut. */
export const TEMPO_UNLOCK_SHORTCUT_URL = 'TODO';
/** TODO: replace with the public URL of docs/SHORTCUTS_SETUP.md (e.g. on GitHub). */
export const SHORTCUTS_GUIDE_URL = 'TODO';

export const isPlaceholder = (url: string) => !url || url === 'TODO';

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

/** URL the "Tempo Gate" shortcut opens to launch the installed app (iOS 16.4+). */
export function webappUrl(): string {
  return appUrl().replace(/^https?:\/\//, 'webapp://');
}

/** Fallback if `webapp://` doesn't open the installed app on a device. */
export function interveneFallbackUrl(): string {
  return `${appUrl()}#/intervene`;
}
