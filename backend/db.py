import json
import sqlite3
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Tuple, Optional

import lancedb
from sentence_transformers import SentenceTransformer

from generated_models import Message, Enriched, SearchResult, LLMSettings


DB_PATH = Path("data/vox_ink.db")
DB_PATH.parent.mkdir(parents=True, exist_ok=True)

SQLITE_CONN = sqlite3.connect(DB_PATH, check_same_thread=False)
SQLITE_CONN.execute(
    """
CREATE TABLE IF NOT EXISTS messages_highlights (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    message_id INTEGER NOT NULL,
    order_idx INTEGER NOT NULL,
    highlight TEXT NOT NULL,

    CONSTRAINT fk_messages
      FOREIGN KEY (message_id)
      REFERENCES messages(id)
  )
  """
)
SQLITE_CONN.execute(
    """
  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp TEXT NOT NULL,
    raw_text TEXT NOT NULL,
    language TEXT,
    summary TEXT
  )
  """
)

# Settings table for LLM configuration
SQLITE_CONN.execute(
    """
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  )
  """
)
SQLITE_CONN.commit()


def _seed_default_settings():
    """
    Seed the database with default LLM settings from the schema.
    This ensures the database always has complete settings on first run.
    """
    from models import get_schema_defaults

    defaults = get_schema_defaults()
    cur = SQLITE_CONN.cursor()

    # Only insert defaults if the settings table is empty
    cur.execute("SELECT COUNT(*) FROM settings WHERE key LIKE 'llm_%'")
    count = cur.fetchone()[0]

    if count == 0:
        # Insert all defaults
        for key, value in defaults.items():
            if value is not None:
                db_key = f"llm_{key}"
                cur.execute(
                    "INSERT INTO settings (key, value) VALUES (?, ?)", (db_key, str(value))
                )
        SQLITE_CONN.commit()


# Seed default settings on module import
_seed_default_settings()

# Simple keyword search via LIKE for MVP (FTS can be added later).


LANCEDB_DIR = Path("data/lancedb")
LANCEDB_DIR.mkdir(parents=True, exist_ok=True)
LDB = lancedb.connect(str(LANCEDB_DIR))

if "messages" not in LDB.table_names():
    LDB.create_table("messages", data=[{"id": 0, "language": "en", "vector": [0.0] * 384}])
    # Remove boot row so we start clean.
    tbl_boot = LDB.open_table("messages")
    tbl_boot.delete("id = 0")

VEC_TABLE = LDB.open_table("messages")
EMBEDDER = SentenceTransformer("all-MiniLM-L6-v2")


class MessageStore:
    def save(
        self, text: str, enriched: Dict[str, Any], language: Optional[str] = None
    ) -> Tuple[int, Message]:
        ts = datetime.utcnow().isoformat()
        summary = enriched.get("summary", "")
        highlights = enriched.get("highlights", [])

        cur = SQLITE_CONN.cursor()
        cur.execute(
            "INSERT INTO messages (timestamp, raw_text, language, summary) VALUES (?, ?, ?, ?)",
            (ts, text, language, summary),
        )
        for idx, hl in enumerate(highlights):
            cur.execute(
                "INSERT INTO messages_highlights (message_id, order_idx, highlight) VALUES (?, ?, ?)",
                (cur.lastrowid, idx, hl),
            )
        SQLITE_CONN.commit()
        msg_id = cur.lastrowid or 1

        vector = EMBEDDER.encode(text).tolist()
        VEC_TABLE.add([{"id": msg_id, "language": language, "vector": vector}])

        msg = Message(
            id=msg_id,
            timestamp=datetime.fromisoformat(ts),
            raw_text=text,
            language=language,
            enriched=Enriched(highlights=highlights, summary=summary),
        )
        return msg_id, msg

    def get_most_recent_language(self) -> str | None:
        """Get the language of the most recent message."""
        cur = SQLITE_CONN.cursor()
        cur.execute("SELECT language FROM messages ORDER BY timestamp DESC LIMIT 1")
        row = cur.fetchone()
        return row[0] if row else None

    def search(self, query: str, mode: str) -> List[SearchResult]:
        if mode == "keyword":
            return self._search_keyword(query)
        return self._search_semantic(query)

    def _search_keyword(self, query: str) -> List[SearchResult]:
        q = f"%{query}%"
        cur = SQLITE_CONN.cursor()
        cur.execute(
            "SELECT id, timestamp, raw_text, language, summary FROM messages WHERE raw_text LIKE ? OR summary LIKE ? ORDER BY timestamp DESC LIMIT 20",
            (q, q),
        )
        rows = cur.fetchall()
        return [
            SearchResult(
                id=row[0],
                timestamp=datetime.fromisoformat(row[1]),
                raw_text=row[2],
                language=row[3],
                summary=row[4],
                score=None,
            )
            for row in rows
        ]

    def _search_semantic(self, query: str) -> List[SearchResult]:
        vec = EMBEDDER.encode(query).tolist()
        results = VEC_TABLE.search(vec).limit(10).to_list()
        if not results:
            return []

        ids = [r["id"] for r in results]
        scores = {r["id"]: float(r.get("_distance", 0.0)) for r in results}

        placeholders = ",".join("?" for _ in ids)
        cur = SQLITE_CONN.cursor()
        cur.execute(
            f"SELECT id, timestamp, raw_text, language, summary FROM messages WHERE id IN ({placeholders})",
            ids,
        )
        rows = cur.fetchall()

        out: List[SearchResult] = []
        for row in rows:
            msg_id = row[0]
            # LanceDB distance is often L2; convert to a simple inverse similarity-ish for display.
            dist = scores.get(msg_id, 0.0)
            score = max(0.0, 1.0 / (1.0 + dist))
            out.append(
                SearchResult(
                    id=msg_id,
                    timestamp=datetime.fromisoformat(row[1]),
                    raw_text=row[2],
                    language=row[3],
                    summary=row[4],
                    score=score,
                )
            )
        # Sort by score desc
        out.sort(key=lambda r: (r.score or 0.0), reverse=True)
        return out


