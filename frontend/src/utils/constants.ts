import type { InstructorNames, InstructorRole } from '../types/audio';

export const DEFAULT_INSTRUCTOR_NAMES: InstructorNames = {
  'instructor-1': 'Trainer 1',
  'instructor-2': 'Trainer 2',
  'instructor-3': 'Trainer 3',
};

export const ROLES: { id: InstructorRole; label: string; short: string }[] = [
  { id: 'instructor-1', label: 'Trainer 1', short: 'T1' },
  { id: 'instructor-2', label: 'Trainer 2', short: 'T2' },
  { id: 'instructor-3', label: 'Trainer 3', short: 'T3' },
];

// Kurzform für die schmalen 3-fach-Master-Fader in Spalte 11
export function getShortTrainerName(role: InstructorRole, names?: InstructorNames): string {
  const full = (names?.[role] || DEFAULT_INSTRUCTOR_NAMES[role]).trim();
  const defaultName = DEFAULT_INSTRUCTOR_NAMES[role];
  if (full === defaultName) {
    return ROLES.find((r) => r.id === role)?.short || full;
  }
  return full.length > 5 ? full.slice(0, 5) : full;
}

export const WS_URL = `ws://${window.location.hostname}:8080`;

export const DEFAULT_TALKBACK_ROUTING = {
  vog: false,
  raum: false,
  tn1: false,
  tn2: false,
  tn3: false,
  tn4: false,
  tn5: false,
  tn6: false,
  tn7: false,
  tn8: false,
};