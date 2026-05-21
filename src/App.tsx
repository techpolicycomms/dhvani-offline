import { useState, useEffect, useCallback } from "react";
import { Mic, Settings, Plus, FileAudio, Wifi, WifiOff, Upload, Download } from "lucide-react";
import { useOfflineStorage } from "./hooks/useOfflineStorage";
import { NoteCard } from "./components/NoteCard";
import { Editor } from "./components/Editor";
import { SettingsPanel } from "./components/SettingsPanel";
import type { Note } from "./types";

export default function App() {
  const {
    notes,
    settings,
    loading,
    saveNote,
    deleteNote,
    saveAudioBlob,
    getAudioBlob,
    deleteAudioBlob,
    updateSettings,
  } = useOfflineStorage();

  const [activeNote, setActiveNote] = useState<Note | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(typeof navigator !== "undefined" ? navigator.onLine : true);

  // Monitor network state
  useEffect(() => {
    const updateOnlineStatus = () => setIsOnline(navigator.onLine);
    window.addEventListener("online", updateOnlineStatus);
    window.addEventListener("offline", updateOnlineStatus);
    return () => {
      window.removeEventListener("online", updateOnlineStatus);
      window.removeEventListener("offline", updateOnlineStatus);
    };
  }, []);

  const handleCreateNote = useCallback(async () => {
    const newNote: Note = {
      id: `note_${Date.now()}`,
      title: "",
      content: "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      hasAudio: false,
      transcribed: false,
    };
    const saved = await saveNote(newNote);
    setActiveNote(saved);
  }, [saveNote]);

  // Full backup of notes as JSON
  const handleBackup = useCallback(() => {
    if (notes.length === 0) {
      alert("No notes available to backup.");
      return;
    }
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(notes, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `dhvani-offline-backup-${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  }, [notes]);

  // Restore notes from backup JSON
  const handleRestore = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    const files = e.target.files;
    if (!files || files.length === 0) return;

    fileReader.readAsText(files[0], "UTF-8");
    fileReader.onload = async (event) => {
      try {
        const importedNotes = JSON.parse(event.target?.result as string) as Note[];
        if (!Array.isArray(importedNotes)) {
          throw new Error("Backup file must contain an array of notes.");
        }

        for (const note of importedNotes) {
          if (note.id && typeof note.title === "string") {
            await saveNote(note);
          }
        }
        alert("Backup restored successfully!");
      } catch (err: any) {
        alert(`Failed to restore backup: ${err?.message || "Invalid JSON file structure."}`);
      }
    };
  }, [saveNote]);

  const handleDeleteNote = useCallback(async (id: string) => {
    if (window.confirm("Are you sure you want to permanently delete this note and its recording?")) {
      await deleteNote(id);
      setActiveNote(null);
    }
  }, [deleteNote]);

  return (
    <div className="app-container">
      {/* Header */}
      <header className="app-header">
        <div className="logo-container">
          <Mic className="text-accent-cyan" size={22} style={{ animation: "pulse 2s infinite alternate" }} />
          <h1 className="logo-text">Dhvani</h1>
          <span className="logo-badge">Offline</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          {/* Online/Offline Badge */}
          <div 
            style={{ 
              display: "flex", 
              alignItems: "center", 
              gap: "4px", 
              fontSize: "0.75rem", 
              padding: "4px 8px", 
              borderRadius: "8px", 
              background: isOnline ? "rgba(16, 185, 129, 0.12)" : "rgba(244, 63, 94, 0.12)",
              color: isOnline ? "var(--accent-emerald)" : "var(--accent-rose)",
              border: isOnline ? "1px solid rgba(16, 185, 129, 0.2)" : "1px solid rgba(244, 63, 94, 0.2)"
            }}
          >
            {isOnline ? <Wifi size={12} /> : <WifiOff size={12} />}
            {isOnline ? "Online" : "Offline"}
          </div>

          <button onClick={() => setSettingsOpen(true)} className="icon-btn" aria-label="API Settings">
            <Settings size={18} />
          </button>
        </div>
      </header>

      {/* Main Dashboard */}
      {loading ? (
        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyItems: "center", alignContent: "center", justifyContent: "center" }}>
          <div className="spinner" style={{ width: "32px", height: "32px" }} />
        </div>
      ) : (
        <div className="dashboard-content">
          {/* Action buttons (Backup/Restore) */}
          <div style={{ display: "flex", gap: "10px", width: "100%" }}>
            <button onClick={handleBackup} className="secondary-btn" style={{ flex: 1, height: "38px" }}>
              <Download size={14} />
              Backup Notes
            </button>
            <label className="secondary-btn" style={{ flex: 1, height: "38px", cursor: "pointer", position: "relative" }}>
              <Upload size={14} />
              Restore Backup
              <input 
                type="file" 
                accept=".json" 
                onChange={handleRestore} 
                style={{ display: "none" }} 
              />
            </label>
          </div>

          {/* Notes Grid List */}
          {notes.length === 0 ? (
            <div className="empty-state">
              <FileAudio size={48} className="empty-icon" />
              <h3 style={{ fontSize: "1.1rem", fontWeight: 600, color: "var(--text-primary)" }}>No Notes Captured</h3>
              <p style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
                Start a local meeting or dictate a note using the floating recorder.
              </p>
              <button onClick={handleCreateNote} className="primary-btn" style={{ marginTop: "10px", width: "auto", padding: "0 20px" }}>
                Create First Note
              </button>
            </div>
          ) : (
            <div className="notes-grid">
              {notes.map((note) => (
                <NoteCard
                  key={note.id}
                  note={note}
                  onClick={() => setActiveNote(note)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Floating Action Button (FAB) */}
      {!loading && !activeNote && !settingsOpen && (
        <button onClick={handleCreateNote} className="fab" aria-label="Record voice note">
          <Plus size={24} />
        </button>
      )}

      {/* Note Editor Modal */}
      {activeNote && (
        <Editor
          note={activeNote}
          settings={settings}
          onSave={saveNote}
          onClose={() => {
            setActiveNote(null);
          }}
          onSaveAudio={saveAudioBlob}
          onGetAudio={getAudioBlob}
          onDeleteAudio={deleteAudioBlob}
          onDeleteNote={handleDeleteNote}
        />
      )}

      {/* API Configuration Modal */}
      {settingsOpen && (
        <SettingsPanel
          settings={settings}
          onSave={updateSettings}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}
