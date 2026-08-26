import React from 'react';
import { Play, Square, RotateCw, ShieldCheck, Zap, AlertTriangle, Plus, Server } from 'lucide-react';
import { ContainerData } from '../types';
import { ContainerCard } from './ContainerCard';

interface ContainerGridProps {
  containers: ContainerData[];
  onStartContainer: (id: number) => void;
  onStopContainer: (id: number) => void;
  onRestartContainer: (id: number) => void;
  onStartAll: () => void;
  onStopAll: () => void;
  onRestartAll: () => void;
  onInspectContainer: (container: ContainerData) => void;
  onOpenCreateModal: () => void;
  onDeleteContainer?: (id: number) => void;
  onTriggerSpike?: (id: number, metric: 'CPU' | 'Memory') => void;
  onTriggerGlobalStress?: () => void;
  isProcessing: boolean;
}

export const ContainerGrid: React.FC<ContainerGridProps> = ({
  containers,
  onStartContainer,
  onStopContainer,
  onRestartContainer,
  onStartAll,
  onStopAll,
  onRestartAll,
  onInspectContainer,
  onOpenCreateModal,
  onDeleteContainer,
  onTriggerSpike,
  onTriggerGlobalStress,
  isProcessing,
}) => {
  const runningCount = containers.filter(c => c.status === 'running').length;

  return (
    <section className="space-y-3.5">
      {/* Section Header & Global Action Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/40 border border-slate-800/80 p-4 rounded-xl">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-cyan-500" />
              Container Deployment &amp; Management ({containers.length})
            </h2>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              Isolation: ENABLED
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Manage container lifecycle, enforce kernel cgroup bandwidth limits, and monitor real-time resource threshold alerts (&gt;90%)
          </p>
        </div>

        {/* Global Action Buttons */}
        <div className="flex items-center flex-wrap gap-2">
          {/* Add / Define Custom Container Button */}
          <button
            onClick={onOpenCreateModal}
            className="px-3 py-1.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-[10px] font-bold rounded uppercase transition-all shadow-md shadow-cyan-950/30 flex items-center gap-1.5 border border-cyan-500/30"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Container</span>
          </button>

          {/* Quick Stress Spike Button to demonstrate real-time 90% threshold alert */}
          {runningCount > 0 && onTriggerGlobalStress && (
            <button
              onClick={onTriggerGlobalStress}
              disabled={isProcessing}
              title="Simulate load surge exceeding 90% limit on running containers"
              className="px-2.5 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 hover:text-amber-200 text-[10px] font-bold rounded uppercase transition-colors border border-amber-500/30 flex items-center gap-1.5 shadow-sm"
            >
              <Zap className="w-3 h-3 text-amber-400" />
              <span>Simulate &gt;90% Spike</span>
            </button>
          )}

          <button
            onClick={onStartAll}
            disabled={isProcessing || runningCount === containers.length || containers.length === 0}
            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold rounded uppercase transition-colors flex items-center gap-1.5 disabled:opacity-50"
          >
            <Play className="w-3 h-3 fill-current" />
            <span>Start All</span>
          </button>

          <button
            onClick={onStopAll}
            disabled={isProcessing || runningCount === 0}
            className="px-3 py-1.5 bg-slate-800 hover:bg-rose-900/40 text-slate-300 hover:text-rose-300 text-[10px] font-bold rounded uppercase transition-colors border border-slate-700 flex items-center gap-1.5 disabled:opacity-50"
          >
            <Square className="w-3 h-3 fill-current" />
            <span>Stop All</span>
          </button>

          <button
            onClick={onRestartAll}
            disabled={isProcessing || runningCount === 0}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold rounded uppercase transition-colors border border-slate-700 flex items-center gap-1.5 disabled:opacity-50"
            title="Perform rolling restart on all active containers"
          >
            <RotateCw className="w-3 h-3" />
            <span>Restart All</span>
          </button>
        </div>
      </div>

      {/* Grid of Containers or Empty State */}
      {containers.length === 0 ? (
        <div className="p-8 text-center bg-slate-900/40 border border-slate-800/80 rounded-xl">
          <Server className="w-8 h-8 text-slate-600 mx-auto mb-2" />
          <h3 className="text-sm font-bold text-slate-300">No Containers Defined</h3>
          <p className="text-xs text-slate-500 mt-1 mb-4">
            Create a custom container definition with adjustable CPU and Memory limits to begin.
          </p>
          <button
            onClick={onOpenCreateModal}
            className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold rounded-lg transition-colors inline-flex items-center gap-1.5 shadow-md shadow-cyan-950/30"
          >
            <Plus className="w-4 h-4" />
            <span>Define First Container</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {containers.map((container) => (
            <ContainerCard
              key={container.id}
              container={container}
              onStart={onStartContainer}
              onStop={onStopContainer}
              onRestart={onRestartContainer}
              onInspect={onInspectContainer}
              onDelete={onDeleteContainer}
              onTriggerSpike={onTriggerSpike}
              isProcessing={isProcessing}
            />
          ))}
        </div>
      )}
    </section>
  );
};
