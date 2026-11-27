import { useState, useEffect } from 'react';
import type { AppMode, ClientRole, InstructorNames, MixerState } from '../types/audio';
import { RoomMasterPanel } from './RoomMasterPanel';
import { TalkbackPanel } from './TalkbackPanel';

interface RoomControlProps {
  mode: AppMode;
  role: ClientRole;
  mixerState: MixerState | null;
  instructorNames: InstructorNames;
  onAudioUpdate: (update: any) => void;
}

export function RoomControl({
  mode,
  role,
  mixerState,
  instructorNames,
  onAudioUpdate,
}: RoomControlProps) {
  const [labels, setLabels] = useState<Record<string, string>>({});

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

  return (
    <div className="flex gap-1.5 h-full">
      <RoomMasterPanel
        mixerState={mixerState}
        labels={labels}
        onLabelChange={handleLabelChange}
        onAudioUpdate={onAudioUpdate}
      />
      <TalkbackPanel
        mode={mode}
        role={role}
        mixerState={mixerState}
        instructorNames={instructorNames}
        labels={labels}
        onAudioUpdate={onAudioUpdate}
      />
    </div>
  );
}