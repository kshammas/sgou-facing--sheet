import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';

async function waitForAssets(element: HTMLElement): Promise<void> {
  if ('fonts' in document) {
    await document.fonts.ready;
  }
  const images = Array.from(element.querySelectorAll('img'));
  await Promise.all(
    images.map((img) => {
      if (img.complete) return Promise.resolve();
      return new Promise<void>((resolve) => {
        img.onload = () => resolve();
        img.onerror = () => resolve();
      });
    }),
  );
}

async function captureA4Canvas(element: HTMLElement): Promise<HTMLCanvasElement> {
  await waitForAssets(element);
  return html2canvas(element, {
    scale: 2,
    useCORS: true,
    allowTaint: true,
    backgroundColor: '#ffffff',
    width: 794,
    height: 1123,
    windowWidth: 794,
    windowHeight: 1123,
    logging: false,
  });
}

export function sanitizeFileName(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || 'SGOU_Assignment_Facing_Sheet';
}

export async function exportTwoPagePdf(
  page1El: HTMLElement,
  page2El: HTMLElement,
  filePrefix: string,
): Promise<void> {
  const [canvas1, canvas2] = await Promise.all([
    captureA4Canvas(page1El),
    captureA4Canvas(page2El),
  ]);

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const imgData1 = canvas1.toDataURL('image/jpeg', 0.96);
  const imgData2 = canvas2.toDataURL('image/jpeg', 0.96);

  pdf.addImage(imgData1, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
  pdf.addPage('a4', 'portrait');
  pdf.addImage(imgData2, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');

  pdf.save(`${sanitizeFileName(filePrefix)}.pdf`);
}

export async function exportBatchCombinedPdf(
  pageElements: HTMLElement[],
  filePrefix: string,
  onProgress?: (completed: number, total: number) => void,
): Promise<void> {
  if (pageElements.length === 0) return;

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const total = pageElements.length;
  for (let i = 0; i < total; i++) {
    const canvas = await captureA4Canvas(pageElements[i]);
    const imgData = canvas.toDataURL('image/jpeg', 0.95);

    if (i > 0) {
      pdf.addPage('a4', 'portrait');
    }
    pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
    onProgress?.(i + 1, total);
  }

  pdf.save(`${sanitizeFileName(filePrefix)}_Batch.pdf`);
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read image data'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image blob'));
    reader.readAsDataURL(blob);
  });
}

async function buildSelfContainedMarkup(containerEl: HTMLElement): Promise<string> {
  const clone = containerEl.cloneNode(true) as HTMLElement;
  const images = Array.from(clone.querySelectorAll('img'));

  await Promise.all(
    images.map(async (img) => {
      const src = img.getAttribute('src');
      if (!src || src.startsWith('data:')) return;
      try {
        const res = await fetch(src);
        if (!res.ok) return;
        const blob = await res.blob();
        const dataUrl = await blobToDataUrl(blob);
        img.setAttribute('src', dataUrl);
      } catch {
        // Leave original src if fetch is blocked
      }
    }),
  );

  return clone.innerHTML;
}

export async function exportPrintReadyHtml(
  containerEl: HTMLElement,
  documentTitle: string,
  filePrefix: string,
): Promise<void> {
  await waitForAssets(containerEl);
  const selfContainedBody = await buildSelfContainedMarkup(containerEl);

  const externalFontLinks = Array.from(
    document.querySelectorAll('link[rel="stylesheet"][href^="http"]'),
  )
    .map((node) => node.outerHTML)
    .join('\n');

  const inlinedCssChunks: string[] = [];
  for (const sheet of Array.from(document.styleSheets)) {
    if (sheet.href && sheet.href.startsWith('http') && !sheet.href.startsWith(window.location.origin)) {
      continue;
    }
    try {
      const rules = Array.from(sheet.cssRules)
        .map((rule) => rule.cssText)
        .join('\n');
      if (rules) {
        inlinedCssChunks.push(rules);
      }
    } catch {
      // Ignore cross-origin stylesheet restrictions
    }
  }

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${documentTitle.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    ${externalFontLinks}
    <style>
      ${inlinedCssChunks.join('\n')}
    </style>
    <style>
      @page {
        size: A4 portrait;
        margin: 0;
      }
      body {
        margin: 0;
        padding: 24px 0;
        background: #e7e5e4;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 24px;
      }
      .print-a4-page {
        box-shadow: 0 8px 28px rgba(0, 0, 0, 0.14);
        background: #ffffff;
      }
      @media print {
        body {
          padding: 0;
          gap: 0;
          background: #ffffff;
          display: block;
        }
        .print-a4-page {
          box-shadow: none !important;
          margin: 0 !important;
          width: 210mm !important;
          height: 297mm !important;
        }
        .print-a4-page-break {
          break-after: page;
          page-break-after: always;
        }
      }
    </style>
  </head>
  <body>
    ${selfContainedBody}
  </body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${sanitizeFileName(filePrefix)}_Print_Ready.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function triggerBlobDownload(dataUrl: string, filename: string): void {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function exportBothPagesAsJpg(
  page1El: HTMLElement,
  page2El: HTMLElement,
  filePrefix: string,
): Promise<void> {
  const [canvas1, canvas2] = await Promise.all([
    captureA4Canvas(page1El),
    captureA4Canvas(page2El),
  ]);

  const safePrefix = sanitizeFileName(filePrefix);
  triggerBlobDownload(canvas1.toDataURL('image/jpeg', 0.96), `${safePrefix}_Page1.jpg`);

  await new Promise((resolve) => setTimeout(resolve, 260));
  triggerBlobDownload(canvas2.toDataURL('image/jpeg', 0.96), `${safePrefix}_Page2.jpg`);
}
