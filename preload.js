const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("notesAPI", {
  getNotes: () => ipcRenderer.invoke("get-notes"),
  addNote: (text) => ipcRenderer.invoke("add-note", text),
  updateNote: (noteObj) => ipcRenderer.invoke("update-note", noteObj),
  deleteNote: (id) => ipcRenderer.invoke("delete-note", id),
  notify: (title, body) => ipcRenderer.invoke("notification", title, body),
  pinNote: (id) => ipcRenderer.invoke("pin-note", id),
});
