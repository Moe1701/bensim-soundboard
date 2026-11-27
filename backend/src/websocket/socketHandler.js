// backend/src/websocket/socketHandler.js
const mixerState = require('../state/mixerState');

// Speichert alle aktiven Verbindungen (welcher Client welche Rolle hat)
const connectedClients = new Map();
let currentVideoMaster = null; // Speichert, welche Rolle gerade den Video-Mix diktiert

// --- X32 ROUTING MAPS ---
const ROLE_TO_BUS = {
  'instructor-1': '01', // Bus 1
  'instructor-2': '02', // Bus 2
  'instructor-3': '03'  // Bus 3
};

const CHANNEL_MAP = {
  'tn1': '/ch/01', 'tn2': '/ch/02', 'tn3': '/ch/03', 'tn4': '/ch/04',
  'tn5': '/ch/05', 'tn6': '/ch/06', 'tn7': '/ch/07', 'tn8': '/ch/08',
  'raumL': '/ch/09', 'raumR': '/ch/10', 'aux1': '/auxin/01'
};

// --- MASTER OUTPUT MAP (ZONE B) ---
const MASTER_MAP = {
  'out_pat1': '/bus/11',   // In-Ear Schauspieler 1
  'out_pat2': '/bus/12',   // In-Ear Schauspieler 2
  'out_vog': '/bus/13',    // Voice of God Deckenlautsprecher
  'out_sound': '/main/st'  // Soundboard (Aux In) geht direkt auf den L/R Main Mix (Raum)
};

// --- TALKBACK MAPS (ZONE C) ---
const INSTRUCTOR_MICS = {
  'instructor-1': '/ch/14',
  'instructor-2': '/ch/15',
  'instructor-3': '/ch/16'
};

const TALKBACK_DESTINATIONS = {
  'vog': '13',   // Mixbus 13 (Voice of God)
  'room': '14',  // Mixbus 14 (Raumklang)
  'pat1': '11',  // Mixbus 11 (In-Ear Patient 1)
  'pat2': '12',  // Mixbus 12 (In-Ear Patient 2)
  'tn': '15'     // Mixbus 15 (Alle TN - falls in Zukunft genutzt)
};

function broadcastState(wss) {
  const payload = JSON.stringify({
    type: 'STATE_SYNC',
    state: mixerState.getFullState(),
    videoMaster: currentVideoMaster,
  });

  wss.clients.forEach((client) => {
    if (client.readyState === 1) { // WebSocket.OPEN
      client.send(payload);
    }
  });
}

