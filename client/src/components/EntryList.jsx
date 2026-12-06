import EntryItem from './EntryItem';

// The entries of a child, newest observation date first (the server sorts them).
// An entry that was changed after it was written carries the "edited" mark (US-M5-02, US-M5-03).
// `userId` is the logged-in specialist: only the entries they wrote can be edited.
export default function EntryList({ entries, childId, userId, onSaved }) {
  if (entries.length === 0) return <p className="text-sm text-slate-500">No entries yet.</p>;

  return (
    <ul className="divide-y divide-slate-200 text-sm">
      {entries.map((entry) => (
        <EntryItem key={entry.id} entry={entry} childId={childId}
          canEdit={userId != null && entry.authorId === userId} onSaved={onSaved} />
      ))}
    </ul>
  );
}
