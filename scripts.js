
const $ = id => document.getElementById(id);
const status = $('status') || (() => { const s = document.createElement('span'); s.id='status'; s.textContent='Ready'; document.querySelector('.info')?.prepend(s); return s; })();

let arr = [];
let speed = 250; // ms base
let stepMode = false;
let stepResolve = null;
let running = false;

// helpers
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function waitStep() {
  if (!stepMode) return;
  // wait until stepNext clicked (resolve called)
  await new Promise(res => { stepResolve = res; });
  stepResolve = null;
}

// UI wiring
document.addEventListener('DOMContentLoaded', () => {
  // elements
  const applyBtn = $('applyBtn');
  const randomBtn = $('randomBtn');
  const sizeInput = $('size');
  const speedInput = $('speed');
  const stepModeBox = $('stepMode');
  const stepNext = $('stepNext');
  const resetBtn = $('resetBtn');
  const themeToggle = $('themeToggle');
  const barsContainer = $('bars');

  // theme
  themeToggle.addEventListener('change', () => {
    document.body.classList.toggle('dark-mode', themeToggle.checked);
  });

  // speed & size
  speedInput.addEventListener('input', () => speed = Number(speedInput.value));
  sizeInput.addEventListener('change', () => { arr = randomArray(Number(sizeInput.value)); renderArray(arr); });

  // apply / random
  applyBtn.addEventListener('click', () => {
    const raw = $('arrayInput').value.trim();
    if (!raw) { arr = randomArray(Number(sizeInput.value)); }
    else { arr = raw.split(/[,\s]+/).map(x => parseInt(x,10)).filter(x => !isNaN(x)); }
    renderArray(arr);
    setStatus('Array applied');
  });

  randomBtn.addEventListener('click', () => {
    arr = randomArray(Number(sizeInput.value));
    renderArray(arr);
    setStatus('Random array generated');
  });

  // step mode
  stepModeBox.addEventListener('change', () => {
    stepMode = stepModeBox.checked;
    stepNext.disabled = !stepMode;
    setStatus(stepMode ? 'Step-by-step enabled' : 'Step-by-step disabled');
  });
  stepNext.addEventListener('click', () => { if (stepResolve) stepResolve(); });

  resetBtn.addEventListener('click', () => { running = false; arr = []; renderArray([]); setStatus('Reset'); });

  // algorithm buttons
  document.querySelectorAll('.algoBtn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      if (running) { alert('An algorithm is already running.'); return; }
      const algo = btn.dataset.algo;
      const search = btn.dataset.search;
      if (algo) await runSort(algo);
      if (search) await runSearch(search);
    });
  });

  // graph buttons
  $('genGraph').addEventListener('click', () => { createRandomGraph(8); setStatus('Graph generated'); });
  $('runBFS').addEventListener('click', async () => { if (running) return; if (!graph.nodes.length) createRandomGraph(8); running = true; await bfs(0); running = false; });
  $('runDFS').addEventListener('click', async () => { if (running) return; if (!graph.nodes.length) createRandomGraph(8); running = true; await dfs(0); running = false; });

  // initial
  arr = randomArray(Number(sizeInput.value));
  renderArray(arr);
  createRandomGraph(8);
});

// render
function renderArray(a, highlights = {}) {
  const bars = $('bars');
  bars.innerHTML = '';
  if (!a || a.length === 0) return;
  const max = Math.max(...a, 1);
  a.forEach((v, i) => {
    const b = document.createElement('div');
    b.className = 'bar';
    b.style.height = `${Math.max(8, (v / max) * 360)}px`;
    b.dataset.index = i;
    const val = document.createElement('div');
    val.className = 'val';
    val.textContent = v;
    b.appendChild(val);

    // highlight classes
    if (highlights.compare && highlights.compare.includes(i)) b.style.background = 'linear-gradient(180deg,var(--compare), #fb923c)';
    if (highlights.swap && highlights.swap.includes(i)) b.style.background = 'linear-gradient(180deg,var(--swap), #ef4444)';
    if (highlights.found && highlights.found.includes(i)) b.style.background = 'linear-gradient(180deg,var(--found), #10b981)';

    bars.appendChild(b);
  });
}

// helpers
function randomArray(n = 20) {
  const a = [];
  for (let i = 0; i < n; i++) a.push(Math.floor(Math.random() * 100) + 1);
  return a;
}
function setStatus(s) { const st = $('status'); if (st) st.textContent = s; else console.log('status:', s); }

// RUN SORT / SEARCH
async function runSort(name) {
  if (!arr || arr.length === 0) { alert('Set an array first'); return; }
  running = true;
  setStatus(`${name} sorting...`);
  const a = arr.slice();
  switch (name) {
    case 'bubble': await bubbleSort(a); break;
    case 'insertion': await insertionSort(a); break;
    case 'selection': await selectionSort(a); break;
    case 'merge': await mergeSortDriver(a); break;
    case 'quick': await quickSortDriver(a); break;
    default: break;
  }
  running = false;
  arr = a;
  renderArray(arr);
  setStatus(`${name} finished`);
}

