import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  ClipboardPaste,
  Copy,
  Plus,
  Trash2,
} from 'lucide-react';
import { CourseCatalogEntry } from '../data/courseCatalog';
import {
  ASSIGNMENT_TYPE_PRESETS,
  BatchSubjectItem,
  FacingSheetData,
  createBatchSubject,
} from '../types/facingSheet';
import { parseBatchInputText } from '../utils/batchParser';
import { CourseAutocompleteInput } from './CourseAutocompleteInput';

interface BatchSubjectsSectionProps {
  data: FacingSheetData;
  onUpdateSubjects: (subjects: BatchSubjectItem[]) => void;
  onApplyBaseOverrides: (overrides: Partial<FacingSheetData>) => void;
}

const inputBaseClass =
  'w-full min-h-[42px] rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-[#13294B] focus:outline-none focus:ring-2 focus:ring-[#13294B]/15 transition-colors';

const labelBaseClass = 'block text-xs font-semibold text-stone-700 mb-1.5';

const BULK_PLACEHOLDER = `Student / Candidate Name: [Candidate Name]
Enrolment Number: [Enrolment Number]
Mobile Number: [Mobile Number]
Programme: [Programme]
Semester: [Semester]
Intake: [Intake]
Learner Support Centre: [Learner Support Centre]

1. Title: [Course Name] | Type: ANALYTICAL | Question: [Topic / Question]
2. Course Code: [Code] | Title: [Subject Title] | Type: DESCRIPTIVE | Question: [Topic / Question]`;

