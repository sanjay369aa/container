import React, { useState } from 'react';
import { 
  X, 
  Plus, 
  Cpu, 
  HardDrive, 
  Activity, 
  ShieldCheck, 
  Layers, 
  Sliders, 
  Play, 
  FileText,
  Sparkles,
  Server,
  Network
} from 'lucide-react';
import { ContainerData, WorkloadType } from '../types';

interface CreateContainerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateContainer: (container: ContainerData, autoStart: boolean) => void;
  existingCount: number;
  nextId: number;
}

interface PresetTemplate {
  label: string;
  name: string;
  workload: WorkloadType;
  purpose: string;
  cpuLimit: number;
  memLimit: number;
  blkioWeight: number;
}

const PRESET_TEMPLATES: PresetTemplate[] = [
  {
    label: 'PostgreSQL Database Node',
    name: 'postgres-db-primary',
    workload: 'I/O Intensive',
    purpose: 'Relational database transaction engine handling ACID WAL writes and table indexing.',
    cpuLimit: 60,
    memLimit: 1024,
    blkioWeight: 800,
  },
  {
    label: 'Redis In-Memory Cache',
    name: 'redis-cache-cluster',
    workload: 'Memory Intensive',
    purpose: 'In-memory key-value data structure store with volatile-lru eviction policy.',
    cpuLimit: 40,
    memLimit: 1536,
    blkioWeight: 400,
  },
  {
    label: 'ML Inference Microservice',
    name: 'tensor-inference-worker',
    workload: 'CPU Intensive',
    purpose: 'Batch tensor matrix calculation and embedding generation under cgroup quotas.',
    cpuLimit: 90,
    memLimit: 512,
    blkioWeight: 300,
  },
  {
    label: 'Nginx API Gateway',
    name: 'nginx-ingress-gateway',
    workload: 'Mixed Load',
    purpose: 'High-throughput TLS reverse proxy routing requests to backend microservices.',
    cpuLimit: 50,
    memLimit: 384,
    blkioWeight: 600,
  },
  {
    label: 'Background Log Collector',
    name: 'fluentbit-telemetry',
    workload: 'Lightweight / Idle',
    purpose: 'Lightweight daemon shipping journald streams to centralized persistent storage.',
    cpuLimit: 15,
    memLimit: 128,
    blkioWeight: 200,
  },
];

