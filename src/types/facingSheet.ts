export type SignatureMode = 'upload' | 'draw';
export type WorkspaceMode = 'single' | 'batch';
export type SubmissionFormMode = 'auto' | 'I' | 'II';

export interface BatchSubjectItem {
  id: string;
  courseCode: string;
  courseTitle: string;
  assignmentType: string;
  assignmentQuestion: string;
  semester?: string;
  intake?: string;
  submissionDate?: string;
}

export type AssignmentFontId =
  | 'classic-serif'
  | 'editorial-serif'
  | 'display-serif'
  | 'modern-sans'
  | 'bilingual-sans';

export interface AssignmentFontPreset {
  id: AssignmentFontId;
  label: string;
  description: string;
  headingFontFamily: string;
  bodyFontFamily: string;
}

export const ASSIGNMENT_FONT_PRESETS: AssignmentFontPreset[] = [
  {
    id: 'classic-serif',
    label: 'Classic Academic Serif',
    description: 'Source Serif 4 · Noto Serif Malayalam',
    headingFontFamily: "'Source Serif 4', 'Noto Serif Malayalam', Georgia, serif",
    bodyFontFamily: "'Source Serif 4', 'Noto Serif Malayalam', Georgia, serif",
  },
  {
    id: 'editorial-serif',
    label: 'Editorial Book Serif',
    description: 'Lora · Noto Serif Malayalam',
    headingFontFamily: "'Lora', 'Noto Serif Malayalam', Georgia, serif",
    bodyFontFamily: "'Lora', 'Noto Serif Malayalam', Georgia, serif",
  },
  {
    id: 'display-serif',
    label: 'Classic Display Serif',
    description: 'Playfair Display · Source Serif',
    headingFontFamily: "'Playfair Display', 'Noto Serif Malayalam', Georgia, serif",
    bodyFontFamily: "'Source Serif 4', 'Noto Serif Malayalam', Georgia, serif",
  },
  {
    id: 'modern-sans',
    label: 'Clean Modern Sans',
    description: 'Plus Jakarta · Noto Sans Malayalam',
    headingFontFamily: "'Plus Jakarta Sans', 'Noto Sans Malayalam', Arial, sans-serif",
    bodyFontFamily: "'Plus Jakarta Sans', 'Noto Sans Malayalam', Arial, sans-serif",
  },
  {
    id: 'bilingual-sans',
    label: 'Balanced Bilingual Sans',
    description: 'Manrope · Noto Sans Malayalam',
    headingFontFamily: "'Manrope', 'Noto Sans Malayalam', Arial, sans-serif",
    bodyFontFamily: "'Manrope', 'Noto Sans Malayalam', Arial, sans-serif",
  },
];

export function getAssignmentFontPreset(id: AssignmentFontId): AssignmentFontPreset {
  return (
    ASSIGNMENT_FONT_PRESETS.find((preset) => preset.id === id) ||
    ASSIGNMENT_FONT_PRESETS[0]
  );
}

export interface FacingSheetData {
  candidateName: string;
  enrollmentNumber: string;
  programme: string;
  semester: string;
  intake: string;
  courseCode: string;
  courseTitle: string;
  learnerSupportCentre: string;
  mobileNumber: string;
  assignmentType: string;
  assignmentQuestion: string;
  submissionDate: string; // ISO YYYY-MM-DD
  submissionFormMode: SubmissionFormMode;
  logoDataUrl: string | null;
  signatureMode: SignatureMode;
  rawSignatureDataUrl: string | null;
  drawnSignatureDataUrl: string | null;
  removeLightBg: boolean;
  bgThreshold: number; // 110 - 250
  signatureScale: number; // 50 - 150 (%)
  assignmentFont: AssignmentFontId;
  questionFontSize: number; // 14 - 26 (px)
  workspaceMode: WorkspaceMode;
  batchSubjects: BatchSubjectItem[];
}

