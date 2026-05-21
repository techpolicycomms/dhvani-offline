export type EngineChoice = "azure-openai" | "azure-speech";

export interface Note {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  hasAudio: boolean;
  audioDurationSec?: number;
  audioKey?: string; // Point to raw blob in indexedDB under key 'audio_<id>'
  transcribed: boolean;
  transcriptionEngine?: EngineChoice | null;
  category?: string;
}

export interface AzureSettings {
  azureOpenAiKey: string;
  azureOpenAiEndpoint: string;
  azureOpenAiDeployment: string;
  azureSpeechKey: string;
  azureSpeechRegion: string;
  defaultEngine: EngineChoice;
  autoPruneAudio: boolean;
}
