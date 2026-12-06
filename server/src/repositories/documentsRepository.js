const db = require('../db');

// A document with the name of the user who uploaded it, in the column names of the table.
const SELECT_DOCUMENT = `
  SELECT d.id, d.child_id, d.uploaded_by, u.name AS uploader_name, d.original_name, d.stored_name,
         d.mime_type, d.size_bytes, d.uploaded_at
  FROM documents d JOIN users u ON u.id = d.uploaded_by`;

const findById = (id) => db.prepare(`${SELECT_DOCUMENT} WHERE d.id = ?`).get(id);

const insert = ({ childId, uploadedBy, originalName, storedName, mimeType, sizeBytes }) => {
  const { lastInsertRowid } = db
    .prepare(
      `INSERT INTO documents (child_id, uploaded_by, original_name, stored_name, mime_type, size_bytes)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(childId, uploadedBy, originalName, storedName, mimeType, sizeBytes);
  return findById(lastInsertRowid);
};

// All documents of a child, newest first.
const findByChild = (childId) =>
  db.prepare(`${SELECT_DOCUMENT} WHERE d.child_id = ? ORDER BY d.id DESC`).all(childId);

module.exports = { findById, insert, findByChild };
