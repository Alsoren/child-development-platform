import { useState } from 'react';
import { updateEntry } from '../api/entries';
import { MAX_ENTRY_LENGTH } from '../utils/entries';

// One entry. Its author can edit the text; the server then marks the entry "edited" (US-M5-02).
export default function EntryItem({ entry, childId, canEdit, onSaved }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(entry.text);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const startEdit = () => {
    setText(entry.text);
    setError('');
    setEditing(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await updateEntry(childId, entry.id, { text });
      setEditing(false);
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <li id={`entry-${entry.id}`} className="py-2">
      <p className="text-slate-500">
        {entry.entryDate} · {entry.authorName}
        {entry.edited && <span className="ml-2 rounded-full bg-slate-200 px-2 py-0.5 text-xs">edited</span>}
      </p>

      {editing ? (
        <form onSubmit={handleSubmit} className="mt-1 flex flex-col gap-2">
          <label htmlFor={`entry-edit-${entry.id}`} className="sr-only">Edit observation</label>
          <textarea id={`entry-edit-${entry.id}`} value={text} rows={3} required maxLength={MAX_ENTRY_LENGTH}
            onChange={(e) => setText(e.target.value)} className="p-2 border border-slate-300 rounded-md" />

          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

          <div className="flex gap-2">
            <button type="submit" disabled={saving}
              className="px-3 py-1.5 rounded-md bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60">
              {saving ? 'Saving…' : 'Save'}
            </button>
            <button type="button" onClick={() => setEditing(false)}
              className="px-3 py-1.5 rounded-md bg-slate-200 hover:bg-slate-300">
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <>
          <p className="whitespace-pre-wrap">{entry.text}</p>
          {canEdit && (
            <button type="button" onClick={startEdit} className="mt-1 text-xs text-blue-600 hover:underline">
              Edit
            </button>
          )}
        </>
      )}
    </li>
  );
}