export const CreateContainerModal: React.FC<CreateContainerModalProps> = ({
  isOpen,
  onClose,
  onCreateContainer,
  nextId,
}) => {
  const [name, setName] = useState<string>(`custom-worker-${nextId}`);
  const [workload, setWorkload] = useState<WorkloadType>('Mixed Load');
  const [purpose, setPurpose] = useState<string>(
    'Custom containerized workload with isolated PID, mount, and network namespaces.'
  );
  const [cpuLimit, setCpuLimit] = useState<number>(75);
  const [memLimit, setMemLimit] = useState<number>(512);
  const [blkioWeight, setBlkioWeight] = useState<number>(500);
  const [autoStart, setAutoStart] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'config' | 'cgroups'>('config');

  if (!isOpen) return null;

  const handleApplyPreset = (preset: PresetTemplate) => {
    setName(`${preset.name}-${nextId}`);
    setWorkload(preset.workload);
    setPurpose(preset.purpose);
    setCpuLimit(preset.cpuLimit);
    setMemLimit(preset.memLimit);
    setBlkioWeight(preset.blkioWeight);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const formattedName = name.trim() || `Container ${nextId}`;
    const ipSuffix = 2 + nextId;
    const ipAddress = `172.18.0.${ipSuffix}`;
    const pid = 1024 + nextId * 7;

    const cpuQuotaFormatted = `${cpuLimit * 1000} / 100000 (${cpuLimit}% Core)`;
    const memoryLimitFormatted = `${memLimit} MB (cgroups v2)`;

    const newContainer: ContainerData = {
      id: nextId,
      name: formattedName,
      workload,
      purpose: purpose.trim() || 'Custom workload execution unit.',
      status: 'stopped',
      health: 'stopped',
      cpuUsage: 0,
      cpuLimit,
      memUsage: 0,
      memLimit,
      ioActivity: 0,
      startupTime: parseFloat((Math.random() * (0.55 - 0.22) + 0.22).toFixed(2)),
      ipAddress,
      pid,
      cgroupsConfig: {
        cpuQuota: cpuQuotaFormatted,
        memoryLimit: memoryLimitFormatted,
        blkioWeight,
      },
      namespaces: {
        pid: `pid:[402653${2800 + nextId * 10 + 1}]`,
        net: `net:[402653${2800 + nextId * 10 + 2}] (veth${nextId})`,
        mnt: `mnt:[402653${2800 + nextId * 10 + 3}] (overlayfs)`,
        ipc: `ipc:[402653${2800 + nextId * 10 + 4}]`,
        uts: `uts:[402653${2800 + nextId * 10 + 5}] (${formattedName.slice(0, 8)})`,
      },
    };

    onCreateContainer(newContainer, autoStart);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        id="create-container-modal"
        className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl shadow-cyan-950/20 overflow-hidden"
      >
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800/80 flex items-center justify-between bg-slate-950/50">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white">
                  Define Custom Container
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-mono">
                  Container #{nextId}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Configure kernel cgroups v2 resource ceilings and Linux namespace isolation
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800/60 hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Selection */}
        <div className="flex border-b border-slate-800 px-5 pt-3 bg-slate-900/90 gap-4 text-xs font-medium">
          <button
            type="button"
            onClick={() => setActiveTab('config')}
            className={`pb-2.5 flex items-center gap-1.5 transition-colors border-b-2 ${
              activeTab === 'config'
                ? 'text-cyan-400 border-cyan-400 font-semibold'
                : 'text-slate-400 border-transparent hover:text-slate-200'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Workload &amp; Resource Limits</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('cgroups')}
            className={`pb-2.5 flex items-center gap-1.5 transition-colors border-b-2 ${
              activeTab === 'cgroups'
                ? 'text-cyan-400 border-cyan-400 font-semibold'
                : 'text-slate-400 border-transparent hover:text-slate-200'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Kernel Cgroup v2 Preview</span>
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-5">
          {activeTab === 'config' ? (
            <>
              {/* Quick Presets */}
              <div>
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 mb-2">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>Quick Workload Presets</span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {PRESET_TEMPLATES.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => handleApplyPreset(preset)}
                      className="p-2 text-left rounded-lg bg-slate-950/60 hover:bg-slate-800/80 border border-slate-800 hover:border-cyan-500/50 transition-all text-xs group"
                    >
                      <div className="font-semibold text-slate-200 group-hover:text-cyan-300 truncate">
                        {preset.label}
                      </div>
                      <div className="text-[10px] text-slate-500 flex items-center gap-2 mt-1">
                        <span>CPU: {preset.cpuLimit}%</span>
                        <span>&bull;</span>
                        <span>{preset.memLimit}MB</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Form Fields: Name & Workload Type */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Container Identifier / Name <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. auth-api-worker"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-lg px-3 py-2 text-xs text-slate-200 outline-none transition-colors"
                  />
                  <span className="text-[10px] text-slate-500 font-mono mt-1 block">
                    Host IP: 172.18.0.{2 + nextId} &bull; PID: {1024 + nextId * 7}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Workload Classification Profile
                  </label>
                  <select
                    value={workload}
                    onChange={(e) => setWorkload(e.target.value as WorkloadType)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-lg px-3 py-2 text-xs text-slate-200 outline-none transition-colors"
                  >
                    <option value="CPU Intensive">CPU Intensive (High CPU load spikes)</option>
                    <option value="Memory Intensive">Memory Intensive (RAM caching &amp; buffers)</option>
                    <option value="I/O Intensive">I/O Intensive (Disk &amp; WAL transactions)</option>
                    <option value="Mixed Load">Mixed Load (Standard full-stack web/API)</option>
                    <option value="Lightweight / Idle">Lightweight / Idle (Microservice daemon)</option>
                  </select>
                </div>
              </div>

              {/* Purpose / Workload Description */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Workload Purpose &amp; Execution Role
                </label>
                <textarea
                  rows={2}
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder="Describe the container's execution role..."
                  className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-lg px-3 py-2 text-xs text-slate-200 outline-none transition-colors resize-none"
                />
              </div>

              {/* Sliders: CPU & Memory Limits */}
              <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-4 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-cyan-400" />
                    <span className="text-xs font-bold text-white">Kernel cgroups v2 Resource Ceiling Limits</span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">
                    /sys/fs/cgroup/container-{nextId}/
                  </span>
                </div>

                {/* 1. CPU Limit Slider */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                      <label className="text-xs font-semibold text-slate-200">
                        CPU Bandwidth Ceiling Quota (<code className="text-cyan-300 font-mono text-[10px]">cpu.max</code>)
                      </label>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={5}
                        max={100}
                        step={5}
                        value={cpuLimit}
                        onChange={(e) => setCpuLimit(Math.min(100, Math.max(5, Number(e.target.value))))}
                        className="w-14 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-xs text-cyan-400 font-mono text-right"
                      />
                      <span className="text-xs font-bold text-cyan-400">% Core</span>
                    </div>
                  </div>

                  <input
                    type="range"
                    min={5}
                    max={100}
                    step={5}
                    value={cpuLimit}
                    onChange={(e) => setCpuLimit(Number(e.target.value))}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1">
                    <span>5% (Throttled)</span>
                    <span className="text-cyan-400/80 font-semibold">CFS Quota: {cpuLimit * 1000}µs / 100000µs</span>
                    <span>100% (Unrestricted)</span>
                  </div>
                </div>

                {/* 2. Memory Limit Slider */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <HardDrive className="w-3.5 h-3.5 text-blue-400" />
                      <label className="text-xs font-semibold text-slate-200">
                        Memory Allocation Limit (<code className="text-blue-300 font-mono text-[10px]">memory.max</code>)
                      </label>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={64}
                        max={4096}
                        step={64}
                        value={memLimit}
                        onChange={(e) => setMemLimit(Math.min(4096, Math.max(64, Number(e.target.value))))}
                        className="w-16 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-xs text-blue-400 font-mono text-right"
                      />
                      <span className="text-xs font-bold text-blue-400">MB</span>
                    </div>
                  </div>

                  <input
                    type="range"
                    min={64}
                    max={2048}
                    step={64}
                    value={memLimit}
                    onChange={(e) => setMemLimit(Number(e.target.value))}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1">
                    <span>64 MB</span>
                    <span className="text-blue-400/80 font-semibold">Memory High Throttling at {Math.round(memLimit * 0.9)} MB</span>
                    <span>2048 MB</span>
                  </div>
                </div>

                {/* 3. Block I/O Weight Slider */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <Activity className="w-3.5 h-3.5 text-purple-400" />
                      <label className="text-xs font-semibold text-slate-200">
                        Block I/O Priority Weight (<code className="text-purple-300 font-mono text-[10px]">io.weight</code>)
                      </label>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-purple-400 font-mono">{blkioWeight}</span>
                      <span className="text-[10px] text-slate-500">/ 1000</span>
                    </div>
                  </div>

                  <input
                    type="range"
                    min={100}
                    max={1000}
                    step={50}
                    value={blkioWeight}
                    onChange={(e) => setBlkioWeight(Number(e.target.value))}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-purple-500"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1">
                    <span>100 (Low IO Priority)</span>
                    <span>500 (Standard)</span>
                    <span>1000 (Maximum IO Quota)</span>
                  </div>
                </div>
              </div>

              {/* Auto Start Toggle */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950/40 border border-slate-800">
                <div className="flex items-center gap-2.5">
                  <Play className="w-4 h-4 text-emerald-400" />
                  <div>
                    <div className="text-xs font-semibold text-slate-200">
                      Deploy &amp; Launch Workload Immediately
                    </div>
                    <div className="text-[10px] text-slate-500">
                      If enabled, spins up the container process into running state with real-time metric generation
                    </div>
                  </div>
                </div>

                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoStart}
                    onChange={(e) => setAutoStart(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
                </label>
              </div>
            </>
          ) : (
            /* Cgroups & Namespaces Linux Kernel Tab */
            <div className="space-y-4 text-xs font-mono">
              <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 space-y-3">
                <div className="text-cyan-400 font-bold text-[11px] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Linux cgroups v2 Virtual Filesystem Simulation</span>
                </div>
                
                <div className="space-y-2 text-[11px] text-slate-300">
                  <div className="p-2 bg-slate-900/90 rounded border border-slate-800">
                    <span className="text-slate-500"># Path: /sys/fs/cgroup/c_{nextId}/cpu.max</span>
                    <p className="text-emerald-400 font-bold mt-0.5">{cpuLimit * 1000} 100000</p>
                    <span className="text-[10px] text-slate-400">Ceiling bandwidth: {cpuLimit}% of a single host core quota.</span>
                  </div>

                  <div className="p-2 bg-slate-900/90 rounded border border-slate-800">
                    <span className="text-slate-500"># Path: /sys/fs/cgroup/c_{nextId}/memory.max</span>
                    <p className="text-blue-400 font-bold mt-0.5">{memLimit * 1024 * 1024} bytes ({memLimit} MB)</p>
                    <span className="text-[10px] text-slate-400">Hard limit: OOM killer triggers if exceeded.</span>
                  </div>

                  <div className="p-2 bg-slate-900/90 rounded border border-slate-800">
                    <span className="text-slate-500"># Path: /sys/fs/cgroup/c_{nextId}/io.weight</span>
                    <p className="text-purple-400 font-bold mt-0.5">{blkioWeight}</p>
                    <span className="text-[10px] text-slate-400">Proportional IO scheduler weight (100-1000).</span>
                  </div>
                </div>
              </div>

              <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                <div className="text-cyan-400 font-bold text-[11px] flex items-center gap-1.5">
                  <Network className="w-4 h-4" />
                  <span>Linux Kernel Namespaces Isolation Map</span>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px]">
                  <div className="p-2 bg-slate-900/60 rounded border border-slate-800">
                    <span className="text-slate-500">PID Namespace:</span>
                    <div className="text-slate-200 font-semibold mt-0.5">pid:[402653{2800 + nextId * 10 + 1}]</div>
                  </div>
                  <div className="p-2 bg-slate-900/60 rounded border border-slate-800">
                    <span className="text-slate-500">Network Namespace:</span>
                    <div className="text-slate-200 font-semibold mt-0.5">net:[402653{2800 + nextId * 10 + 2}] (veth{nextId})</div>
                  </div>
                  <div className="p-2 bg-slate-900/60 rounded border border-slate-800">
                    <span className="text-slate-500">Mount Namespace:</span>
                    <div className="text-slate-200 font-semibold mt-0.5">mnt:[402653{2800 + nextId * 10 + 3}] (overlayfs)</div>
                  </div>
                  <div className="p-2 bg-slate-900/60 rounded border border-slate-800">
                    <span className="text-slate-500">UTS (Hostname):</span>
                    <div className="text-slate-200 font-semibold mt-0.5">uts:[402653{2800 + nextId * 10 + 5}] ({name})</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Modal Footer Controls */}
          <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-bold transition-all shadow-lg shadow-cyan-950/40 flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>{autoStart ? 'Create & Deploy Workload' : 'Create Container Definition'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