export function createBatchSubject(
  partial?: Partial<BatchSubjectItem>,
): BatchSubjectItem {
  const uid =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `subj_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  return {
    id: partial?.id || uid,
    courseCode: partial?.courseCode ?? '',
    courseTitle: partial?.courseTitle ?? '',
    assignmentType: partial?.assignmentType ?? '',
    assignmentQuestion: partial?.assignmentQuestion ?? '',
    semester: partial?.semester ?? '',
    intake: partial?.intake ?? '',
    submissionDate: partial?.submissionDate ?? '',
  };
}

export function resolveSubjectSheetData(
  base: FacingSheetData,
  subject: BatchSubjectItem,
): FacingSheetData {
  return {
    ...base,
    courseCode: subject.courseCode,
    courseTitle: subject.courseTitle,
    assignmentType: subject.assignmentType,
    assignmentQuestion: subject.assignmentQuestion,
    semester: subject.semester?.trim() ? subject.semester : base.semester,
    intake: subject.intake?.trim() ? subject.intake : base.intake,
    submissionDate: subject.submissionDate?.trim()
      ? subject.submissionDate
      : base.submissionDate,
  };
}

export interface EvaluationCriterion {
  slNo: number;
  label: string;
  maxMarks: number;
}

export const FORM_I_CRITERIA: EvaluationCriterion[] = [
  { slNo: 1, label: 'Introduction', maxMarks: 2 },
  {
    slNo: 2,
    label: 'Explanation of the theory or idea',
    maxMarks: 6,
  },
  {
    slNo: 3,
    label: 'Overall clarity, style, structure and organization',
    maxMarks: 3,
  },
  { slNo: 4, label: 'Clear Conclusion', maxMarks: 2 },
  { slNo: 5, label: 'Bibliography or Reference', maxMarks: 2 },
];

export const FORM_II_CRITERIA: EvaluationCriterion[] = [
  { slNo: 1, label: 'Introduction', maxMarks: 2 },
  {
    slNo: 2,
    label: 'Critical Inquiry, Formulation of Ideas and Analysis / illustrations',
    maxMarks: 6,
  },
  {
    slNo: 3,
    label: 'Overall clarity, style, structure and organization',
    maxMarks: 3,
  },
  { slNo: 4, label: 'Clear Conclusion', maxMarks: 2 },
  { slNo: 5, label: 'Foot notes/ Bibliography or Reference', maxMarks: 2 },
];

export const EVALUATION_CRITERIA = FORM_II_CRITERIA;

export function resolveSubmissionFormNumber(
  mode: SubmissionFormMode | undefined,
  assignmentType: string,
): 'I' | 'II' {
  if (mode === 'I' || mode === 'II') return mode;
  return assignmentType.trim().toLowerCase().includes('descriptive') ? 'I' : 'II';
}

export const TOTAL_MAX_MARKS = 15;

export const ASSIGNMENT_TYPE_PRESETS = [
  'Analytical',
  'Descriptive',
  'Critical Essay',
  'Case Study',
] as const;

export function getTodayISODate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createEmptyData(): FacingSheetData {
  return {
    candidateName: '',
    enrollmentNumber: '',
    programme: '',
    semester: '',
    intake: '',
    courseCode: '',
    courseTitle: '',
    learnerSupportCentre: '',
    mobileNumber: '',
    assignmentType: '',
    assignmentQuestion: '',
    submissionDate: getTodayISODate(),
    submissionFormMode: 'auto',
    logoDataUrl: null,
    signatureMode: 'upload',
    rawSignatureDataUrl: null,
    drawnSignatureDataUrl: null,
    removeLightBg: true,
    bgThreshold: 210,
    signatureScale: 100,
    assignmentFont: 'classic-serif',
    questionFontSize: 19,
    workspaceMode: 'single',
    batchSubjects: [createBatchSubject()],
  };
}
