export const PYTHON_APP_PY = `"""
Container-Based Virtualization Platform - Operating System Resource Management Simulator
College Operating Systems Project Implementation

Run:
  pip install -r requirements.txt
  python app.py
Open:
  http://127.0.0.1:5000
"""

from flask import Flask, render_template, jsonify, request
import random
import time
from datetime import datetime

app = Flask(__name__)

# Initial 5 Container Configurations
containers = [
    {
        "id": 1,
        "name": "Container 1",
        "workload": "CPU Intensive",
        "purpose": "Simulate a workload requiring high CPU processing.",
        "status": "Stopped",
        "health": "Stopped",
        "cpu": 0,
        "cpu_limit": 100,
        "memory": 0,
        "memory_limit": 256,
        "io": 0,
        "startup_time": 0.42,
        "ip": "172.18.0.2",
        "pid": 1024
    },
    {
        "id": 2,
        "name": "Container 2",
        "workload": "Memory Intensive",
        "purpose": "Simulate a workload requiring high memory usage.",
        "status": "Stopped",
        "health": "Stopped",
        "cpu": 0,
        "cpu_limit": 50,
        "memory": 0,
        "memory_limit": 1024,
        "io": 0,
        "startup_time": 0.51,
        "ip": "172.18.0.3",
        "pid": 1025
    },
    {
        "id": 3,
        "name": "Container 3",
        "workload": "I/O Intensive",
        "purpose": "Simulate a workload involving high input/output activity.",
        "status": "Stopped",
        "health": "Stopped",
        "cpu": 0,
        "cpu_limit": 60,
        "memory": 0,
        "memory_limit": 512,
        "io": 0,
        "startup_time": 0.36,
        "ip": "172.18.0.4",
        "pid": 1026
    },
    {
        "id": 4,
        "name": "Container 4",
        "workload": "Mixed Load",
        "purpose": "Simulate combined CPU, memory, and I/O requirements.",
        "status": "Stopped",
        "health": "Stopped",
        "cpu": 0,
        "cpu_limit": 80,
        "memory": 0,
        "memory_limit": 768,
        "io": 0,
        "startup_time": 0.58,
        "ip": "172.18.0.5",
        "pid": 1027
    },
    {
        "id": 5,
        "name": "Container 5",
        "workload": "Lightweight / Idle",
        "purpose": "Simulate a low-resource background workload.",
        "status": "Stopped",
        "health": "Stopped",
        "cpu": 0,
        "cpu_limit": 20,
        "memory": 0,
        "memory_limit": 128,
        "io": 0,
        "startup_time": 0.28,
        "ip": "172.18.0.6",
        "pid": 1028
    }
]

activity_logs = [
    {
        "id": "log-0",
        "timestamp": datetime.now().strftime("%H:%M:%S"),
        "container_name": "System",
        "action": "INIT",
        "message": "Container Virtualization Simulation Engine initialized with 5 workloads.",
        "type": "system"
    }
]

def add_log(action, message, container_name="System", log_type="info"):
    log_entry = {
        "id": f"log-{len(activity_logs)}",
        "timestamp": datetime.now().strftime("%H:%M:%S"),
        "container_name": container_name,
        "action": action,
        "message": message,
        "type": log_type
    }
    activity_logs.insert(0, log_entry)
    if len(activity_logs) > 50:
        activity_logs.pop()

def generate_workload_metrics(c):
    workload = c["workload"]
    if workload == "CPU Intensive":
        cpu = random.randint(75, 95)
        mem = random.randint(100, 200)
        io = random.randint(10, 30)
    elif workload == "Memory Intensive":
        cpu = random.randint(10, 30)
        mem = random.randint(600, 900)
        io = random.randint(10, 40)
    elif workload == "I/O Intensive":
        cpu = random.randint(20, 45)
        mem = random.randint(150, 300)
        io = random.randint(70, 100)
    elif workload == "Mixed Load":
        cpu = random.randint(40, 70)
        mem = random.randint(300, 600)
        io = random.randint(40, 75)
    else: # Lightweight / Idle
        cpu = random.randint(1, 5)
        mem = random.randint(40, 100)
        io = random.randint(1, 8)

    # Resource Isolation Limit Clamping (Simulated cgroups enforcement)
    cpu = min(cpu, c["cpu_limit"])
    mem = min(mem, c["memory_limit"])
    
    health = "Warning" if (cpu > 85 or mem > (c["memory_limit"] * 0.9)) else "Healthy"
    return cpu, mem, io, health

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/containers", methods=["GET"])
def get_containers():
    # Update running containers with dynamic realistic fluctuation
    for c in containers:
        if c["status"] == "Running":
            cpu, mem, io, health = generate_workload_metrics(c)
            c["cpu"] = cpu
            c["memory"] = mem
            c["io"] = io
            c["health"] = health

    running_count = sum(1 for c in containers if c["status"] == "Running")
    stopped_count = 5 - running_count
    
    # Calculate live averages
    running_list = [c for c in containers if c["status"] == "Running"]
    avg_cpu = round(sum(c["cpu"] for c in running_list) / max(1, len(running_list)), 1) if running_list else 0
    total_mem = sum(c["memory"] for c in running_list)
    avg_io = round(sum(c["io"] for c in running_list) / max(1, len(running_list)), 1) if running_list else 0
    avg_startup = round(sum(c["startup_time"] for c in containers) / len(containers), 2)

    return jsonify({
        "containers": containers,
        "stats": {
            "total": len(containers),
            "running": running_count,
            "stopped": stopped_count,
            "avg_startup_time": avg_startup,
            "avg_cpu": avg_cpu,
            "total_memory": total_mem,
            "avg_io": avg_io,
            "resource_isolation": "ENABLED (Simulated)"
        }
    })

@app.route("/api/container/<int:c_id>/start", methods=["POST"])
def start_container(c_id):
    c = next((item for item in containers if item["id"] == c_id), None)
    if not c:
        return jsonify({"error": "Container not found"}), 404
    
    # Simulate realistic startup time
    c["startup_time"] = round(random.uniform(0.25, 0.65), 2)
    c["status"] = "Running"
    cpu, mem, io, health = generate_workload_metrics(c)
    c["cpu"] = cpu
    c["memory"] = mem
    c["io"] = io
    c["health"] = health

    add_log("START", f"{c['name']} ({c['workload']}) started in {c['startup_time']}s. cgroups & namespaces allocated.", c["name"], "lifecycle")
    return jsonify({"success": True, "container": c})

@app.route("/api/container/<int:c_id>/stop", methods=["POST"])
def stop_container(c_id):
    c = next((item for item in containers if item["id"] == c_id), None)
    if not c:
        return jsonify({"error": "Container not found"}), 404
    
    c["status"] = "Stopped"
    c["health"] = "Stopped"
    c["cpu"] = 0
    c["memory"] = 0
    c["io"] = 0

    add_log("STOP", f"{c['name']} stopped. Released isolated PID, memory, and CPU limits.", c["name"], "lifecycle")
    return jsonify({"success": True, "container": c})

@app.route("/api/container/<int:c_id>/restart", methods=["POST"])
def restart_container(c_id):
    c = next((item for item in containers if item["id"] == c_id), None)
    if not c:
        return jsonify({"error": "Container not found"}), 404
    
    c["startup_time"] = round(random.uniform(0.24, 0.62), 2)
    c["status"] = "Running"
    cpu, mem, io, health = generate_workload_metrics(c)
    c["cpu"] = cpu
    c["memory"] = mem
    c["io"] = io
    c["health"] = health

    add_log("RESTART", f"{c['name']} restarted in {c['startup_time']}s with fresh rootfs mounts.", c["name"], "lifecycle")
    return jsonify({"success": True, "container": c})

@app.route("/api/start_all", methods=["POST"])
def start_all():
    for c in containers:
        c["startup_time"] = round(random.uniform(0.24, 0.64), 2)
        c["status"] = "Running"
        cpu, mem, io, health = generate_workload_metrics(c)
        c["cpu"] = cpu
        c["memory"] = mem
        c["io"] = io
        c["health"] = health
    
    add_log("START ALL", "Dispatched batch initialization. All 5 containers active with resource isolation.", "Cluster", "lifecycle")
    return jsonify({"success": True, "containers": containers})

@app.route("/api/stop_all", methods=["POST"])
def stop_all():
    for c in containers:
        c["status"] = "Stopped"
        c["health"] = "Stopped"
        c["cpu"] = 0
        c["memory"] = 0
        c["io"] = 0

    add_log("STOP ALL", "Gracefully terminated all 5 containers. Freed all cgroup allocations.", "Cluster", "lifecycle")
    return jsonify({"success": True, "containers": containers})

@app.route("/api/performance_test", methods=["POST"])
def performance_test():
    results = []
    for c in containers:
        measured_startup = round(random.uniform(0.26, 0.62), 2)
        c["startup_time"] = measured_startup
        results.append({
            "id": c["id"],
            "name": c["name"],
            "workload": c["workload"],
            "startup_time": measured_startup,
            "cpu_limit": c["cpu_limit"],
            "memory_limit": c["memory_limit"]
        })
    
    avg_startup = round(sum(r["startup_time"] for r in results) / len(results), 2)
    host_baseline = 20.0
    container_load = round(random.uniform(32.0, 38.5), 1)
    overhead = round(container_load - host_baseline, 1)

    report = {
        "results": results,
        "avg_startup_time": avg_startup,
        "host_baseline": host_baseline,
        "container_load": container_load,
        "overhead": overhead,
        "resource_isolation": "Enabled (Simulated)",
        "overhead_level": "Low"
    }

    add_log("PERF TEST", f"Completed full virtualization benchmark. Avg startup: {avg_startup}s. Overhead: {overhead}%.", "Benchmark", "perf")
    return jsonify(report)

@app.route("/api/logs", methods=["GET"])
def get_logs():
    return jsonify({"logs": activity_logs})

@app.route("/api/logs/clear", methods=["POST"])
def clear_logs():
    global activity_logs
    activity_logs = [{
        "id": "log-0",
        "timestamp": datetime.now().strftime("%H:%M:%S"),
        "container_name": "System",
        "action": "CLEAR",
        "message": "Activity log reset by user.",
        "type": "system"
    }]
    return jsonify({"success": True, "logs": activity_logs})

if __name__ == "__main__":
    print("==================================================================")
    print(" Container-Based Virtualization Platform - OS Project Simulator ")
    print(" Running at http://127.0.0.1:5000 ")
    print("==================================================================")
    app.run(debug=True, host="127.0.0.1", port=5000)
`;

