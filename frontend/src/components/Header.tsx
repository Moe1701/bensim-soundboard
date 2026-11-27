import { useState, useEffect } from 'react';
import type {
  AppMode,
  ClientRole,
  InstructorNames,
  InstructorRole,
  RegieFocus,
} from '../types/audio';
import { DEFAULT_INSTRUCTOR_NAMES } from '../utils/constants';
import { TeamNamePopover } from './TeamNamePopover';

interface HeaderProps {
  role: ClientRole;
  mode: AppMode;
  regieFocus: RegieFocus;
  onChangeRegieFocus: (focus: RegieFocus) => void;
  instructorNames: InstructorNames;
  onUpdateInstructorName: (role: InstructorRole, name: string) => void;
  isConnected?: boolean;
  onClaimVideoMaster?: () => void;
  onExitSession: () => void;
}

const FOCUS_OPTIONS: { id: RegieFocus; dot?: string; activeClass: string }[] = [
  { id: 'all', activeClass: 'bg-indigo-600 text-white border-indigo-700 shadow-sm' },
  { id: 'instructor-1', dot: 'bg-blue-600', activeClass: 'bg-blue-600 text-white border-blue-700 shadow-sm' },
  { id: 'instructor-2', dot: 'bg-emerald-600', activeClass: 'bg-emerald-600 text-white border-emerald-700 shadow-sm' },
  { id: 'instructor-3', dot: 'bg-amber-500', activeClass: 'bg-amber-500 text-white border-amber-600 shadow-sm' },
];

export function Header({
  role,
  mode,
  regieFocus,
  onChangeRegieFocus,
  instructorNames,
  onUpdateInstructorName,
  isConnected = false,
  onClaimVideoMaster,
  onExitSession,
}: HeaderProps) {
  const roleLabel =
    mode === 'regie'
      ? 'Regie-Cockpit'
      : instructorNames[role as InstructorRole] ||
        DEFAULT_INSTRUCTOR_NAMES[role as InstructorRole] ||
        'Unbekannt';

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
    <header className="relative flex justify-between items-center bg-white px-3 py-1.5 rounded-lg shadow-sm border border-slate-300 shrink-0 gap-2">
      {/* LINKS: Titel & Status */}
      <div className="flex items-center gap-2.5 shrink-0">
        <h1 className="text-base font-black tracking-tight text-slate-900">BenSim Soundboard</h1>
        <div className="h-4 w-px bg-slate-300 hidden sm:block" />
        <div className="flex items-center gap-1.5">
          <div className={`w-2.5 h-2.5 rounded-full ${isConnected ? 'bg-emerald-500' : 'bg-red-600'}`} />
          <p
            className={`text-xs font-extrabold uppercase tracking-wider ${
              isConnected ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {isConnected ? 'Online' : 'Offline'}
          </p>
        </div>
      </div>

      {/* MITTE (nur Regie-Modus): 4-fach-Umschalter für Zone A */}
      {mode === 'regie' && (
        <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-300">
          <span className="text-[11px] font-extrabold text-slate-600 uppercase tracking-wider px-2 hidden xl:inline">
            In-Ear:
          </span>
          {FOCUS_OPTIONS.map((opt) => {
            const isActive = regieFocus === opt.id;
            const label =
              opt.id === 'all'
                ? 'ALLE'
                : instructorNames[opt.id] || DEFAULT_INSTRUCTOR_NAMES[opt.id];

            return (
              <button
                key={opt.id}
                onClick={() => onChangeRegieFocus(opt.id)}
                className={`px-3 py-1 rounded-md text-xs font-black border transition-all max-w-[120px] flex items-center gap-1.5 ${
                  isActive
                    ? opt.activeClass
                    : 'bg-white text-slate-800 border-slate-200 hover:border-slate-400 hover:bg-slate-50 shadow-sm'
                }`}
              >
                {opt.dot && (
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      isActive ? 'bg-white' : opt.dot
                    }`}
                  />
                )}
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* RECHTS: Vollbild, Team-Namen, Video-Sync, Rolle / Wechseln */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          onClick={toggleFullscreen}
          className="p-1.5 text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-100 rounded-md transition-all border border-slate-300 shadow-sm"
          title={isFullscreen ? 'Vollbild beenden' : 'Vollbild aktivieren'}
        >
          {isFullscreen ? (
            <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/></svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>
          )}
        </button>

        {mode === 'regie' && (
          <TeamNamePopover
            instructorNames={instructorNames}
            onUpdateInstructorName={onUpdateInstructorName}
          />
        )}

        {onClaimVideoMaster && (
          <button
            onClick={onClaimVideoMaster}
            className="px-2.5 py-1 bg-white text-slate-800 hover:bg-slate-100 rounded-md text-xs font-extrabold transition-colors border border-slate-300 shadow-sm flex items-center gap-1"
            title="Video-Ton (Main Mix) übernehmen"
          >
            🎥 Video Sync
          </button>
        )}

        <button
          onClick={onExitSession}
          title="Zurück zur Rollenauswahl"
          className="px-3 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 rounded-md text-xs font-black border border-indigo-300 uppercase tracking-wider transition-colors max-w-[140px] truncate shadow-sm"
        >
          {roleLabel}
        </button>
      </div>
    </header>
  );
}