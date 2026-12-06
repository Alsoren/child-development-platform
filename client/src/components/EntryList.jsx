// The entries of a child, newest observation date first (the server sorts them).
// An entry that was changed after it was written carries the "edited" mark (US-M5-02, US-M5-03).
export default function EntryList({ entries }) {
  if (entries.length === 0) return <p className="text-sm text-slate-500">No entries yet.</p>;

  return (
    <ul className="divide-y divide-slate-200 text-sm">
      {entries.map((entry) => (
        <li key={entry.id} id={`entry-${entry.id}`} className="py-2">
          <p className="text-slate-500">
            {entry.entryDate} · {entry.authorName}
            {entry.edited && <span className="ml-2 rounded-full bg-slate-200 px-2 py-0.5 text-xs">edited</span>}
          </p>
          <p className="whitespace-pre-wrap">{entry.text}</p>
        </li>
      ))}
    </ul>
  );
}
