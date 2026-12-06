import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import WeeklyStats from './WeeklyStats';
import { getWeekStats } from '../api/stats';

vi.mock('../api/stats', () => ({ getWeekStats: vi.fn() }));

const week = { weekStart: '2026-11-30', weekEnd: '2026-12-06' };

beforeEach(() => {
  vi.clearAllMocks();
});

describe('WeeklyStats (US-M7-01)', () => {
  it('shows the completion rate of the week', async () => {
    getWeekStats.mockResolvedValue({ ...week, total: 5, done: 3, rate: 60 });
    render(<WeeklyStats childId={7} />);

    expect(await screen.findByText('60%')).toBeTruthy();
    expect(screen.getByText('of tasks done (3 of 5)')).toBeTruthy();
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('60');
    expect(screen.getByText('2026-11-30 to 2026-12-06')).toBeTruthy();
  });

  it('shows that there are no tasks instead of a rate', async () => {
    getWeekStats.mockResolvedValue({ ...week, total: 0, done: 0, rate: null });
    render(<WeeklyStats childId={7} />);

    expect(await screen.findByText('No tasks this week.')).toBeTruthy();
    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(screen.queryByText(/%/)).toBeNull();
  });

  it('loads another week when the week changes', async () => {
    getWeekStats.mockResolvedValue({ ...week, total: 1, done: 1, rate: 100 });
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
