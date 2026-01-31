"use client";

import React, { useState, useEffect } from "react";
import { SchemaForm } from "@/components/SchemaForm";
import modelsSchema from "@/schemas/models.schema.json";
import { LLMSettings, OllamaModel, TestResult } from "@/types/models";

// Extract LLMSettings schema from the models schema
const settingsSchema = modelsSchema.definitions.LLMSettings;

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://127.0.0.1:8000";

export default function SettingsPage() {
  // Settings will be loaded from the backend, which uses schema defaults.
  // These frontend defaults should match the defaults in schemas/models.schema.json
  const [settings, setSettings] = useState<LLMSettings>({
    backend: "cloud",
    cloud_base_url: "https://openrouter.ai/api/v1",
    cloud_api_key: "",
    cloud_model: "openai/gpt-oss-120b",
    ollama_base_url: "http://127.0.0.1:11434",
    ollama_model: "qwen2.5:7b",
    llm_connection_ready: false,
  } as LLMSettings);
  
  const [initialSettings, setInitialSettings] = useState<LLMSettings | null>(null);
  const [ollamaModels, setOllamaModels] = useState<OllamaModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<TestResult | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [needsRecheck, setNeedsRecheck] = useState(false);

  // Load settings on mount
  useEffect(() => {
    async function loadSettings() {
      try {
        const res = await fetch(`${BACKEND_URL}/settings`);
        if (res.ok) {
          const data = await res.json();
          setSettings(data);
          setInitialSettings(data);
          setNeedsRecheck(false);
        }
      } catch (e) {
        console.error("Failed to load settings:", e);
      } finally {
        setLoading(false);
      }
    }
    loadSettings();
  }, []);

  // Detect changes in critical fields and set needsRecheck flag
  useEffect(() => {
    if (!initialSettings) return;
    
    const hasChanges = 
      settings.cloud_api_key !== initialSettings.cloud_api_key ||
      settings.cloud_base_url !== initialSettings.cloud_base_url ||
      settings.ollama_base_url !== initialSettings.ollama_base_url;
    
    setNeedsRecheck(hasChanges);
  }, [settings, initialSettings]);

  // Load Ollama models when backend is ollama
  useEffect(() => {
    async function loadOllamaModels() {
      if (settings.backend !== "ollama") return;
      try {
        const res = await fetch(`${BACKEND_URL}/ollama/models`);
        if (res.ok) {
          const data = await res.json();
          setOllamaModels(data);
        }
      } catch (e) {
        console.error("Failed to load Ollama models:", e);
        setOllamaModels([]);
      }
    }
    loadOllamaModels();
  }, [settings.backend]);

  async function handleSave() {
    setSaving(true);
    setSaveMessage(null);
    setTestResult(null);
    try {
      // If there are unsaved changes, reset the connection ready flag
      const settingsToSave = { ...settings };
      if (needsRecheck) {
        settingsToSave.llm_connection_ready = false;
      }
      
      const res = await fetch(`${BACKEND_URL}/settings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settingsToSave),
      });
      if (res.ok) {
        setSaveMessage("Settings saved successfully!");
        // Update local state with the saved settings
        setSettings(settingsToSave);
        setInitialSettings(settingsToSave);
        setNeedsRecheck(false);
      } else {
        setSaveMessage("Failed to save settings.");
      }
    } catch (e) {
      setSaveMessage("Error saving settings.");
    } finally {
      setSaving(false);
      setTimeout(() => setSaveMessage(null), 3000);
    }
  }

  async function handleTest() {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch(`${BACKEND_URL}/settings/test`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        const data = await res.json();
        setTestResult(data);
        
        // If test was successful, fetch updated settings from backend and clear needsRecheck
        if (data.success) {
          const settingsRes = await fetch(`${BACKEND_URL}/settings`);
          if (settingsRes.ok) {
            const updatedSettings = await settingsRes.json();
            setSettings(updatedSettings);
            setInitialSettings(updatedSettings);
            setNeedsRecheck(false);
          }
        }
      } else {
        setTestResult({ success: false, message: "Test request failed", model: "" });
      }
    } catch (e: any) {
      setTestResult({ success: false, message: e.message || "Connection error", model: "" });
    } finally {
      setTesting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-slate-400">Loading settings...</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col items-center px-lg py-lg">
      <div className="w-full max-w-2xl space-lg">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Settings</h1>
          <p className="mt-sm text-sm text-slate-400">
            Configure your LLM backend for text enrichment.
          </p>
        </div>

        <div className="card space-lg">
          <SchemaForm
            schema={settingsSchema as any}
            value={settings}
            onChange={(val) => setSettings(val as LLMSettings)}
            ollamaModels={ollamaModels}
          />

          {/* Test Result */}
          {testResult && (
            <div
              className={`text-sm px-lg py-sm rounded-lg border ${
                testResult.success
                  ? "bg-emerald-950-40 border-emerald-500-30 text-emerald-300"
                  : "bg-rose-950-40 border-rose-500-30 text-rose-300"
              }`}
            >
              <p className="font-medium">{testResult.success ? "✓ Success" : "✗ Failed"}</p>
              <p className="mt-sm text-xs opacity-80">{testResult.message}</p>
            </div>
          )}

          {/* Save Message */}
          {saveMessage && (
            <div className="text-sm px-lg py-sm rounded-lg border bg-sky-950-40 border-sky-500-30 text-sky-300">
              {saveMessage}
            </div>
          )}

          {/* Status Indicator */}
          <div className="flex items-center gap-sm">
            <span className="text-xs text-slate-400">Connection Status:</span>
            <span
              className={`inline-block w-2 h-2 rounded-full ${
                settings.llm_connection_ready ? "bg-emerald-500" : "bg-rose-500"
              }`}
              title={settings.llm_connection_ready ? "LLM connection ready" : "LLM connection not ready"}
            />
            <span className="text-xs text-slate-400">
              {settings.llm_connection_ready ? "Ready" : "Not ready"}
            </span>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-sm pt-sm">
            <button
              className={`primary ${needsRecheck ? "border-2 border-yellow-500 bg-yellow-950-20" : ""}`}
              onClick={handleTest}
              disabled={testing}
              title={needsRecheck ? "Settings changed - test connection again" : ""}
            >
              {testing ? "Testing..." : "Test Connection"}
            </button>
            <button className="primary" onClick={handleSave} disabled={saving}>
              {saving ? "Saving..." : "Save Settings"}
            </button>
          </div>
        </div>

        <p className="text-xs text-slate-500 text-center">
          Settings are stored locally and persist across app restarts.
        </p>
      </div>
    </div>
  );
}
