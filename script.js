const categories = {
  Images: { extensions: [".jpg", ".jpeg", ".png", ".gif", ".webp", ".svg"], color: "#f2a86f" },
  Videos: { extensions: [".mp4", ".mkv", ".mov", ".avi", ".webm"], color: "#76a1ba" },
  Documents: { extensions: [".pdf", ".docx", ".doc", ".txt", ".pptx", ".xlsx"], color: "#e3c66d" },
  Music: { extensions: [".mp3", ".wav", ".flac", ".m4a"], color: "#9a8bb1" },
  Code: { extensions: [".py", ".html", ".css", ".js", ".ts", ".json"], color: "#89a37f" }
};

const state = { files: [], directoryHandle: null, organizedHistory: [] };

const elements = {
  dropZone: document.querySelector("#dropZone"),
  fileInput: document.querySelector("#fileInput"),
  chooseFolder: document.querySelector("#chooseFolder"),
  chooseFiles: document.querySelector("#chooseFiles"),
  organizeButton: document.querySelector("#organizeButton"),
  clearButton: document.querySelector("#clearButton"),
  fileCount: document.querySelector("#fileCount"),
  fileCountLabel: document.querySelector("#fileCountLabel"),
  categoryList: document.querySelector("#categoryList"),
  fileList: document.querySelector("#fileList"),
  statusPill: document.querySelector("#statusPill"),
  storageCount: document.querySelector("#storageCount"),
  storageFill: document.querySelector("#storageFill"),
  toast: document.querySelector("#toast"),
  toastMessage: document.querySelector("#toastMessage")
};

function getCategory(fileName) {
  const dot = fileName.lastIndexOf(".");
  const extension = dot >= 0 ? fileName.slice(dot).toLowerCase() : "";
  for (const [name, config] of Object.entries(categories)) {
    if (config.extensions.includes(extension)) return name;
  }
  return "Other";
}

function formatBytes(bytes) {
  if (!bytes) return "0 MB";
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `${mb.toFixed(mb >= 10 ? 0 : 1)} MB` : `${(bytes / 1024).toFixed(0)} KB`;
}

function formatDateLabel() {
  const now = new Date();
  document.querySelector("#todayLabel").textContent = now.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" }).toUpperCase();
  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  document.querySelector("#pageTitle").textContent = `${greeting}, Archana`;
}

function addFiles(files) {
  const incoming = Array.from(files).filter(file => file instanceof File);
  incoming.forEach(file => {
    if (!state.files.some(existing => existing.name === file.name && existing.size === file.size)) {
      state.files.push(file);
    }
  });
  render();
}

function render() {
  const counts = {};
  let bytes = 0;
  state.files.forEach(file => {
    const category = getCategory(file.name);
    counts[category] = (counts[category] || 0) + 1;
    bytes += file.size || 0;
  });

  elements.fileCount.textContent = state.files.length;
  elements.fileCountLabel.textContent = state.files.length === 1 ? "file selected" : "files selected";
  elements.organizeButton.disabled = state.files.length === 0;
  elements.clearButton.disabled = state.files.length === 0;
  elements.statusPill.className = `status-pill${state.files.length ? " ready" : ""}`;
  elements.statusPill.innerHTML = `<span></span> ${state.files.length ? "Ready" : "Ready"}`;
  elements.storageCount.textContent = formatBytes(bytes);
  elements.storageFill.style.width = `${Math.min(100, bytes / (1024 * 1024 * 100) * 100)}%`;

  elements.categoryList.innerHTML = "";
  const visibleCategories = [...Object.keys(categories), "Other"].filter(name => counts[name]);
  if (!visibleCategories.length) {
    Object.keys(categories).slice(0, 5).forEach(name => {
      const row = document.createElement("div");
      row.className = "category-row empty";
      row.innerHTML = `<span class="category-dot" style="background:${categories[name].color}"></span><span>${name}</span><strong>0</strong>`;
      elements.categoryList.appendChild(row);
    });
  } else {
    visibleCategories.forEach(name => {
      const row = document.createElement("div");
      row.className = "category-row";
      const color = categories[name]?.color || "#adb1a7";
      row.innerHTML = `<span class="category-dot" style="background:${color}"></span><span>${name}</span><strong>${counts[name]}</strong>`;
      elements.categoryList.appendChild(row);
    });
  }

  if (!state.files.length) {
    elements.fileList.innerHTML = `<div class="empty-state"><span>No files yet</span><p>Add files or choose a folder to see them here.</p></div>`;
    return;
  }

  elements.fileList.innerHTML = "";
  state.files.slice(0, 8).forEach((file, index) => {
    const category = getCategory(file.name);
    const color = categories[category]?.color || "#adb1a7";
    const row = document.createElement("div");
    row.className = "file-row";
    row.innerHTML = `
      <div class="file-icon" style="background:${color}22;color:${color}">${escapeHtml(file.name.split(".").pop().slice(0, 3))}</div>
      <div class="file-info">
        <div class="file-name" title="${escapeHtml(file.name)}">${escapeHtml(file.name)}</div>
        <div class="file-meta">${category} · ${formatBytes(file.size)}</div>
      </div>
      <button class="file-remove" type="button" aria-label="Remove ${escapeHtml(file.name)}" data-index="${index}">×</button>`;
    elements.fileList.appendChild(row);
  });
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  }[character]));
}

