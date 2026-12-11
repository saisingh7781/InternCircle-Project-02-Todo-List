const STORAGE_KEY = "taskflow_tasks_v1";
const THEME_KEY = "taskflow_theme";

const taskForm = document.getElementById("task-form");
const taskInput = document.getElementById("task-input");
const priorityInput = document.getElementById("priority-input");
const dueInput = document.getElementById("due-input");
const taskList = document.getElementById("task-list");
const emptyState = document.getElementById("empty-state");
const emptyTitle = document.getElementById("empty-title");
const emptyMessage = document.getElementById("empty-message");
const totalCount = document.getElementById("total-count");
const dueCount = document.getElementById("due-count");
const remainingCount = document.getElementById("remaining-count");
const progressLabel = document.getElementById("progress-label");
const progressBar = document.getElementById("progress-bar");
const progressFill = document.getElementById("progress-fill");
const footerSummary = document.getElementById("footer-summary");
const clearCompletedButton = document.getElementById("clear-completed");
const filterButtons = document.querySelectorAll(".filter-button");
const searchInput = document.getElementById("task-search");
const sortSelect = document.getElementById("sort-select");
const themeToggle = document.getElementById("theme-toggle");
const themeIcon = document.getElementById("theme-icon");
const todayLabel = document.getElementById("today-label");

let tasks = loadTasks();
let currentFilter = "all";
let searchQuery = "";
let editingId = null;

function loadTasks() {
  try {
    const savedTasks = localStorage.getItem(STORAGE_KEY);
    if (!savedTasks) return [];

    const parsedTasks = JSON.parse(savedTasks);
    if (!Array.isArray(parsedTasks)) return [];

    return parsedTasks
      .filter((task) => task &&
        (typeof task.id === "string" || typeof task.id === "number") &&
        typeof task.text === "string" &&
        typeof task.done === "boolean")
      .map((task) => ({
        ...task,
        priority: ["low", "medium", "high"].includes(task.priority) ? task.priority : "medium",
        dueDate: typeof task.dueDate === "string" ? task.dueDate : "",
        createdAt: typeof task.createdAt === "number" ? task.createdAt : 0
      }));
  } catch (error) {
    console.warn("Could not load saved tasks:", error);
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    console.error("Could not save tasks:", error);
    footerSummary.textContent = "Storage is unavailable in this browser.";
  }
}

function getTodayKey() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function getVisibleTasks() {
  let visible = tasks.filter((task) => {
    if (currentFilter === "active" && task.done) return false;
    if (currentFilter === "completed" && !task.done) return false;
    if (searchQuery && !task.text.toLowerCase().includes(searchQuery)) return false;
    return true;
  });

  const priorityRank = { high: 0, medium: 1, low: 2 };
  visible = [...visible].sort((a, b) => {
    if (sortSelect.value === "priority") {
      return priorityRank[a.priority] - priorityRank[b.priority];
    }
    if (sortSelect.value === "due") {
      if (!a.dueDate && !b.dueDate) return b.createdAt - a.createdAt;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    }
    return b.createdAt - a.createdAt;
  });

  return visible;
}

