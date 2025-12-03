const noteList = document.querySelector(".note-list");
const submitButton = document.querySelector(".submit-button");
const noteInput = document.querySelector(".note-input");
const searchInput = document.querySelector(".search-input");
const darkButton = document.querySelector(".dark-button");
const sortSelect = document.getElementById("sort-select");

sortSelect.addEventListener("change", loadNotes);

function createNoteElement(note) {
  const noteContainer = document.createElement("div");
  noteContainer.classList.add("note-item");
  noteContainer.setAttribute("data-id", note.id);

  const noteText = document.createElement("span");
  noteText.innerText = note.text;
  noteContainer.appendChild(noteText);

  const timestampContainer = document.createElement("div");
  timestampContainer.classList.add("note-timestamps");

  const createdOn = document.createElement("div");
  createdOn.classList.add("created-on");
  createdOn.innerText = `Created: ${new Date(note.createdAt).toLocaleString()}`;

  const updatedOn = document.createElement("div");
  updatedOn.classList.add("updated-on");
  updatedOn.innerText = `Updated: ${new Date(note.updatedAt).toLocaleString()}`;

  timestampContainer.appendChild(createdOn);
  timestampContainer.appendChild(updatedOn);
  noteContainer.appendChild(timestampContainer);

  const editButton = document.createElement("button");
  editButton.innerText = "Edit";
  editButton.classList.add("edit-button");
  noteContainer.appendChild(editButton);

  const deleteButton = document.createElement("button");
  deleteButton.innerText = "Delete";
  deleteButton.classList.add("delete-button");
  noteContainer.appendChild(deleteButton);

  deleteButton.addEventListener("click", async () => {
    await window.notesAPI.deleteNote(note.id);
    noteContainer.remove();
  });

  editButton.addEventListener("click", async () => {
    const input = document.createElement("input");
    input.type = "text";
    input.value = noteText.innerText;

    noteContainer.replaceChild(input, noteText);
    editButton.innerText = "Save";

    editButton.onclick = async () => {
      const newText = input.value.trim();
      if (!newText) return;

      const updatedNote = await window.notesAPI.updateNote({
        id: note.id,
        text: newText,
      });

      noteText.innerText = updatedNote.text;
      updatedOn.innerText = `Updated: ${new Date(
        updatedNote.updatedAt
      ).toLocaleString()}`;
      noteContainer.replaceChild(noteText, input);
      editButton.innerText = "Edit";
    };
  });

  const pinButton = document.createElement("button");
  pinButton.innerText = note.pinned ? "📌" : "📍";
  pinButton.classList.add("pin-button");
  noteContainer.appendChild(pinButton);

  pinButton.addEventListener("click", async () => {
    const updatedNote = await window.notesAPI.pinNote(note.id);
    pinButton.innerText = updatedNote.pinned ? "📌" : "📍";
    await loadNotes();
  });

  if (!note.pinned) {
    noteContainer.setAttribute("draggable", true);

    noteContainer.addEventListener("dragstart", () => {
      noteContainer.classList.add("dragging");
    });

    noteContainer.addEventListener("dragend", () => {
      noteContainer.classList.remove("dragging");
    });
  }
  return noteContainer;
}

submitButton.addEventListener("click", async () => {
  const text = noteInput.value.trim();
  if (!text) return;

  const newNote = await window.notesAPI.addNote(text);

  const noteElement = createNoteElement(newNote);
  noteList.appendChild(noteElement);

  noteInput.value = "";

  window.notesAPI.notify("Note Added", "A new note has been created.");
});

searchInput.addEventListener("input", () => {
  const query = searchInput.value.toLowerCase();
  const notes = document.querySelectorAll(".note-item");

  notes.forEach((note) => {
    const text = note.querySelector("span").innerText.toLowerCase();
    note.style.display = text.includes(query) ? "flex" : "none";
  });
});

darkButton.addEventListener("click", () => {
  document.body.classList.toggle("dark-mode");

  window.notesAPI.notify(
    "Theme Changed",
    document.body.classList.contains("dark-mode")
      ? "Dark mode enabled"
      : "Light mode enabled"
  );
});

noteList.addEventListener("dragover", (e) => {
  e.preventDefault();
  const dragging = document.querySelector(".dragging");
  const siblings = [...noteList.querySelectorAll(".note-item:not(.dragging)")];

  let nextSibling = siblings.find((sibling) => {
    return e.clientY <= sibling.offsetTop + sibling.offsetHeight / 2;
  });

  noteList.insertBefore(dragging, nextSibling);
});

async function loadNotes() {
  let notes = await window.notesAPI.getNotes();
  notes = sortNotes(notes, sortSelect.value);
  noteList.innerHTML = "";
  notes.forEach((note) => {
    const noteElement = createNoteElement(note);
    noteList.appendChild(noteElement);
  });
}

function sortNotes(notes, sortBy) {
  const pinnedNotes = notes.filter((note) => note.pinned);
  const unpinnedNotes = notes.filter((note) => !note.pinned);

  const sortGroup = (arr) => {
    return [...arr].sort((a, b) => {
      switch (sortBy) {
        case "newest":
          return new Date(b.createdAt) - new Date(a.createdAt);
        case "oldest":
          return new Date(a.createdAt) - new Date(b.createdAt);
        case "az":
          return a.text.localeCompare(b.text);
        case "za":
          return b.text.localeCompare(a.text);
        default:
          return 0;
      }
    });
  };

  return [...sortGroup(pinnedNotes), ...sortGroup(unpinnedNotes)];
}

loadNotes();
