import { useEffect, useState } from 'react';
import { getEntries } from '../api/entries';
import EntryForm from './EntryForm';
import EntryList from './EntryList';

// US-M5-01 and US-M5-03: the entries of a child. Only a linked specialist gets the form (`canAdd`).
export default function Entries({ childId, canAdd = false }) {
  const [entries, setEntries] = useState(null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    getEntries(childId)
      .then((data) => {
        if (!active) return;
        setEntries(data.entries);
        setError('');
      })
      .catch((err) => active && setError(err.message));
    return () => {
      active = false;
    };
  }, [childId, version]);

  return (
    <div className="mt-3 flex flex-col gap-4">
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      {entries && <EntryList entries={entries} />}
      {canAdd && <EntryForm childId={childId} onAdded={() => setVersion((v) => v + 1)} />}
    </div>
  );
}
