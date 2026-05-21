import { useCallback, useEffect, useState } from "react";
import localforage from "localforage";
import type { Note, AzureSettings } from "../types";

// Configure localforage stores
const notesStore = localforage.createInstance({
  name: "dhvani-offline",
  storeName: "notes",
});

const audioStore = localforage.createInstance({
  name: "dhvani-offline",
  storeName: "audio_blobs",
});

const settingsStore = localforage.createInstance({
  name: "dhvani-offline",
  storeName: "settings",
});

const DEFAULT_SETTINGS: AzureSettings = {
  azureOpenAiKey: "",
  azureOpenAiEndpoint: "",
  azureOpenAiDeployment: "gpt-4o-transcribe-diarize",
  azureSpeechKey: "",
  azureSpeechRegion: "eastus",
  defaultEngine: "azure-openai",
  autoPruneAudio: false,
};

export function useOfflineStorage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [settings, setSettings] = useState<AzureSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  // Load all notes & settings on mount
  const refreshNotes = useCallback(async () => {
    try {
      const keys = await notesStore.keys();
      const loadedNotes: Note[] = [];
      for (const key of keys) {
        const item = await notesStore.getItem<Note>(key);
        if (item) loadedNotes.push(item);
      }
      // Sort: updated newest first
      loadedNotes.sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
      setNotes(loadedNotes);
    } catch (err) {
      console.error("Failed to load offline notes", err);
    }
  }, []);

  const loadSettings = useCallback(async () => {
    try {
      const saved = await settingsStore.getItem<AzureSettings>("azure_config");
      if (saved) {
        setSettings({ ...DEFAULT_SETTINGS, ...saved });
      } else {
        setSettings(DEFAULT_SETTINGS);
      }
    } catch (err) {
      console.error("Failed to load settings", err);
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await loadSettings();
      await refreshNotes();
      setLoading(false);
    };
    init();
  }, [refreshNotes, loadSettings]);

  // Notes operations
  const saveNote = useCallback(
    async (note: Note) => {
      const updated = {
        ...note,
        updatedAt: new Date().toISOString(),
      };
      await notesStore.setItem(note.id, updated);
      await refreshNotes();
      return updated;
    },
    [refreshNotes]
  );

  const deleteNote = useCallback(
    async (id: string) => {
      await notesStore.removeItem(id);
      await audioStore.removeItem(`audio_${id}`);
      await refreshNotes();
    },
    [refreshNotes]
  );

  // Audio operations
  const saveAudioBlob = useCallback(async (noteId: string, blob: Blob) => {
    const key = `audio_${noteId}`;
    await audioStore.setItem(key, blob);
    return key;
  }, []);

  const getAudioBlob = useCallback(async (noteId: string): Promise<Blob | null> => {
    return await audioStore.getItem<Blob>(`audio_${noteId}`);
  }, []);

  const deleteAudioBlob = useCallback(async (noteId: string) => {
    await audioStore.removeItem(`audio_${noteId}`);
  }, []);

  // Settings operations
  const updateSettings = useCallback(async (newSettings: AzureSettings) => {
    await settingsStore.setItem("azure_config", newSettings);
    setSettings(newSettings);
  }, []);

  return {
    notes,
    settings,
    loading,
    saveNote,
    deleteNote,
    saveAudioBlob,
    getAudioBlob,
    deleteAudioBlob,
    updateSettings,
    refreshNotes,
  };
}
