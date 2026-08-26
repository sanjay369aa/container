"""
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
