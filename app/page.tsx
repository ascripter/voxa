"use client";

import React, { useState, useMemo } from "react";
import { Message } from "@/types/models";

/**
 * Renders text with highlighted portions wrapped in <mark> tags.
 * Searches for each highlight string in the text and wraps matches.
 */
function HighlightedText({ text, highlights }: { text: string; highlights: string[] }) {
  const parts = useMemo(() => {
    if (!highlights || highlights.length === 0) {
      return [{ text, isHighlight: false }];
    }

    // Sort highlights by length (longest first) to avoid partial matches
    const sortedHighlights = [...highlights].sort((a, b) => b.length - a.length);
    
    // Build a map of positions to highlight
    const highlightRanges: Array<{ start: number; end: number }> = [];
    
    for (const highlight of sortedHighlights) {
      if (!highlight) continue;
      const lowerText = text.toLowerCase();
      const lowerHighlight = highlight.toLowerCase();
      let searchStart = 0;
      
      while (searchStart < text.length) {
        const idx = lowerText.indexOf(lowerHighlight, searchStart);
        if (idx === -1) break;
        
        const end = idx + highlight.length;
        // Check if this range overlaps with existing ranges
        const overlaps = highlightRanges.some(
          r => (idx >= r.start && idx < r.end) || (end > r.start && end <= r.end)
        );
        
        if (!overlaps) {
          highlightRanges.push({ start: idx, end });
        }
        searchStart = idx + 1;
      }
    }
    
    // Sort ranges by start position
    highlightRanges.sort((a, b) => a.start - b.start);
    
    // Build parts array
    const result: Array<{ text: string; isHighlight: boolean }> = [];
    let lastEnd = 0;
    
    for (const range of highlightRanges) {
      if (range.start > lastEnd) {
        result.push({ text: text.slice(lastEnd, range.start), isHighlight: false });
      }
      result.push({ text: text.slice(range.start, range.end), isHighlight: true });
      lastEnd = range.end;
    }
    
    if (lastEnd < text.length) {
      result.push({ text: text.slice(lastEnd), isHighlight: false });
    }
    
    return result.length > 0 ? result : [{ text, isHighlight: false }];
  }, [text, highlights]);

  return (
    <>
      {parts.map((part, idx) =>
        part.isHighlight ? (
          <mark key={idx}>{part.text}</mark>
        ) : (
          <span key={idx}>{part.text}</span>
        )
      )}
    </>
  );
}

export default function HomePage() {
  const [isRecording, setIsRecording] = useState(false);
  const [current, setCurrent] = useState<Message | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [llmReady, setLlmReady] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState(true);

  // Load LLM connection status on mount
  React.useEffect(() => {
    async function loadLlmStatus() {
      try {
        const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://127.0.0.1:8000";
        const res = await fetch(`${BACKEND_URL}/settings`);
        if (res.ok) {
          const data = await res.json();
          setLlmReady(data.llm_connection_ready ?? false);
        }
      } catch (e) {
        console.error("Failed to load LLM status:", e);
        setLlmReady(false);
      } finally {
        setLoadingStatus(false);
      }
    }
    loadLlmStatus();
  }, []);

  async function toggleRecording() {
    setError(null);
    
    // Check if LLM is ready before allowing START recording
    if (!isRecording && !llmReady) {
      setError("Configure LLM settings first");
      return;
    }
    
    try {
      if (!isRecording) {
        setIsRecording(true);
        await fetch("/api/record", { method: "POST", body: JSON.stringify({ action: "start" }) });
      } else {
        setIsRecording(false);
        const res = await fetch("/api/record", {
          method: "POST",
          body: JSON.stringify({ action: "stop" })
        });
        if (!res.ok) {
          throw new Error(`Backend error: ${res.status}`);
        }
        const data = await res.json();
        setCurrent(data);
      }
    } catch (e: any) {
      console.error(e);
      setError(e.message ?? "Unexpected error");
      setIsRecording(false);
    }
  }

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-lg py-lg">
      <div className="w-full max-w-3xl space-lg">
        <div className="flex items-center justify-between">
          <div>
            <div className="pill">
              <span className="accent">vox∴ink</span>
              <span>voice → enriched text</span>
            </div>
            <h1 className="mt-lg text-xl font-semibold tracking-tight">
              Capture a thought. Let the ink structure it.
            </h1>
            <p className="mt-sm text-sm text-slate-400">
              Press the global hotkey or use the button below. Speak, pause, and receive
              highlighted key lines plus a tight summary.
            </p>
          </div>
        </div>

        <div className="card space-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-400">
                Recording pipeline
              </p>
              <p className="text-sm text-slate-300 mt-sm">
                Voice → transcription → highlighting → summary → archive.
              </p>
            </div>
            <div className="flex items-center gap-md">
              {/* LLM Connection Status Indicator */}
              <div className="flex items-center gap-sm">
                <span
                  className={`inline-block w-2 h-2 rounded-full ${
                    llmReady ? "bg-emerald-500" : "bg-rose-500"
                  }`}
                  title={llmReady ? "LLM connection ready" : "LLM connection not ready"}
                />
                <span className="text-xs text-slate-400">
                  {llmReady ? "Ready" : "Not ready"}
                </span>
              </div>
              <button
                className="primary"
                onClick={toggleRecording}
                disabled={!llmReady && !isRecording}
                title={!llmReady && !isRecording ? "Configure LLM settings first" : ""}
              >
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: "999px",
                    backgroundColor: isRecording ? "#f97316" : "#22c55e",
                    boxShadow: isRecording
                      ? "0 0 0 6px rgba(248, 113, 113, 0.25)"
                      : "0 0 0 0 transparent"
                  }}
                />
                {isRecording ? "Stop capture" : "Start capture"}
              </button>
            </div>
          </div>

          {error && (
            <p className="text-xs text-rose-300 border border-rose-500-30 rounded-md px-md py-md bg-rose-950-40">
              {error}
            </p>
          )}

          {!current && !error && (
            <p className="text-sm text-slate-400">
              No capture yet. Use <span className="accent">Ctrl+Space</span> or the button above
              to record your first thought.
            </p>
          )}

          {current && (
            <div className="mt-sm space-lg">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                  Transcript
                </p>
                {current.language && (
                  <span className="text-xs px-md py-sm rounded-full bg-slate-700 text-slate-300">
                    {current.language === "en" ? "English" : current.language === "de" ? "German" : current.language}
                  </span>
                )}
              </div>
              <p className="mt-sm text-sm leading-relaxed text-slate-100">
                <HighlightedText 
                  text={current.raw_text} 
                  highlights={current.enriched?.highlights || []} 
                />
              </p>
              <div>
                <p className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                  Summary
                </p>
                <p className="mt-sm text-sm leading-relaxed text-slate-100">
                  {current.enriched?.summary || "No summary yet."}
                </p>
              </div>
            </div>
          )}
        </div>

        <p className="text-xs text-slate-500 text-center">
          Search and history live under the <span className="text-sky-300"><a href="/search">/search</a></span> view.
        </p>
      </div>
    </div>
  );
}

