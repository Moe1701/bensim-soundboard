import { useRef, useCallback } from 'react';
import type { PointerEvent } from 'react';

export type FaderAccent = 'blue' | 'emerald' | 'amber' | 'indigo' | 'slate';

interface VerticalFaderProps {
  value: number; // 0 bis 100
  onChange: (value: number) => void;
  isMuted?: boolean;
  accentColor?: FaderAccent;
  compact?: boolean;
  showValue?: boolean;
  ariaLabel?: string;
}

const ACCENT_STYLES: Record<FaderAccent, { fill: string; thumb: string; text: string }> = {
  blue: {
    fill: 'bg-blue-500',
    thumb: 'border-blue-600',
    text: 'text-blue-700',
  },
  emerald: {
    fill: 'bg-emerald-500',
    thumb: 'border-emerald-600',
    text: 'text-emerald-700',
  },
  amber: {
    fill: 'bg-amber-500',
    thumb: 'border-amber-600',
    text: 'text-amber-700',
  },
  indigo: {
    fill: 'bg-indigo-500',
    thumb: 'border-indigo-600',
    text: 'text-indigo-700',
  },
  slate: {
    fill: 'bg-slate-700',
    thumb: 'border-slate-800',
    text: 'text-slate-700',
  },
};

const SCALE_TICKS = [100, 75, 50, 25, 0];

export function VerticalFader({
  value,
  onChange,
  isMuted = false,
  accentColor = 'blue',
  compact = false,
  showValue = true,
  ariaLabel = 'Lautstärke',
}: VerticalFaderProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef(false);
  const lastSentValueRef = useRef<number>(value);

  const clampedValue = Math.max(0, Math.min(100, Math.round(value || 0)));
  const styles = ACCENT_STYLES[accentColor];

  const updateFromClientY = useCallback(
    (clientY: number) => {
      const track = trackRef.current;
      if (!track) return;

      const rect = track.getBoundingClientRect();
      if (rect.height <= 0) return;

      const ratio = 1 - (clientY - rect.top) / rect.height;
      const nextValue = Math.max(0, Math.min(100, Math.round(ratio * 100)));

      if (nextValue !== lastSentValueRef.current) {
        lastSentValueRef.current = nextValue;
        onChange(nextValue);
      }
    },
    [onChange]
  );

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    isDraggingRef.current = true;
    lastSentValueRef.current = clampedValue;
    e.currentTarget.setPointerCapture(e.pointerId);
    // Sofortiger Klick-to-Jump an die angeklickte Position
    updateFromClientY(e.clientY);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    updateFromClientY(e.clientY);
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  return (
    <div className="flex flex-col items-center w-full h-full select-none min-h-0">
      {/* Kompakte Prozent-Anzeige oben */}
      {showValue && (
        <div
          className={`font-mono font-bold leading-none mb-1.5 shrink-0 ${
            compact ? 'text-[9px]' : 'text-[10px]'
          } ${isMuted ? 'text-slate-400 line-through' : styles.text}`}
        >
          {clampedValue}%
        </div>
      )}

      {/* Klick- & Ziehbereich inkl. Skala */}
      <div className="relative flex-1 w-full flex items-center justify-center min-h-[70px] py-2">
        {/* Prozent-Skala links neben der Spur */}
        {!compact && (
          <div className="absolute left-0.5 inset-y-2 flex flex-col justify-between pointer-events-none select-none z-0">
            {SCALE_TICKS.map((tick) => (
              <div key={tick} className="flex items-center gap-0.5">
                <span className="text-[8px] font-mono leading-none text-slate-400 w-4 text-right">
                  {tick}
                </span>
                <span className="w-1.5 h-px bg-slate-300" />
              </div>
            ))}
          </div>
        )}

        {/* Interaktive Fader-Spur (breiter Klick-Korridor für einfache Mausbedienung) */}
        <div
          ref={trackRef}
          role="slider"
          aria-label={ariaLabel}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={clampedValue}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`relative h-full flex justify-center cursor-pointer touch-none z-10 ${
            compact ? 'w-7' : 'w-10 ml-3'
          }`}
        >
          {/* Hintergrund-Spur */}
          <div
            className={`absolute inset-y-0 rounded-full bg-slate-200 pointer-events-none ${
              compact ? 'w-1.5' : 'w-2'
            }`}
          />

          {/* Feine Teilstriche im Compact-Modus direkt an der Spur */}
          {compact && (
            <div className="absolute inset-y-0 inset-x-0 flex flex-col justify-between items-center pointer-events-none">
              {SCALE_TICKS.map((tick) => (
                <div key={tick} className="w-3.5 h-px bg-slate-300/80" />
              ))}
            </div>
          )}

          {/* Aktive Pegel-Füllung */}
          <div
            className={`absolute bottom-0 rounded-full pointer-events-none transition-colors ${
              compact ? 'w-1.5' : 'w-2'
            } ${isMuted ? 'bg-slate-300' : styles.fill}`}
            style={{ height: `${clampedValue}%` }}
          />

          {/* Fader-Kappe (Thumb) */}
          <div
            className={`absolute bg-white border-2 rounded-md shadow-md pointer-events-none flex items-center justify-center transition-colors ${
              compact ? 'w-5 h-3.5' : 'w-7 h-4'
            } ${isMuted ? 'border-slate-300' : styles.thumb}`}
            style={{
              bottom: `${clampedValue}%`,
              transform: 'translateY(50%)',
            }}
          >
            <div
              className={`h-0.5 rounded-full ${
                compact ? 'w-2.5' : 'w-3.5'
              } ${isMuted ? 'bg-slate-300' : 'bg-slate-400'}`}
            />
          </div>
        </div>
      </div>
    </div>
  );
}