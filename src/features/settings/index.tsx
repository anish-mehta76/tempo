import { AnimatePresence } from 'motion/react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { version } from '../../../package.json';
import { useTempo } from '../../app/api';
import { routes } from '../../app/routes';
import { SUPPORTED_APPS, type RestrictionSchedule } from '../../core/types';
import { Screen } from '../../design/components';
import { ShortcutsGuide } from '../onboarding/SetupGuide';
import { isStandalone } from '../onboarding/setup';
import { ScheduleSheet } from './ScheduleSheet';
import { makeId, newSchedule, scheduleSummary } from './schedule';
import { ListGroup, PageHeader, Row, ShellPage, StepperRow, Toggle, ToggleRow } from './ui/controls';
import './settings.css';

export default function SettingsScreen() {
  const t = useTempo();
  const { settings, updateSettings } = t;
  const navigate = useNavigate();
  const [editing, setEditing] = useState<{ schedule: RestrictionSchedule; isNew: boolean } | null>(null);
  const [showGuide, setShowGuide] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [localName, setLocalName] = useState(settings.region?.name ?? '');

  const saveSchedule = (s: RestrictionSchedule) => {
    const exists = settings.schedules.some((x) => x.id === s.id);
    const schedules = exists ? settings.schedules.map((x) => (x.id === s.id ? s : x)) : [...settings.schedules, s];
    void updateSettings({ schedules });
    setEditing(null);
  };
  const deleteSchedule = (id: string) => {
    void updateSettings({ schedules: settings.schedules.filter((x) => x.id !== id) });
    setEditing(null);
  };
  const toggleApp = (app: string, on: boolean) =>
    updateSettings({ restrictedApps: on ? [...settings.restrictedApps, app] : settings.restrictedApps.filter((a) => a !== app) });

  const setLocalBoard = (on: boolean) => {
    const name = localName.trim();
    if (!on) return updateSettings({ joinLocalBoard: false, region: undefined });
    if (!name) return; // needs a coarse area first
    return updateSettings({ joinLocalBoard: true, region: { id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name } });
  };

  const reset = async () => {
    await t.resetAll();
    navigate(routes.onboarding, { replace: true });
  };

  return (
    <ShellPage accent="dusk">
      <Screen className="set">
        <PageHeader title="Settings" />

        <ListGroup header="Session" footer="Used whenever no schedule applies.">
          <StepperRow label="Cards per session" value={settings.cardsPerSession} min={1} max={50}
            onChange={(v) => updateSettings({ cardsPerSession: v })} />
          <StepperRow label="Minutes earned" value={settings.minutesEarned} min={5} max={60} step={5}
            onChange={(v) => updateSettings({ minutesEarned: v })} />
          <StepperRow label="Daily card goal" value={settings.dailyCardTarget} min={10} max={300} step={10}
            onChange={(v) => updateSettings({ dailyCardTarget: v })} />
        </ListGroup>

        <ListGroup header="Restricted apps">
          {SUPPORTED_APPS.map((app) => (
            <ToggleRow key={app} label={app} checked={settings.restrictedApps.includes(app)} onChange={(v) => toggleApp(app, v)} />
          ))}
        </ListGroup>

        <ListGroup header="Schedules" footer="Ask for more, or less, at different times of day. A matching schedule overrides the session defaults.">
          {settings.schedules.map((s) => (
            <Row key={s.id} label={s.label} detail={scheduleSummary(s)}>
              <Toggle label={`${s.label} enabled`} checked={s.enabled} onChange={(v) => saveSchedule({ ...s, enabled: v })} />
              <button type="button" className="set-edit" onClick={() => setEditing({ schedule: s, isNew: false })}
                aria-label={`Edit ${s.label}`}>Edit</button>
            </Row>
          ))}
          <Row label="Add schedule" chevron
            onClick={() => setEditing({ schedule: newSchedule(settings, makeId()), isNew: true })} />
        </ListGroup>

        <ListGroup header="Study">
          <Row label="Decks" detail={`${t.decks.length} ${t.decks.length === 1 ? 'deck' : 'decks'} · ${settings.exam}`} to={routes.decks} />
        </ListGroup>

        <ListGroup header="iPhone setup" footer={isStandalone() ? 'Installed on this device.' : 'For the full experience, add Tempo to your Home Screen from Safari.'}>
          <ToggleRow label="Use Shortcuts" detail="Hand earned minutes to “Tempo Unlock” after each session."
            checked={settings.shortcutsEnabled} onChange={(v) => updateSettings({ shortcutsEnabled: v })} />
          <Row label={showGuide ? 'Hide setup guide' : 'Setup guide'} chevron onClick={() => setShowGuide((v) => !v)} />
        </ListGroup>
        {showGuide && <ShortcutsGuide defaultOpen />}

        <ListGroup header="Social privacy" footer="All off by default. Local boards use only a city or metro name. Tempo never uses your location.">
          <ToggleRow label="Share with friends" checked={settings.shareWithFriends}
            onChange={(v) => updateSettings({ shareWithFriends: v })} />
          <ToggleRow label="University board" detail={settings.university || undefined} checked={settings.joinUniversityBoard}
            onChange={(v) => updateSettings({ joinUniversityBoard: v })} />
          <ToggleRow label="Local board" detail={settings.joinLocalBoard ? settings.region?.name : 'Type a city or metro below, then turn on.'}
            checked={settings.joinLocalBoard}
            onChange={setLocalBoard} />
          {!settings.joinLocalBoard && (
            <Row label="City or metro">
              <input className="sh-field sh-field--inline" type="text" placeholder="e.g. Lakeport" aria-label="City or metro"
                value={localName} onChange={(e) => setLocalName(e.target.value)} />
            </Row>
          )}
        </ListGroup>

        <ListGroup header="Data" footer={confirmReset ? 'This erases decks, progress and settings on this device. It can’t be undone.' : undefined}>
          {confirmReset ? (
            <>
              <Row label="Erase everything" danger onClick={reset} />
              <Row label="Cancel" onClick={() => setConfirmReset(false)} />
            </>
          ) : (
            <Row label="Reset all data" danger onClick={() => setConfirmReset(true)} />
          )}
        </ListGroup>

        <p className="set-version text-footnote text-tertiary">Tempo {version}</p>
      </Screen>

      <AnimatePresence>
        {editing && (
          <ScheduleSheet
            key={editing.schedule.id}
            initial={editing.schedule}
            isNew={editing.isNew}
            onSave={saveSchedule}
            onDelete={() => deleteSchedule(editing.schedule.id)}
            onClose={() => setEditing(null)}
          />
        )}
      </AnimatePresence>
    </ShellPage>
  );
}
