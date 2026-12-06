import { apiFetch } from './client';

export const getDocuments = (childId) => apiFetch(`/children/${childId}/documents`);

export const uploadDocument = (childId, file) => {
  const form = new FormData();
  form.append('file', file);
  return apiFetch(`/children/${childId}/documents`, { method: 'POST', body: form });
};

// The file is fetched with the token (a plain link cannot send it) and then handed to the browser:
// shown in a new tab ("view") or saved under its original name ("download").
export async function openDocument(childId, doc, { view = false } = {}) {
  const res = await fetch(`/api/children/${childId}/documents/${doc.id}/download${view ? '?view=1' : ''}`, {
    headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Request failed');
  }

  const url = URL.createObjectURL(await res.blob());
  if (view) {
    const tab = window.open(url, '_blank');
    if (!tab) {
      URL.revokeObjectURL(url);
      throw new Error('The browser blocked the new tab. Allow pop-ups for this site and try again.');
    }
  } else {
    const link = document.createElement('a');
    link.href = url;
    link.download = doc.originalName;
    link.click();
  }
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
