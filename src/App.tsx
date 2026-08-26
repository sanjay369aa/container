import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  ContainerData, 
  ActivityLog, 
  PerformanceReport, 
  PerformanceTestResult, 
  ResourceAlert,
  DataSnapshotRecord,
  TelemetryGraphPoint
} from './types';
import { INITIAL_CONTAINERS, INITIAL_PERFORMANCE_REPORT } from './data/initialData';
import { Header } from './components/Header';
import { TopStats } from './components/TopStats';
import { ContainerGrid } from './components/ContainerGrid';
import { ResourceMonitoring } from './components/ResourceMonitoring';
import { PerformanceAnalysis } from './components/PerformanceAnalysis';
import { ActivityLogView } from './components/ActivityLogView';
import { DataStorageVault } from './components/DataStorageVault';
import { ContainerDetailModal } from './components/ContainerDetailModal';
import { CreateContainerModal } from './components/CreateContainerModal';
import { CodeViewerModal } from './components/CodeViewerModal';
import { NotificationOverlay } from './components/NotificationOverlay';
import { auth, subscribeToAuth, saveSnapshotToFirestore, getSavedSnapshotsFromFirestore } from './lib/firebase';
import { User } from 'firebase/auth';

const STORAGE_KEY = 'container_virtualization_vault_records_v1';

const INITIAL_VAULT_RECORDS: DataSnapshotRecord[] = [
  {
    id: 'snap-baseline-1',
    timestamp: '10:00:00 AM',
    isoDate: new Date(Date.now() - 3600000).toISOString(),
    label: 'Initial System Baseline (All Idle)',
    type: 'snapshot',
    runningContainers: 0,
    totalContainers: 5,
    avgCpuUsage: 0,
    totalMemUsageMB: 0,
    avgIoActivity: 0,
    containers: INITIAL_CONTAINERS.map(c => ({ ...c, status: 'stopped', cpuUsage: 0, memUsage: 0, ioActivity: 0 })),
    notes: 'Initial cold start state before workload deployment.',
  },
  {
    id: 'snap-baseline-2',
    timestamp: '10:15:30 AM',
    isoDate: new Date(Date.now() - 1800000).toISOString(),
    label: 'Nominal Multi-Container Deployment',
    type: 'snapshot',
    runningContainers: 5,
    totalContainers: 5,
    avgCpuUsage: 38,
    totalMemUsageMB: 1240,
    avgIoActivity: 28,
    containers: INITIAL_CONTAINERS.map(c => ({ ...c, status: 'running' })),
    notes: 'Full cluster running with active cgroup limits.',
  },
  {
    id: 'snap-benchmark-init',
    timestamp: '10:25:00 AM',
    isoDate: new Date(Date.now() - 600000).toISOString(),
    label: 'Standard Benchmark Run (Low Overhead)',
    type: 'benchmark',
    runningContainers: 5,
    totalContainers: 5,
    avgCpuUsage: 45,
    totalMemUsageMB: 1380,
    avgIoActivity: 35,
    containers: INITIAL_CONTAINERS,
    performanceReport: INITIAL_PERFORMANCE_REPORT,
    notes: 'Automated performance test results: 0.38s startup latency, 2.1% overhead.',
  }
];

