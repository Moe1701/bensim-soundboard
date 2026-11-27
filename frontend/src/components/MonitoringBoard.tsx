import { useState, useEffect } from 'react';
import type { AppMode, ClientRole, InstructorRole, MixerState, RegieFocus } from '../types/audio';
import { VerticalFader, type FaderAccent } from './VerticalFader';

interface MonitoringBoardProps {
  mode: AppMode;
  role: ClientRole;
  regieFocus: RegieFocus;
  mixerState: MixerState | null;
  onAudioUpdate: (update: any) => void;
}

const INPUT_CHANNELS = [
  { id: 'tn1', label: 'TN 1' },
  { id: 'tn2', label: 'TN 2' },
  { id: 'tn3', label: 'TN 3' },
  { id: 'tn4', label: 'TN 4' },
  { id: 'tn5', label: 'TN 5' },
  { id: 'tn6', label: 'TN 6' },
  { id: 'tn7', label: 'TN 7' },
  { id: 'tn8', label: 'TN 8' },
  { id: 'raumL', label: 'Raum L' },
  { id: 'raumR', label: 'Raum R' },
];

const MASTER_ROLES: { id: InstructorRole; short: string; accent: FaderAccent; badge: string }[] = [
  { id: 'instructor-1', short: 'I1', accent: 'blue', badge: 'text-blue-700' },
  { id: 'instructor-2', short: 'I2', accent: 'emerald', badge: 'text-emerald-700' },
  { id: 'instructor-3', short: 'I3', accent: 'amber', badge: 'text-amber-700' },
];

const FOCUS_THEME: Record<
  RegieFocus,
  { border: string; accent: FaderAccent; dot: string; subtitle: string }
> = {
  all: {
    border: 'border-indigo-200',
    accent: 'indigo',
    dot: 'text-indigo-500',
    subtitle: 'Alle 3 Instruktoren synchron',
  },
  'instructor-1': {
    border: 'border-blue-300',
    accent: 'blue',
    dot: 'text-blue-500',
    subtitle: 'Einzel-Mix: Instruktor 1',
  },
  'instructor-2': {
    border: 'border-emerald-300',
    accent: 'emerald',
    dot: 'text-emerald-500',
    subtitle: 'Einzel-Mix: Instruktor 2',
  },
  'instructor-3': {
    border: 'border-amber-300',
    accent: 'amber',
    dot: 'text-amber-500',
    subtitle: 'Einzel-Mix: Instruktor 3',
  },
};

