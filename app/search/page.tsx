"use client";

import React, { useState } from "react";
import { SearchResult } from "@/types/generated/models";

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<"semantic" | "keyword">("semantic");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function performSearch(e: any) {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, mode })
      });
      if (!res.ok) throw new Error(`Backend error: ${res.status}`);
      const data = await res.json();
      setResults(data.results ?? []);
    } catch (e: any) {
      console.error(e);
      setError(e.message ?? "Unexpected error");
    } finally {
      setLoading(false);
    }
  }

  function formatDate(timestamp: string | null | undefined): string {
    if (!timestamp) return "";
    try {
      return new Date(timestamp).toLocaleString();
    } catch {
      return timestamp;
    }
  }

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-lg py-lg">
      <div className="w-full max-w-4xl space-lg">
        <div className="pill">
          <span className="text-light">Archive</span>
          <span>semantic + keyword search</span>
        </div>
        <h1 className="text-lg font-semibold tracking-tight">Find what you once said.</h1>
        <p className="text-sm text-slate-400 max-w-xl">
          Search over your transcribed thoughts. Use plain keywords or semantic queries like
          &quot;the idea about the meeting follow-up email&quot;.
        </p>

        <form onSubmit={performSearch} className="card space-lg">
          <div className="flex gap-sm items-center">
            <input
              value={query}
              onChange={(e: any) => setQuery(e.target.value)}
              className="flex-1 bg-slate-900-60 border border-slate-600-40 rounded-full px-lg py-sm text-sm text-slate-50 outline-none focus:border-sky-400"
              placeholder="Type a thought fragment, keyword, or natural language query…"
            />
            <button className="primary" type="submit" disabled={loading}>
              {loading ? "Searching…" : "Search"}
            </button>
          </div>
          <div className="flex gap-sm text-xs text-slate-400">
            <button
              type="button"
              onClick={() => setMode("semantic")}
              className={`px-md py-md rounded-full border ${
                mode === "semantic"
                  ? "border-sky-400 text-sky-300"
                  : "border-slate-600 text-slate-400"
              }`}
            >
              Semantic
            </button>
            <button
              type="button"
              onClick={() => setMode("keyword")}
              className={`px-md py-md rounded-full border ${
                mode === "keyword"
                  ? "border-sky-400 text-sky-300"
                  : "border-slate-600 text-slate-400"
              }`}
            >
              Keyword
            </button>
          </div>
          {error && (
            <p className="text-xs text-rose-300 border border-rose-500-30 rounded-md px-md py-md bg-rose-950-40">
              {error}
            </p>
          )}
        </form>

        <div className="space-lg">
          {results.length === 0 && !loading && (
            <p className="text-xs text-slate-500">
              No results yet. Your previous captures will appear here once stored.
            </p>
          )}
          {results.map(r => (
            <div key={r.id} className="card space-lg">
              <div className="flex justify-between items-start">
                <div className="flex flex-col gap-sm">
                  <span className="text-xs text-slate-500">ID #{r.id}</span>
                  {r.timestamp && (
                    <span className="text-xs text-slate-500">{formatDate(r.timestamp)}</span>
                  )}
                </div>
                <div className="flex gap-sm items-center">
                  {r.language && (
                    <span className="text-xs px-md py-sm rounded-full bg-slate-700 text-slate-300">
                      {r.language === "en" ? "English" : r.language === "de" ? "German" : r.language}
                    </span>
                  )}
                  {typeof r.score === "number" && (
                    <span className="text-xs text-slate-500">score {(r.score * 100).toFixed(1)}%</span>
                  )}
                </div>
              </div>
              <p className="text-sm text-slate-200">{r.raw_text}</p>
              {r.summary && (
                <p className="text-xs text-slate-400 border-t border-slate-700-50 pt-sm">
                  {r.summary}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

