import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Download,
  FileCode2,
  FileImage,
  FolderDown,
  Layers,
  Printer,
} from 'lucide-react';
import { A4PageOne } from './components/A4PageOne';
import { A4PageTwo } from './components/A4PageTwo';
import { A4PreviewStage } from './components/A4PreviewStage';
import { AssignmentForm } from './components/AssignmentForm';
import { InfoModal, InfoSection } from './components/InfoModal';
import { SgouCrest } from './components/SgouCrest';
import {
  FacingSheetData,
  WorkspaceMode,
  createEmptyData,
  resolveSubjectSheetData,
} from './types/facingSheet';
import {
  exportBatchCombinedPdf,
  exportBothPagesAsJpg,
  exportPrintReadyHtml,
  exportTwoPagePdf,
} from './utils/exportSheets';
import { removeLightBackground } from './utils/imageProcessing';
import {
  SaveStorageResult,
  clearFacingSheetStorage,
  loadSavedData,
  saveFacingSheetData,
} from './utils/storage';

type MobileTab = 'edit' | 'preview';

export default function App() {
  const [{ data: initialData }] = useState(() => loadSavedData());
  const [data, setData] = useState<FacingSheetData>(initialData);
  const [processedSignatureUrl, setProcessedSignatureUrl] = useState<string | null>(
    initialData.rawSignatureDataUrl,
  );
  const [mobileTab, setMobileTab] = useState<MobileTab>('edit');
  const [exportStatus, setExportStatus] = useState<
    'idle' | 'pdf' | 'jpg' | 'batch-pdf' | 'single-subject' | 'batch-separate'
  >('idle');
  const [batchProgress, setBatchProgress] = useState<{ done: number; total: number } | null>(null);
  const [activeExportSubjectId, setActiveExportSubjectId] = useState<string | null>(null);
  const [separateProgressLabel, setSeparateProgressLabel] = useState<string | null>(null);
  const [bulkProgressPercent, setBulkProgressPercent] = useState<number | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<SaveStorageResult>('saved');
  const [activeInfoSection, setActiveInfoSection] = useState<InfoSection | null>(null);

  const exportPage1Ref = useRef<HTMLDivElement | null>(null);
  const exportPage2Ref = useRef<HTMLDivElement | null>(null);
  const batchPrintContainerRef = useRef<HTMLDivElement | null>(null);
  const latestDataRef = useRef<FacingSheetData>(data);
  const lastSaveFeedbackRef = useRef<SaveStorageResult>('saved');

  // Instant localStorage auto-save on every change without triggering redundant renders
  useEffect(() => {
    latestDataRef.current = data;
    const result = saveFacingSheetData(data);
    if (result !== lastSaveFeedbackRef.current) {
      lastSaveFeedbackRef.current = result;
      setSaveFeedback(result);
    }
  }, [data]);

  // Safety flush when closing, refreshing, or switching away from the tab
  useEffect(() => {
    const flushNow = () => {
      saveFacingSheetData(latestDataRef.current);
    };
    window.addEventListener('pagehide', flushNow);
    window.addEventListener('beforeunload', flushNow);
    return () => {
      window.removeEventListener('pagehide', flushNow);
      window.removeEventListener('beforeunload', flushNow);
    };
  }, []);

  // Non-destructive signature background processing
  useEffect(() => {
    let cancelled = false;
    const raw = data.rawSignatureDataUrl;

    if (!raw) {
      setProcessedSignatureUrl((prev) => (prev === null ? prev : null));
      return;
    }

    if (!data.removeLightBg) {
      setProcessedSignatureUrl((prev) => (prev === raw ? prev : raw));
      return;
    }

    removeLightBackground(raw, data.bgThreshold)
      .then((cleaned) => {
        if (!cancelled) {
          setProcessedSignatureUrl((prev) => (prev === cleaned ? prev : cleaned));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setProcessedSignatureUrl((prev) => (prev === raw ? prev : raw));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [data.rawSignatureDataUrl, data.removeLightBg, data.bgThreshold]);

  const effectiveSignatureUrl =
    data.signatureMode === 'draw' ? data.drawnSignatureDataUrl : processedSignatureUrl;

  const updateField = useCallback(
    <K extends keyof FacingSheetData>(key: K, value: FacingSheetData[K]) => {
      setData((prev) => (Object.is(prev[key], value) ? prev : { ...prev, [key]: value }));
    },
    [],
  );

  const applyBaseOverrides = useCallback((overrides: Partial<FacingSheetData>) => {
    setData((prev) => {
      let hasChange = false;
      for (const key of Object.keys(overrides) as (keyof FacingSheetData)[]) {
        if (!Object.is(prev[key], overrides[key])) {
          hasChange = true;
          break;
        }
      }
      return hasChange ? { ...prev, ...overrides } : prev;
    });
  }, []);

  const handleClearAll = useCallback(() => {
    clearFacingSheetStorage();
    setData((prev) => ({
      ...createEmptyData(),
      workspaceMode: prev.workspaceMode,
    }));
  }, []);

  const buildFilePrefix = () => {
    const parts = [
      'SGOU',
      data.workspaceMode === 'single' ? data.courseCode.trim() : data.programme.trim(),
      data.enrollmentNumber.trim(),
    ].filter(Boolean);
    return parts.join('_');
  };

  const buildSubjectFilePrefix = (subjectId: string) => {
    const idx = data.batchSubjects.findIndex((s) => s.id === subjectId);
    const subject = data.batchSubjects[idx];
    const orderPrefix = String(idx >= 0 ? idx + 1 : 1).padStart(2, '0');
    const titleSlug = (subject?.courseTitle || '')
      .trim()
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 36);
    const parts = [
      'SGOU',
      orderPrefix,
      subject?.courseCode.trim() || `Subject_${orderPrefix}`,
      titleSlug,
      data.enrollmentNumber.trim(),
    ].filter(Boolean);
    return parts.join('_');
  };

  const getSubjectPageElements = (
    subjectId: string,
  ): [HTMLElement, HTMLElement] | null => {
    const container = batchPrintContainerRef.current;
    if (!container) return null;
    const wrappers = Array.from(
      container.querySelectorAll<HTMLElement>('[data-subject-id]'),
    );
    const wrapper = wrappers.find((el) => el.dataset.subjectId === subjectId);
    if (!wrapper) return null;
    const pages = wrapper.querySelectorAll<HTMLElement>('.print-a4-page');
    if (pages.length < 2) return null;
    return [pages[0], pages[1]];
  };

  const handleDownloadPdf = async () => {
    if (exportStatus !== 'idle') return;

    if (data.workspaceMode === 'batch') {
      const container = batchPrintContainerRef.current;
      if (!container || data.batchSubjects.length === 0) return;

      const pageElements = Array.from(
        container.querySelectorAll<HTMLElement>('.print-a4-page'),
      );
      if (pageElements.length === 0) return;

      setExportError(null);
      setExportStatus('batch-pdf');
      setBatchProgress({ done: 0, total: pageElements.length });
      try {
        await exportBatchCombinedPdf(
          pageElements,
          buildFilePrefix(),
          (done, total) => setBatchProgress({ done, total }),
        );
      } catch {
        setExportError(
          'Failed to generate Combined Batch PDF. Please try Print All A4 -> Save as PDF.',
        );
      } finally {
        setExportStatus('idle');
        setBatchProgress(null);
      }
      return;
    }

    if (!exportPage1Ref.current || !exportPage2Ref.current) {
      return;
    }
    setExportError(null);
    setExportStatus('pdf');
    try {
      await exportTwoPagePdf(
        exportPage1Ref.current,
        exportPage2Ref.current,
        buildFilePrefix(),
      );
    } catch {
      setExportError('Failed to generate PDF. Please try Print A4 as an alternative.');
    } finally {
      setExportStatus('idle');
    }
  };

  const handleDownloadJpg = async () => {
    if (
      data.workspaceMode !== 'single' ||
      !exportPage1Ref.current ||
      !exportPage2Ref.current ||
      exportStatus !== 'idle'
    ) {
      return;
    }
    setExportError(null);
    setExportStatus('jpg');
    try {
      await exportBothPagesAsJpg(
        exportPage1Ref.current,
        exportPage2Ref.current,
        buildFilePrefix(),
      );
    } catch {
      setExportError('Failed to generate JPG images. Please try again.');
    } finally {
      setExportStatus('idle');
    }
  };

  const handleDownloadSubjectPdf = async (subjectId: string) => {
    if (exportStatus !== 'idle') return;
    const pages = getSubjectPageElements(subjectId);
    if (!pages) return;

    setExportError(null);
    setExportStatus('single-subject');
    setActiveExportSubjectId(subjectId);
    try {
      await exportTwoPagePdf(pages[0], pages[1], buildSubjectFilePrefix(subjectId));
    } catch {
      setExportError('Failed to export subject PDF. Please try again.');
    } finally {
      setExportStatus('idle');
      setActiveExportSubjectId(null);
    }
  };

  const handleDownloadSubjectJpg = async (subjectId: string) => {
    if (exportStatus !== 'idle') return;
    const pages = getSubjectPageElements(subjectId);
    if (!pages) return;

    setExportError(null);
    setExportStatus('single-subject');
    setActiveExportSubjectId(subjectId);
    try {
      await exportBothPagesAsJpg(pages[0], pages[1], buildSubjectFilePrefix(subjectId));
    } catch {
      setExportError('Failed to export subject JPG images. Please try again.');
    } finally {
      setExportStatus('idle');
      setActiveExportSubjectId(null);
    }
  };

  const handleDownloadAllSubjectsSeparately = async () => {
    if (exportStatus !== 'idle' || data.batchSubjects.length === 0) return;
    setExportError(null);
    setExportStatus('batch-separate');
    setBulkProgressPercent(0);

    const total = data.batchSubjects.length;
    try {
      for (let i = 0; i < total; i++) {
        const subject = data.batchSubjects[i];
        const pages = getSubjectPageElements(subject.id);
        if (!pages) continue;
        const filePrefix = buildSubjectFilePrefix(subject.id);
        const shortLabel = subject.courseCode.trim() || `Subject ${i + 1}`;
        setActiveExportSubjectId(subject.id);
        setSeparateProgressLabel(`Downloading ${i + 1}/${total} (${shortLabel})…`);
        await exportTwoPagePdf(pages[0], pages[1], filePrefix);
        setBulkProgressPercent(Math.round(((i + 1) / total) * 100));
        if (i < total - 1) {
          await new Promise((resolve) => setTimeout(resolve, 350));
        }
      }
    } catch {
      setExportError(
        'Failed while downloading separate subject PDFs. You can download each subject individually.',
      );
    } finally {
      setExportStatus('idle');
      setActiveExportSubjectId(null);
      setSeparateProgressLabel(null);
      setBulkProgressPercent(null);
    }
  };

  const handleDownloadPrintReadyHtml = async () => {
    const container = batchPrintContainerRef.current;
    if (!container) return;
    setExportError(null);
    const title = `SGOU Batch Assignment Facing Sheets (${data.batchSubjects.length} Subjects)`;
    try {
      await exportPrintReadyHtml(container, title, buildFilePrefix());
    } catch {
      setExportError('Failed to export Print-Ready HTML. Please try again.');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const scrollToSection = (id: string) => {
    setMobileTab('edit');
    requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const handleWorkspaceModeChange = (mode: WorkspaceMode) => {
    updateField('workspaceMode', mode);
  };

  const pdfButtonLabel =
    exportStatus === 'batch-pdf' && batchProgress
      ? `Building PDF (${batchProgress.done}/${batchProgress.total})…`
      : exportStatus === 'pdf'
        ? 'Exporting PDF…'
        : data.workspaceMode === 'batch'
          ? 'Download Combined PDF'
          : 'Download PDF';

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5F0] text-stone-900">
      {/* Top Bar (3-zone contract, hidden on print) */}
      <header className="no-print sticky top-0 z-30 bg-[#F7F5F0]/95 backdrop-blur-sm border-b border-[#DFDBD2]">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#top"
            className="inline-flex items-center gap-2 text-base sm:text-lg font-bold tracking-tight text-[#13294B] whitespace-nowrap shrink-0"
          >
            <SgouCrest variant="emblem" className="w-8 h-8 shrink-0" />
            <span>SGOU Facing Sheet</span>
          </a>

          {/* Zone 2: Clean single-line nav links */}
          <nav
            aria-label="Form sections"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-stone-600"
          >
            <button
              type="button"
              onClick={() => scrollToSection('section-candidate')}
              className="hover:text-[#13294B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Candidate
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('section-course')}
              className="hover:text-[#13294B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {data.workspaceMode === 'batch' ? 'Programme' : 'Course'}
            </button>
            <button
              type="button"
              onClick={() =>
                scrollToSection(
                  data.workspaceMode === 'batch'
                    ? 'section-batch-subjects'
                    : 'section-assignment',
                )
              }
              className="hover:text-[#13294B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {data.workspaceMode === 'batch' ? 'Subjects' : 'Question'}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('section-signature')}
              className="hover:text-[#13294B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Signature
            </button>
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={
                exportStatus !== 'idle' ||
                (data.workspaceMode === 'batch' && data.batchSubjects.length === 0)
              }
              className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#13294B] hover:bg-[#0F203C] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {data.workspaceMode === 'batch' ? 'Download Batch PDF' : 'Download PDF'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace (hidden on print) */}
      <main id="top" className="no-print flex-1 w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
        {/* Workspace Title & Export Ribbon */}
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4 pb-5 mb-6 border-b border-[#DFDBD2]">
          <div className="space-y-3">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-stone-900 text-balance">
                SGOU Assignment Facing Sheet Generator
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-stone-500">
                <span>Sreenarayanaguru Open University</span>
                <span aria-hidden="true">·</span>
                <span>Two-Page A4 Format</span>
                <span aria-hidden="true">·</span>
                <span>
                  {saveFeedback === 'saved'
                    ? 'Saved locally'
                    : saveFeedback === 'text-only'
                      ? 'Saved text locally (image too large)'
                      : 'Storage limit reached'}
                </span>
              </div>
            </div>

            {/* Single vs Batch Multi-Subject Mode Switcher */}
            <div
              className="inline-flex p-1 rounded-xl bg-[#EFECE6] border border-[#DFDBD2]"
              role="tablist"
              aria-label="Generation mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected={data.workspaceMode === 'single'}
                onClick={() => handleWorkspaceModeChange('single')}
                className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  data.workspaceMode === 'single'
                    ? 'bg-white text-[#13294B] shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                Single Subject
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={data.workspaceMode === 'batch'}
                onClick={() => handleWorkspaceModeChange('batch')}
                className={`min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  data.workspaceMode === 'batch'
                    ? 'bg-white text-[#13294B] shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                Batch Multi-Subject ({data.batchSubjects.length})
              </button>
            </div>
          </div>

          {/* Single Mode Export Action Toolbar */}
          {data.workspaceMode === 'single' && (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={exportStatus !== 'idle'}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg bg-[#13294B] text-white hover:bg-[#0F203C] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                {pdfButtonLabel}
              </button>

              <button
                type="button"
                onClick={handleDownloadJpg}
                disabled={exportStatus !== 'idle'}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg bg-white text-stone-800 border border-[#DFDBD2] hover:bg-[#EFECE6] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileImage className="w-4 h-4 text-[#13294B]" />
                {exportStatus === 'jpg' ? 'Exporting JPGs…' : 'Download JPG'}
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg bg-white text-stone-800 border border-[#DFDBD2] hover:bg-[#EFECE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="w-4 h-4 text-[#13294B]" />
                Print A4
              </button>
            </div>
          )}
        </div>

        {/* Dedicated Batch Bulk Action Toolbar */}
        {data.workspaceMode === 'batch' && (
          <section
            aria-label="Batch bulk export toolbar"
            className="mb-6 rounded-xl bg-white border border-[#DFDBD2] p-4 sm:p-5 space-y-3"
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-semibold text-[#13294B]">
                  Bulk Export Toolbar · {data.batchSubjects.length}{' '}
                  {data.batchSubjects.length === 1 ? 'Subject' : 'Subjects'} (
                  <span className="tabular-nums">{data.batchSubjects.length * 2}</span>{' '}
                  A4 Pages)
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  Download every subject as an individually named PDF file in one click, or export all pages together.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleDownloadAllSubjectsSeparately}
                  disabled={exportStatus !== 'idle' || data.batchSubjects.length === 0}
                  className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg bg-[#13294B] text-white hover:bg-[#0F203C] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FolderDown className="w-4 h-4" />
                  {separateProgressLabel || 'Download All Individual PDFs'}
                </button>

                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={exportStatus !== 'idle' || data.batchSubjects.length === 0}
                  className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg bg-[#F7F5F0] text-[#13294B] border border-[#DFDBD2] hover:bg-[#EFECE6] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  {pdfButtonLabel}
                </button>

                <button
                  type="button"
                  onClick={handleDownloadPrintReadyHtml}
                  disabled={exportStatus !== 'idle' || data.batchSubjects.length === 0}
                  className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold rounded-lg bg-white text-stone-800 border border-[#DFDBD2] hover:bg-[#EFECE6] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileCode2 className="w-4 h-4 text-[#13294B]" />
                  Print-Ready HTML
                </button>

                <button
                  type="button"
                  onClick={handlePrint}
                  disabled={data.batchSubjects.length === 0}
                  className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold rounded-lg bg-white text-stone-800 border border-[#DFDBD2] hover:bg-[#EFECE6] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Printer className="w-4 h-4 text-[#13294B]" />
                  Print All A4
                </button>
              </div>
            </div>

            {bulkProgressPercent !== null && (
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between text-xs text-stone-600">
                  <span>{separateProgressLabel || 'Preparing PDF files…'}</span>
                  <span className="font-mono tabular-nums font-semibold text-[#13294B]">
                    {bulkProgressPercent}%
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#EFECE6] overflow-hidden">
                  <div
                    className="h-full bg-[#13294B] transition-[width] duration-200"
                    style={{ width: `${bulkProgressPercent}%` }}
                  />
                </div>
              </div>
            )}
          </section>
        )}

        {exportError && (
          <div
            role="alert"
            className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
          >
            {exportError}
          </div>
        )}

        {/* Mobile Segmented Switcher (Edit Form vs Preview / Download) */}
        <div className="lg:hidden mb-5">
          <div
            className="grid grid-cols-2 p-1 rounded-xl bg-[#EFECE6] border border-[#DFDBD2]"
            role="tablist"
            aria-label="Workspace view"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mobileTab === 'edit'}
              onClick={() => setMobileTab('edit')}
              className={`min-h-[44px] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                mobileTab === 'edit'
                  ? 'bg-white text-[#13294B] shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Edit Form
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mobileTab === 'preview'}
              onClick={() => setMobileTab('preview')}
              className={`min-h-[44px] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                mobileTab === 'preview'
                  ? 'bg-white text-[#13294B] shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Preview / Download
            </button>
          </div>
        </div>

        {/* Desktop Two-Column Split / Mobile Tabbed Content */}
        <div className="flex flex-col lg:flex-row lg:items-start gap-7 xl:gap-9">
          <div
            className={`w-full lg:w-[470px] xl:w-[515px] shrink-0 ${
              mobileTab === 'edit' ? 'block' : 'hidden lg:block'
            }`}
          >
            <AssignmentForm
              data={data}
              effectiveSignatureUrl={effectiveSignatureUrl}
              onUpdateField={updateField}
              onApplyBaseOverrides={applyBaseOverrides}
              onClearAll={handleClearAll}
              onJumpToPreview={() => setMobileTab('preview')}
            />
          </div>

          <div
            className={`flex-1 min-w-0 ${
              mobileTab === 'preview' ? 'block' : 'hidden lg:block'
            }`}
          >
            <div className="rounded-xl bg-[#EFECE6] border border-[#DFDBD2] p-4 sm:p-6">
              <A4PreviewStage
                data={data}
                effectiveSignatureUrl={effectiveSignatureUrl}
                onDownloadSubjectPdf={handleDownloadSubjectPdf}
                onDownloadSubjectJpg={handleDownloadSubjectJpg}
                onDownloadAllSubjectsSeparately={handleDownloadAllSubjectsSeparately}
                activeExportSubjectId={activeExportSubjectId}
                isExportBusy={exportStatus !== 'idle'}
                separateProgressLabel={separateProgressLabel}
              />
            </div>
          </div>
        </div>
      </main>

      {/* Site Footer (hidden on print) */}
      <footer className="no-print mt-4 border-t border-[#DFDBD2] bg-[#F7F5F0]">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-xs font-medium text-stone-700">
              SGOU Assignment Facing Sheet Generator
            </p>
            <p className="text-[11px] text-stone-500">
              Independent student utility · Not officially affiliated with Sreenarayanaguru Open University
            </p>
          </div>
          <nav
            aria-label="Footer information"
            className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs font-medium text-stone-600"
          >
            <button
              type="button"
              onClick={() => setActiveInfoSection('about')}
              className="min-h-[36px] hover:text-[#13294B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => setActiveInfoSection('privacy')}
              className="min-h-[36px] hover:text-[#13294B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => setActiveInfoSection('faq')}
              className="min-h-[36px] hover:text-[#13294B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              FAQ
            </button>
            <button
              type="button"
              onClick={() => setActiveInfoSection('contact')}
              className="min-h-[36px] hover:text-[#13294B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Contact
            </button>
          </nav>
        </div>
      </footer>

      <InfoModal
        activeSection={activeInfoSection}
        onSelectSection={setActiveInfoSection}
        onClose={() => setActiveInfoSection(null)}
      />

      {/* Unscaled 1:1 A4 Pages for High-DPI PDF/JPG/HTML Capture & Native @media print */}
      {data.workspaceMode === 'single' ? (
        <div
          aria-hidden="true"
          className="print-only-container fixed -left-[10000px] top-0 pointer-events-none"
        >
          <div ref={exportPage1Ref}>
            <A4PageOne data={data} isPrint />
          </div>
          <div ref={exportPage2Ref}>
            <A4PageTwo
              data={data}
              effectiveSignatureUrl={effectiveSignatureUrl}
              isPrint
            />
          </div>
        </div>
      ) : (
        <div
          ref={batchPrintContainerRef}
          aria-hidden="true"
          className="print-only-container fixed -left-[10000px] top-0 pointer-events-none"
        >
          {data.batchSubjects.map((subject, idx) => {
            const resolved = resolveSubjectSheetData(data, subject);
            const isLastSubject = idx === data.batchSubjects.length - 1;
            return (
              <div key={subject.id} data-subject-id={subject.id}>
                <A4PageOne data={resolved} isPrint />
                <A4PageTwo
                  data={resolved}
                  effectiveSignatureUrl={effectiveSignatureUrl}
                  isPrint
                  pageBreakAfter={!isLastSubject}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
