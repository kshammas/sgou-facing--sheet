import {
  ASSIGNMENT_FONT_PRESETS,
  AssignmentFontId,
  BatchSubjectItem,
  FacingSheetData,
  createBatchSubject,
  createEmptyData,
} from '../types/facingSheet';

const STORAGE_KEY = 'sgou_facing_sheet_v1';
const STORAGE_TEXT_FALLBACK_KEY = 'sgou_facing_sheet_text_v1';
const SIG_WIPE_FLAG_KEY = 'sgou_sig_cleared_v1';

export type SaveStorageResult = 'saved' | 'text-only' | 'error';

interface StoredRecord extends Partial<FacingSheetData> {
  _savedAt?: number;
}

const VALID_FONT_IDS = new Set<AssignmentFontId>(
  ASSIGNMENT_FONT_PRESETS.map((p) => p.id),
);

const LEGACY_SAMPLE_IDS = new Set(['sample_subj_1', 'sample_subj_2']);

function stripLegacySampleDefaults(
  parsed: Partial<FacingSheetData>,
  subjects: BatchSubjectItem[],
): { cleaned: Partial<FacingSheetData>; cleanedSubjects: BatchSubjectItem[] } {
  const isLegacyProfile =
    parsed.candidateName === 'Shammas K' &&
    parsed.enrollmentNumber === '25XBAR11660';

  const cleaned: Partial<FacingSheetData> = { ...parsed };
  if (isLegacyProfile) {
    cleaned.candidateName = '';
    cleaned.enrollmentNumber = '';
    if (cleaned.programme === 'BA Arabic') cleaned.programme = '';
    if (cleaned.semester === 'S2') cleaned.semester = '';
    if (cleaned.intake === 'VI') cleaned.intake = '';
    if (cleaned.courseCode === 'B21JL01AN') cleaned.courseCode = '';
    if (cleaned.courseTitle === 'Introduction to Mass Communication') cleaned.courseTitle = '';
    if (cleaned.learnerSupportCentre === 'JDT Islam College of Arts & Science, Kozhikode') {
      cleaned.learnerSupportCentre = '';
    }
    if (cleaned.mobileNumber === '9946089078') cleaned.mobileNumber = '';
    if (
      typeof cleaned.assignmentQuestion === 'string' &&
      cleaned.assignmentQuestion.startsWith(
        'Analyze the evolution of print and digital mass media in Kerala',
      )
    ) {
      cleaned.assignmentQuestion = '';
      if (cleaned.assignmentType === 'Analytical') cleaned.assignmentType = '';
    }
  }

  const migrateCourseCode = (code: unknown): string => {
    if (typeof code !== 'string') return '';
    return code.trim().toUpperCase() === 'B21HL01SC' ? 'B21UC01SC' : code;
  };

  if (cleaned.courseCode) {
    cleaned.courseCode = migrateCourseCode(cleaned.courseCode);
  }

  const cleanedSubjects = subjects
    .filter((s) => !LEGACY_SAMPLE_IDS.has(s.id))
    .map((s) => ({
      ...s,
      courseCode: migrateCourseCode(s.courseCode),
    }));

  return { cleaned, cleanedSubjects };
}

function readStoredRecord(key: string): StoredRecord | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as StoredRecord) : null;
  } catch {
    return null;
  }
}