def get_llm_settings() -> LLMSettings:
    """
    Load LLM settings from database, falling back to schema defaults.
    """
    cur = SQLITE_CONN.cursor()
    cur.execute("SELECT key, value FROM settings WHERE key LIKE 'llm_%'")
    rows = cur.fetchall()
    db_settings = {row[0]: row[1] for row in rows}

    # Build settings with priority: DB > schema defaults
    # Only pass values that exist in the database; Pydantic will use defaults for missing fields
    settings_kwargs = {"backend": db_settings.get("llm_backend", "cloud").lower()}

    # Add optional fields only if they exist in the database and have a value
    if "llm_cloud_base_url" in db_settings and db_settings["llm_cloud_base_url"]:
        settings_kwargs["cloud_base_url"] = db_settings["llm_cloud_base_url"]
    if "llm_cloud_api_key" in db_settings and db_settings["llm_cloud_api_key"]:
        settings_kwargs["cloud_api_key"] = db_settings["llm_cloud_api_key"]
    if "llm_cloud_model" in db_settings and db_settings["llm_cloud_model"]:
        settings_kwargs["cloud_model"] = db_settings["llm_cloud_model"]
    if "llm_ollama_base_url" in db_settings and db_settings["llm_ollama_base_url"]:
        settings_kwargs["ollama_base_url"] = db_settings["llm_ollama_base_url"]
    if "llm_ollama_model" in db_settings and db_settings["llm_ollama_model"]:
        settings_kwargs["ollama_model"] = db_settings["llm_ollama_model"]
    if "llm_connection_ready" in db_settings:
        # Convert string "True"/"False" to boolean
        settings_kwargs["llm_connection_ready"] = (
            db_settings["llm_connection_ready"].lower() == "true"
        )

    return LLMSettings(**settings_kwargs)


def save_llm_settings(settings: LLMSettings) -> None:
    """
    Persist LLM settings to database.
    """
    cur = SQLITE_CONN.cursor()

    # Always save the backend (required field)
    cur.execute(
        "INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)",
        ("llm_backend", settings.backend),
    )

    # Only save optional fields if they have a value
    # If a field is None or empty, delete it from the database so defaults are used
    optional_fields = [
        ("llm_cloud_base_url", settings.cloud_base_url),
        ("llm_cloud_api_key", settings.cloud_api_key),
        ("llm_cloud_model", settings.cloud_model),
        ("llm_ollama_base_url", settings.ollama_base_url),
        ("llm_ollama_model", settings.ollama_model),
    ]

    for key, value in optional_fields:
        if value:
            cur.execute(
                "INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)", (key, str(value))
            )
        else:
            # Delete the key if the value is empty/None
            cur.execute("DELETE FROM settings WHERE key = ?", (key,))

    # Save the connection ready flag
    cur.execute(
        "INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)",
        ("llm_connection_ready", str(settings.llm_connection_ready)),
    )

    SQLITE_CONN.commit()
