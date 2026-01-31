import json
from pathlib import Path


# Import all generated models
from generated_models import (
    Enriched,
    Message,
    SearchRequest,
    SearchResult,
    OllamaModel,
    TestResult,
    LLMSettings,
)

# Re-export for backward compatibility
__all__ = [
    "Enriched",
    "Message",
    "SearchRequest",
    "SearchResult",
    "OllamaModel",
    "TestResult",
    "LLMSettings",
]


def get_schema_defaults():
    schema_path = Path(__file__).parent.parent / "schemas" / "models.schema.json"
    if not schema_path.exists():
        return {}
    with open(schema_path, "r") as f:
        schema = json.load(f)
    definitions = schema.get("definitions", {})
    llm_settings = definitions.get("LLMSettings", {})
    return {k: v.get("default") for k, v in llm_settings.get("properties", {}).items()}
