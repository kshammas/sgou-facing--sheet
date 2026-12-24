import { FacingSheetData, getAssignmentFontPreset } from '../types/facingSheet';

interface A4PageOneProps {
  data: FacingSheetData;
  isPrint?: boolean;
}

export function A4PageOne({ data, isPrint = false }: A4PageOneProps) {
  const fontPreset = getAssignmentFontPreset(data.assignmentFont);
  const questionFontSize = Math.min(26, Math.max(14, data.questionFontSize || 19));
  const assignmentTypeLabel = data.assignmentType.trim().toUpperCase();

  const boxRows = [
    { label: 'Name', value: data.candidateName },
    { label: 'Enrolment Number', value: data.enrollmentNumber },
    { label: 'Programme', value: data.programme },
    { label: 'Course', value: data.courseTitle },
    { label: 'Course Code', value: data.courseCode },
    { label: 'Mobile Number', value: data.mobileNumber },
  ];

  return (
    <div
      className={`font-doc-serif bg-[#ffffff] text-[#111111] relative select-text box-border ${
        isPrint ? 'print-a4-page print-a4-page-break' : ''
      }`}
      style={{
        width: '794px',
        height: '1123px',
        padding: '32px',
        backgroundColor: '#ffffff',
        color: '#111111',
      }}
    >
      {/* Double Outer Frame Border matching official template */}
      <div
        className="w-full h-full flex flex-col justify-between box-border"
        style={{
          border: '2.5px solid #111111',
          padding: '4px',
        }}
      >
        <div
          className="w-full h-full flex flex-col justify-between box-border"
          style={{
            border: '1px solid #374151',
            padding: '74px 52px 34px 52px',
          }}
        >
          {/* Top Centered ASSIGNMENT Heading + Type + Left TOPIC */}
          <div>
            <div className="text-center">
              <h1
                className="inline-block font-normal uppercase tracking-[0.04em]"
                style={{
                  fontFamily: fontPreset.headingFontFamily,
                  fontSize: '42px',
                  lineHeight: 1.15,
                  color: '#111111',
                  borderBottom: '2.5px solid #111111',
                  paddingBottom: '2px',
                }}
              >
                ASSIGNMENT
              </h1>

              {assignmentTypeLabel && (
                <div
                  className="mt-3.5 uppercase tracking-[0.06em]"
                  style={{
                    fontFamily: fontPreset.headingFontFamily,
                    fontSize: '13.5px',
                    color: '#111111',
                  }}
                >
                  {assignmentTypeLabel}
                </div>
              )}
            </div>

            <div className="mt-16">
              <div
                className="uppercase tracking-[0.02em]"
                style={{
                  fontFamily: fontPreset.headingFontFamily,
                  fontSize: '21px',
                  fontWeight: 500,
                  color: '#111111',
                }}
              >
                TOPIC:
              </div>

              <div
                className="mt-4 whitespace-pre-wrap break-words"
                style={{
                  fontFamily: fontPreset.bodyFontFamily,
                  fontSize: `${questionFontSize}px`,
                  lineHeight: 1.72,
                  color: '#111111',
                  minHeight: '220px',
                }}
              >
                {data.assignmentQuestion.trim() ? (
                  data.assignmentQuestion
                ) : (
                  <span style={{ color: '#9ca3af', fontStyle: 'italic' }}>
                    Enter your assignment topic or question in the form to display it here...
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Bottom-Right Boxed Student & Course Details */}
          <div className="flex justify-end pt-8">
            <div
              className="box-border"
              style={{
                width: '392px',
                border: '1px solid #4b5563',
                padding: '14px 18px',
                backgroundColor: '#ffffff',
              }}
            >
              <table
                className="w-full border-collapse"
                style={{ fontSize: '15px', lineHeight: 1.6 }}
              >
                <tbody>
                  {boxRows.map((row) => (
                    <tr key={row.label}>
                      <td
                        className="align-top py-1 pr-2 whitespace-nowrap"
                        style={{ color: '#111111', width: '148px' }}
                      >
                        {row.label}:
                      </td>
                      <td
                        className="align-top py-1 break-words"
                        style={{ color: '#111111' }}
                      >
                        {row.value.trim()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
