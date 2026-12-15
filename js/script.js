
// ==========================================
// TASKFLOW - TASK PLANNER
// JavaScript | DOM | Local Storage | CRUD
// ==========================================

// 1. DOM ELEMENTS

const taskForm = document.getElementById("task-form");
const taskInput = document.getElementById("task-input");
const taskList = document.getElementById("task-list");
const emptyState = document.getElementById("empty-state");
const formMessage = document.getElementById("form-message");

const filterButtons = document.querySelectorAll(".filter-btn");
const navItems = document.querySelectorAll(".nav-item");

// 2. APPLICATION STATE

const STORAGE_KEY = "taskflow_tasks";

let tasks = loadTasks();
let currentFilter = "all";

// 3. LOAD TASKS FROM LOCAL STORAGE

function loadTasks() {
    try {
        const savedTasks = JSON.parse(
            localStorage.getItem(STORAGE_KEY)
        );

        if (!Array.isArray(savedTasks)) {
            return [];
        }

        // Validate saved data before using it
        return savedTasks.filter(task =>
            task &&
            typeof task.id === "string" &&
            typeof task.text === "string" &&
            typeof task.completed === "boolean"
        );

    } catch (error) {
        console.error("Unable to load tasks:", error);
        return [];
    }
}

// 4. SAVE TASKS TO LOCAL STORAGE

function saveTasks() {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(tasks)
        );
    } catch (error) {
        console.error("Unable to save tasks:", error);
        showMessage("Unable to save tasks in browser storage.");
    }
}

// 5. INPUT VALIDATION AND SANITIZATION

function sanitizeText(value) {
    return value
        .normalize("NFC")
        .replace(/[\u0000-\u001F\u007F]/g, "")
        .trim();
}

function showMessage(message) {
    formMessage.textContent = message;

    if (message) {
        formMessage.style.color = "#ef5350";
    }
}

// 6. ADD NEW TASK

taskForm.addEventListener("submit", function (event) {

    event.preventDefault();

    const taskText = sanitizeText(taskInput.value);

    if (!taskText) {
        showMessage("Please enter a valid task.");
        taskInput.focus();
        return;
    }

    if (taskText.length > 150) {
        showMessage("Task cannot exceed 150 characters.");
        return;
    }

    const newTask = {
        id: crypto.randomUUID(),
        text: taskText,
        completed: false,
        createdAt: new Date().toISOString()
    };

    tasks.unshift(newTask);

    saveTasks();

    taskInput.value = "";
    showMessage("");

    renderTasks();
    taskInput.focus();
});

// 7. RENDER TASKS

function renderTasks() {

    taskList.innerHTML = "";

    const filteredTasks = tasks.filter(task => {

        if (currentFilter === "active") {
            return !task.completed;
        }

        if (currentFilter === "completed") {
            return task.completed;
        }

        return true;
    });

    emptyState.style.display =
        filteredTasks.length === 0 ? "block" : "none";

    filteredTasks.forEach(task => {

        const taskElement = document.createElement("article");

        taskElement.className = "task-item";

        if (task.completed) {
            taskElement.classList.add("completed");
        }

        taskElement.dataset.id = task.id;

        taskElement.innerHTML = `
            <input
                type="checkbox"
                class="task-checkbox"
                data-action="toggle"
                aria-label="Mark task as completed"
                ${task.completed ? "checked" : ""}
            >

            <span class="task-text"></span>

            <div class="task-actions">

                <button
                    type="button"
                    class="edit-btn"
                    data-action="edit"
                    aria-label="Edit task"
                    title="Edit"
                >✎</button>

                <button
                    type="button"
                    class="delete-btn"
                    data-action="delete"
                    aria-label="Delete task"
                    title="Delete"
                >✕</button>

            </div>
        `;

        // Safe text insertion: no HTML execution
        taskElement.querySelector(".task-text").textContent = task.text;

        taskList.appendChild(taskElement);
    });

    updateStatistics();
    updateFilterCounts();
}

// 8. EVENT DELEGATION

taskList.addEventListener("click", function (event) {

    const button = event.target.closest("button[data-action]");

    if (!button || !taskList.contains(button)) {
        return;
    }

    const taskElement = button.closest(".task-item");
    const taskId = taskElement.dataset.id;

    const action = button.dataset.action;

    if (action === "edit") {
        editTask(taskId);
    }

    if (action === "delete") {
        deleteTask(taskId);
    }
});

