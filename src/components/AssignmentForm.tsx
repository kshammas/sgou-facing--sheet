import React, { useRef, useState } from 'react';
import { Contrast, Crop, RotateCcw, RotateCw, Trash2, Upload, X } from 'lucide-react';
import { CourseCatalogEntry } from '../data/courseCatalog';
import {
  ASSIGNMENT_FONT_PRESETS,
  ASSIGNMENT_TYPE_PRESETS,
  BatchSubjectItem,
  FacingSheetData,
  SignatureMode,
  SubmissionFormMode,
} from '../types/facingSheet';
import { readAndResizeImage, rotateImageDataUrl } from '../utils/imageProcessing';
import { BatchSubjectsSection } from './BatchSubjectsSection';
import { CourseAutocompleteInput } from './CourseAutocompleteInput';
import { SgouCrest } from './SgouCrest';
import { SignatureCanvas } from './SignatureCanvas';
import { SignatureCropModal } from './SignatureCropModal';

interface AssignmentFormProps {
  data: FacingSheetData;
  effectiveSignatureUrl: string | null;
  onUpdateField: <K extends keyof FacingSheetData>(
    key: K,
    value: FacingSheetData[K],
  ) => void;
  onApplyBaseOverrides: (overrides: Partial<FacingSheetData>) => void;
  onClearAll: () => void;
  onJumpToPreview?: () => void;
}

const inputBaseClass =
  'w-full min-h-[44px] rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-[#13294B] focus:outline-none focus:ring-2 focus:ring-[#13294B]/15 transition-colors';

const labelBaseClass = 'block text-xs font-semibold text-stone-700 mb-1.5';