async function chooseDirectory() {
  if ("showDirectoryPicker" in window) {
    try {
      state.directoryHandle = await window.showDirectoryPicker({ mode: "readwrite" });
      const files = [];
      for await (const entry of state.directoryHandle.values()) {
        if (entry.kind === "file") {
          const file = await entry.getFile();
          Object.defineProperty(file, "handle", { value: entry });
          files.push(file);
        }
      }
      state.files = [];
      addFiles(files);
      showToast(`${files.length} file${files.length === 1 ? "" : "s"} loaded`);
    } catch (error) {
      if (error.name !== "AbortError") showToast("Could not open that folder");
    }
  } else {
    elements.fileInput.setAttribute("webkitdirectory", "");
    elements.fileInput.click();
  }
}

async function organize() {
  if (!state.files.length) return;

  elements.organizeButton.disabled = true;
  elements.organizeButton.innerHTML = "<span>Organizing…</span>";

  if (state.directoryHandle) {
    let moved = 0;
    for (const file of [...state.files]) {
      const category = getCategory(file.name);
      if (category === "Other") continue;
      const targetFolder = await state.directoryHandle.getDirectoryHandle(category, { create: true });
      let targetName = file.name;
      let conflictIndex = 1;
      while (true) {
        try {
          await targetFolder.getFileHandle(targetName);
          const dot = file.name.lastIndexOf(".");
          targetName = dot >= 0
            ? `${file.name.slice(0, dot)}-${conflictIndex}${file.name.slice(dot)}`
            : `${file.name}-${conflictIndex}`;
          conflictIndex++;
        } catch {
          break;
        }
      }
      const targetHandle = await targetFolder.getFileHandle(targetName, { create: true });
      const writable = await targetHandle.createWritable();
      await writable.write(file);
      await writable.close();
      await state.directoryHandle.removeEntry(file.name);
      moved++;
    }
    state.organizedHistory.push({ count: moved, date: new Date() });
  } else {
    const groups = {};
    state.files.forEach(file => {
      const category = getCategory(file.name);
      if (category !== "Other") groups[category] = (groups[category] || 0) + 1;
    });
  }

  const count = state.files.length;
  state.files = [];
  render();
  elements.organizeButton.innerHTML = `<span>Organize files</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M14 7l5 5-5 5"/></svg>`;
  showToast(`${count} file${count === 1 ? "" : "s"} organized`);
  updateHistory(count);
}

function updateHistory(count) {
  const historyView = document.querySelector("#historyView");
  historyView.innerHTML = `
    <div class="settings-panel">
      <h2>Organization history</h2>
      <div class="setting-card" style="margin-top:20px">
        <strong>Latest session</strong>
        <span>${count} file${count === 1 ? "" : "s"} organized · ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
      </div>
    </div>`;
}

function showToast(message) {
  elements.toastMessage.textContent = message;
  elements.toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => elements.toast.classList.remove("show"), 2800);
}

elements.chooseFolder.addEventListener("click", chooseDirectory);
elements.chooseFiles.addEventListener("click", () => {
  elements.fileInput.removeAttribute("webkitdirectory");
  elements.fileInput.click();
});
elements.fileInput.addEventListener("change", event => addFiles(event.target.files));

["dragenter", "dragover"].forEach(type => {
  elements.dropZone.addEventListener(type, event => {
    event.preventDefault();
    elements.dropZone.classList.add("dragover");
  });
});
["dragleave", "drop"].forEach(type => {
  elements.dropZone.addEventListener(type, event => {
    event.preventDefault();
    elements.dropZone.classList.remove("dragover");
  });
});
elements.dropZone.addEventListener("drop", event => addFiles(event.dataTransfer.files));
elements.organizeButton.addEventListener("click", organize);
elements.clearButton.addEventListener("click", () => { state.files = []; render(); });
elements.fileList.addEventListener("click", event => {
  const button = event.target.closest(".file-remove");
  if (!button) return;
  state.files.splice(Number(button.dataset.index), 1);
  render();
});

document.querySelectorAll(".nav-item").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach(item => item.classList.remove("active"));
    button.classList.add("active");
    document.querySelectorAll(".view").forEach(view => view.classList.remove("active"));
    document.querySelector(`#${button.dataset.view}View`).classList.add("active");
  });
});

document.querySelector("#themeToggle").addEventListener("click", () => {
  document.body.classList.toggle("dark");
  localStorage.setItem("tidy-theme", document.body.classList.contains("dark") ? "dark" : "light");
});

if (localStorage.getItem("tidy-theme") === "dark") document.body.classList.add("dark");

const settingsGrid = document.querySelector("#settingsGrid");
Object.entries(categories).forEach(([name, config]) => {
  const card = document.createElement("div");
  card.className = "setting-card";
  card.innerHTML = `<strong><span class="category-dot" style="display:inline-block;margin-right:8px;background:${config.color}"></span>${name}</strong><span>${config.extensions.join(", ")}</span>`;
  settingsGrid.appendChild(card);
});

formatDateLabel();
render();
