export type ContainerStatus = 'running' | 'stopped' | 'starting' | 'restarting';
export type ContainerHealth = 'healthy' | 'warning' | 'stopped';
export type WorkloadType = 'CPU Intensive' | 'Memory Intensive' | 'I/O Intensive' | 'Mixed Load' | 'Lightweight / Idle';

export interface ContainerData {
  id: number;
  name: string;
  workload: WorkloadType;
  purpose: string;
  status: ContainerStatus;
  health: ContainerHealth;
  cpuUsage: number; // percentage
  cpuLimit: number; // percentage limit (cgroups cpu.cfs_quota_us)
  memUsage: number; // MB
  memLimit: number; // MB limit (cgroups memory.limit_in_bytes)
  ioActivity: number; // percentage (cgroups blkio / IOPS)
  startupTime: number; // in seconds (e.g. 0.42)
  ipAddress: string;
  pid: number;
  cgroupsConfig: {
    cpuQuota: string;
    memoryLimit: string;
    blkioWeight: number;
  };
  namespaces: {
    pid: string;
    net: string;
    mnt: string;
    ipc: string;
    uts: string;
  };
  lastActionTime?: string;
}

export type LogType = 'lifecycle' | 'perf' | 'warning' | 'info' | 'system';

export interface ActivityLog {
  id: string;
  timestamp: string;
  containerId?: number;
  containerName?: string;
  action: string;
  message: string;
  type: LogType;
}

export interface PerformanceTestResult {
  containerId: number;
  name: string;
  workload: string;
  startupTime: number;
  cpuPeak: number;
  memPeak: number;
  ioPeak: number;
  overheadScore: number;
}

export interface PerformanceReport {
  timestamp: string;
  results: PerformanceTestResult[];
  avgStartupTime: number;
  hostBaselineCpu: number;
  containerWorkloadCpu: number;
  performanceOverhead: number;
  resourceIsolationStatus: 'Enabled (Simulated)' | 'Disabled';
  overheadLevel: 'Low' | 'Moderate' | 'High';
}

export interface OSConcept {
  id: string;
  title: string;
  iconName: string;
  summary: string;
  kernelPrimitive: string;
  description: string;
  keyTakeaways: string[];
}

export interface TechnologyInfo {
  name: string;
  tagline: string;
  iconName: string;
  badge: string;
  description: string;
  keyFeatures: string[];
  osMechanism: string;
  level: string;
}

export interface ResourceAlert {
  id: string;
  containerId: number;
  containerName: string;
  metric: 'CPU' | 'Memory';
  currentValue: number;
  limitValue: number;
  percentage: number;
  timestamp: string;
  message: string;
}

export type StorageRecordType = 'snapshot' | 'benchmark' | 'alert_event' | 'telemetry_sample';

export interface DataSnapshotRecord {
  id: string;
  timestamp: string;
  isoDate: string;
  label: string;
  type: StorageRecordType;
  runningContainers: number;
  totalContainers: number;
  avgCpuUsage: number;
  totalMemUsageMB: number;
  avgIoActivity: number;
  containers: ContainerData[];
  performanceReport?: PerformanceReport;
  notes?: string;
  savedToCloud?: boolean;
}

export interface TelemetryGraphPoint {
  time: string;
  timestampMs: number;
  avgCpu: number;
  totalMem: number;
  avgIo: number;
  activeCount: number;
}

