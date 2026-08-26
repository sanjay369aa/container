import React from 'react';
import { 
  Zap, 
  Play, 
  BarChart3, 
  ShieldCheck, 
  CheckCircle2, 
  TrendingDown, 
  Layers, 
  Cpu, 
  Server,
  Sparkles,
  RotateCw
} from 'lucide-react';
import { PerformanceReport } from '../types';

interface PerformanceAnalysisProps {
  report: PerformanceReport;
  onRunPerformanceTest: () => Promise<void>;
  isRunningTest: boolean;
}

export const PerformanceAnalysis: React.FC<PerformanceAnalysisProps> = ({
  report,
  onRunPerformanceTest,
  isRunningTest,
}) => {
  // Max startup time for scaling visual bar charts
  const maxStartup = Math.max(...report.results.map((r) => r.startupTime), 0.7);

  return (
    <section className="bg-slate-900/40 border border-slate-800/80 p-4 rounded-xl space-y-4">
      {/* Header & Benchmark Runner Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
              <Zap className="w-4 h-4 text-cyan-400" />
              Performance Analysis &amp; Benchmark Suite
            </h2>
            <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              Benchmark Suite
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Container startup latency measurement, kernel resource isolation verification, and virtualization overhead evaluation
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={onRunPerformanceTest}
            disabled={isRunningTest}
            className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white text-[10px] font-bold rounded uppercase transition-colors flex items-center gap-1.5 disabled:opacity-50 shadow-sm shadow-cyan-900/30"
          >
            <RotateCw className={`w-3 h-3 ${isRunningTest ? 'animate-spin' : ''}`} />
            <span>{isRunningTest ? 'Running Benchmark...' : 'Run Performance Test'}</span>
          </button>
        </div>
      </div>

      {/* 3 Metric Badges: Avg Startup, Resource Isolation, Performance Overhead */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Metric 1 */}
        <div className="p-3.5 rounded-lg bg-slate-950/60 border border-slate-800 flex items-center gap-3">
          <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
            <Zap className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
              Avg Startup Time
            </span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-lg font-bold text-cyan-400 font-mono">
                {report.avgStartupTime.toFixed(2)}s
              </span>
              <span className="text-[10px] text-emerald-400 font-semibold">(sub-second)</span>
            </div>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="p-3.5 rounded-lg bg-slate-950/60 border border-slate-800 flex items-center gap-3">
          <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
              Resource Isolation
            </span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-xs font-bold text-white">
                {report.resourceIsolationStatus}
              </span>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            </div>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="p-3.5 rounded-lg bg-slate-950/60 border border-slate-800 flex items-center gap-3">
          <div className="p-2 rounded-lg bg-purple-500/10 text-purple-400 border border-purple-500/20">
            <TrendingDown className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
              Virtualization Overhead
            </span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-lg font-bold text-purple-400 font-mono">
                {report.performanceOverhead.toFixed(1)}%
              </span>
              <span className="text-[10px] text-emerald-400 font-semibold">({report.overheadLevel})</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Dual-View: Startup Time Comparison Chart & Overhead Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {/* Startup Times Comparison Horizontal Bar Chart (7 Cols) */}
        <div className="lg:col-span-7 p-3.5 rounded-lg bg-slate-950/60 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-3.5 h-3.5 text-cyan-400" />
              <h3 className="text-[10px] font-bold text-white uppercase tracking-widest">
                Startup Latency by Workload
              </h3>
            </div>
            <span className="text-[10px] text-slate-500 font-mono">Last Run: {report.timestamp}</span>
          </div>

          {/* Horizontal Comparison Bars */}
          <div className="space-y-2.5 pt-1">
            {report.results.map((res) => {
              const widthPct = Math.min(100, Math.round((res.startupTime / maxStartup) * 100));
              return (
                <div key={res.containerId} className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-400"></span>
                      {res.name} <span className="text-slate-500 font-normal">({res.workload})</span>
                    </span>
                    <span className="font-mono font-bold text-cyan-400 text-xs">
                      {res.startupTime.toFixed(2)} sec
                    </span>
                  </div>
                  <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-cyan-500 transition-all duration-700 ease-out"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-2.5 rounded bg-slate-900 border border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
            <span>Calculated Arithmetic Mean (Avg Startup):</span>
            <strong className="font-mono text-cyan-400 text-xs">{report.avgStartupTime.toFixed(2)} sec</strong>
          </div>
        </div>

        {/* Overhead & Host Baseline vs Virtualization Breakdown (5 Cols) */}
        <div className="lg:col-span-5 p-3.5 rounded-lg bg-slate-950/60 border border-slate-800 flex flex-col justify-between space-y-3">
          <div>
            <div className="flex items-center gap-2 mb-2.5">
              <Server className="w-3.5 h-3.5 text-purple-400" />
              <h3 className="text-[10px] font-bold text-white uppercase tracking-widest">
                Host Baseline vs Virtualization Load
              </h3>
            </div>

            {/* Visual Stacked Overhead Diagram */}
            <div className="space-y-2">
              <div className="p-2.5 rounded bg-slate-900/90 border border-slate-800 flex items-center justify-between text-[11px]">
                <span className="text-slate-400 flex items-center gap-2">
                  <span className="w-2 h-2 rounded bg-slate-600"></span>
                  Host Baseline CPU:
                </span>
                <strong className="font-mono text-white text-xs">{report.hostBaselineCpu.toFixed(1)}%</strong>
              </div>

              <div className="p-2.5 rounded bg-slate-900/90 border border-slate-800 flex items-center justify-between text-[11px]">
                <span className="text-slate-400 flex items-center gap-2">
                  <span className="w-2 h-2 rounded bg-blue-500"></span>
                  Simulated Container Load:
                </span>
                <strong className="font-mono text-blue-400 text-xs">{report.containerWorkloadCpu.toFixed(1)}%</strong>
              </div>

              <div className="p-2.5 rounded bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-between text-[11px] text-cyan-300">
                <span className="flex items-center gap-2 font-bold">
                  <span className="w-2 h-2 rounded bg-cyan-400"></span>
                  Virtualization Overhead:
                </span>
                <strong className="font-mono text-sm font-bold text-cyan-400">
                  {report.performanceOverhead.toFixed(1)}% ({report.overheadLevel})
                </strong>
              </div>
            </div>
          </div>

          <div className="text-[11px] text-slate-400 bg-slate-900/80 p-2.5 rounded border border-slate-800 leading-relaxed">
            <strong className="text-white block mb-0.5">OS Virtualization Principle:</strong>
            Sharing the host Linux kernel directly avoids full guest hypervisor emulation, yielding <strong>&lt; 5% virtualization overhead</strong>.
          </div>
        </div>
      </div>
    </section>
  );
};
