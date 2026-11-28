# Tidy File Organizer

Tidy is an interactive file-organizer website with a calm, responsive interface.

## Features

- Drag and drop files or select a folder
- Automatic grouping into Images, Videos, Documents, Music, and Code
- Recent-file list with per-file removal
- Organization history and category settings
- Light and dark themes
- Responsive desktop and mobile layouts

## Run locally

From this folder, start a local web server:

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8000` in a browser.

## Organize a folder

1. Open the site in Chrome or Edge.
2. Click **Choose folder**.
3. Select a folder and approve browser access.
4. Review the detected files.
5. Click **Organize files**.

The browser creates category folders inside the selected directory and moves matching files into them. Existing filenames are preserved when possible; conflicting names receive a numeric suffix.

## Browser limitations

The page cannot access folders until the user explicitly chooses a folder or files. If the File System Access API is unavailable, use **Browse files instead** to preview and organize selected files without direct filesystem changes.

The existing `file_organizer.py` remains available as a standalone Python option for organizing `C:\Users\archa\Downloads`.
