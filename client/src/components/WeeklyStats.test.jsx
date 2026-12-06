import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import WeeklyStats from './WeeklyStats';
import { getWeekStats } from '../api/stats';

vi.mock('../api/stats', () => ({ getWeekStats: vi.fn() }));

const week = { weekStart: '2026-11-30', weekEnd: '2026-12-06' };

beforeEach(() => {
  vi.clearAllMocks();
});

describe('WeeklyStats (US-M7-01, US-M7-02)', () => {
  it('shows the completion rate of the week', async () => {
    getWeekStats.mockResolvedValue({ ...week, total: 5, done: 3, rate: 60, byArea: [] });
    render(<WeeklyStats childId={7} />);

    expect(await screen.findByText('60%')).toBeTruthy();
    expect(screen.getByText('of tasks done (3 of 5)')).toBeTruthy();
    expect(screen.getByRole('progressbar', { name: 'Task completion rate' }).getAttribute('aria-valuenow')).toBe('60');
    expect(screen.getByText('2026-11-30 to 2026-12-06')).toBeTruthy();
  });

  it('shows the rate of each development area that has tasks (US-M7-02)', async () => {
    getWeekStats.mockResolvedValue({
      ...week, total: 5, done: 3, rate: 60,
      byArea: [
        { area: 'Language', total: 3, done: 2, rate: 67 },
        { area: 'Motor', total: 2, done: 1, rate: 50 },
      ],
    });
    render(<WeeklyStats childId={7} />);

    const list = await screen.findByRole('list', { name: 'Rate by development area' });
    const items = within(list).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0].textContent).toContain('Language');
    expect(items[0].textContent).toContain('67% (2 of 3)');
    expect(items[1].textContent).toContain('Motor');
    expect(screen.getByRole('progressbar', { name: 'Motor completion rate' }).getAttribute('aria-valuenow')).toBe('50');
    expect(screen.queryByText('Social')).toBeNull();
  });

  it('shows that there are no tasks instead of a rate', async () => {
    getWeekStats.mockResolvedValue({ ...week, total: 0, done: 0, rate: null, byArea: [] });
    render(<WeeklyStats childId={7} />);

    expect(await screen.findByText('No tasks this week.')).toBeTruthy();
    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(screen.queryByRole('list', { name: 'Rate by development area' })).toBeNull();
    expect(screen.queryByText(/%/)).toBeNull();
  });

  it('loads another week when the week changes', async () => {
    getWeekStats.mockResolvedValue({ ...week, total: 1, done: 1, rate: 100, byArea: [{ area: 'Motor', total: 1, done: 1, rate: 100 }] });
    render(<WeeklyStats childId={7} />);
    await screen.findByText('100%');

    fireEvent.click(screen.getByText('Next week'));

    await waitFor(() => expect(getWeekStats).toHaveBeenCalledTimes(2));
    const [childId, firstWeek] = getWeekStats.mock.calls[0];
    const [, nextWeek] = getWeekStats.mock.calls[1];
    expect(childId).toBe(7);
    expect(nextWeek > firstWeek).toBe(true);
  });

  it('shows the API error', async () => {
    getWeekStats.mockRejectedValue(new Error('You are not allowed to access this child.'));
    render(<WeeklyStats childId={7} />);

    expect((await screen.findByRole('alert')).textContent).toBe('You are not allowed to access this child.');
  });
});
