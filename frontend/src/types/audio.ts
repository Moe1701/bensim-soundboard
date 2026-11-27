// Die drei festen Instruktor-Rollen
export type InstructorRole = 'instructor-1' | 'instructor-2' | 'instructor-3';

// Was am WebSocket als Client-Rolle registriert wird
export type ClientRole = InstructorRole | 'regie';

// Die drei Betriebsarten der App
export type AppMode = 'regie' | 'tablet' | 'pocket-ptt';

// Fokus-Auswahl im Regie-Header (Zone A)
export type RegieFocus = 'all' | InstructorRole;

// Talkback-Ziele
export type TalkbackRoute = 'vog' | 'pat1' | 'pat2' | 'room';

export interface ClientSession {
  role: ClientRole;
  mode: AppMode;
}

export interface ChannelMixState {
  volume: number; // 0 bis 100
  mute: boolean;
  solo: boolean;
}

export interface MasterMixState {
  volume: number; // 0 bis 100
  mute: boolean;
}

export interface InstructorMixState {
  channels: Record<string, ChannelMixState>;
  master: MasterMixState;
}

export interface MixerState {
  instructors: Record<InstructorRole, InstructorMixState>;
  roomMasters: Record<string, MasterMixState>;
  latchRoute: TalkbackRoute | null;
}