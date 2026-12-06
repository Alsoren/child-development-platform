import { useEffect, useRef, useState } from 'react';
import { getDocuments, openDocument, uploadDocument } from '../api/documents';

// Assumption A5: PDF or image (PNG/JPEG), up to 5 MB. The server checks the same rules again.
const MAX_SIZE = 5 * 1024 * 1024;
const TYPES = { 'application/pdf': 'PDF', 'image/png': 'PNG', 'image/jpeg': 'JPEG' };

const formatSize = (bytes) => {
  if (bytes === 0) return '0 KB';
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

// US-M6-01 to US-M6-03: the parent and a linked specialist upload, list, view and download the
// documents of a child. (The child's own page has no such section: US-M6-04.)
export default function Documents({ childId }) {
  const [documents, setDocuments] = useState(null);
  const [error, setError] = useState('');
  const [file, setFile] = useState(null);
  const [uploadError, setUploadError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [version, setVersion] = useState(0);
  const fileInput = useRef(null);

  useEffect(() => {
    let active = true;
    getDocuments(childId)
      .then((data) => {
        if (!active) return;
        setDocuments(data.documents);
        setError('');
      })
      .catch((err) => active && setError(err.message));
    return () => {
      active = false;
    };
  }, [childId, version]);

  const handleFileChange = (e) => {
    setUploadError('');
    setFile(e.target.files[0] ?? null);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return setUploadError('Choose a file to upload.');
    if (!Object.hasOwn(TYPES, file.type)) return setUploadError('Only PDF, PNG or JPEG files are allowed.');
    if (file.size === 0) return setUploadError('The file is empty.');
    if (file.size > MAX_SIZE) return setUploadError('The file is too large (maximum 5 MB).');

    setUploadError('');
    setUploading(true);
    try {
      await uploadDocument(childId, file);
      setFile(null);
      fileInput.current.value = '';
      setVersion((v) => v + 1);
    } catch (err) {
      setUploadError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const open = async (doc, view) => {
    setError('');
    try {
      await openDocument(childId, doc, { view });
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="mt-3 flex flex-col gap-4">
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

      {documents && documents.length === 0 && <p className="text-sm text-slate-500">No documents yet.</p>}
      {documents && documents.length > 0 && (
        <ul className="divide-y divide-slate-200 text-sm">
          {documents.map((doc) => (
            <li key={doc.id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="truncate font-medium">{doc.originalName}</p>
                <p className="text-slate-500">
                  {`${Object.hasOwn(TYPES, doc.mimeType) ? TYPES[doc.mimeType] : doc.mimeType} · ${formatSize(doc.sizeBytes)} · ${doc.uploaderName} · ${doc.uploadedAt.slice(0, 10)}`}
                </p>
              </div>
              <div className="flex shrink-0 gap-3">
                <button type="button" aria-label={`View ${doc.originalName}`} onClick={() => open(doc, true)}
                  className="text-xs text-blue-600 hover:underline">
                  View
                </button>
                <button type="button" aria-label={`Download ${doc.originalName}`} onClick={() => open(doc, false)}
                  className="text-xs text-blue-600 hover:underline">
                  Download
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={handleUpload} className="flex flex-col gap-2 border-t border-slate-200 pt-3">
        <label htmlFor="document-file" className="text-sm font-semibold">PDF or image (PNG, JPEG), up to 5 MB</label>
        {/* The browser's own file button is unstyled by Tailwind, so it is hidden (still keyboard-usable) and a styled button is shown. */}
        <div className="flex items-center gap-3">
          <input id="document-file" ref={fileInput} type="file" onChange={handleFileChange}
            accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg" className="peer sr-only" />
          <label htmlFor="document-file"
            className="shrink-0 cursor-pointer rounded-md border border-slate-300 bg-slate-100 px-3 py-1.5 text-sm font-medium hover:bg-slate-200 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-600">
            Choose file
          </label>
          <span className="min-w-0 truncate text-sm text-slate-500">
            {file ? `${file.name} · ${formatSize(file.size)}` : 'No file chosen'}
          </span>
        </div>

        {uploadError && <p role="alert" className="text-sm text-red-600">{uploadError}</p>}

        <button type="submit" disabled={uploading}
          className="mt-1 p-2 rounded-md bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60">
          {uploading ? 'Uploading…' : 'Upload'}
        </button>
      </form>
    </div>
  );
}
