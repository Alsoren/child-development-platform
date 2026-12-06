const multer = require('multer');
const { MAX_FILE_SIZE } = require('../utils/files');
const HttpError = require('../utils/httpError');

// The file stays in memory until the service has checked it, so a rejected file is never written to disk.
// multer only stops a file that is clearly too large (one byte of room); the exact 5 MB rule is the service's.
// Besides the file only a few small text fields are read, so an upload cannot fill the memory with them.
const receiveFile = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE + 1, files: 1, fields: 5, fieldSize: 1024 },
}).single('file');

// Reads one multipart file from the field "file" into req.file. Upload problems become a clear 400.
function parseUpload(req, res, next) {
  receiveFile(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') return next(new HttpError(400, 'The file is too large (maximum 5 MB).'));
      return next(new HttpError(400, 'Upload exactly one file in the field "file".'));
    }
    return next(err);
  });
}

module.exports = { parseUpload };