async function runSearch(type) {
  if (!arr || arr.length === 0) { alert('Set an array first'); return; }
  const tRaw = $('searchValue').value;
  if (tRaw === '') { alert('Enter search value'); return; }
  const target = Number(tRaw);
  running = true;
  if (type === 'linear') {
    setStatus('Linear search...');
    await linearSearch(arr.slice(), target);
  } else if (type === 'binary') {
    setStatus('Binary search (array will be sorted first)...');
    const sorted = arr.slice().sort((a,b)=>a-b);
    renderArray(sorted);
    await sleep(400);
    await binarySearch(sorted, target);
  }
  running = false;
}

// Animations & basic sorts
async function bubbleSort(a) {
  const n = a.length;
  for (let i=0;i<n-1;i++){
    for (let j=0;j<n-i-1;j++){
      renderArray(a, { compare: [j, j+1] }); await sleep(speed);
      if (a[j] > a[j+1]) {
        [a[j], a[j+1]] = [a[j+1], a[j]];
        renderArray(a, { swap: [j, j+1] }); await sleep(speed);
      }
      if (stepMode) await waitStep();
    }
  }
}
async function insertionSort(a) {
  for (let i=1;i<a.length;i++){
    let key = a[i], j = i-1;
    while (j>=0 && a[j] > key){
      renderArray(a, { compare: [j, j+1] }); await sleep(speed);
      a[j+1] = a[j];
      renderArray(a, { swap: [j, j+1] }); await sleep(speed);
      j--;
      if (stepMode) await waitStep();
    }
    a[j+1] = key;
    renderArray(a); await sleep(speed);
    if (stepMode) await waitStep();
  }
}
async function selectionSort(a) {
  for (let i=0;i<a.length;i++){
    let min = i;
    for (let j=i+1;j<a.length;j++){
      renderArray(a, { compare: [min, j] }); await sleep(speed);
      if (a[j] < a[min]) min = j;
      if (stepMode) await waitStep();
    }
    if (min !== i) {
      [a[i], a[min]] = [a[min], a[i]];
      renderArray(a, { swap: [i, min] }); await sleep(speed);
    }
  }
}

// Merge Sort driver + animation
async function mergeSortDriver(a) {
  await mergeSort(a, 0, a.length-1);
}
async function mergeSort(a, l, r) {
  if (l >= r) return;
  const m = Math.floor((l+r)/2);
  await mergeSort(a, l, m);
  await mergeSort(a, m+1, r);
  // merge procedure with animation
  const left = a.slice(l, m+1), right = a.slice(m+1, r+1);
  let i=0, j=0, k=l;
  while (i < left.length && j < right.length) {
    renderArray(a, { compare: [k] }); await sleep(speed);
    if (left[i] <= right[j]) { a[k++] = left[i++]; }
    else { a[k++] = right[j++]; }
    renderArray(a, { swap: [k-1] }); await sleep(speed);
    if (stepMode) await waitStep();
  }
  while (i < left.length) { a[k++] = left[i++]; renderArray(a, { swap: [k-1] }); await sleep(speed); if (stepMode) await waitStep(); }
  while (j < right.length) { a[k++] = right[j++]; renderArray(a, { swap: [k-1] }); await sleep(speed); if (stepMode) await waitStep(); }
}

// Quick Sort driver + animation
async function quickSortDriver(a) {
  await quickSort(a, 0, a.length-1);
}
async function quickSort(a, low, high) {
  if (low < high) {
    const p = await partition(a, low, high);
    await quickSort(a, low, p-1);
    await quickSort(a, p+1, high);
  }
}
async function partition(a, low, high) {
  const pivot = a[high];
  let i = low - 1;
  renderArray(a, { compare: [high] }); await sleep(speed);
  for (let j = low; j < high; j++) {
    renderArray(a, { compare: [j, high] }); await sleep(speed);
    if (a[j] < pivot) {
      i++;
      [a[i], a[j]] = [a[j], a[i]];
      renderArray(a, { swap: [i, j] }); await sleep(speed);
    }
    if (stepMode) await waitStep();
  }
  [a[i+1], a[high]] = [a[high], a[i+1]];
  renderArray(a, { swap: [i+1, high] }); await sleep(speed);
  return i+1;
}

