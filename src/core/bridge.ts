/** iOS Shortcuts bridge (PLAN.md §4). Pure string building/parsing — no DOM. */

/** The one shortcut Tempo installs. The "App is opened" automation runs it with no input
 *  (it opens Tempo unless you're unlocked); Tempo runs it with the minutes you earned. */
export const SHORTCUT_NAME = 'Tempo';

/** URL schemes that open each supported app directly. */
export const APP_URL_SCHEMES: Record<string, string> = {
  Instagram: 'instagram://',
  TikTok: 'tiktok://',
  Reddit: 'reddit://',
  X: 'twitter://',
  YouTube: 'youtube://',
  Snapchat: 'snapchat://',
};

/** URL that runs the "Tempo" shortcut with the minutes as text input, then (if known) opens
 *  the app the user was heading to. */
export function unlockShortcutUrl(minutes: number, targetApp?: string, shortcutName = SHORTCUT_NAME): string {
  const m = Math.max(0, Math.round(minutes));
  const back = targetApp ? APP_URL_SCHEMES[targetApp] : undefined;
  const q = `name=${encodeURIComponent(shortcutName)}&input=text&text=${m}`;
  return back
    ? `shortcuts://x-callback-url/run-shortcut?${q}&x-success=${encodeURIComponent(back)}`
    : `shortcuts://run-shortcut?${q}`;
}

export interface LaunchParams {
  /** App the user was trying to open, e.g. 'Instagram'. */
  app?: string;
  /** True when the "Tempo" shortcut opened the app, which proves it's set up. */
  viaShortcut?: boolean;
}

/** Reads launch params from a location hash like '#/intervene?app=Instagram' and/or a search
 *  string like '?app=Instagram' (the https fallback may put them in either place). */
export function parseLaunchParams(hash: string, search = ''): LaunchParams {
  const fromHash = hash.includes('?') ? hash.slice(hash.indexOf('?') + 1) : '';
  const params = new URLSearchParams(fromHash || search.replace(/^\?/, ''));
  const app = params.get('app')?.trim();
  const out: LaunchParams = {};
  if (app) out.app = app.slice(0, 40);
  if (params.get('via') === 'shortcut') out.viaShortcut = true;
  return out;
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
