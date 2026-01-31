"use client";

import React, { useState } from "react";

type FormFieldProps = {
  name: string;
  label: string;
  description?: string;
  type: string;
  value: any;
  onChange: (value: any) => void;
  options?: string[];
  ollamaModels?: Array<{ name: string }>;
  show?: boolean;
};

export function FormField({
  name,
  label,
  description,
  type,
  value,
  onChange,
  options,
  ollamaModels,
  show = true,
}: FormFieldProps) {
  const [showTooltip, setShowTooltip] = useState(false);

  if (!show) return null;

  return (
    <div>
      <label htmlFor={name} className="!\flex items-center gap-sm !\mb-0">
        <span className="text-sm font-medium text-slate-200">
          {label}
        </span>
        {description && (
          <span className="relative inline-flex px-sm tooltip-trigger">
            <span
              className="cursor-help text-slate-500 hover:text-sky-400"
              onMouseEnter={() => setShowTooltip(true)}
              onMouseLeave={() => setShowTooltip(false)}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
            </span>
            {showTooltip && (
              <span className="tooltip">
                {description}
                <span className="tooltip-arrow" />
              </span>
            )}
          </span>
        )}
      </label>

      {type === "toggle-group" && options && (
        <div className="toggle-group">
          {options.map((opt) => (
            <button
              key={opt}
              type="button"
              className={value === opt ? "active" : ""}
              onClick={() => onChange(opt)}
            >
              {opt.charAt(0).toUpperCase() + opt.slice(1)}
            </button>
          ))}
        </div>
      )}

      {type === "text" && (
        <input
          id={name}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full"
        />
      )}

      {type === "password" && (
        <input
          id={name}
          type="password"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full"
        />
      )}

      {type === "model-select" && (
        <div className="flex gap-sm">
          <select
            id={name}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="flex-1"
          >
            <option value="">{ollamaModels && ollamaModels.length > 0 ? "Select a model..." : "No models available"}</option>
            {ollamaModels && ollamaModels.map((model) => (
              <option key={model.name} value={model.name}>
                {model.name}
              </option>
            ))}
          </select>
          <input
            id={`${name}-manual`}
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="flex-1"
            placeholder="or enter manually"
          />
        </div>
      )}
    </div>
  );
}