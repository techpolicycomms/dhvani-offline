import { useCallback, useState } from "react";
import type { AzureSettings, EngineChoice } from "../types";

export function useAzureTranscribe(settings: AzureSettings) {
  const [transcribing, setTranscribing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const transcribeWithOpenAi = useCallback(
    async (audioBlob: Blob): Promise<string> => {
      const { azureOpenAiKey, azureOpenAiEndpoint, azureOpenAiDeployment } = settings;

      if (!azureOpenAiKey || !azureOpenAiEndpoint || !azureOpenAiDeployment) {
        throw new Error(
          "Azure OpenAI configuration is incomplete. Please update settings with API key, endpoint, and deployment name."
        );
      }

      // Format endpoint to ensure proper slash separation
      const cleanEndpoint = azureOpenAiEndpoint.replace(/\/$/, "");
      const apiVersion = "2024-06-01"; // Stable transcription API version
      const url = `${cleanEndpoint}/openai/deployments/${azureOpenAiDeployment}/audio/transcriptions?api-version=${apiVersion}`;

      const formData = new FormData();
      // Whisper infers formatting from extension, specify webm/mp4
      const extension = audioBlob.type.includes("mp4") ? "mp4" : "webm";
      const audioFile = new File([audioBlob], `recording.${extension}`, {
        type: audioBlob.type,
      });
      formData.append("file", audioFile);
      formData.append("response_format", "json");

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "api-key": azureOpenAiKey,
        },
        body: formData,
      });

      if (!response.ok) {
        const errText = await response.text();
        console.error("Azure OpenAI Error:", errText);
        throw new Error(`Azure OpenAI failed (HTTP ${response.status}): ${errText || response.statusText}`);
      }

      const data = await response.json();
      return data.text || "";
    },
    [settings]
  );

  const transcribeWithCognitiveServices = useCallback(
    async (audioBlob: Blob): Promise<string> => {
      const { azureSpeechKey, azureSpeechRegion } = settings;

      if (!azureSpeechKey || !azureSpeechRegion) {
        throw new Error(
          "Azure Cognitive Speech configuration is incomplete. Please update settings with API key and region."
        );
      }

      // Using the short-audio Cognitive Services STT REST API
      const url = `https://${azureSpeechRegion}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=en-US&format=detailed`;

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Ocp-Apim-Subscription-Key": azureSpeechKey,
          "Content-Type": audioBlob.type || "audio/webm",
          Accept: "application/json",
        },
        body: audioBlob,
      });

      if (!response.ok) {
        const errText = await response.text();
        console.error("Azure Speech Error:", errText);
        throw new Error(
          `Azure Cognitive Speech failed (HTTP ${response.status}): ${errText || response.statusText}`
        );
      }

      const data = await response.json();
      if (data.RecognitionStatus === "Success") {
        return data.DisplayText || "";
      } else {
        throw new Error(`Azure Speech recognition status: ${data.RecognitionStatus}`);
      }
    },
    [settings]
  );

  const transcribe = useCallback(
    async (audioBlob: Blob, engine: EngineChoice): Promise<string> => {
      setTranscribing(true);
      setError(null);

      try {
        let text = "";
        if (engine === "azure-openai") {
          text = await transcribeWithOpenAi(audioBlob);
        } else {
          text = await transcribeWithCognitiveServices(audioBlob);
        }
        return text;
      } catch (err: any) {
        const errMsg = err?.message || "Transcription failed due to an unknown network error.";
        setError(errMsg);
        throw err;
      } finally {
        setTranscribing(false);
      }
    },
    [transcribeWithOpenAi, transcribeWithCognitiveServices]
  );

  return {
    transcribe,
    transcribing,
    error,
    setError,
  };
}
