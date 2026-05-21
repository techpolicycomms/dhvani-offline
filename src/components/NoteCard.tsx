import type { Note } from "../types";
import { Mic, FileText, Folder } from "lucide-react";

interface NoteCardProps {
  note: Note;
  onClick: () => void;
}

export function NoteCard({ note, onClick }: NoteCardProps) {
  const formatDate = (isoString: string) => {
    const d = new Date(isoString);
    return d.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getExcerpt = (content: string) => {
    if (!content.trim()) return "Empty note";
    return content;
  };

  const formatAudioDuration = (seconds?: number) => {
    if (!seconds) return "";
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  return (
    <div 
      onClick={onClick}
      className={`note-card ${note.hasAudio ? "has-audio" : ""}`}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "10px" }}>
        <h3 className="note-card-title">{note.title || "Untitled Note"}</h3>
      </div>
      
      <p className="note-card-excerpt">{getExcerpt(note.content)}</p>

      <div className="note-card-meta">
        <span className="note-card-time">{formatDate(note.updatedAt)}</span>
        
        <div className="note-card-badges">
          {note.category && (
            <span className="badge badge-category">
              <Folder size={10} />
              {note.category}
            </span>
          )}

          {note.hasAudio && (
            <span className="badge badge-audio">
              <Mic size={10} />
              {formatAudioDuration(note.audioDurationSec)}
            </span>
          )}

          {note.transcribed && (
            <span className="badge badge-transcribed">
              <FileText size={10} />
              Transcribed
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
