// Container Virtualization Simulator Frontend Logic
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
    card.innerHTML = `
      <div class="card-top">
        <div>
          <div class="card-title">${c.name}</div>
          <div class="card-workload">${c.workload}</div>
        </div>
        <span class="status-badge ${isRunning ? 'badge-running' : 'badge-stopped'}">${c.status}</span>
      </div>
      <p class="card-purpose">${c.purpose}</p>

      <div class="metrics-stack">
        <div class="metric-row">
          <div class="metric-label-val">
            <span>CPU Usage (Limit: ${c.cpu_limit}%)</span>
            <strong>${c.cpu}%</strong>
          </div>
          <div class="progress-track">
            <div class="progress-fill cpu-fill" style="width: ${c.cpu}%"></div>
          </div>
        </div>

        <div class="metric-row">
          <div class="metric-label-val">
            <span>Memory (Limit: ${c.memory_limit} MB)</span>
            <strong>${c.memory} MB</strong>
          </div>
          <div class="progress-track">
            <div class="progress-fill mem-fill" style="width: ${(c.memory / c.memory_limit) * 100}%"></div>
          </div>
        </div>

        <div class="metric-row">
          <div class="metric-label-val">
            <span>I/O Activity</span>
            <strong>${c.io}%</strong>
          </div>
          <div class="progress-track">
            <div class="progress-fill io-fill" style="width: ${c.io}%"></div>
          </div>
        </div>
      </div>

      <div class="card-footer">
        <div>Startup: <strong>${c.startup_time}s</strong></div>
        <div class="card-buttons">
          ${!isRunning 
            ? `<button class="btn btn-sm btn-primary" onclick="startContainer(${c.id})"><i class="fa-solid fa-play"></i> START</button>` 
            : `<button class="btn btn-sm btn-danger" onclick="stopContainer(${c.id})"><i class="fa-solid fa-stop"></i> STOP</button>
               <button class="btn btn-sm btn-outline" onclick="restartContainer(${c.id})"><i class="fa-solid fa-rotate-right"></i> RESTART</button>`
          }
        </div>
      </div>
    `;
    containerEl.appendChild(card);
  });
}

function renderLogs(logs) {
  const logList = document.getElementById('activity-log-list');
  logList.innerHTML = '';
  logs.forEach(l => {
    const div = document.createElement('div');
    div.className = 'log-item';
    div.innerHTML = `
      <span class="log-time">[${l.timestamp}]</span>
      <strong>${l.container_name}:</strong>
      <span>${l.message}</span>
    `;
    logList.appendChild(div);
  });
}

async function startContainer(id) {
  await fetch(`/api/container/${id}/start`, { method: 'POST' });
  fetchContainers();
  fetchLogs();
}

async function stopContainer(id) {
  await fetch(`/api/container/${id}/stop`, { method: 'POST' });
  fetchContainers();
  fetchLogs();
}

async function restartContainer(id) {
  await fetch(`/api/container/${id}/restart`, { method: 'POST' });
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
  resultsList.innerHTML = `
    <div style="font-weight: bold; margin-bottom: 6px; color: #38bdf8;">Benchmark Results:</div>
  `;
  data.results.forEach(r => {
    resultsList.innerHTML += `
      <div style="display:flex; justify-content:space-between; border-bottom:1px solid #1e293b; padding:4px 0;">
        <span>${r.name} (${r.workload}) startup:</span>
        <strong>${r.startup_time} sec</strong>
      </div>
    `;
  });
  resultsList.innerHTML += `
    <div style="display:flex; justify-content:space-between; margin-top:8px; color:#34d399; font-weight:bold;">
      <span>Average Startup Time:</span>
      <span>${data.avg_startup_time} sec</span>
    </div>
  `;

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