function setupWebSocket(ws, oscClient, wss) {
  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);

      if (data.type === 'REGISTER_ROLE') {
        connectedClients.set(ws, data.role);
        console.log(`✅ Registriert: ${data.role}. Aktive Clients: ${connectedClients.size}`);
        ws.send(JSON.stringify({
          type: 'STATE_SYNC',
          state: mixerState.getFullState(),
          videoMaster: currentVideoMaster,
        }));
        return;
      }

      if (data.type === 'UPDATE_INSTRUCTOR_NAME') {
        const updated = mixerState.updateInstructorName(data.role, data.name);
        if (updated) {
          console.log(`🏷️ Name aktualisiert [${data.role}]: ${updated[data.role]}`);
          broadcastState(wss);
        }
        return;
      }

      if (data.type === 'CLAIM_VIDEO_MASTER') {
        currentVideoMaster = data.role;
        console.log(`🎥 Video-Regie übernommen durch: ${data.role}`);
        wss.clients.forEach((client) => {
          if (client.readyState === 1) {
            client.send(JSON.stringify({
              type: 'VIDEO_MASTER_UPDATE',
              masterRole: currentVideoMaster,
            }));
          }
        });
        return;
      }

      if (data.type === 'AUDIO_UPDATE') {
        const clientRole = connectedClients.get(ws);
        if (!clientRole) return;

        const { target, id, property, value, route, active, targetRole } = data.payload;
        const effectiveRole = targetRole || clientRole;

        // -- ZONE A (MASTER): Gesamtlautstärke des In-Ear Busses --
        if (target === 'inear_master') {
          const updatedRoles = mixerState.updateInEarMaster(effectiveRole, property, value);

          for (const r of updatedRoles) {
            const targetBus = ROLE_TO_BUS[r];
            if (!targetBus) continue;

            if (property === 'volume') {
              oscClient.setFader(`/bus/${targetBus}/mix/fader`, value);
            } else if (property === 'mute') {
              oscClient.setMute(`/bus/${targetBus}/mix/on`, value);
            }
          }

          broadcastState(wss);
          return;
        }

        // -- ZONE A (CHANNELS): MONITORING MIX --
        if (target === 'channel') {
          const basePath = CHANNEL_MAP[id];
          if (!basePath) return;

          const updatedRoles = mixerState.updateChannel(effectiveRole, id, property, value);

          for (const r of updatedRoles) {
            const targetBus = ROLE_TO_BUS[r];
            if (!targetBus) continue;

            if (property === 'mute') {
              oscClient.setMute(`${basePath}/mix/${targetBus}/on`, value);
              if (r === currentVideoMaster) {
                oscClient.setMute(`${basePath}/mix/on`, value);
              }
            } else if (property === 'volume') {
              oscClient.setFader(`${basePath}/mix/${targetBus}/level`, value);
              if (r === currentVideoMaster) {
                oscClient.setFader(`${basePath}/mix/fader`, value);
              }
            } else if (property === 'solo') {
              console.log(`🎧 Solo-Modus [${r}] für ${id} -> ${value ? 'AN' : 'AUS'}`);
              for (const [chanId, chanPath] of Object.entries(CHANNEL_MAP)) {
                if (chanId !== id) {
                  oscClient.setMute(`${chanPath}/mix/${targetBus}/on`, value);
                } else if (value === true) {
                  oscClient.setMute(`${chanPath}/mix/${targetBus}/on`, false);
                }
              }
            }
          }

          broadcastState(wss);
          return;
        }

        // -- ZONE B: MASTER OUTPUTS (RAUM & SCHAUSPIELER) --
        if (target === 'master') {
          const basePath = MASTER_MAP[id];
          if (!basePath) return;

          mixerState.updateRoomMaster(id, property, value);

          if (property === 'mute') {
            oscClient.setMute(`${basePath}/mix/on`, value);
            console.log(`🎚️ Master Mute -> ${id} = ${value ? 'STUMM' : 'AN'}`);
          } else if (property === 'volume') {
            oscClient.setFader(`${basePath}/mix/fader`, value);
          }

          broadcastState(wss);
          return;
        }

        // -- ZONE C (EINZEL-PTT): TALKBACK MATRIX --
        if (target === 'talkback') {
          const micRole = targetRole || clientRole;
          const micChannel = INSTRUCTOR_MICS[micRole];
          const destBus = TALKBACK_DESTINATIONS[route];

          console.log(`🎙️ Talkback [${micRole}] -> Route: ${route}, Status: ${active ? 'AN' : 'AUS'}`);

          if (micChannel && destBus) {
            oscClient.setMute(`${micChannel}/mix/${destBus}/on`, !active);
          } else {
            console.warn(`⚠️ Talkback-Ziel '${route}' oder Mikrofon für '${micRole}' nicht in der Map definiert!`);
          }
          return;
        }

        // -- ZONE C (OFFEN-MODUS / LATCH): ALLE MICS EXKLUSIV AUF EIN ZIEL --
        if (target === 'talkback_latch') {
          const result = mixerState.toggleLatchRoute(route);
          if (!result) return;

          if (result.previousRoute) {
            const prevBus = TALKBACK_DESTINATIONS[result.previousRoute];
            if (prevBus) {
              for (const r of result.roles) {
                const micChannel = INSTRUCTOR_MICS[r];
                if (micChannel) oscClient.setMute(`${micChannel}/mix/${prevBus}/on`, true);
              }
            }
          }

          if (result.activeRoute) {
            const nextBus = TALKBACK_DESTINATIONS[result.activeRoute];
            if (nextBus) {
              for (const r of result.roles) {
                const micChannel = INSTRUCTOR_MICS[r];
                if (micChannel) oscClient.setMute(`${micChannel}/mix/${nextBus}/on`, false);
              }
            }
          }

          console.log(`🔓 Offen-Modus (Alle Mics): ${result.activeRoute || 'GESCHLOSSEN'}`);
          broadcastState(wss);
          return;
        }
      }

    } catch (error) {
      console.error('⚠️ Fehler beim Verarbeiten der WebSocket-Nachricht:', error);
    }
  });

  ws.on('close', () => {
    const role = connectedClients.get(ws);
    if (role) {
      connectedClients.delete(ws);
      console.log(`❌ Verbindung getrennt: ${role}`);
    }
  });
}

module.exports = { setupWebSocket, broadcastState };