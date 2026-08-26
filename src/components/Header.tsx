import React from 'react';
import { 
  Box, 
  Terminal, 
  Code2, 
  Database,
  Cpu, 
  RefreshCw,
  Zap,
  Activity,
  AlertTriangle,
  ShieldCheck
} from 'lucide-react';

interface HeaderProps {
  onOpenCodeModal: () => void;
  onRefreshAll: () => void;
  onJumpToStorage: () => void;
  isSimulating: boolean;
  activeAlertsCount: number;
  storedRecordsCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenCodeModal,
  onRefreshAll,
  onJumpToStorage,
  isSimulating,
  activeAlertsCount,
  storedRecordsCount,
}) => {
  return (
    <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur-md sticky top-0 z-40 px-4 lg:px-8 py-3">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Title & Subtitle */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-lg flex items-center justify-center shadow-lg shadow-cyan-900/20 text-white shrink-0">
            <Box className="w-5 h-5" />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm lg:text-base font-bold tracking-tight text-white">
                Container Virtualization &amp; Resource Platform
              </h1>
              <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded text-[9px] font-semibold bg-slate-800 text-slate-400 border border-slate-700">
                Engine v2.4
              </span>
            </div>
            <p className="text-[10px] text-slate-400 uppercase tracking-wider">
              Implementation Engine &bull; cgroups v2, Namespaces &amp; Persistent Telemetry Vault
            </p>
          </div>
        </div>

        {/* Action Controls & Resource Threshold Monitor Status */}
        <div className="flex items-center flex-wrap gap-2">
          {/* Active 90% Resource Threshold Alerts Monitor Badge */}
          {activeAlertsCount > 0 ? (
            <div 
              title="Real-time notifications active for containers exceeding 90% CPU/Memory limit"
              className="px-2.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/40 text-amber-300 text-xs font-semibold flex items-center gap-1.5 shadow-sm animate-pulse"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
              <span>{activeAlertsCount} Alert{activeAlertsCount > 1 ? 's' : ''} (&gt;90%)</span>
            </div>
          ) : (
            <div 
              title="Real-time resource isolation monitor active"
              className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Cgroup v2: Nominal</span>
            </div>
          )}

          {/* Jump to Data Storage Vault */}
          <button
            onClick={onJumpToStorage}
            title="Navigate to persistent telemetry storage and metric graphs"
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-slate-600 text-slate-300 hover:text-cyan-400 transition-all text-xs flex items-center gap-1.5"
          >
            <Database className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline">Data Storage ({storedRecordsCount})</span>
          </button>

          {/* Refresh simulated metrics button */}
          <button
            onClick={onRefreshAll}
            title="Poll fresh simulated metrics from cgroup controllers"
            className="p-1.5 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-slate-600 text-slate-300 hover:text-cyan-400 transition-all text-xs flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSimulating ? 'animate-spin text-cyan-400' : ''}`} />
            <span className="hidden sm:inline">Sync</span>
          </button>

          {/* Export Python VS Code Files Button */}
          <button
            onClick={onOpenCodeModal}
            className="px-2.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold transition-all flex items-center gap-1.5 shadow-sm shadow-cyan-900/30"
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>VS Code Files</span>
          </button>
        </div>
      </div>
    </header>
  );
};

