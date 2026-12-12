const KEY = "taskflow_tasks_v2", OLD_KEY = "taskflow_tasks_v1", THEME = "taskflow_theme", ACCENT = "taskflow_accent", FOCUS = "taskflow_focus_minutes";
const $ = (id) => document.getElementById(id);
const el = { form: $("form"), text: $("text"), cat: $("cat"), pri: $("pri"), due: $("due"), list: $("list"), empty: $("empty"),
  search: $("search"), sort: $("sort"), chips: $("chips"), clear: $("clear"), foot: $("foot"), toast: $("toast") };
const QUOTES = ["Small steps every day add up to big results.", "Focus on progress, not perfection.", "Do the hard thing first.",
  "One task at a time. You've got this.", "Done is better than perfect."];

let tasks = load(), filter = "all", query = "", catFilter = "All", dragId = null, undoState = null, toastTimer;

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || localStorage.getItem(OLD_KEY) || "[]");
    return Array.isArray(raw) ? raw.filter((t) => t && typeof t.text === "string").map((t, i) => ({
      id: String(t.id ?? Date.now() + i), text: t.text, done: !!t.done,
      priority: ["low", "medium", "high"].includes(t.priority) ? t.priority : "medium",
      category: t.category || "Personal", dueDate: t.dueDate || "", createdAt: t.createdAt || 0 })) : [];
  } catch { return []; }
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(tasks)); } catch { el.foot.textContent = "Storage unavailable."; } };
const todayKey = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };

function dueLabel(t) {
  if (!t.dueDate) return null;
  const today = todayKey(), diff = Math.round((new Date(t.dueDate) - new Date(today)) / 864e5);
  if (t.done) return { text: t.dueDate, cls: "" };
  if (diff < 0) return { text: `Overdue ${-diff}d`, cls: "late" };
  if (diff === 0) return { text: "Due today", cls: "soon" };
  if (diff === 1) return { text: "Due tomorrow", cls: "soon" };
  return { text: new Date(t.dueDate + "T00:00").toLocaleDateString(undefined, { month: "short", day: "numeric" }), cls: "" };
}

function visible() {
  const rank = { high: 0, medium: 1, low: 2 };
  const out = tasks.filter((t) => (filter === "all" || (filter === "active") !== t.done) &&
    (catFilter === "All" || t.category === catFilter) && t.text.toLowerCase().includes(query));
  const s = el.sort.value;
  if (s === "priority") out.sort((a, b) => rank[a.priority] - rank[b.priority]);
  else if (s === "due") out.sort((a, b) => (a.dueDate || "9").localeCompare(b.dueDate || "9"));
  else if (s === "newest") out.sort((a, b) => b.createdAt - a.createdAt);
  return out;
}

let editing = null;
function render() {
  const today = todayKey(), done = tasks.filter((t) => t.done).length, active = tasks.length - done;
  const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  el.list.replaceChildren();
  const rows = visible();
  rows.forEach((t) => {
    const li = document.createElement("li");
    li.className = `item ${t.priority}${t.done ? " done" : ""}`;
    li.dataset.id = t.id;
    li.draggable = el.sort.value === "manual" && editing !== t.id;
    const due = dueLabel(t);
    li.innerHTML = `<span class="grip" aria-hidden="true">⋮⋮</span>
      <button class="check" data-a="toggle" aria-label="Toggle complete">${t.done ? "✓" : ""}</button>
      <div class="body">${editing === t.id ? '<input class="edit" maxlength="120">' : '<span class="t"></span>'}
        <div class="meta"><span class="tag c"></span><span class="tag">${t.priority}</span>${due ? `<span class="tag ${due.cls}">${due.text}</span>` : ""}</div></div>
      <div class="btns">${editing === t.id ? '<button data-a="save">Save</button>' : '<button data-a="edit">Edit</button>'}<button class="del" data-a="del">Delete</button></div>`;
    li.querySelector(".c").textContent = t.category;
    if (editing === t.id) {
      const inp = li.querySelector(".edit"); inp.value = t.text;
      setTimeout(() => { inp.focus(); inp.select(); });
      inp.onkeydown = (e) => { if (e.key === "Enter") saveEdit(t.id, inp.value); if (e.key === "Escape") { editing = null; render(); } };
    } else li.querySelector(".t").textContent = t.text;
    el.list.append(li);
  });
  $("s-total").textContent = tasks.length; $("s-active").textContent = active;
  $("s-today").textContent = tasks.filter((t) => !t.done && t.dueDate === today).length;
  $("s-over").textContent = tasks.filter((t) => !t.done && t.dueDate && t.dueDate < today).length;
  $("pct").textContent = pct + "%"; $("arc").style.strokeDashoffset = 327 - (327 * pct) / 100;
  $("ring").setAttribute("aria-valuenow", pct);
  el.foot.textContent = tasks.length ? `${done} of ${tasks.length} completed` : "Tip: drag tasks to reorder them.";
  el.clear.disabled = !done;
  const cats = ["All", ...new Set(tasks.map((t) => t.category))];
  el.chips.replaceChildren(...cats.map((c) => { const b = document.createElement("button"); b.type = "button";
    b.className = "chip" + (c === catFilter ? " on" : ""); b.textContent = c; b.onclick = () => { catFilter = c; render(); }; return b; }));
  el.empty.hidden = rows.length > 0;
  if (!rows.length) {
    const [a, b] = query ? ["No matches", "Try a different search."] : !tasks.length ? ["Your list is clear", "Add your first task above."]
      : filter === "completed" ? ["Nothing done yet", "Finished tasks will show here."] : ["All caught up", "No tasks match this view."];
    $("e-title").textContent = a; $("e-msg").textContent = b;
  }
}

