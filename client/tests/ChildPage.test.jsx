// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MemoryRouter } from 'react-router-dom';
import ChildPage from '../src/pages/ChildPage';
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

// Keep the page test about what the child does not see.
vi.mock('../src/components/MyTasks', () => ({ default: () => <p>My tasks list</p> }));
vi.mock('../src/components/UpcomingEvents', () => ({ default: () => <p>Events list</p> }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('ChildPage: entries are hidden from the child (US-M5-04)', () => {
  const renderPage = () => render(<MemoryRouter><ChildPage /></MemoryRouter>);

  it('shows only the tasks and the events, never the specialist entries', async () => {
    getChildren.mockResolvedValue({ children: [{ id: 1, name: 'Ada' }] });
    renderPage();

    expect(await screen.findByText('My tasks list')).toBeInTheDocument();
    expect(screen.getByText('Events list')).toBeInTheDocument();
    expect(screen.queryByText(/entries/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add entry' })).not.toBeInTheDocument();
  });

  it('never asks the API for entries', async () => {
    getChildren.mockResolvedValue({ children: [{ id: 1, name: 'Ada' }] });
    renderPage();

    await screen.findByText('My tasks list');
    expect(getEntries).not.toHaveBeenCalled();
  });
});
