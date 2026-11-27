import { useState, useEffect, useRef } from 'react';
import type { InstructorNames, InstructorRole } from '../types/audio';
import { DEFAULT_INSTRUCTOR_NAMES } from '../utils/constants';

interface TeamNamePopoverProps {
  instructorNames: InstructorNames;
  onUpdateInstructorName: (role: InstructorRole, name: string) => void;
}

const TEAM_SLOTS: { id: InstructorRole; badge: string; badgeClass: string }[] = [
  { id: 'instructor-1', badge: 'T1', badgeClass: 'bg-blue-100 text-blue-700 border-blue-200' },
  { id: 'instructor-2', badge: 'T2', badgeClass: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  { id: 'instructor-3', badge: 'T3', badgeClass: 'bg-amber-100 text-amber-700 border-amber-200' },
];

export function TeamNamePopover({
  instructorNames,
  onUpdateInstructorName,
}: TeamNamePopoverProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [draftNames, setDraftNames] = useState<InstructorNames>(instructorNames);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setDraftNames(instructorNames);
  }, [instructorNames]);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  return (
    <div className="relative" ref={popoverRef}>
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        className={`px-2.5 py-1 rounded-md text-xs font-extrabold transition-colors border shadow-sm flex items-center gap-1 ${
          isOpen
            ? 'bg-indigo-600 text-white border-indigo-700'
            : 'bg-white text-slate-800 hover:bg-slate-100 border-slate-300'
        }`}
        title="Trainer-Namen zentral für alle Geräte bearbeiten"
      >
        ✏️ Team
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-slate-300 p-3 z-50">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-black text-slate-900 uppercase tracking-wide">
              Team-Namen (alle Geräte)
            </span>
            <button
              onClick={() => setIsOpen(false)}
              className="text-slate-500 hover:text-slate-900 text-xs font-bold px-1"
            >
              ✕
            </button>
          </div>

          <div className="flex flex-col gap-2">
            {TEAM_SLOTS.map((slot) => (
              <div key={slot.id} className="flex items-center gap-2">
                <span
                  className={`text-[10px] font-black px-1.5 py-1 rounded border shrink-0 ${slot.badgeClass}`}
                >
                  {slot.badge}
                </span>
                <input
                  type="text"
                  maxLength={14}
                  value={draftNames[slot.id] ?? ''}
                  onChange={(e) =>
                    setDraftNames((prev) => ({ ...prev, [slot.id]: e.target.value }))
                  }
                  onBlur={(e) => onUpdateInstructorName(slot.id, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      onUpdateInstructorName(slot.id, e.currentTarget.value);
                      e.currentTarget.blur();
                    }
                  }}
                  placeholder={DEFAULT_INSTRUCTOR_NAMES[slot.id]}
                  className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-md px-2 py-1 text-xs font-bold text-slate-900 outline-none"
                />
              </div>
            ))}
          </div>

          <div className="text-[10px] text-slate-500 mt-2">
            Enter oder Klick außerhalb übernimmt sofort.
          </div>
        </div>
      )}
    </div>
  );
}