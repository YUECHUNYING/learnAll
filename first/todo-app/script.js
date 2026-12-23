const input = document.querySelector("#taskInput");
const addButton = document.querySelector("#addBtn");
const list = document.querySelector("#taskList");

const STORAGE_KEY = "my-todo-tasks";

const summary = document.querySelector("#taskSummary");
const clearCompletedButton = document.querySelector("#clearCompletedBtn");


let tasks = loadTasks();

function loadTasks() {
  try {
    const savedTasks = localStorage.getItem(STORAGE_KEY);
    return savedTasks ? JSON.parse(savedTasks) : [];
  } catch (error) {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function render() {
  list.innerHTML = "";

  const total = tasks.length;
const completed = tasks.filter(function (task) {
  return task.done;
}).length;

summary.textContent = `共 ${total} 个任务，已完成 ${completed} 个`;
clearCompletedButton.disabled = completed === 0;


  tasks.forEach((task, index) => {
    const li = document.createElement("li");
    li.textContent = task.text;
    li.className = task.done ? "done" : "";

let clickTimer = null;

li.onclick = function () {
  if (clickTimer) {
    clearTimeout(clickTimer);
    clickTimer = null;
    return;
  }

  clickTimer = setTimeout(function () {
    tasks[index].done = !tasks[index].done;
    saveTasks();
    render();
    clickTimer = null;
  }, 200);
};

li.ondblclick = function () {
  clearTimeout(clickTimer);
  clickTimer = null;

  const newText = prompt("修改任务内容", task.text);

  if (newText === null) {
    return;
  }

  const trimmedText = newText.trim();

  if (trimmedText === "") {
    alert("任务内容不能为空");
    return;
  }

  tasks[index].text = trimmedText;
  saveTasks();
  render();
};


    const deleteButton = document.createElement("button");
    deleteButton.textContent = "删除";

    deleteButton.onclick = function (event) {
      event.stopPropagation();
      tasks.splice(index, 1);
      saveTasks();
      render();
    };
    deleteButton.ondblclick = function (event) {
  event.stopPropagation();
};


    li.appendChild(deleteButton);
    list.appendChild(li);
  });
}

function addTask() {
  const text = input.value.trim();

  if (text === "") {
    return;
  }

  tasks.push({
    text: text,
    done: false
  });

  saveTasks();
  input.value = "";
  render();
}

addButton.onclick = addTask;

clearCompletedButton.onclick = function () {
  tasks = tasks.filter(function (task) {
    return !task.done;
  });

  saveTasks();
  render();
};


input.addEventListener("keydown", function (event) {
  if (event.key === "Enter") {
    addTask();
  }
});

render();
