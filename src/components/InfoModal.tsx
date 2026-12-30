import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, Copy, Mail, ShieldCheck, X } from 'lucide-react';

export type InfoSection = 'about' | 'privacy' | 'faq' | 'contact';

interface InfoModalProps {
  activeSection: InfoSection | null;
  onSelectSection: (section: InfoSection) => void;
  onClose: () => void;
}

const SUPPORT_EMAIL = 'm76447906@gmail.com';
const SITE_URL = 'https://sgou-facing-sheet.vercel.app';

const SECTION_TABS: { id: InfoSection; label: string; malayalamLabel: string }[] = [
  { id: 'about', label: 'About', malayalamLabel: 'ആപ്പ് വിവരങ്ങൾ' },
  { id: 'privacy', label: 'Privacy Policy', malayalamLabel: 'സ്വകാര്യതാ നയം' },
  { id: 'faq', label: 'FAQ', malayalamLabel: 'പൊതുവായ സംശയങ്ങൾ' },
  { id: 'contact', label: 'Contact', malayalamLabel: 'ബന്ധപ്പെടാൻ' },
];

interface FaqItem {
  question: string;
  answer: string;
  malayalamNote?: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'Are my name, enrollment number, and signature saved automatically?',
    answer:
      'Yes. Every change you make is saved instantly in your own browser using localStorage so your details remain ready when you reopen the page on the same device and browser. If a very large signature image exceeds browser storage limits, your text details and subject entries are still saved automatically. Use the Clear All button inside the form whenever you want to erase saved data (for example, on a shared or cyber-café computer).',
    malayalamNote:
      'നിങ്ങളുടെ വിവരങ്ങൾ ഈ ബ്രൗസറിൽ മാത്രമാണ് സൂക്ഷിക്കുന്നത്. പൊതു കമ്പ്യൂട്ടർ ഉപയോഗിക്കുകയാണെങ്കിൽ ജോലി കഴിഞ്ഞാൽ Clear All ഉപയോഗിച്ച് ഡാറ്റ മായ്ക്കുക.',
  },
  {
    question: 'How should I export and print the two-page facing sheet?',
    answer:
      'Use Download PDF for a ready-to-print two-page A4 document, or Download JPG if you need separate image files for each page. In Batch Multi-Subject mode, you can download each subject as its own named PDF, one combined PDF, or an offline Print-Ready HTML file. When printing from your browser or PDF viewer, select A4 paper size, Scale: 100% (Actual Size), and set Margins to None or Minimum so the borders and tables align accurately.',
    malayalamNote:
      'പ്രിന്റ് എടുക്കുമ്പോൾ Paper Size: A4, Scale: 100% (Actual Size) എന്നിവ തിരഞ്ഞെടുക്കുക.',
  },
  {
    question: 'How does signature background removal work?',
    answer:
      'You can either draw your signature directly or upload a photo of your signature on white paper. Turning on background removal processes the image entirely inside your browser to fade light paper tones and make the ink look clean on the printed sheet. Adjust the threshold slider until the signature strokes remain sharp without grey shading, or disable it to keep the original photo.',
  },
  {
    question: 'Does this app work in both English and Malayalam?',
    answer:
      'Yes. You can type candidate names, assignment topics, and questions in English or Malayalam, and the built-in Malayalam web fonts render cleanly in the live preview as well as in PDF, JPG, and print exports.',
  },
  {
    question: 'Should I verify official SGOU guidelines before submitting?',
    answer:
      'Always verify your course code, programme title, semester, assignment question, Learner Support Centre (LSC) details, and the latest Assignment Submission Form format against official Sreenarayanaguru Open University (SGOU) circulars and your LSC instructions before submitting your handwritten assignments.',
    malayalamNote:
      'അസൈൻമെന്റ് സമർപ്പിക്കുന്നതിന് മുൻപ് കോഴ്സ് കോഡ്, ചോദ്യം, ഫോർമാറ്റ് എന്നിവ SGOU ഔദ്യോഗിക നിർദ്ദേശങ്ങളുമായി ഒത്തുനോക്കുക.',
  },
  {
    question: 'Is this tool completely free, and can I use it on my phone?',
    answer:
      'Yes. The generator is free for students and works on desktop, tablet, and mobile screens. On smaller screens, switch between Edit Form and Preview / Download at the top of the workspace.',
  },
];