export const PYTHON_REQUIREMENTS_TXT = `Flask==3.0.3
werkzeug==3.0.3
`;

export const PYTHON_TEMPLATES_INDEX_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Container-Based Virtualization Platform</title>
  <link rel="stylesheet" href="/static/style.css">
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
</head>
<body>
  <div class="background-grid"></div>

  <header class="header">
    <div class="header-left">
      <div class="logo-icon"><i class="fa-solid fa-cubes"></i></div>
      <div>
        <h1 class="header-title">Container-Based Virtualization Platform</h1>
        <p class="header-subtitle">Operating System Resource Management Simulator</p>
      </div>
    </div>
    <div class="header-right">
      <div class="online-pill">
        <span class="pulse-dot"></span> System Online
      </div>
    </div>
  </header>

  <main class="main-container">
    <!-- Top Statistics Cards -->
    <section class="stats-grid">
      <div class="stat-card">
        <div class="stat-label">TOTAL CONTAINERS</div>
        <div class="stat-value" id="stat-total">5</div>
        <div class="stat-sub">Fixed simulated fleet</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">RUNNING</div>
        <div class="stat-value text-emerald" id="stat-running">0</div>
        <div class="stat-sub">Active OS namespaces</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">STOPPED</div>
        <div class="stat-value text-rose" id="stat-stopped">5</div>
        <div class="stat-sub">Released cgroups</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">AVG STARTUP</div>
        <div class="stat-value text-cyan" id="stat-avg-startup">0.43 sec</div>
        <div class="stat-sub">Sub-second initialization</div>
      </div>
    </section>

    <!-- Global Lifecycle Controls -->
    <section class="action-bar">
      <div>
        <h2>Container Deployment &amp; Management</h2>
        <p class="section-sub">Manage container lifecycle and resource allocation</p>
      </div>
      <div class="action-buttons">
        <button id="btn-start-all" class="btn btn-primary"><i class="fa-solid fa-play"></i> START ALL</button>
        <button id="btn-stop-all" class="btn btn-danger"><i class="fa-solid fa-stop"></i> STOP ALL</button>
      </div>
    </section>

    <!-- Five Container Cards -->
    <section class="containers-grid" id="containers-container">
      <!-- Injected via script.js -->
    </section>

    <!-- Resource Monitoring -->
    <section class="glass-panel monitoring-section">
      <div class="section-header">
        <h2>Resource Monitoring</h2>
        <span class="isolation-badge"><i class="fa-solid fa-shield-halved"></i> Resource Isolation: ENABLED</span>
      </div>
      <div class="monitoring-grid">
        <div class="monitor-card">
          <div class="monitor-header">
            <span>AVERAGE CPU UTILIZATION</span>
            <strong id="avg-cpu-text">0%</strong>
          </div>
          <div class="progress-track"><div class="progress-fill cpu-fill" id="avg-cpu-bar" style="width: 0%"></div></div>
        </div>
        <div class="monitor-card">
          <div class="monitor-header">
            <span>TOTAL MEMORY USAGE</span>
            <strong id="total-mem-text">0 MB</strong>
          </div>
          <div class="progress-track"><div class="progress-fill mem-fill" id="total-mem-bar" style="width: 0%"></div></div>
        </div>
        <div class="monitor-card">
          <div class="monitor-header">
            <span>I/O ACTIVITY</span>
            <strong id="avg-io-text">0%</strong>
          </div>
          <div class="progress-track"><div class="progress-fill io-fill" id="avg-io-bar" style="width: 0%"></div></div>
        </div>
      </div>
    </section>

    <!-- Performance Analysis -->
    <section class="glass-panel perf-section">
      <div class="section-header">
        <div>
          <h2>Performance Analysis</h2>
          <p class="section-sub">Container startup and virtualization overhead</p>
        </div>
        <button id="btn-run-perf" class="btn btn-accent"><i class="fa-solid fa-bolt"></i> RUN PERFORMANCE TEST</button>
      </div>
      <div class="perf-grid">
        <div class="perf-results" id="perf-results-list">
          <p class="text-muted">Click "Run Performance Test" to benchmark container launch times.</p>
        </div>
        <div class="overhead-card">
          <h3>Virtualization Overhead</h3>
          <div class="overhead-stats">
            <div><span>Host Baseline:</span> <strong>20%</strong></div>
            <div><span>Container Workload:</span> <strong id="perf-load-text">32%</strong></div>
            <div><span>Overhead:</span> <strong class="text-cyan" id="perf-overhead-text">12% (Low)</strong></div>
          </div>
          <p class="overhead-note">Containers share the host Linux kernel directly, resulting in ~10x less overhead than traditional hardware hypervisors.</p>
        </div>
      </div>
    </section>

    <!-- Activity Log -->
    <section class="glass-panel log-section">
      <div class="section-header">
        <h2>Activity Log</h2>
        <button id="btn-clear-log" class="btn btn-sm btn-outline"><i class="fa-solid fa-trash-can"></i> CLEAR LOG</button>
      </div>
      <div class="log-list" id="activity-log-list">
        <!-- Injected via script.js -->
      </div>
    </section>

    <!-- Operating System Concepts -->
    <section class="os-concepts-section">
      <h2>Operating System Concepts</h2>
      <div class="concepts-grid">
        <div class="concept-card">
          <div class="concept-icon"><i class="fa-solid fa-microchip"></i></div>
          <h3>CPU Management</h3>
          <p>Containers can be assigned CPU limits to prevent one workload from consuming all available processing resources.</p>
        </div>
        <div class="concept-card">
          <div class="concept-icon"><i class="fa-solid fa-memory"></i></div>
          <h3>Memory Management</h3>
          <p>Memory limits can restrict the amount of memory available to individual containers, enforced via cgroups.</p>
        </div>
        <div class="concept-card">
          <div class="concept-icon"><i class="fa-solid fa-lock"></i></div>
          <h3>Process Isolation</h3>
          <p>Containers isolate application processes while sharing the host operating-system kernel via PID &amp; mount namespaces.</p>
        </div>
        <div class="concept-card">
          <div class="concept-icon"><i class="fa-solid fa-sliders"></i></div>
          <h3>Resource Allocation</h3>
          <p>Resources can be distributed according to workload requirements, guaranteeing minimum shares and maximum caps.</p>
        </div>
      </div>
    </section>

    <!-- Technology Explanation Panel -->
    <section class="tech-section">
      <h2>Container Technologies</h2>
      <div class="tech-grid">
        <div class="tech-card">
          <h3>DOCKER</h3>
          <span class="tech-badge">Engine</span>
          <p>Lightweight container engine used for packaging, building, and deploying applications with standardized OCI images.</p>
        </div>
        <div class="tech-card">
          <h3>LXC</h3>
          <span class="tech-badge">OS Virtualization</span>
          <p>Linux Containers provide operating-system-level virtualization with full init systems and fine-grained resource control.</p>
        </div>
        <div class="tech-card">
          <h3>KUBERNETES</h3>
          <span class="tech-badge">Orchestration</span>
          <p>Container orchestration platform used for automated deployment, scaling, scheduling, and self-healing across nodes.</p>
        </div>
      </div>
    </section>

    <!-- Architecture Section -->
    <section class="glass-panel arch-section">
      <h2>Platform Architecture Diagram</h2>
      <div class="arch-flow">
        <div class="arch-node">USER</div>
        <div class="arch-arrow">↓</div>
        <div class="arch-node">WEB BROWSER</div>
        <div class="arch-arrow">↓</div>
        <div class="arch-node">WEB APPLICATION</div>
        <div class="arch-arrow">↓</div>
        <div class="arch-node">CONTAINER SIMULATION ENGINE</div>
        <div class="arch-arrow">↓</div>
        <div class="arch-node">RESOURCE MANAGEMENT (cgroups &amp; namespaces)</div>
        <div class="arch-arrow">↓</div>
        <div class="arch-five-containers">
          <div class="arch-c-box">CPU Intensive</div>
          <div class="arch-c-box">Memory Intensive</div>
          <div class="arch-c-box">I/O Intensive</div>
          <div class="arch-c-box">Mixed Load</div>
          <div class="arch-c-box">Idle</div>
        </div>
        <div class="arch-arrow">↓</div>
        <div class="arch-node">MONITORING &amp; PERFORMANCE ANALYSIS</div>
      </div>
    </section>
  </main>

  <footer class="footer">
    <p>Operating Systems B.Tech Project &bull; Implementation of a Container-Based Virtualization Platform</p>
  </footer>

  <script src="/static/script.js"></script>
