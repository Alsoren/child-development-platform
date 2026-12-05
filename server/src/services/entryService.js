const entriesRepository = require('../repositories/entriesRepository');
const { isParentOf, isLinkedSpecialist } = require('../repositories/linksRepository');
const { parseDate } = require('../utils/dates');
const HttpError = require('../utils/httpError');

const toEntry = (row) => ({
  id: row.id,
  childId: row.child_id,
  authorId: row.author_id,
  authorName: row.author_name,
  entryDate: row.entry_date,
  text: row.text,
  edited: Boolean(row.edited),
  editedAt: row.edited_at,
});

// US-M5-01: only a specialist who is linked to the child right now adds an entry.
// The parent, a child account, an unlinked specialist and an unknown child all get the same 403.
function createEntry(user, childIdParam, body) {
  if (!user) throw new HttpError(401, 'Authentication required.');

  const childId = Number(childIdParam);
  const isLinked = user.role === 'specialist' && Number.isInteger(childId) && isLinkedSpecialist(user.id, childId);
  if (!isLinked) throw new HttpError(403, 'Only a specialist linked to this child can add entries.');

  const { entryDate, text } = body || {};
  if (!parseDate(entryDate)) throw new HttpError(400, 'Entry date must be a valid date (YYYY-MM-DD).');

  const cleanText = typeof text === 'string' ? text.trim() : '';
  if (!cleanText) throw new HttpError(400, 'Text is required.');

  const row = entriesRepository.insert({ childId, authorId: user.id, entryDate, text: cleanText });
  return toEntry(row);
}

// US-M5-01 (the entry appears in the list), US-M5-03 and US-M5-04: the parent of the child and a
// linked specialist read the entries. The child's own account never does, and gets no data.
function listEntries(user, childIdParam) {
  if (!user) throw new HttpError(401, 'Authentication required.');

  const childId = Number(childIdParam);
  let allowed = false;
  if (Number.isInteger(childId)) {
    if (user.role === 'parent') allowed = isParentOf(user.id, childId);
    else if (user.role === 'specialist') allowed = isLinkedSpecialist(user.id, childId);
  }
  if (!allowed) throw new HttpError(403, "You are not allowed to read this child's entries.");

  return { entries: entriesRepository.findByChild(childId).map(toEntry) };
}

module.exports = { createEntry, listEntries };