export function AssignmentForm({
  data,
  effectiveSignatureUrl,
  onUpdateField,
  onApplyBaseOverrides,
  onClearAll,
  onJumpToPreview,
}: AssignmentFormProps) {
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const sigInputRef = useRef<HTMLInputElement | null>(null);

  const [showResetPrompt, setShowResetPrompt] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isCropModalOpen, setIsCropModalOpen] = useState(false);

  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);
    try {
      const resized = await readAndResizeImage(file, 420, 420, true);
      onUpdateField('logoDataUrl', resized);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to load logo image.');
    }
  };

  const handleSignatureUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);
    try {
      const resized = await readAndResizeImage(file, 760, 360, true);
      onUpdateField('rawSignatureDataUrl', resized);
      onUpdateField('signatureMode', 'upload');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to load signature image.');
    }
  };

  const handleSignatureModeChange = (mode: SignatureMode) => {
    onUpdateField('signatureMode', mode);
  };

  const handleRotateLogo = async (direction: 'left' | 'right') => {
    if (!data.logoDataUrl) return;
    setUploadError(null);
    try {
      const rotated = await rotateImageDataUrl(data.logoDataUrl, direction);
      onUpdateField('logoDataUrl', rotated);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to rotate logo image.');
    }
  };

  const handleRotateSignature = async (direction: 'left' | 'right') => {
    if (!data.rawSignatureDataUrl) return;
    setUploadError(null);
    try {
      const rotated = await rotateImageDataUrl(data.rawSignatureDataUrl, direction);
      onUpdateField('rawSignatureDataUrl', rotated);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to rotate signature image.');
    }
  };

  const handleSelectSingleCourse = (entry: CourseCatalogEntry) => {
    onApplyBaseOverrides({
      courseCode: entry.code,
      courseTitle: entry.title,
      semester: data.semester.trim() ? data.semester : entry.semester,
      programme: data.programme.trim() ? data.programme : 'BA Arabic',
    });
  };

  return (
    <form
      onSubmit={(e) => e.preventDefault()}
      className="bg-white rounded-xl border border-[#DFDBD2] divide-y divide-[#EBE7DF]"
    >
      {/* Form Header & Reset Controls */}
      <div className="p-5 sm:p-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-stone-900">
            Student & Assignment Details
          </h2>
          <p className="text-xs text-stone-500 mt-0.5">
            Supports English and Malayalam · Auto-saved locally
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowResetPrompt((prev) => !prev)}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-stone-700 bg-[#F7F5F0] hover:bg-[#EFECE6] border border-[#DFDBD2] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Clear All
        </button>
      </div>

      {showResetPrompt && (
        <div className="px-5 sm:px-6 py-3.5 bg-[#F7F5F0] flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-medium text-stone-700">
            Clear all saved form fields and subjects?
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClearAll();
                setShowResetPrompt(false);
              }}
              className="min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-md bg-white text-red-700 border border-red-200 hover:bg-red-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Clear All Fields
            </button>
            <button
              type="button"
              onClick={() => setShowResetPrompt(false)}
              className="min-h-[38px] px-2.5 py-1.5 text-xs font-medium text-stone-600 hover:text-stone-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {uploadError && (
        <div
          role="alert"
          className="px-5 sm:px-6 py-3 bg-red-50 text-red-800 text-xs flex items-center justify-between gap-2"
        >
          <span>{uploadError}</span>
          <button
            type="button"
            onClick={() => setUploadError(null)}
            className="p-1 hover:bg-red-100 rounded cursor-pointer"
            aria-label="Dismiss error"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Section 1: Candidate Details */}
      <section id="section-candidate" className="p-5 sm:p-6 space-y-4">
        <h3 className="text-sm font-semibold text-[#13294B]">
          01. Candidate Information
        </h3>

        <div>
          <label htmlFor="candidateName" className={labelBaseClass}>
            Name of the Candidate
          </label>
          <input
            id="candidateName"
            type="text"
            value={data.candidateName}
            onChange={(e) => onUpdateField('candidateName', e.target.value)}
            placeholder="Enter candidate name"
            className={inputBaseClass}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="enrollmentNumber" className={labelBaseClass}>
              Enrollment Number
            </label>
            <input
              id="enrollmentNumber"
              type="text"
              value={data.enrollmentNumber}
              onChange={(e) => onUpdateField('enrollmentNumber', e.target.value)}
              placeholder="Enter enrollment number"
              className={inputBaseClass}
            />
          </div>

          <div>
            <label htmlFor="mobileNumber" className={labelBaseClass}>
              Mobile Number
            </label>
            <input
              id="mobileNumber"
              type="tel"
              value={data.mobileNumber}
              onChange={(e) => onUpdateField('mobileNumber', e.target.value)}
              placeholder="Enter mobile number"
              className={inputBaseClass}
            />
          </div>
        </div>

        <div>
          <label htmlFor="learnerSupportCentre" className={labelBaseClass}>
            Name of the Learner Support Centre (LSC)
          </label>
          <input
            id="learnerSupportCentre"
            type="text"
            value={data.learnerSupportCentre}
            onChange={(e) => onUpdateField('learnerSupportCentre', e.target.value)}
            placeholder="Enter learner support centre name"
            className={inputBaseClass}
          />
        </div>
      </section>

      {/* Section 2: Programme & Course */}
      <section id="section-course" className="p-5 sm:p-6 space-y-4">
        <h3 className="text-sm font-semibold text-[#13294B]">
          {data.workspaceMode === 'batch'
            ? '02. Programme & Base Defaults'
            : '02. Programme & Course Details'}
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-1">
            <label htmlFor="programme" className={labelBaseClass}>
              Programme
            </label>
            <input
              id="programme"
              type="text"
              value={data.programme}
              onChange={(e) => onUpdateField('programme', e.target.value)}
              placeholder="Enter programme name"
              className={inputBaseClass}
            />
          </div>

          <div>
            <label htmlFor="semester" className={labelBaseClass}>
              {data.workspaceMode === 'batch' ? 'Default Semester' : 'Semester'}
            </label>
            <input
              id="semester"
              type="text"
              value={data.semester}
              onChange={(e) => onUpdateField('semester', e.target.value)}
              placeholder="Enter semester"
              className={inputBaseClass}
            />
          </div>

          <div>
            <label htmlFor="intake" className={labelBaseClass}>
              {data.workspaceMode === 'batch' ? 'Default Intake' : 'Intake'}
            </label>
            <input
              id="intake"
              type="text"
              value={data.intake}
              onChange={(e) => onUpdateField('intake', e.target.value)}
              placeholder="Enter intake"
              className={inputBaseClass}
            />
          </div>
        </div>

        {data.workspaceMode === 'single' ? (
          <div className="space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="courseCode" className={labelBaseClass}>
                  Course Code
                </label>
                <CourseAutocompleteInput
                  id="courseCode"
                  mode="code"
                  value={data.courseCode}
                  placeholder="Type code (auto-fills title)"
                  className={inputBaseClass}
                  onChangeValue={(val) => onUpdateField('courseCode', val)}
                  onSelectCourse={handleSelectSingleCourse}
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="courseTitle" className={labelBaseClass}>
                  Course Title / Subject Name
                </label>
                <CourseAutocompleteInput
                  id="courseTitle"
                  mode="title"
                  value={data.courseTitle}
                  placeholder="Type course name to auto-fill code"
                  className={inputBaseClass}
                  onChangeValue={(val) => onUpdateField('courseTitle', val)}
                  onSelectCourse={handleSelectSingleCourse}
                />
              </div>
            </div>
            <p className="text-[11px] text-stone-500">
              Start typing a course name or code (BA Arabic Semesters 1–6) to auto-fill the paired Course Code & Title.
            </p>
          </div>
        ) : (
          <div>
            <label htmlFor="batchDefaultDate" className={labelBaseClass}>
              Default Submission Date
            </label>
            <input
              id="batchDefaultDate"
              type="date"
              value={data.submissionDate}
              onChange={(e) => onUpdateField('submissionDate', e.target.value)}
              className={`${inputBaseClass} sm:max-w-[240px]`}
            />
          </div>
        )}
      </section>

      {/* Section 3: Single Assignment OR Batch Subjects List */}
      {data.workspaceMode === 'batch' ? (
        <BatchSubjectsSection
          data={data}
          onUpdateSubjects={(subjects: BatchSubjectItem[]) =>
            onUpdateField('batchSubjects', subjects)
          }
          onApplyBaseOverrides={onApplyBaseOverrides}
        />
      ) : null}

      <section id="section-assignment" className="p-5 sm:p-6 space-y-4">
        {data.workspaceMode === 'single' ? (
          <>
            <h3 className="text-sm font-semibold text-[#13294B]">
              03. Assignment Topic & Submission Date
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="assignmentType" className={labelBaseClass}>
                  Assignment Type
                </label>
                <input
                  id="assignmentType"
                  type="text"
                  value={data.assignmentType}
                  onChange={(e) => onUpdateField('assignmentType', e.target.value)}
                  placeholder="e.g., Analytical or Descriptive"
                  className={inputBaseClass}
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {ASSIGNMENT_TYPE_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => onUpdateField('assignmentType', preset)}
                      className={`min-h-[32px] px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        data.assignmentType.trim().toLowerCase() === preset.toLowerCase()
                          ? 'bg-[#13294B] text-white border-[#13294B]'
                          : 'bg-[#F7F5F0] text-stone-700 border-[#DFDBD2] hover:bg-[#EFECE6]'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="submissionDate" className={labelBaseClass}>
                  Submission Date
                </label>
                <input
                  id="submissionDate"
                  type="date"
                  value={data.submissionDate}
                  onChange={(e) => onUpdateField('submissionDate', e.target.value)}
                  className={inputBaseClass}
                />
              </div>
            </div>

            <div>
              <label htmlFor="assignmentQuestion" className={labelBaseClass}>
                Assignment Topic / Question (English / മലയാളം)
              </label>
              <textarea
                id="assignmentQuestion"
                rows={4}
                value={data.assignmentQuestion}
                onChange={(e) => onUpdateField('assignmentQuestion', e.target.value)}
                placeholder="Paste or type the assignment topic / question here..."
                className={`${inputBaseClass} resize-y min-h-[116px] leading-relaxed`}
              />
            </div>
          </>
        ) : (
          <h3 className="text-sm font-semibold text-[#13294B]">
            03B. Shared Page 1 & Page 2 Options
          </h3>
        )}

        {/* Page 2 Submission Form Selector */}
        <div className="p-3.5 rounded-lg bg-[#F7F5F0] border border-[#DFDBD2] space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-stone-800">
              Page 2 Submission Form
            </span>
            <span className="text-[11px] text-stone-500">
              Auto maps Descriptive to Form - I and Analytical to Form - II
            </span>
          </div>
          <div
            className="grid grid-cols-3 gap-1.5"
            role="radiogroup"
            aria-label="Page 2 submission form mode"
          >
            {(
              [
                { value: 'auto', label: 'Auto (By Type)' },
                { value: 'I', label: 'Form - I' },
                { value: 'II', label: 'Form - II' },
              ] as { value: SubmissionFormMode; label: string }[]
            ).map((opt) => {
              const isSelected = data.submissionFormMode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => onUpdateField('submissionFormMode', opt.value)}
                  className={`min-h-[38px] px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-[#13294B] text-white border-[#13294B]'
                      : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-50'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Page 1 Heading & Question Typography */}
        <div className="p-3.5 rounded-lg bg-[#F7F5F0] border border-[#DFDBD2] space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-stone-800">
                Page 1 Assignment Font
              </span>
              <span className="text-[11px] text-stone-500">
                Applies to Page 1 heading & question
              </span>
            </div>

            <div
              className="grid grid-cols-1 sm:grid-cols-2 gap-2"
              role="radiogroup"
              aria-label="Page 1 assignment font style"
            >
              {ASSIGNMENT_FONT_PRESETS.map((preset) => {
                const isSelected = data.assignmentFont === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => onUpdateField('assignmentFont', preset.id)}
                    className={`min-h-[48px] text-left px-3 py-2 rounded-lg border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#13294B] text-white border-[#13294B]'
                        : 'bg-white text-stone-800 border-stone-300 hover:bg-stone-50'
                    }`}
                  >
                    <div
                      className="text-xs font-semibold leading-snug"
                      style={{ fontFamily: preset.headingFontFamily }}
                    >
                      {preset.label}
                    </div>
                    <div
                      className={`text-[11px] mt-0.5 ${
                        isSelected ? 'text-stone-200' : 'text-stone-500'
                      }`}
                    >
                      {preset.description}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-[#DFDBD2]">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="questionFontSize"
                className="text-xs font-semibold text-stone-800"
              >
                Question Font Size
              </label>
              <span className="text-xs font-mono tabular-nums font-semibold text-[#13294B]">
                {data.questionFontSize} px
              </span>
            </div>

            <input
              id="questionFontSize"
              type="range"
              min={14}
              max={26}
              step={1}
              value={data.questionFontSize}
              onChange={(e) =>
                onUpdateField('questionFontSize', Number(e.target.value))
              }
              className="w-full accent-[#13294B] cursor-pointer"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {[
                  { label: 'Small (16px)', value: 16 },
                  { label: 'Default (19px)', value: 19 },
                  { label: 'Large (22px)', value: 22 },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onUpdateField('questionFontSize', opt.value)}
                    className={`min-h-[30px] px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      data.questionFontSize === opt.value
                        ? 'bg-[#13294B] text-white border-[#13294B]'
                        : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: SGOU Emblem & Candidate Signature */}
      <section id="section-signature" className="p-5 sm:p-6 space-y-6">
        <h3 className="text-sm font-semibold text-[#13294B]">
          04. University Emblem & Signature
        </h3>

        {/* Optional SGOU Logo Override */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className={labelBaseClass}>
              SGOU Sree Narayana Guru Logo (Included by default)
            </span>
            <span className="text-[11px] text-stone-500">
              Printed on every submission form
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <div className="w-16 h-16 rounded-lg border border-stone-200 bg-white flex items-center justify-center p-1.5 shrink-0 overflow-hidden">
              {data.logoDataUrl ? (
                <img
                  src={data.logoDataUrl}
                  alt="Custom Uploaded SGOU Logo"
                  className="max-w-full max-h-full object-contain"
                />
              ) : (
                <SgouCrest className="w-13 h-13" />
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                onChange={handleLogoChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-stone-300 bg-white text-stone-800 hover:bg-stone-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                {data.logoDataUrl ? 'Replace Custom Logo' : 'Upload Custom Logo (Optional)'}
              </button>

              {data.logoDataUrl && (
                <>
                  <button
                    type="button"
                    onClick={() => handleRotateLogo('left')}
                    title="Rotate logo 90° left"
                    className="min-h-[42px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-stone-300 bg-white text-stone-700 hover:bg-stone-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Rotate Left
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRotateLogo('right')}
                    title="Rotate logo 90° right"
                    className="min-h-[42px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-stone-300 bg-white text-stone-700 hover:bg-stone-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    Rotate Right
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateField('logoDataUrl', null)}
                    className="min-h-[42px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-stone-200 text-stone-600 hover:text-stone-900 hover:bg-stone-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Use Default SGOU Logo
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Signature Upload or Draw */}
        <div className="space-y-3 pt-2 border-t border-[#EBE7DF]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-stone-700">
              Candidate Signature
            </span>

            <div
              className="inline-flex p-1 rounded-lg bg-[#F7F5F0] border border-[#DFDBD2]"
              role="tablist"
              aria-label="Signature input mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected={data.signatureMode === 'upload'}
                onClick={() => handleSignatureModeChange('upload')}
                className={`min-h-[34px] px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  data.signatureMode === 'upload'
                    ? 'bg-white text-[#13294B] shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                Upload Image
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={data.signatureMode === 'draw'}
                onClick={() => handleSignatureModeChange('draw')}
                className={`min-h-[34px] px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  data.signatureMode === 'draw'
                    ? 'bg-white text-[#13294B] shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                Draw Signature
              </button>
            </div>
          </div>

          {data.signatureMode === 'upload' ? (
            <div className="space-y-3.5">
              <input
                ref={sigInputRef}
                type="file"
                accept="image/*"
                onChange={handleSignatureUpload}
                className="hidden"
              />

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => sigInputRef.current?.click()}
                  className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-stone-300 bg-white text-stone-800 hover:bg-stone-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {data.rawSignatureDataUrl ? 'Change Signature Photo' : 'Upload Signature Photo'}
                </button>

                {data.rawSignatureDataUrl && (
                  <button
                    type="button"
                    onClick={() => onUpdateField('rawSignatureDataUrl', null)}
                    className="min-h-[42px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-stone-200 text-red-700 hover:bg-red-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                )}
              </div>

              {!data.rawSignatureDataUrl && (
                <div className="p-3 rounded-lg bg-[#F7F5F0] border border-[#DFDBD2] flex items-center justify-between gap-3">
                  <div className="text-xs text-stone-600">
                    Upload a photo of your signature to rotate it or remove the paper background automatically.
                  </div>
                  <button
                    type="button"
                    aria-pressed={data.removeLightBg}
                    onClick={() => onUpdateField('removeLightBg', !data.removeLightBg)}
                    className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      data.removeLightBg
                        ? 'bg-[#13294B] text-white border-[#13294B]'
                        : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-50'
                    }`}
                  >
                    <Contrast className="w-3.5 h-3.5" />
                    {data.removeLightBg ? 'Remove BG: On' : 'Remove BG: Off'}
                  </button>
                </div>
              )}

              {data.rawSignatureDataUrl && (
                <div className="space-y-3.5 p-3.5 rounded-lg bg-[#F7F5F0] border border-[#DFDBD2]">
                  {/* Transparency Checkerboard Preview */}
                  <div
                    className="h-28 rounded-md border border-stone-300 flex items-center justify-center p-2 overflow-hidden"
                    style={{
                      backgroundImage:
                        'linear-gradient(45deg, #e5e7eb 25%, transparent 25%), linear-gradient(-45deg, #e5e7eb 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e5e7eb 75%), linear-gradient(-45deg, transparent 75%, #e5e7eb 75%)',
                      backgroundSize: '16px 16px',
                      backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0',
                      backgroundColor: '#ffffff',
                    }}
                  >
                    {effectiveSignatureUrl && (
                      <img
                        src={effectiveSignatureUrl}
                        alt="Processed signature preview"
                        className="max-h-24 max-w-full object-contain"
                      />
                    )}
                  </div>

                  {/* Image Edit Toolbar: Remove Background + Crop & Resize + Rotate */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      aria-pressed={data.removeLightBg}
                      onClick={() => onUpdateField('removeLightBg', !data.removeLightBg)}
                      className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        data.removeLightBg
                          ? 'bg-[#13294B] text-white border-[#13294B]'
                          : 'bg-white text-stone-800 border-stone-300 hover:bg-stone-50'
                      }`}
                    >
                      <Contrast className="w-3.5 h-3.5" />
                      {data.removeLightBg ? 'Background Removed' : 'Remove Background'}
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsCropModalOpen(true)}
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-[#13294B] bg-white text-[#13294B] hover:bg-[#13294B] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Crop className="w-3.5 h-3.5" />
                      Crop & Resize
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRotateSignature('left')}
                      title="Rotate signature 90° left"
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-stone-300 bg-white text-stone-800 hover:bg-stone-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Rotate Left
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRotateSignature('right')}
                      title="Rotate signature 90° right"
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-stone-300 bg-white text-stone-800 hover:bg-stone-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      Rotate Right
                    </button>
                  </div>

                  {data.removeLightBg && (
                    <div className="space-y-1.5 pt-1 border-t border-[#DFDBD2]">
                      <div className="flex items-center justify-between text-xs text-stone-600">
                        <span>Background Sensitivity Threshold</span>
                        <span className="font-mono tabular-nums font-medium text-stone-900">
                          {data.bgThreshold} / 255
                        </span>
                      </div>
                      <input
                        type="range"
                        min={110}
                        max={250}
                        step={1}
                        value={data.bgThreshold}
                        onChange={(e) =>
                          onUpdateField('bgThreshold', Number(e.target.value))
                        }
                        aria-label="Background removal brightness threshold"
                        className="w-full accent-[#13294B] cursor-pointer"
                      />
                      <p className="text-[11px] text-stone-500">
                        Lower values strip darker paper shadows; higher values preserve faint pen strokes.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <SignatureCanvas
              existingDataUrl={data.drawnSignatureDataUrl}
              onChange={(url) => onUpdateField('drawnSignatureDataUrl', url)}
              onOpenCropModal={() => setIsCropModalOpen(true)}
            />
          )}

          {/* Inline Sheet Display Size Control (when any signature exists) */}
          {(data.signatureMode === 'upload'
            ? data.rawSignatureDataUrl
            : data.drawnSignatureDataUrl) && (
            <div className="p-3 rounded-lg bg-[#F7F5F0] border border-[#DFDBD2] space-y-1.5">
              <div className="flex items-center justify-between text-xs text-stone-700">
                <span className="font-medium">Signature Size on A4 Sheet</span>
                <span className="font-mono tabular-nums font-semibold text-[#13294B]">
                  {data.signatureScale}%
                </span>
              </div>
              <input
                type="range"
                min={50}
                max={150}
                step={5}
                value={data.signatureScale}
                onChange={(e) =>
                  onUpdateField('signatureScale', Number(e.target.value))
                }
                aria-label="Signature size on A4 sheet"
                className="w-full accent-[#13294B] cursor-pointer"
              />
            </div>
          )}

          <SignatureCropModal
            isOpen={isCropModalOpen}
            sourceDataUrl={
              data.signatureMode === 'upload'
                ? data.rawSignatureDataUrl
                : data.drawnSignatureDataUrl
            }
            initialScale={data.signatureScale}
            removeLightBg={
              data.signatureMode === 'upload' ? data.removeLightBg : false
            }
            bgThreshold={data.bgThreshold}
            onClose={() => setIsCropModalOpen(false)}
            onApply={(croppedUrl, newScale) => {
              if (data.signatureMode === 'upload') {
                onUpdateField('rawSignatureDataUrl', croppedUrl);
              } else {
                onUpdateField('drawnSignatureDataUrl', croppedUrl);
              }
              onUpdateField('signatureScale', newScale);
            }}
          />
        </div>

        {/* Mobile Quick Jump to Preview */}
        {onJumpToPreview && (
          <div className="pt-2 lg:hidden">
            <button
              type="button"
              onClick={onJumpToPreview}
              className="w-full min-h-[46px] rounded-lg bg-[#13294B] text-white text-sm font-semibold hover:bg-[#0F203C] transition-colors cursor-pointer"
            >
              View A4 Preview & Export
            </button>
          </div>
        )}
      </section>
    </form>
  );
}
