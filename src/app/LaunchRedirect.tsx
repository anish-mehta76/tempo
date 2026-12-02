import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTempo } from './api';
import { launchPath, parseLaunchParams } from '../core/bridge';

/** Once per launch: not onboarded → onboarding; locked → intervention (PLAN.md §4:
 *  webapp:// launches ignore the path, so the app decides where to land). */
export function LaunchRedirect() {
  const { ready, settings, gate, updateSettings } = useTempo();
  const location = useLocation();
  const navigate = useNavigate();
  const done = useRef(false);

  useEffect(() => {
    if (!ready) return;
    // Keep forcing onboarding until it's finished; the lock redirect only happens at launch.
    if (done.current && settings.onboarded) return;
    const to = launchPath({
      onboarded: settings.onboarded,
      locked: gate.kind === 'locked',
      inSession: gate.kind === 'in-session',
      currentPath: location.pathname,
    });
    done.current = true;
    if (to && to !== location.pathname) navigate(to + location.search, { replace: true });
  }, [ready, settings.onboarded, gate.kind, location.pathname, location.search, navigate]);

  // Opened by the "Tempo" shortcut: it works, so remember Shortcuts is set up.
  useEffect(() => {
    if (!ready || settings.shortcutsEnabled) return;
    if (parseLaunchParams(window.location.hash, window.location.search).viaShortcut) {
      void updateSettings({ shortcutsEnabled: true });
    }
  }, [ready, settings.shortcutsEnabled, updateSettings]);

  return null;
}
