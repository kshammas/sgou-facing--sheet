import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import {
  CourseCatalogEntry,
  findCourseByCode,
  findCourseByTitle,
  searchCourses,
} from '../data/courseCatalog';

interface CourseAutocompleteInputProps {
  id: string;
  mode: 'code' | 'title';
  value: string;
  placeholder: string;
  className: string;
  onChangeValue: (val: string) => void;
  onSelectCourse: (entry: CourseCatalogEntry) => void;
}

export function CourseAutocompleteInput({
  id,
  mode,
  value,
  placeholder,
  className,
  onChangeValue,
  onSelectCourse,
}: CourseAutocompleteInputProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(0);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  const suggestions = useMemo(() => searchCourses(value, 12), [value]);

  useEffect(() => {
    setHighlightedIdx((prev) => (prev === 0 ? prev : 0));
  }, [value]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextVal = e.target.value;
    setIsOpen(true);

    // Instant bidirectional exact match auto-fill
    const exact =
      mode === 'title' ? findCourseByTitle(nextVal) : findCourseByCode(nextVal);
    if (exact) {
      onSelectCourse(exact);
    } else {
      onChangeValue(nextVal);
    }
  };

  const handleChoose = (entry: CourseCatalogEntry) => {
    onSelectCourse(entry);
    setIsOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setIsOpen(true);
      return;
    }

    if (!isOpen || suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev - 1 + suggestions.length) % suggestions.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = suggestions[highlightedIdx] || suggestions[0];
      if (target) {
        handleChoose(target);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const listboxId = `${id}-listbox`;

  return (
    <div ref={wrapperRef} className="relative">
      <div className="relative">
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls={listboxId}
          aria-autocomplete="list"
          autoComplete="off"
          value={value}
          onFocus={() => setIsOpen(true)}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className={`${className} pr-9`}
        />
        <button
          type="button"
          tabIndex={-1}
          aria-label="Toggle course suggestions"
          onMouseDown={(e) => {
            e.preventDefault();
            setIsOpen((prev) => !prev);
          }}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-stone-400 hover:text-[#13294B] cursor-pointer"
        >
          <ChevronDown className="w-4 h-4" />
        </button>
      </div>

      {isOpen && suggestions.length > 0 && (
        <ul
          id={listboxId}
          role="listbox"
          className="absolute left-0 right-0 z-40 mt-1.5 max-h-64 overflow-y-auto rounded-lg border border-stone-300 bg-white shadow-lg divide-y divide-[#EBE7DF]"
        >
          {suggestions.map((entry, idx) => {
            const isActive = idx === highlightedIdx;
            return (
              <li
                key={entry.code}
                role="option"
                aria-selected={isActive}
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleChoose(entry);
                }}
                onMouseEnter={() => setHighlightedIdx(idx)}
                className={`px-3 py-2.5 text-left cursor-pointer transition-colors ${
                  isActive ? 'bg-[#F7F5F0]' : 'bg-white hover:bg-[#FAF9F6]'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-semibold text-stone-900 leading-snug">
                    {entry.title}
                  </span>
                  <span className="text-xs font-mono font-semibold text-[#13294B] shrink-0">
                    {entry.code}
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-stone-500 flex items-center gap-1.5">
                  <span>{entry.semester}</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{entry.category}</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
