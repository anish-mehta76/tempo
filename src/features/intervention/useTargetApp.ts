import { useSearchParams } from 'react-router-dom';
import { useTempo } from '../../app/api';

/** The app the user was trying to open: `?app=` in the hash URL (#/intervene?app=Instagram),
 *  else the active session's target, else the first restricted app. `name` is undefined when unknown. */
export function useTargetApp(): { name: string | undefined; label: string } {
  const [params] = useSearchParams();
  const { settings, activeSession } = useTempo();
  const fromQuery = params.get('app')?.trim();
  const name = fromQuery || activeSession?.targetApp || settings.restrictedApps[0] || undefined;
  return { name, label: name ?? 'your apps' };
}
