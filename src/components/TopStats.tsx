import React from 'react';
import { Layers, PlayCircle, StopCircle, Zap, TrendingUp, ShieldCheck } from 'lucide-react';

interface TopStatsProps {
  totalContainers: number;
  runningContainers: number;
  stoppedContainers: number;
  avgStartupTime: number;
}

export const TopStats: React.FC<TopStatsProps> = ({
  totalContainers,
  runningContainers,
  stoppedContainers,
  avgStartupTime,
}) => {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
      {/* 1. Total Containers */}
      <div className="bg-slate-900/60 border border-slate-800 p-4 rounded-xl flex flex-col justify-between hover:border-slate-700 transition-all">
        <div className="flex items-center justify-between">
          <span className="text-[10px] text-slate-400 uppercase tracking-widest font-semibold">
            Total Containers
          </span>
          <div className="p-1.5 rounded-lg bg-slate-800 text-slate-400">
            <Layers className="w-3.5 h-3.5" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline gap-1.5">
          <span className="text-2xl font-bold text-white tracking-tight">
            {totalContainers < 10 ? `0${totalContainers}` : totalContainers}
          </span>
          <span className="text-xs text-slate-500">instances</span>
        </div>
        <div className="mt-1 text-[11px] text-slate-500 flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
          <span>5 OS workload profiles</span>
        </div>
      </div>

      {/* 2. Running Containers */}
      <div className="bg-slate-900/60 border border-slate-800 p-4 rounded-xl flex flex-col justify-between hover:border-emerald-500/40 transition-all">
        <div className="flex items-center justify-between">
          <span className="text-[10px] text-emerald-400 uppercase tracking-widest font-semibold">
            Running
          </span>
          <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <PlayCircle className="w-3.5 h-3.5" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline gap-1.5">
          <span className="text-2xl font-bold text-emerald-500 tracking-tight">
            {runningContainers < 10 ? `0${runningContainers}` : runningContainers}
          </span>
          <span className="text-xs text-slate-500">/ 0{totalContainers}</span>
        </div>
        <div className="mt-1 text-[11px] text-slate-500 flex items-center gap-1">
          <span className={`w-1.5 h-1.5 rounded-full ${runningContainers > 0 ? 'bg-emerald-500 animate-pulse' : 'bg-slate-600'}`}></span>
          <span>{runningContainers > 0 ? 'Isolated namespaces active' : 'No active workloads'}</span>
        </div>
      </div>

      {/* 3. Stopped Containers */}
      <div className="bg-slate-900/60 border border-slate-800 p-4 rounded-xl flex flex-col justify-between hover:border-rose-500/40 transition-all">
        <div className="flex items-center justify-between">
          <span className="text-[10px] text-rose-400 uppercase tracking-widest font-semibold">
            Stopped
          </span>
          <div className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/20">
            <StopCircle className="w-3.5 h-3.5" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline gap-1.5">
          <span className="text-2xl font-bold text-rose-500 tracking-tight">
            {stoppedContainers < 10 ? `0${stoppedContainers}` : stoppedContainers}
          </span>
          <span className="text-xs text-slate-500">dormant</span>
        </div>
        <div className="mt-1 text-[11px] text-slate-500 flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
          <span>Zero resource allocation</span>
        </div>
      </div>

      {/* 4. Average Startup Time */}
      <div className="bg-slate-900/60 border border-slate-800 p-4 rounded-xl flex flex-col justify-between hover:border-cyan-500/40 transition-all">
        <div className="flex items-center justify-between">
          <span className="text-[10px] text-cyan-400 uppercase tracking-widest font-semibold">
            Avg Startup Time
          </span>
          <div className="p-1.5 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
            <Zap className="w-3.5 h-3.5" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline gap-1.5">
          <span className="text-2xl font-bold text-cyan-500 tracking-tight">
            {avgStartupTime.toFixed(2)}
          </span>
          <span className="text-xs text-slate-500">sec</span>
        </div>
        <div className="mt-1 text-[11px] text-slate-500 flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400"></span>
          <span>~10x faster than Hardware VMs</span>
        </div>
      </div>
    </div>
  );
};