</body>
</html>
`;

export const PYTHON_STATIC_STYLE_CSS = `* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
}

body {
  background-color: #060913;
  color: #e2e8f0;
  min-height: 100vh;
  padding-bottom: 40px;
}

.background-grid {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-size: 40px 40px;
  background-image: 
    linear-gradient(to right, rgba(30, 58, 138, 0.1) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(30, 58, 138, 0.1) 1px, transparent 1px);
  z-index: -1;
  pointer-events: none;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 32px;
  background: rgba(15, 23, 42, 0.8);
  border-bottom: 1px solid rgba(59, 130, 246, 0.2);
  backdrop-filter: blur(10px);
}

.header-left {
  display: flex;
  align-items: center;
  gap: 16px;
}

.logo-icon {
  font-size: 28px;
  color: #38bdf8;
  background: rgba(56, 189, 248, 0.1);
  padding: 10px 14px;
  border-radius: 8px;
  border: 1px solid rgba(56, 189, 248, 0.3);
}

.header-title {
  font-size: 22px;
  font-weight: 700;
  color: #f8fafc;
}

.header-subtitle {
  font-size: 13px;
  color: #94a3b8;
}

.online-pill {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 600;
  background: rgba(16, 185, 129, 0.1);
  color: #34d399;
  border: 1px solid rgba(16, 185, 129, 0.3);
  padding: 6px 14px;
  border-radius: 999px;
}

