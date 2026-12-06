// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { openDocument, uploadDocument } from '../src/api/documents';

const doc = { id: 7, originalName: 'şubat raporu.pdf' };
const fileResponse = () => ({ ok: true, status: 200, blob: () => Promise.resolve(new Blob(['%PDF-'], { type: 'application/pdf' })) });

describe('documents api', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('token', 'abc');
    URL.createObjectURL = vi.fn(() => 'blob:file-1');
    URL.revokeObjectURL = vi.fn();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('uploads the file as multipart form data in the field "file"', async () => {
    const fetch = vi.fn().mockResolvedValue({ ok: true, status: 201, json: () => Promise.resolve({ document: {} }) });
    vi.stubGlobal('fetch', fetch);

    await uploadDocument(5, new File(['%PDF-'], 'a.pdf', { type: 'application/pdf' }));
    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe('/api/children/5/documents');
    expect(options.method).toBe('POST');
    expect(options.body).toBeInstanceOf(FormData);
    expect(options.body.get('file').name).toBe('a.pdf');
    expect(options.headers['Content-Type']).toBeUndefined();
  });

  it('fetches the file with the token and shows it in a new tab (US-M6-03)', async () => {
    const fetch = vi.fn().mockResolvedValue(fileResponse());
    vi.stubGlobal('fetch', fetch);
    const open = vi.spyOn(window, 'open').mockReturnValue({});

    await openDocument(5, doc, { view: true });

    expect(fetch).toHaveBeenCalledWith('/api/children/5/documents/7/download?view=1', {
      headers: { Authorization: 'Bearer abc' },
    });
    expect(open).toHaveBeenCalledWith('blob:file-1', '_blank');
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
    vi.advanceTimersByTime(60000);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:file-1');
  });

  it('downloads the file under its original name (US-M6-03)', async () => {
    const fetch = vi.fn().mockResolvedValue(fileResponse());
    vi.stubGlobal('fetch', fetch);
    let clicked;
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function click() {
      clicked = { href: this.href, download: this.download };
    });

    await openDocument(5, doc);

    expect(fetch.mock.calls[0][0]).toBe('/api/children/5/documents/7/download');
    expect(clicked).toEqual({ href: 'blob:file-1', download: 'şubat raporu.pdf' });
  });

  it('throws the message of the API when the file cannot be opened', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404, json: () => Promise.resolve({ error: 'Document not found.' }) }));
    const open = vi.spyOn(window, 'open').mockReturnValue({});

    await expect(openDocument(5, doc, { view: true })).rejects.toThrow('Document not found.');
    expect(open).not.toHaveBeenCalled();
    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });

  it('throws a default message when the error has no text', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500, json: () => Promise.reject(new Error('no json')) }));
    await expect(openDocument(5, doc)).rejects.toThrow('Request failed');
  });

  it('tells the user when the browser blocks the new tab', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(fileResponse()));
    vi.spyOn(window, 'open').mockReturnValue(null);

    await expect(openDocument(5, doc, { view: true })).rejects.toThrow(/blocked the new tab/);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:file-1');
  });
});