function saveEdit(id, v) { v = v.trim(); if (!v) return; tasks = tasks.map((t) => t.id === id ? { ...t, text: v } : t); editing = null; save(); render(); }

function showToast(msg, snapshot) {
  undoState = snapshot || null; $("undo").hidden = !snapshot; $("toast-msg").textContent = msg; el.toast.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => (el.toast.hidden = true), 5000);
}
$("undo").onclick = () => { if (undoState) { tasks = undoState; undoState = null; el.toast.hidden = true; save(); render(); } };

el.form.onsubmit = (e) => {
  e.preventDefault();
  const text = el.text.value.trim();
  if (!text) return el.text.focus();
  tasks.unshift({ id: crypto.randomUUID ? crypto.randomUUID() : Date.now() + "" + Math.random(), text, done: false,
    priority: el.pri.value, category: el.cat.value, dueDate: el.due.value, createdAt: Date.now() });
  el.text.value = ""; el.due.value = ""; el.pri.value = "medium"; filter = "all"; query = ""; el.search.value = "";
  syncFilters(); save(); render(); el.text.focus();
};

el.list.onclick = (e) => {
  const b = e.target.closest("button[data-a]"); if (!b) return;
  const id = b.closest(".item").dataset.id, a = b.dataset.a, before = tasks.map((t) => ({ ...t }));
  if (a === "toggle") {
    tasks = tasks.map((t) => t.id === id ? { ...t, done: !t.done } : t);
    if (tasks.length && tasks.every((t) => t.done)) burst();
  } else if (a === "del") { tasks = tasks.filter((t) => t.id !== id); showToast("Task deleted", before); }
  else if (a === "edit") editing = id;
  else if (a === "save") return saveEdit(id, b.closest(".item").querySelector(".edit").value);
  save(); render();
};

// Drag & drop reorder (Manual order)
el.list.ondragstart = (e) => { const li = e.target.closest(".item"); if (!li) return; dragId = li.dataset.id; li.classList.add("dragging"); e.dataTransfer.effectAllowed = "move"; };
el.list.ondragend = () => { dragId = null; render(); };
el.list.ondragover = (e) => { e.preventDefault(); document.querySelectorAll(".over").forEach((n) => n.classList.remove("over")); e.target.closest(".item")?.classList.add("over"); };
el.list.ondrop = (e) => {
  e.preventDefault(); const target = e.target.closest(".item"); if (!target || !dragId || target.dataset.id === dragId) return;
  const from = tasks.findIndex((t) => t.id === dragId), [moved] = tasks.splice(from, 1);
  tasks.splice(tasks.findIndex((t) => t.id === target.dataset.id), 0, moved); save(); render();
};

function syncFilters() { document.querySelectorAll("#filters button").forEach((b) => b.classList.toggle("active", b.dataset.f === filter)); }
$("filters").onclick = (e) => { const b = e.target.closest("button"); if (b) { filter = b.dataset.f; syncFilters(); render(); } };
el.search.oninput = () => { query = el.search.value.trim().toLowerCase(); render(); };
el.sort.onchange = render;
el.clear.onclick = () => { const before = tasks.map((t) => ({ ...t })); tasks = tasks.filter((t) => !t.done); save(); render(); showToast("Completed tasks cleared", before); };

// Export / Import
$("export").onclick = () => { const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(tasks, null, 2)], { type: "application/json" }));
  a.download = `taskflow-backup-${todayKey()}.json`; a.click(); URL.revokeObjectURL(a.href); };
$("import").onchange = async (e) => {
  try { const data = JSON.parse(await e.target.files[0].text()); if (!Array.isArray(data)) throw 0;
    localStorage.setItem(KEY, JSON.stringify(data)); tasks = load(); save(); render(); el.foot.textContent = "Backup imported."; }
  catch { el.foot.textContent = "Invalid backup file."; }
  e.target.value = "";
};

// Theme (follows system by default)
function applyTheme(t) { document.documentElement.dataset.theme = t; $("theme").textContent = t === "dark" ? "☀" : "☾"; try { localStorage.setItem(THEME, t); } catch {} }
$("theme").onclick = () => applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
applyTheme((() => { try { return localStorage.getItem(THEME); } catch { return null; } })() || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));

