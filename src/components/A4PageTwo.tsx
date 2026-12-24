import {
  FORM_I_CRITERIA,
  FORM_II_CRITERIA,
  FacingSheetData,
  TOTAL_MAX_MARKS,
  resolveSubmissionFormNumber,
} from '../types/facingSheet';
import { formatDisplayDate } from '../utils/storage';
import { SgouCrest } from './SgouCrest';

interface A4PageTwoProps {
  data: FacingSheetData;
  effectiveSignatureUrl: string | null;
  isPrint?: boolean;
  pageBreakAfter?: boolean;
}

export function A4PageTwo({
  data,
  effectiveSignatureUrl,
  isPrint = false,
  pageBreakAfter = false,
}: A4PageTwoProps) {
  const formattedDate = formatDisplayDate(data.submissionDate);
  const formNumber = resolveSubmissionFormNumber(
    data.submissionFormMode,
    data.assignmentType,
  );
  const criteria = formNumber === 'I' ? FORM_I_CRITERIA : FORM_II_CRITERIA;

  const candidateRows = [
    { label: 'Name of the Candidate', value: data.candidateName },
    { label: 'Enrollment Number', value: data.enrollmentNumber },
    { label: 'Name of the Programme', value: data.programme },
    { label: 'Semester', value: data.semester },
    { label: 'Course Code', value: data.courseCode },
    { label: 'Course Title', value: data.courseTitle },
    {
      label: 'Name of the Learner Support Centre',
      value: data.learnerSupportCentre,
    },
  ];

  return (
    <div
      className={`font-doc-serif bg-[#ffffff] text-[#111111] relative select-text box-border ${
        isPrint
          ? `print-a4-page${pageBreakAfter ? ' print-a4-page-break' : ''}`
          : ''
      }`}
      style={{
        width: '794px',
        height: '1123px',
        padding: '34px 36px',
        backgroundColor: '#ffffff',
        color: '#111111',
      }}
    >
      {/* Official Submission Form Rectangular Frame */}
      <div
        className="w-full h-full flex flex-col justify-between box-border"
        style={{
          border: '1px solid #1f2937',
          padding: '28px 36px 26px 36px',
        }}
      >
        {/* Top & Middle Content */}
        <div>
          {/* University Header */}
          <div className="flex items-center gap-3.5 pb-3">
            <div
              className="shrink-0 flex items-center justify-center"
              style={{ width: '72px', height: '72px' }}
            >
              {data.logoDataUrl ? (
                <img
                  src={data.logoDataUrl}
                  alt="Sreenarayanaguru Open University Logo"
                  className="max-w-full max-h-full object-contain"
                />
              ) : (
                <SgouCrest className="w-[72px] h-[72px]" />
              )}
            </div>

            <div className="flex-1 text-center pr-4">
              <h1
                className="font-doc-sans font-bold uppercase tracking-[0.02em]"
                style={{
                  fontSize: '20.5px',
                  lineHeight: 1.2,
                  color: '#1e3a8a',
                }}
              >
                SREENARAYANAGURU OPEN UNIVERSITY
              </h1>
              <p
                className="mt-1 font-normal"
                style={{
                  fontSize: '12.5px',
                  lineHeight: 1.35,
                  color: '#1f2937',
                }}
              >
                The State University for Education, Training and Research in Blended Format, Kerala
              </p>
            </div>
          </div>

          {/* Form Title */}
          <div className="text-center mt-2 mb-5">
            <h2
              className="font-bold uppercase tracking-[0.03em]"
              style={{ fontSize: '15.5px', color: '#111111' }}
            >
              ASSIGNMENT SUBMISSION FORM - {formNumber}
            </h2>
            <p
              className="mt-0.5 italic"
              style={{ fontSize: '12px', color: '#1f2937' }}
            >
              (To be submitted by Learners along with the handwritten assignment)
            </p>
          </div>

          {/* Candidate Details Section with Colon Alignment */}
          <table
            className="w-full border-collapse"
            style={{ fontSize: '13.5px', lineHeight: 1.5 }}
          >
            <tbody>
              {candidateRows.map((row) => (
                <tr key={row.label}>
                  <td
                    className="align-top font-bold py-1.5 pr-2"
                    style={{ width: '255px', color: '#111111' }}
                  >
                    {row.label}
                  </td>
                  <td
                    className="align-top font-bold py-1.5 px-2 text-center"
                    style={{ width: '20px', color: '#111111' }}
                  >
                    :
                  </td>
                  <td
                    className="align-top py-1.5 pl-2 break-words"
                    style={{ color: '#111111' }}
                  >
                    {row.value.trim()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Candidate Signature & Date (Right-Aligned) */}
          <div className="flex justify-end mt-5 mb-4">
            <div className="text-center" style={{ width: '240px' }}>
              {(() => {
                const scaleRatio = (data.signatureScale || 100) / 100;
                const maxSigHeight = Math.round(46 * scaleRatio);
                const maxSigWidth = Math.min(230, Math.round(180 * scaleRatio));
                return (
                  <div
                    className="flex items-end justify-center mx-auto mb-1 overflow-visible"
                    style={{ height: '52px', width: '230px' }}
                  >
                    {effectiveSignatureUrl ? (
                      <img
                        src={effectiveSignatureUrl}
                        alt="Candidate Signature"
                        className="object-contain"
                        style={{
                          maxHeight: `${maxSigHeight}px`,
                          maxWidth: `${maxSigWidth}px`,
                        }}
                      />
                    ) : null}
                  </div>
                );
              })()}
              <div
                className="font-bold"
                style={{
                  fontSize: '13px',
                  color: '#111111',
                }}
              >
                Signature of the Candidate with date
              </div>
              {formattedDate && (
                <div
                  className="mt-0.5 font-doc-sans tabular-nums"
                  style={{ fontSize: '11.5px', color: '#374151' }}
                >
                  Date: {formattedDate}
                </div>
              )}
            </div>
          </div>

          {/* Horizontal Divider Above Evaluator Section */}
          <div
            style={{
              borderTop: '2px solid #111111',
              marginTop: '4px',
              marginBottom: '12px',
            }}
          />

          {/* Evaluation Table */}
          <div>
            <p
              className="text-center italic mb-3"
              style={{ fontSize: '12.5px', color: '#111111' }}
            >
              (To be filled in by the Evaluators)
            </p>

            <table
              className="w-full border-collapse"
              style={{
                fontSize: '13.5px',
                lineHeight: 1.4,
                border: '1px solid #1f2937',
              }}
            >
              <thead>
                <tr>
                  <th
                    className="font-bold text-left py-2.5 px-2.5"
                    style={{
                      width: '62px',
                      border: '1px solid #1f2937',
                      color: '#111111',
                    }}
                  >
                    Sl.No
                  </th>
                  <th
                    className="font-bold text-left py-2.5 px-3"
                    style={{
                      border: '1px solid #1f2937',
                      color: '#111111',
                    }}
                  >
                    Evaluation Criteria
                  </th>
                  <th
                    className="font-bold text-center py-2.5 px-2"
                    style={{
                      width: '130px',
                      border: '1px solid #1f2937',
                      color: '#111111',
                    }}
                  >
                    Maximum Marks
                  </th>
                  <th
                    className="font-bold text-center py-2.5 px-2"
                    style={{
                      width: '130px',
                      border: '1px solid #1f2937',
                      color: '#111111',
                    }}
                  >
                    Marks Awarded
                  </th>
                </tr>
              </thead>
              <tbody>
                {criteria.map((item) => (
                  <tr key={item.slNo}>
                    <td
                      className="text-center py-2 px-2 tabular-nums"
                      style={{ border: '1px solid #1f2937', color: '#111111' }}
                    >
                      {item.slNo}
                    </td>
                    <td
                      className="py-2 px-3"
                      style={{ border: '1px solid #1f2937', color: '#111111' }}
                    >
                      {item.label}
                    </td>
                    <td
                      className="text-center py-2 px-2 tabular-nums"
                      style={{ border: '1px solid #1f2937', color: '#111111' }}
                    >
                      {item.maxMarks}
                    </td>
                    <td
                      className="text-center py-2 px-2"
                      style={{ border: '1px solid #1f2937', color: '#111111' }}
                    >
                      &nbsp;
                    </td>
                  </tr>
                ))}
                <tr>
                  <td
                    colSpan={2}
                    className="font-bold text-center py-2 px-3"
                    style={{ border: '1px solid #1f2937', color: '#111111' }}
                  >
                    Total
                  </td>
                  <td
                    className="font-bold text-center py-2 px-2 tabular-nums"
                    style={{ border: '1px solid #1f2937', color: '#111111' }}
                  >
                    {TOTAL_MAX_MARKS}
                  </td>
                  <td
                    className="py-2 px-2"
                    style={{ border: '1px solid #1f2937' }}
                  >
                    &nbsp;
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Bottom Academic Counsellor Fields */}
        <div
          className="pt-4 pb-2 pl-4 space-y-3"
          style={{ fontSize: '13px', color: '#111111' }}
        >
          <div className="flex items-end gap-2">
            <span className="font-bold whitespace-nowrap">
              Name of the Academic Counsellor:
            </span>
            <div className="flex-1" style={{ height: '14px' }} />
          </div>

          <div className="flex items-end gap-2">
            <span className="font-bold whitespace-nowrap">Signature:</span>
            <div className="flex-1" style={{ height: '14px' }} />
          </div>

          <div className="flex items-end gap-2">
            <span className="font-bold whitespace-nowrap">Date:</span>
            <div className="flex-1" style={{ height: '14px' }} />
          </div>
        </div>
      </div>
    </div>
  );
}
