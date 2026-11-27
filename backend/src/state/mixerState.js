// backend/src/state/mixerState.js
// Zentraler In-Memory-State für Multi-Instruktor-Mixe (I1–I3), Zone B und den exklusiven Regie-Offen-Modus

const INSTRUCTOR_ROLES = ['instructor-1', 'instructor-2', 'instructor-3'];
const MONITORING_CHANNELS = [
  'tn1', 'tn2', 'tn3', 'tn4', 'tn5', 'tn6', 'tn7', 'tn8', 'raumL', 'raumR'
];
const MASTER_OUTPUTS = ['out_vog', 'out_pat1', 'out_pat2', 'out_sound'];
const VALID_LATCH_ROUTES = ['vog', 'pat1', 'pat2', 'room'];

function createDefaultInstructorState() {
  const channels = {};
  for (const ch of MONITORING_CHANNELS) {
    channels[ch] = {
      volume: 0,
      mute: false,
      solo: false,
    };
  }
  return {
    channels,
    master: {
      volume: 75,
      mute: false,
    },
  };
}

function createDefaultRoomMasters() {
  const masters = {};
  for (const out of MASTER_OUTPUTS) {
    masters[out] = {
      volume: 0,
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
  roomMasters: createDefaultRoomMasters(),
  // Exklusives Ziel für den Regie-Offen-Modus (alle Mics I1–I3 offen auf einem Ziel) oder null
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
    roomMasters: state.roomMasters,
    latchRoute: state.latchRoute,
  };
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
  getFullState,
  updateChannel,
  updateInEarMaster,
  updateRoomMaster,
  toggleLatchRoute,
};