import { useState } from 'react';

export const DEFAULT_SGOU_LOGO_SRC = '/assets/aistudio/sgoulogo_f5a4be9b.jpeg';

interface SgouCrestProps {
  className?: string;
  variant?: 'full' | 'emblem';
}

/**
 * Renders the default Sreenarayanaguru Open University (SGOU) logo from the
 * high-resolution uploaded asset. Tightly frames out excess surrounding white
 * margin so the emblem and wordmark read crisply in both the header and Page 2.
 */
export function SgouCrest({
  className = 'w-16 h-16',
  variant = 'full',
}: SgouCrestProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`${className} inline-flex items-center justify-center rounded-sm border border-[#1E3A8A]/30 bg-white text-[#1E3A8A] font-doc-serif font-bold tracking-tight select-none`}
        aria-label="Sreenarayanaguru Open University Logo"
      >
        <span className={variant === 'emblem' ? 'text-[9px] leading-none' : 'text-xs leading-none'}>
          SGOU
        </span>
      </div>
    );
  }

  const isEmblem = variant === 'emblem';

  return (
    <div
      className={`${className} relative overflow-hidden flex justify-center shrink-0 select-none ${
        isEmblem ? '' : 'bg-white'
      }`}
    >
      <img
        src={DEFAULT_SGOU_LOGO_SRC}
        alt="Sreenarayanaguru Open University Logo"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`relative max-w-none w-auto shrink-0 ${
          isEmblem ? 'mix-blend-multiply' : ''
        }`}
        style={
          isEmblem
            ? { height: '172%', top: '-22%' }
            : { height: '134%', top: '-15%' }
        }
      />
    </div>
  );
}