export default function App() {
  // Current Firebase Auth User
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToAuth((user) => {
      setCurrentUser(user);
    });
    return () => unsubscribe();
  }, []);

  // Main Container State
  const [containers, setContainers] = useState<ContainerData[]>(INITIAL_CONTAINERS);
  const [logs, setLogs] = useState<ActivityLog[]>([
    {
      id: 'log-init',
      timestamp: new Date().toLocaleTimeString(),
      containerName: 'Host OS',
      action: 'BOOT',
      message: 'Container Virtualization Simulation Engine initialized with cgroups v2 and namespace isolation.',
      type: 'system',
    },
  ]);
  const [performanceReport, setPerformanceReport] = useState<PerformanceReport>(INITIAL_PERFORMANCE_REPORT);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isRunningPerfTest, setIsRunningPerfTest] = useState<boolean>(false);

  // Real-Time Notification Overlay State
  const [alerts, setAlerts] = useState<ResourceAlert[]>([]);
  const recentAlertsRef = useRef<{ [key: string]: number }>({});

  // History telemetry data for live sparkline/graph
  const [historyData, setHistoryData] = useState<{ time: string; avgCpu: number; totalMem: number; avgIo: number }[]>([
    { time: '0s', avgCpu: 0, totalMem: 0, avgIo: 0 },
    { time: '2s', avgCpu: 0, totalMem: 0, avgIo: 0 },
    { time: '4s', avgCpu: 0, totalMem: 0, avgIo: 0 },
    { time: '6s', avgCpu: 0, totalMem: 0, avgIo: 0 },
    { time: '8s', avgCpu: 0, totalMem: 0, avgIo: 0 },
  ]);

  // Extended Telemetry Graph Points
  const [telemetryHistory, setTelemetryHistory] = useState<TelemetryGraphPoint[]>([
    { time: '10:00:00', timestampMs: Date.now() - 40000, avgCpu: 12, totalMem: 350, avgIo: 10, activeCount: 2 },
    { time: '10:00:10', timestampMs: Date.now() - 30000, avgCpu: 28, totalMem: 680, avgIo: 22, activeCount: 3 },
    { time: '10:00:20', timestampMs: Date.now() - 20000, avgCpu: 45, totalMem: 1100, avgIo: 35, activeCount: 5 },
    { time: '10:00:30', timestampMs: Date.now() - 10000, avgCpu: 52, totalMem: 1240, avgIo: 40, activeCount: 5 },
    { time: '10:00:40', timestampMs: Date.now(), avgCpu: 38, totalMem: 1050, avgIo: 25, activeCount: 5 },
  ]);

  // Data Storage Vault Records
  const [vaultRecords, setVaultRecords] = useState<DataSnapshotRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Could not read saved telemetry vault from localStorage:', e);
    }
    return INITIAL_VAULT_RECORDS;
  });

  // Save vault records to localStorage whenever they change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(vaultRecords));
    } catch (e) {
      console.warn('Could not persist telemetry vault to localStorage:', e);
    }
  }, [vaultRecords]);

  // Auto-record telemetry interval toggle
  const [autoRecordEnabled, setAutoRecordEnabled] = useState<boolean>(false);

  // Modals state
  const [inspectedContainer, setInspectedContainer] = useState<ContainerData | null>(null);
  const [isCodeModalOpen, setIsCodeModalOpen] = useState<boolean>(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);

  // Helper for adding structured activity logs
  const addLog = useCallback((action: string, message: string, containerName?: string, type: 'lifecycle' | 'perf' | 'warning' | 'info' | 'system' = 'info') => {
    const newLog: ActivityLog = {
      id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      timestamp: new Date().toLocaleTimeString(),
      containerName,
      action,
      message,
      type,
    };
    setLogs((prev) => [newLog, ...prev.slice(0, 49)]); // Keep latest 50 logs
  }, []);

  // Realistic Workload Metric Generator clamped by cgroup limits
  const generateMetricsForContainer = useCallback((c: ContainerData) => {
    let cpu = 0;
    let mem = 0;
    let io = 0;

    switch (c.workload) {
      case 'CPU Intensive':
        cpu = Math.floor(Math.random() * (95 - 72 + 1)) + 72;
        mem = Math.floor(Math.random() * (200 - 100 + 1)) + 100;
        io = Math.floor(Math.random() * (30 - 10 + 1)) + 10;
        break;
      case 'Memory Intensive':
        cpu = Math.floor(Math.random() * (30 - 10 + 1)) + 10;
        mem = Math.floor(Math.random() * (940 - 750 + 1)) + 750;
        io = Math.floor(Math.random() * (40 - 10 + 1)) + 10;
        break;
      case 'I/O Intensive':
        cpu = Math.floor(Math.random() * (45 - 20 + 1)) + 20;
        mem = Math.floor(Math.random() * (300 - 150 + 1)) + 150;
        io = Math.floor(Math.random() * (100 - 70 + 1)) + 70;
        break;
      case 'Mixed Load':
        cpu = Math.floor(Math.random() * (70 - 40 + 1)) + 40;
        mem = Math.floor(Math.random() * (600 - 300 + 1)) + 300;
        io = Math.floor(Math.random() * (75 - 40 + 1)) + 40;
        break;
      case 'Lightweight / Idle':
      default:
        cpu = Math.floor(Math.random() * (5 - 1 + 1)) + 1;
        mem = Math.floor(Math.random() * (100 - 40 + 1)) + 40;
        io = Math.floor(Math.random() * (8 - 1 + 1)) + 1;
        break;
    }

    cpu = Math.min(cpu, c.cpuLimit);
    mem = Math.min(mem, c.memLimit);

    const isHighStress = (cpu >= c.cpuLimit * 0.90) || (mem >= c.memLimit * 0.90);
    const health = isHighStress ? 'warning' : 'healthy';

    return { cpu, mem, io, health };
  }, []);

  // Action: Define & Add Custom Container to Active Grid
  const handleCreateContainer = useCallback(async (newContainer: ContainerData, autoStart: boolean = true) => {
    setContainers((prev) => [...prev, newContainer]);
    addLog(
      'CREATE',
      `Defined custom container "${newContainer.name}" (ID: c-812${newContainer.id}) with cgroup limits (CPU: ${newContainer.cpuLimit}%, Memory: ${newContainer.memLimit}MB, IO Weight: ${newContainer.cgroupsConfig.blkioWeight}).`,
      newContainer.name,
      'lifecycle'
    );

    if (autoStart) {
      setIsProcessing(true);
      setContainers((prev) =>
        prev.map((c) => (c.id === newContainer.id ? { ...c, status: 'starting' } : c))
      );

      const startupLatency = parseFloat((Math.random() * (0.55 - 0.22) + 0.22).toFixed(2));
      await new Promise((resolve) => setTimeout(resolve, 350));

      setContainers((prev) =>
        prev.map((c) => {
          if (c.id === newContainer.id) {
            const { cpu, mem, io, health } = generateMetricsForContainer(c);
            return {
              ...c,
              status: 'running',
              health,
              startupTime: startupLatency,
              cpuUsage: cpu,
              memUsage: mem,
              ioActivity: io,
            };
          }
          return c;
        })
      );

      addLog('START', `${newContainer.name} deployed immediately. Attached to isolated veth interface & PID namespace.`, newContainer.name, 'lifecycle');
      setIsProcessing(false);
    }
  }, [addLog, generateMetricsForContainer]);

  // Action: Delete / Remove Container Definition
  const handleDeleteContainer = useCallback((id: number) => {
    const target = containers.find(c => c.id === id);
    setContainers((prev) => prev.filter(c => c.id !== id));
    setAlerts((prev) => prev.filter(a => a.containerId !== id));
    if (target) {
      addLog('DELETE', `Removed container definition "${target.name}" (ID: c-812${id}) and freed kernel namespace allocations.`, target.name, 'lifecycle');
    }
  }, [containers, addLog]);

  // Action: Store a Snapshot of current container & system state
  const handleCaptureSnapshot = useCallback((customLabel?: string, notes?: string) => {
    const running = containers.filter(c => c.status === 'running');
    const avgCpu = running.length > 0 ? Math.round(running.reduce((a, b) => a + b.cpuUsage, 0) / running.length) : 0;
    const totalMem = running.reduce((a, b) => a + b.memUsage, 0);
    const avgIo = running.length > 0 ? Math.round(running.reduce((a, b) => a + b.ioActivity, 0) / running.length) : 0;

    const newSnapshot: DataSnapshotRecord = {
      id: `snap-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString(),
      isoDate: new Date().toISOString(),
      label: customLabel || `Snapshot (${running.length} Active Workloads)`,
      type: 'snapshot',
      runningContainers: running.length,
      totalContainers: containers.length,
      avgCpuUsage: avgCpu,
      totalMemUsageMB: totalMem,
      avgIoActivity: avgIo,
      containers: JSON.parse(JSON.stringify(containers)),
      notes: notes || 'Live telemetry snapshot stored in local & cloud database.',
    };

    setVaultRecords(prev => [newSnapshot, ...prev]);
    addLog('SNAPSHOT', `Stored state snapshot "${newSnapshot.label}" with ${running.length} running containers.`, 'Data Vault', 'system');
  }, [containers, addLog]);

  // Action: Store Benchmark Result in Vault
  const handleSaveBenchmark = useCallback(() => {
    const running = containers.filter(c => c.status === 'running');
    const avgCpu = running.length > 0 ? Math.round(running.reduce((a, b) => a + b.cpuUsage, 0) / running.length) : 0;
    const totalMem = running.reduce((a, b) => a + b.memUsage, 0);
    const avgIo = running.length > 0 ? Math.round(running.reduce((a, b) => a + b.ioActivity, 0) / running.length) : 0;

    const newBenchmarkRecord: DataSnapshotRecord = {
      id: `bench-${Date.now()}`,
      timestamp: performanceReport.timestamp || new Date().toLocaleTimeString(),
      isoDate: new Date().toISOString(),
      label: `Benchmark Run (Overhead: ${performanceReport.performanceOverhead}%)`,
      type: 'benchmark',
      runningContainers: running.length,
      totalContainers: containers.length,
      avgCpuUsage: avgCpu,
      totalMemUsageMB: totalMem,
      avgIoActivity: avgIo,
      containers: JSON.parse(JSON.stringify(containers)),
      performanceReport: JSON.parse(JSON.stringify(performanceReport)),
      notes: `Virtualization Overhead: ${performanceReport.performanceOverhead}% (${performanceReport.overheadLevel}). Avg startup: ${performanceReport.avgStartupTime}s.`,
    };

    setVaultRecords(prev => [newBenchmarkRecord, ...prev]);
    addLog('DATA_VAULT', `Saved performance benchmark report to Data Storage Vault.`, 'Benchmark', 'perf');
  }, [containers, performanceReport, addLog]);

  // Action: Delete Single Record
  const handleDeleteRecord = useCallback((id: string) => {
    setVaultRecords(prev => prev.filter(r => r.id !== id));
    addLog('STORAGE', `Deleted record ${id} from Data Storage Vault.`, 'Data Vault', 'system');
  }, [addLog]);

  // Action: Clear All Records
  const handleClearAllRecords = useCallback(() => {
    setVaultRecords([]);
    localStorage.removeItem(STORAGE_KEY);
    addLog('STORAGE', 'Cleared all stored snapshot records from vault.', 'Data Vault', 'system');
  }, [addLog]);

  // Action: Restore Snapshot State into Live Simulator
  const handleRestoreSnapshot = useCallback((record: DataSnapshotRecord) => {
    if (record.containers && record.containers.length > 0) {
      setContainers(record.containers);
      if (record.performanceReport) {
        setPerformanceReport(record.performanceReport);
      }
      addLog('RESTORE', `Restored live container states from snapshot "${record.label}".`, 'Data Vault', 'system');
    }
  }, [addLog]);

  // Action: Import Records
  const handleImportRecords = useCallback((imported: DataSnapshotRecord[]) => {
    setVaultRecords(prev => [...imported, ...prev]);
    addLog('IMPORT', `Imported ${imported.length} telemetry records into Data Storage Vault.`, 'Data Vault', 'system');
  }, [addLog]);

  // Check and dispatch resource limit alerts when threshold >= 90%
  const checkThresholdsAndAlert = useCallback((containerList: ContainerData[]) => {
    const now = Date.now();
    const newAlerts: ResourceAlert[] = [];

    containerList.forEach((c) => {
      if (c.status !== 'running') return;

      // 1. Check CPU threshold (> 90% of assigned limit)
      if (c.cpuLimit > 0) {
        const cpuRatio = c.cpuUsage / c.cpuLimit;
        if (cpuRatio >= 0.90) {
          const alertId = `alert-cpu-${c.id}`;
          const alertObj: ResourceAlert = {
            id: `${alertId}-${now}`,
            containerId: c.id,
            containerName: c.name,
            metric: 'CPU',
            currentValue: c.cpuUsage,
            limitValue: c.cpuLimit,
            percentage: Math.round(cpuRatio * 100),
            timestamp: new Date().toLocaleTimeString(),
            message: `${c.name} exceeded 90% CPU limit (${c.cpuUsage}% / ${c.cpuLimit}%). Cgroup v2 cpu.cfs_quota_us throttling active.`,
          };
          newAlerts.push(alertObj);

          // Log warning once per 10-second cooldown window
          const lastLogged = recentAlertsRef.current[alertId] || 0;
          if (now - lastLogged > 10000) {
            recentAlertsRef.current[alertId] = now;
            addLog(
              'ALERT',
              `THRESHOLD BREACH: ${c.name} exceeded 90% CPU quota (Usage: ${c.cpuUsage}%, Limit: ${c.cpuLimit}%, Ratio: ${Math.round(cpuRatio * 100)}%). Cgroup v2 throttling enforced.`,
              c.name,
              'warning'
            );

            // Also record threshold event into Data Vault
            const alertSnapshot: DataSnapshotRecord = {
              id: `alert-event-${Date.now()}`,
              timestamp: new Date().toLocaleTimeString(),
              isoDate: new Date().toISOString(),
              label: `Alert Event: ${c.name} CPU @ ${c.cpuUsage}%`,
              type: 'alert_event',
              runningContainers: containerList.filter(x => x.status === 'running').length,
              totalContainers: containerList.length,
              avgCpuUsage: Math.round(containerList.filter(x => x.status === 'running').reduce((a, b) => a + b.cpuUsage, 0) / containerList.filter(x => x.status === 'running').length),
              totalMemUsageMB: containerList.filter(x => x.status === 'running').reduce((a, b) => a + b.memUsage, 0),
              avgIoActivity: Math.round(containerList.filter(x => x.status === 'running').reduce((a, b) => a + b.ioActivity, 0) / containerList.filter(x => x.status === 'running').length),
              containers: JSON.parse(JSON.stringify(containerList)),
              notes: `${c.name} exceeded 90% CPU limit (${c.cpuUsage}% / ${c.cpuLimit}%).`,
            };
            setVaultRecords(prev => [alertSnapshot, ...prev.slice(0, 49)]);
          }
        }
      }

      // 2. Check Memory threshold (> 90% of assigned limit)
      if (c.memLimit > 0) {
        const memRatio = c.memUsage / c.memLimit;
        if (memRatio >= 0.90) {
          const alertId = `alert-mem-${c.id}`;
          const alertObj: ResourceAlert = {
            id: `${alertId}-${now}`,
            containerId: c.id,
            containerName: c.name,
            metric: 'Memory',
            currentValue: c.memUsage,
            limitValue: c.memLimit,
            percentage: Math.round(memRatio * 100),
            timestamp: new Date().toLocaleTimeString(),
            message: `${c.name} exceeded 90% Memory limit (${c.memUsage}MB / ${c.memLimit}MB). Cgroup memory.high breached (OOM pressure).`,
          };
          newAlerts.push(alertObj);

          // Log warning once per 10-second cooldown window
          const lastLogged = recentAlertsRef.current[alertId] || 0;
          if (now - lastLogged > 10000) {
            recentAlertsRef.current[alertId] = now;
            addLog(
              'ALERT',
              `THRESHOLD BREACH: ${c.name} exceeded 90% Memory allocation (Usage: ${c.memUsage}MB, Limit: ${c.memLimit}MB, Ratio: ${Math.round(memRatio * 100)}%). Cgroup memory.high pressure alert.`,
              c.name,
              'warning'
            );
          }
        }
      }
    });

    if (newAlerts.length > 0) {
      setAlerts((prev) => {
        const alertKey = (a: ResourceAlert) => `${a.containerId}-${a.metric}`;
        const newKeys = new Set(newAlerts.map(alertKey));
        const filteredPrev = prev.filter((a) => !newKeys.has(alertKey(a)));
        return [...newAlerts, ...filteredPrev].slice(0, 5);
      });
    }
  }, [addLog]);

  // Periodic Telemetry Simulation Loop (runs every 2.5 seconds)
  useEffect(() => {
    const interval = setInterval(() => {
      setContainers((prevContainers) => {
        let hasChanges = false;
        const updated = prevContainers.map((c) => {
          if (c.status === 'running') {
            hasChanges = true;
            const { cpu, mem, io, health } = generateMetricsForContainer(c);
            return {
              ...c,
              cpuUsage: cpu,
              memUsage: mem,
              ioActivity: io,
              health,
            };
          }
          return c;
        });

        // Run threshold check
        if (hasChanges) {
          checkThresholdsAndAlert(updated);
        }

        // Update history data for sparklines & telemetry graph
        const running = updated.filter((c) => c.status === 'running');
        const nowTime = new Date().toLocaleTimeString();
        if (running.length > 0) {
          const avgCpu = Math.round(running.reduce((acc, c) => acc + c.cpuUsage, 0) / running.length);
          const totalMem = running.reduce((acc, c) => acc + c.memUsage, 0);
          const avgIo = Math.round(running.reduce((acc, c) => acc + c.ioActivity, 0) / running.length);

          setHistoryData((prev) => [
            ...prev.slice(1),
            { time: nowTime, avgCpu, totalMem, avgIo },
          ]);

          setTelemetryHistory((prev) => [
            ...prev.slice(-15),
            { time: nowTime, timestampMs: Date.now(), avgCpu, totalMem, avgIo, activeCount: running.length }
          ]);
        } else {
          setHistoryData((prev) => [
            ...prev.slice(1),
            { time: nowTime, avgCpu: 0, totalMem: 0, avgIo: 0 },
          ]);

          setTelemetryHistory((prev) => [
            ...prev.slice(-15),
            { time: nowTime, timestampMs: Date.now(), avgCpu: 0, totalMem: 0, avgIo: 0, activeCount: 0 }
          ]);
        }

        return updated;
      });
    }, 2500);

    return () => clearInterval(interval);
  }, [generateMetricsForContainer, checkThresholdsAndAlert]);

  // Auto-record telemetry snapshots every 10 seconds if enabled
  useEffect(() => {
    if (!autoRecordEnabled) return;
    const interval = setInterval(() => {
      const running = containers.filter(c => c.status === 'running');
      if (running.length > 0) {
        handleCaptureSnapshot(`Auto Telemetry Sample (${new Date().toLocaleTimeString()})`);
      }
    }, 10000);
    return () => clearInterval(interval);
  }, [autoRecordEnabled, containers, handleCaptureSnapshot]);

  // Action: Trigger targeted spike to verify real-time notification overlay & activity log
  const handleTriggerSpike = (containerId: number, metric: 'CPU' | 'Memory') => {
    setContainers((prev) =>
      prev.map((c) => {
        if (c.id === containerId) {
          const spikedCpu = metric === 'CPU' ? Math.round(c.cpuLimit * 0.95) : c.cpuUsage;
          const spikedMem = metric === 'Memory' ? Math.round(c.memLimit * 0.94) : c.memUsage;
          return {
            ...c,
            cpuUsage: spikedCpu,
            memUsage: spikedMem,
            health: 'warning',
          };
        }
        return c;
      })
    );

    const target = containers.find((c) => c.id === containerId);
    if (target) {
      const isCpu = metric === 'CPU';
      const val = isCpu ? Math.round(target.cpuLimit * 0.95) : Math.round(target.memLimit * 0.94);
      const limit = isCpu ? target.cpuLimit : target.memLimit;
      const unit = isCpu ? '%' : 'MB';

      addLog(
        'ALERT',
        `MANUAL STRESS SPIKE: ${target.name} exceeded 90% ${metric} limit (${val}${unit} / ${limit}${unit}, 95% of quota). Real-time notification overlay active.`,
        target.name,
        'warning'
      );

      const newAlert: ResourceAlert = {
        id: `alert-manual-${Date.now()}`,
        containerId: target.id,
        containerName: target.name,
        metric,
        currentValue: val,
        limitValue: limit,
        percentage: 95,
        timestamp: new Date().toLocaleTimeString(),
        message: `${target.name} reached 95% of its assigned ${metric} quota.`,
      };

      setAlerts((prev) => [newAlert, ...prev.filter((a) => a.containerId !== target.id || a.metric !== metric)].slice(0, 5));
    }
  };

  // Action: Global stress surge across running containers
  const handleTriggerGlobalStress = () => {
    const running = containers.filter((c) => c.status === 'running');
    if (running.length === 0) {
      addLog('INFO', 'No containers are currently running to simulate stress spike.', 'Host OS', 'info');
      return;
    }
    const target = running[0];
    handleTriggerSpike(target.id, 'CPU');
  };

  // Action: Start Single Container
  const handleStartContainer = async (id: number) => {
    setIsProcessing(true);
    setContainers((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status: 'starting' } : c))
    );

    const startupLatency = parseFloat((Math.random() * (0.65 - 0.25) + 0.25).toFixed(2));
    await new Promise((resolve) => setTimeout(resolve, 350));

    setContainers((prev) =>
      prev.map((c) => {
        if (c.id === id) {
          const { cpu, mem, io, health } = generateMetricsForContainer(c);
          return {
            ...c,
            status: 'running',
            health,
            startupTime: startupLatency,
            cpuUsage: cpu,
            memUsage: mem,
            ioActivity: io,
          };
        }
        return c;
      })
    );

    const target = containers.find((c) => c.id === id);
    if (target) {
      addLog('START', `${target.name} (${target.workload}) started in ${startupLatency}s. Attached to PID & Net namespaces.`, target.name, 'lifecycle');
    }
    setIsProcessing(false);
  };

  // Action: Stop Single Container
  const handleStopContainer = (id: number) => {
    setContainers((prev) =>
      prev.map((c) => {
        if (c.id === id) {
          return {
            ...c,
            status: 'stopped',
            health: 'stopped',
            cpuUsage: 0,
            memUsage: 0,
            ioActivity: 0,
          };
        }
        return c;
      })
    );

    setAlerts((prev) => prev.filter((a) => a.containerId !== id));

    const target = containers.find((c) => c.id === id);
    if (target) {
      addLog('STOP', `${target.name} stopped. Freed isolated cgroup quota (${target.cpuLimit}% CPU, ${target.memLimit}MB RAM).`, target.name, 'lifecycle');
    }
  };

  // Action: Restart Single Container
  const handleRestartContainer = async (id: number) => {
    setIsProcessing(true);
    setContainers((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status: 'restarting', cpuUsage: 0, memUsage: 0, ioActivity: 0 } : c))
    );

    const newStartupLatency = parseFloat((Math.random() * (0.62 - 0.24) + 0.24).toFixed(2));
    await new Promise((resolve) => setTimeout(resolve, 400));

    setContainers((prev) =>
      prev.map((c) => {
        if (c.id === id) {
          const { cpu, mem, io, health } = generateMetricsForContainer(c);
          return {
            ...c,
            status: 'running',
            health,
            startupTime: newStartupLatency,
            cpuUsage: cpu,
            memUsage: mem,
            ioActivity: io,
          };
        }
        return c;
      })
    );

    const target = containers.find((c) => c.id === id);
    if (target) {
      addLog('RESTART', `${target.name} restarted in ${newStartupLatency}s. Refreshed kernel namespace bindings.`, target.name, 'lifecycle');
    }
    setIsProcessing(false);
  };

  // Action: Start All Containers
  const handleStartAll = async () => {
    setIsProcessing(true);
    setContainers((prev) => prev.map((c) => ({ ...c, status: 'starting' })));

    await new Promise((resolve) => setTimeout(resolve, 500));

    setContainers((prev) =>
      prev.map((c) => {
        const latency = parseFloat((Math.random() * (0.55 - 0.22) + 0.22).toFixed(2));
        const { cpu, mem, io, health } = generateMetricsForContainer(c);
        return {
          ...c,
          status: 'running',
          health,
          startupTime: latency,
          cpuUsage: cpu,
          memUsage: mem,
          ioActivity: io,
        };
      })
    );

    addLog('START_ALL', 'Deployed all 5 container workloads. Linux cgroups v2 limits enforced across host kernel.', 'Cluster Engine', 'lifecycle');
    setIsProcessing(false);
  };

  // Action: Stop All Containers
  const handleStopAll = () => {
    setContainers((prev) =>
      prev.map((c) => ({
        ...c,
        status: 'stopped',
        health: 'stopped',
        cpuUsage: 0,
        memUsage: 0,
        ioActivity: 0,
      }))
    );
    setAlerts([]);
    addLog('STOP_ALL', 'Gracefully stopped all containers. All process trees and mount namespaces detached.', 'Cluster Engine', 'lifecycle');
  };

  // Action: Restart All Containers
  const handleRestartAll = async () => {
    setIsProcessing(true);
    setContainers((prev) =>
      prev.map((c) => ({ ...c, status: 'restarting', cpuUsage: 0, memUsage: 0, ioActivity: 0 }))
    );

    await new Promise((resolve) => setTimeout(resolve, 600));

    setContainers((prev) =>
      prev.map((c) => {
        const latency = parseFloat((Math.random() * (0.58 - 0.24) + 0.24).toFixed(2));
        const { cpu, mem, io, health } = generateMetricsForContainer(c);
        return {
          ...c,
          status: 'running',
          health,
          startupTime: latency,
          cpuUsage: cpu,
          memUsage: mem,
          ioActivity: io,
        };
      })
    );

    addLog('RESTART_ALL', 'Executed batch container restart. Measured low overhead with zero kernel reboot required.', 'Cluster Engine', 'lifecycle');
    setIsProcessing(false);
  };

  // Action: Run Performance Benchmark Suite
  const handleRunPerformanceTest = async () => {
    setIsRunningPerfTest(true);
    addLog('PERF TEST', 'Initiating live performance analysis: container startup latency vs. virtualization overhead.', 'Benchmark', 'perf');

    await new Promise((resolve) => setTimeout(resolve, 1200));

    const testResults: PerformanceTestResult[] = containers.map((c) => {
      const isCpuInt = c.workload === 'CPU Intensive';
      const isMemInt = c.workload === 'Memory Intensive';
      const isIoInt = c.workload === 'I/O Intensive';

      const simulatedStartup = parseFloat((Math.random() * (0.6 - 0.25) + 0.25).toFixed(2));
      const peakCpu = isCpuInt ? Math.floor(Math.random() * (95 - 80) + 80) : Math.floor(Math.random() * (45 - 15) + 15);
      const peakMem = isMemInt ? Math.floor(Math.random() * (950 - 750) + 750) : Math.floor(Math.random() * (450 - 150) + 150);
      const peakIo = isIoInt ? Math.floor(Math.random() * (98 - 70) + 70) : Math.floor(Math.random() * (35 - 10) + 10);

      const overheadScore = parseFloat((Math.random() * (2.8 - 1.2) + 1.2).toFixed(2));

      return {
        containerId: c.id,
        name: c.name,
        workload: c.workload,
        startupTime: simulatedStartup,
        cpuPeak: peakCpu,
        memPeak: peakMem,
        ioPeak: peakIo,
        overheadScore,
      };
    });

    const avgStartup = parseFloat((testResults.reduce((a, b) => a + b.startupTime, 0) / testResults.length).toFixed(2));
    const overhead = parseFloat((testResults.reduce((a, b) => a + b.overheadScore, 0) / testResults.length).toFixed(1));

    const newReport: PerformanceReport = {
      timestamp: new Date().toLocaleTimeString(),
      results: testResults,
      avgStartupTime: avgStartup,
      hostBaselineCpu: 2.1,
      containerWorkloadCpu: 48.6,
      performanceOverhead: overhead,
      resourceIsolationStatus: 'Enabled (Simulated)',
      overheadLevel: 'Low',
    };

    setPerformanceReport(newReport);
    addLog(
      'PERF TEST',
      `Completed benchmark! Avg Startup: ${avgStartup}s. Virtualization Overhead: ${overhead}% (Low).`,
      'Benchmark',
      'perf'
    );
    setIsRunningPerfTest(false);
  };

  // Scroll to storage section
  const handleJumpToStorage = () => {
    const el = document.getElementById('data-storage-vault');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Top Statistics Calculations
  const runningCount = containers.filter((c) => c.status === 'running').length;
  const stoppedCount = containers.length - runningCount;
  const avgStartupTime = parseFloat(
    (containers.reduce((acc, c) => acc + c.startupTime, 0) / containers.length).toFixed(2)
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 cyber-grid relative selection:bg-cyan-500/30 selection:text-white font-sans">
      {/* Background Ambient Glow Elements */}
      <div className="fixed top-0 left-1/4 w-96 h-96 bg-cyan-600/5 rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="fixed bottom-1/4 right-1/4 w-96 h-96 bg-blue-600/5 rounded-full blur-3xl pointer-events-none -z-10" />

      {/* Main Header */}
      <Header
        onOpenCodeModal={() => setIsCodeModalOpen(true)}
        onJumpToStorage={handleJumpToStorage}
        onRefreshAll={() => {
          setContainers((prev) =>
            prev.map((c) => {
              if (c.status === 'running') {
                const { cpu, mem, io, health } = generateMetricsForContainer(c);
                return { ...c, cpuUsage: cpu, memUsage: mem, ioActivity: io, health };
              }
              return c;
            })
          );
          addLog('SYNC', 'Manually polled container metric counters from cgroups.', 'Host OS', 'system');
        }}
        isSimulating={runningCount > 0}
        activeAlertsCount={alerts.length}
        storedRecordsCount={vaultRecords.length}
      />

      {/* Main Implementation Dashboard */}
      <main className="max-w-7xl mx-auto px-4 lg:px-8 py-6 space-y-6">
        {/* Top 4 Statistics Cards */}
        <TopStats
          totalContainers={containers.length}
          runningContainers={runningCount}
          stoppedContainers={stoppedCount}
          avgStartupTime={avgStartupTime}
        />

        {/* Container Deployment & Management Grid */}
        <ContainerGrid
          containers={containers}
          onStartContainer={handleStartContainer}
          onStopContainer={handleStopContainer}
          onRestartContainer={handleRestartContainer}
          onStartAll={handleStartAll}
          onStopAll={handleStopAll}
          onRestartAll={handleRestartAll}
          onInspectContainer={(c) => setInspectedContainer(c)}
          onOpenCreateModal={() => setIsCreateModalOpen(true)}
          onDeleteContainer={handleDeleteContainer}
          onTriggerSpike={handleTriggerSpike}
          onTriggerGlobalStress={handleTriggerGlobalStress}
          isProcessing={isProcessing}
        />

        {/* Resource Monitoring Section */}
        <ResourceMonitoring
          containers={containers}
          historyData={historyData}
        />

        {/* Performance Analysis Section */}
        <PerformanceAnalysis
          report={performanceReport}
          onRunPerformanceTest={handleRunPerformanceTest}
          isRunningTest={isRunningPerfTest}
        />

        {/* Data Storage & Historical Telemetry Vault (With Interactive Graphs) */}
        <DataStorageVault
          records={vaultRecords}
          containers={containers}
          currentPerformanceReport={performanceReport}
          telemetryHistory={telemetryHistory}
          onCaptureSnapshot={handleCaptureSnapshot}
          onSaveBenchmark={handleSaveBenchmark}
          onDeleteRecord={handleDeleteRecord}
          onClearAllRecords={handleClearAllRecords}
          onRestoreSnapshot={handleRestoreSnapshot}
          onImportRecords={handleImportRecords}
          currentUser={currentUser}
          autoRecordEnabled={autoRecordEnabled}
          onToggleAutoRecord={() => setAutoRecordEnabled(prev => !prev)}
        />

        {/* Activity Log Section */}
        <ActivityLogView
          logs={logs}
          onClearLogs={() => {
            setLogs([
              {
                id: `log-${Date.now()}`,
                timestamp: new Date().toLocaleTimeString(),
                containerName: 'Host OS',
                action: 'CLEAR',
                message: 'Activity log purged by administrator.',
                type: 'system',
              },
            ]);
          }}
        />
      </main>

      {/* Real-time Notification Overlay for >90% Resource Thresholds */}
      <NotificationOverlay
        alerts={alerts}
        onDismissAlert={(id) => setAlerts((prev) => prev.filter((a) => a.id !== id))}
        onDismissAll={() => setAlerts([])}
        onInspectContainer={(c) => setInspectedContainer(c)}
        containers={containers}
      />

      {/* Clean Implementation Footer */}
      <footer className="border-t border-slate-800 bg-slate-900/80 py-5 px-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">Container Virtualization Platform</span>
            <span className="text-[11px] text-slate-500">&bull; Linux cgroups v2, Namespaces &amp; Persistent Telemetry Vault</span>
          </div>
          <div className="flex items-center gap-4 text-slate-400">
            <button onClick={handleJumpToStorage} className="hover:text-cyan-400 transition-colors">
              Data Storage Vault ({vaultRecords.length})
            </button>
            <span>&bull;</span>
            <button onClick={() => setIsCodeModalOpen(true)} className="hover:text-cyan-400 transition-colors">
              Python VS Code Files
            </button>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <CreateContainerModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreateContainer={handleCreateContainer}
        nextId={containers.length > 0 ? Math.max(...containers.map(c => c.id)) + 1 : 1}
        existingCount={containers.length}
      />

      <ContainerDetailModal
        container={inspectedContainer}
        onClose={() => setInspectedContainer(null)}
        onStart={handleStartContainer}
        onStop={handleStopContainer}
        onRestart={handleRestartContainer}
      />

      <CodeViewerModal
        isOpen={isCodeModalOpen}
        onClose={() => setIsCodeModalOpen(false)}
      />
    </div>
  );
}
