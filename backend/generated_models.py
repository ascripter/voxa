# THIS FILE IS GENERATED - DO NOT EDIT MANUALLY
# Generated from schemas/models.schema.json

from __future__ import annotations

from datetime import datetime
from enum import StrEnum
from typing import Any, List, Optional

from pydantic import AnyUrl, BaseModel, Field


class Enriched(BaseModel):
    highlights: List[str] = Field(..., description="Key highlights from the content")
    summary: str = Field(..., description="Summary of the content")


class Message(BaseModel):
    id: int = Field(..., description="Unique message identifier")
    timestamp: datetime = Field(..., description="When the message was recorded")
    raw_text: str = Field(..., description="Transcribed text of the message")
    language: Optional[str] = Field(
        None, description="Detected language of the message (en, de, or other)"
    )
    enriched: Enriched


class Mode(StrEnum):
    semantic = "semantic"
    keyword = "keyword"


class SearchRequest(BaseModel):
    query: str = Field(..., description="The search query string")
    mode: Optional[Mode] = Field(
        "semantic",
        description="Search mode: semantic for meaning-based, keyword for exact matches",
    )


class SearchResult(BaseModel):
    id: int = Field(..., description="Unique result identifier")
    score: Optional[float] = Field(
        None, description="Relevance score (0-1), null if not applicable"
    )
    raw_text: str = Field(..., description="The matched text content")
    language: Optional[str] = Field(None, description="Detected language of the message")
    summary: Optional[str] = Field(None, description="Summary of the matched content")
    timestamp: Optional[datetime] = Field(
        None, description="When the original message was recorded"
    )


class OllamaModel(BaseModel):
    name: str = Field(..., description="Model name identifier")
    size: Optional[int] = Field(None, description="Model size in bytes")
    modified_at: Optional[datetime] = Field(None, description="Last modification timestamp")


class TestResult(BaseModel):
    success: bool = Field(..., description="Whether the test passed")
    message: str = Field(..., description="Test result message")
    model: str = Field(..., description="Model that was tested")


class Backend(StrEnum):
    cloud = "cloud"
    ollama = "ollama"


class LLMSettings(BaseModel):
    backend: Backend = Field(
        ...,
        description="Choose between a cloud-based provider (OpenRouter, OpenAI) or a local Ollama instance.",
        title="LLM Backend",
    )
    cloud_base_url: Optional[AnyUrl] = Field(
        "https://openrouter.ai/api/v1",
        description="Common URLs: openrouter.ai/api/v1, api.openai.com/v1, api.groq.com/openai/v1",
        title="API Base URL",
    )
    cloud_api_key: Optional[str] = Field(
        "", description="Your secret API key for the cloud provider.", title="API Key"
    )
    cloud_model: Optional[str] = Field(
        "openai/gpt-oss-120b",
        description="Model identifier (e.g., openai/gpt-4o-mini). Check your provider's documentation.",
        title="Model",
    )
    ollama_base_url: Optional[AnyUrl] = Field(
        "http://127.0.0.1:11434",
        description="The local address where your Ollama server is running.",
        title="Ollama URL",
    )
    ollama_model: Optional[str] = Field(
        "qwen2.5:7b",
        description="Select from your installed Ollama models or enter manually.",
        title="Model",
    )
    llm_connection_ready: Optional[bool] = Field(
        False,
        description="Whether the LLM backend has been successfully tested",
        title="LLM Connection Ready",
    )
