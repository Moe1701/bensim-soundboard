import type { InstructorNames, InstructorRole, MixerState } from '../types/audio';
import { DEFAULT_INSTRUCTOR_NAMES, getShortTrainerName } from '../utils/constants';
import { VerticalFader, type FaderAccent } from './VerticalFader';

interface InEarMasterColumnProps {
  showTripleMaster: boolean;
  displayInstructor: InstructorRole;
  mixerState: MixerState | null;
  instructorNames: InstructorNames;
  onMasterVolume: (role: InstructorRole, value: number) => void;
  onMasterMute: (role: InstructorRole, currentMuted: boolean) => void;
}

const MASTER_ROLES: { id: InstructorRole; accent: FaderAccent; badge: string }[] = [
  { id: 'instructor-1', accent: 'blue', badge: 'text-blue-700' },
  { id: 'instructor-2', accent: 'emerald', badge: 'text-emerald-700' },
  { id: 'instructor-3', accent: 'amber', badge: 'text-amber-700' },
];

export function InEarMasterColumn({
  showTripleMaster,
  displayInstructor,
  mixerState,
  instructorNames,
  onMasterVolume,
  onMasterMute,
}: InEarMasterColumnProps) {
  if (showTripleMaster) {
    return (
      <div className="flex flex-col bg-slate-50 border border-slate-300 rounded-lg p-1.5 h-full min-h-0 ml-0.5">
        <div className="text-center mb-1 shrink-0">
          <div className="text-xs font-black text-slate-900 tracking-tight leading-tight">
            MASTER
          </div>
          <div className="text-[10px] font-bold text-slate-500 uppercase leading-tight">
            Ohr T1–T3
          </div>
        </div>

        <div className="grid grid-cols-3 gap-0.5 flex-1 min-h-0">
          {MASTER_ROLES.map((m) => {
            const mState = mixerState?.instructors[m.id]?.master || {
              volume: 75,
              mute: false,
            };
            const shortLabel = getShortTrainerName(m.id, instructorNames);
            const fullLabel = instructorNames[m.id] || DEFAULT_INSTRUCTOR_NAMES[m.id];

            return (
              <div key={m.id} className="flex flex-col items-center h-full min-h-0">
                <div
                  title={fullLabel}
                  className={`text-[10px] font-black leading-none mb-0.5 w-full text-center truncate ${m.badge}`}
                >
                  {shortLabel}
                </div>
                <div className="flex-1 w-full min-h-0">
                  <VerticalFader
                    value={mState.volume}
                    onChange={(val) => onMasterVolume(m.id, val)}
                    isMuted={mState.mute}
                    accentColor={m.accent}
                    compact
                    showValue={false}
                    ariaLabel={`Master ${fullLabel}`}
                  />
                </div>
                <button
                  onClick={() => onMasterMute(m.id, mState.mute)}
                  title={`Mute ${fullLabel}`}
                  className={`w-full text-[11px] font-black py-1 rounded border mt-1 transition-colors ${
                    mState.mute
                      ? 'bg-red-600 text-white border-red-700'
                      : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-100 shadow-sm'
                  }`}
                >
                  M
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const activeMaster = mixerState?.instructors[displayInstructor]?.master || {
    volume: 75,
    mute: false,
  };
  const displayTrainerName =
    instructorNames[displayInstructor] || DEFAULT_INSTRUCTOR_NAMES[displayInstructor];

  return (
    <div className="flex flex-col items-center bg-slate-50 border border-slate-300 rounded-lg p-1.5 h-full min-h-0 ml-0.5">
      <div className="w-full text-center mb-1 shrink-0">
        <div className="text-sm font-black text-slate-900 tracking-tight leading-tight">
          MASTER
        </div>
        <div className="w-full text-[11px] text-center mt-0.5 py-0.5 font-bold text-slate-600 leading-tight truncate">
          {displayTrainerName}
        </div>
      </div>

      <div className="flex-1 w-full min-h-0">
        <VerticalFader
          value={activeMaster.volume}
          onChange={(val) => onMasterVolume(displayInstructor, val)}
          isMuted={activeMaster.mute}
          accentColor="slate"
          ariaLabel={`In-Ear Master ${displayTrainerName}`}
        />
      </div>

      <div className="w-full shrink-0 mt-1.5">
        <button
          onClick={() => onMasterMute(displayInstructor, activeMaster.mute)}
          className={`w-full text-xs font-black py-1.5 rounded-md border transition-colors ${
            activeMaster.mute
              ? 'bg-red-600 text-white border-red-700 shadow-inner'
              : 'bg-slate-800 border-slate-900 text-white hover:bg-slate-700'
          }`}
        >
          MUTE
        </button>
      </div>
    </div>
  );
}