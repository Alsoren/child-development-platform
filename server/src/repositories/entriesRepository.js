const db = require('../db');

// An entry with the name of its author, in the column names of the table.
const SELECT_ENTRY = `
  SELECT e.id, e.child_id, e.author_id, u.name AS author_name, e.entry_date, e.text, e.edited, e.edited_at
  FROM entries e JOIN users u ON u.id = e.author_id`;

const findById = (id) => db.prepare(`${SELECT_ENTRY} WHERE e.id = ?`).get(id);

// New entries always start as not edited (column default).
const insert = ({ childId, authorId, entryDate, text }) => {
  const { lastInsertRowid } = db
    .prepare('INSERT INTO entries (child_id, author_id, entry_date, text) VALUES (?, ?, ?, ?)')
    .run(childId, authorId, entryDate, text);
  return findById(lastInsertRowid);
};

// All entries of a child, newest observation date first.
const findByChild = (childId) =>
  db.prepare(`${SELECT_ENTRY} WHERE e.child_id = ? ORDER BY e.entry_date DESC, e.id DESC`).all(childId);

module.exports = { findById, insert, findByChild };
