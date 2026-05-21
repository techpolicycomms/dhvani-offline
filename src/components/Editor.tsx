import { useEffect, useState, useCallback } from "react";
import { Mic, MicOff, RotateCw, Save, HardDriveDownload, Sparkles, Folder, Trash2 } from "lucide-react";
import type { Note, EngineChoice, AzureSettings } from "../types";
import { useAudioRecorder } from "../hooks/useAudioRecorder";
import { useAzureTranscribe } from "../hooks/useAzureTranscribe";
import { AudioPlayer } from "./AudioPlayer";

interface EditorProps {
  note: Note;
  settings: AzureSettings;
  onSave: (note: Note) => Promise<Note>;
  onClose: () => void;
  onSaveAudio: (noteId: string, blob: Blob) => Promise<string>;
  onGetAudio: (noteId: string) => Promise<Blob | null>;
  onDeleteAudio: (noteId: string) => Promise<void>;
  onDeleteNote: (id: string) => Promise<void>;
}

export function Editor({
  note,
  settings,
  onSave,
  onClose,
  onSaveAudio,
  onGetAudio,
  onDeleteAudio,
  onDeleteNote,
}: EditorProps) {
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [category, setCategory] = useState(note.category || "");
  const [localAudioBlob, setLocalAudioBlob] = useState<Blob | null>(null);
  const [activeEngine, setActiveEngine] = useState<EngineChoice>(settings.defaultEngine);
  const [showExporter, setShowExporter] = useState(false);

  const recorder = useAudioRecorder();
  const transcriber = useAzureTranscribe(settings);

  // Load raw audio blob on mount/open if the note contains audio
  useEffect(() => {
    if (note.hasAudio) {
      onGetAudio(note.id).then((blob) => {
        if (blob) setLocalAudioBlob(blob);
      });
    }
  }, [note.id, note.hasAudio, onGetAudio]);

  const handleSave = useCallback(
    async (updatedFields: Partial<Note> = {}) => {
      const updatedNote: Note = {
        ...note,
        title: title.trim() || "Untitled Note",
        content: content,
        category: category.trim() || undefined,
        ...updatedFields,
      };
      await onSave(updatedNote);
    },
    [note, title, content, category, onSave]
  );

  const handleStartRecord = async () => {
    try {
      await recorder.startRecording();
    } catch (err) {
      alert("Failed to access microphone. Please grant permission.");
    }
  };

  const handleStopRecord = async () => {
    recorder.stopRecording();
  };

  // Process the compiled recording blob from the recorder hook
  useEffect(() => {
    if (recorder.audioBlob) {
      const saveRecorded = async () => {
        const blob = recorder.audioBlob!;
        await onSaveAudio(note.id, blob);
        setLocalAudioBlob(blob);
        
        await handleSave({
          hasAudio: true,
          audioDurationSec: recorder.duration,
          transcribed: false,
        });
        
        recorder.clearRecording();
      };
      saveRecorded();
    }
  }, [recorder.audioBlob, recorder.duration, note.id, onSaveAudio, handleSave, recorder]);

  const handlePruneAudio = async () => {
    if (!window.confirm("Permanently delete the local raw audio file to save phone space? The text transcript will be preserved.")) {
      return;
    }
    await onDeleteAudio(note.id);
    setLocalAudioBlob(null);
    await handleSave({
      hasAudio: false,
      audioDurationSec: undefined,
    });
  };

  const handleTranscribe = async () => {
    if (!localAudioBlob) return;
    
    try {
      const text = await transcriber.transcribe(localAudioBlob, activeEngine);
      
      const newContent = content.trim() 
        ? `${content}\n\n[Transcript - ${activeEngine === "azure-openai" ? "Azure OpenAI" : "Speech Service"}]:\n${text}`
        : text;
        
      setContent(newContent);
      
      // Auto-prune if enabled in settings
      const shouldPrune = settings.autoPruneAudio;
      if (shouldPrune) {
        await onDeleteAudio(note.id);
        setLocalAudioBlob(null);
      }

      await handleSave({
        content: newContent,
        transcribed: true,
        transcriptionEngine: activeEngine,
        hasAudio: !shouldPrune,
        audioDurationSec: shouldPrune ? undefined : note.audioDurationSec,
      });

      alert("Transcription completed successfully!");
    } catch (err: any) {
      alert(`Transcription Failed: ${err?.message || "Verify your internet and API configuration."}`);
    }
  };

  const exportAsMarkdown = () => {
    const text = `# ${title || "Untitled Note"}\n\nDate: ${new Date(note.updatedAt).toLocaleString()}\nCategory: ${category || "General"}\n\n${content}`;
    const blob = new Blob([text], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${(title || "note").toLowerCase().replace(/\s+/g, "-")}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="editor-overlay">
      <div className="editor-sheet animate-fade-up">
        {/* Editor Header */}
        <div className="editor-header">
          <button 
            onClick={async () => {
              await handleSave();
              onClose();
            }} 
            className="icon-btn" 
            title="Save and Close"
          >
            <Save size={18} />
          </button>
          
          <input
            type="text"
            placeholder="Note title..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="editor-title-input"
          />

          <div style={{ display: "flex", gap: "8px" }}>
            <button 
              onClick={() => onDeleteNote(note.id)} 
              className="icon-btn" 
              style={{ color: "var(--accent-rose)", borderColor: "rgba(244, 63, 94, 0.2)" }}
              title="Delete Note"
            >
              <Trash2 size={16} />
            </button>

            <button 
              onClick={() => setShowExporter(!showExporter)} 
              className="icon-btn" 
              title="Export Options"
            >
              <HardDriveDownload size={18} />
            </button>
          </div>
        </div>

        {/* Exporter Dropdown */}
        {showExporter && (
          <div style={{ padding: "10px 16px", background: "rgba(255, 255, 255, 0.03)", borderBottom: "1px solid var(--border-color)", display: "flex", gap: "10px" }}>
            <button onClick={exportAsMarkdown} className="secondary-btn" style={{ flex: 1, height: "36px" }}>
              Export as Markdown (.md)
            </button>
          </div>
        )}

        {/* Editor Body */}
        <div className="editor-body">
          {/* Category Selector */}
          <div style={{ display: "flex", alignItems: "center", gap: "8px", background: "rgba(255, 255, 255, 0.03)", padding: "6px 12px", borderRadius: "10px", border: "1px solid var(--border-color)" }}>
            <Folder size={14} className="text-text-secondary" />
            <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>Category:</span>
            <input
              type="text"
              placeholder="e.g. Bilateral, UN80, Personal"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              style={{ background: "transparent", border: "none", outline: "none", color: "var(--text-primary)", fontSize: "0.85rem", flex: 1 }}
            />
          </div>

          <textarea
            placeholder="Type your notes here or record audio below..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="editor-textarea"
          />

          {/* Recording UI Bar */}
          {recorder.isRecording && (
            <div className="recording-bar">
              <div className="recording-status">
                <span className="red-dot" />
                <span className="duration-counter">
                  Recording: {Math.floor(recorder.duration / 60)}:{(recorder.duration % 60).toString().padStart(2, "0")}
                </span>
              </div>
              <button onClick={handleStopRecord} className="stop-record-btn" aria-label="Stop recording">
                <MicOff size={18} />
              </button>
            </div>
          )}

          {/* Local Audio Playback Player */}
          {!recorder.isRecording && localAudioBlob && (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              <AudioPlayer audioBlob={localAudioBlob} onDelete={handlePruneAudio} />

              {/* Online Dual-Engine Cloud Transcription Trigger */}
              <div className="audio-controller-bar" style={{ background: "rgba(69, 243, 255, 0.04)" }}>
                <div style={{ display: "flex", alignItems: "center", justifyItems: "center", justifyContent: "space-between", gap: "10px" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                    <span style={{ fontSize: "0.8rem", color: "var(--text-secondary)", fontWeight: 500 }}>
                      Transcription Engine
                    </span>
                    <select
                      value={activeEngine}
                      onChange={(e) => setActiveEngine(e.target.value as EngineChoice)}
                      className="form-select"
                      style={{ height: "32px", fontSize: "0.8rem", padding: "0 8px" }}
                    >
                      <option value="azure-openai">Azure OpenAI (Whisper)</option>
                      <option value="azure-speech">Azure Cognitive Speech</option>
                    </select>
                  </div>

                  <button
                    onClick={handleTranscribe}
                    disabled={transcriber.transcribing}
                    className="primary-btn"
                    style={{ height: "36px", flex: "none", padding: "0 12px", fontSize: "0.8rem" }}
                  >
                    {transcriber.transcribing ? (
                      <RotateCw size={14} className="spinner" />
                    ) : (
                      <>
                        <Sparkles size={14} />
                        Transcribe Audio
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Micro Recording trigger when no audio is saved yet */}
          {!recorder.isRecording && !localAudioBlob && (
            <button 
              onClick={handleStartRecord} 
              className="primary-btn" 
              style={{ background: "linear-gradient(135deg, var(--accent-rose), #e11d48)", boxShadow: "0 4px 12px rgba(244, 63, 94, 0.25)" }}
            >
              <Mic size={18} />
              Record Voice Note
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
