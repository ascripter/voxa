"use client";

import React from "react";
import { FormField } from "./FormField";

type SchemaProperty = {
  type: string;
  title?: string;
  description?: string;
  default?: any;
  enum?: string[];
  "x-ui-type"?: string;
  "x-ui-show-when"?: Record<string, any>;
};

type Schema = {
  properties: Record<string, SchemaProperty>;
  required?: string[];
};

type SchemaFormProps = {
  schema: Schema;
  value: Record<string, any>;
  onChange: (value: Record<string, any>) => void;
  ollamaModels?: Array<{ name: string }>;
};

export function SchemaForm({ schema, value, onChange, ollamaModels }: SchemaFormProps) {
  const handleChange = (key: string, val: any) => {
    onChange({ ...value, [key]: val });
  };

  return (
    <div className="space-lg">
      {Object.entries(schema.properties).map(([key, prop]) => {
        // Handle conditional visibility
        let show = true;
        if (prop["x-ui-show-when"]) {
          show = Object.entries(prop["x-ui-show-when"]).every(
            ([condKey, condVal]) => value[condKey] === condVal
          );
        }

        return (
          <FormField
            key={key}
            name={key}
            label={prop.title || key}
            description={prop.description}
            type={prop["x-ui-type"] || "text"}
            value={value[key] ?? prop.default}
            onChange={(val) => handleChange(key, val)}
            options={prop.enum}
            ollamaModels={ollamaModels}
            show={show}
          />
        );
      })}
    </div>
  );
}
