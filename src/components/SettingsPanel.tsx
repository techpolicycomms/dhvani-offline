import React, { useState } from "react";
import { X, Lock, ShieldCheck, Cpu } from "lucide-react";
import type { AzureSettings, EngineChoice } from "../types";

interface SettingsPanelProps {
  settings: AzureSettings;
  onSave: (settings: AzureSettings) => Promise<void>;
  onClose: () => void;
}

export function SettingsPanel({ settings, onSave, onClose }: SettingsPanelProps) {
  const [azureOpenAiKey, setAzureOpenAiKey] = useState(settings.azureOpenAiKey);
  const [azureOpenAiEndpoint, setAzureOpenAiEndpoint] = useState(settings.azureOpenAiEndpoint);
  const [azureOpenAiDeployment, setAzureOpenAiDeployment] = useState(settings.azureOpenAiDeployment);
  const [azureSpeechKey, setAzureSpeechKey] = useState(settings.azureSpeechKey);
  const [azureSpeechRegion, setAzureSpeechRegion] = useState(settings.azureSpeechRegion);
  const [defaultEngine, setDefaultEngine] = useState<EngineChoice>(settings.defaultEngine);
  const [autoPruneAudio, setAutoPruneAudio] = useState(settings.autoPruneAudio);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        azureOpenAiKey,
        azureOpenAiEndpoint,
        azureOpenAiDeployment,
        azureSpeechKey,
        azureSpeechRegion,
        defaultEngine,
        autoPruneAudio,
      });
      onClose();
    } catch (err) {
      console.error(err);
      alert("Failed to save settings locally.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="editor-overlay">
      <div className="editor-sheet">
        <div className="editor-header">
          <div className="logo-container">
            <Cpu className="text-accent-cyan" size={20} />
            <h2 className="logo-text" style={{ fontSize: "1.1rem" }}>Local API Settings</h2>
          </div>
          <button onClick={onClose} className="icon-btn" aria-label="Close settings">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="editor-body" style={{ gap: "24px" }}>
          <div className="alert-banner" style={{ background: "rgba(69, 243, 255, 0.08)", border: "1px solid rgba(69, 243, 255, 0.2)", color: "var(--accent-cyan)", display: "flex", gap: "10px", alignItems: "flex-start" }}>
            <Lock size={16} className="shrink-0" style={{ marginTop: "2px" }} />
            <div>
              <p style={{ fontWeight: 600, marginBottom: "2px" }}>Zero Cloud Interception</p>
              <p style={{ opacity: 0.8, fontSize: "0.8rem" }}>
                All keys are stored securely in your phone's sandbox. Requests are sent directly to your Microsoft Azure tenant.
              </p>
            </div>
          </div>

          <div className="settings-section">
            <div className="settings-card">
              <h3 className="settings-card-title">Default Engine</h3>
              <div className="form-group">
                <label className="form-label">Transcription Service</label>
                <select
                  value={defaultEngine}
                  onChange={(e) => setDefaultEngine(e.target.value as EngineChoice)}
                  className="form-select"
                >
                  <option value="azure-openai">Azure OpenAI (4o Transcribe/Diarize)</option>
                  <option value="azure-speech">Azure Cognitive Speech (Alternative)</option>
                </select>
              </div>

              <div className="switch-group">
                <label className="form-label" style={{ cursor: "pointer" }}>
                  Auto-Prune Audio Blobs
                  <span style={{ display: "block", fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "2px", fontWeight: "normal" }}>
                    Deletes local raw audio files immediately after successful transcription to conserve phone disk space.
                  </span>
                </label>
                <input
                  type="checkbox"
                  checked={autoPruneAudio}
                  onChange={(e) => setAutoPruneAudio(e.target.checked)}
                  style={{ width: "20px", height: "20px", cursor: "pointer" }}
                />
              </div>
            </div>

            <div className="settings-card">
              <h3 className="settings-card-title">Azure OpenAI Config</h3>
              
              <div className="form-group">
                <label className="form-label">API Key</label>
                <input
                  type="password"
                  placeholder="Paste Azure OpenAI Key"
                  value={azureOpenAiKey}
                  onChange={(e) => setAzureOpenAiKey(e.target.value)}
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Endpoint Endpoint</label>
                <input
                  type="url"
                  placeholder="https://your-resource.openai.azure.com/"
                  value={azureOpenAiEndpoint}
                  onChange={(e) => setAzureOpenAiEndpoint(e.target.value)}
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Deployment Name</label>
                <input
                  type="text"
                  placeholder="gpt-4o-transcribe-diarize"
                  value={azureOpenAiDeployment}
                  onChange={(e) => setAzureOpenAiDeployment(e.target.value)}
                  className="form-input"
                />
              </div>
            </div>

            <div className="settings-card">
              <h3 className="settings-card-title">Azure Speech Config</h3>

              <div className="form-group">
                <label className="form-label">Subscription Key</label>
                <input
                  type="password"
                  placeholder="Paste Azure Cognitive Speech Key"
                  value={azureSpeechKey}
                  onChange={(e) => setAzureSpeechKey(e.target.value)}
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Speech Region</label>
                <input
                  type="text"
                  placeholder="eastus (or westeurope, etc.)"
                  value={azureSpeechRegion}
                  onChange={(e) => setAzureSpeechRegion(e.target.value)}
                  className="form-input"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="primary-btn"
            disabled={saving}
            style={{ marginTop: "10px", marginBottom: "20px" }}
          >
            {saving ? (
              <div className="spinner" />
            ) : (
              <>
                <ShieldCheck size={18} />
                Save Settings Locally
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
