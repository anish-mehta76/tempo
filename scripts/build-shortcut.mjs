// Builds the single "Tempo" iOS shortcut and signs it so it can be added with one tap.
// Run on a Mac (needs the `shortcuts` CLI):  node scripts/build-shortcut.mjs
//
// One shortcut, two modes:
//   - Run with a number (minutes earned) → records "unlocked until" = now + minutes.
//       Tempo calls: shortcuts://x-callback-url/run-shortcut?name=Tempo&input=text&text=15&x-success=instagram://
//   - Run with no input (by the "App is opened" automation) → if still unlocked, stop
//     (the app opens normally); otherwise open Tempo's intervention screen.
// State: Shortcuts/tempo_unlock_until.txt in iCloud Drive (seconds since a fixed reference date).
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';

const APP_URL = process.env.TEMPO_URL ?? 'https://anish-mehta76.github.io/tempo/';
const GATE_URL = `${APP_URL}#/intervene?via=shortcut`;
const STATE_FILE = process.env.TEMPO_STATE_FILE ?? 'tempo_unlock_until.txt';
const OUT = process.env.TEMPO_OUT ?? new URL('../public/shortcuts/Tempo.shortcut', import.meta.url).pathname;

const uuid = () => randomUUID().toUpperCase();

/* ---------- plist writer (XML) ---------- */
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function plist(v, ind = '') {
  const i2 = ind + '  ';
  if (v === true) return `${ind}<true/>`;
  if (v === false) return `${ind}<false/>`;
  if (typeof v === 'number') return Number.isInteger(v) ? `${ind}<integer>${v}</integer>` : `${ind}<real>${v}</real>`;
  if (typeof v === 'string') return `${ind}<string>${esc(v)}</string>`;
  if (Array.isArray(v)) return v.length ? `${ind}<array>\n${v.map((x) => plist(x, i2)).join('\n')}\n${ind}</array>` : `${ind}<array/>`;
  const keys = Object.keys(v);
  if (!keys.length) return `${ind}<dict/>`;
  return `${ind}<dict>\n${keys.map((k) => `${i2}<key>${esc(k)}</key>\n${plist(v[k], i2)}`).join('\n')}\n${ind}</dict>`;
}

/* ---------- Shortcuts value helpers ---------- */
const output = (uuid, name) => ({ Type: 'ActionOutput', OutputUUID: uuid, OutputName: name });
const INPUT = { Type: 'ExtensionInput' };
/** A single variable as a parameter value. */
const token = (value) => ({ Value: value, WFSerializationType: 'WFTextTokenAttachment' });
/** A variable embedded in a text field. */
const textWith = (value) => ({
  Value: { string: '￼', attachmentsByRange: { '{0, 1}': value } },
  WFSerializationType: 'WFTextTokenString',
});
const action = (id, params = {}) => ({ WFWorkflowActionIdentifier: `is.workflow.actions.${id}`, WFWorkflowActionParameters: params });

/* ---------- the shortcut ---------- */
const refDate = uuid(), now = uuid(), secs = uuid(), until = uuid(), stored = uuid();
const ifInput = uuid(), ifUnlocked = uuid();

const actions = [
  action('comment', { WFCommentActionText: 'Tempo — earn your screen time.\nRun by your “App is opened” automation, and by Tempo after you finish your cards. No need to edit.' }),
  // Fixed reference date; both modes measure seconds from it, so its exact value doesn't matter.
  action('date', { UUID: refDate, CustomOutputName: 'Reference', WFDateActionMode: 'Specified Date', WFDateActionDate: '1 January 2026 00:00' }),
  action('gettimebetweendates', {
    UUID: now, CustomOutputName: 'Now',
    WFInput: token(output(refDate, 'Reference')),
    WFTimeUntilReferenceDate: 'Current Date',
    WFTimeUntilUnit: 'Seconds',
  }),
  // Mode 1: called by Tempo with minutes earned.
  action('conditional', { GroupingIdentifier: ifInput, WFControlFlowMode: 0, WFCondition: 100, WFInput: { Type: 'Variable', Variable: token(INPUT) } }),
  action('math', { UUID: secs, CustomOutputName: 'Seconds', WFInput: token(INPUT), WFMathOperation: '×', WFMathOperand: 60 }),
  action('math', { UUID: until, CustomOutputName: 'Until', WFInput: token(output(now, 'Now')), WFMathOperation: '+', WFMathOperand: token(output(secs, 'Seconds')) }),
  action('documentpicker.save', {
    WFInput: token(output(until, 'Until')),
    WFAskWhereToSave: false,
    WFSaveFileOverwrite: true,
    WFFileDestinationPath: STATE_FILE,
  }),
  // Mode 2: run by the automation.
  action('conditional', { GroupingIdentifier: ifInput, WFControlFlowMode: 1 }),
  action('documentpicker.open', {
    UUID: stored, CustomOutputName: 'Unlocked Until',
    WFGetFilePath: STATE_FILE,
    WFFileErrorIfNotFound: false,
    WFShowFilePicker: false,
  }),
  action('conditional', {
    GroupingIdentifier: ifUnlocked, WFControlFlowMode: 0,
    WFInput: { Type: 'Variable', Variable: token(output(now, 'Now')) },
    WFCondition: 0, // is less than
    WFNumberValue: token(output(stored, 'Unlocked Until')),
  }),
  action('exit'),
  action('conditional', { GroupingIdentifier: ifUnlocked, WFControlFlowMode: 2 }),
  action('openurl', { WFInput: GATE_URL }),
  action('conditional', { GroupingIdentifier: ifInput, WFControlFlowMode: 2 }),
];

const shortcut = {
  WFWorkflowActions: actions,
  WFWorkflowClientVersion: '2605.0.5',
  WFWorkflowMinimumClientVersion: 900,
  WFWorkflowMinimumClientVersionString: '900',
  WFWorkflowIcon: { WFWorkflowIconStartColor: 4251333119, WFWorkflowIconGlyphNumber: 61440 },
  WFWorkflowImportQuestions: [],
  WFWorkflowInputContentItemClasses: ['WFStringContentItem', 'WFNumberContentItem'],
  WFWorkflowHasShortcutInputVariables: true,
  WFWorkflowTypes: [],
  WFWorkflowOutputContentItemClasses: [],
};

const dir = join(tmpdir(), `tempo-shortcut-${process.pid}`);
mkdirSync(dir, { recursive: true });
const xml = join(dir, 'Tempo.plist');
const unsigned = join(dir, 'Tempo.shortcut');
writeFileSync(xml, `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0">\n${plist(shortcut)}\n</plist>\n`);
execFileSync('plutil', ['-lint', xml], { stdio: 'inherit' });
execFileSync('plutil', ['-convert', 'binary1', '-o', unsigned, xml]);
mkdirSync(new URL('../public/shortcuts/', import.meta.url).pathname, { recursive: true });
if (process.argv.includes('--unsigned')) {
  execFileSync('cp', [unsigned, OUT.replace(/\.shortcut$/, '.unsigned.shortcut')]);
} else {
  execFileSync('shortcuts', ['sign', '--mode', 'anyone', '--input', unsigned, '--output', OUT]);
  console.log(`signed → ${OUT}`);
}
if (process.argv.includes('--keep')) console.log(`plist → ${xml}`);
else rmSync(dir, { recursive: true, force: true });
