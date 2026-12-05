import { apiFetch } from './client';

export const getEntries = (childId) => apiFetch(`/children/${childId}/entries`);

export const addEntry = (childId, entry) =>
  apiFetch(`/children/${childId}/entries`, { method: 'POST', body: entry });

export const updateEntry = (childId, entryId, entry) =>
  apiFetch(`/children/${childId}/entries/${entryId}`, { method: 'PUT', body: entry });
