const STORAGE_KEY = 'agile-board-tasks';
const columns = {
  todo: document.getElementById('todo-column'),
  doing: document.getElementById('doing-column'),
  done: document.getElementById('done-column'),
};
const taskForm = document.getElementById('task-form');
const taskTitleInput = document.getElementById('task-title');
const taskColumnSelect = document.getElementById('task-column');

let tasks = [];
let activeTimerId = null;

function loadTasks() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    tasks = [];
    return;
  }

  try {
    tasks = JSON.parse(raw);
  } catch (error) {
    console.error('localStorage 資料格式錯誤:', error);
    tasks = [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function createTaskCard(task) {
  const card = document.createElement('div');
  card.className = 'task-card';
  card.draggable = true;
  card.dataset.id = task.id;
  card.innerHTML = `
    <h3>${task.title}</h3>
    <div class="timer-row">
      <span class="time-label">${formatTime(task.elapsed)}</span>
      ${task.status === 'doing' ? `<button class="timer-toggle">${task.isRunning ? '停止計時' : '開始計時'}</button>` : ''}
    </div>
  `;

  card.addEventListener('dragstart', onCardDragStart);

  if (task.status === 'doing') {
    const toggle = card.querySelector('.timer-toggle');
    toggle.addEventListener('click', () => toggleTimer(task.id));
  }

  return card;
}

function renderTasks() {
  Object.values(columns).forEach(column => column.innerHTML = '');
  tasks.forEach(task => {
    const card = createTaskCard(task);
    columns[task.status].appendChild(card);
  });
}

function formatTime(seconds) {
  const hh = String(Math.floor(seconds / 3600)).padStart(2, '0');
  const mm = String(Math.floor((seconds % 3600) / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

function addTask(title, status) {
  const newTask = {
    id: Date.now().toString(),
    title,
    status,
    elapsed: 0,
    isRunning: false,
    startedAt: null,
  };

  tasks.push(newTask);
  saveTasks();
  renderTasks();
}

function toggleTimer(taskId) {
  const task = tasks.find(item => item.id === taskId);
  if (!task || task.status !== 'doing') return;

  if (task.isRunning) {
    stopTimer(task);
  } else {
    startTimer(task);
  }
}

function startTimer(task) {
  tasks.forEach(item => {
    if (item.id !== task.id) {
      item.isRunning = false;
      item.startedAt = null;
    }
  });

  task.isRunning = true;
  task.startedAt = Date.now();
  saveTasks();
  renderTasks();
  startInterval();
}

function stopTimer(task) {
  if (!task.isRunning || !task.startedAt) return;

  const delta = Math.floor((Date.now() - task.startedAt) / 1000);
  task.elapsed += delta;
  task.isRunning = false;
  task.startedAt = null;
  saveTasks();
  renderTasks();
}

function startInterval() {
  if (activeTimerId !== null) return;

  activeTimerId = setInterval(() => {
    const runningTask = tasks.find(item => item.isRunning && item.startedAt);
    if (!runningTask) {
      clearInterval(activeTimerId);
      activeTimerId = null;
      return;
    }

    const delta = Math.floor((Date.now() - runningTask.startedAt) / 1000);
    const card = document.querySelector(`.task-card[data-id="${runningTask.id}"] .time-label`);
    if (card) {
      card.textContent = formatTime(runningTask.elapsed + delta);
    }
  }, 1000);
}

function onCardDragStart(event) {
  event.dataTransfer.setData('text/plain', event.currentTarget.dataset.id);
  event.dataTransfer.effectAllowed = 'move';
}

function onColumnDragOver(event) {
  event.preventDefault();
  event.dataTransfer.dropEffect = 'move';
}

function onColumnDrop(event) {
  event.preventDefault();
  const taskId = event.dataTransfer.getData('text/plain');
  const column = event.currentTarget.dataset.status;
  const task = tasks.find(item => item.id === taskId);
  if (!task || !column) return;

  if (task.status !== column) {
    if (task.isRunning) {
      task.isRunning = false;
      task.startedAt = null;
    }

    task.status = column;
    saveTasks();
    renderTasks();
  }
}

function attachColumnDragEvents() {
  Object.values(columns).forEach(column => {
    column.addEventListener('dragover', onColumnDragOver);
    column.addEventListener('drop', onColumnDrop);
  });
}

function resumeRunningTimer() {
  const runningTask = tasks.find(item => item.isRunning && item.startedAt);
  if (!runningTask) return;
  startInterval();
}

taskForm.addEventListener('submit', event => {
  event.preventDefault();
  const title = taskTitleInput.value.trim();
  const status = taskColumnSelect.value;
  if (!title) return;
  addTask(title, status);
  taskTitleInput.value = '';
});

function initializeApp() {
  loadTasks();
  renderTasks();
  attachColumnDragEvents();
  resumeRunningTimer();
}

initializeApp();
