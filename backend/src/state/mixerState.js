// backend/src/state/mixerState.js
// Zentraler In-Memory-State für Multi-Instruktor-Mixe (Trainer 1–3), Zone B, Namen und Regie-Offen-Modus

const INSTRUCTOR_ROLES = ['instructor-1', 'instructor-2', 'instructor-3'];
const DEFAULT_INSTRUCTOR_NAMES = {
  'instructor-1': 'Trainer 1',
  'instructor-2': 'Trainer 2',
  'instructor-3': 'Trainer 3',
};
const MONITORING_CHANNELS = [
  'tn1', 'tn2', 'tn3', 'tn4', 'tn5', 'tn6', 'tn7', 'tn8', 'raumL', 'raumR'
];
const MASTER_OUTPUTS = ['out_vog', 'out_pat1', 'out_pat2', 'out_sound'];
const VALID_LATCH_ROUTES = ['vog', 'pat1', 'pat2', 'room'];
const DEFAULT_FADER_VOLUME = 75;

function createDefaultInstructorState() {
  const channels = {};
  for (const ch of MONITORING_CHANNELS) {
    channels[ch] = {
      volume: DEFAULT_FADER_VOLUME,
      mute: false,
      solo: false,
    };
  }
  return {
    channels,
    master: {
      volume: DEFAULT_FADER_VOLUME,
      mute: false,
    },
  };
}

function createDefaultRoomMasters() {
  const masters = {};
  for (const out of MASTER_OUTPUTS) {
    masters[out] = {
      volume: DEFAULT_FADER_VOLUME,
      mute: false,
    };
  }
  return masters;
}

const state = {
  instructors: {
    'instructor-1': createDefaultInstructorState(),
    'instructor-2': createDefaultInstructorState(),
    'instructor-3': createDefaultInstructorState(),
  },
  instructorNames: { ...DEFAULT_INSTRUCTOR_NAMES },
  roomMasters: createDefaultRoomMasters(),
  // Exklusives Ziel für den Regie-Offen-Modus (alle Mics offen auf einem Ziel) oder null
  latchRoute: null,
};

function clampPercent(val) {
  return Math.max(0, Math.min(100, Math.round(Number(val) || 0)));
}

function resolveTargetRoles(roleOrAll) {
  if (roleOrAll === 'all' || roleOrAll === 'ALL' || roleOrAll === 'ALLE') {
    return INSTRUCTOR_ROLES;
  }
  return INSTRUCTOR_ROLES.includes(roleOrAll) ? [roleOrAll] : [];
}

function getFullState() {
  return {
    instructors: state.instructors,
    instructorNames: state.instructorNames,
    roomMasters: state.roomMasters,
    latchRoute: state.latchRoute,
  };
}

function updateInstructorName(role, rawName) {
  if (!INSTRUCTOR_ROLES.includes(role)) return null;
  const cleaned = String(rawName ?? '').trim().slice(0, 14);
  state.instructorNames[role] = cleaned || DEFAULT_INSTRUCTOR_NAMES[role];
  return state.instructorNames;
}

function updateChannel(roleOrAll, channelId, property, value) {
  const targets = resolveTargetRoles(roleOrAll);
  const updatedRoles = [];

  for (const role of targets) {
    const channel = state.instructors[role]?.channels[channelId];
    if (!channel) continue;

    if (property === 'volume') {
      channel.volume = clampPercent(value);
    } else if (property === 'mute') {
      channel.mute = Boolean(value);
    } else if (property === 'solo') {
      channel.solo = Boolean(value);
    }
    updatedRoles.push(role);
  }

  return updatedRoles;
}

function updateInEarMaster(roleOrAll, property, value) {
  const targets = resolveTargetRoles(roleOrAll);
  const updatedRoles = [];

  for (const role of targets) {
    const master = state.instructors[role]?.master;
    if (!master) continue;

    if (property === 'volume') {
      master.volume = clampPercent(value);
    } else if (property === 'mute') {
      master.mute = Boolean(value);
    }
    updatedRoles.push(role);
  }

  return updatedRoles;
}

function updateRoomMaster(id, property, value) {
  const master = state.roomMasters[id];
  if (!master) return false;

  if (property === 'volume') {
    master.volume = clampPercent(value);
  } else if (property === 'mute') {
    master.mute = Boolean(value);
  }
  return true;
}

function toggleLatchRoute(route) {
  const previousRoute = state.latchRoute;

  // Erneuter Klick auf aktives Ziel oder null -> alles schließen
  if (!route || route === previousRoute) {
    state.latchRoute = null;
    return {
      previousRoute,
      activeRoute: null,
      roles: INSTRUCTOR_ROLES,
    };
  }

  if (!VALID_LATCH_ROUTES.includes(route)) {
    return null;
  }

  state.latchRoute = route;
  return {
    previousRoute,
    activeRoute: route,
    roles: INSTRUCTOR_ROLES,
  };
}

module.exports = {
  INSTRUCTOR_ROLES,
  DEFAULT_INSTRUCTOR_NAMES,
  getFullState,
  updateInstructorName,
  updateChannel,
  updateInEarMaster,
  updateRoomMaster,
  toggleLatchRoute,
};