const documentService = require('../services/documentService');

// Runs before the upload is read, so an upload that is not allowed is refused at once.
const guard = (req, res, next) => {
  try {
    documentService.assertAccess(req.user, req.params.id);
    next();
  } catch (err) {
    next(err);
  }
};

const create = (req, res, next) => {
  try {
    const document = documentService.createDocument(req.user, req.params.id, req.file);
    res.status(201).json({ document });
  } catch (err) {
    next(err);
  }
};

const list = (req, res, next) => {
  try {
    res.json(documentService.listDocuments(req.user, req.params.id));
  } catch (err) {
    next(err);
  }
};

// The file as it was uploaded. "?view=1" shows it in the browser, otherwise it is downloaded.
const download = (req, res, next) => {
  try {
    const { document, filePath } = documentService.getDocumentFile(req.user, req.params.id, req.params.docId);
    // The documents are private: no browser or proxy keeps a copy.
    const headers = { 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-store' };
    const done = (err) => {
      if (err && !res.headersSent) next(err);
    };
    if (req.query.view === '1') {
      res.sendFile(filePath, { cacheControl: false, headers: { ...headers, 'Content-Disposition': 'inline' } }, done);
    } else {
      res.download(filePath, document.originalName, { cacheControl: false, headers }, done);
    }
  } catch (err) {
    next(err);
  }
};

module.exports = { guard, create, list, download };