export function MonitoringBoard({
  mode,
  role,
  regieFocus,
  mixerState,
  onAudioUpdate,
}: MonitoringBoardProps) {
  const [labels, setLabels] = useState<Record<string, string>>({});

  useEffect(() => {
    const savedLabels = localStorage.getItem('bensim_labels_inear');
    if (savedLabels) {
      try {
        setLabels(JSON.parse(savedLabels));
      } catch (e) {}
    }
  }, []);

  const handleLabelChange = (id: string, text: string) => {
    const newLabels = { ...labels, [id]: text };
    setLabels(newLabels);
    localStorage.setItem('bensim_labels_inear', JSON.stringify(newLabels));
  };

  // Ziel-Rolle für Befehle (im Regie-Modus 'all' oder 'instructor-X', im Tablet-Modus die eigene Rolle)
  const effectiveTargetRole: RegieFocus =
    mode === 'regie' ? regieFocus : (role as InstructorRole);

  // Welche Daten in den 10 Kanälen angezeigt werden (bei 'all' nehmen wir I1 als Referenz-Anzeige)
  const displayInstructor: InstructorRole =
    effectiveTargetRole === 'all' ? 'instructor-1' : effectiveTargetRole;

  const activeMix = mixerState?.instructors[displayInstructor];
  const theme = mode === 'regie' ? FOCUS_THEME[regieFocus] : FOCUS_THEME['instructor-1'];

  const handleVolumeChange = (id: string, value: number) => {
    onAudioUpdate({
      payload: {
        target: 'channel',
        targetRole: effectiveTargetRole,
        id,
        property: 'volume',
        value,
      },
    });
  };

  const toggleMute = (id: string, currentMuted: boolean) => {
    onAudioUpdate({
      payload: {
        target: 'channel',
        targetRole: effectiveTargetRole,
        id,
        property: 'mute',
        value: !currentMuted,
      },
    });
  };

  const toggleSolo = (id: string, currentSolo: boolean) => {
    onAudioUpdate({
      payload: {
        target: 'channel',
        targetRole: effectiveTargetRole,
        id,
        property: 'solo',
        value: !currentSolo,
      },
    });
  };

  const handleMasterVolume = (targetInstructor: InstructorRole, value: number) => {
    onAudioUpdate({
      payload: {
        target: 'inear_master',
        targetRole: targetInstructor,
        property: 'volume',
        value,
      },
    });
  };

  const handleMasterMute = (targetInstructor: InstructorRole, currentMuted: boolean) => {
    onAudioUpdate({
      payload: {
        target: 'inear_master',
        targetRole: targetInstructor,
        property: 'mute',
        value: !currentMuted,
      },
    });
  };

  const showTripleMaster = mode === 'regie' && regieFocus === 'all';

  return (
    <div
      className={`bg-white rounded-lg shadow-sm border-2 p-2 h-full flex flex-col transition-colors ${
        mode === 'regie' ? theme.border : 'border-slate-200'
      }`}
    >
      <div className="flex items-center justify-between mb-1.5 shrink-0">
        <h2 className="text-[11px] font-bold text-slate-500 tracking-wide uppercase leading-none">
          <span className={`${theme.dot} mr-1`}>■</span> Zone A: Monitoring Mix —{' '}
          <span className="text-slate-700">
            {mode === 'regie' ? theme.subtitle : 'Dein In-Ear'}
          </span>
        </h2>
      </div>

      <div className="grid grid-cols-5 lg:grid-cols-11 gap-1.5 flex-1 min-h-0">
        {INPUT_CHANNELS.map((ch) => {
          const chState = activeMix?.channels[ch.id] || { volume: 0, mute: false, solo: false };

          return (
            <div
              key={ch.id}
              className={`flex flex-col items-center bg-slate-50/50 border rounded-lg p-1.5 h-full min-h-0 transition-colors ${
                chState.solo ? 'border-amber-300 bg-amber-50/50' : 'border-slate-200'
              }`}
            >
              <div className="w-full text-center mb-1 shrink-0">
                <div className="text-xs font-black text-slate-800 tracking-tight leading-tight">
                  {ch.label}
                </div>
                <input
                  type="text"
                  value={labels[ch.id] || ''}
                  onChange={(e) => handleLabelChange(ch.id, e.target.value)}
                  placeholder="Wer?"
                  className="w-full text-[10px] text-center bg-white border border-slate-200 rounded mt-0.5 px-1 py-0.5 focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400 placeholder:text-slate-300 font-bold"
                />
              </div>

              <div className="flex-1 w-full min-h-0">
                <VerticalFader
                  value={chState.volume}
                  onChange={(val) => handleVolumeChange(ch.id, val)}
                  isMuted={chState.mute}
                  accentColor={theme.accent}
                  ariaLabel={`${ch.label} Lautstärke`}
                />
              </div>

              <div className="grid grid-cols-2 gap-1 w-full shrink-0 mt-1.5">
                <button
                  onClick={() => toggleMute(ch.id, chState.mute)}
                  title="Mute"
                  className={`text-[11px] font-black py-1.5 rounded-md border transition-colors ${
                    chState.mute
                      ? 'bg-red-100 text-red-700 border-red-400 shadow-inner'
                      : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  M
                </button>
                <button
                  onClick={() => toggleSolo(ch.id, chState.solo)}
                  title="Solo"
                  className={`text-[11px] font-black py-1.5 rounded-md border transition-colors ${
                    chState.solo
                      ? 'bg-amber-100 text-amber-700 border-amber-400 shadow-inner'
                      : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  S
                </button>
              </div>
            </div>
          );
        })}

        {/* --- SPALTE 11: 3-FACH-MASTER (Regie ALLE) ODER EINZEL-MASTER --- */}
        {showTripleMaster ? (
          <div className="flex flex-col bg-slate-100/80 border-2 border-slate-200 rounded-lg p-1.5 h-full min-h-0 ml-0.5 shadow-sm">
            <div className="text-center mb-1 shrink-0">
              <div className="text-[11px] font-black text-slate-800 tracking-tight leading-tight">
                MASTER
              </div>
              <div className="text-[9px] font-bold text-slate-400 uppercase leading-tight">
                Ohr I1–I3
              </div>
            </div>

            <div className="grid grid-cols-3 gap-0.5 flex-1 min-h-0">
              {MASTER_ROLES.map((m) => {
                const mState = mixerState?.instructors[m.id]?.master || {
                  volume: 75,
                  mute: false,
                };
                return (
                  <div key={m.id} className="flex flex-col items-center h-full min-h-0">
                    <div className={`text-[10px] font-black leading-none mb-0.5 ${m.badge}`}>
                      {m.short}
                    </div>
                    <div className="flex-1 w-full min-h-0">
                      <VerticalFader
                        value={mState.volume}
                        onChange={(val) => handleMasterVolume(m.id, val)}
                        isMuted={mState.mute}
                        accentColor={m.accent}
                        compact
                        showValue={false}
                        ariaLabel={`Master ${m.short}`}
                      />
                    </div>
                    <button
                      onClick={() => handleMasterMute(m.id, mState.mute)}
                      title={`Mute ${m.short}`}
                      className={`w-full text-[10px] font-black py-1 rounded border mt-1 transition-colors ${
                        mState.mute
                          ? 'bg-red-500 text-white border-red-600'
                          : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-200'
                      }`}
                    >
                      M
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center bg-slate-100/80 border-2 border-slate-200 rounded-lg p-1.5 h-full min-h-0 ml-0.5 shadow-sm">
            <div className="w-full text-center mb-1 shrink-0">
              <div className="text-xs font-black text-slate-800 tracking-tight leading-tight">
                MASTER
              </div>
              <div className="w-full text-[10px] text-center mt-0.5 py-0.5 font-bold text-slate-400 uppercase leading-tight">
                {displayInstructor === 'instructor-1'
                  ? 'Ohr I1'
                  : displayInstructor === 'instructor-2'
                  ? 'Ohr I2'
                  : 'Ohr I3'}
              </div>
            </div>

            <div className="flex-1 w-full min-h-0">
              <VerticalFader
                value={activeMix?.master.volume ?? 75}
                onChange={(val) => handleMasterVolume(displayInstructor, val)}
                isMuted={activeMix?.master.mute ?? false}
                accentColor="slate"
                ariaLabel="In-Ear Master Lautstärke"
              />
            </div>

            <div className="w-full shrink-0 mt-1.5">
              <button
                onClick={() =>
                  handleMasterMute(displayInstructor, activeMix?.master.mute ?? false)
                }
                className={`w-full text-[11px] font-black py-1.5 rounded-md border transition-colors ${
                  activeMix?.master.mute
                    ? 'bg-red-500 text-white border-red-600 shadow-inner'
                    : 'bg-slate-800 border-slate-900 text-white hover:bg-slate-700'
                }`}
              >
                MUTE
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}