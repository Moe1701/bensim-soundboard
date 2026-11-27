import { useState, useCallback } from 'react';
import type {
  AppMode,
  ClientRole,
  InstructorNames,
  InstructorRole,
  MixerState,
  TalkbackRoute,
} from '../types/audio';
import { DEFAULT_INSTRUCTOR_NAMES } from '../utils/constants';

interface TalkbackPanelProps {
  mode: AppMode;
  role: ClientRole;
  mixerState: MixerState | null;
  instructorNames: InstructorNames;
  labels: Record<string, string>;
  onAudioUpdate: (update: any) => void;
}

const TALKBACK_TILES: {
  id: TalkbackRoute;
  targetLabelId?: string;
  defaultLabel: string;
}[] = [
  { id: 'vog', targetLabelId: 'out_vog', defaultLabel: 'Voice of God' },
  { id: 'pat1', targetLabelId: 'out_pat1', defaultLabel: 'Patient 1' },
  { id: 'pat2', targetLabelId: 'out_pat2', defaultLabel: 'Patient 2' },
  { id: 'room', defaultLabel: 'Raum-Intercom' },
];

const REGIE_MIC_BUTTONS: {
  role: InstructorRole;
  dot: string;
  active: string;
}[] = [
  {
    role: 'instructor-1',
    dot: 'bg-blue-600',
    active: 'bg-blue-600 border-blue-700 text-white shadow-inner scale-[0.98]',
  },
  {
    role: 'instructor-2',
    dot: 'bg-emerald-600',
    active: 'bg-emerald-600 border-emerald-700 text-white shadow-inner scale-[0.98]',
  },
  {
    role: 'instructor-3',
    dot: 'bg-amber-500',
    active: 'bg-amber-500 border-amber-600 text-white shadow-inner scale-[0.98]',
  },
];