export function BatchSubjectsSection({
  data,
  onUpdateSubjects,
  onApplyBaseOverrides,
}: BatchSubjectsSectionProps) {
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});

  const parsedPreview = useMemo(() => {
    if (!bulkText.trim()) return null;
    return parseBatchInputText(bulkText);
  }, [bulkText]);

  const toggleCollapse = (id: string) => {
    setCollapsedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const updateSubject = (id: string, patch: Partial<BatchSubjectItem>) => {
    onUpdateSubjects(
      data.batchSubjects.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    );
  };

  const addSubject = () => {
    const next = createBatchSubject();
    onUpdateSubjects([...data.batchSubjects, next]);
  };

  const duplicateSubject = (index: number) => {
    const source = data.batchSubjects[index];
    if (!source) return;
    const copy = createBatchSubject({
      ...source,
      id: undefined,
    });
    const next = [...data.batchSubjects];
    next.splice(index + 1, 0, copy);
    onUpdateSubjects(next);
  };

  const removeSubject = (id: string) => {
    if (data.batchSubjects.length <= 1) {
      onUpdateSubjects([createBatchSubject()]);
      return;
    }
    onUpdateSubjects(data.batchSubjects.filter((s) => s.id !== id));
  };

  const moveSubject = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= data.batchSubjects.length) return;
    const next = [...data.batchSubjects];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    onUpdateSubjects(next);
  };

  const handleImport = (mode: 'replace' | 'append') => {
    if (!parsedPreview) return;
    const hasBase = Object.keys(parsedPreview.baseOverrides).length > 0;
    if (hasBase) {
      onApplyBaseOverrides(parsedPreview.baseOverrides);
    }

    if (parsedPreview.subjects.length === 0) {
      if (hasBase) {
        setPasteNotice('Updated base student details. Add subject lines with Course Code | Title | Type | Question to import subjects.');
      } else {
        setPasteNotice('No valid subject lines detected. Use: 1. Course Code: ... | Title: ... | Type: ... | Question: ...');
      }
      return;
    }

    if (mode === 'replace') {
      onUpdateSubjects(parsedPreview.subjects);
    } else {
      onUpdateSubjects([...data.batchSubjects, ...parsedPreview.subjects]);
    }

    setPasteNotice(
      `Imported ${parsedPreview.subjects.length} ${
        parsedPreview.subjects.length === 1 ? 'subject' : 'subjects'
      }${hasBase ? ' and updated base details' : ''}.`,
    );
    setBulkText('');
  };

  return (
    <section id="section-batch-subjects" className="p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[#13294B]">
            03. Subjects List ({data.batchSubjects.length}{' '}
            {data.batchSubjects.length === 1 ? 'Subject' : 'Subjects'})
          </h3>
          <p className="text-xs text-stone-500 mt-0.5">
            Each subject generates a complete 2-page A4 sheet set sequentially.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowPasteBox((v) => !v);
            setPasteNotice(null);
          }}
          className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            showPasteBox
              ? 'bg-[#13294B] text-white border-[#13294B]'
              : 'bg-[#F7F5F0] text-[#13294B] border-[#DFDBD2] hover:bg-[#EFECE6]'
          }`}
        >
          <ClipboardPaste className="w-3.5 h-3.5" />
          {showPasteBox ? 'Hide Bulk Paste' : 'Bulk Paste List'}
        </button>
      </div>

      {/* Bulk Text Paste Importer */}
      {showPasteBox && (
        <div className="p-4 rounded-xl bg-[#F7F5F0] border border-[#DFDBD2] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="bulkSubjectsPaste" className="text-xs font-semibold text-stone-800">
              Paste Subjects & Optional Base Details (English / മലയാളം)
            </label>
            {parsedPreview && (
              <span className="text-xs font-medium text-[#13294B] tabular-nums">
                Detected {parsedPreview.subjects.length}{' '}
                {parsedPreview.subjects.length === 1 ? 'subject' : 'subjects'}
              </span>
            )}
          </div>

          <textarea
            id="bulkSubjectsPaste"
            rows={7}
            value={bulkText}
            onChange={(e) => {
              setBulkText(e.target.value);
              setPasteNotice(null);
            }}
            placeholder={BULK_PLACEHOLDER}
            className="w-full rounded-lg border border-stone-300 bg-white p-3 text-xs text-stone-900 placeholder:text-stone-400 focus:border-[#13294B] focus:outline-none focus:ring-2 focus:ring-[#13294B]/15 leading-relaxed font-mono"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-stone-500">
              Format: <code className="font-mono">Course Code: ... | Title: ... | Type: ... | Question: ...</code>
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!parsedPreview}
                onClick={() => handleImport('append')}
                className="min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg border border-stone-300 bg-white text-stone-800 hover:bg-stone-50 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Append to List
              </button>
              <button
                type="button"
                disabled={!parsedPreview}
                onClick={() => handleImport('replace')}
                className="min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#13294B] text-white hover:bg-[#0F203C] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Replace Subject List
              </button>
            </div>
          </div>

          {pasteNotice && (
            <p className="text-xs font-medium text-[#13294B] bg-white border border-[#DFDBD2] rounded-md px-3 py-2">
              {pasteNotice}
            </p>
          )}
        </div>
      )}

      {/* Interactive Subject Cards */}
      <div className="space-y-3">
        {data.batchSubjects.map((subject, idx) => {
          const isCollapsed = Boolean(collapsedIds[subject.id]);
          const summaryTitle =
            [subject.courseCode.trim(), subject.courseTitle.trim()]
              .filter(Boolean)
              .join(' — ') || 'Untitled Subject';

          return (
            <div
              key={subject.id}
              className="rounded-xl border border-[#DFDBD2] bg-[#FAF9F6] overflow-hidden"
            >
              {/* Card Header */}
              <div className="px-3.5 py-2.5 bg-[#F2EFE9] border-b border-[#E5E1D8] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => toggleCollapse(subject.id)}
                  className="flex items-center gap-2 text-left min-w-0 flex-1 cursor-pointer py-1"
                >
                  {isCollapsed ? (
                    <ChevronDown className="w-4 h-4 text-stone-600 shrink-0" />
                  ) : (
                    <ChevronUp className="w-4 h-4 text-stone-600 shrink-0" />
                  )}
                  <span className="text-xs font-bold text-[#13294B] shrink-0 tabular-nums">
                    #{idx + 1}
                  </span>
                  <span className="text-xs font-semibold text-stone-800 truncate">
                    {summaryTitle}
                  </span>
                </button>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => moveSubject(idx, -1)}
                    disabled={idx === 0}
                    title="Move subject up"
                    aria-label="Move subject up"
                    className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded-md text-stone-600 hover:bg-white disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSubject(idx, 1)}
                    disabled={idx === data.batchSubjects.length - 1}
                    title="Move subject down"
                    aria-label="Move subject down"
                    className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded-md text-stone-600 hover:bg-white disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => duplicateSubject(idx)}
                    title="Duplicate subject"
                    aria-label="Duplicate subject"
                    className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded-md text-stone-600 hover:bg-white cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSubject(subject.id)}
                    title="Remove subject"
                    aria-label="Remove subject"
                    className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded-md text-red-700 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Card Body */}
              {!isCollapsed && (
                <div className="p-3.5 sm:p-4 space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label
                        htmlFor={`batch-code-${subject.id}`}
                        className={labelBaseClass}
                      >
                        Course Code
                      </label>
                      <CourseAutocompleteInput
                        id={`batch-code-${subject.id}`}
                        mode="code"
                        value={subject.courseCode}
                        placeholder="Type code"
                        className={inputBaseClass}
                        onChangeValue={(val) =>
                          updateSubject(subject.id, { courseCode: val })
                        }
                        onSelectCourse={(entry: CourseCatalogEntry) => {
                          updateSubject(subject.id, {
                            courseCode: entry.code,
                            courseTitle: entry.title,
                            semester:
                              subject.semester?.trim() || data.semester.trim()
                                ? subject.semester
                                : entry.semester,
                          });
                        }}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor={`batch-title-${subject.id}`}
                        className={labelBaseClass}
                      >
                        Course Title
                      </label>
                      <CourseAutocompleteInput
                        id={`batch-title-${subject.id}`}
                        mode="title"
                        value={subject.courseTitle}
                        placeholder="Type course name to auto-fill code"
                        className={inputBaseClass}
                        onChangeValue={(val) =>
                          updateSubject(subject.id, { courseTitle: val })
                        }
                        onSelectCourse={(entry: CourseCatalogEntry) => {
                          updateSubject(subject.id, {
                            courseCode: entry.code,
                            courseTitle: entry.title,
                            semester:
                              subject.semester?.trim() || data.semester.trim()
                                ? subject.semester
                                : entry.semester,
                          });
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor={`batch-type-${subject.id}`}
                      className={labelBaseClass}
                    >
                      Assignment Type
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        id={`batch-type-${subject.id}`}
                        type="text"
                        value={subject.assignmentType}
                        onChange={(e) =>
                          updateSubject(subject.id, { assignmentType: e.target.value })
                        }
                        placeholder="DESCRIPTIVE / ANALYTICAL"
                        className="flex-1 min-w-[140px] min-h-[40px] rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-[#13294B] focus:outline-none focus:ring-2 focus:ring-[#13294B]/15"
                      />
                      <div className="flex flex-wrap gap-1.5">
                        {ASSIGNMENT_TYPE_PRESETS.slice(0, 2).map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() =>
                              updateSubject(subject.id, { assignmentType: preset })
                            }
                            className={`min-h-[36px] px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              subject.assignmentType.trim().toLowerCase() ===
                              preset.toLowerCase()
                                ? 'bg-[#13294B] text-white border-[#13294B]'
                                : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-50'
                            }`}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor={`batch-question-${subject.id}`}
                      className={labelBaseClass}
                    >
                      Assignment Question (English / മലയാളം)
                    </label>
                    <textarea
                      id={`batch-question-${subject.id}`}
                      rows={3}
                      value={subject.assignmentQuestion}
                      onChange={(e) =>
                        updateSubject(subject.id, {
                          assignmentQuestion: e.target.value,
                        })
                      }
                      placeholder="Enter the assignment question for this subject..."
                      className={`${inputBaseClass} resize-y min-h-[88px] leading-relaxed`}
                    />
                  </div>

                  {/* Optional Per-Subject Overrides */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                    <div>
                      <label
                        htmlFor={`batch-sem-${subject.id}`}
                        className="block text-[11px] font-medium text-stone-600 mb-1"
                      >
                        Semester Override (Optional)
                      </label>
                      <input
                        id={`batch-sem-${subject.id}`}
                        type="text"
                        value={subject.semester || ''}
                        onChange={(e) =>
                          updateSubject(subject.id, { semester: e.target.value })
                        }
                        placeholder={`Default: ${data.semester || '—'}`}
                        className="w-full min-h-[38px] rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs text-stone-900 placeholder:text-stone-400 focus:border-[#13294B] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`batch-intake-${subject.id}`}
                        className="block text-[11px] font-medium text-stone-600 mb-1"
                      >
                        Intake Override (Optional)
                      </label>
                      <input
                        id={`batch-intake-${subject.id}`}
                        type="text"
                        value={subject.intake || ''}
                        onChange={(e) =>
                          updateSubject(subject.id, { intake: e.target.value })
                        }
                        placeholder={`Default: ${data.intake || '—'}`}
                        className="w-full min-h-[38px] rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs text-stone-900 placeholder:text-stone-400 focus:border-[#13294B] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`batch-date-${subject.id}`}
                        className="block text-[11px] font-medium text-stone-600 mb-1"
                      >
                        Date Override (Optional)
                      </label>
                      <input
                        id={`batch-date-${subject.id}`}
                        type="date"
                        value={subject.submissionDate || ''}
                        onChange={(e) =>
                          updateSubject(subject.id, {
                            submissionDate: e.target.value,
                          })
                        }
                        className="w-full min-h-[38px] rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs text-stone-900 focus:border-[#13294B] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={addSubject}
        className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg border border-dashed border-[#13294B]/40 bg-[#F7F5F0] hover:bg-[#EFECE6] text-xs font-semibold text-[#13294B] transition-colors cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        Add Another Subject
      </button>
    </section>
  );
}
