# Checklist App

A simple checklist app with a lightweight API and a clean web UI. Host it on a server you can reach from both school and home to keep your list in one place.

## Features
- Add, edit, complete, and delete checklist items.
- Filter items by all/active/completed.
- SQLite storage for persistence.

## Getting started

```bash
npm install
npm start
```

Open `http://localhost:3000` in your browser.

## Access from school + home
To use the same checklist everywhere, run this app on a server that is accessible from both locations (for example, a small cloud VM, a platform like Render/Fly.io, or a shared machine that stays online). Once deployed, visit the public URL from either computer and the same checklist will be available.

## Configuration
- `PORT`: Port for the web server (default: `3000`).
- `DB_PATH`: Path to the SQLite database file (default: `./data.db`).