// 9. COMPLETE / UNCOMPLETE TASK

taskList.addEventListener("change", function (event) {

    if (!event.target.matches('[data-action="toggle"]')) {
        return;
    }

    const taskElement = event.target.closest(".task-item");
    const taskId = taskElement.dataset.id;

    const task = tasks.find(item => item.id === taskId);

    if (!task) return;

    task.completed = event.target.checked;

    saveTasks();
    renderTasks();
});

// 10. EDIT TASK INLINE

function editTask(taskId) {

    const task = tasks.find(item => item.id === taskId);

    if (!task) return;

    const taskElement = taskList.querySelector(
        `[data-id="${CSS.escape(taskId)}"]`
    );

    if (!taskElement) return;

    const taskText = taskElement.querySelector(".task-text");

    const editInput = document.createElement("input");

    editInput.type = "text";
    editInput.className = "edit-input";
    editInput.maxLength = 150;
    editInput.value = task.text;

    taskText.replaceWith(editInput);

    const actionContainer = taskElement.querySelector(".task-actions");

    const oldActions = actionContainer.innerHTML;

    actionContainer.innerHTML = `
        <button type="button" data-action="save">✓</button>
        <button type="button" data-action="cancel">✕</button>
    `;

    editInput.focus();
    editInput.select();

    function finishEdit(save) {

        if (save) {

            const updatedText = sanitizeText(editInput.value);

            if (!updatedText) {
                showMessage("Task cannot be empty.");
                editInput.focus();
                return;
            }

            task.text = updatedText;

            saveTasks();
        }

        actionContainer.innerHTML = oldActions;

        renderTasks();
        showMessage("");
    }

    actionContainer.querySelector('[data-action="save"]')
        .addEventListener("click", () => finishEdit(true));

    actionContainer.querySelector('[data-action="cancel"]')
        .addEventListener("click", () => finishEdit(false));

    editInput.addEventListener("keydown", function (event) {

        if (event.key === "Enter") {
            finishEdit(true);
        }

        if (event.key === "Escape") {
            finishEdit(false);
        }
    });
}

// 11. DELETE TASK

function deleteTask(taskId) {

    const confirmed = confirm(
        "Are you sure you want to delete this task?"
    );

    if (!confirmed) return;

    tasks = tasks.filter(task => task.id !== taskId);

    saveTasks();
    renderTasks();
}

// 12. FILTER TASKS

function setFilter(filter) {

    currentFilter = filter;

    filterButtons.forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.filter === filter
        );
    });

    navItems.forEach(item => {
        item.classList.toggle(
            "active",
            item.dataset.filter === filter
        );
    });

    renderTasks();
}

// Filter tab click

document.getElementById("filter-tabs")
    .addEventListener("click", function (event) {

        const button = event.target.closest("[data-filter]");

        if (!button) return;

        setFilter(button.dataset.filter);
    });

// Sidebar navigation click

document.querySelector(".sidebar-nav")
    .addEventListener("click", function (event) {

        const button = event.target.closest("[data-filter]");

        if (!button) return;

        setFilter(button.dataset.filter);
    });

// 13. UPDATE STATISTICS

function updateStatistics() {

    const total = tasks.length;

    const completed = tasks.filter(
        task => task.completed
    ).length;

    const active = total - completed;

    document.getElementById("total-tasks").textContent = total;
    document.getElementById("total-active").textContent = active;
    document.getElementById("total-completed").textContent = completed;

    document.getElementById("task-summary").textContent =
        `${total} ${total === 1 ? "task" : "tasks"}`;
}

// 14. UPDATE FILTER COUNTS

function updateFilterCounts() {

    const total = tasks.length;

    const completed = tasks.filter(
        task => task.completed
    ).length;

    const active = total - completed;

    document.getElementById("all-count").textContent = total;
    document.getElementById("active-count").textContent = active;
    document.getElementById("completed-count").textContent = completed;
}

// 15. CURRENT DATE

function displayCurrentDate() {

    const dateElement = document.getElementById("current-date");

    dateElement.textContent = new Date().toLocaleDateString(
        "en-IN",
        {
            weekday: "short",
            day: "numeric",
            month: "short",
            year: "numeric"
        }
    );
}

// 16. INITIALIZE APPLICATION

function init() {

    displayCurrentDate();

    renderTasks();

}

init();
