const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const documentsRepository = require('../repositories/documentsRepository');
const { isParentOf, isLinkedSpecialist } = require('../repositories/linksRepository');
const { MAX_FILE_SIZE, FILE_TYPES, canonicalType, matchesType, uploadDir } = require('../utils/files');
const HttpError = require('../utils/httpError');

const toDocument = (row) => ({
  id: row.id,
  childId: row.child_id,
  uploadedBy: row.uploaded_by,
  uploaderName: row.uploader_name,
  originalName: row.original_name,
  mimeType: row.mime_type,
  sizeBytes: row.size_bytes,
  uploadedAt: row.uploaded_at,
});

// The name shown in the list. It is never used as a path: the file is stored under a random name.
function displayName(rawName) {
  let name = String(rawName || '');
  // multer reads the name as latin1, so a UTF-8 name (for example with Turkish letters) must be restored.
  if ([...name].every((char) => char.charCodeAt(0) <= 0xff)) {
    const decoded = Buffer.from(name, 'latin1').toString('utf8');
    if (!decoded.includes('\uFFFD')) name = decoded;
  }
  name = path.basename(name.replace(/\\/g, '/')).replace(/[\x00-\x1f]/g, '').trim();
  return name.slice(0, 255) || 'document';
}

// US-M6-04: the parent of the child and a linked specialist may use the documents. The child's own
// account, an unlinked specialist, another parent and an unknown child all get the same 403.
function assertAccess(user, childIdParam) {
  if (!user) throw new HttpError(401, 'Authentication required.');

  const childId = Number(childIdParam);
  let allowed = false;
  if (Number.isInteger(childId)) {
    if (user.role === 'parent') allowed = isParentOf(user.id, childId);
    else if (user.role === 'specialist') allowed = isLinkedSpecialist(user.id, childId);
  }
  if (!allowed) throw new HttpError(403, 'You are not allowed to use the documents of this child.');
  return childId;
}

// US-M6-01: a PDF or image within the size limit is stored and appears in the list. Anything else is
// rejected before a byte is written, so a rejected upload leaves nothing behind.
function createDocument(user, childIdParam, file) {
  const childId = assertAccess(user, childIdParam);

  if (!file) throw new HttpError(400, 'Choose a file to upload.');
  const mimeType = canonicalType(file.mimetype);
  if (!mimeType) throw new HttpError(400, 'Only PDF, PNG or JPEG files are allowed.');
  if (file.buffer.length === 0) throw new HttpError(400, 'The file is empty.');
  if (file.buffer.length > MAX_FILE_SIZE) throw new HttpError(400, 'The file is too large (maximum 5 MB).');
  if (!matchesType(mimeType, file.buffer)) {
    throw new HttpError(400, 'The content of the file is not a valid PDF, PNG or JPEG.');
  }

  const storedName = `${crypto.randomUUID()}${FILE_TYPES[mimeType].extension}`;
  const filePath = path.join(uploadDir(), storedName);
  fs.mkdirSync(uploadDir(), { recursive: true });
  fs.writeFileSync(filePath, file.buffer, { flag: 'wx' });

  try {
    const row = documentsRepository.insert({
      childId,
      uploadedBy: user.id,
      originalName: displayName(file.originalname),
      storedName,
      mimeType,
      sizeBytes: file.buffer.length,
    });
    return toDocument(row);
  } catch (err) {
    fs.rmSync(filePath, { force: true });
    throw err;
  }
}

// US-M6-02: name, type, uploader and date of every document of the child.
function listDocuments(user, childIdParam) {
  const childId = assertAccess(user, childIdParam);
  return { documents: documentsRepository.findByChild(childId).map(toDocument) };
}

// US-M6-03: the file of one document. A document of another child is "not found" here.
function getDocumentFile(user, childIdParam, docIdParam) {
  const childId = assertAccess(user, childIdParam);

  const docId = Number(docIdParam);
  const row = Number.isInteger(docId) ? documentsRepository.findById(docId) : undefined;
  if (!row || row.child_id !== childId) throw new HttpError(404, 'Document not found.');

  const filePath = path.join(uploadDir(), row.stored_name);
  if (!fs.existsSync(filePath)) throw new HttpError(404, 'The file of this document is missing.');
  return { document: toDocument(row), filePath };
}

module.exports = { assertAccess, createDocument, listDocuments, getDocumentFile };
