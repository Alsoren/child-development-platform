const entriesRepository = require('../repositories/entriesRepository');
const { isParentOf, isLinkedSpecialist } = require('../repositories/linksRepository');
const { parseDate } = require('../utils/dates');
const HttpError = require('../utils/httpError');

// Entries go into the AI summary (M8), so one entry may not be arbitrarily long.
const MAX_TEXT_LENGTH = 2000;

// The text of an entry, trimmed. It is required and at most MAX_TEXT_LENGTH characters.
function cleanText(text) {
  const clean = typeof text === 'string' ? text.trim() : '';
  if (!clean) throw new HttpError(400, 'Text is required.');
  if (clean.length > MAX_TEXT_LENGTH) throw new HttpError(400, `Text must be at most ${MAX_TEXT_LENGTH} characters.`);
  return clean;
}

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

// A specialist who is linked to the child right now. The parent, a child account, an unlinked
// specialist and an unknown child all fail this check in the same way.
const isLinkedSpecialistOf = (user, childId) =>
  user.role === 'specialist' && Number.isInteger(childId) && isLinkedSpecialist(user.id, childId);

// US-M5-01: only a specialist who is linked to the child right now adds an entry.
function createEntry(user, childIdParam, body) {
  if (!user) throw new HttpError(401, 'Authentication required.');

  const childId = Number(childIdParam);
  if (!isLinkedSpecialistOf(user, childId)) {
    throw new HttpError(403, 'Only a specialist linked to this child can add entries.');
  }

  const { entryDate, text } = body || {};
  if (!parseDate(entryDate)) throw new HttpError(400, 'Entry date must be a valid date (YYYY-MM-DD).');

  const row = entriesRepository.insert({ childId, authorId: user.id, entryDate, text: cleanText(text) });
  return toEntry(row);
}

// US-M5-02: a linked specialist edits their OWN entry; the entry is then marked "edited".
// Another specialist's entry gives 403. An entry that does not exist, or belongs to another child, is "not found".
function updateEntry(user, childIdParam, entryIdParam, body) {
  if (!user) throw new HttpError(401, 'Authentication required.');

  const childId = Number(childIdParam);
  if (!isLinkedSpecialistOf(user, childId)) {
    throw new HttpError(403, 'Only a specialist linked to this child can edit entries.');
  }

  const entryId = Number(entryIdParam);
  const entry = Number.isInteger(entryId) ? entriesRepository.findById(entryId) : undefined;
  if (!entry || entry.child_id !== childId) throw new HttpError(404, 'Entry not found.');
  if (entry.author_id !== Number(user.id)) throw new HttpError(403, 'You can only edit your own entries.');

  // The date is optional when editing: it stays as it was.
  const { entryDate = entry.entry_date, text } = body || {};
  if (!parseDate(entryDate)) throw new HttpError(400, 'Entry date must be a valid date (YYYY-MM-DD).');

  return toEntry(entriesRepository.update(entryId, { entryDate, text: cleanText(text) }));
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

module.exports = { createEntry, updateEntry, listEntries };
