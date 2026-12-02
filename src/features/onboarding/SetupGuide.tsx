/** iPhone setup: add the one "Tempo" shortcut, then make one automation. Used by onboarding
 *  and Settings. Mirrors docs/SHORTCUTS_SETUP.md. */
import { ListGroup, Row } from '../settings/ui/controls';
import { SHORTCUTS_APP_URL, shortcutFileUrl } from './setup';
import './onboarding.css';

function Steps({ items }: { items: string[] }) {
  return (
    <ol className="ob-steps">
      {items.map((s, i) => (
        <li key={i} className="ob-steps__item">
          <span className="ob-steps__num" aria-hidden>{i + 1}</span>
          <span>{s}</span>
        </li>
      ))}
    </ol>
  );
}

const listApps = (apps: string[]) =>
  apps.length === 0 ? 'your apps'
    : apps.length === 1 ? apps[0]
      : `${apps.slice(0, -1).join(', ')} and ${apps[apps.length - 1]}`;

interface Props {
  apps: string[];
  connected: boolean;
  /** Called when the user taps "Add the Tempo shortcut". */
  onAdd?: () => void;
}

export function ShortcutSetup({ apps, connected, onAdd }: Props) {
  const names = listApps(apps);
  return (
    <>
      <ListGroup header="Step 1" footer="Opens in Shortcuts. Tap “Add Shortcut”.">
        <a className="sh-row sh-row--button" href={shortcutFileUrl()} onClick={onAdd}>
          <span className="sh-row__main">
            <span className="sh-row__label">Add the Tempo shortcut</span>
            <span className="sh-row__detail">One tap. Nothing to edit.</span>
          </span>
          <span className="sh-row__chevron" aria-hidden>›</span>
        </a>
      </ListGroup>

      <ListGroup
        header="Step 2"
        footer={connected
          ? 'Connected. Tempo opened from your automation.'
          : `Then open ${apps[0] ?? 'the app'}. If Tempo appears, you’re done.`}
      >
        <div className="ob-guide">
          <Steps items={[
            'In Shortcuts, tap Automation, then +.',
            `Choose App, pick ${names}, and leave “Is Opened” on.`,
            'Choose Run Immediately, then pick Tempo.',
          ]} />
        </div>
        <Row label="Open Shortcuts" href={SHORTCUTS_APP_URL} chevron />
      </ListGroup>

      <p className="text-secondary text-footnote ob-guide__note">
        The shortcut opens Tempo in Safari, so keep using it there. Apple doesn’t let websites create
        automations, which is why step 2 is yours.
      </p>
    </>
  );
}
