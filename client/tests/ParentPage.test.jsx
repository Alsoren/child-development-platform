// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MemoryRouter } from 'react-router-dom';
import ParentPage from '../src/pages/ParentPage';
import { getChildren } from '../src/api/links';
import { getEntries } from '../src/api/entries';

vi.mock('../src/api/links', async (importOriginal) => ({
  ...(await importOriginal()),
  getChildren: vi.fn(),
}));
vi.mock('../src/api/entries', () => ({
  getEntries: vi.fn(),
  addEntry: vi.fn(),
  updateEntry: vi.fn(),
}));

// Keep the page test about the entries only.
vi.mock('../src/components/WeeklySchedule', () => ({ default: () => <p>Schedule</p> }));
vi.mock('../src/components/TaskBoard', () => ({ default: () => <p>Tasks</p> }));
vi.mock('../src/components/LinkedSpecialists', () => ({ default: () => <p>Specialists</p> }));
vi.mock('../src/components/SummaryCard', () => ({ default: () => <p>Summary</p> }));
vi.mock('../src/components/Documents', () => ({ default: () => <p>Documents list</p> }));
vi.mock('../src/components/WeeklyStats', () => ({ default: () => <p>Statistics</p> }));

const ada = { id: 1, name: 'Ada' };
const ben = { id: 2, name: 'Ben' };
const entriesOf = {
  1: [
    { id: 3, childId: 1, authorId: 7, entryDate: '2026-12-04', authorName: 'Demo Teacher', text: 'Took turns in the group game.', edited: true },
    { id: 2, childId: 1, authorId: 7, entryDate: '2026-12-02', authorName: 'Demo Teacher', text: 'Needed a short break.', edited: false },
  ],
  2: [{ id: 9, childId: 2, authorId: 8, entryDate: '2026-12-03', authorName: 'Other Teacher', text: 'Read a whole page alone.', edited: false }],
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('ParentPage: specialist entries (US-M5-03)', () => {
  const renderPage = () => render(<MemoryRouter><ParentPage /></MemoryRouter>);

  it('shows the entries of the child, with author and "edited" mark, read-only', async () => {
    getChildren.mockResolvedValue({ children: [ada] });
    getEntries.mockImplementation((id) => Promise.resolve({ entries: entriesOf[id] }));
    renderPage();

    expect(await screen.findByText('Took turns in the group game.')).toBeInTheDocument();
    expect(screen.getByText('Needed a short break.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Specialist entries' })).toBeInTheDocument();
    expect(getEntries).toHaveBeenCalledWith(1);
    expect(screen.getAllByText(/Demo Teacher/)).toHaveLength(2);
    expect(screen.getAllByText('edited')).toHaveLength(1);

    // The parent only reads: no form and no "Edit" button.
    expect(screen.queryByRole('button', { name: 'Add entry' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Observation')).not.toBeInTheDocument();
  });

  it('shows the entries of the child that is selected', async () => {
    getChildren.mockResolvedValue({ children: [ada, ben] });
    getEntries.mockImplementation((id) => Promise.resolve({ entries: entriesOf[id] }));
    renderPage();

    await screen.findByText('Needed a short break.');
    fireEvent.change(screen.getByRole('combobox'), { target: { value: '2' } });

    expect(await screen.findByText('Read a whole page alone.')).toBeInTheDocument();
    expect(getEntries).toHaveBeenCalledWith(2);
    expect(screen.queryByText('Needed a short break.')).not.toBeInTheDocument();
  });

  it('shows a message when the child has no entries yet', async () => {
    getChildren.mockResolvedValue({ children: [ada] });
    getEntries.mockResolvedValue({ entries: [] });
    renderPage();

    expect(await screen.findByText('No entries yet.')).toBeInTheDocument();
  });

  it('shows the API error when the entries cannot be loaded', async () => {
    getChildren.mockResolvedValue({ children: [ada] });
    getEntries.mockRejectedValue(new Error("You are not allowed to read this child's entries."));
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent("You are not allowed to read this child's entries.");
  });
});
