import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MockTempoProvider } from '../../src/app/MockTempoProvider';
import { routes } from '../../src/app/routes';
import { FlipCard } from '../../src/design/components';
import { curlPath } from '../../src/design/components/ProgressRing';
import ReviewScreen from '../../src/features/review';
import { formatRemaining, minutesLeft } from '../../src/features/unlock/format';

afterEach(cleanup);

const points = (d: string) =>
  d.split(/[ML]/).filter(Boolean).map((p) => p.trim().split(/\s+/).map(Number) as [number, number]);

describe('curlPath', () => {
  it('is a flat line at curl 0', () => {
    const ys = new Set(points(curlPath(0)).map(([, y]) => y));
    expect(ys.size).toBe(1);
  });

  it('closes into a circle at curl 1', () => {
    const pts = points(curlPath(1));
    const [x0, y0] = pts[0];
    const [x1, y1] = pts[pts.length - 1];
    expect(Math.hypot(x1 - x0, y1 - y0)).toBeLessThan(0.01);
    for (const [x, y] of pts) expect(Math.hypot(x - 50, y - 50)).toBeCloseTo(46, 1);
  });
});

describe('formatRemaining', () => {
  it('formats a countdown', () => {
    expect(formatRemaining(15 * 60_000)).toBe('15:00');
    expect(formatRemaining(61_500)).toBe('1:02');
    expect(formatRemaining(-5)).toBe('0:00');
    expect(minutesLeft(14 * 60_000 + 1)).toBe(15);
  });
});

describe('FlipCard', () => {
  it('is a keyboard-operable button that announces the answer', () => {
    const onFlip = vi.fn();
    const { rerender } = render(
      <FlipCard front="Q" back="A" backText="Answer text" flipped={false} onFlip={onFlip} />,
    );
    const card = screen.getByRole('button', { name: 'Show answer' });
    fireEvent.keyDown(card, { key: ' ' });
    fireEvent.click(card);
    expect(onFlip).toHaveBeenCalledTimes(2);
    rerender(<FlipCard front="Q" back="A" backText="Answer text" flipped onFlip={onFlip} />);
    expect(card.getAttribute('aria-pressed')).toBe('true');
    expect(card.querySelector('[aria-live]')?.textContent).toBe('Answer text');
  });
});

describe('review flow', () => {
  it('grades the required cards with the keyboard, then hands off to unlock', async () => {
    render(
      <MockTempoProvider>
        <MemoryRouter initialEntries={[routes.review]}>
          <Routes>
            <Route path={routes.review} element={<ReviewScreen />} />
            <Route path={routes.unlock} element={<p>unlock-screen</p>} />
          </Routes>
        </MemoryRouter>
      </MockTempoProvider>,
    );
    const pause = () => act(() => new Promise((r) => setTimeout(r, 30)));
    await screen.findByText('1');
    for (let i = 0; i < 20; i++) {
      if (screen.queryByText('unlock-screen')) break;
      await act(async () => { fireEvent.keyDown(window, { key: ' ' }); });
      await pause();
      await act(async () => { fireEvent.keyDown(window, { key: '3' }); });
      await pause();
    }
    expect(await screen.findByText('unlock-screen', {}, { timeout: 2000 })).toBeTruthy();
  });
});
