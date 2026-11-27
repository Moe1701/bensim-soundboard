const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');
const os = require('os');
const qrcode = require('qrcode-terminal');
const { setupWebSocket, broadcastState } = require('./src/websocket/socketHandler');
const { initOscClient } = require('./src/osc/x32Client');
const mixerState = require('./src/state/mixerState');

const PORT = 8080;

// Priorisiert WLAN-Hotspot (wlp3s0 / wlan*), Fallback auf erste externe IPv4
function getLocalIp() {
  const interfaces = os.networkInterfaces();
  const preferredOrder = ['wlp3s0', 'wlan0'];

  for (const name of preferredOrder) {
    const ifaceList = interfaces[name];
    if (!ifaceList) continue;
    const ipv4 = ifaceList.find(i => i.family === 'IPv4' && !i.internal);
    if (ipv4) return ipv4.address;
  }

  for (const [name, ifaceList] of Object.entries(interfaces)) {
    if (name.startsWith('wl')) {
      const ipv4 = ifaceList.find(i => i.family === 'IPv4' && !i.internal);
      if (ipv4) return ipv4.address;
    }
  }

  for (const ifaceList of Object.values(interfaces)) {
    const ipv4 = ifaceList.find(i => i.family === 'IPv4' && !i.internal);
    if (ipv4) return ipv4.address;
  }

  return 'localhost';
}

const localIp = getLocalIp();
const tabletUrl = `http://${localIp}:${PORT}`;

console.log('====================================');
console.log('🎙️ BenSim Soundboard Backend startet');
console.log('====================================');

const app = express();
app.use(express.json());

const server = http.createServer(app);
const oscClient = initOscClient();
const wss = new WebSocket.Server({ server });

// Dynamische IP- & Namens-Abfrage für den Startbildschirm
app.get('/api/config', (req, res) => {
  res.json({
    ip: getLocalIp(),
    port: PORT,
    instructorNames: mixerState.getFullState().instructorNames,
  });
});

// Namen direkt vom Startbildschirm aus speichern und an alle verbundenen Clients verteilen
app.post('/api/names', (req, res) => {
  const { role, name, names } = req.body || {};

  if (names && typeof names === 'object') {
    for (const [r, n] of Object.entries(names)) {
      mixerState.updateInstructorName(r, n);
    }
  } else if (role) {
    mixerState.updateInstructorName(role, name);
  }

  broadcastState(wss);
  res.json({ instructorNames: mixerState.getFullState().instructorNames });
});

const frontendPath = path.join(__dirname, '../frontend/dist');
app.use(express.static(frontendPath));

app.use((req, res) => {
  res.sendFile(path.join(frontendPath, 'index.html'));
});

wss.on('connection', (ws) => {
  console.log('Neu: Tablet (oder Host) hat sich verbunden.');
  setupWebSocket(ws, oscClient, wss);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ Server laufen synchron auf Port ${PORT}.`);
  console.log(`🖥️  Host-PC: http://localhost:${PORT}`);
  console.log(`📱 Tablets: ${tabletUrl}`);

  console.log('\n--- SCAN MICH FÜR TABLET-ZUGANG ---');
  qrcode.generate(tabletUrl, { small: true });
  console.log('====================================\n');
});