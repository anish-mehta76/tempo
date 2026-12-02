import { describe, expect, it } from 'vitest';
import { launchPath, parseLaunchParams, unlockShortcutUrl } from '../src/core/bridge';

describe('bridge', () => {
  it('builds the unlock shortcut URL', () => {
    expect(unlockShortcutUrl(15)).toBe('shortcuts://run-shortcut?name=Tempo&input=text&text=15');
    expect(unlockShortcutUrl(15, 'Instagram'))
      .toBe('shortcuts://x-callback-url/run-shortcut?name=Tempo&input=text&text=15&x-success=instagram%3A%2F%2F');
    expect(unlockShortcutUrl(15, 'Unknown')).toBe('shortcuts://run-shortcut?name=Tempo&input=text&text=15');
    expect(unlockShortcutUrl(14.6)).toMatch(/text=15$/);
    expect(unlockShortcutUrl(-3)).toMatch(/text=0$/);
  });

  it('parses app from hash or search', () => {
    expect(parseLaunchParams('#/intervene?app=Instagram')).toEqual({ app: 'Instagram' });
    expect(parseLaunchParams('#/', '?app=TikTok')).toEqual({ app: 'TikTok' });
    expect(parseLaunchParams('#/intervene')).toEqual({});
    expect(parseLaunchParams('#/x?app=%20')).toEqual({});
    expect(parseLaunchParams('#/intervene?via=shortcut')).toEqual({ viaShortcut: true });
  });

  it('chooses the launch screen', () => {
    expect(launchPath({ onboarded: false, locked: true, inSession: false, currentPath: '/' })).toBe('/onboarding');
    expect(launchPath({ onboarded: false, locked: true, inSession: false, currentPath: '/onboarding' })).toBeUndefined();
    expect(launchPath({ onboarded: true, locked: true, inSession: false, currentPath: '/' })).toBe('/intervene');
    expect(launchPath({ onboarded: true, locked: true, inSession: true, currentPath: '/' })).toBe('/review');
    expect(launchPath({ onboarded: true, locked: false, inSession: false, currentPath: '/' })).toBeUndefined();
    expect(launchPath({ onboarded: true, locked: true, inSession: false, currentPath: '/settings' })).toBeUndefined();
  });
});
