import { useState } from 'react';
import type { ClientSession, InstructorRole, RegieFocus } from './types/audio';
import { DEFAULT_INSTRUCTOR_NAMES } from './utils/constants';
import { Header } from './components/Header';
import { MonitoringBoard } from './components/MonitoringBoard';
import { RoleSelector } from './components/RoleSelector';
import { RoomControl } from './components/RoomControl';
import { PocketTalkback } from './components/PocketTalkback';
import { useOscConnection } from './hooks/useOscConnection';

export default function App() {
  const [session, setSession] = useState<ClientSession | null>(null);
  const [regieFocus, setRegieFocus] = useState<RegieFocus>('all');

  const {
    isConnected,
    mixerState,
    sendAudioUpdate,
    updateInstructorName,
    claimVideoMaster,
  } = useOscConnection(session?.role ?? null);

  const instructorNames = mixerState?.instructorNames ?? DEFAULT_INSTRUCTOR_NAMES;

  if (!session) {
    return <RoleSelector onSelectSession={setSession} />;
  }

  // Betriebsart 3: Handy / Pocket-PTT
  if (session.mode === 'pocket-ptt') {
    return (
      <PocketTalkback
        role={session.role as InstructorRole}
        instructorNames={instructorNames}
        isConnected={isConnected}
        onAudioUpdate={sendAudioUpdate}
        onExit={() => setSession(null)}
      />
    );
  }

  // Betriebsart 1 (Regie-Cockpit) & Betriebsart 2 (Tablet Vollansicht)
  return (
    <div className="h-screen w-screen bg-slate-50 text-slate-800 p-1.5 flex flex-col font-sans select-none overflow-hidden gap-1.5">
      <Header
        role={session.role}
        mode={session.mode}
        regieFocus={regieFocus}
        onChangeRegieFocus={setRegieFocus}
        instructorNames={instructorNames}
        onUpdateInstructorName={updateInstructorName}
        isConnected={isConnected}
        onClaimVideoMaster={() =>
          claimVideoMaster(
            session.mode === 'regie'
              ? regieFocus === 'all'
                ? 'instructor-1'
                : regieFocus
              : session.role
          )
        }
        onExitSession={() => setSession(null)}
      />

      {/* OBERE HÄLFTE: Zone A (In-Ear) */}
      <div className="flex-[58] min-h-0">
        <MonitoringBoard
          mode={session.mode}
          role={session.role}
          regieFocus={regieFocus}
          mixerState={mixerState}
          instructorNames={instructorNames}
          onAudioUpdate={sendAudioUpdate}
        />
      </div>

      {/* UNTERE HÄLFTE: Zone B & C (Raum & Talkback) */}
      <div className="flex-[42] min-h-0">
        <RoomControl
          mode={session.mode}
          role={session.role}
          mixerState={mixerState}
          instructorNames={instructorNames}
          onAudioUpdate={sendAudioUpdate}
        />
      </div>
    </div>
  );
}