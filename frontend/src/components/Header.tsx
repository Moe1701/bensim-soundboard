import { useState, useEffect } from 'react';
import type { AppMode, ClientRole, RegieFocus } from '../types/audio';
import { ROLES } from '../utils/constants';

interface HeaderProps {
  role: ClientRole;
  mode: AppMode;
  regieFocus: RegieFocus;
  onChangeRegieFocus: (focus: RegieFocus) => void;
  isConnected?: boolean;
  onClaimVideoMaster?: () => void;
  onExitSession: () => void;
}

const FOCUS_OPTIONS: {
  id: RegieFocus;
  label: string;
  activeClass: string;
}[] = [
  { id: 'all', label: 'ALLE', activeClass: 'bg-indigo-600 text-white border-indigo-700 shadow-sm' },
  { id: 'instructor-1', label: 'I1', activeClass: 'bg-blue-600 text-white border-blue-700 shadow-sm' },
  { id: 'instructor-2', label: 'I2', activeClass: 'bg-emerald-600 text-white border-emerald-700 shadow-sm' },
  { id: 'instructor-3', label: 'I3', activeClass: 'bg-amber-500 text-white border-amber-600 shadow-sm' },
];

export function Header({
  role,
  mode,
  regieFocus,
  onChangeRegieFocus,
  isConnected = false,
  onClaimVideoMaster,
  onExitSession,
}: HeaderProps) {
  const roleLabel =
    mode === 'regie'
      ? 'Regie-Cockpit'
      : ROLES.find((r) => r.id === role)?.label || 'Unbekannt';

  const [isFullscreen, setIsFullscreen] = useState(false);

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement) {
      try {
        await document.documentElement.requestFullscreen();
      } catch (err) {
        console.error('Vollbild fehlgeschlagen:', err);
      }
    } else if (document.exitFullscreen) {
      await document.exitFullscreen();
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  return (
    <header className="flex justify-between items-center bg-white px-3 py-1 rounded-lg shadow-sm border border-slate-200 shrink-0 gap-2">
      {/* LINKS: Titel & Status */}
      <div className="flex items-center gap-2.5 shrink-0">
        <h1 className="text-base font-black tracking-tight text-slate-800">BenSim Soundboard</h1>
        <div className="h-3.5 w-px bg-slate-200 hidden sm:block" />
        <div className="flex items-center gap-1.5">
          <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-500' : 'bg-red-500'}`} />
          <p className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">
            {isConnected ? 'Online' : 'Offline'}
          </p>
        </div>
      </div>

      {/* MITTE (nur Regie-Modus): 4-fach-Umschalter für Zone A */}
      {mode === 'regie' && (
        <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-1.5 hidden md:inline">
            In-Ear:
          </span>
          {FOCUS_OPTIONS.map((opt) => {
            const isActive = regieFocus === opt.id;
            return (
              <button
                key={opt.id}
                onClick={() => onChangeRegieFocus(opt.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-black border transition-all ${
                  isActive
                    ? opt.activeClass
                    : 'bg-transparent text-slate-600 border-transparent hover:bg-white hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      )}

      {/* RECHTS: Vollbild, Video-Sync, Rolle / Wechseln */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          onClick={toggleFullscreen}
          className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-md transition-all border border-transparent hover:border-slate-200"
          title={isFullscreen ? 'Vollbild beenden' : 'Vollbild aktivieren'}
        >
          {isFullscreen ? (
            <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/></svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>
          )}
        </button>

        {onClaimVideoMaster && (
          <button
            onClick={onClaimVideoMaster}
            className="px-2 py-1 bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-800 rounded-md text-[11px] font-bold transition-colors border border-slate-200 flex items-center gap-1"
            title="Video-Ton (Main Mix) übernehmen"
          >
            🎥 Video Sync
          </button>
        )}

        <button
          onClick={onExitSession}
          title="Zurück zur Rollenauswahl"
          className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-md text-[11px] font-bold border border-blue-200 uppercase tracking-wider transition-colors"
        >
          {roleLabel}
        </button>
      </div>
    </header>
  );
}