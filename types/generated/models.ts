// THIS FILE IS GENERATED - DO NOT EDIT MANUALLY
// Generated from schemas/models.schema.json

export type Models = Enriched | Message | SearchRequest | SearchResult | OllamaModel | TestResult | LLMSettings;
/**
 * Choose between a cloud-based provider (OpenRouter, OpenAI) or a local Ollama instance.
 */
export type LLMBackend = "cloud" | "ollama";
/**
 * Common URLs: openrouter.ai/api/v1, api.openai.com/v1, api.groq.com/openai/v1
 */
export type APIBaseURL = string;
/**
 * Your secret API key for the cloud provider.
 */
export type APIKey = string;
/**
 * Model identifier (e.g., openai/gpt-4o-mini). Check your provider's documentation.
 */
export type Model = string;
/**
 * The local address where your Ollama server is running.
 */
export type OllamaURL = string;
/**
 * Select from your installed Ollama models or enter manually.
 */
export type Model1 = string;
/**
 * Whether the LLM backend has been successfully tested
 */
export type LLMConnectionReady = boolean;

/**
 * Enriched content with highlights and summary
 */
export interface Enriched {
  /**
   * Key highlights from the content
   */
  highlights: string[];
  /**
   * Summary of the content
   */
  summary: string;
  [k: string]: unknown;
}
/**
 * A recorded voice message with enriched metadata
 */
export interface Message {
  /**
   * Unique message identifier
   */
  id: number;
  /**
   * When the message was recorded
   */
  timestamp: string;
  /**
   * Transcribed text of the message
   */
  raw_text: string;
  /**
   * Detected language of the message (en, de, or other)
   */
  language?: string;
  enriched: Enriched;
  [k: string]: unknown;
}
/**
 * A search query request
 */
export interface SearchRequest {
  /**
   * The search query string
   */
  query: string;
  /**
   * Search mode: semantic for meaning-based, keyword for exact matches
   */
  mode?: "semantic" | "keyword";
  [k: string]: unknown;
}
/**
 * A result from a search query
 */
export interface SearchResult {
  /**
   * Unique result identifier
   */
  id: number;
  /**
   * Relevance score (0-1), null if not applicable
   */
  score?: number | null;
  /**
   * The matched text content
   */
  raw_text: string;
  /**
   * Detected language of the message
   */
  language?: string | null;
  /**
   * Summary of the matched content
   */
  summary?: string | null;
  /**
   * When the original message was recorded
   */
  timestamp?: string | null;
  [k: string]: unknown;
}
/**
 * Information about an available Ollama model
 */
export interface OllamaModel {
  /**
   * Model name identifier
   */
  name: string;
  /**
   * Model size in bytes
   */
  size?: number | null;
  /**
   * Last modification timestamp
   */
  modified_at?: string | null;
  [k: string]: unknown;
}
/**
 * Result of a model connectivity test
 */
export interface TestResult {
  /**
   * Whether the test passed
   */
  success: boolean;
  /**
   * Test result message
   */
  message: string;
  /**
   * Model that was tested
   */
  model: string;
  [k: string]: unknown;
}
/**
 * User-configurable LLM settings
 */
export interface LLMSettings {
  backend: LLMBackend;
  cloud_base_url?: APIBaseURL;
  cloud_api_key?: APIKey;
  cloud_model?: Model;
  ollama_base_url?: OllamaURL;
  ollama_model?: Model1;
  llm_connection_ready?: LLMConnectionReady;
  [k: string]: unknown;
}

