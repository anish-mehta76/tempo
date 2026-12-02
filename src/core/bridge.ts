/** iOS Shortcuts bridge (PLAN.md §4). Pure string building/parsing — no DOM. */

export const UNLOCK_SHORTCUT_NAME = 'Tempo Unlock';

/** URL that runs the "Tempo Unlock" shortcut with the minutes as text input. */
export function unlockShortcutUrl(minutes: number, shortcutName = UNLOCK_SHORTCUT_NAME): string {
  const m = Math.max(0, Math.round(minutes));
  return `shortcuts://run-shortcut?name=${encodeURIComponent(shortcutName)}&input=text&text=${m}`;
}

export interface LaunchParams {
  /** App the user was trying to open, e.g. 'Instagram'. */
  app?: string;
}

/** Reads launch params from a location hash like '#/intervene?app=Instagram' and/or a search
 *  string like '?app=Instagram' (the https fallback may put them in either place). */
export function parseLaunchParams(hash: string, search = ''): LaunchParams {
  const fromHash = hash.includes('?') ? hash.slice(hash.indexOf('?') + 1) : '';
  const params = new URLSearchParams(fromHash || search.replace(/^\?/, ''));
  const app = params.get('app')?.trim();
  return app ? { app: app.slice(0, 40) } : {};
}

/** Path ('#/…' without the '#') to land on when the app launches.
 *  Locked + onboarded → straight to the intervention (webapp:// launches ignore paths).
 *  A launch that already targets a specific screen keeps it. */
export function launchPath(opts: { onboarded: boolean; locked: boolean; inSession: boolean; currentPath: string }): string | undefined {
  const { onboarded, locked, inSession, currentPath } = opts;
  if (!onboarded) return currentPath.startsWith('/onboarding') ? undefined : '/onboarding';
  const isRoot = currentPath === '' || currentPath === '/';
  if (!isRoot) return undefined;
  if (inSession) return '/review';
  if (locked) return '/intervene';
  return undefined;
}
