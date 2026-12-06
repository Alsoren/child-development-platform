import { apiFetch } from './client';

export const getWeekStats = (childId, week) => apiFetch(`/children/${childId}/stats?week=${week}`);
