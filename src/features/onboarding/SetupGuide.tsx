/** Add-to-Home-Screen and Shortcuts setup content. Used by onboarding and Settings.
 *  Mirrors docs/SHORTCUTS_SETUP.md in short form. */
import { useState } from 'react';
import { ListGroup, Row } from '../settings/ui/controls';
import {
  TEMPO_GATE_SHORTCUT_URL, TEMPO_UNLOCK_SHORTCUT_URL, SHORTCUTS_GUIDE_URL,
  interveneFallbackUrl, isPlaceholder, isStandalone, webappUrl,
} from './setup';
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

export function InstallSteps() {
  const installed = isStandalone();
  return (
    <ListGroup
      header="Add to Home Screen"
      footer={installed ? 'Installed on this device. You’re running Tempo from the Home Screen.' : 'Tempo opens full-screen with its own icon, like any app.'}
    >
      <div className="ob-guide">
        {installed ? (
          <p className="text-secondary">Already installed. Nothing to do here.</p>
        ) : (
          <Steps items={[
            'Open this page in Safari.',
            'Tap Share, the square with an arrow.',
            'Choose “Add to Home Screen”, then Add.',
            'Open Tempo from its new icon to continue.',
          ]} />
        )}
      </div>
    </ListGroup>
  );
}

function ShortcutLink({ name, url, detail }: { name: string; url: string; detail: string }) {
  if (isPlaceholder(url)) return <Row label={`Add “${name}”`} detail={`${detail} Link coming soon. Build it from the guide below.`} />;
  return <Row label={`Add “${name}”`} detail={detail} href={url} chevron />;
}

export function ShortcutsGuide({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <>
      <ListGroup
        header="Shortcuts"
        footer="Two shortcuts and one automation. About three minutes. Needs iOS 17 or later."
      >
        <ShortcutLink name="Tempo Gate" url={TEMPO_GATE_SHORTCUT_URL} detail="Opens Tempo when a restricted app launches." />
        <ShortcutLink name="Tempo Unlock" url={TEMPO_UNLOCK_SHORTCUT_URL} detail="Records the minutes you earn." />
        <Row
          label="Create the automation"
          detail="Shortcuts → Automation → New → App is opened → pick your apps → Run Immediately → Tempo Gate."
        />
        <Row
          label={open ? 'Hide setup guide' : 'Open setup guide'}
          onClick={() => setOpen((o) => !o)}
          chevron
        />
      </ListGroup>
      {open && <GuideDetails />}
    </>
  );
}

function GuideDetails() {
  return (
    <div className="ob-guide ob-guide--panel">
      <h3 className="ob-guide__title">Tempo Gate</h3>
      <Steps items={[
        'New shortcut, named “Tempo Gate”.',
        'Get File “tempo_unlock_until.txt” from the Shortcuts folder. Turn off “Error If Not Found”. Get Numbers from it and call it Until (use 0 if the file is empty or missing).',
        'Get Time Between Dates: from 1 Jan 1970 00:00 UTC to Current Date, in Seconds. Call it Now.',
        'If Now is less than Until: Stop This Shortcut. You’re still unlocked.',
        'Otherwise: Open URL.',
      ]} />
      <p className="ob-guide__code">{webappUrl()}</p>
      <p className="text-secondary text-footnote">If that doesn’t open the Home Screen app on your iPhone, use this instead:</p>
      <p className="ob-guide__code">{interveneFallbackUrl()}</p>

      <h3 className="ob-guide__title">Tempo Unlock</h3>
      <Steps items={[
        'New shortcut, named exactly “Tempo Unlock”. Turn on “Receive text input”.',
        'Get Numbers from Shortcut Input (the minutes earned), then Calculate × 60 for seconds.',
        'Work out Now exactly as in Tempo Gate, then Calculate Now + those seconds.',
        'Save the result as “tempo_unlock_until.txt” in the Shortcuts folder, with “Overwrite If File Exists” on. Turn off “Ask Where to Save”.',
        'Optional: Open App, the app you were heading to.',
      ]} />

      <h3 className="ob-guide__title">Automation</h3>
      <Steps items={[
        'Automation tab → New Automation → App.',
        'Choose the apps you restricted. Select “Is Opened”.',
        'Choose “Run Immediately” and turn off “Notify When Run”.',
        'Action: Run Shortcut → Tempo Gate.',
      ]} />

      <p className="text-secondary text-footnote ob-guide__caveat">
        A gentle nudge, not a lock: anyone can turn the automation off. The native iPhone app will use Screen Time for a real block.
      </p>
      {!isPlaceholder(SHORTCUTS_GUIDE_URL) && (
        <a className="ob-guide__link" href={SHORTCUTS_GUIDE_URL} target="_blank" rel="noreferrer">Full guide and troubleshooting</a>
      )}
    </div>
  );
}
