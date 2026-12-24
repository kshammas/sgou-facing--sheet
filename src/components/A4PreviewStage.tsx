import React, { useEffect, useRef, useState } from 'react';
import { Download, FileImage, FolderDown } from 'lucide-react';
import {
  FacingSheetData,
  resolveSubjectSheetData,
  resolveSubmissionFormNumber,
} from '../types/facingSheet';
import { A4PageOne } from './A4PageOne';
import { A4PageTwo } from './A4PageTwo';

const A4_WIDTH = 794;
const A4_HEIGHT = 1123;

function formatOrdinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

interface ScaledA4SheetProps {
  children: React.ReactNode;
  pageLabel: string;
}

function ScaledA4Sheet({ children, pageLabel }: ScaledA4SheetProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState<number>(0.65);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let rafId: number | null = null;

    const applyScale = () => {
      rafId = null;
      const availableWidth = el.clientWidth;
      if (availableWidth > 0) {
        const nextScale = Math.round(Math.min(1, availableWidth / A4_WIDTH) * 1000) / 1000;
        setScale((prev) => (Math.abs(prev - nextScale) < 0.002 ? prev : nextScale));
      }
    };

    const scheduleUpdate = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(applyScale);
    };

    applyScale();
    const observer = new ResizeObserver(scheduleUpdate);
    observer.observe(el);
    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      observer.disconnect();
    };
  }, []);

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between text-xs font-medium text-stone-500 px-0.5">
        <span>{pageLabel}</span>
        <span className="tabular-nums">A4 · 210 × 297 mm</span>
      </div>

      <div ref={containerRef} className="w-full">
        <div
          className="relative mx-auto overflow-hidden rounded-sm border border-stone-300 shadow-[0_8px_28px_rgba(19,41,75,0.08)] bg-white"
          style={{
            width: `${Math.round(A4_WIDTH * scale)}px`,
            height: `${Math.round(A4_HEIGHT * scale)}px`,
          }}
        >
          <div
            style={{
              width: `${A4_WIDTH}px`,
              height: `${A4_HEIGHT}px`,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
            }}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

interface A4PreviewStageProps {
  data: FacingSheetData;
  effectiveSignatureUrl: string | null;
  onDownloadSubjectPdf?: (subjectId: string) => void;
  onDownloadSubjectJpg?: (subjectId: string) => void;
  onDownloadAllSubjectsSeparately?: () => void;
  activeExportSubjectId?: string | null;
  isExportBusy?: boolean;
  separateProgressLabel?: string | null;
}

