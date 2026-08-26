import React, { useState, useMemo } from 'react';
import { 
  Database, 
  HardDrive, 
  Save, 
  Download, 
  Upload, 
  Trash2, 
  TrendingUp, 
  Activity, 
  Layers, 
  CheckCircle2, 
  Clock, 
  Search, 
  Filter, 
  BarChart3, 
  LineChart, 
  Cpu, 
  Server, 
  Eye, 
  RotateCcw, 
  Cloud, 
  CloudCheck, 
  AlertTriangle,
  FileJson,
  FileSpreadsheet,
  Zap,
  Sparkles,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { 
  DataSnapshotRecord, 
  ContainerData, 
  PerformanceReport, 
  StorageRecordType,
  TelemetryGraphPoint 
} from '../types';
import { auth, signInWithGoogle, signOut, saveSnapshotToFirestore, deleteSnapshotFromFirestore } from '../lib/firebase';
import { User } from 'firebase/auth';

interface DataStorageVaultProps {
  records: DataSnapshotRecord[];
  containers: ContainerData[];
  currentPerformanceReport: PerformanceReport;
  telemetryHistory: TelemetryGraphPoint[];
  onCaptureSnapshot: (label?: string, notes?: string) => void;
  onSaveBenchmark: () => void;
  onDeleteRecord: (id: string) => void;
  onClearAllRecords: () => void;
  onRestoreSnapshot: (record: DataSnapshotRecord) => void;
  onImportRecords: (records: DataSnapshotRecord[]) => void;
  currentUser: User | null;
  autoRecordEnabled: boolean;
  onToggleAutoRecord: () => void;
}

export const DataStorageVault: React.FC<DataStorageVaultProps> = ({
  records,
  containers,
  currentPerformanceReport,
  telemetryHistory,
  onCaptureSnapshot,
  onSaveBenchmark,
  onDeleteRecord,
  onClearAllRecords,
  onRestoreSnapshot,
  onImportRecords,
  currentUser,
  autoRecordEnabled,
  onToggleAutoRecord,
}) => {
  const [activeTab, setActiveTab] = useState<'visualizations' | 'records'>('visualizations');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [customLabel, setCustomLabel] = useState<string>('');
  const [inspectedRecord, setInspectedRecord] = useState<DataSnapshotRecord | null>(null);
  const [activeGraphMetric, setActiveGraphMetric] = useState<'cpu' | 'memory' | 'containers'>('cpu');
  const [cloudSyncStatus, setCloudSyncStatus] = useState<string>('');
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // Filtered records
  const filteredRecords = useMemo(() => {
    return records.filter((rec) => {
      const matchesType = selectedTypeFilter === 'all' || rec.type === selectedTypeFilter;
      const matchesQuery = 
        rec.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
        rec.timestamp.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (rec.notes && rec.notes.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesType && matchesQuery;
    });
  }, [records, selectedTypeFilter, searchQuery]);

  // Handle Manual Snapshot
  const handleCreateSnapshot = () => {
    const label = customLabel.trim() || `Manual Snapshot #${records.length + 1}`;
    onCaptureSnapshot(label);
    setCustomLabel('');
  };

  // Export records to JSON file
  const handleExportJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(records, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `container_telemetry_vault_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Export records to CSV file
  const handleExportCSV = () => {
    if (records.length === 0) return;
    const headers = ["ID", "Timestamp", "ISO_Date", "Label", "Type", "Running_Containers", "Total_Containers", "Avg_CPU_Pct", "Total_Mem_MB", "Avg_IO_Pct", "Notes"];
    const rows = records.map(r => [
      `"${r.id}"`,
      `"${r.timestamp}"`,
      `"${r.isoDate}"`,
      `"${r.label}"`,
      `"${r.type}"`,
      r.runningContainers,
      r.totalContainers,
      r.avgCpuUsage,
      r.totalMemUsageMB,
      r.avgIoActivity,
      `"${(r.notes || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `container_telemetry_records_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  // Handle JSON Import
  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    if (e.target.files && e.target.files[0]) {
      fileReader.readAsText(e.target.files[0], "UTF-8");
      fileReader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target?.result as string);
          if (Array.isArray(parsed)) {
            onImportRecords(parsed);
          } else if (parsed && typeof parsed === 'object' && parsed.id) {
            onImportRecords([parsed]);
          }
        } catch (err) {
          alert('Failed to parse uploaded JSON dataset.');
        }
      };
    }
  };

  // Sync selected or all records to Firestore
  const handleSyncToFirestore = async (record: DataSnapshotRecord) => {
    if (!currentUser) {
      setCloudSyncStatus('Sign in to sync with Cloud');
      setTimeout(() => setCloudSyncStatus(''), 3500);
      return;
    }

    try {
      setIsSyncing(true);
      await saveSnapshotToFirestore(currentUser.uid, record);
      setCloudSyncStatus('Snapshot saved to Firestore!');
      setTimeout(() => setCloudSyncStatus(''), 3500);
    } catch (e: any) {
      setCloudSyncStatus('Firestore sync error');
      setTimeout(() => setCloudSyncStatus(''), 3500);
    } finally {
      setIsSyncing(false);
    }
  };

  // Calculate statistics across stored data
  const totalSnapshots = records.filter(r => r.type === 'snapshot').length;
  const totalBenchmarks = records.filter(r => r.type === 'benchmark').length;
  const totalAlertEvents = records.filter(r => r.type === 'alert_event').length;
  const maxRecordedCpu = records.length > 0 ? Math.max(...records.map(r => r.avgCpuUsage), 0) : 0;
  const maxRecordedMem = records.length > 0 ? Math.max(...records.map(r => r.totalMemUsageMB), 0) : 0;

  // Chart data: prepare historical timeline points from records and telemetry history
  const chartPoints = useMemo(() => {
    if (records.length >= 2) {
      // Use stored records chronologically
      return [...records].reverse().map(r => ({
        label: r.timestamp,
        cpu: r.avgCpuUsage,
        mem: r.totalMemUsageMB,
        containers: r.runningContainers,
        type: r.type,
      }));
    }
    // Fallback to recent telemetry history if few snapshots
    return telemetryHistory.map(th => ({
      label: th.time,
      cpu: th.avgCpu,
      mem: th.totalMem,
      containers: th.activeCount,
      type: 'telemetry_sample',
    }));
  }, [records, telemetryHistory]);

  const maxVal = useMemo(() => {
    if (activeGraphMetric === 'cpu') return 100;
    if (activeGraphMetric === 'memory') {
      const highestMem = Math.max(...chartPoints.map(p => p.mem), 1000);
      return Math.ceil(highestMem / 500) * 500;
    }
    return 5;
  }, [chartPoints, activeGraphMetric]);

  return (
    <section id="data-storage-vault" className="bg-slate-900/40 border border-slate-800/80 p-4 lg:p-5 rounded-xl space-y-4 shadow-xl shadow-black/20">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
              <Database className="w-4 h-4" />
            </div>
            <h2 className="text-sm lg:text-base font-bold text-white tracking-tight">
              Data Storage &amp; Telemetry Vault
            </h2>
            <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
              {records.length} Records Stored
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Persistent storage repository for container telemetry snapshots, cgroup metrics, and performance benchmarks with real-time graphs.
          </p>
        </div>

        {/* Cloud Auth & Action Toolbar */}
        <div className="flex items-center flex-wrap gap-2">
          {/* Cloud Sign-in indicator */}
          {currentUser ? (
            <div className="flex items-center gap-2 px-2.5 py-1 bg-slate-800/90 border border-slate-700 rounded-lg text-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span className="text-[11px] text-slate-300 font-medium truncate max-w-[120px]">
                {currentUser.displayName || currentUser.email}
              </span>
              <button 
                onClick={() => signOut()}
                className="text-[10px] text-slate-400 hover:text-rose-400 underline ml-1"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <button
              onClick={() => signInWithGoogle()}
              className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold rounded uppercase transition-colors border border-slate-700 flex items-center gap-1.5 shadow-sm"
              title="Authenticate to persist and sync snapshots to Firestore"
            >
              <Cloud className="w-3 h-3 text-cyan-400" />
              <span>Google Cloud Sync</span>
            </button>
          )}

          {/* Auto-Record Telemetry Toggle */}
          <button
            onClick={onToggleAutoRecord}
            className={`px-2.5 py-1.5 text-[10px] font-bold rounded uppercase transition-all flex items-center gap-1.5 border ${
              autoRecordEnabled 
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-sm' 
                : 'bg-slate-800 hover:bg-slate-700 text-slate-400 border-slate-700'
            }`}
            title="Automatically capture snapshots every 10 seconds"
          >
            <Activity className={`w-3 h-3 ${autoRecordEnabled ? 'animate-spin text-emerald-400' : ''}`} />
            <span>Auto-Record: {autoRecordEnabled ? 'ON' : 'OFF'}</span>
          </button>

          {/* Export & Import Actions */}
          <button
            onClick={handleExportJSON}
            disabled={records.length === 0}
            title="Export all stored records as JSON"
            className="p-1.5 px-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-cyan-400 text-[10px] font-bold rounded uppercase transition-colors border border-slate-700 flex items-center gap-1 disabled:opacity-40"
          >
            <FileJson className="w-3 h-3 text-cyan-400" />
            <span className="hidden sm:inline">JSON</span>
          </button>

          <button
            onClick={handleExportCSV}
            disabled={records.length === 0}
            title="Export records to CSV format"
            className="p-1.5 px-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-cyan-400 text-[10px] font-bold rounded uppercase transition-colors border border-slate-700 flex items-center gap-1 disabled:opacity-40"
          >
            <FileSpreadsheet className="w-3 h-3 text-emerald-400" />
            <span className="hidden sm:inline">CSV</span>
          </button>

          {/* Import JSON File Input */}
          <label className="p-1.5 px-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-cyan-400 text-[10px] font-bold rounded uppercase transition-colors border border-slate-700 flex items-center gap-1 cursor-pointer">
            <Upload className="w-3 h-3 text-blue-400" />
            <span className="hidden sm:inline">Import</span>
            <input type="file" accept=".json" onChange={handleImportFile} className="hidden" />
          </label>
        </div>
      </div>

      {/* Snapshot Capture Form */}
      <div className="bg-slate-950/60 p-3 rounded-lg border border-slate-800/80 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
        <div className="flex-1 flex items-center gap-2">
          <input
            type="text"
            placeholder="Snapshot label (e.g. 'Post-Stress Test Run 1', 'Baseline Nominal')..."
            value={customLabel}
            onChange={(e) => setCustomLabel(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreateSnapshot()}
            className="w-full bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleCreateSnapshot}
            className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 shadow-sm shadow-cyan-900/40"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Store Snapshot</span>
          </button>

          <button
            onClick={onSaveBenchmark}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-bold rounded-lg transition-colors border border-slate-700 flex items-center justify-center gap-1.5"
            title="Save current performance test metrics into vault"
          >
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">Store Benchmark</span>
          </button>
        </div>
      </div>

      {/* Storage Overview Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="bg-slate-950/40 p-2.5 rounded-lg border border-slate-800/60">
          <div className="text-[10px] text-slate-400 uppercase font-semibold flex items-center justify-between">
            <span>Total Vault Records</span>
            <HardDrive className="w-3 h-3 text-cyan-400" />
          </div>
          <div className="text-base sm:text-lg font-bold font-mono text-white mt-0.5">
            {records.length}
          </div>
          <div className="text-[9px] text-slate-500 mt-0.5">
            {totalSnapshots} snapshots &bull; {totalBenchmarks} benchmarks
          </div>
        </div>

        <div className="bg-slate-950/40 p-2.5 rounded-lg border border-slate-800/60">
          <div className="text-[10px] text-slate-400 uppercase font-semibold flex items-center justify-between">
            <span>Peak Recorded CPU</span>
            <Cpu className="w-3 h-3 text-amber-400" />
          </div>
          <div className="text-base sm:text-lg font-bold font-mono text-amber-400 mt-0.5">
            {maxRecordedCpu}%
          </div>
          <div className="text-[9px] text-slate-500 mt-0.5">
            Across stored telemetry data
          </div>
        </div>

        <div className="bg-slate-950/40 p-2.5 rounded-lg border border-slate-800/60">
          <div className="text-[10px] text-slate-400 uppercase font-semibold flex items-center justify-between">
            <span>Peak Recorded RAM</span>
            <Server className="w-3 h-3 text-blue-400" />
          </div>
          <div className="text-base sm:text-lg font-bold font-mono text-blue-400 mt-0.5">
            {maxRecordedMem} MB
          </div>
          <div className="text-[9px] text-slate-500 mt-0.5">
            cgroups memory allocation
          </div>
        </div>

        <div className="bg-slate-950/40 p-2.5 rounded-lg border border-slate-800/60">
          <div className="text-[10px] text-slate-400 uppercase font-semibold flex items-center justify-between">
            <span>Threshold Events</span>
            <AlertTriangle className="w-3 h-3 text-rose-400" />
          </div>
          <div className="text-base sm:text-lg font-bold font-mono text-rose-400 mt-0.5">
            {totalAlertEvents}
          </div>
          <div className="text-[9px] text-slate-500 mt-0.5">
            &gt;90% limit breach samples
          </div>
        </div>
      </div>

      {/* Navigation Tabs (Graphs vs Records Explorer) */}
      <div className="flex items-center justify-between border-b border-slate-800 pt-1">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('visualizations')}
            className={`px-3 py-1.5 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === 'visualizations'
                ? 'border-cyan-500 text-cyan-400 bg-cyan-500/5'
                : 'border-transparent text-slate-400 hover:text-slate-300'
            }`}
          >
            <LineChart className="w-3.5 h-3.5" />
            <span>Interactive Graphs</span>
          </button>

          <button
            onClick={() => setActiveTab('records')}
            className={`px-3 py-1.5 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === 'records'
                ? 'border-cyan-500 text-cyan-400 bg-cyan-500/5'
                : 'border-transparent text-slate-400 hover:text-slate-300'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Stored Records Explorer ({filteredRecords.length})</span>
          </button>
        </div>

        {cloudSyncStatus && (
          <span className="text-[10px] font-mono text-emerald-400 animate-in fade-in pb-1">
            {cloudSyncStatus}
          </span>
        )}
      </div>

      {/* TAB 1: VISUALIZATIONS & GRAPHS */}
      {activeTab === 'visualizations' && (
        <div className="space-y-4">
          {/* Graph Selector & Metric Toggles */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-950/40 p-2.5 rounded-lg border border-slate-800/60">
            <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-cyan-400" />
              <span>Historical Telemetry &amp; Resource Trends</span>
            </span>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setActiveGraphMetric('cpu')}
                className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase transition-all ${
                  activeGraphMetric === 'cpu'
                    ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                Avg CPU Usage (%)
              </button>

              <button
                onClick={() => setActiveGraphMetric('memory')}
                className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase transition-all ${
                  activeGraphMetric === 'memory'
                    ? 'bg-blue-500/20 text-blue-400 border border-blue-500/40'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                Total Memory (MB)
              </button>

              <button
                onClick={() => setActiveGraphMetric('containers')}
                className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase transition-all ${
                  activeGraphMetric === 'containers'
                    ? 'bg-purple-500/20 text-purple-400 border border-purple-500/40'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                Active Containers
              </button>
            </div>
          </div>

          {/* SVG Responsive Line / Area Chart */}
          <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800/80 relative">
            <div className="flex justify-between items-center text-[10px] text-slate-500 mb-2 font-mono">
              <span>{maxVal} {activeGraphMetric === 'cpu' ? '%' : activeGraphMetric === 'memory' ? 'MB' : 'Pods'}</span>
              <span>Metric: {activeGraphMetric.toUpperCase()} Over Recorded Timeline</span>
              <span>0</span>
            </div>

            {/* SVG Chart Drawing */}
            <div className="h-44 w-full relative">
              <svg className="w-full h-full overflow-visible" preserveAspectRatio="none" viewBox="0 0 500 150">
                {/* Horizontal Grid lines */}
                <line x1="0" y1="0" x2="500" y2="0" stroke="#334155" strokeDasharray="3 3" strokeWidth="0.5" />
                <line x1="0" y1="37.5" x2="500" y2="37.5" stroke="#334155" strokeDasharray="3 3" strokeWidth="0.5" />
                <line x1="0" y1="75" x2="500" y2="75" stroke="#334155" strokeDasharray="3 3" strokeWidth="0.5" />
                <line x1="0" y1="112.5" x2="500" y2="112.5" stroke="#334155" strokeDasharray="3 3" strokeWidth="0.5" />
                <line x1="0" y1="150" x2="500" y2="150" stroke="#475569" strokeWidth="1" />

                {/* Plot Data Path */}
                {chartPoints.length > 0 && (() => {
                  const pointsCount = chartPoints.length;
                  const stepX = 500 / Math.max(pointsCount - 1, 1);

                  const pathCoords = chartPoints.map((p, idx) => {
                    const x = idx * stepX;
                    const val = activeGraphMetric === 'cpu' ? p.cpu : activeGraphMetric === 'memory' ? p.mem : p.containers;
                    const normalized = Math.min(Math.max(val / maxVal, 0), 1);
                    const y = 150 - (normalized * 140) - 5; // offset slightly
                    return { x, y, val, label: p.label };
                  });

                  const lineString = pathCoords.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`).join(' ');
                  const areaString = `${lineString} L ${pathCoords[pathCoords.length - 1].x} 150 L 0 150 Z`;

                  const strokeColor = activeGraphMetric === 'cpu' ? '#06b6d4' : activeGraphMetric === 'memory' ? '#3b82f6' : '#a855f7';
                  const fillColor = activeGraphMetric === 'cpu' ? 'rgba(6, 182, 212, 0.15)' : activeGraphMetric === 'memory' ? 'rgba(59, 130, 246, 0.15)' : 'rgba(168, 85, 247, 0.15)';

                  return (
                    <g>
                      {/* Area Fill */}
                      <path d={areaString} fill={fillColor} />
                      {/* Line Stroke */}
                      <path d={lineString} fill="none" stroke={strokeColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                      {/* Data point dots */}
                      {pathCoords.map((pt, idx) => (
                        <circle
                          key={idx}
                          cx={pt.x}
                          cy={pt.y}
                          r={pointsCount > 20 ? "2" : "3.5"}
                          fill="#0f172a"
                          stroke={strokeColor}
                          strokeWidth="2"
                        />
                      ))}
                    </g>
                  );
                })()}
              </svg>
            </div>

            {/* Time labels below chart */}
            <div className="flex justify-between items-center text-[9px] text-slate-500 mt-2 font-mono">
              <span>{chartPoints[0]?.label || 'Start'}</span>
              <span>{chartPoints[Math.floor(chartPoints.length / 2)]?.label || 'Mid'}</span>
              <span>{chartPoints[chartPoints.length - 1]?.label || 'Latest'}</span>
            </div>
          </div>

          {/* Secondary Graph: Container Workload Allocation vs Current Telemetry */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {/* 1. CPU Quota vs Recorded Usage Bar Chart */}
            <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-800/80 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <BarChart3 className="w-3.5 h-3.5 text-cyan-400" />
                  <span>CPU CFS Quota Allocation vs Current</span>
                </span>
                <span className="text-[10px] text-slate-500 font-mono">cgroup cpu.cfs_quota_us</span>
              </div>

              <div className="space-y-2">
                {containers.map((c) => {
                  const isRunning = c.status === 'running';
                  const usagePct = isRunning ? (c.cpuUsage / c.cpuLimit) * 100 : 0;
                  const isOverThreshold = usagePct >= 90;

                  return (
                    <div key={c.id} className="space-y-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-slate-400 font-medium">
                          {c.name} ({c.workload})
                        </span>
                        <span className={`font-mono ${isOverThreshold ? 'text-amber-400 font-bold' : 'text-slate-400'}`}>
                          {c.cpuUsage}% / {c.cpuLimit}% Limit
                        </span>
                      </div>
                      <div className="h-2 bg-slate-800 rounded-full overflow-hidden flex">
                        <div
                          className={`h-full transition-all duration-300 ${
                            isOverThreshold ? 'bg-amber-500 animate-pulse' : 'bg-cyan-500'
                          }`}
                          style={{ width: `${Math.min(usagePct, 100)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 2. Memory Isolation vs Limits */}
            <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-800/80 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <Server className="w-3.5 h-3.5 text-blue-400" />
                  <span>Memory Isolation Allocation (MB)</span>
                </span>
                <span className="text-[10px] text-slate-500 font-mono">cgroup memory.limit</span>
              </div>

              <div className="space-y-2">
                {containers.map((c) => {
                  const isRunning = c.status === 'running';
                  const memPct = isRunning ? (c.memUsage / c.memLimit) * 100 : 0;
                  const isOverThreshold = memPct >= 90;

                  return (
                    <div key={c.id} className="space-y-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-slate-400 font-medium">
                          {c.name}
                        </span>
                        <span className={`font-mono ${isOverThreshold ? 'text-amber-400 font-bold' : 'text-slate-400'}`}>
                          {c.memUsage}MB / {c.memLimit}MB Limit
                        </span>
                      </div>
                      <div className="h-2 bg-slate-800 rounded-full overflow-hidden flex">
                        <div
                          className={`h-full transition-all duration-300 ${
                            isOverThreshold ? 'bg-rose-500 animate-pulse' : 'bg-blue-500'
                          }`}
                          style={{ width: `${Math.min(memPct, 100)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: STORED RECORDS EXPLORER */}
      {activeTab === 'records' && (
        <div className="space-y-3">
          {/* Filters & Search Toolbar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 bg-slate-950/40 p-2.5 rounded-lg border border-slate-800/60">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search stored snapshots, timestamps, labels..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded pl-8 pr-3 py-1 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
              />
            </div>

            {/* Type Filter Buttons */}
            <div className="flex items-center gap-1 shrink-0 overflow-x-auto">
              {['all', 'snapshot', 'benchmark', 'alert_event'].map((type) => (
                <button
                  key={type}
                  onClick={() => setSelectedTypeFilter(type)}
                  className={`px-2 py-1 rounded text-[10px] font-bold uppercase transition-colors whitespace-nowrap ${
                    selectedTypeFilter === type
                      ? 'bg-cyan-600 text-white'
                      : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  {type === 'all' ? 'All Records' : type.replace('_', ' ')}
                </button>
              ))}

              {records.length > 0 && (
                <button
                  onClick={onClearAllRecords}
                  title="Purge all stored local records"
                  className="px-2 py-1 bg-slate-900 hover:bg-rose-950/60 text-slate-400 hover:text-rose-300 border border-slate-800 hover:border-rose-800/60 rounded text-[10px] font-bold uppercase transition-colors ml-1"
                >
                  Clear All
                </button>
              )}
            </div>
          </div>

          {/* Stored Records List */}
          {filteredRecords.length === 0 ? (
            <div className="text-center py-10 bg-slate-950/40 rounded-xl border border-slate-800/40 space-y-2">
              <Database className="w-8 h-8 text-slate-600 mx-auto" />
              <p className="text-xs text-slate-400 font-medium">No stored telemetry records found</p>
              <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
                Use the &quot;Store Snapshot&quot; or &quot;Store Benchmark&quot; buttons above to record state into the persistent vault.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {filteredRecords.map((rec) => {
                const isBenchmark = rec.type === 'benchmark';
                const isAlert = rec.type === 'alert_event';

                return (
                  <div
                    key={rec.id}
                    className="bg-slate-950/60 border border-slate-800/80 hover:border-slate-700/80 rounded-xl p-3 flex flex-col justify-between gap-2.5 transition-all group"
                  >
                    <div>
                      {/* Record Header */}
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-white tracking-tight">
                              {rec.label}
                            </span>
                            <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold uppercase ${
                              isBenchmark 
                                ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30' 
                                : isAlert 
                                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' 
                                  : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                            }`}>
                              {rec.type}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 text-[10px] text-slate-500 font-mono mt-0.5">
                            <Clock className="w-2.5 h-2.5" />
                            <span>{rec.timestamp}</span>
                            <span>&bull;</span>
                            <span>{rec.runningContainers}/{rec.totalContainers} Running</span>
                          </div>
                        </div>

                        {/* Quick Delete Record */}
                        <button
                          onClick={() => onDeleteRecord(rec.id)}
                          className="text-slate-500 hover:text-rose-400 p-1 rounded hover:bg-slate-800 transition-colors"
                          title="Delete snapshot"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>

                      {/* Snapshot Metrics Grid */}
                      <div className="grid grid-cols-3 gap-2 mt-2 bg-slate-900/60 p-2 rounded-lg border border-slate-800/60 text-center">
                        <div>
                          <div className="text-[9px] text-slate-500 uppercase">Avg CPU</div>
                          <div className="text-xs font-mono font-bold text-cyan-400">{rec.avgCpuUsage}%</div>
                        </div>
                        <div>
                          <div className="text-[9px] text-slate-500 uppercase">Total RAM</div>
                          <div className="text-xs font-mono font-bold text-blue-400">{rec.totalMemUsageMB} MB</div>
                        </div>
                        <div>
                          <div className="text-[9px] text-slate-500 uppercase">Avg I/O</div>
                          <div className="text-xs font-mono font-bold text-purple-400">{rec.avgIoActivity}%</div>
                        </div>
                      </div>
                    </div>

                    {/* Actions: Inspect, Restore to Simulator, Sync to Cloud */}
                    <div className="flex items-center justify-between border-t border-slate-800/80 pt-2 text-[10px]">
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => setInspectedRecord(rec)}
                          className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded border border-slate-700 transition-colors flex items-center gap-1"
                        >
                          <Eye className="w-3 h-3 text-cyan-400" />
                          <span>Inspect</span>
                        </button>

                        <button
                          onClick={() => onRestoreSnapshot(rec)}
                          className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded border border-slate-700 transition-colors flex items-center gap-1"
                          title="Restore this container state into live simulator"
                        >
                          <RotateCcw className="w-3 h-3 text-emerald-400" />
                          <span>Restore</span>
                        </button>
                      </div>

                      <button
                        onClick={() => handleSyncToFirestore(rec)}
                        disabled={isSyncing}
                        className="px-2 py-1 bg-slate-800 hover:bg-cyan-950/60 text-slate-400 hover:text-cyan-300 rounded border border-slate-700 transition-colors flex items-center gap-1"
                        title="Upload snapshot to Firestore database"
                      >
                        <Cloud className="w-3 h-3 text-cyan-400" />
                        <span>Save Cloud</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Snapshot Deep Inspector Modal */}
      {inspectedRecord && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-5 shadow-2xl space-y-4 max-h-[85vh] flex flex-col">
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-3 border-b border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-white">
                    Snapshot Inspector: {inspectedRecord.label}
                  </h3>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 uppercase">
                    {inspectedRecord.type}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                  Captured at: {inspectedRecord.timestamp} &bull; ISO: {inspectedRecord.isoDate}
                </p>
              </div>

              <button
                onClick={() => setInspectedRecord(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                &times;
              </button>
            </div>

            {/* Modal Body: Containers Table */}
            <div className="flex-1 overflow-y-auto space-y-3">
              <div className="text-xs font-bold text-slate-300">
                Container State at Snapshot Moment ({inspectedRecord.containers?.length || 0} Workloads)
              </div>

              <div className="space-y-2">
                {inspectedRecord.containers?.map((c) => (
                  <div key={c.id} className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-xs space-y-1.5">
                    <div className="flex justify-between items-center font-bold text-white">
                      <span>{c.name} ({c.workload})</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] uppercase ${c.status === 'running' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'}`}>
                        {c.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-slate-400 pt-1">
                      <div>CPU Usage: <span className="font-mono text-cyan-400 font-bold">{c.cpuUsage}%</span> / {c.cpuLimit}%</div>
                      <div>Memory: <span className="font-mono text-blue-400 font-bold">{c.memUsage}MB</span> / {c.memLimit}MB</div>
                      <div>I/O: <span className="font-mono text-purple-400 font-bold">{c.ioActivity}%</span></div>
                      <div>PID: <span className="font-mono text-slate-300">{c.pid}</span></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
              <button
                onClick={() => {
                  onRestoreSnapshot(inspectedRecord);
                  setInspectedRecord(null);
                }}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restore to Simulator</span>
              </button>
              <button
                onClick={() => setInspectedRecord(null)}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