// Searches
async function linearSearch(a, target) {
  for (let i=0;i<a.length;i++){
    renderArray(a, { compare: [i] }); await sleep(speed);
    if (a[i] === target) { renderArray(a, { found: [i] }); setStatus(`Found at index ${i}`); return; }
    if (stepMode) await waitStep();
  }
  setStatus('Value not found');
}
async function binarySearch(a, target) {
  let l=0, r=a.length-1;
  while (l<=r){
    const mid = Math.floor((l+r)/2);
    renderArray(a, { compare: [mid, l, r] }); await sleep(speed);
    if (a[mid] === target) { renderArray(a, { found: [mid] }); setStatus(`Found at index ${mid}`); return; }
    else if (a[mid] < target) l = mid + 1;
    else r = mid - 1;
    if (stepMode) await waitStep();
  }
  setStatus('Value not found');
}

// ---------------- Graph Visualizer (simple) ----------------
const graph = { nodes: [], edges: [], adj: {} };
function createRandomGraph(n = 8) {
  graph.nodes = [];
  graph.edges = [];
  graph.adj = {};
  const w = $('graphCanvas').clientWidth || 600;
  const h = $('graphCanvas').clientHeight || 220;
  for (let i=0;i<n;i++){
    const x = 40 + Math.random() * (w - 80);
    const y = 40 + Math.random() * (h - 80);
    graph.nodes.push({ id: i, x, y });
    graph.adj[i] = [];
  }
  // random edges
  for (let i=0;i<n;i++){
    for (let j=i+1;j<n;j++){
      if (Math.random() < 0.25) {
        graph.edges.push({ u: i, v: j });
        graph.adj[i].push(j); graph.adj[j].push(i);
      }
    }
  }
  drawGraph();
}
function drawGraph() {
  const canvas = $('graphCanvas');
  canvas.innerHTML = '';
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('width', '100%'); svg.setAttribute('height', '100%');
  // edges
  graph.edges.forEach((e, idx) => {
    const line = document.createElementNS(svgNS, 'line');
    const a = graph.nodes[e.u], b = graph.nodes[e.v];
    line.setAttribute('x1', a.x); line.setAttribute('y1', a.y);
    line.setAttribute('x2', b.x); line.setAttribute('y2', b.y);
    line.setAttribute('stroke', '#94a3b8'); line.setAttribute('stroke-width', '3');
    line.dataset.u = e.u; line.dataset.v = e.v;
    svg.appendChild(line);
  });
  // nodes
  graph.nodes.forEach(n => {
    const g = document.createElementNS(svgNS, 'g');
    const c = document.createElementNS(svgNS, 'circle');
    c.setAttribute('cx', n.x); c.setAttribute('cy', n.y); c.setAttribute('r', 18);
    c.setAttribute('fill', '#06b6d4'); c.setAttribute('stroke', '#052033'); c.setAttribute('stroke-width', '2');
    c.dataset.id = n.id;
    const t = document.createElementNS(svgNS, 'text');
    t.setAttribute('x', n.x); t.setAttribute('y', n.y+5); t.setAttribute('text-anchor', 'middle');
    t.setAttribute('fill', '#00151b'); t.setAttribute('font-weight', '700'); t.textContent = n.id;
    g.appendChild(c); g.appendChild(t);
    svg.appendChild(g);
  });
  canvas.appendChild(svg);
}
async function bfs(start = 0) {
  const svg = $('graphCanvas').querySelector('svg');
  const q = [start]; const vis = {}; vis[start] = true; highlightGraphNode(start, '#f97316');
  while (q.length) {
    const u = q.shift();
    setStatus('BFS visiting ' + u);
    await sleep(speed);
    for (const v of graph.adj[u]) {
      if (!vis[v]) { vis[v] = true; q.push(v); highlightGraphEdge(u, v, '#a78bfa'); highlightGraphNode(v, '#10b981'); await sleep(speed); }
    }
  }
  setStatus('BFS finished');
}
async function dfs(start = 0) {
  const vis = {};
  async function _dfs(u){
    vis[u] = true; highlightGraphNode(u, '#f97316'); setStatus('DFS visiting ' + u); await sleep(speed);
    for (const v of graph.adj[u]) {
      if (!vis[v]) { highlightGraphEdge(u, v, '#a78bfa'); await sleep(speed); await _dfs(v); }
    }
  }
  await _dfs(start);
  setStatus('DFS finished');
}
function highlightGraphNode(id, color) {
  const svg = $('graphCanvas').querySelector('svg');
  if (!svg) return;
  svg.querySelectorAll('circle').forEach(c => { if (Number(c.dataset.id) === id) c.setAttribute('fill', color); });
}
function highlightGraphEdge(u, v, color) {
  const svg = $('graphCanvas').querySelector('svg');
  if (!svg) return;
  svg.querySelectorAll('line').forEach(l => {
    const a = Number(l.dataset.u), b = Number(l.dataset.v);
    if ((a===u && b===v) || (a===v && b===u)) l.setAttribute('stroke', color);
  });
}
