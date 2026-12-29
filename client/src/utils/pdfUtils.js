import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

/**
 * Converts a Google Drive share URL or direct PDF URL into an embeddable preview URL.
 * Returns { embedUrl, originalUrl, isGoogleDrive }.
 */
export function parseEbookEmbedUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return { embedUrl: '', originalUrl: '', isGoogleDrive: false };
  }
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { embedUrl: '', originalUrl: '', isGoogleDrive: false };
  }

  // Match Google Drive /file/d/<ID>/... or ?id=<ID>
  const fileMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  const openMatch = trimmed.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/i);
  const ucMatch = trimmed.match(/drive\.google\.com\/uc\?.*id=([a-zA-Z0-9_-]+)/i);

  const fileId = fileMatch?.[1] || openMatch?.[1] || ucMatch?.[1];
  if (fileId) {
    return {
      embedUrl: `https://drive.google.com/file/d/${fileId}/preview`,
      originalUrl: `https://drive.google.com/file/d/${fileId}/view`,
      isGoogleDrive: true,
    };
  }

  return {
    embedUrl: trimmed,
    originalUrl: trimmed,
    isGoogleDrive: false,
  };
}

/**
 * Reads a local PDF File in the browser and returns total page count + pdf document proxy
 */
export async function loadPdfMetadata(file) {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;
  return {
    numPages: pdf.numPages,
    pdf,
  };
}

/**
 * Extracts readable text from a PDF page range (1-based inclusive)
 */
export async function extractPdfPageRange(pdf, startPage, endPage) {
  const from = Math.max(1, Math.min(pdf.numPages, Number(startPage) || 1));
  const to = Math.max(from, Math.min(pdf.numPages, Number(endPage) || from));

  const pageTexts = [];
  for (let pageNum = from; pageNum <= to; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const lines = [];
    let currentLine = '';
    let lastY = null;

    for (const item of content.items) {
      if (!('str' in item)) continue;
      const y = item.transform ? Math.round(item.transform[5]) : null;
      if (lastY !== null && y !== null && Math.abs(y - lastY) > 6) {
        if (currentLine.trim()) lines.push(currentLine.trim());
        currentLine = item.str;
      } else {
        currentLine += (currentLine && item.str && !currentLine.endsWith(' ') ? ' ' : '') + item.str;
      }
      if (y !== null) lastY = y;
    }
    if (currentLine.trim()) lines.push(currentLine.trim());

    pageTexts.push(lines.join('\n'));
  }

  return pageTexts.join('\n\n').trim();
}

