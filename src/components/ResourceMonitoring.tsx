import React from 'react';
import { 
  Activity, 
  Cpu, 
  HardDrive, 
  ShieldCheck, 
  HeartPulse, 
  Server, 
  TrendingUp,
  AlertCircle
} from 'lucide-react';
import { ContainerData } from '../types';

interface ResourceMonitoringProps {
  containers: ContainerData[];
  historyData: { time: string; avgCpu: number; totalMem: number; avgIo: number }[];
}

export const ResourceMonitoring: React.FC<ResourceMonitoringProps> = ({
  containers,
  historyData,
}) => {
  const runningContainers = containers.filter((c) => c.status === 'running');
  const runningCount = runningContainers.length;

  // Calculate Average CPU across running containers
  const avgCpu = runningCount > 0
    ? Math.round(runningContainers.reduce((acc, c) => acc + c.cpuUsage, 0) / runningCount)
    : 0;

  // Calculate Total Memory in MB across running containers
  const totalMem = runningContainers.reduce((acc, c) => acc + c.memUsage, 0);
  const totalAllocatedCap = containers.reduce((acc, c) => acc + c.memLimit, 0); // 2688 MB total
  const memUsagePct = totalAllocatedCap > 0 ? Math.round((totalMem / totalAllocatedCap) * 100) : 0;

  // Calculate Average I/O Activity
  const avgIo = runningCount > 0
    ? Math.round(runningContainers.reduce((acc, c) => acc + c.ioActivity, 0) / runningCount)
    : 0;

  // Health distribution
  const healthyCount = containers.filter((c) => c.status === 'running' && c.health === 'healthy').length;
  const warningCount = containers.filter((c) => c.status === 'running' && c.health === 'warning').length;
  const stoppedCount = containers.filter((c) => c.status === 'stopped').length;

  const getSystemHealthStatus = () => {
    if (runningCount === 0) return { label: 'All Dormant / Stopped', color: 'text-slate-400', bg: 'bg-slate-800 text-slate-400 border-slate-700' };
    if (warningCount > 0) return { label: `${warningCount} Under Load`, color: 'text-amber-400', bg: 'bg-amber-500/10 text-amber-400 border-amber-500/20' };
    return { label: 'Optimal / Healthy', color: 'text-emerald-400', bg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' };
  };

  const sysHealth = getSystemHealthStatus();

  return (
    <section className="bg-slate-900/40 border border-slate-800/80 p-4 rounded-xl space-y-4">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
              <Activity className="w-4 h-4 text-cyan-500" />
              Resource Monitoring &amp; Telemetry
            </h2>
            <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              Live Polling (2.5s)
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Real-time aggregate telemetry across host kernel scheduler and isolated container groups
          </p>
        </div>

        {/* Global Isolation & Health Badges */}
        <div className="flex items-center flex-wrap gap-2">
          <div className="px-2.5 py-1 rounded bg-slate-800 border border-slate-700 text-slate-300 text-[10px] font-bold flex items-center gap-1.5">
            <ShieldCheck className="w-3 h-3 text-cyan-400" />
            <span>Isolation: <strong className="text-white">ENABLED</strong></span>
          </div>

          <div className={`px-2.5 py-1 rounded border text-[10px] font-bold flex items-center gap-1.5 ${sysHealth.bg}`}>
            <HeartPulse className="w-3 h-3" />
            <span>Health: <strong>{sysHealth.label}</strong></span>
          </div>
        </div>
      </div>

      {/* Large Gauges & Progress Bars (3-Column Layout) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* 1. Average CPU Utilization */}
        <div className="p-3.5 rounded-lg bg-slate-950/60 border border-slate-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span className="text-[10px] font-bold uppercase tracking-widest flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                Avg CPU Usage
              </span>
              <span className="font-mono text-base font-bold text-white">
                {avgCpu}%
              </span>
            </div>

            {/* Visual Progress Bar */}
            <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full bg-cyan-500 transition-all duration-500"
                style={{ width: `${Math.min(100, avgCpu)}%` }}
              />
            </div>
          </div>

          <div className="mt-3 pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
            <span>CFS Scheduler:</span>
            <span className="font-mono text-slate-400">{runningCount > 0 ? `${runningCount} active cgroups` : 'Idle'}</span>
          </div>
        </div>

        {/* 2. Total Memory Usage */}
        <div className="p-3.5 rounded-lg bg-slate-950/60 border border-slate-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span className="text-[10px] font-bold uppercase tracking-widest flex items-center gap-1.5">
                <HardDrive className="w-3.5 h-3.5 text-blue-400" />
                Total Memory Usage
              </span>
              <span className="font-mono text-base font-bold text-white">
                {totalMem} MB <span className="text-[10px] text-slate-500 font-normal">/ {totalAllocatedCap} MB</span>
              </span>
            </div>

            {/* Visual Progress Bar */}
            <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full bg-blue-500 transition-all duration-500"
                style={{ width: `${memUsagePct}%` }}
              />
            </div>
          </div>

          <div className="mt-3 pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
            <span>Memory Controller:</span>
            <span className="font-mono text-slate-400">{memUsagePct}% allocated</span>
          </div>
        </div>

        {/* 3. I/O Activity */}
        <div className="p-3.5 rounded-lg bg-slate-950/60 border border-slate-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span className="text-[10px] font-bold uppercase tracking-widest flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-purple-400" />
                I/O Activity
              </span>
              <span className="font-mono text-base font-bold text-white">
                {avgIo}%
              </span>
            </div>

            {/* Visual Progress Bar */}
            <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full bg-purple-500 transition-all duration-500"
                style={{ width: `${Math.min(100, avgIo)}%` }}
              />
            </div>
          </div>

          <div className="mt-3 pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
            <span>blkio Throttle:</span>
            <span className="font-mono text-slate-400">Direct disk pass-through</span>
          </div>
        </div>
      </div>

      {/* Real-time Telemetry Trend & Health Summary Box */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Left 2 Cols: Simple interactive SVG Telemetry History Line Chart */}
        <div className="lg:col-span-2 p-3.5 rounded-lg bg-slate-950/60 border border-slate-800">
          <div className="flex items-center justify-between text-xs mb-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-3.5 h-3.5 text-cyan-400" />
              <span className="text-[11px] font-bold text-white">Live Cluster Resource Trend</span>
            </div>
            <div className="flex items-center gap-3 text-[10px]">
              <span className="flex items-center gap-1 text-cyan-400">
                <span className="w-2 h-0.5 bg-cyan-400 inline-block"></span> CPU
              </span>
              <span className="flex items-center gap-1 text-blue-400">
                <span className="w-2 h-0.5 bg-blue-400 inline-block"></span> Memory
              </span>
              <span className="flex items-center gap-1 text-purple-400">
                <span className="w-2 h-0.5 bg-purple-400 inline-block"></span> I/O
              </span>
            </div>
          </div>

          {/* SVG Realtime Graph */}
          <div className="h-24 w-full relative">
            <svg className="w-full h-full overflow-visible" viewBox="0 0 400 100" preserveAspectRatio="none">
              {/* Grid Lines */}
              <line x1="0" y1="25" x2="400" y2="25" stroke="#1e293b" strokeDasharray="3 3" />
              <line x1="0" y1="50" x2="400" y2="50" stroke="#1e293b" strokeDasharray="3 3" />
              <line x1="0" y1="75" x2="400" y2="75" stroke="#1e293b" strokeDasharray="3 3" />

              {/* Data paths if available */}
              {historyData.length > 1 && (
                <>
                  {/* CPU Path */}
                  <polyline
                    fill="none"
                    stroke="#06b6d4"
                    strokeWidth="2"
                    points={historyData
                      .map((d, i) => `${(i / (historyData.length - 1)) * 400},${100 - Math.min(95, d.avgCpu)}`)
                      .join(' ')}
                  />
                  {/* Mem Path (scaled to %) */}
                  <polyline
                    fill="none"
                    stroke="#3b82f6"
                    strokeWidth="2"
                    points={historyData
                      .map((d, i) => `${(i / (historyData.length - 1)) * 400},${100 - Math.min(95, (d.totalMem / 2688) * 100)}`)
                      .join(' ')}
                  />
                  {/* I/O Path */}
                  <polyline
                    fill="none"
                    stroke="#a855f7"
                    strokeWidth="2"
                    points={historyData
                      .map((d, i) => `${(i / (historyData.length - 1)) * 400},${100 - Math.min(95, d.avgIo)}`)
                      .join(' ')}
                  />
                </>
              )}
            </svg>
          </div>
        </div>

        {/* Right Col: Health Breakdown */}
        <div className="p-3.5 rounded-lg bg-slate-950/60 border border-slate-800 flex flex-col justify-between">
          <div>
            <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2.5">
              Container Health Status
            </h4>
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between p-2 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                <span className="flex items-center gap-1.5 text-[11px]">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                  Healthy Containers
                </span>
                <strong className="font-mono text-xs">{healthyCount}</strong>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-amber-500/10 border border-amber-500/20 text-amber-400">
                <span className="flex items-center gap-1.5 text-[11px]">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
                  High Load Warning
                </span>
                <strong className="font-mono text-xs">{warningCount}</strong>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-slate-900 border border-slate-800 text-slate-400">
                <span className="flex items-center gap-1.5 text-[11px]">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-500"></span>
                  Stopped / Dormant
                </span>
                <strong className="font-mono text-xs">{stoppedCount}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
