import { useState, useEffect, useCallback } from 'react';
import type { AppMode, ClientRole, InstructorRole, MixerState, TalkbackRoute } from '../types/audio';
import { VerticalFader } from './VerticalFader';

interface RoomControlProps {
  mode: AppMode;
  role: ClientRole;
  mixerState: MixerState | null;
  onAudioUpdate: (update: any) => void;
}

const MASTER_OUTPUTS = [
  { id: 'out_vog', defaultLabel: 'Voice of God' },
  { id: 'out_pat1', defaultLabel: 'Patient 1' },
  { id: 'out_pat2', defaultLabel: 'Patient 2' },
  { id: 'out_sound', defaultLabel: 'Soundboard' },
];

const TALKBACK_TILES: { id: TalkbackRoute; targetLabelId?: string; defaultLabel: string; cardBg: string }[] = [
  { id: 'vog', targetLabelId: 'out_vog', defaultLabel: 'Voice of God', cardBg: 'bg-purple-50/70 border-purple-200' },
  { id: 'pat1', targetLabelId: 'out_pat1', defaultLabel: 'Patient 1', cardBg: 'bg-emerald-50/70 border-emerald-200' },
  { id: 'pat2', targetLabelId: 'out_pat2', defaultLabel: 'Patient 2', cardBg: 'bg-teal-50/70 border-teal-200' },
  { id: 'room', defaultLabel: 'Raum-Intercom', cardBg: 'bg-amber-50/70 border-amber-200' },
];

const REGIE_MIC_BUTTONS: {
  role: InstructorRole;
  label: string;
  idle: string;
  active: string;
}[] = [
  {
    role: 'instructor-1',
    label: 'I1',
    idle: 'bg-white border-blue-300 text-blue-700 hover:bg-blue-50',
    active: 'bg-blue-600 border-blue-700 text-white shadow-inner scale-[0.97]',
  },
  {
    role: 'instructor-2',
    label: 'I2',
    idle: 'bg-white border-emerald-300 text-emerald-700 hover:bg-emerald-50',
    active: 'bg-emerald-600 border-emerald-700 text-white shadow-inner scale-[0.97]',
  },
  {
    role: 'instructor-3',
    label: 'I3',
    idle: 'bg-white border-amber-300 text-amber-700 hover:bg-amber-50',
    active: 'bg-amber-500 border-amber-600 text-white shadow-inner scale-[0.97]',
  },
];

const TABLET_PTT_STYLES: Record<TalkbackRoute, { idle: string; active: string }> = {
  vog: {
    idle: 'bg-purple-50 border-purple-200 text-purple-800 hover:bg-purple-100',
    active: 'bg-purple-600 border-purple-700 text-white shadow-inner scale-[0.98]',
  },
  pat1: {
    idle: 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100',
    active: 'bg-emerald-500 border-emerald-600 text-white shadow-inner scale-[0.98]',
  },
  pat2: {
    idle: 'bg-teal-50 border-teal-200 text-teal-800 hover:bg-teal-100',
    active: 'bg-teal-500 border-teal-600 text-white shadow-inner scale-[0.98]',
  },
  room: {
    idle: 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100',
    active: 'bg-amber-500 border-amber-600 text-white shadow-inner scale-[0.98]',
  },
};