export function TalkbackPanel({
  mode,
  role,
  mixerState,
  instructorNames,
  labels,
  onAudioUpdate,
}: TalkbackPanelProps) {
  const [activePttKeys, setActivePttKeys] = useState<Record<string, boolean>>({});
  const [talkbackMode, setTalkbackMode] = useState<'ptt' | 'latch'>('ptt');

  const handlePttStart = useCallback(
    (routeId: TalkbackRoute, targetRole: InstructorRole) => {
      const key = `${routeId}:${targetRole}`;
      setActivePttKeys((prev) => ({ ...prev, [key]: true }));
      onAudioUpdate({
        payload: { target: 'talkback', targetRole, route: routeId, active: true },
      });
    },
    [onAudioUpdate]
  );

  const handlePttStop = useCallback(
    (routeId: TalkbackRoute, targetRole: InstructorRole) => {
      const key = `${routeId}:${targetRole}`;
      setActivePttKeys((prev) => {
        if (!prev[key]) return prev;
        onAudioUpdate({
          payload: { target: 'talkback', targetRole, route: routeId, active: false },
        });
        return { ...prev, [key]: false };
      });
    },
    [onAudioUpdate]
  );

  const handleLatchToggle = (routeId: TalkbackRoute | null) => {
    onAudioUpdate({ payload: { target: 'talkback_latch', route: routeId } });
  };

  const activeLatchRoute = mixerState?.latchRoute ?? null;

  return (
    <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-2 w-[62%] flex flex-col min-h-0">
      <div className="flex items-center justify-between mb-1.5 shrink-0 gap-2">
        <h2 className="text-xs font-extrabold text-slate-700 tracking-wide uppercase leading-none flex items-center gap-1.5">
          <span>🎙️</span> Zone C: Talkback
        </h2>

        {mode === 'regie' && (
          <div className="flex items-center gap-1.5">
            {activeLatchRoute && (
              <button
                onClick={() => handleLatchToggle(null)}
                className="px-2.5 py-0.5 rounded bg-red-600 hover:bg-red-700 text-white text-[11px] font-black uppercase tracking-wider animate-pulse"
              >
                ✕ Alle Mics zu
              </button>
            )}
            <div className="flex items-center bg-slate-100 p-0.5 rounded-md border border-slate-200">
              <button
                onClick={() => setTalkbackMode('ptt')}
                className={`px-2.5 py-0.5 rounded text-[11px] font-black transition-colors ${
                  talkbackMode === 'ptt'
                    ? 'bg-slate-800 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Einzel-PTT
              </button>
              <button
                onClick={() => setTalkbackMode('latch')}
                className={`px-2.5 py-0.5 rounded text-[11px] font-black transition-colors ${
                  talkbackMode === 'latch'
                    ? 'bg-red-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Offen (Alle Mics)
              </button>
            </div>
          </div>
        )}
      </div>

      {mode === 'regie' ? (
        talkbackMode === 'ptt' ? (
          <div className="grid grid-cols-2 gap-2 flex-1 min-h-0">
            {TALKBACK_TILES.map((tile) => {
              const title =
                (tile.targetLabelId && labels[tile.targetLabelId]) || tile.defaultLabel;
              return (
                <div
                  key={tile.id}
                  className="rounded-xl border border-slate-200 bg-white p-2 flex flex-col justify-between gap-2 min-h-0"
                >
                  <div className="text-sm font-black text-slate-900 tracking-tight leading-none text-center truncate">
                    {title}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 flex-1 min-h-0">
                    {REGIE_MIC_BUTTONS.map((mic) => {
                      const isActive = Boolean(activePttKeys[`${tile.id}:${mic.role}`]);
                      const btnLabel =
                        instructorNames[mic.role] || DEFAULT_INSTRUCTOR_NAMES[mic.role];

                      return (
                        <button
                          key={mic.role}
                          onPointerDown={(e) => {
                            e.currentTarget.setPointerCapture(e.pointerId);
                            handlePttStart(tile.id, mic.role);
                          }}
                          onPointerUp={() => handlePttStop(tile.id, mic.role)}
                          onPointerCancel={() => handlePttStop(tile.id, mic.role)}
                          className={`rounded-lg border font-black text-sm px-1.5 transition-all duration-75 select-none touch-none flex items-center justify-center gap-1.5 ${
                            isActive
                              ? mic.active
                              : 'bg-slate-50/70 border-slate-300 text-slate-800 hover:bg-slate-100 hover:border-slate-400 shadow-sm'
                          }`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              isActive ? 'bg-white' : mic.dot
                            }`}
                          />
                          <span className="truncate">{btnLabel}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 flex-1 min-h-0">
            {TALKBACK_TILES.map((tile) => {
              const title =
                (tile.targetLabelId && labels[tile.targetLabelId]) || tile.defaultLabel;
              const isOpen = activeLatchRoute === tile.id;

              return (
                <button
                  key={tile.id}
                  onClick={() => handleLatchToggle(tile.id)}
                  className={`rounded-xl border-2 flex flex-col items-center justify-center transition-all select-none px-2 ${
                    isOpen
                      ? 'bg-red-600 border-red-700 text-white shadow-inner ring-2 ring-red-300'
                      : 'bg-white border-slate-300 text-slate-900 hover:bg-slate-50 hover:border-slate-400 shadow-sm'
                  }`}
                >
                  <div className="text-lg font-black tracking-tight">{title}</div>
                  <div
                    className={`text-[11px] mt-1 font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                      isOpen ? 'bg-black/20 text-white' : 'text-slate-500'
                    }`}
                  >
                    {isOpen ? '● Alle Mics offen' : 'Klicken zum Öffnen'}
                  </div>
                </button>
              );
            })}
          </div>
        )
      ) : (
        <div className="grid grid-cols-2 gap-2 flex-1 min-h-0">
          {TALKBACK_TILES.map((tile) => {
            const myRole = role as InstructorRole;
            const isActive = Boolean(activePttKeys[`${tile.id}:${myRole}`]);
            const title =
              (tile.targetLabelId && labels[tile.targetLabelId]) || tile.defaultLabel;

            return (
              <button
                key={tile.id}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  handlePttStart(tile.id, myRole);
                }}
                onPointerUp={() => handlePttStop(tile.id, myRole)}
                onPointerCancel={() => handlePttStop(tile.id, myRole)}
                className={`flex flex-col items-center justify-center rounded-xl border-2 transition-all duration-75 select-none touch-none px-2 ${
                  isActive
                    ? 'bg-indigo-600 border-indigo-700 text-white shadow-inner scale-[0.98]'
                    : 'bg-white border-slate-300 text-slate-900 hover:bg-slate-50 hover:border-slate-400 shadow-sm'
                }`}
              >
                <div className="text-lg md:text-xl font-black tracking-tight">{title}</div>
                {isActive && (
                  <div className="text-[11px] mt-1 font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-black/20 text-white">
                    ● Auf Sendung
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}