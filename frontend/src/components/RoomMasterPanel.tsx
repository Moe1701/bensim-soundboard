import type { MixerState } from '../types/audio';
import { VerticalFader } from './VerticalFader';

interface RoomMasterPanelProps {
  mixerState: MixerState | null;
  labels: Record<string, string>;
  onLabelChange: (id: string, text: string) => void;
  onAudioUpdate: (update: any) => void;
}

const MASTER_OUTPUTS = [
  { id: 'out_vog', defaultLabel: 'Voice of God' },
  { id: 'out_pat1', defaultLabel: 'Patient 1' },
  { id: 'out_pat2', defaultLabel: 'Patient 2' },
  { id: 'out_sound', defaultLabel: 'Soundboard' },
];

export function RoomMasterPanel({
  mixerState,
  labels,
  onLabelChange,
  onAudioUpdate,
}: RoomMasterPanelProps) {
  const handleVolumeChange = (id: string, value: number) => {
    onAudioUpdate({ payload: { target: 'master', id, property: 'volume', value } });
  };

  const toggleMute = (id: string, currentMuted: boolean) => {
    onAudioUpdate({ payload: { target: 'master', id, property: 'mute', value: !currentMuted } });
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-2 w-[38%] flex flex-col min-h-0">
      <h2 className="text-xs font-extrabold text-slate-700 tracking-wide uppercase mb-1.5 shrink-0 leading-none">
        <span className="text-emerald-600 mr-1.5">■</span>Zone B: Raum-Ausgabe
      </h2>

      <div className="grid grid-cols-4 gap-1.5 flex-1 min-h-0">
        {MASTER_OUTPUTS.map((out) => {
          const mState = mixerState?.roomMasters[out.id] || { volume: 75, mute: false };

          return (
            <div
              key={out.id}
              className="flex flex-col items-center bg-white border border-slate-200 rounded-lg p-1.5 h-full min-h-0"
            >
              <div className="w-full text-center mb-1 shrink-0">
                <div className="text-xs font-black text-slate-900 uppercase tracking-tight leading-tight truncate">
                  {out.defaultLabel}
                </div>
                <input
                  type="text"
                  value={labels[out.id] || ''}
                  onChange={(e) => onLabelChange(out.id, e.target.value)}
                  placeholder="Ziel?"
                  className="w-full text-[11px] text-center bg-transparent border-b border-slate-200 mt-0.5 px-1 py-0.5 focus:outline-none focus:border-emerald-500 focus:bg-slate-50 placeholder:text-slate-400 font-bold text-slate-900 transition-colors"
                />
              </div>

              <div className="flex-1 w-full min-h-0">
                <VerticalFader
                  value={mState.volume}
                  onChange={(val) => handleVolumeChange(out.id, val)}
                  isMuted={mState.mute}
                  accentColor="slate"
                  ariaLabel={`${out.defaultLabel} Lautstärke`}
                />
              </div>

              <button
                onClick={() => toggleMute(out.id, mState.mute)}
                className={`w-full text-xs font-black py-1.5 rounded-md border transition-colors shrink-0 mt-1.5 ${
                  mState.mute
                    ? 'bg-red-600 text-white border-red-700 shadow-inner'
                    : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100 shadow-sm'
                }`}
              >
                MUTE
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}