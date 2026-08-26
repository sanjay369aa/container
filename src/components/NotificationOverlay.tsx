import React from 'react';
import { 
  AlertTriangle, 
  X, 
  Cpu, 
  Server, 
  ExternalLink, 
  Bell, 
  CheckCircle2, 
  Flame,
  ShieldAlert
} from 'lucide-react';
import { ResourceAlert, ContainerData } from '../types';

interface NotificationOverlayProps {
  alerts: ResourceAlert[];
  onDismissAlert: (id: string) => void;
  onDismissAll: () => void;
  onInspectContainer: (container: ContainerData) => void;
  containers: ContainerData[];
}

export const NotificationOverlay: React.FC<NotificationOverlayProps> = ({
  alerts,
  onDismissAlert,
  onDismissAll,
  onInspectContainer,
  containers,
}) => {
  if (alerts.length === 0) return null;

  return (
    <div 
      id="realtime-notification-overlay"
      className="fixed bottom-5 right-5 z-50 max-w-sm sm:max-w-md w-full flex flex-col gap-2.5 pointer-events-none"
    >
      {/* Header bar when multiple alerts are active */}
      {alerts.length > 1 && (
        <div className="pointer-events-auto bg-slate-900/95 border border-amber-500/40 backdrop-blur-md px-3.5 py-2 rounded-lg flex items-center justify-between shadow-lg shadow-black/60">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500"></span>
            </span>
            <span className="text-xs font-bold text-amber-300">
              {alerts.length} Active Resource Limit Violations (&gt;90%)
            </span>
          </div>
          <button
            onClick={onDismissAll}
            className="text-[10px] font-semibold text-slate-400 hover:text-white uppercase tracking-wider px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 transition-colors"
          >
            Dismiss All
          </button>
        </div>
      )}

      {/* Individual Alert Cards */}
      <div className="flex flex-col gap-2.5">
        {alerts.slice(0, 4).map((alert) => {
          const matchedContainer = containers.find((c) => c.id === alert.containerId);
          const isCpu = alert.metric === 'CPU';

          return (
            <div
              key={alert.id}
              className="pointer-events-auto bg-slate-900/95 border border-amber-500/60 hover:border-amber-400/80 rounded-xl p-3.5 backdrop-blur-lg shadow-2xl shadow-amber-950/40 animate-in slide-in-from-bottom-3 duration-200 transition-all flex flex-col gap-2 relative overflow-hidden group"
            >
              {/* Subtle top indicator bar */}
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 via-rose-500 to-amber-500 animate-pulse" />

              {/* Title & Dismiss */}
              <div className="flex items-start justify-between gap-2 pt-0.5">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30 shrink-0">
                    {isCpu ? <Cpu className="w-4 h-4" /> : <Server className="w-4 h-4" />}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-white tracking-tight">
                        {alert.containerName}
                      </span>
                      <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold border border-amber-500/30">
                        {alert.percentage.toFixed(0)}% LIMIT
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {alert.timestamp} &bull; cgroup {isCpu ? 'cpu.cfs_quota_us' : 'memory.high'}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => onDismissAlert(alert.id)}
                  className="text-slate-400 hover:text-white p-1 rounded-md hover:bg-slate-800 transition-colors"
                  title="Dismiss notification"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Metric Progress Visualizer */}
              <div className="space-y-1 bg-slate-950/60 p-2 rounded-lg border border-slate-800/80">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300 font-medium flex items-center gap-1">
                    <Flame className="w-3 h-3 text-rose-400" />
                    <span>{isCpu ? 'CPU Quota Utilization' : 'RAM Allocated Limit'}</span>
                  </span>
                  <span className="font-mono font-bold text-amber-400">
                    {isCpu ? `${alert.currentValue}% / ${alert.limitValue}%` : `${alert.currentValue} MB / ${alert.limitValue} MB`}
                  </span>
                </div>

                <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden p-0.5">
                  <div 
                    className="h-full rounded-full bg-gradient-to-r from-amber-500 to-rose-500 transition-all duration-300 animate-pulse"
                    style={{ width: `${Math.min(alert.percentage, 100)}%` }}
                  />
                </div>
              </div>

              {/* Footer action and log notice */}
              <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px]">
                <span className="text-[10px] text-amber-300/90 font-medium flex items-center gap-1">
                  <ShieldAlert className="w-3 h-3 text-amber-400" />
                  <span>Activity Log Warning Triggered</span>
                </span>

                {matchedContainer && (
                  <button
                    onClick={() => onInspectContainer(matchedContainer)}
                    className="text-[10px] font-bold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 px-2 py-0.5 rounded bg-cyan-950/60 hover:bg-cyan-900/80 border border-cyan-500/30 transition-colors"
                  >
                    <span>Inspect</span>
                    <ExternalLink className="w-2.5 h-2.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