export function A4PreviewStage({
  data,
  effectiveSignatureUrl,
  onDownloadSubjectPdf,
  onDownloadSubjectJpg,
  onDownloadAllSubjectsSeparately,
  activeExportSubjectId = null,
  isExportBusy = false,
  separateProgressLabel = null,
}: A4PreviewStageProps) {
  if (data.workspaceMode === 'single') {
    const singleFormNum = resolveSubmissionFormNumber(
      data.submissionFormMode,
      data.assignmentType,
    );
    return (
      <div className="space-y-8">
        <ScaledA4Sheet pageLabel="Page 1 — Assignment Cover & Topic Sheet">
          <A4PageOne data={data} />
        </ScaledA4Sheet>

        <ScaledA4Sheet pageLabel={`Page 2 — Assignment Submission Form - ${singleFormNum}`}>
          <A4PageTwo data={data} effectiveSignatureUrl={effectiveSignatureUrl} />
        </ScaledA4Sheet>
      </div>
    );
  }

  const subjects = data.batchSubjects;

  if (subjects.length === 0) {
    return (
      <div className="py-16 text-center text-sm text-stone-500">
        Add at least one subject in the Batch Subjects list to preview your A4 sheets.
      </div>
    );
  }

  const jumpToSubject = (id: string) => {
    document
      .getElementById(`preview-subject-${id}`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="space-y-8">
      {/* Batch Overview & Individual Subject Downloads */}
      <div className="bg-white rounded-xl border border-[#DFDBD2] p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <h3 className="text-sm font-semibold text-[#13294B]">
              Download Individual Subjects ({subjects.length}{' '}
              {subjects.length === 1 ? 'Subject' : 'Subjects'} ·{' '}
              <span className="tabular-nums">{subjects.length * 2}</span> A4 Pages)
            </h3>
            <p className="text-xs text-stone-500 mt-0.5">
              Download each subject as its own 2-page PDF or JPG pair, or jump straight to its preview.
            </p>
          </div>

          {onDownloadAllSubjectsSeparately && subjects.length > 1 && (
            <button
              type="button"
              onClick={onDownloadAllSubjectsSeparately}
              disabled={isExportBusy}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#13294B] text-white hover:bg-[#0F203C] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FolderDown className="w-3.5 h-3.5" />
              {separateProgressLabel || 'Download All Separately (PDFs)'}
            </button>
          )}
        </div>

        {/* Clean Subject Rows for 1st, 2nd, 3rd, 4th... Individual Downloads */}
        <div className="divide-y divide-[#EBE7DF] border border-[#DFDBD2] rounded-lg overflow-hidden bg-[#FAF9F6]">
          {subjects.map((subj, idx) => {
            const label =
              [subj.courseCode.trim(), subj.courseTitle.trim()]
                .filter(Boolean)
                .join(' — ') || `Subject ${idx + 1}`;
            const isThisExporting = activeExportSubjectId === subj.id;

            return (
              <div
                key={subj.id}
                className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5"
              >
                <button
                  type="button"
                  onClick={() => jumpToSubject(subj.id)}
                  className="flex items-baseline gap-2 min-w-0 flex-1 text-left hover:text-[#13294B] transition-colors cursor-pointer py-1"
                >
                  <span className="text-xs font-bold text-[#13294B] tabular-nums shrink-0">
                    {formatOrdinal(idx + 1)}
                  </span>
                  <span className="text-xs font-medium text-stone-800 truncate">
                    {label}
                  </span>
                </button>

                <div className="flex items-center gap-1.5 shrink-0">
                  {onDownloadSubjectPdf && (
                    <button
                      type="button"
                      onClick={() => onDownloadSubjectPdf(subj.id)}
                      disabled={isExportBusy}
                      className="min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md border border-[#13294B]/30 bg-white text-[#13294B] hover:bg-[#13294B] hover:text-white disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {isThisExporting ? 'Exporting…' : 'PDF'}
                    </button>
                  )}

                  {onDownloadSubjectJpg && (
                    <button
                      type="button"
                      onClick={() => onDownloadSubjectJpg(subj.id)}
                      disabled={isExportBusy}
                      className="min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-stone-300 bg-white text-stone-700 hover:bg-stone-100 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <FileImage className="w-3.5 h-3.5 text-[#13294B]" />
                      JPG
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Continuous Two-Page Sets for Every Subject */}
      {subjects.map((subject, idx) => {
        const resolved = resolveSubjectSheetData(data, subject);
        const subjectTitleLabel =
          [subject.courseCode.trim(), subject.courseTitle.trim()]
            .filter(Boolean)
            .join(' — ') || `Subject ${idx + 1}`;
        const isThisExporting = activeExportSubjectId === subject.id;

        return (
          <div
            key={subject.id}
            id={`preview-subject-${subject.id}`}
            className="space-y-7 pt-2 border-t first:border-t-0 first:pt-0 border-[#D5D0C5]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <div>
                <h3 className="text-sm font-bold text-[#13294B]">
                  {formatOrdinal(idx + 1)} Subject ({idx + 1} of {subjects.length}):{' '}
                  {subjectTitleLabel}
                </h3>
                <span className="text-xs text-stone-500 tabular-nums">
                  Pages {idx * 2 + 1}–{idx * 2 + 2}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {onDownloadSubjectPdf && (
                  <button
                    type="button"
                    onClick={() => onDownloadSubjectPdf(subject.id)}
                    disabled={isExportBusy}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#13294B]/30 bg-white text-[#13294B] hover:bg-[#13294B] hover:text-white disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {isThisExporting ? 'Exporting…' : 'Download PDF'}
                  </button>
                )}
                {onDownloadSubjectJpg && (
                  <button
                    type="button"
                    onClick={() => onDownloadSubjectJpg(subject.id)}
                    disabled={isExportBusy}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#DFDBD2] bg-white text-stone-700 hover:bg-stone-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <FileImage className="w-3.5 h-3.5 text-[#13294B]" />
                    Download JPG
                  </button>
                )}
              </div>
            </div>

            <ScaledA4Sheet
              pageLabel={`${formatOrdinal(idx + 1)} Subject · Page 1 — Assignment Cover & Topic Sheet`}
            >
              <A4PageOne data={resolved} />
            </ScaledA4Sheet>

            <ScaledA4Sheet
              pageLabel={`${formatOrdinal(idx + 1)} Subject · Page 2 — Assignment Submission Form - ${resolveSubmissionFormNumber(
                resolved.submissionFormMode,
                resolved.assignmentType,
              )}`}
            >
              <A4PageTwo
                data={resolved}
                effectiveSignatureUrl={effectiveSignatureUrl}
              />
            </ScaledA4Sheet>
          </div>
        );
      })}
    </div>
  );
}
