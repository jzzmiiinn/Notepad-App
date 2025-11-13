import { BrowserRouter as Router, Routes, Route, useNavigate, useParams } from 'react-router-dom';
import React, { useState, useEffect, useMemo } from "react";
import "./App.css";

export default function App() {
  return (
    <Router>
      <AppInner />
    </Router>
  );
}

function AppInner() {
  const [notes, setNotes] = useState(() => {
    return JSON.parse(localStorage.getItem("notes")) || [];
  });

  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("date");
  const [editingNote, setEditingNote] = useState(null);
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, noteId: null });

  useEffect(() => {
    localStorage.setItem("notes", JSON.stringify(notes));
  }, [notes]);

  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === "notes") {
        setNotes(JSON.parse(e.newValue) || []);
      }
    };
    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  const navigate = useNavigate();

  const addNote = (title, content) => {
    if (!title.trim() || !content.trim()) return;
    const newNote = {
      id: Date.now(),
      title: title.trim(),
      content: content.trim(),
      createdAt: Date.now(),
    };
    setNotes(prev => [newNote, ...prev]);
    navigate('/');
  };

  const updateNote = (id, newTitle, newContent) => {
    if (!newTitle.trim() || !newContent.trim()) return;
    setNotes(prev =>
      prev.map(note =>
        note.id === id
          ? { ...note, title: newTitle.trim(), content: newContent.trim() }
          : note
      )
    );
    setEditingNote(null);
  };

  const onDelete = (noteId) => {
    setDeleteModal({ isOpen: true, noteId });
  };

  const confirmDelete = () => {
    setNotes(prev => prev.filter(note => note.id !== deleteModal.noteId));
    setDeleteModal({ isOpen: false, noteId: null });
    navigate('/');
  };

  const sortedNotes = useMemo(() => {
    return [...notes].sort((a, b) =>
      sortBy === "date" ? b.createdAt - a.createdAt : a.title.localeCompare(b.title)
    );
  }, [notes, sortBy]);

  const filteredNotes = useMemo(() => {
    return sortedNotes.filter(note =>
      note.title.toLowerCase().includes(search.toLowerCase())
    );
  }, [sortedNotes, search]);

  const handleNoteClick = (note) => {
    const slug = slugify(note.title);
    navigate(`/${slug}`);
  };

  const slugify = (str) => {
    return str
      .toLowerCase()
      .trim()
      .replace(/\s+/g, '-')
      .replace(/[^\w\-]+/g, '')
      .replace(/\-\-+/g, '-')
      .replace(/^-+|-+$/g, '');
  };

  return (
    <div className="app-container">
      <aside className="sidebar">
        <h2>📒 Notepad</h2>
        <button onClick={() => navigate('/add')}>+ Add Note</button>
        <div className="search-box">
          <input
            type="text"
            placeholder="Search notes..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="sort-box">
          <label>Sort by:</label>
          <select value={sortBy} onChange={e => setSortBy(e.target.value)}>
            <option value="date">Date (Newest)</option>
            <option value="title">Title (A-Z)</option>
          </select>
        </div>
      </aside>

      <main className="main-content">
        <Routes>
          <Route
            path="/"
            element={
              <HomeView
                filteredNotes={filteredNotes}
                notes={notes}
                editingNote={editingNote}
                setEditingNote={setEditingNote}
                updateNote={updateNote}
                onDelete={onDelete}
                onView={handleNoteClick}
              />
            }
          />
          <Route
            path="/add"
            element={
              <div>
                <h1>Add New Note</h1>
                <AddForm onAdd={addNote} onCancel={() => navigate('/')} />
              </div>
            }
          />
          <Route
            path="/:noteSlug"
            element={
              <NoteDetail
                notes={notes}
                navigate={navigate}
                setEditingNote={setEditingNote}
                setSearch={setSearch}
                onDelete={onDelete}
              />
            }
          />
        </Routes>

        {deleteModal.isOpen && (
          <div className="modal">
            <div className="modal-content">
              <h2>Confirm Delete</h2>
              <p>Are you sure you want to delete this note?</p>
              <div className="modal-actions">
                <button onClick={() => setDeleteModal({ isOpen: false, noteId: null })}>
                  Cancel
                </button>
                <button className="danger" onClick={confirmDelete}>
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function HomeView({ filteredNotes, notes, editingNote, setEditingNote, updateNote, onDelete, onView }) {
  return (
    <>
      <h1>Notepad App</h1>

      <div className="notes-grid">
        {filteredNotes.map(note => (
          <NoteCard
            key={note.id}
            note={note}
            onEdit={() => setEditingNote(note.id)}
            onDelete={() => onDelete(note.id)}
            isEditing={editingNote === note.id}
            onUpdate={updateNote}
            onCancelEdit={() => setEditingNote(null)}
            onView={onView}
          />
        ))}
      </div>

      {filteredNotes.length === 0 && (
        <p className="empty-msg">
          {notes.length === 0 ? "No notes yet. Add one!" : "No notes match your search."}
        </p>
      )}
    </>
  );
}

function NoteDetail({ notes, navigate, setEditingNote, setSearch, onDelete }) {
  const { noteSlug } = useParams();
  const slugify = (str) => {
    return str
      .toLowerCase()
      .trim()
      .replace(/\s+/g, '-')
      .replace(/[^\w\-]+/g, '')
      .replace(/\-\-+/g, '-')
      .replace(/^-+|-+$/g, '');
  };
  const note = notes.find(n => slugify(n.title) === noteSlug);

  if (!note) {
    return (
      <div>
        <h1>Note Not Found</h1>
        <p>Note not found.</p>
        <button onClick={() => navigate('/')}>Go Back</button>
      </div>
    );
  }

  const handleEdit = () => {
    setSearch('');
    setEditingNote(note.id);
    navigate('/');
  };

  return (
    <div className="note-detail">
      <h1>{note.title}</h1>
      <p>{note.content}</p>
      <small>{new Date(note.createdAt).toLocaleDateString()}</small>
      <div className="detail-actions">
        <button onClick={handleEdit}>Edit</button>
        <button className="danger" onClick={() => onDelete(note.id)}>Delete</button>
        <button onClick={() => navigate('/')}>Back to List</button>
      </div>
    </div>
  );
}

function AddForm({ onAdd, onCancel }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  const handleSubmit = e => {
    e.preventDefault();
    onAdd(title, content);
    setTitle("");
    setContent("");
  };

  return (
    <form onSubmit={handleSubmit} className="note-form">
      <h3>Add New Note</h3>
      <input
        type="text"
        placeholder="Title"
        value={title}
        onChange={e => setTitle(e.target.value)}
        required
      />
      <textarea
        placeholder="Content"
        value={content}
        onChange={e => setContent(e.target.value)}
        rows={5}
        required
      />
      <div className="form-actions">
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit">Add</button>
      </div>
    </form>
  );
}

function NoteCard({ note, onEdit, onDelete, isEditing, onUpdate, onCancelEdit, onView }) {
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);

  const handleUpdate = e => {
    e.preventDefault();
    onUpdate(note.id, title, content);
  };

  if (isEditing) {
    return (
      <form onSubmit={handleUpdate} className="note-card editing">
        <input value={title} onChange={e => setTitle(e.target.value)} required />
        <textarea value={content} onChange={e => setContent(e.target.value)} rows={5} required />
        <div className="card-actions">
          <button type="button" onClick={onCancelEdit}>
            Cancel
          </button>
          <button type="submit">Save</button>
        </div>
      </form>
    );
  }

  return (
    <div className="note-card">
      <div className="note-content" style={{ cursor: 'pointer' }} onClick={() => onView(note)}>
        <h3>{note.title}</h3>
        <p>{note.content.length > 60 ? note.content.slice(0, 60) + "..." : note.content}</p>
        <small>{new Date(note.createdAt).toLocaleDateString()}</small>
      </div>
      <div className="card-actions">
        <button onClick={onEdit}>Edit</button>
        <button className="danger" onClick={onDelete}>Delete</button>
      </div>
    </div>
  );
}
