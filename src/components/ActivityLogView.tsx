import React, { useState } from 'react';
import { 
  Terminal, 
  Trash2, 
  Filter, 
  Download, 
  Clock, 
  CheckCircle, 
  AlertTriangle, 
  Zap,
  Layers
} from 'lucide-react';
import { ActivityLog, LogType } from '../types';

interface ActivityLogViewProps {
  logs: ActivityLog[];
  onClearLogs: () => void;
}

export const ActivityLogView: React.FC<ActivityLogViewProps> = ({
  logs,
  onClearLogs,
}) => {
  const [filterType, setFilterType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filteredLogs = logs.filter((log) => {
    const matchesType = filterType === 'all' || log.type === filterType;
    const matchesSearch =
      log.message.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (log.containerName && log.containerName.toLowerCase().includes(searchQuery.toLowerCase())) ||
      log.action.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesType && matchesSearch;
  });

  const getLogBorder = (type: LogType, action: string) => {
    if (action === 'ALERT') return 'border-amber-500 bg-amber-500/5';
    if (action === 'START' || action === 'START_ALL') return 'border-emerald-500';
    if (action === 'STOP' || action === 'STOP_ALL') return 'border-rose-500';
    if (action === 'RESTART' || action === 'RESTART_ALL') return 'border-cyan-500';
    if (type === 'warning') return 'border-amber-500';
    if (type === 'perf') return 'border-purple-500';
    return 'border-slate-700';
  };

  const getLogBadge = (type: LogType, action: string) => {
    if (action === 'ALERT') {
      return 'bg-amber-500/20 text-amber-300 border-amber-500/40 font-bold';
    }
    if (action === 'START' || action === 'START_ALL') {
      return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
    }
    if (action === 'STOP' || action === 'STOP_ALL') {
      return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
    }
    if (action === 'RESTART' || action === 'RESTART_ALL') {
      return 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20';
    }
    if (type === 'warning') {
      return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
    }
    return 'bg-slate-800 text-slate-300 border-slate-700';
  };

  const exportLogsAsText = () => {
    const textContent = logs
      .map((l) => `[${l.timestamp}] [${l.action}] ${l.containerName ? `${l.containerName}: ` : ''}${l.message}`)
      .join('\n');
    const blob = new Blob([textContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `container-virtualization-logs-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="bg-slate-900/40 border border-slate-800/80 p-4 rounded-xl space-y-3">
      {/* Header & Log Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
              <Terminal className="w-4 h-4 text-emerald-500" />
              Activity Log &amp; Kernel Events
            </h2>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-slate-800 text-slate-400 border border-slate-700">
              {logs.length} entries
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Real-time audit trail of lifecycle events, cgroups re-allocations, and benchmark results
          </p>
        </div>

        {/* Action Buttons: Filter, Clear, Export */}
        <div className="flex items-center flex-wrap gap-2">
          {/* Search bar */}
          <input
            type="text"
            placeholder="Search logs..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-slate-950/80 border border-slate-800 rounded px-2.5 py-1 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 w-32 sm:w-40"
          />

          {/* Type Filter */}
          <div className="flex items-center bg-slate-950 rounded border border-slate-800 px-2 py-1 text-xs">
            <Filter className="w-3 h-3 text-slate-500 mr-1.5" />
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="bg-transparent text-slate-300 focus:outline-none text-xs cursor-pointer"
            >
              <option value="all">All Events</option>
              <option value="lifecycle">Lifecycle</option>
              <option value="perf">Performance</option>
              <option value="warning">Warnings</option>
              <option value="system">System</option>
            </select>
          </div>

          <button
            onClick={exportLogsAsText}
            title="Download log history"
            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs transition-all flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline text-[10px] font-bold uppercase">Export</span>
          </button>

          <button
            onClick={onClearLogs}
            className="px-2.5 py-1 rounded bg-slate-800 hover:bg-rose-900/40 text-slate-300 hover:text-rose-300 border border-slate-700 text-[10px] font-bold uppercase transition-all flex items-center gap-1"
          >
            <Trash2 className="w-3 h-3" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Log Feed Terminal Window */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3 flex flex-col gap-2 overflow-y-auto max-h-[170px]">
        {filteredLogs.length === 0 ? (
          <div className="text-center py-6 text-xs text-slate-500 font-mono">
            No log events found matching the filter criteria.
          </div>
        ) : (
          filteredLogs.map((log) => {
            const borderCls = getLogBorder(log.type, log.action);
            const badgeCls = getLogBadge(log.type, log.action);
            return (
              <div
                key={log.id}
                className={`border-l-2 ${borderCls} pl-3 py-1 bg-slate-800/20 rounded-r flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px] hover:bg-slate-800/40 transition-colors`}
              >
                <div className="flex items-center flex-wrap gap-2">
                  <span className="text-[10px] text-cyan-500 font-mono">
                    {log.timestamp}
                  </span>

                  <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold font-mono uppercase border ${badgeCls}`}>
                    {log.action}
                  </span>

                  {log.containerName && (
                    <span className="text-[10px] text-slate-400 font-mono">
                      [{log.containerName}]
                    </span>
                  )}

                  <span className="text-slate-300">
                    {log.message}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};
