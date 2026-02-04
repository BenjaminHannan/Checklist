const path = require("path");
const express = require("express");
const Database = require("better-sqlite3");

const app = express();
const PORT = process.env.PORT || 3000;
const DB_PATH = process.env.DB_PATH || path.join(__dirname, "data.db");

const db = new Database(DB_PATH);

db.exec(`
  CREATE TABLE IF NOT EXISTS checklist_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    text TEXT NOT NULL,
    completed INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )
`);

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/items", (req, res) => {
  const items = db
    .prepare("SELECT id, text, completed, created_at FROM checklist_items ORDER BY id DESC")
    .all()
    .map((item) => ({
      ...item,
      completed: Boolean(item.completed),
    }));
  res.json(items);
});

app.post("/api/items", (req, res) => {
  const { text } = req.body;
  if (!text || !text.trim()) {
    return res.status(400).json({ error: "Item text is required." });
  }
  const result = db
    .prepare("INSERT INTO checklist_items (text) VALUES (?)")
    .run(text.trim());
  const item = db
    .prepare("SELECT id, text, completed, created_at FROM checklist_items WHERE id = ?")
    .get(result.lastInsertRowid);
  res.status(201).json({ ...item, completed: Boolean(item.completed) });
});

app.patch("/api/items/:id", (req, res) => {
  const { id } = req.params;
  const { text, completed } = req.body;
  const current = db
    .prepare("SELECT id, text, completed, created_at FROM checklist_items WHERE id = ?")
    .get(id);
  if (!current) {
    return res.status(404).json({ error: "Item not found." });
  }
  const nextText = typeof text === "string" && text.trim() ? text.trim() : current.text;
  const nextCompleted = typeof completed === "boolean" ? (completed ? 1 : 0) : current.completed;
  db.prepare("UPDATE checklist_items SET text = ?, completed = ? WHERE id = ?").run(
    nextText,
    nextCompleted,
    id
  );
  const updated = db
    .prepare("SELECT id, text, completed, created_at FROM checklist_items WHERE id = ?")
    .get(id);
  res.json({ ...updated, completed: Boolean(updated.completed) });
});

app.delete("/api/items/:id", (req, res) => {
  const { id } = req.params;
  const result = db.prepare("DELETE FROM checklist_items WHERE id = ?").run(id);
  if (result.changes === 0) {
    return res.status(404).json({ error: "Item not found." });
  }
  res.status(204).send();
});

app.listen(PORT, () => {
  console.log(`Checklist app running on http://localhost:${PORT}`);
});
