# Checklist App

A simple checklist app with a lightweight API and a clean web UI. Host it on a server you can reach from both school and home to keep your list in one place.

## Features
- Add, edit, complete, and delete checklist items.
- Organize tasks by class and filter by class.
- Click a calendar day to view what is due that day.
- File-based storage for persistence.

## Getting started

```bash
npm start
```

Open `http://localhost:3000` in your browser.

## Access from school + home
If you host the app on your own computer, your computer must stay on and reachable from the internet. You have two common options:
- **Use a public hosting provider** (recommended): deploy to a platform like Render, Fly.io, or a small cloud VM and use the public URL from school or home.
- **Expose your home computer**: set up port forwarding on your router and use your public IP or a dynamic DNS name. You will also need to allow inbound traffic on the `PORT` you choose. This can be more complex and may be blocked by school networks.

Once the app is reachable at a public URL, visit that URL from either computer and you will see the same checklist.

## How it saves your checklist
The server stores items in a local JSON data file (`data.json` by default). As long as the server keeps that file, your checklist is preserved even when you close your browser or restart your computer.

## Configuration
- `PORT`: Port for the web server (default: `3000`).
- `DATA_PATH`: Path to the JSON data file (default: `./data.json`).
