import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Documents from './Documents';
import { getDocuments, openDocument, uploadDocument } from '../api/documents';

vi.mock('../api/documents', () => ({
  getDocuments: vi.fn(),
  uploadDocument: vi.fn(),
  openDocument: vi.fn(),
}));

const documents = [
  { id: 2, originalName: 'photo.png', mimeType: 'image/png', sizeBytes: 1572864, uploaderName: 'Demo Parent', uploadedAt: '2026-12-05 21:10:00' },
  { id: 1, originalName: 'report.pdf', mimeType: 'application/pdf', sizeBytes: 2048, uploaderName: 'Demo Teacher', uploadedAt: '2026-12-04 08:30:00' },
];

beforeEach(() => {
  vi.clearAllMocks();
  getDocuments.mockResolvedValue({ documents });
});

const chooseFile = (file) => fireEvent.change(screen.getByLabelText(/PDF or image/), { target: { files: [file] } });
const pdfFile = () => new File(['%PDF-1.4'], 'new.pdf', { type: 'application/pdf' });
const clickUpload = () => fireEvent.click(screen.getByRole('button', { name: 'Upload' }));

describe('Documents', () => {
  it('lists the documents with name, type, size, uploader and date (US-M6-02)', async () => {
    render(<Documents childId={5} />);
    await screen.findByText('report.pdf');
    expect(screen.getByText('photo.png')).toBeTruthy();
    expect(screen.getByText('PDF · 2 KB · Demo Teacher · 2026-12-04')).toBeTruthy();
    expect(screen.getByText('PNG · 1.5 MB · Demo Parent · 2026-12-05')).toBeTruthy();
    expect(getDocuments).toHaveBeenCalledWith(5);
  });

  it('shows a message when there are no documents yet', async () => {
    getDocuments.mockResolvedValue({ documents: [] });
    render(<Documents childId={5} />);
    expect(await screen.findByText('No documents yet.')).toBeTruthy();
  });

  it('shows an error when the documents cannot be loaded', async () => {
    getDocuments.mockRejectedValue(new Error('You are not allowed to use the documents of this child.'));
    render(<Documents childId={5} />);
    expect((await screen.findByRole('alert')).textContent).toBe('You are not allowed to use the documents of this child.');
  });

  it('uploads the chosen file, reloads the list and clears the file field (US-M6-01)', async () => {
    uploadDocument.mockResolvedValue({ document: {} });
    render(<Documents childId={5} />);
    await screen.findByText('report.pdf');

    const file = pdfFile();
    chooseFile(file);
    clickUpload();

    await waitFor(() => expect(uploadDocument).toHaveBeenCalledWith(5, file));
    await waitFor(() => expect(getDocuments).toHaveBeenCalledTimes(2));
    expect(screen.getByLabelText(/PDF or image/).value).toBe('');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows "No file chosen" until a file is picked, then its name and size, and resets after the upload', async () => {
    uploadDocument.mockResolvedValue({ document: {} });
    render(<Documents childId={5} />);
    await screen.findByText('report.pdf');
    expect(screen.getByText('Choose file')).toBeTruthy();
    expect(screen.getByText('No file chosen')).toBeTruthy();

    chooseFile(pdfFile());
    expect(screen.getByText('new.pdf · 1 KB')).toBeTruthy();
    expect(screen.queryByText('No file chosen')).toBeNull();

    clickUpload();
    await waitFor(() => expect(screen.getByText('No file chosen')).toBeTruthy());
  });

  it('asks for a file when none is chosen', async () => {
    render(<Documents childId={5} />);
    await screen.findByText('report.pdf');
    clickUpload();
    expect((await screen.findByRole('alert')).textContent).toBe('Choose a file to upload.');
    expect(uploadDocument).not.toHaveBeenCalled();
  });

  it('rejects another file type before sending anything (US-M6-01)', async () => {
    render(<Documents childId={5} />);
    await screen.findByText('report.pdf');
    chooseFile(new File(['hello'], 'notes.txt', { type: 'text/plain' }));
    clickUpload();
    expect((await screen.findByRole('alert')).textContent).toBe('Only PDF, PNG or JPEG files are allowed.');
    expect(uploadDocument).not.toHaveBeenCalled();
  });

  it('rejects a type name that only looks like a type, such as "constructor"', async () => {
    render(<Documents childId={5} />);
    await screen.findByText('report.pdf');
    chooseFile(new File(['x'], 'odd.bin', { type: 'constructor' }));
    clickUpload();
    expect((await screen.findByRole('alert')).textContent).toBe('Only PDF, PNG or JPEG files are allowed.');
    expect(uploadDocument).not.toHaveBeenCalled();
  });

  it('rejects an empty file before sending anything', async () => {
    render(<Documents childId={5} />);
    await screen.findByText('report.pdf');
    chooseFile(new File([], 'empty.pdf', { type: 'application/pdf' }));
    clickUpload();
    expect((await screen.findByRole('alert')).textContent).toBe('The file is empty.');
    expect(uploadDocument).not.toHaveBeenCalled();
  });

  it('accepts a file of exactly 5 MB (the limit itself is allowed)', async () => {
    uploadDocument.mockResolvedValue({ document: {} });
    render(<Documents childId={5} />);
    await screen.findByText('report.pdf');
    const exact = pdfFile();
    Object.defineProperty(exact, 'size', { value: 5 * 1024 * 1024 });
    chooseFile(exact);
    clickUpload();
    await waitFor(() => expect(uploadDocument).toHaveBeenCalledWith(5, exact));
  });

  it('rejects a file over 5 MB before sending anything (US-M6-01)', async () => {
    render(<Documents childId={5} />);
    await screen.findByText('report.pdf');
    const big = pdfFile();
    Object.defineProperty(big, 'size', { value: 5 * 1024 * 1024 + 1 });
    chooseFile(big);
    clickUpload();
    expect((await screen.findByRole('alert')).textContent).toBe('The file is too large (maximum 5 MB).');
    expect(uploadDocument).not.toHaveBeenCalled();
  });

  it('shows the message from the API when the upload fails', async () => {
    uploadDocument.mockRejectedValue(new Error('The content of the file is not a valid PDF, PNG or JPEG.'));
    render(<Documents childId={5} />);
    await screen.findByText('report.pdf');
    chooseFile(pdfFile());
    clickUpload();
    expect((await screen.findByRole('alert')).textContent).toBe('The content of the file is not a valid PDF, PNG or JPEG.');
    expect(screen.getByText('report.pdf')).toBeTruthy();
  });

  it('views and downloads a document (US-M6-03)', async () => {
    openDocument.mockResolvedValue();
    render(<Documents childId={5} />);
    await screen.findByText('report.pdf');

    fireEvent.click(screen.getByRole('button', { name: 'View report.pdf' }));
    await waitFor(() => expect(openDocument).toHaveBeenCalledWith(5, documents[1], { view: true }));

    fireEvent.click(screen.getByRole('button', { name: 'Download photo.png' }));
    await waitFor(() => expect(openDocument).toHaveBeenCalledWith(5, documents[0], { view: false }));
  });

  it('shows the error when a document cannot be opened', async () => {
    openDocument.mockRejectedValue(new Error('The file of this document is missing.'));
    render(<Documents childId={5} />);
    await screen.findByText('report.pdf');
    fireEvent.click(screen.getByRole('button', { name: 'Download report.pdf' }));
    expect((await screen.findByRole('alert')).textContent).toBe('The file of this document is missing.');
  });
});
