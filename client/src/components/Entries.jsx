import { useEffect, useState } from 'react';
import { getEntries } from '../api/entries';
import EntryForm from './EntryForm';
import EntryList from './EntryList';
import { getUser } from './ProtectedRoute';

// US-M5-01 to US-M5-03: the entries of a child. Only a linked specialist gets the form and the
// "Edit" buttons (`canAdd`).
export default function Entries({ childId, canAdd = false }) {
  const [entries, setEntries] = useState(null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  const reload = () => setVersion((v) => v + 1);
  // Only a specialist who may add entries may also edit the ones they wrote (US-M5-02).
  const userId = canAdd ? getUser()?.id : undefined;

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
      {entries && <EntryList entries={entries} childId={childId} userId={userId} onSaved={reload} />}
      {canAdd && <EntryForm childId={childId} onAdded={reload} />}
    </div>
  );
}