export function InfoModal({ activeSection, onSelectSection, onClose }: InfoModalProps) {
  const titleId = useId();
  const [openFaqIndex, setOpenFaqIndex] = useState<number>(0);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!activeSection) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    closeButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeSection, onClose]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  if (!activeSection) return null;

  const activeMeta = SECTION_TABS.find((tab) => tab.id === activeSection) ?? SECTION_TABS[0];

  const handleCopyEmail = async () => {
    let copied = false;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(SUPPORT_EMAIL);
        copied = true;
      } catch {
        copied = false;
      }
    }

    if (!copied) {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = SUPPORT_EMAIL;
        textarea.setAttribute('readonly', 'true');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        copied = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      setCopiedEmail(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopiedEmail(false), 2400);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-stone-950/45 backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl bg-[#FFFFFF] border border-[#DFDBD2] shadow-2xl overflow-hidden text-stone-800"
      >
        {/* Dialog Header */}
        <div className="flex items-start justify-between gap-4 px-5 sm:px-6 pt-5 pb-4 border-b border-[#EBE7DF] bg-[#F7F5F0]">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="text-lg sm:text-xl font-bold tracking-tight text-[#13294B]"
            >
              {activeMeta.label}
            </h2>
            <p className="mt-0.5 text-xs text-stone-500">
              {activeMeta.malayalamLabel} · SGOU Assignment Facing Sheet Generator
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-[#DFDBD2] bg-white text-stone-600 hover:text-[#13294B] hover:bg-[#EFECE6] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Section Switcher Tabs */}
        <div
          role="tablist"
          aria-label="Information sections"
          className="px-5 sm:px-6 py-2.5 bg-[#F7F5F0] border-b border-[#DFDBD2] overflow-x-auto"
        >
          <div className="inline-flex items-center gap-1 min-w-full sm:min-w-0">
            {SECTION_TABS.map((tab) => {
              const isActive = tab.id === activeSection;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onSelectSection(tab.id)}
                  className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#13294B] text-white'
                      : 'text-stone-600 hover:text-[#13294B] hover:bg-[#EFECE6]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 sm:py-6 space-y-5 text-sm leading-relaxed">
          {activeSection === 'about' && (
            <div className="space-y-4">
              <p className="text-stone-700">
                The <strong>SGOU Assignment Facing Sheet Generator</strong> is a free web utility
                built to help Sreenarayanaguru Open University (SGOU) learners prepare clean,
                properly formatted two-page A4 facing sheets for handwritten assignments.
              </p>
              <p className="text-stone-600">
                Instead of manually aligning Word tables before every submission deadline, you can
                enter your candidate details once, select or add your courses, optionally clean up
                a photo of your signature, and export crisp print-ready PDF, JPG, or offline HTML
                sheets directly from your browser.
              </p>

              <div className="pt-3 border-t border-[#EBE7DF] space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#13294B]">
                  Key Capabilities
                </h3>
                <ul className="space-y-1.5 text-sm text-stone-700 list-disc pl-5">
                  <li>Standard two-page A4 facing sheet layout (cover sheet and Submission Form II).</li>
                  <li>Single-subject and batch multi-subject modes for generating multiple PDFs at once.</li>
                  <li>Full English and Malayalam text support with legible print typography.</li>
                  <li>In-browser signature drawing, cropping, and light-background cleanup.</li>
                  <li>Instant local auto-save so repeated details stay filled on your device.</li>
                </ul>
              </div>

              <div className="rounded-xl bg-[#F7F5F0] border border-[#DFDBD2] p-4 space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-stone-900">
                  Independent Student Utility Disclaimer
                </h3>
                <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">
                  This website (<span>{SITE_URL.replace('https://', '')}</span>) is an{' '}
                  <strong>unofficial, independent student-built tool</strong> and is not affiliated
                  with, endorsed by, sponsored by, or officially operated by Sreenarayanaguru Open
                  University (SGOU). Please always confirm assignment instructions, course codes,
                  and official submission requirements through SGOU&apos;s official website or your
                  assigned Learner Support Centre (LSC).
                </p>
                <p className="text-xs text-stone-500 pt-1">
                  ഇത് വിദ്യാർത്ഥികൾക്ക് സഹായത്തിനായി നിർമ്മിച്ച സ്വതന്ത്ര ടൂൾ മാത്രമാണ്; SGOU-യുടെ
                  ഔദ്യോഗിക വെബ്‌സൈറ്റല്ല.
                </p>
              </div>
            </div>
          )}

          {activeSection === 'privacy' && (
            <div className="space-y-4">
              <div className="flex items-start gap-3 rounded-xl bg-[#F7F5F0] border border-[#DFDBD2] p-4">
                <ShieldCheck className="w-5 h-5 text-[#13294B] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-[#13294B]">
                    Your assignment details stay on your device
                  </h3>
                  <p className="text-xs sm:text-sm text-stone-700">
                    All candidate details—including your name, enrollment number, mobile number,
                    Learner Support Centre (LSC) information, course codes, assignment topics, and
                    signatures—are processed and auto-saved locally in your browser via{' '}
                    <code className="text-xs font-mono bg-white px-1 py-0.5 rounded border border-[#DFDBD2]">
                      localStorage
                    </code>
                    . We do not collect, upload, or store your form entries or signature images on
                    any backend server.
                  </p>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <h3 className="text-sm font-semibold text-stone-900">
                  1. Local Storage &amp; Signature Processing
                </h3>
                <p className="text-stone-600">
                  Image background removal, PDF generation, JPG rendering, and HTML export run
                  entirely inside your browser. Your signature never leaves your device when you
                  upload or draw it. You can remove all saved data at any time using the{' '}
                  <strong>Clear All</strong> button in the form or by clearing site data in your
                  browser settings.
                </p>
              </div>

              <div className="space-y-2 pt-2 border-t border-[#EBE7DF]">
                <h3 className="text-sm font-semibold text-stone-900">
                  2. Cookies, Analytics &amp; Advertising
                </h3>
                <p className="text-stone-600">
                  Standard hosting logs, basic aggregate analytics, or third-party advertising
                  services such as Google AdSense may be used in the future to keep this tool free
                  for students. Where enabled, third-party vendors may use cookies or similar
                  browser technologies to serve ads based on prior visits. You can manage or
                  disable cookies anytime through your browser controls and Google&apos;s Ad
                  Settings.
                </p>
              </div>

              <div className="space-y-2 pt-2 border-t border-[#EBE7DF]">
                <h3 className="text-sm font-semibold text-stone-900">
                  3. External Links &amp; Updates
                </h3>
                <p className="text-stone-600">
                  If you contact us by email, your message is handled solely to reply to your
                  question or improve this tool. We may update this policy as new features are
                  introduced, and any updates will be reflected on this page.
                </p>
                <p className="text-xs text-stone-500 pt-1">
                  പേര്, എൻറോൾമെന്റ് നമ്പർ, മൊബൈൽ നമ്പർ, LSC വിവരങ്ങൾ, ഒപ്പ് (signature) എന്നിവ
                  സെർവറിലേക്ക് അപ്‌ലോഡ് ചെയ്യാതെ നിങ്ങളുടെ ബ്രൗസറിൽ മാത്രമാണ് സൂക്ഷിക്കുന്നത്.
                </p>
              </div>
            </div>
          )}

          {activeSection === 'faq' && (
            <div className="divide-y divide-[#EBE7DF] border-y border-[#EBE7DF]">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={item.question}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                      aria-expanded={isOpen}
                      className="w-full py-3.5 flex items-center justify-between gap-4 text-left text-sm font-semibold text-stone-900 hover:text-[#13294B] transition-colors cursor-pointer"
                    >
                      <span>{item.question}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-stone-500 shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[#13294B]' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="pb-4 pr-6 space-y-2 text-sm text-stone-600">
                        <p>{item.answer}</p>
                        {item.malayalamNote && (
                          <p className="text-xs text-stone-500">{item.malayalamNote}</p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {activeSection === 'contact' && (
            <div className="space-y-5">
              <p className="text-stone-700">
                Found a missing or outdated SGOU course code, spotted a printing issue, or have a
                suggestion to make the facing sheet generator more helpful? Feel free to reach out
                by email.
              </p>

              <div className="rounded-xl bg-[#F7F5F0] border border-[#DFDBD2] p-4 sm:p-5 space-y-4">
                <div className="flex items-start gap-3">
                  <Mail className="w-5 h-5 text-[#13294B] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                      Support &amp; Inquiries
                    </p>
                    <a
                      href={`mailto:${SUPPORT_EMAIL}`}
                      className="mt-1 inline-block text-base font-bold text-[#13294B] hover:underline break-all"
                    >
                      {SUPPORT_EMAIL}
                    </a>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <a
                    href={`mailto:${SUPPORT_EMAIL}`}
                    className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-[#13294B] text-white hover:bg-[#0F203C] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    Send Email
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-white text-stone-800 border border-[#DFDBD2] hover:bg-[#EFECE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copiedEmail ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-700" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-[#13294B]" />
                        Copy Email
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 text-xs sm:text-sm text-stone-600">
                <p>
                  When reporting a course code correction or layout problem, please mention the
                  programme, semester, and browser/device you are using. Please do not email
                  sensitive personal documents—this support address is only for feedback and
                  technical inquiries about the generator.
                </p>
                <p className="text-xs text-stone-500 pt-1">
                  കോഴ്സ് കോഡ് മാറ്റങ്ങൾ, നിർദ്ദേശങ്ങൾ, അല്ലെങ്കിൽ ആപ്പ് ഉപയോഗിക്കുന്നതിലെ സംശയങ്ങൾ
                  എന്നിവ മുകളിലെ ഇമെയിലിൽ അറിയിക്കാം.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Dialog Footer */}
        <div className="px-5 sm:px-6 py-3 border-t border-[#EBE7DF] bg-[#F7F5F0] flex items-center justify-between gap-4">
          <p className="text-[11px] text-stone-500 truncate">
            Independent student utility · Not affiliated with SGOU
          </p>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] px-4 py-1.5 text-xs font-semibold rounded-lg bg-white text-stone-800 border border-[#DFDBD2] hover:bg-[#EFECE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