.pulse-dot {
  width: 8px;
  height: 8px;
  background-color: #34d399;
  border-radius: 50%;
  box-shadow: 0 0 8px #34d399;
}

.main-container {
  max-width: 1280px;
  margin: 0 auto;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 28px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 16px;
}

.stat-card {
  background: rgba(15, 23, 42, 0.75);
  border: 1px solid rgba(59, 130, 246, 0.15);
  border-radius: 12px;
  padding: 20px;
  backdrop-filter: blur(8px);
}

.stat-label {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.05em;
  color: #94a3b8;
  margin-bottom: 8px;
}

.stat-value {
  font-size: 28px;
  font-weight: 800;
  color: #f8fafc;
  margin-bottom: 4px;
}

.stat-sub {
  font-size: 12px;
  color: #64748b;
}

.text-emerald { color: #34d399; }
.text-rose { color: #f43f5e; }
.text-cyan { color: #38bdf8; }
.text-muted { color: #94a3b8; }

.action-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
}

.section-sub {
  font-size: 13px;
  color: #94a3b8;
  margin-top: 4px;
}

.action-buttons {
  display: flex;
  gap: 12px;
}

.btn {
  padding: 10px 20px;
  font-size: 13px;
  font-weight: 600;
  border-radius: 8px;
  cursor: pointer;
  border: none;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  transition: all 0.2s ease;
}

.btn:hover {
  transform: translateY(-1px);
  filter: brightness(1.1);
}

.btn-primary {
  background: linear-gradient(135deg, #2563eb, #3b82f6);
  color: white;
  box-shadow: 0 4px 14px rgba(37, 99, 235, 0.3);
}

.btn-danger {
  background: linear-gradient(135deg, #e11d48, #f43f5e);
  color: white;
  box-shadow: 0 4px 14px rgba(225, 29, 72, 0.3);
}

.btn-accent {
  background: linear-gradient(135deg, #0284c7, #06b6d4);
  color: white;
}

.btn-outline {
  background: transparent;
  border: 1px solid rgba(148, 163, 184, 0.3);
  color: #cbd5e1;
}

.btn-sm {
  padding: 6px 12px;
  font-size: 12px;
}

.containers-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(360px, 1fr));
  gap: 20px;
}

.container-card {
  background: rgba(15, 23, 42, 0.75);
  border: 1px solid rgba(59, 130, 246, 0.15);
  border-radius: 12px;
  padding: 20px;
  backdrop-filter: blur(8px);
  display: flex;
  flex-direction: column;
  gap: 16px;
  transition: all 0.2s ease;
}

.container-card:hover {
  border-color: rgba(56, 189, 248, 0.3);
}

.card-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.card-title {
  font-size: 17px;
  font-weight: 700;
  color: #f8fafc;
}

.card-workload {
  font-size: 12px;
  color: #38bdf8;
  margin-top: 2px;
}

.status-badge {
  font-size: 11px;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 999px;
  text-transform: uppercase;
}

.badge-running {
  background: rgba(16, 185, 129, 0.15);
  color: #34d399;
  border: 1px solid rgba(16, 185, 129, 0.3);
}

.badge-stopped {
  background: rgba(244, 63, 94, 0.15);
  color: #f43f5e;
  border: 1px solid rgba(244, 63, 94, 0.3);
}

.card-purpose {
  font-size: 12px;
  color: #94a3b8;
  line-height: 1.4;
}

.metrics-stack {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.metric-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.metric-label-val {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: #94a3b8;
}

.progress-track {
  width: 100%;
  height: 6px;
  background: #1e293b;
  border-radius: 999px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  border-radius: 999px;
  transition: width 0.4s ease;
}

.cpu-fill { background: linear-gradient(90deg, #3b82f6, #60a5fa); }
.mem-fill { background: linear-gradient(90deg, #a855f7, #c084fc); }
.io-fill { background: linear-gradient(90deg, #06b6d4, #22d3ee); }

.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 12px;
  border-top: 1px solid rgba(51, 65, 85, 0.5);
  font-size: 12px;
  color: #94a3b8;
}

.card-buttons {
  display: flex;
  gap: 8px;
}

.glass-panel {
  background: rgba(15, 23, 42, 0.75);
  border: 1px solid rgba(59, 130, 246, 0.15);
  border-radius: 12px;
  padding: 24px;
  backdrop-filter: blur(8px);
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  flex-wrap: wrap;
  gap: 12px;
}

.isolation-badge {
  font-size: 12px;
  font-weight: 600;
  background: rgba(56, 189, 248, 0.1);
  color: #38bdf8;
  border: 1px solid rgba(56, 189, 248, 0.3);
  padding: 4px 12px;
  border-radius: 999px;
}

.monitoring-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 20px;
}

.monitor-card {
  background: rgba(11, 19, 36, 0.6);
  padding: 16px;
  border-radius: 8px;
  border: 1px solid rgba(51, 65, 85, 0.6);
}

.monitor-header {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: #94a3b8;
  margin-bottom: 12px;
}

.perf-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
}

@media (max-width: 768px) {
  .perf-grid { grid-template-columns: 1fr; }
}

.perf-results {
  background: rgba(11, 19, 36, 0.6);
  padding: 16px;
  border-radius: 8px;
  border: 1px solid rgba(51, 65, 85, 0.6);
  font-size: 13px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.overhead-card {
  background: rgba(11, 19, 36, 0.6);
  padding: 16px;
  border-radius: 8px;
  border: 1px solid rgba(51, 65, 85, 0.6);
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.overhead-stats {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  padding: 10px 0;
  border-bottom: 1px solid rgba(51, 65, 85, 0.5);
}

.overhead-note {
  font-size: 12px;
  color: #94a3b8;
  line-height: 1.5;
}

.log-list {
  max-height: 220px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-right: 8px;
}

.log-item {
  display: flex;
  gap: 12px;
  font-size: 12px;
  padding: 8px 12px;
  background: rgba(11, 19, 36, 0.6);
  border-radius: 6px;
  border-left: 3px solid #3b82f6;
}

.log-time {
  color: #64748b;
  font-family: monospace;
}

.concepts-grid, .tech-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 16px;
  margin-top: 16px;
}

.concept-card, .tech-card {
  background: rgba(15, 23, 42, 0.75);
  border: 1px solid rgba(59, 130, 246, 0.15);
  border-radius: 12px;
  padding: 20px;
  backdrop-filter: blur(8px);
}

.concept-icon {
  font-size: 24px;
  color: #38bdf8;
  margin-bottom: 12px;
}

.concept-card h3, .tech-card h3 {
  font-size: 16px;
  color: #f8fafc;
  margin-bottom: 8px;
}

.concept-card p, .tech-card p {
  font-size: 12px;
  color: #94a3b8;
  line-height: 1.5;
}

.tech-badge {
  display: inline-block;
  font-size: 10px;
  font-weight: 700;
  color: #a855f7;
  background: rgba(168, 85, 247, 0.15);
  padding: 2px 8px;
  border-radius: 4px;
  margin-bottom: 8px;
}

.arch-flow {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  margin-top: 16px;
}

.arch-node {
  background: rgba(30, 58, 138, 0.3);
  border: 1px solid #3b82f6;
  padding: 10px 24px;
  border-radius: 8px;
  font-weight: 600;
  font-size: 13px;
  color: #93c5fd;
}

.arch-arrow {
  color: #38bdf8;
  font-weight: bold;
}

.arch-five-containers {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
  padding: 12px;
  background: rgba(15, 23, 42, 0.9);
  border: 1px dashed rgba(59, 130, 246, 0.4);
  border-radius: 8px;
}

.arch-c-box {
  background: rgba(56, 189, 248, 0.1);
  border: 1px solid rgba(56, 189, 248, 0.3);
  color: #7dd3fc;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 12px;
}

.footer {
  text-align: center;
  font-size: 12px;
  color: #64748b;
  margin-top: 40px;
}
`;

export const PYTHON_STATIC_SCRIPT_JS = `// Container Virtualization Simulator Frontend Logic
let containerData = [];

async function fetchContainers() {
  try {
    const res = await fetch('/api/containers');
    const data = await res.json();
    containerData = data.containers;
    renderStats(data.stats);
    renderContainers(data.containers);
    renderMonitoring(data.stats);
  } catch (err) {
    console.error('Error fetching containers:', err);
  }
}

async function fetchLogs() {
  try {
    const res = await fetch('/api/logs');
    const data = await res.json();
    renderLogs(data.logs);
  } catch (err) {
    console.error('Error fetching logs:', err);
  }
}

function renderStats(stats) {
  document.getElementById('stat-total').innerText = stats.total;
  document.getElementById('stat-running').innerText = stats.running;
  document.getElementById('stat-stopped').innerText = stats.stopped;
  document.getElementById('stat-avg-startup').innerText = stats.avg_startup_time + ' sec';
}

function renderMonitoring(stats) {
  document.getElementById('avg-cpu-text').innerText = stats.avg_cpu + '%';
  document.getElementById('avg-cpu-bar').style.width = Math.min(100, stats.avg_cpu) + '%';

  document.getElementById('total-mem-text').innerText = stats.total_memory + ' MB';
  document.getElementById('total-mem-bar').style.width = Math.min(100, (stats.total_memory / 2688) * 100) + '%';

  document.getElementById('avg-io-text').innerText = stats.avg_io + '%';
  document.getElementById('avg-io-bar').style.width = Math.min(100, stats.avg_io) + '%';
}

function renderContainers(containers) {
  const containerEl = document.getElementById('containers-container');
  containerEl.innerHTML = '';

  containers.forEach(c => {
    const isRunning = c.status === 'Running';
    const card = document.createElement('div');
    card.className = 'container-card';
    card.innerHTML = \`
      <div class="card-top">
        <div>
          <div class="card-title">\${c.name}</div>
          <div class="card-workload">\${c.workload}</div>
        </div>
        <span class="status-badge \${isRunning ? 'badge-running' : 'badge-stopped'}">\${c.status}</span>
      </div>
      <p class="card-purpose">\${c.purpose}</p>

      <div class="metrics-stack">
        <div class="metric-row">
          <div class="metric-label-val">
            <span>CPU Usage (Limit: \${c.cpu_limit}%)</span>
            <strong>\${c.cpu}%</strong>
          </div>
          <div class="progress-track">
            <div class="progress-fill cpu-fill" style="width: \${c.cpu}%"></div>
          </div>
        </div>

        <div class="metric-row">
          <div class="metric-label-val">
            <span>Memory (Limit: \${c.memory_limit} MB)</span>
            <strong>\${c.memory} MB</strong>
          </div>
          <div class="progress-track">
            <div class="progress-fill mem-fill" style="width: \${(c.memory / c.memory_limit) * 100}%"></div>
          </div>
        </div>

        <div class="metric-row">
          <div class="metric-label-val">
            <span>I/O Activity</span>
            <strong>\${c.io}%</strong>
          </div>
          <div class="progress-track">
            <div class="progress-fill io-fill" style="width: \${c.io}%"></div>
          </div>
        </div>
      </div>

      <div class="card-footer">
        <div>Startup: <strong>\${c.startup_time}s</strong></div>
        <div class="card-buttons">
          \${!isRunning 
            ? \`<button class="btn btn-sm btn-primary" onclick="startContainer(\${c.id})"><i class="fa-solid fa-play"></i> START</button>\` 
            : \`<button class="btn btn-sm btn-danger" onclick="stopContainer(\${c.id})"><i class="fa-solid fa-stop"></i> STOP</button>
               <button class="btn btn-sm btn-outline" onclick="restartContainer(\${c.id})"><i class="fa-solid fa-rotate-right"></i> RESTART</button>\`
          }
        </div>
      </div>
    \`;
    containerEl.appendChild(card);
  });
}

function renderLogs(logs) {
  const logList = document.getElementById('activity-log-list');
  logList.innerHTML = '';
  logs.forEach(l => {
    const div = document.createElement('div');
    div.className = 'log-item';
    div.innerHTML = \`
      <span class="log-time">[\${l.timestamp}]</span>
      <strong>\${l.container_name}:</strong>
      <span>\${l.message}</span>
    \`;
    logList.appendChild(div);
  });
}

async function startContainer(id) {
  await fetch(\`/api/container/\${id}/start\`, { method: 'POST' });
  fetchContainers();
  fetchLogs();
}

async function stopContainer(id) {
  await fetch(\`/api/container/\${id}/stop\`, { method: 'POST' });
  fetchContainers();
  fetchLogs();
}

async function restartContainer(id) {
  await fetch(\`/api/container/\${id}/restart\`, { method: 'POST' });
  fetchContainers();
  fetchLogs();
}

document.getElementById('btn-start-all').addEventListener('click', async () => {
  await fetch('/api/start_all', { method: 'POST' });
  fetchContainers();
  fetchLogs();
});

document.getElementById('btn-stop-all').addEventListener('click', async () => {
  await fetch('/api/stop_all', { method: 'POST' });
  fetchContainers();
  fetchLogs();
});

document.getElementById('btn-run-perf').addEventListener('click', async () => {
  const btn = document.getElementById('btn-run-perf');
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> BENCHMARKING...';
  
  const res = await fetch('/api/performance_test', { method: 'POST' });
  const data = await res.json();

  const resultsList = document.getElementById('perf-results-list');
  resultsList.innerHTML = \`
    <div style="font-weight: bold; margin-bottom: 6px; color: #38bdf8;">Benchmark Results:</div>
  \`;
  data.results.forEach(r => {
    resultsList.innerHTML += \`
      <div style="display:flex; justify-content:space-between; border-bottom:1px solid #1e293b; padding:4px 0;">
        <span>\${r.name} (\${r.workload}) startup:</span>
        <strong>\${r.startup_time} sec</strong>
      </div>
    \`;
  });
  resultsList.innerHTML += \`
    <div style="display:flex; justify-content:space-between; margin-top:8px; color:#34d399; font-weight:bold;">
      <span>Average Startup Time:</span>
      <span>\${data.avg_startup_time} sec</span>
    </div>
  \`;

  document.getElementById('perf-load-text').innerText = data.container_load + '%';
  document.getElementById('perf-overhead-text').innerText = data.overhead + '% (' + data.overhead_level + ')';

  btn.disabled = false;
  btn.innerHTML = '<i class="fa-solid fa-bolt"></i> RUN PERFORMANCE TEST';
  fetchContainers();
  fetchLogs();
});

document.getElementById('btn-clear-log').addEventListener('click', async () => {
  await fetch('/api/logs/clear', { method: 'POST' });
  fetchLogs();
});

// Periodic refresh every 2.5 seconds
setInterval(() => {
  fetchContainers();
}, 2500);

// Initial call
fetchContainers();
fetchLogs();
`;