function formatDueDate(dueDate) {
  if (!dueDate) return "";
  const date = new Date(`${dueDate}T00:00:00`);
  const today = getTodayKey();
  if (dueDate === today) return "Due today";

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowKey = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, "0")}-${String(tomorrow.getDate()).padStart(2, "0")}`;
  if (dueDate === tomorrowKey) return "Due tomorrow";

  if (dueDate < today) return "Overdue";
  return `Due ${date.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`;
}

function renderTasks() {
  taskList.replaceChildren();

  const visibleTasks = getVisibleTasks();
  const completedCount = tasks.filter((task) => task.done).length;
  const activeCount = tasks.length - completedCount;
  const today = getTodayKey();
  const dueTodayCount = tasks.filter((task) => !task.done && task.dueDate === today).length;
  const percentage = tasks.length === 0 ? 0 : Math.round((completedCount / tasks.length) * 100);

  visibleTasks.forEach((task) => {
    const item = document.createElement("li");
    item.className = `task-item${task.done ? " completed" : ""}${task.priority === "high" ? " high-priority" : ""}`;
    item.dataset.id = String(task.id);

    const toggleButton = document.createElement("button");
    toggleButton.type = "button";
    toggleButton.className = "task-check";
    toggleButton.dataset.action = "toggle";
    toggleButton.setAttribute("aria-label", task.done ? "Mark task active" : "Mark task complete");
    toggleButton.setAttribute("aria-pressed", String(task.done));
    toggleButton.textContent = task.done ? "✓" : "";

    const content = document.createElement("div");
    content.className = "task-content";

    if (editingId === String(task.id)) {
      const editInput = document.createElement("input");
      editInput.className = "edit-input";
      editInput.value = task.text;
      editInput.maxLength = 120;
      editInput.setAttribute("aria-label", "Edit task");
      content.append(editInput);
      requestAnimationFrame(() => {
        editInput.focus();
        editInput.select();
      });

      editInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter") saveInlineEdit(task.id, editInput.value);
        if (event.key === "Escape") {
          editingId = null;
          renderTasks();
        }
      });
    } else {
      const taskText = document.createElement("span");
      taskText.className = "task-text";
      taskText.textContent = task.text;
      content.append(taskText);
    }

    const taskMeta = document.createElement("div");
    taskMeta.className = "task-meta";

    const priority = document.createElement("span");
    priority.className = `priority-badge ${task.priority}`;
    priority.textContent = `${task.priority} priority`;
    taskMeta.append(priority);

    if (task.dueDate) {
      const due = document.createElement("span");
      const isOverdue = task.dueDate < today && !task.done;
      due.className = `due-badge${isOverdue ? " overdue" : ""}`;
      due.textContent = formatDueDate(task.dueDate);
      taskMeta.append(due);
    }

    content.append(taskMeta);

    const actions = document.createElement("div");
    actions.className = "task-actions";

    if (editingId === String(task.id)) {
      const saveButton = document.createElement("button");
      saveButton.type = "button";
      saveButton.className = "edit-button";
      saveButton.dataset.action = "save-edit";
      saveButton.textContent = "Save";
      actions.append(saveButton);
    } else {
      const editButton = document.createElement("button");
      editButton.type = "button";
      editButton.className = "edit-button";
      editButton.dataset.action = "edit";
      editButton.textContent = "Edit";
      editButton.setAttribute("aria-label", `Edit ${task.text}`);
      actions.append(editButton);
    }

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-button";
    deleteButton.dataset.action = "delete";
    deleteButton.textContent = "Delete";
    deleteButton.setAttribute("aria-label", `Delete ${task.text}`);
    actions.append(deleteButton);

    item.append(toggleButton, content, actions);
    taskList.append(item);
  });

  totalCount.textContent = tasks.length;
  dueCount.textContent = dueTodayCount;
  remainingCount.textContent = `${activeCount} ${activeCount === 1 ? "task" : "tasks"} left`;
  progressLabel.textContent = `${percentage}% complete`;
  progressFill.style.width = `${percentage}%`;
  progressBar.setAttribute("aria-valuenow", String(percentage));
  footerSummary.textContent = tasks.length === 0
    ? "Small steps. Great progress."
    : `${completedCount} of ${tasks.length} tasks completed`;
  clearCompletedButton.disabled = completedCount === 0;

  const shouldShowEmpty = visibleTasks.length === 0;
  emptyState.hidden = !shouldShowEmpty;

  if (shouldShowEmpty) {
    if (searchQuery) {
      emptyTitle.textContent = "No matching tasks";
      emptyMessage.textContent = "Try a different search term.";
    } else if (tasks.length === 0) {
      emptyTitle.textContent = "Your list is clear";
      emptyMessage.textContent = "Add a task above and make your day productive.";
    } else if (currentFilter === "active") {
      emptyTitle.textContent = "All caught up!";
      emptyMessage.textContent = "There are no active tasks right now.";
    } else if (currentFilter === "completed") {
      emptyTitle.textContent = "Nothing completed yet";
      emptyMessage.textContent = "Completed tasks will appear here.";
    }
  }
}

function saveInlineEdit(taskId, newText) {
  const text = newText.trim();
  if (!text) return;
  tasks = tasks.map((task) =>
    String(task.id) === String(taskId) ? { ...task, text } : task
  );
  editingId = null;
  saveTasks();
  renderTasks();
}

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const text = taskInput.value.trim();
  if (!text) {
    taskInput.focus();
    return;
  }

  tasks.unshift({
    id: (window.crypto && crypto.randomUUID)
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    text,
    done: false,
    priority: priorityInput.value,
    dueDate: dueInput.value,
    createdAt: Date.now()
  });

  taskInput.value = "";
  dueInput.value = "";
  priorityInput.value = "medium";
  currentFilter = "all";
  searchQuery = "";
  searchInput.value = "";
  updateFilterButtons();
  saveTasks();
  renderTasks();
  taskInput.focus();
});

taskList.addEventListener("click", (event) => {
  const actionButton = event.target.closest("button[data-action]");
  if (!actionButton) return;

  const taskItem = actionButton.closest(".task-item");
  if (!taskItem) return;

  const taskId = taskItem.dataset.id;
  const action = actionButton.dataset.action;

  if (action === "toggle") {
    tasks = tasks.map((task) =>
      String(task.id) === taskId ? { ...task, done: !task.done } : task
    );
  } else if (action === "delete") {
    tasks = tasks.filter((task) => String(task.id) !== taskId);
  } else if (action === "edit") {
    editingId = taskId;
  } else if (action === "save-edit") {
    const editInput = taskItem.querySelector(".edit-input");
    saveInlineEdit(taskId, editInput.value);
    return;
  } else {
    return;
  }

  saveTasks();
  renderTasks();
});

function updateFilterButtons() {
  filterButtons.forEach((button) => {
    const isActive = button.dataset.filter === currentFilter;
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    currentFilter = button.dataset.filter;
    updateFilterButtons();
    renderTasks();
  });
});

searchInput.addEventListener("input", () => {
  searchQuery = searchInput.value.trim().toLowerCase();
  renderTasks();
});

sortSelect.addEventListener("change", renderTasks);

clearCompletedButton.addEventListener("click", () => {
  tasks = tasks.filter((task) => !task.done);
  saveTasks();
  renderTasks();
});

function applyTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.dataset.theme = isDark ? "dark" : "light";
  themeIcon.textContent = isDark ? "☀" : "☾";
  themeToggle.setAttribute("aria-label", isDark ? "Switch to light theme" : "Switch to dark theme");
  localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
}

themeToggle.addEventListener("click", () => {
  applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
});

document.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    searchInput.focus();
  }
});

todayLabel.textContent = new Date().toLocaleDateString(undefined, {
  weekday: "long",
  month: "long",
  day: "numeric"
});

applyTheme(localStorage.getItem(THEME_KEY) || "light");
updateFilterButtons();
renderTasks();
