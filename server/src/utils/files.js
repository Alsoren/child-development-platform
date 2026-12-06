const path = require('path');

// Assumption A5: PDF or image (PNG/JPEG), up to 5 MB each (5 * 1024 * 1024 bytes, 5 MB itself is allowed).
const MAX_FILE_SIZE = 5 * 1024 * 1024;

// Allowed types. `signature` is how the content must begin, so the content is checked and not only the
// type the client claims. A PDF reader accepts the header anywhere in the first 1024 bytes, so `window` allows that.
const FILE_TYPES = {
  'application/pdf': { extension: '.pdf', signature: [0x25, 0x50, 0x44, 0x46, 0x2d], window: 1024 }, // %PDF-
  'image/png': { extension: '.png', signature: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  'image/jpeg': { extension: '.jpg', signature: [0xff, 0xd8, 0xff] },
};
const ALIASES = { 'image/jpg': 'image/jpeg' };

// Own properties only: a type name such as "constructor" or "__proto__" is not a type.
const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

// The allowed type for the type name a client sent (any letter case), or undefined.
const canonicalType = (name) => {
  const lower = String(name ?? '').trim().toLowerCase();
  const mime = own(ALIASES, lower) ? ALIASES[lower] : lower;
  return own(FILE_TYPES, mime) ? mime : undefined;
};

const matchesType = (mimeType, buffer) => {
  if (!own(FILE_TYPES, mimeType)) return false;
  const { signature, window } = FILE_TYPES[mimeType];
  return buffer.subarray(0, window ?? signature.length).includes(Buffer.from(signature));
};

// Where the files are kept. Read when needed, so a test can point it to a temporary folder.
const uploadDir = () => path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, '..', '..', 'uploads'));

module.exports = { MAX_FILE_SIZE, FILE_TYPES, canonicalType, matchesType, uploadDir };
