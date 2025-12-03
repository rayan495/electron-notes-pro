const { app, BrowserWindow, ipcMain, Notification } = require("electron");
const path = require("path");
const fs = require("fs").promises;

const NOTES_FILE = path.join(app.getPath("userData"), "notes.json");

async function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 800,
    height: 600,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, "preload.js"),
    },
  });

  await mainWindow.loadFile("index.html");

  if (!app.isPackaged) {
    mainWindow.webContents.openDevTools();
  }

  return mainWindow;
}

function showNotification(title, body) {
  new Notification({
    title,
    body,
  }).show();
}

async function ensureNotesFile() {
  try {
    await fs.access(NOTES_FILE);
  } catch {
    await fs.writeFile(NOTES_FILE, JSON.stringify([]));
  }
}

async function readNotes() {
  await ensureNotesFile();
  try {
    const data = await fs.readFile(NOTES_FILE, "utf-8");
    return JSON.parse(data);
  } catch (err) {
    console.error("Notes file corrupted, resetting...", err);

    await fs.writeFile(NOTES_FILE, JSON.stringify([]));
    return [];
  }
}

async function writeNotes(notes) {
  await fs.writeFile(NOTES_FILE, JSON.stringify(notes, null, 2));
}

ipcMain.handle("add-note", async (event, noteText) => {
  const notes = await readNotes();
  const newNote = {
    id: Date.now(),
    text: noteText,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    pinned: false,
  };
  notes.push(newNote);
  await writeNotes(notes);

  showNotification("New Note Added", "Your note was successfully added!");
  return newNote;
});

ipcMain.handle("update-note", async (event, updatedNote) => {
  const notes = await readNotes();
  const index = notes.findIndex((n) => n.id === updatedNote.id);
  if (index !== -1) {
    notes[index] = {
      ...notes[index],
      ...updatedNote,
      updatedAt: new Date().toISOString(),
    };
    await writeNotes(notes);
    return notes[index];
  }
  throw new Error("Note not found");
});

ipcMain.handle("delete-note", async (event, noteId) => {
  let notes = await readNotes();
  notes = notes.filter((n) => n.id !== noteId);
  await writeNotes(notes);
  return noteId;
});

ipcMain.handle("pin-note", async (event, noteId) => {
  const notes = await readNotes();
  const index = notes.findIndex((n) => n.id === noteId);
  if (index !== -1) {
    notes[index].pinned = !notes[index].pinned;
    notes[index].updatedAt = new Date().toISOString();
    await writeNotes(notes);
    return notes[index];
  }
  throw new Error("Note not found");
});

ipcMain.handle("get-notes", async () => {
  const notes = await readNotes();
  return notes;
});

ipcMain.handle("notification", (event, title, body) => {
  showNotification(title, body);
  return true;
});

app.whenReady().then(async () => {
  await createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