export function loadSavedData(): { data: FacingSheetData; hasSavedRecord: boolean } {
  try {
    const fullRecord = readStoredRecord(STORAGE_KEY);
    const textRecord = readStoredRecord(STORAGE_TEXT_FALLBACK_KEY);

    if (!fullRecord && !textRecord) {
      return { data: createEmptyData(), hasSavedRecord: false };
    }

    const useTextOverride =
      Boolean(textRecord) &&
      (!fullRecord ||
        (typeof textRecord?._savedAt === 'number' &&
          textRecord._savedAt > (typeof fullRecord._savedAt === 'number' ? fullRecord._savedAt : 0)));

    const parsed: StoredRecord = useTextOverride
      ? {
          ...(fullRecord || {}),
          ...(textRecord || {}),
          logoDataUrl: fullRecord?.logoDataUrl ?? null,
          rawSignatureDataUrl: fullRecord?.rawSignatureDataUrl ?? null,
          drawnSignatureDataUrl: fullRecord?.drawnSignatureDataUrl ?? null,
        }
      : { ...(fullRecord || {}) };

    const defaults = createEmptyData();

    const parsedBatchSubjects: BatchSubjectItem[] = Array.isArray(parsed.batchSubjects)
      ? parsed.batchSubjects
          .filter((item): item is BatchSubjectItem => Boolean(item && typeof item === 'object'))
          .map((item) =>
            createBatchSubject({
              id: typeof item.id === 'string' && item.id ? item.id : undefined,
              courseCode: typeof item.courseCode === 'string' ? item.courseCode : '',
              courseTitle: typeof item.courseTitle === 'string' ? item.courseTitle : '',
              assignmentType:
                typeof item.assignmentType === 'string' ? item.assignmentType : '',
              assignmentQuestion:
                typeof item.assignmentQuestion === 'string' ? item.assignmentQuestion : '',
              semester: typeof item.semester === 'string' ? item.semester : '',
              intake: typeof item.intake === 'string' ? item.intake : '',
              submissionDate:
                typeof item.submissionDate === 'string' ? item.submissionDate : '',
            }),
          )
      : defaults.batchSubjects;

    const { cleaned, cleanedSubjects } = stripLegacySampleDefaults(
      parsed,
      parsedBatchSubjects,
    );

    let shouldClearExistingSignature = false;
    try {
      if (window.localStorage.getItem(SIG_WIPE_FLAG_KEY) !== '1') {
        shouldClearExistingSignature = true;
        window.localStorage.setItem(SIG_WIPE_FLAG_KEY, '1');
      }
    } catch {
      // Ignore storage access errors
    }

    const { _savedAt: _unusedSavedAt, ...cleanWithoutMeta } = cleaned as StoredRecord;

    return {
      data: {
        ...defaults,
        ...cleanWithoutMeta,
        submissionFormMode:
          cleaned.submissionFormMode === 'I' || cleaned.submissionFormMode === 'II'
            ? cleaned.submissionFormMode
            : 'auto',
        logoDataUrl:
          typeof cleaned.logoDataUrl === 'string' ? cleaned.logoDataUrl : null,
        rawSignatureDataUrl: shouldClearExistingSignature
          ? null
          : typeof cleaned.rawSignatureDataUrl === 'string'
            ? cleaned.rawSignatureDataUrl
            : null,
        drawnSignatureDataUrl: shouldClearExistingSignature
          ? null
          : typeof cleaned.drawnSignatureDataUrl === 'string'
            ? cleaned.drawnSignatureDataUrl
            : null,
        signatureMode: cleaned.signatureMode === 'draw' ? 'draw' : 'upload',
        removeLightBg:
          typeof cleaned.removeLightBg === 'boolean'
            ? cleaned.removeLightBg
            : defaults.removeLightBg,
        bgThreshold:
          typeof cleaned.bgThreshold === 'number' && !Number.isNaN(cleaned.bgThreshold)
            ? Math.min(250, Math.max(110, cleaned.bgThreshold))
            : defaults.bgThreshold,
        signatureScale:
          typeof cleaned.signatureScale === 'number' && !Number.isNaN(cleaned.signatureScale)
            ? Math.min(150, Math.max(50, cleaned.signatureScale))
            : defaults.signatureScale,
        // Ensure submissionDate stays valid if empty
        submissionDate:
          typeof cleaned.submissionDate === 'string' && cleaned.submissionDate.length > 0
            ? cleaned.submissionDate
            : defaults.submissionDate,
        assignmentFont:
          cleaned.assignmentFont && VALID_FONT_IDS.has(cleaned.assignmentFont)
            ? cleaned.assignmentFont
            : defaults.assignmentFont,
        questionFontSize:
          typeof cleaned.questionFontSize === 'number' &&
          !Number.isNaN(cleaned.questionFontSize)
            ? Math.min(26, Math.max(14, cleaned.questionFontSize))
            : defaults.questionFontSize,
        workspaceMode: cleaned.workspaceMode === 'batch' ? 'batch' : 'single',
        batchSubjects:
          cleanedSubjects.length > 0 ? cleanedSubjects : defaults.batchSubjects,
      },
      hasSavedRecord: true,
    };
  } catch {
    return { data: createEmptyData(), hasSavedRecord: false };
  }
}

export function saveFacingSheetData(data: FacingSheetData): SaveStorageResult {
  const now = Date.now();
  try {
    const fullPayload: StoredRecord = { ...data, _savedAt: now };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fullPayload));
    try {
      window.localStorage.removeItem(STORAGE_TEXT_FALLBACK_KEY);
    } catch {
      // Ignore cleanup errors
    }
    return 'saved';
  } catch {
    // Fallback: always preserve student name, course details, batch subjects, and settings
    try {
      const textOnlyPayload: StoredRecord = {
        ...data,
        logoDataUrl: null,
        rawSignatureDataUrl: null,
        drawnSignatureDataUrl: null,
        _savedAt: now,
      };
      window.localStorage.setItem(
        STORAGE_TEXT_FALLBACK_KEY,
        JSON.stringify(textOnlyPayload),
      );
      return 'text-only';
    } catch {
      return 'error';
    }
  }
}

export function clearFacingSheetStorage(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem(STORAGE_TEXT_FALLBACK_KEY);
  } catch {
    // Ignore storage access errors in restricted contexts
  }
}

export function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const [year, month, day] = parts;
  if (!year || !month || !day) return isoDate;
  return `${day}/${month}/${year}`;
}
