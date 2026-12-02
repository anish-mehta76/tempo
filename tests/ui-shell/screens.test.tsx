import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { MockTempoProvider } from '../../src/app/MockTempoProvider';
import TodayScreen from '../../src/features/dashboard';
import OnboardingScreen from '../../src/features/onboarding';
import SettingsScreen from '../../src/features/settings';
import SocialScreen from '../../src/features/social';

function renderAt(path: string) {
  return render(
    <MockTempoProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/" element={<TodayScreen />} />
          <Route path="/onboarding" element={<OnboardingScreen />} />
          <Route path="/social" element={<SocialScreen />} />
          <Route path="/settings" element={<SettingsScreen />} />
          <Route path="*" element={<p>elsewhere</p>} />
        </Routes>
      </MemoryRouter>
    </MockTempoProvider>,
  );
}

afterEach(cleanup);

describe('shell screens', () => {
  it('Today shows the goal, lock state and Study now', () => {
    renderAt('/');
    expect(screen.getByText('Daily goal')).toBeTruthy();
    expect(screen.getByText('Locked')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Study now' })).toBeTruthy();
    expect(screen.getByText('Last 30 days')).toBeTruthy();
  });

  it('Onboarding starts with the welcome line', () => {
    renderAt('/onboarding');
    expect(screen.getByText(/Find your rhythm\./)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Get started' })).toBeTruthy();
  });

  it('Social labels sample data and gates the Local tab', async () => {
    renderAt('/social');
    expect(screen.getAllByText('Preview · sample data').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('tab', { name: 'Local' }));
    expect(await screen.findByRole('button', { name: 'Join local board' })).toBeTruthy();
  });

  it('Settings asks before resetting', () => {
    renderAt('/settings');
    fireEvent.click(screen.getByText('Reset all data'));
    expect(screen.getByText('Erase everything')).toBeTruthy();
    expect(screen.getByText(/Tempo \d+\.\d+\.\d+/)).toBeTruthy();
  });
});
