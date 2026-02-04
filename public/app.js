const itemsList = document.getElementById("items");
const itemTemplate = document.getElementById("item-template");
const form = document.getElementById("item-form");
const input = document.getElementById("item-input");
const classSelect = document.getElementById("class-select");
const classFilterSelect = document.getElementById("class-filter");
const dateInput = document.getElementById("date-input");
const filterButtons = document.querySelectorAll(".filter-btn");
const classForm = document.getElementById("class-form");
const classInput = document.getElementById("class-input");
const classList = document.getElementById("class-list");
const calendarGrid = document.getElementById("calendar-grid");
const calendarTitle = document.getElementById("calendar-title");
const selectedDateBadge = document.getElementById("selected-date");
const prevMonthBtn = document.getElementById("prev-month");
const nextMonthBtn = document.getElementById("next-month");

let items = [];
let classes = [];
let activeFilter = "all";
let selectedDate = new Date();
let activeClassId = "";
let visibleMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);

const formatDateInput = (date) => date.toISOString().split("T")[0];
const formatDisplayDate = (date) =>
  date.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });

const fetchClasses = async () => {
  const response = await fetch("/api/classes");
  classes = await response.json();
  renderClasses();
  renderClassOptions();
  renderFilterOptions();
};

const fetchItems = async () => {
  const response = await fetch("/api/items");
  items = await response.json();
  renderItems();
  renderCalendar();
};

const createClass = async (name) => {
  const response = await fetch("/api/classes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  if (!response.ok) {
    return;
  }
  const newClass = await response.json();
  classes.push(newClass);
  renderClasses();
  renderClassOptions();
  renderFilterOptions();
};

const deleteClass = async (id) => {
  const response = await fetch(`/api/classes/${id}`, { method: "DELETE" });
  if (!response.ok) {
    return;
  }
  classes = classes.filter((item) => item.id !== id);
  items = items.filter((item) => item.classId !== id);
  if (activeClassId === String(id)) {
    activeClassId = "";
  }
  renderClasses();
  renderClassOptions();
  renderFilterOptions();
  renderItems();
  renderCalendar();
};

const createItem = async ({ text, classId, dueDate }) => {
  const response = await fetch("/api/items", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, classId, dueDate }),
  });
  if (!response.ok) {
    return;
  }
  const newItem = await response.json();
  items.push(newItem);
  renderItems();
  renderCalendar();
};

