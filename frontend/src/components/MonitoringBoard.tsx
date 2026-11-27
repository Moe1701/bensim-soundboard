import { useState, useEffect } from 'react';
import type {
  AppMode,
  ClientRole,
  InstructorNames,
  InstructorRole,
  MixerState,
  RegieFocus,
} from '../types/audio';
import { DEFAULT_INSTRUCTOR_NAMES } from '../utils/constants';
import { VerticalFader, type FaderAccent } from './VerticalFader';
import { InEarMasterColumn } from './InEarMasterColumn';

interface MonitoringBoardProps {
  mode: AppMode;
  role: ClientRole;
  regieFocus: RegieFocus;
  mixerState: MixerState | null;
  instructorNames: InstructorNames;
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

const FOCUS_THEME: Record<
  RegieFocus,
  { border: string; accent: FaderAccent; dot: string }
> = {
  all: { border: 'border-slate-200', accent: 'indigo', dot: 'text-indigo-600' },
  'instructor-1': { border: 'border-blue-400', accent: 'blue', dot: 'text-blue-600' },
  'instructor-2': { border: 'border-emerald-400', accent: 'emerald', dot: 'text-emerald-600' },
  'instructor-3': { border: 'border-amber-400', accent: 'amber', dot: 'text-amber-600' },
};

export function MonitoringBoard({
  mode,
  role,
  regieFocus,
  mixerState,
  instructorNames,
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

  const effectiveTargetRole: RegieFocus =
    mode === 'regie' ? regieFocus : (role as InstructorRole);

  const displayInstructor: InstructorRole =
    effectiveTargetRole === 'all' ? 'instructor-1' : effectiveTargetRole;

  const activeMix = mixerState?.instructors[displayInstructor];
  const theme = mode === 'regie' ? FOCUS_THEME[regieFocus] : FOCUS_THEME['instructor-1'];

  const displayTrainerName =
    instructorNames[displayInstructor] || DEFAULT_INSTRUCTOR_NAMES[displayInstructor];

  const zoneSubtitle =
    mode === 'regie'
      ? regieFocus === 'all'
        ? 'Alle 3 Trainer synchron'
        : `Einzel-Mix: ${displayTrainerName}`
      : `In-Ear: ${displayTrainerName}`;

  const handleVolumeChange = (id: string, value: number) => {
    onAudioUpdate({
      payload: { target: 'channel', targetRole: effectiveTargetRole, id, property: 'volume', value },
    });
  };

  const toggleMute = (id: string, currentMuted: boolean) => {
    onAudioUpdate({
      payload: { target: 'channel', targetRole: effectiveTargetRole, id, property: 'mute', value: !currentMuted },
    });
  };

  const toggleSolo = (id: string, currentSolo: boolean) => {
    onAudioUpdate({
      payload: { target: 'channel', targetRole: effectiveTargetRole, id, property: 'solo', value: !currentSolo },
    });
  };

  const handleMasterVolume = (targetInstructor: InstructorRole, value: number) => {
    onAudioUpdate({
      payload: { target: 'inear_master', targetRole: targetInstructor, property: 'volume', value },
    });
  };

  const handleMasterMute = (targetInstructor: InstructorRole, currentMuted: boolean) => {
    onAudioUpdate({
      payload: { target: 'inear_master', targetRole: targetInstructor, property: 'mute', value: !currentMuted },
    });
  };

  return (
    <div
      className={`bg-white rounded-lg shadow-sm border p-2 h-full flex flex-col transition-colors ${
        mode === 'regie' ? theme.border : 'border-slate-200'
      }`}
    >
      <div className="flex items-center justify-between mb-1.5 shrink-0">
        <h2 className="text-xs font-extrabold text-slate-700 tracking-wide uppercase leading-none">
          <span className={`${theme.dot} mr-1.5`}>■</span>Zone A: Monitoring Mix —{' '}
          <span className="text-slate-900">{zoneSubtitle}</span>
        </h2>
      </div>

      <div className="grid grid-cols-5 lg:grid-cols-11 gap-1.5 flex-1 min-h-0">
        {INPUT_CHANNELS.map((ch) => {
          const chState = activeMix?.channels[ch.id] || { volume: 75, mute: false, solo: false };

          return (
            <div
              key={ch.id}
              className={`flex flex-col items-center border rounded-lg p-1.5 h-full min-h-0 transition-colors ${
                chState.solo
                  ? 'border-amber-400 bg-amber-50/60'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <div className="w-full text-center mb-1 shrink-0">
                <div className="text-sm font-black text-slate-900 tracking-tight leading-tight">
                  {ch.label}
                </div>
                <input
                  type="text"
                  value={labels[ch.id] || ''}
                  onChange={(e) => handleLabelChange(ch.id, e.target.value)}
                  placeholder="Wer?"
                  className="w-full text-[11px] text-center bg-transparent border-b border-slate-200 mt-0.5 px-1 py-0.5 focus:outline-none focus:border-indigo-500 focus:bg-slate-50 placeholder:text-slate-400 font-bold text-slate-900 transition-colors"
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
                  className={`text-xs font-black py-1.5 rounded-md border transition-colors ${
                    chState.mute
                      ? 'bg-red-600 text-white border-red-700 shadow-inner'
                      : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100 shadow-sm'
                  }`}
                >
                  M
                </button>
                <button
                  onClick={() => toggleSolo(ch.id, chState.solo)}
                  title="Solo"
                  className={`text-xs font-black py-1.5 rounded-md border transition-colors ${
                    chState.solo
                      ? 'bg-amber-500 text-white border-amber-600 shadow-inner'
                      : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100 shadow-sm'
                  }`}
                >
                  S
                </button>
              </div>
            </div>
          );
        })}

        <InEarMasterColumn
          showTripleMaster={mode === 'regie' && regieFocus === 'all'}
          displayInstructor={displayInstructor}
          mixerState={mixerState}
          instructorNames={instructorNames}
          onMasterVolume={handleMasterVolume}
          onMasterMute={handleMasterMute}
        />
      </div>
    </div>
  );
}