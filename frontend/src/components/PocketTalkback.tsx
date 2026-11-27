import { useState, useCallback, useEffect } from 'react';
import type { InstructorNames, InstructorRole, TalkbackRoute } from '../types/audio';
import { DEFAULT_INSTRUCTOR_NAMES } from '../utils/constants';

interface PocketTalkbackProps {
  role: InstructorRole;
  instructorNames: InstructorNames;
  isConnected: boolean;
  onAudioUpdate: (update: any) => void;
  onExit: () => void;
}

const ROLE_BADGE_CLASS: Record<InstructorRole, string> = {
  'instructor-1': 'bg-blue-100 text-blue-800 border-blue-200',
  'instructor-2': 'bg-emerald-100 text-emerald-800 border-emerald-200',
  'instructor-3': 'bg-amber-100 text-amber-800 border-amber-200',
};

const POCKET_BUTTONS: {
  id: TalkbackRoute;
  label: string;
  idle: string;
  active: string;
}[] = [
  {
    id: 'vog',
    label: 'Voice of God',
    idle: 'bg-purple-50 border-purple-200 text-purple-900',
    active: 'bg-purple-600 border-purple-700 text-white scale-[0.98] shadow-inner',
  },
  {
    id: 'pat1',
    label: 'Patient 1',
    idle: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    active: 'bg-emerald-600 border-emerald-700 text-white scale-[0.98] shadow-inner',
  },
  {
    id: 'pat2',
    label: 'Patient 2',
    idle: 'bg-teal-50 border-teal-200 text-teal-900',
    active: 'bg-teal-600 border-teal-700 text-white scale-[0.98] shadow-inner',
  },
  {
    id: 'room',
    label: 'Raum-Intercom',
    idle: 'bg-amber-50 border-amber-200 text-amber-900',
    active: 'bg-amber-500 border-amber-600 text-white scale-[0.98] shadow-inner',
  },
];

export function PocketTalkback({
  role,
  instructorNames,
  isConnected,
  onAudioUpdate,
  onExit,
}: PocketTalkbackProps) {
  const [activeRoutes, setActiveRoutes] = useState<Record<string, boolean>>({});
  const displayName = instructorNames[role] || DEFAULT_INSTRUCTOR_NAMES[role];

  useEffect(() => {
    let wakeLock: any = null;
    const requestWakeLock = async () => {
      try {
        if ('wakeLock' in navigator && (navigator as any).wakeLock?.request) {
          wakeLock = await (navigator as any).wakeLock.request('screen');
        }
      } catch {
        // Ignorieren, falls Gerät/HTTP WakeLock blockiert
      }
    };
    requestWakeLock();
    return () => {
      if (wakeLock) {
        wakeLock.release().catch(() => {});
      }
    };
  }, []);

  const handlePressIn = useCallback(
    (routeId: TalkbackRoute) => {
      setActiveRoutes((prev) => ({ ...prev, [routeId]: true }));
      onAudioUpdate({
        payload: { target: 'talkback', targetRole: role, route: routeId, active: true },
      });
    },
    [onAudioUpdate, role]
  );

  const handlePressOut = useCallback(
    (routeId: TalkbackRoute) => {
      setActiveRoutes((prev) => {
        if (!prev[routeId]) return prev;
        onAudioUpdate({
          payload: { target: 'talkback', targetRole: role, route: routeId, active: false },
        });
        return { ...prev, [routeId]: false };
      });
    },
    [onAudioUpdate, role]
  );

  return (
    <div className="h-[100dvh] w-screen bg-slate-50 p-2.5 flex flex-col gap-2.5 select-none overflow-hidden">
      <header className="flex items-center justify-between bg-white px-3 py-2 rounded-xl border border-slate-200 shadow-sm shrink-0">
        <div className="flex items-center gap-2">
          <div className={`w-2.5 h-2.5 rounded-full ${isConnected ? 'bg-emerald-500' : 'bg-red-500'}`} />
          <span className={`text-xs font-black px-2.5 py-1 rounded-lg border ${ROLE_BADGE_CLASS[role]}`}>
            {displayName}
          </span>
        </div>
        <button
          onClick={onExit}
          className="text-xs font-bold text-slate-500 hover:text-slate-800 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200"
        >
          Wechseln
        </button>
      </header>

      <main className="flex-1 grid grid-cols-1 gap-2.5 min-h-0">
        {POCKET_BUTTONS.map((btn) => {
          const isActive = Boolean(activeRoutes[btn.id]);
          return (
            <button
              key={btn.id}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                handlePressIn(btn.id);
              }}
              onPointerUp={() => handlePressOut(btn.id)}
              onPointerCancel={() => handlePressOut(btn.id)}
              className={`rounded-2xl border-2 flex flex-col items-center justify-center transition-all duration-75 touch-none ${
                isActive ? btn.active : btn.idle
              }`}
            >
              <span className="text-2xl font-black tracking-tight">{btn.label}</span>
              <span
                className={`text-xs font-bold uppercase tracking-wider mt-1 ${
                  isActive ? 'text-white/95' : 'opacity-50'
                }`}
              >
                {isActive ? '● Auf Sendung' : 'Halten zum Sprechen'}
              </span>
            </button>
          );
        })}
      </main>
    </div>
  );
}