import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Entries from './Entries';
import { addEntry, getEntries, updateEntry } from '../api/entries';

vi.mock('../api/entries', () => ({
  getEntries: vi.fn(),
  addEntry: vi.fn(),
  updateEntry: vi.fn(),
}));

const entries = [
  { id: 2, authorId: 7, entryDate: '2026-12-04', authorName: 'Demo Teacher', text: 'Took turns in the group game.', edited: true },
  { id: 1, authorId: 8, entryDate: '2026-12-02', authorName: 'Demo Teacher', text: 'Needed a short break.', edited: false },
];

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.setItem('user', JSON.stringify({ id: 7, role: 'specialist' }));
  getEntries.mockResolvedValue({ entries });
});

const fillForm = ({ date, text }) => {
  fireEvent.change(screen.getByLabelText('Observation date'), { target: { value: date } });
  fireEvent.change(screen.getByLabelText('Observation'), { target: { value: text } });
};

describe('Entries', () => {
  it('lists the entries with date, author and the "edited" mark (US-M5-03)', async () => {
    render(<Entries childId={5} />);
    await screen.findByText('Took turns in the group game.');
    expect(screen.getByText('Needed a short break.')).toBeTruthy();
    expect(screen.getAllByText(/Demo Teacher/)).toHaveLength(2);
    expect(screen.getByText(/2026-12-04/)).toBeTruthy();
    expect(screen.getAllByText('edited')).toHaveLength(1);
  });

  it('shows a message when there are no entries yet', async () => {
    getEntries.mockResolvedValue({ entries: [] });
    render(<Entries childId={5} />);
    expect(await screen.findByText('No entries yet.')).toBeTruthy();
  });

  it('shows no form unless the user may add entries', async () => {
    render(<Entries childId={5} />);
    await screen.findByText('Needed a short break.');
    expect(screen.queryByLabelText('Observation date')).toBeNull();
  });

  it('adds a dated entry, clears the text and reloads the list (US-M5-01)', async () => {
    addEntry.mockResolvedValue({ entry: {} });
    render(<Entries childId={5} canAdd />);
    await screen.findByText('Needed a short break.');

    fillForm({ date: '2026-12-05', text: 'Shared a toy without help.' });
    fireEvent.click(screen.getByRole('button', { name: 'Add entry' }));

    await waitFor(() =>
      expect(addEntry).toHaveBeenCalledWith(5, { entryDate: '2026-12-05', text: 'Shared a toy without help.' })
    );
    await waitFor(() => expect(getEntries).toHaveBeenCalledTimes(2));
    expect(screen.getByLabelText('Observation').value).toBe('');
  });

  it('shows the message from the API and keeps the text', async () => {
    addEntry.mockRejectedValue(new Error('Only a specialist linked to this child can add entries.'));
    render(<Entries childId={5} canAdd />);
    await screen.findByText('Needed a short break.');

    fillForm({ date: '2026-12-05', text: 'Some text' });
    fireEvent.click(screen.getByRole('button', { name: 'Add entry' }));

    expect((await screen.findByRole('alert')).textContent).toBe('Only a specialist linked to this child can add entries.');
    expect(screen.getByLabelText('Observation').value).toBe('Some text');
  });

  it('shows an error when the entries cannot be loaded', async () => {
    getEntries.mockRejectedValue(new Error("You are not allowed to read this child's entries."));
    render(<Entries childId={5} />);
    expect((await screen.findByRole('alert')).textContent).toBe("You are not allowed to read this child's entries.");
  });

  it('offers "Edit" only on the entries written by the logged-in specialist (US-M5-02)', async () => {
    render(<Entries childId={5} canAdd />);
    await screen.findByText('Needed a short break.');
    expect(screen.getAllByRole('button', { name: 'Edit' })).toHaveLength(1);
  });

  it('offers no "Edit" to a reader who may not add entries', async () => {
    render(<Entries childId={5} />);
    await screen.findByText('Needed a short break.');
    expect(screen.queryByRole('button', { name: 'Edit' })).toBeNull();
  });

  it('edits an entry, sends the new text and reloads the list (US-M5-02)', async () => {
    updateEntry.mockResolvedValue({ entry: {} });
    render(<Entries childId={5} canAdd />);
    await screen.findByText('Needed a short break.');

    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(screen.getByLabelText('Edit observation').value).toBe('Took turns in the group game.');
    fireEvent.change(screen.getByLabelText('Edit observation'), { target: { value: 'Took turns and shared.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(updateEntry).toHaveBeenCalledWith(5, 2, { text: 'Took turns and shared.' }));
    await waitFor(() => expect(getEntries).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByLabelText('Edit observation')).toBeNull());
  });

  it('shows the message from the API and keeps the edit form open', async () => {
    updateEntry.mockRejectedValue(new Error('You can only edit your own entries.'));
    render(<Entries childId={5} canAdd />);
    await screen.findByText('Needed a short break.');

    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect((await screen.findByRole('alert')).textContent).toBe('You can only edit your own entries.');
    expect(screen.getByLabelText('Edit observation')).toBeTruthy();
  });

  it('closes the edit form on Cancel without saving', async () => {
    render(<Entries childId={5} canAdd />);
    await screen.findByText('Needed a short break.');

    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByLabelText('Edit observation')).toBeNull();
    expect(updateEntry).not.toHaveBeenCalled();
    expect(screen.getByText('Took turns in the group game.')).toBeTruthy();
  });

  it('limits the text of an entry to 2000 characters, when adding and when editing', async () => {
    render(<Entries childId={5} canAdd />);
    await screen.findByText('Needed a short break.');
    expect(screen.getByLabelText('Observation').maxLength).toBe(2000);

    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(screen.getByLabelText('Edit observation').maxLength).toBe(2000);
  });
});
