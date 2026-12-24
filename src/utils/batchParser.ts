import {
  findCourseByCode,
  findCourseByTitle,
} from '../data/courseCatalog';
import {
  BatchSubjectItem,
  FacingSheetData,
  createBatchSubject,
} from '../types/facingSheet';

export interface ParsedBatchResult {
  baseOverrides: Partial<FacingSheetData>;
  subjects: BatchSubjectItem[];
}

function isPlaceholderBracket(val: string): boolean {
  const trimmed = val.trim();
  return /^\[.*\]$/.test(trimmed);
}

function normalizeDateString(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || isPlaceholderBracket(trimmed)) return null;

  // Already YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const dmy = trimmed.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/);
  if (dmy) {
    const day = dmy[1].padStart(2, '0');
    const month = dmy[2].padStart(2, '0');
    const year = dmy[3];
    return `${year}-${month}-${day}`;
  }

  return null;
}

function normalizeAssignmentType(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed || isPlaceholderBracket(trimmed)) return 'Descriptive';
  if (/^descriptive$/i.test(trimmed)) return 'Descriptive';
  if (/^analytical$/i.test(trimmed)) return 'Analytical';
  return trimmed;
}

/**
 * Parses bulk pasted SGOU batch text supporting:
 * - Optional Base Details (`Student / Candidate Name:`, `Enrolment Number:`, `Mobile Number:`, `Programme:`, `Semester:`, `Intake:`, `Learner Support Centre:`, `Date:`)
 * - Pipe-delimited subject lines (`1. Course Code: B21JL01AN | Title: ... | Type: DESCRIPTIVE | Question: ...`)
 * - Multi-line questions continuing until the next numbered subject entry.
 */
