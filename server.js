const http = require("http");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");

const PORT = process.env.PORT || 3000;
const DATA_PATH = process.env.DATA_PATH || path.join(__dirname, "data.json");
const PUBLIC_DIR = path.join(__dirname, "public");

const MIME_TYPES = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
};

const ensureDataFile = () => {
  if (!fs.existsSync(DATA_PATH)) {
    const initial = { classes: [], items: [] };
    fs.writeFileSync(DATA_PATH, JSON.stringify(initial, null, 2));
  }
};

const loadData = () => {
  ensureDataFile();
  const raw = fs.readFileSync(DATA_PATH, "utf8");
  return JSON.parse(raw);
};

const saveData = (data) => {
  fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2));
};

const sendJson = (res, status, payload) => {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(payload));
};

const parseBody = (req) =>
  new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", () => {
      if (!body) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(body));
      } catch (error) {
        reject(error);
      }
    });
  });

const serveStatic = (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = url.pathname === "/" ? "/index.html" : url.pathname;
  const filePath = path.join(PUBLIC_DIR, pathname);

  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end();
    return true;
  }

  if (!fs.existsSync(filePath)) {
    return false;
  }

  const ext = path.extname(filePath);
  const contentType = MIME_TYPES[ext] || "application/octet-stream";
  res.writeHead(200, { "Content-Type": contentType });
  fs.createReadStream(filePath).pipe(res);
  return true;
};

const nextId = (collection) => {
  const max = collection.reduce((acc, item) => Math.max(acc, item.id), 0);
  return max + 1;
};

const server = http.createServer(async (req, res) => {
  if (req.url && req.url.startsWith("/api/")) {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const pathParts = url.pathname.split("/").filter(Boolean);
    const resource = pathParts[1];
    const id = pathParts[2] ? Number(pathParts[2]) : null;

    try {
      if (resource === "classes") {
        const data = loadData();
        if (req.method === "GET") {
          sendJson(res, 200, data.classes);
          return;
        }
        if (req.method === "POST") {
          const body = await parseBody(req);
          const name = typeof body.name === "string" ? body.name.trim() : "";
          if (!name) {
            sendJson(res, 400, { error: "Class name is required." });
            return;
          }
          const newClass = { id: nextId(data.classes), name };
          data.classes.push(newClass);
          saveData(data);
          sendJson(res, 201, newClass);
          return;
        }
        if (req.method === "PATCH" && id) {
          const body = await parseBody(req);
          const name = typeof body.name === "string" ? body.name.trim() : "";
          const target = data.classes.find((item) => item.id === id);
          if (!target) {
            sendJson(res, 404, { error: "Class not found." });
            return;
          }
          if (!name) {
            sendJson(res, 400, { error: "Class name is required." });
            return;
          }
          target.name = name;
          saveData(data);
          sendJson(res, 200, target);
          return;
        }
        if (req.method === "DELETE" && id) {
          const before = data.classes.length;
          data.classes = data.classes.filter((item) => item.id !== id);
          if (data.classes.length === before) {
            sendJson(res, 404, { error: "Class not found." });
            return;
          }
          data.items = data.items.filter((item) => item.classId !== id);
          saveData(data);
          res.writeHead(204);
          res.end();
          return;
        }
      }

      if (resource === "items") {
        const data = loadData();
        if (req.method === "GET") {
          sendJson(res, 200, data.items);
          return;
        }
        if (req.method === "POST") {
          const body = await parseBody(req);
          const text = typeof body.text === "string" ? body.text.trim() : "";
          const classId = Number(body.classId);
          const dueDate = typeof body.dueDate === "string" ? body.dueDate : "";
          if (!text) {
            sendJson(res, 400, { error: "Item text is required." });
            return;
          }
          const newItem = {
            id: nextId(data.items),
            text,
            completed: false,
            classId: Number.isFinite(classId) ? classId : null,
            dueDate: dueDate || null,
            createdAt: new Date().toISOString(),
          };
          data.items.push(newItem);
          saveData(data);
          sendJson(res, 201, newItem);
          return;
        }
        if (req.method === "PATCH" && id) {
          const body = await parseBody(req);
          const target = data.items.find((item) => item.id === id);
          if (!target) {
            sendJson(res, 404, { error: "Item not found." });
            return;
          }
          if (typeof body.text === "string" && body.text.trim()) {
            target.text = body.text.trim();
          }
          if (typeof body.completed === "boolean") {
            target.completed = body.completed;
          }
          if (Number.isFinite(Number(body.classId))) {
            target.classId = Number(body.classId);
          }
          if (typeof body.dueDate === "string") {
            target.dueDate = body.dueDate || null;
          }
          saveData(data);
          sendJson(res, 200, target);
          return;
        }
        if (req.method === "DELETE" && id) {
          const before = data.items.length;
          data.items = data.items.filter((item) => item.id !== id);
          if (data.items.length === before) {
            sendJson(res, 404, { error: "Item not found." });
            return;
          }
          saveData(data);
          res.writeHead(204);
          res.end();
          return;
        }
      }

      sendJson(res, 404, { error: "Not found." });
    } catch (error) {
      sendJson(res, 500, { error: "Server error." });
    }
    return;
  }

  if (serveStatic(req, res)) {
    return;
  }

  res.writeHead(404);
  res.end();
});

server.listen(PORT, () => {
  console.log(`Checklist app running on http://localhost:${PORT}`);
});
