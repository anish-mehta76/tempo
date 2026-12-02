import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { MockTempoProvider } from '../src/app/MockTempoProvider';
import DecksScreen from '../src/features/decks';
import DeckDetailScreen from '../src/features/decks/DeckDetailScreen';

afterEach(cleanup);

function renderAt(path: string) {
  return render(
    <MockTempoProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/decks" element={<DecksScreen />} />
          <Route path="/decks/:deckId" element={<DeckDetailScreen />} />
        </Routes>
      </MemoryRouter>
    </MockTempoProvider>,
  );
}

describe('Decks UI', () => {
  it('lists decks with card counts and toggles active state', async () => {
    renderAt('/decks');
    expect(screen.getByText('MCAT Essentials (sample)')).toBeTruthy();
    expect(screen.getByText(/6 cards/)).toBeTruthy();
    const toggle = screen.getByRole('switch');
    expect(toggle.getAttribute('aria-checked')).toBe('false');
    await act(async () => { fireEvent.click(toggle); });
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('true');
  });

  it('shows a deck and adds a card through the sheet', async () => {
    renderAt('/decks/mock-deck');
    expect(await screen.findByText('Insulin.')).toBeTruthy();
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Add card' })); });
    fireEvent.change(screen.getByPlaceholderText('Question or prompt'), { target: { value: 'What is 2 + 2?' } });
    fireEvent.change(screen.getByPlaceholderText('Answer'), { target: { value: 'Four.' } });
    const dialog = screen.getByRole('dialog');
    await act(async () => { fireEvent.submit(dialog); });
    expect(await screen.findByText('What is 2 + 2?')).toBeTruthy();
    expect(screen.getByText(/7 cards/)).toBeTruthy();
  });

  it('handles an unknown deck id', () => {
    renderAt('/decks/nope');
    expect(screen.getByText('Deck not found')).toBeTruthy();
  });
});