const updateItem = async (id, updates) => {
  const response = await fetch(`/api/items/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updates),
  });
  if (!response.ok) {
    return;
  }
  const updated = await response.json();
  items = items.map((item) => (item.id === id ? updated : item));
  renderItems();
  renderCalendar();
};

const deleteItem = async (id) => {
  const response = await fetch(`/api/items/${id}`, { method: "DELETE" });
  if (!response.ok) {
    return;
  }
  items = items.filter((item) => item.id !== id);
  renderItems();
  renderCalendar();
};

const getClassName = (classId) => {
  const match = classes.find((item) => item.id === classId);
  return match ? match.name : "No class";
};

const filteredItems = () =>
  items.filter((item) => {
    const matchesStatus =
      activeFilter === "all" ||
      (activeFilter === "active" && !item.completed) ||
      (activeFilter === "completed" && item.completed);
    const matchesClass = activeClassId ? String(item.classId) === activeClassId : true;
    const itemDate = item.dueDate ? new Date(item.dueDate) : null;
    const matchesDate = itemDate
      ? formatDateInput(itemDate) === formatDateInput(selectedDate)
      : formatDateInput(selectedDate) === formatDateInput(new Date());
    return matchesStatus && matchesClass && matchesDate;
  });

const renderItems = () => {
  itemsList.innerHTML = "";
  selectedDateBadge.textContent = formatDisplayDate(selectedDate);
  const filtered = filteredItems();

  if (filtered.length === 0) {
    const empty = document.createElement("li");
    empty.className = "item";
    empty.textContent = "No items for this day. Add one above!";
    itemsList.appendChild(empty);
    return;
  }

  filtered.forEach((item) => {
    const node = itemTemplate.content.cloneNode(true);
    const listItem = node.querySelector(".item");
    const text = node.querySelector(".item-text");
    const toggle = node.querySelector(".item-toggle");
    const editBtn = node.querySelector(".edit-btn");
    const deleteBtn = node.querySelector(".delete-btn");
    const classLabel = node.querySelector(".item-class");
    const dateLabel = node.querySelector(".item-date");

    listItem.dataset.id = item.id;
    text.textContent = item.text;
    toggle.checked = item.completed;
    classLabel.textContent = getClassName(item.classId);
    dateLabel.textContent = item.dueDate ? formatDisplayDate(new Date(item.dueDate)) : "No date";
    if (item.completed) {
      text.classList.add("is-complete");
    }

    toggle.addEventListener("change", () => {
      updateItem(item.id, { completed: toggle.checked });
    });

    editBtn.addEventListener("click", () => {
      const nextText = window.prompt("Update item", item.text);
      if (nextText && nextText.trim() && nextText.trim() !== item.text) {
        updateItem(item.id, { text: nextText.trim() });
      }
    });

    deleteBtn.addEventListener("click", () => {
      deleteItem(item.id);
    });

    itemsList.appendChild(node);
  });
};

const renderClasses = () => {
  classList.innerHTML = "";
  if (classes.length === 0) {
    const empty = document.createElement("li");
    empty.textContent = "No classes yet.";
    classList.appendChild(empty);
    return;
  }

  classes.forEach((item) => {
    const row = document.createElement("li");
    const name = document.createElement("span");
    const removeBtn = document.createElement("button");
    name.textContent = item.name;
    removeBtn.textContent = "Remove";
    removeBtn.addEventListener("click", () => deleteClass(item.id));
    row.append(name, removeBtn);
    classList.appendChild(row);
  });
};

const renderClassOptions = () => {
  classSelect.innerHTML = "<option value=\"\">No class</option>";
  classes.forEach((item) => {
    const option = document.createElement("option");
    option.value = item.id;
    option.textContent = item.name;
    classSelect.appendChild(option);
  });
};

const renderFilterOptions = () => {
  classFilterSelect.innerHTML = "<option value=\"\">All classes</option>";
  classes.forEach((item) => {
    const option = document.createElement("option");
    option.value = item.id;
    option.textContent = item.name;
    classFilterSelect.appendChild(option);
  });
  classFilterSelect.value = activeClassId;
};

const renderCalendar = () => {
  calendarGrid.innerHTML = "";
  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();
  const firstDay = new Date(year, month, 1);
  const startDay = new Date(firstDay);
  startDay.setDate(firstDay.getDate() - firstDay.getDay());
  calendarTitle.textContent = firstDay.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });

  const itemsByDate = items.reduce((acc, item) => {
    if (!item.dueDate) {
      return acc;
    }
    const key = item.dueDate;
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  for (let i = 0; i < 42; i += 1) {
    const day = new Date(startDay);
    day.setDate(startDay.getDate() + i);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "calendar-day";
    if (day.getMonth() !== month) {
      button.classList.add("is-other");
    }
    if (formatDateInput(day) === formatDateInput(selectedDate)) {
      button.classList.add("is-selected");
    }
    button.textContent = day.getDate();
    const key = formatDateInput(day);
    if (itemsByDate[key]) {
      const dot = document.createElement("span");
      dot.className = "dot";
      button.appendChild(dot);
    }
    button.addEventListener("click", () => {
      selectedDate = day;
      dateInput.value = formatDateInput(selectedDate);
      renderItems();
      renderCalendar();
    });
    calendarGrid.appendChild(button);
  }
};

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    filterButtons.forEach((btn) => btn.classList.remove("is-active"));
    button.classList.add("is-active");
    activeFilter = button.dataset.filter;
    renderItems();
  });
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) {
    return;
  }
  createItem({
    text,
    classId: classSelect.value || null,
    dueDate: dateInput.value || formatDateInput(selectedDate),
  });
  input.value = "";
});

classForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = classInput.value.trim();
  if (!name) {
    return;
  }
  createClass(name);
  classInput.value = "";
});

classFilterSelect.addEventListener("change", (event) => {
  activeClassId = event.target.value || "";
  renderItems();
});

dateInput.addEventListener("change", (event) => {
  selectedDate = new Date(event.target.value);
  renderItems();
  renderCalendar();
});

prevMonthBtn.addEventListener("click", () => {
  visibleMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1, 1);
  renderCalendar();
});

nextMonthBtn.addEventListener("click", () => {
  visibleMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 1);
  renderCalendar();
});

dateInput.value = formatDateInput(selectedDate);
fetchClasses();
fetchItems();
