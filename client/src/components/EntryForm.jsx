import { useState } from 'react';
import { addEntry } from '../api/entries';
import { today } from '../utils/week';
import { MAX_ENTRY_LENGTH } from '../utils/entries';

// US-M5-01: a linked specialist adds a dated observation about the child.
export default function EntryForm({ childId, onAdded }) {
  const [entryDate, setEntryDate] = useState(today());
  const [text, setText] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      await addEntry(childId, { entryDate, text });
      setText('');
      onAdded();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2 border-t border-slate-200 pt-3">
      <label htmlFor="entry-date" className="text-sm font-semibold">Observation date</label>
      <input id="entry-date" type="date" value={entryDate} required onChange={(e) => setEntryDate(e.target.value)}
        className="p-2 border border-slate-300 rounded-md" />

      <label htmlFor="entry-text" className="text-sm font-semibold">Observation</label>
      <textarea id="entry-text" value={text} rows={3} required maxLength={MAX_ENTRY_LENGTH} onChange={(e) => setText(e.target.value)}
        className="p-2 border border-slate-300 rounded-md" />

      {formError && <p role="alert" className="text-sm text-red-600">{formError}</p>}

      <button type="submit" disabled={saving}
        className="mt-1 p-2 rounded-md bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60">
        {saving ? 'Saving…' : 'Add entry'}
      </button>
    </form>
  );
}