export function parseBatchInputText(rawText: string): ParsedBatchResult {
  const lines = rawText.split(/\r?\n/);
  const baseOverrides: Partial<FacingSheetData> = {};
  const subjects: BatchSubjectItem[] = [];

  let activeSubject: BatchSubjectItem | null = null;

  const commitActiveSubject = () => {
    if (!activeSubject) return;
    if (
      activeSubject.courseCode.trim() ||
      activeSubject.courseTitle.trim() ||
      activeSubject.assignmentQuestion.trim()
    ) {
      let enriched = { ...activeSubject };
      if (enriched.courseCode.trim().toUpperCase() === 'B21HL01SC') {
        enriched = { ...enriched, courseCode: 'B21UC01SC' };
      }
      if (!enriched.courseCode.trim() && enriched.courseTitle.trim()) {
        const matched = findCourseByTitle(enriched.courseTitle);
        if (matched) {
          enriched = {
            ...enriched,
            courseCode: matched.code,
            courseTitle: matched.title,
            semester: enriched.semester?.trim() ? enriched.semester : matched.semester,
          };
        }
      } else if (enriched.courseCode.trim() && !enriched.courseTitle.trim()) {
        const matched = findCourseByCode(enriched.courseCode);
        if (matched) {
          enriched = {
            ...enriched,
            courseCode: matched.code,
            courseTitle: matched.title,
            semester: enriched.semester?.trim() ? enriched.semester : matched.semester,
          };
        }
      }
      subjects.push(enriched);
    }
    activeSubject = null;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      if (activeSubject && activeSubject.assignmentQuestion) {
        activeSubject.assignmentQuestion += '\n';
      }
      continue;
    }

    // Ignore untouched template footer bracket line
    if (/^\[കൂടുതൽ സബ്ജക്റ്റുകൾ ഇവിടെ ചേർക്കുക\]$/i.test(line)) {
      continue;
    }

    // Strip leading bullet or numbering (`1.`, `2)`, `-`)
    const strippedLine = line.replace(/^(?:\d+[.)]|[-*•])\s*/, '').trim();

    // Check if line looks like a pipe-delimited subject entry
    const isPipeSubject =
      line.includes('|') &&
      /(?:course\s*code|code|title|subject|type|question)/i.test(strippedLine);

    if (isPipeSubject) {
      commitActiveSubject();
      const parts = strippedLine.split('|').map((p) => p.trim());
      const draft: Partial<BatchSubjectItem> = {
        assignmentType: 'Descriptive',
      };

      for (const part of parts) {
        const colonIdx = part.indexOf(':');
        if (colonIdx === -1) {
          if (!draft.courseTitle) {
            draft.courseTitle = part;
          } else if (!draft.assignmentQuestion) {
            draft.assignmentQuestion = part;
          }
          continue;
        }

        const key = part.slice(0, colonIdx).trim().toLowerCase();
        const val = part.slice(colonIdx + 1).trim();
        if (isPlaceholderBracket(val)) continue;

        if (key === 'course code' || key === 'code') {
          draft.courseCode = val;
        } else if (key === 'title' || key === 'course title' || key === 'subject') {
          draft.courseTitle = val;
        } else if (key === 'type' || key === 'assignment type') {
          draft.assignmentType = normalizeAssignmentType(val);
        } else if (key === 'question' || key === 'assignment question') {
          draft.assignmentQuestion = val;
        } else if (key === 'semester' || key === 'sem') {
          draft.semester = val;
        } else if (key === 'intake') {
          draft.intake = val;
        } else if (key === 'date' || key === 'submission date') {
          const norm = normalizeDateString(val);
          if (norm) draft.submissionDate = norm;
        }
      }

      activeSubject = createBatchSubject(draft);
      continue;
    }

    // Check if line is a base-detail key:value header (only when not inside a subject question, or explicitly labeled)
    const kvMatch = strippedLine.match(/^([^:]{2,42}):\s*(.+)$/);
    if (kvMatch) {
      const key = kvMatch[1].trim().toLowerCase();
      const val = kvMatch[2].trim();

      const matchedBaseKey =
        key === 'student / candidate name' ||
        key === 'name of the candidate' ||
        key === 'candidate name' ||
        key === 'student name' ||
        key === 'name' ||
        key === 'enrolment number' ||
        key === 'enrollment number' ||
        key === 'mobile number' ||
        key === 'mobile' ||
        key === 'programme' ||
        key === 'name of the programme' ||
        key === 'semester' ||
        key === 'intake' ||
        key === 'learner support centre' ||
        key === 'name of the learner support centre' ||
        key === 'lsc' ||
        key === 'date' ||
        key === 'submission date';

      if (matchedBaseKey) {
        if (!isPlaceholderBracket(val)) {
          if (
            key === 'student / candidate name' ||
            key === 'name of the candidate' ||
            key === 'candidate name' ||
            key === 'student name' ||
            key === 'name'
          ) {
            baseOverrides.candidateName = val;
          } else if (key === 'enrolment number' || key === 'enrollment number') {
            baseOverrides.enrollmentNumber = val;
          } else if (key === 'mobile number' || key === 'mobile') {
            baseOverrides.mobileNumber = val;
          } else if (key === 'programme' || key === 'name of the programme') {
            baseOverrides.programme = val;
          } else if (key === 'semester') {
            baseOverrides.semester = val;
          } else if (key === 'intake') {
            baseOverrides.intake = val;
          } else if (
            key === 'learner support centre' ||
            key === 'name of the learner support centre' ||
            key === 'lsc'
          ) {
            baseOverrides.learnerSupportCentre = val;
          } else if (key === 'date' || key === 'submission date') {
            const norm = normalizeDateString(val);
            if (norm) baseOverrides.submissionDate = norm;
          }
        }
        continue;
      }

      // Single-line Course Code: ... without pipes starts a multi-line subject block
      if (key === 'course code' || key === 'code') {
        commitActiveSubject();
        activeSubject = createBatchSubject({
          courseCode: isPlaceholderBracket(val) ? '' : val,
        });
        continue;
      }

      if (activeSubject) {
        if (key === 'title' || key === 'course title' || key === 'subject') {
          if (!isPlaceholderBracket(val)) activeSubject.courseTitle = val;
          continue;
        }
        if (key === 'type' || key === 'assignment type') {
          activeSubject.assignmentType = normalizeAssignmentType(val);
          continue;
        }
        if (key === 'question' || key === 'assignment question') {
          if (!isPlaceholderBracket(val)) activeSubject.assignmentQuestion = val;
          continue;
        }
      }
    }

    // Continuation line for an active subject's question
    if (activeSubject && !isPlaceholderBracket(line)) {
      activeSubject.assignmentQuestion = activeSubject.assignmentQuestion
        ? `${activeSubject.assignmentQuestion.trimEnd()}\n${line}`
        : line;
    }
  }

  commitActiveSubject();

  return {
    baseOverrides,
    subjects: subjects.map((s) => ({
      ...s,
      assignmentQuestion: s.assignmentQuestion.trim(),
    })),
  };
}
