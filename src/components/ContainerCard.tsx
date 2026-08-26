import React from 'react';
import { 
  Play, 
  Square, 
  RotateCw, 
  Cpu, 
  HardDrive, 
  Activity, 
  Clock, 
  ShieldCheck, 
  AlertTriangle,
  Info,
  Server,
  Network,
  Zap,
  Trash2
} from 'lucide-react';
import { ContainerData } from '../types';

interface ContainerCardProps {
  container: ContainerData;
  onStart: (id: number) => void;
  onStop: (id: number) => void;
  onRestart: (id: number) => void;
  onInspect: (container: ContainerData) => void;
  onDelete?: (id: number) => void;
  onTriggerSpike?: (id: number, metric: 'CPU' | 'Memory') => void;
  isProcessing: boolean;
}

export const ContainerCard: React.FC<ContainerCardProps> = ({
  container,
  onStart,
  onStop,
  onRestart,
  onInspect,
  onDelete,
  onTriggerSpike,
  isProcessing,
}) => {
  const isRunning = container.status === 'running';
  const isStarting = container.status === 'starting';
  const isRestarting = container.status === 'restarting';

  // Calculate limit percentages
  const cpuLimitRatio = isRunning && container.cpuLimit > 0 ? (container.cpuUsage / container.cpuLimit) : 0;
  const memLimitRatio = isRunning && container.memLimit > 0 ? (container.memUsage / container.memLimit) : 0;

  const isCpuExceeded = isRunning && cpuLimitRatio >= 0.90;
  const isMemExceeded = isRunning && memLimitRatio >= 0.90;
  const isThresholdAlert = isCpuExceeded || isMemExceeded;

  const memPct = isRunning ? Math.min(100, Math.round((container.memUsage / container.memLimit) * 100)) : 0;
  const cpuPct = isRunning ? Math.min(100, container.cpuUsage) : 0;
  const ioPct = isRunning ? Math.min(100, container.ioActivity) : 0;

  // Status Badge
  const renderStatusBadge = () => {
    if (isStarting) {
      return (
        <span className="px-2 py-0.5 bg-amber-500/10 text-amber-400 text-[9px] font-bold rounded-full border border-amber-500/20 flex items-center gap-1">
          <RotateCw className="w-2.5 h-2.5 animate-spin" />
          STARTING
        </span>
      );
    }
    if (isRestarting) {
      return (
        <span className="px-2 py-0.5 bg-purple-500/10 text-purple-400 text-[9px] font-bold rounded-full border border-purple-500/20 flex items-center gap-1">
          <RotateCw className="w-2.5 h-2.5 animate-spin" />
          RESTARTING
        </span>
      );
    }
    if (isRunning) {
      return (
        <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-400 text-[9px] font-bold rounded-full border border-emerald-500/20 flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
          RUNNING
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 bg-rose-500/10 text-rose-400 text-[9px] font-bold rounded-full border border-rose-500/20 flex items-center gap-1">
        <span className="w-1.5 h-1.5 rounded-full bg-rose-400"></span>
        STOPPED
      </span>
    );
  };

  return (
    <div className={`bg-slate-900/40 border transition-all rounded-xl p-3.5 flex flex-col justify-between relative overflow-hidden group ${
      isThresholdAlert 
        ? 'border-amber-500/70 shadow-lg shadow-amber-950/20 bg-amber-950/10' 
        : isRunning 
          ? 'border-slate-800/90 hover:border-slate-700' 
          : 'border-slate-800/50'
    }`}>
      {/* Visual top indicator when limit is breached */}
      {isThresholdAlert && (
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 to-rose-500 animate-pulse" />
      )}

      <div>
        {/* Header Row: ID, Name, Status Badge */}
        <div className="flex justify-between items-start gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-slate-500 font-mono">ID: c-812{container.id}</span>
              <span className="text-slate-700">&bull;</span>
              <span className="text-[10px] text-slate-500 font-mono">{container.ipAddress}</span>
            </div>
            <h3 className="text-sm font-bold text-white mt-0.5">
              Container {container.id}: {container.workload}
            </h3>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[10px] font-semibold text-slate-400">
                {container.name}
              </span>
              {isThresholdAlert ? (
                <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1 animate-pulse">
                  <AlertTriangle className="w-2.5 h-2.5" />
                  &gt;90% Limit Alert
                </span>
              ) : isRunning && container.health === 'warning' ? (
                <span className="px-1.5 py-0.2 rounded text-[9px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  High Load
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex flex-col items-end gap-1">
            {renderStatusBadge()}
            <button
              onClick={() => onInspect(container)}
              title="Inspect simulated cgroups and namespaces"
              className="text-[10px] text-slate-400 hover:text-cyan-400 flex items-center gap-1 transition-colors mt-0.5"
            >
              <Info className="w-3 h-3" />
              <span>Inspect</span>
            </button>
          </div>
        </div>

        {/* Purpose / Description */}
        <p className="mt-2 text-[11px] text-slate-400 leading-relaxed bg-slate-950/40 p-2 rounded border border-slate-800/60">
          {container.purpose}
        </p>

        {/* Telemetry Progress Bars (CPU, Memory, I/O) */}
        <div className="mt-3 space-y-2.5">
          {/* 1. CPU Usage */}
          <div>
            <div className="flex justify-between text-[10px] mb-1">
              <span className={`font-medium ${isCpuExceeded ? 'text-amber-400 font-bold' : 'text-slate-400'}`}>
                CPU: {container.cpuUsage}% {isCpuExceeded && `(${Math.round(cpuLimitRatio * 100)}% of quota)`}
              </span>
              <span className="text-slate-500">Limit: {container.cpuLimit}%</span>
            </div>
            <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  isCpuExceeded ? 'bg-amber-500 animate-pulse' : 'bg-cyan-500'
                }`}
                style={{ width: `${Math.min(100, (container.cpuUsage / Math.max(container.cpuLimit, 1)) * 100)}%` }}
              />
            </div>
          </div>

          {/* 2. Memory Usage */}
          <div>
            <div className="flex justify-between text-[10px] mb-1">
              <span className={`font-medium ${isMemExceeded ? 'text-amber-400 font-bold' : 'text-slate-400'}`}>
                Memory: {isRunning ? `${container.memUsage} MB` : '0 MB'} {isMemExceeded && `(${Math.round(memLimitRatio * 100)}% of limit)`}
              </span>
              <span className="text-slate-500">Limit: {container.memLimit}MB</span>
            </div>
            <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  isMemExceeded ? 'bg-rose-500 animate-pulse' : 'bg-blue-500'
                }`}
                style={{ width: `${memPct}%` }}
              />
            </div>
          </div>

          {/* 3. I/O Activity */}
          <div>
            <div className="flex justify-between text-[10px] mb-1">
              <span className="text-slate-400">I/O Activity: {ioPct}%</span>
              <span className="text-slate-500">blkio quota</span>
            </div>
            <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-purple-500 rounded-full transition-all duration-500"
                style={{ width: `${ioPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Card Footer: Startup time & Action Buttons */}
      <div className="mt-4 pt-2.5 border-t border-slate-800 flex items-center justify-between gap-2">
        <span className="text-[10px] text-slate-500">
          Startup: <strong className="text-slate-300 font-mono font-normal">{container.startupTime.toFixed(2)}s</strong>
        </span>

        {/* Lifecycle Action Buttons & Spike Trigger */}
        <div className="flex items-center gap-1.5">
          {isRunning && onTriggerSpike && (
            <button
              onClick={() => onTriggerSpike(container.id, 'CPU')}
              disabled={isProcessing}
              title="Simulate 95% CPU spike to test >90% threshold alert"
              className="px-2 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 text-[9px] font-bold rounded transition-colors flex items-center gap-1"
            >
              <Zap className="w-2.5 h-2.5" />
              <span>Spike &gt;90%</span>
            </button>
          )}

          {!isRunning ? (
            <div className="flex items-center gap-1">
              <button
                onClick={() => onStart(container.id)}
                disabled={isProcessing || isStarting}
                className="px-2.5 py-1 bg-cyan-600/20 border border-cyan-500/40 text-cyan-400 hover:bg-cyan-500 hover:text-white text-[10px] font-bold rounded transition-all flex items-center gap-1 disabled:opacity-50"
              >
                <Play className="w-3 h-3 fill-current" />
                <span>Deploy</span>
              </button>

              {onDelete && (
                <button
                  onClick={() => onDelete(container.id)}
                  disabled={isProcessing}
                  title="Remove container definition"
                  className="p-1 text-slate-500 hover:text-rose-400 hover:bg-rose-950/30 rounded border border-transparent hover:border-rose-900/40 transition-colors"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          ) : (
            <>
              <button
                onClick={() => onStop(container.id)}
                disabled={isProcessing}
                title="Stop Container"
                className="p-1.5 bg-slate-800 hover:bg-rose-900/40 text-slate-400 hover:text-rose-400 rounded border border-slate-700 transition-colors disabled:opacity-50"
              >
                <Square className="w-3 h-3 fill-current" />
              </button>
              <button
                onClick={() => onRestart(container.id)}
                disabled={isProcessing || isRestarting}
                title="Restart Container"
                className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded border border-slate-700 transition-colors disabled:opacity-50"
              >
                <RotateCw className={`w-3 h-3 ${isRestarting ? 'animate-spin' : ''}`} />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