function applyAccent(accent) {
  const allowed = ["violet", "cyan", "rose"];
  const selected = allowed.includes(accent) ? accent : "violet";
  document.documentElement.dataset.accent = selected;
  document.querySelectorAll(".swatch").forEach((button) => {
    const active = button.dataset.accent === selected;
    button.classList.toggle("selected", active);
    button.setAttribute("aria-pressed", String(active));
  });
  try { localStorage.setItem(ACCENT, selected); } catch {}
}
document.querySelector(".palette").onclick = (e) => {
  const button = e.target.closest(".swatch");
  if (button) applyAccent(button.dataset.accent);
};
applyAccent((() => { try { return localStorage.getItem(ACCENT); } catch { return null; } })());

function loadFocusMinutes() {
  try {
    const saved = Number(localStorage.getItem(FOCUS) || 25);
    return Number.isInteger(saved) && saved >= 1 && saved <= 180 ? saved : 25;
  } catch { return 25; }
}
let focusMinutes = loadFocusMinutes(), focusLength = focusMinutes * 60;
let focusRemaining = focusLength, focusInterval = null;
function renderFocusTimer() {
  $("timer").textContent = `${String(Math.floor(focusRemaining / 60)).padStart(2, "0")}:${String(focusRemaining % 60).padStart(2, "0")}`;
  $("timer-progress").style.transform = `scaleX(${focusRemaining / focusLength})`;
  $("timer-toggle").textContent = focusInterval ? "Pause sprint" : focusRemaining === 0 ? "Start again" : "Start focus";
  $("focus-duration").textContent = `${focusMinutes} MIN`;
}
function stopFocusTimer() {
  clearInterval(focusInterval);
  focusInterval = null;
}
$("timer-edit").onclick = () => {
  $("focus-minutes").value = focusMinutes;
  $("timer-editor").hidden = false;
  $("timer-edit").setAttribute("aria-expanded", "true");
  $("focus-minutes").focus();
};
$("timer-cancel").onclick = () => {
  $("timer-editor").hidden = true;
  $("timer-edit").setAttribute("aria-expanded", "false");
};
$("timer-editor").onsubmit = (e) => {
  e.preventDefault();
  const input = $("focus-minutes"), minutes = Number(input.value);
  if (!input.reportValidity() || !Number.isInteger(minutes) || minutes < 1 || minutes > 180) return;
  focusMinutes = minutes;
  focusLength = focusMinutes * 60;
  focusRemaining = focusLength;
  stopFocusTimer();
  $("timer-editor").hidden = true;
  $("timer-edit").setAttribute("aria-expanded", "false");
  try { localStorage.setItem(FOCUS, String(focusMinutes)); }
  catch { showToast("Sprint updated for this visit; browser storage is unavailable."); }
  renderFocusTimer();
};
$("timer-toggle").onclick = () => {
  if (focusInterval) {
    stopFocusTimer();
  } else {
    if (focusRemaining === 0) focusRemaining = focusLength;
    focusInterval = setInterval(() => {
      focusRemaining = Math.max(0, focusRemaining - 1);
      renderFocusTimer();
      if (focusRemaining === 0) {
        stopFocusTimer();
        renderFocusTimer();
        showToast("Focus sprint complete. Take a short break.");
      }
    }, 1000);
  }
  renderFocusTimer();
};
$("timer-reset").onclick = () => {
  stopFocusTimer();
  focusRemaining = focusLength;
  renderFocusTimer();
};
renderFocusTimer();

document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); el.search.focus(); }
  if (e.key === "/" && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); el.text.focus(); }
});

// Confetti
function burst() {
  const c = $("confetti"), x = c.getContext("2d"); c.width = innerWidth; c.height = innerHeight;
  const colors = ["#6a4cf5", "#9b6bff", "#ff9a8b", "#16a37a", "#e59a1c"];
  const ps = Array.from({ length: 120 }, () => ({ x: innerWidth / 2, y: innerHeight / 3, vx: (Math.random() - .5) * 14, vy: Math.random() * -12 - 2,
    s: Math.random() * 7 + 3, c: colors[Math.floor(Math.random() * 5)], r: Math.random() * 6 }));
  let f = 0;
  (function tick() { x.clearRect(0, 0, c.width, c.height);
    ps.forEach((p) => { p.vy += .3; p.x += p.vx; p.y += p.vy; p.r += .2; x.fillStyle = p.c; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillRect(0, 0, p.s, p.s * .6); x.restore(); });
    if (++f < 110) requestAnimationFrame(tick); else x.clearRect(0, 0, c.width, c.height); })();
}

const h = new Date().getHours();
$("greeting").textContent = (h < 12 ? "Good morning." : h < 18 ? "Good afternoon." : "Good evening.") + " Make it count.";
$("today").textContent = new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
$("quote").textContent = QUOTES[new Date().getDate() % QUOTES.length];
render();
