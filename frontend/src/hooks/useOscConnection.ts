import { useState, useEffect, useRef, useCallback } from 'react';
import type { ClientRole, InstructorRole, MixerState } from '../types/audio';

export function useOscConnection(role: ClientRole | null) {
  const [isConnected, setIsConnected] = useState(false);
  const [mixerState, setMixerState] = useState<MixerState | null>(null);
  const [videoMaster, setVideoMaster] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!role) {
      return;
    }

    const wsUrl = `ws://${window.location.hostname}:8080`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setIsConnected(true);
      ws.send(JSON.stringify({ type: 'REGISTER_ROLE', role }));
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'STATE_SYNC' && data.state) {
          setMixerState(data.state);
          if (data.videoMaster !== undefined) {
            setVideoMaster(data.videoMaster);
          }
        } else if (data.type === 'VIDEO_MASTER_UPDATE') {
          setVideoMaster(data.masterRole || null);
        }
      } catch (err) {
        console.error('Fehler beim Parsen der WebSocket-Nachricht:', err);
      }
    };

    ws.onclose = () => {
      setIsConnected(false);
    };

    return () => {
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        ws.close();
      }
    };
  }, [role]);

  const sendAudioUpdate = useCallback((update: any) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'AUDIO_UPDATE', ...update }));
    }
  }, []);

  const updateInstructorName = useCallback((targetRole: InstructorRole, name: string) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({ type: 'UPDATE_INSTRUCTOR_NAME', role: targetRole, name })
      );
    }
  }, []);

  const claimVideoMaster = useCallback(
    (explicitRole?: string) => {
      const targetRole = explicitRole || role;
      if (targetRole && wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'CLAIM_VIDEO_MASTER', role: targetRole }));
      }
    },
    [role]
  );

  return {
    isConnected,
    mixerState,
    videoMaster,
    sendAudioUpdate,
    updateInstructorName,
    claimVideoMaster,
  };
}