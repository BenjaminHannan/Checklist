const itemsList = document.getElementById("items");
const itemTemplate = document.getElementById("item-template");
const form = document.getElementById("item-form");
const input = document.getElementById("item-input");
const filterButtons = document.querySelectorAll(".filter-btn");

let items = [];
let activeFilter = "all";

const fetchItems = async () => {
  const response = await fetch("/api/items");
  items = await response.json();
  renderItems();
};

const createItem = async (text) => {
  const response = await fetch("/api/items", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
  if (!response.ok) {
    return;
  }
  const newItem = await response.json();
  items.unshift(newItem);
  renderItems();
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
};

const deleteItem = async (id) => {
  const response = await fetch(`/api/items/${id}`, { method: "DELETE" });
  if (!response.ok) {
    return;
  }
  items = items.filter((item) => item.id !== id);
  renderItems();
};

const renderItems = () => {
  itemsList.innerHTML = "";
  const filtered = items.filter((item) => {
    if (activeFilter === "active") {
      return !item.completed;
    }
    if (activeFilter === "completed") {
      return item.completed;
    }
    return true;
  });

  if (filtered.length === 0) {
    const empty = document.createElement("li");
    empty.className = "item";
    empty.textContent = "No items yet. Add one above!";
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

    listItem.dataset.id = item.id;
    text.textContent = item.text;
    toggle.checked = item.completed;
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
  createItem(text);
  input.value = "";
});

fetchItems();
