import { useEffect, useRef, useState, useCallback } from "react";
import { Play, Pause, Volume2, Trash2 } from "lucide-react";

interface AudioPlayerProps {
  audioBlob: Blob;
  onDelete?: () => void;
}

export function AudioPlayer({ audioBlob, onDelete }: AudioPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  
  const audioUrlRef = useRef<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);

  // Initialize and clean up audio URL
  useEffect(() => {
    const url = URL.createObjectURL(audioBlob);
    audioUrlRef.current = url;
    const audio = new Audio(url);
    audioRef.current = audio;

    const handleLoadedMetadata = () => {
      setDuration(audio.duration || 0);
    };

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("ended", handleEnded);

    return () => {
      audio.pause();
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("ended", handleEnded);
      URL.revokeObjectURL(url);
      audioUrlRef.current = null;
      audioRef.current = null;
    };
  }, [audioBlob]);

  const togglePlay = useCallback(() => {
    if (!audioRef.current) return;
    
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().catch(err => {
        console.error("Failed to play audio", err);
      });
      setIsPlaying(true);
    }
  }, [isPlaying]);

  const handleProgressBarClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!audioRef.current || !progressRef.current || duration === 0) return;
    
    const rect = progressRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const width = rect.width;
    const pct = clickX / width;
    const targetTime = pct * duration;
    
    audioRef.current.currentTime = targetTime;
    setCurrentTime(targetTime);
  }, [duration]);

  const formatTime = (time: number) => {
    if (isNaN(time)) return "00:00";
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  };

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="audio-controller-bar">
      <div className="audio-controls-row">
        <button onClick={togglePlay} className="play-pause-btn" aria-label={isPlaying ? "Pause" : "Play"}>
          {isPlaying ? <Pause size={18} fill="#fff" /> : <Play size={18} fill="#fff" style={{ marginLeft: "2px" }} />}
        </button>

        <div 
          ref={progressRef}
          onClick={handleProgressBarClick}
          className="progress-bar-container"
        >
          <div 
            className="progress-bar-fill"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="time-display">
          {formatTime(currentTime)} / {formatTime(duration)}
        </div>

        <Volume2 size={16} className="text-text-muted" style={{ marginLeft: "4px" }} />

        {onDelete && (
          <button 
            onClick={onDelete} 
            className="icon-btn" 
            style={{ marginLeft: "8px", width: "36px", height: "36px", color: "var(--accent-rose)", borderColor: "rgba(244, 63, 94, 0.2)" }}
            title="Prune raw audio"
          >
            <Trash2 size={15} />
          </button>
        )}
      </div>
    </div>
  );
}
