const osc = require('osc');

// ACHTUNG: Die IP-Adresse deines echten X32 Mischpults im Simulationszentrum.
const X32_IP = '192.168.1.100'; 
const X32_PORT = 10023; // Standard-Port für X32 OSC

let udpPort;

function initOscClient() {
  udpPort = new osc.UDPPort({
    localAddress: "0.0.0.0", 
    localPort: 0,
    remoteAddress: X32_IP,
    remotePort: X32_PORT,
    metadata: true
  });

  const loadScene = (sceneIndex = 0) => {
    udpPort.send({
      address: "/-action/goscene",
      args: [
        { type: "i", value: sceneIndex }
      ]
    });
    console.log(`🎬 OSC -> Lade X32 Szene ${String(sceneIndex).padStart(2, '0')}`);
  };

  udpPort.on("error", (err) => {
    console.error("⚠️ OSC Fehler:", err.message);
  });

  udpPort.on("ready", () => {
    console.log(`🎛️  OSC Client bereit. Verbunden mit X32 auf ${X32_IP}:${X32_PORT}`);
    // Beim Start automatisch Szene 00 (BenSim App) laden
    setTimeout(() => loadScene(0), 500);
  });

  // UDP-Port öffnen
  udpPort.open();

  return {
    loadScene,

    // Schaltet einen Kanal stumm oder an
    setMute: (channelAddress, isMuted) => {
      // X32 Logik: 0 = Mute (Ton aus), 1 = On (Ton an)
      const value = isMuted ? 0 : 1; 
      
      udpPort.send({
        address: channelAddress,
        args: [
          { type: "i", value: value }
        ]
      });
      console.log(`OSC -> ${channelAddress} = ${value} (Int)`);
    },

    // Setzt die Fader-Lautstärke
    setFader: (channelAddress, levelPercent) => {
      // Das Tablet sendet 0-100%, das X32 erwartet Float von 0.0 bis 1.0
      const oscLevel = levelPercent / 100;
      
      udpPort.send({
        address: channelAddress,
        args: [
          { type: "f", value: oscLevel }
        ]
      });
    }
  };
}

module.exports = { initOscClient };
