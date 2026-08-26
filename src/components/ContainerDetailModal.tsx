import React, { useState } from 'react';
import { 
  X, 
  Cpu, 
  HardDrive, 
  Activity, 
  Shield, 
  Terminal, 
  Layers, 
  Network, 
  Check, 
  Copy,
  FolderTree
} from 'lucide-react';
import { ContainerData } from '../types';

interface ContainerDetailModalProps {
  container: ContainerData | null;
  onClose: () => void;
  onStart: (id: number) => void;
  onStop: (id: number) => void;
  onRestart: (id: number) => void;
}

export const ContainerDetailModal: React.FC<ContainerDetailModalProps> = ({
  container,
  onClose,
  onStart,
  onStop,
  onRestart,
}) => {
  const [copied, setCopied] = useState<boolean>(false);

  if (!container) return null;

  const isRunning = container.status === 'running';

  const copyNamespaceSummary = () => {
    const text = `Container: ${container.name} (${container.workload})
PID: ${container.pid}
IP Address: ${container.ipAddress}
cgroups Quota: ${container.cgroupsConfig.cpuQuota}
Memory Limit: ${container.cgroupsConfig.memoryLimit}
Namespaces:
  - PID: ${container.namespaces.pid}
  - NET: ${container.namespaces.net}
  - MNT: ${container.namespaces.mnt}
  - IPC: ${container.namespaces.ipc}
  - UTS: ${container.namespaces.uts}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-2xl rounded-xl border border-slate-800 bg-slate-900 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between bg-slate-950/70">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-bold text-white">{container.name} OS Inspection</h3>
                <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                  isRunning ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                }`}>
                  {container.status}
                </span>
              </div>
              <p className="text-[10px] text-slate-500">cgroups v2 &amp; Linux Kernel Namespace Allocation View</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={copyNamespaceSummary}
              className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] flex items-center gap-1 transition-colors"
              title="Copy telemetry summary"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-4 overflow-y-auto space-y-4">
          {/* Workload Profile Summary */}
          <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-bold text-white text-xs">{container.workload} Profile</span>
              <span className="font-mono text-cyan-400 font-bold text-[11px]">Host PID: {container.pid}</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              {container.purpose}
            </p>
          </div>

          {/* Linux Namespaces Table */}
          <div className="space-y-2">
            <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-cyan-400" />
              Allocated Linux Kernel Namespaces (Isolation Primitives)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded bg-slate-950/70 border border-slate-800 font-mono">
                <span className="text-slate-500 block text-[9px]">PID Namespace (Isolated process tree):</span>
                <strong className="text-emerald-400 text-[11px]">{container.namespaces.pid}</strong>
              </div>
              <div className="p-2.5 rounded bg-slate-950/70 border border-slate-800 font-mono">
                <span className="text-slate-500 block text-[9px]">Network Namespace (Virtual eth pair):</span>
                <strong className="text-cyan-400 text-[11px]">{container.namespaces.net}</strong>
              </div>
              <div className="p-2.5 rounded bg-slate-950/70 border border-slate-800 font-mono">
                <span className="text-slate-500 block text-[9px]">Mount Namespace (OverlayFS rootfs):</span>
                <strong className="text-purple-400 text-[11px]">{container.namespaces.mnt}</strong>
              </div>
              <div className="p-2.5 rounded bg-slate-950/70 border border-slate-800 font-mono">
                <span className="text-slate-500 block text-[9px]">UTS &amp; IPC Namespaces:</span>
                <strong className="text-amber-400 text-[11px]">{container.namespaces.uts}</strong>
              </div>
            </div>
          </div>

          {/* cgroups Limits Config */}
          <div className="space-y-2">
            <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-blue-400" />
              cgroups v2 Resource Limit Constraints
            </h4>
            <div className="p-3 rounded-lg bg-slate-950/80 border border-slate-800 space-y-1.5 text-[11px] font-mono">
              <div className="flex justify-between border-b border-slate-800 pb-1">
                <span className="text-slate-500">cpu.max (CFS Quota / Period):</span>
                <strong className="text-cyan-400">{container.cgroupsConfig.cpuQuota}</strong>
              </div>
              <div className="flex justify-between border-b border-slate-800 pb-1">
                <span className="text-slate-500">memory.max (Physical RAM limit):</span>
                <strong className="text-blue-400">{container.cgroupsConfig.memoryLimit}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">io.weight / blkio weight:</span>
                <strong className="text-purple-400">{container.cgroupsConfig.blkioWeight}</strong>
              </div>
            </div>
          </div>

          {/* Simulated Process Command View */}
          <div className="space-y-1.5">
            <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5 text-emerald-400" />
              Simulated Kernel Isolation Command (runc equivalent)
            </h4>
            <pre className="p-2.5 rounded bg-slate-950 border border-slate-800 text-[10px] font-mono text-emerald-400 overflow-x-auto">
{`# Linux namespace creation + cgroups binding
unshare --mount --uts --ipc --net --pid --fork \\
  cgexec -g cpu,memory,blkio:/sys/fs/cgroup/c-${container.id} \\
  chroot /var/lib/containers/rootfs/c-${container.id} /entrypoint.sh`}
            </pre>
          </div>
        </div>

        {/* Modal Footer Controls */}
        <div className="px-4 py-3 border-t border-slate-800 bg-slate-950/70 flex items-center justify-between">
          <span className="text-[11px] text-slate-400">
            Current Status: <strong className="text-white capitalize">{container.status}</strong>
          </span>
          <div className="flex items-center gap-2">
            {!isRunning ? (
              <button
                onClick={() => { onStart(container.id); onClose(); }}
                className="px-3 py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 text-white text-[10px] font-bold uppercase transition-colors"
              >
                Start Container
              </button>
            ) : (
              <>
                <button
                  onClick={() => { onStop(container.id); onClose(); }}
                  className="px-3 py-1.5 rounded bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-[10px] font-bold uppercase transition-colors"
                >
                  Stop
                </button>
                <button
                  onClick={() => { onRestart(container.id); onClose(); }}
                  className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[10px] font-bold uppercase transition-colors"
                >
                  Restart
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