export function RoomControl({ mode, role, mixerState, onAudioUpdate }: RoomControlProps) {
  const [labels, setLabels] = useState<Record<string, string>>({});
  const [activePttKeys, setActivePttKeys] = useState<Record<string, boolean>>({});
  // Im Regie-Modus: Umschalter zwischen Einzel-PTT ([I1][I2][I3]) und Offen-Modus (alle Mics auf 1 Ziel)
  const [talkbackMode, setTalkbackMode] = useState<'ptt' | 'latch'>('ptt');

  useEffect(() => {
    const savedLabels = localStorage.getItem('bensim_labels_room');
    if (savedLabels) {
      try {
        setLabels(JSON.parse(savedLabels));
      } catch (e) {}
    }
  }, []);

  const handleLabelChange = (id: string, text: string) => {
    const newLabels = { ...labels, [id]: text };
    setLabels(newLabels);
    localStorage.setItem('bensim_labels_room', JSON.stringify(newLabels));
  };

  const handleVolumeChange = (id: string, value: number) => {
    onAudioUpdate({ payload: { target: 'master', id, property: 'volume', value } });
  };

  const toggleMute = (id: string, currentMuted: boolean) => {
    onAudioUpdate({ payload: { target: 'master', id, property: 'mute', value: !currentMuted } });
  };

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
    onAudioUpdate({
      payload: { target: 'talkback_latch', route: routeId },
    });
  };

  const activeLatchRoute = mixerState?.latchRoute ?? null;

  return (
    <div className="flex gap-1.5 h-full">
      {/* ZONE B: Master Outputs (38% Breite) */}
      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-2 w-[38%] flex flex-col min-h-0">
        <h2 className="text-[11px] font-bold text-slate-500 tracking-wide uppercase mb-1.5 shrink-0 leading-none">
          <span className="text-emerald-500 mr-1">■</span> Zone B: Raum-Ausgabe
        </h2>

        <div className="grid grid-cols-4 gap-1.5 flex-1 min-h-0">
          {MASTER_OUTPUTS.map((out) => {
            const mState = mixerState?.roomMasters[out.id] || { volume: 0, mute: false };

            return (
              <div
                key={out.id}
                className="flex flex-col items-center bg-slate-50/50 border border-slate-200 rounded-lg p-1.5 h-full min-h-0"
              >
                <div className="w-full text-center mb-1 shrink-0">
                  <div className="text-[11px] font-black text-slate-800 uppercase tracking-tight leading-tight truncate">
                    {out.defaultLabel}
                  </div>
                  <input
                    type="text"
                    value={labels[out.id] || ''}
                    onChange={(e) => handleLabelChange(out.id, e.target.value)}
                    placeholder="Ziel?"
                    className="w-full text-[10px] text-center bg-white border border-slate-200 rounded mt-0.5 px-1 py-0.5 focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400 placeholder:text-slate-300 font-bold text-slate-700"
                  />
                </div>

                <div className="flex-1 w-full min-h-0">
                  <VerticalFader
                    value={mState.volume}
                    onChange={(val) => handleVolumeChange(out.id, val)}
                    isMuted={mState.mute}
                    accentColor="emerald"
                    ariaLabel={`${out.defaultLabel} Lautstärke`}
                  />
                </div>

                <button
                  onClick={() => toggleMute(out.id, mState.mute)}
                  className={`w-full text-[11px] font-black py-1.5 rounded-md border transition-colors shrink-0 mt-1.5 ${
                    mState.mute
                      ? 'bg-red-100 text-red-700 border-red-400 shadow-inner'
                      : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  MUTE
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* ZONE C: Talkback Matrix (62% Breite) */}
      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-2 w-[62%] flex flex-col min-h-0">
        <div className="flex items-center justify-between mb-1.5 shrink-0 gap-2">
          <h2 className="text-[11px] font-bold text-slate-500 tracking-wide uppercase leading-none flex items-center gap-1">
            <span>🎙️</span> Zone C: Talkback
          </h2>

          {/* Modus-Umschalter nur im Regie-Modus */}
          {mode === 'regie' && (
            <div className="flex items-center gap-1.5">
              {activeLatchRoute && (
                <button
                  onClick={() => handleLatchToggle(null)}
                  className="px-2 py-0.5 rounded bg-red-600 hover:bg-red-700 text-white text-[10px] font-black uppercase tracking-wider animate-pulse"
                >
                  ✕ Alle Mics zu
                </button>
              )}
              <div className="flex items-center bg-slate-100 p-0.5 rounded-md border border-slate-200">
                <button
                  onClick={() => setTalkbackMode('ptt')}
                  className={`px-2 py-0.5 rounded text-[10px] font-black transition-colors ${
                    talkbackMode === 'ptt'
                      ? 'bg-white text-slate-800 shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  Einzel-PTT
                </button>
                <button
                  onClick={() => setTalkbackMode('latch')}
                  className={`px-2 py-0.5 rounded text-[10px] font-black transition-colors ${
                    talkbackMode === 'latch'
                      ? 'bg-red-600 text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  Offen (Alle Mics)
                </button>
              </div>
            </div>
          )}
        </div>

        {/* REGIE-MODUS: Einzel-PTT ([I1][I2][I3]) ODER Offen-Modus (Latch) */}
        {mode === 'regie' ? (
          talkbackMode === 'ptt' ? (
            <div className="grid grid-cols-2 gap-2 flex-1 min-h-0">
              {TALKBACK_TILES.map((tile) => {
                const title =
                  (tile.targetLabelId && labels[tile.targetLabelId]) || tile.defaultLabel;
                return (
                  <div
                    key={tile.id}
                    className={`rounded-xl border-2 p-2 flex flex-col justify-between gap-1.5 min-h-0 ${tile.cardBg}`}
                  >
                    <div className="text-sm font-black text-slate-800 tracking-tight leading-none text-center truncate">
                      {title}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 flex-1 min-h-0">
                      {REGIE_MIC_BUTTONS.map((mic) => {
                        const isActive = Boolean(activePttKeys[`${tile.id}:${mic.role}`]);
                        return (
                          <button
                            key={mic.role}
                            onPointerDown={(e) => {
                              e.currentTarget.setPointerCapture(e.pointerId);
                              handlePttStart(tile.id, mic.role);
                            }}
                            onPointerUp={() => handlePttStop(tile.id, mic.role)}
                            onPointerCancel={() => handlePttStop(tile.id, mic.role)}
                            className={`rounded-lg border-2 font-black text-base transition-all duration-75 select-none touch-none flex items-center justify-center ${
                              isActive ? mic.active : mic.idle
                            }`}
                          >
                            {mic.label}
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
                        : `${tile.cardBg} text-slate-800 hover:brightness-95`
                    }`}
                  >
                    <div className="text-lg font-black tracking-tight">{title}</div>
                    <div
                      className={`text-[10px] mt-1 font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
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
          /* TABLET-MODUS: Klassische 4 große PTT-Flächen für die eigene Rolle */
          <div className="grid grid-cols-2 gap-2 flex-1 min-h-0">
            {TALKBACK_TILES.map((tile) => {
              const myRole = role as InstructorRole;
              const isActive = Boolean(activePttKeys[`${tile.id}:${myRole}`]);
              const style = TABLET_PTT_STYLES[tile.id];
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
                    isActive ? style.active : style.idle
                  }`}
                >
                  <div className="text-lg md:text-xl font-black tracking-tight">{title}</div>
                  {isActive && (
                    <div className="text-[10px] mt-1 font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-black/20 text-white">
                      ● Auf Sendung
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}