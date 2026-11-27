import { useState, useEffect } from 'react';
import type { ClientSession, InstructorNames, InstructorRole } from '../types/audio';
import { DEFAULT_INSTRUCTOR_NAMES } from '../utils/constants';
import QRCode from 'react-qr-code';

interface RoleSelectorProps {
  onSelectSession: (session: ClientSession) => void;
}

const TRAINER_OPTIONS: { id: InstructorRole; badge: string; accent: string }[] = [
  { id: 'instructor-1', badge: 'T1', accent: 'bg-blue-100 text-blue-700 border-blue-200' },
  { id: 'instructor-2', badge: 'T2', accent: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  { id: 'instructor-3', badge: 'T3', accent: 'bg-amber-100 text-amber-700 border-amber-200' },
];

export function RoleSelector({ onSelectSession }: RoleSelectorProps) {
  const [serverUrl, setServerUrl] = useState<string>('');
  const [names, setNames] = useState<InstructorNames>({ ...DEFAULT_INSTRUCTOR_NAMES });
  const [devMode, setDevMode] = useState(false);

  useEffect(() => {
    fetch('/api/config')
      .then((res) => res.json())
      .then((data) => {
        setServerUrl(`http://${data.ip}:${data.port}`);
        if (data.instructorNames) {
          setNames(data.instructorNames);
        }
      })
      .catch((err) => console.error('Konnte Host-Konfiguration nicht laden', err));
  }, []);

  const saveName = (role: InstructorRole, value: string) => {
    fetch('/api/names', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role, name: value }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.instructorNames) {
          setNames(data.instructorNames);
        }
      })
      .catch((err) => console.error('Konnte Namen nicht speichern', err));
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-slate-50 p-3 md:p-6">
      <div className="max-w-5xl w-full bg-white rounded-2xl shadow-xl overflow-hidden flex flex-col md:flex-row border border-slate-200">
        {/* LINKS: Betriebsart, Namen & Rollenwahl */}
        <div className="flex-1 p-6 md:p-10 flex flex-col justify-center bg-white">
          <h1 className="text-3xl font-black text-slate-800 mb-1 tracking-tight">
            BenSim Soundboard
          </h1>
          <p className="text-sm text-slate-500 mb-6">
            Wähle den Regie-Modus für den zentralen Laptop oder deine persönliche Rolle für Tablet / Handy.
          </p>

          {/* Regie-Cockpit (Geteilter Laptop) */}
          <button
            onClick={() => onSelectSession({ role: 'regie', mode: 'regie' })}
            className="w-full p-4 mb-5 bg-indigo-50 hover:bg-indigo-100 border-2 border-indigo-200 hover:border-indigo-400 text-indigo-900 rounded-xl transition-all flex justify-between items-center group text-left shadow-sm"
          >
            <div>
              <div className="text-lg font-black flex items-center gap-2">
                <span>🎛️ Regie-Cockpit (Laptop)</span>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-indigo-600 text-white px-2 py-0.5 rounded-full">
                  Alle 3 Plätze
                </span>
              </div>
              <div className="text-xs text-indigo-700/80 mt-0.5 font-medium">
                Sync-First In-Ear, 3 Master-Regler, Einzel-PTT &amp; Offen-Modus
              </div>
            </div>
            <span className="text-indigo-500 font-bold text-xl group-hover:translate-x-1 transition-transform">
              ➔
            </span>
          </button>

          {/* Einzel-Rollen + zentrale Namens-Eingabe */}
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Team-Namen &amp; Einzelgeräte (iPad / Smartphone)
            </span>
            <span className="text-[10px] text-slate-400 font-medium">
              Namen gelten für alle Geräte
            </span>
          </div>

          <div className="flex flex-col gap-2.5">
            {TRAINER_OPTIONS.map((opt) => (
              <div
                key={opt.id}
                className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              >
                <div className="flex items-center gap-2 flex-1 min-w-[160px]">
                  <span className={`text-xs font-black px-2 py-1 rounded-md border shrink-0 ${opt.accent}`}>
                    {opt.badge}
                  </span>
                  <input
                    type="text"
                    value={names[opt.id] ?? ''}
                    maxLength={14}
                    onChange={(e) => setNames((prev) => ({ ...prev, [opt.id]: e.target.value }))}
                    onBlur={(e) => saveName(opt.id, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.currentTarget.blur();
                      }
                    }}
                    placeholder={DEFAULT_INSTRUCTOR_NAMES[opt.id]}
                    className="w-full bg-white border border-slate-200 focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400 rounded-lg px-2.5 py-1.5 font-bold text-slate-800 text-sm outline-none"
                  />
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => onSelectSession({ role: opt.id, mode: 'tablet' })}
                    className="px-3 py-2 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-bold text-xs rounded-lg transition-colors"
                  >
                    Tablet (Voll)
                  </button>
                  <button
                    onClick={() => onSelectSession({ role: opt.id, mode: 'pocket-ptt' })}
                    className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-lg transition-colors"
                  >
                    🎙️ Nur PTT (Handy)
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* RECHTS: System Panel & QR-Code */}
        <div className="w-full md:w-[360px] bg-slate-50 text-slate-800 p-6 md:p-8 flex flex-col items-center justify-center relative border-t md:border-t-0 md:border-l border-slate-200 shadow-inner">
          <button
            onClick={() => setDevMode(!devMode)}
            className="absolute top-4 right-4 text-[11px] font-mono px-2.5 py-1 rounded border border-slate-300 text-slate-500 hover:text-slate-800 hover:border-slate-400 hover:bg-white transition-all"
          >
            {devMode ? 'UI MODUS' : 'DEV MODUS'}
          </button>

          {devMode ? (
            <div className="w-full flex flex-col justify-center font-mono text-xs space-y-3 mt-6">
              <div className="text-indigo-600 font-bold mb-2 text-sm border-b border-slate-200 pb-2">
                # SYSTEM STATUS
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Host-IP:</span>
                <span className="font-semibold">{serverUrl.replace('http://', '') || '...'}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Node Port:</span>
                <span className="font-semibold">8080 (TCP)</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">X32 Target:</span>
                <span className="text-amber-600 font-semibold">192.168.1.100:10023</span>
              </div>
              <div className="mt-4 p-3 bg-white rounded-lg border border-slate-200 text-indigo-600 space-y-1.5 shadow-sm">
                <div>&gt; Express Server läuft.</div>
                <div>&gt; WebSockets bereit.</div>
                <div className="animate-pulse">&gt; Warte auf Clients...</div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center text-center w-full mt-4 md:mt-0">
              <h2 className="text-lg font-bold mb-1 text-slate-700">Tablet / Handy verbinden</h2>
              <p className="text-slate-500 text-xs mb-5">Scanne den Code im WLAN BenSim-Audio</p>

              {serverUrl ? (
                <div className="bg-white p-3.5 rounded-2xl shadow-sm border border-slate-200 mb-5">
                  <QRCode value={serverUrl} size={168} className="rounded" />
                </div>
              ) : (
                <div className="w-[196px] h-[196px] bg-slate-200 rounded-2xl mb-5 animate-pulse" />
              )}

              <div className="w-full bg-white p-2.5 rounded-lg border border-slate-200 flex items-center justify-between shadow-sm">
                <span className="text-slate-500 text-[10px] uppercase tracking-wider font-bold">
                  Netzwerk IP
                </span>
                <span className="font-mono text-xs text-indigo-600 font-bold">
                  {serverUrl || 'Lade...'}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}