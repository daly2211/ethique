"""Plagiarism Checker API: a small FastAPI app with a SQLite reference library."""

from __future__ import annotations

import json
import sqlite3
from datetime import date
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from samples import SAMPLE_DOCUMENTS
from similarity import analyze, split_passages, tokenize

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "data" / "library.db"
STATIC_DIR = BASE_DIR / "static"

app = FastAPI(title="Plagiarism Checker")


def db() -> sqlite3.Connection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with db() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS documents (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                text TEXT NOT NULL,
                passages TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )


init_db()


class DocumentIn(BaseModel):
    title: str = ""
    text: str


class CheckIn(BaseModel):
    text: str


def insert_document(title: str, text: str) -> dict:
    passages = split_passages(text)
    with db() as conn:
        cursor = conn.execute(
            "INSERT INTO documents (title, text, passages, created_at) VALUES (?, ?, ?, ?)",
            (title, text, json.dumps(passages), date.today().isoformat()),
        )
        doc_id = cursor.lastrowid
    return {"id": doc_id, "title": title, "word_count": len(tokenize(text)), "created_at": date.today().isoformat()}


def list_documents() -> list[dict]:
    with db() as conn:
        rows = conn.execute("SELECT id, title, text, created_at FROM documents ORDER BY id DESC").fetchall()
    return [
        {
            "id": row["id"],
            "title": row["title"],
            "word_count": len(tokenize(row["text"])),
            "created_at": row["created_at"],
        }
        for row in rows
    ]


def load_documents_for_analysis() -> list[dict]:
    with db() as conn:
        rows = conn.execute("SELECT id, title, text, passages FROM documents ORDER BY id").fetchall()
    return [
        {
            "id": row["id"],
            "title": row["title"],
            "text": row["text"],
            "passages": json.loads(row["passages"]),
        }
        for row in rows
    ]


@app.get("/")
def index():
    return FileResponse(STATIC_DIR / "index.html")


app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


@app.get("/api/library")
def get_library():
    return {"documents": list_documents()}


@app.post("/api/library", status_code=201)
def add_document(payload: DocumentIn):
    text = payload.text.strip()
    title = payload.title.strip() or "Untitled document"
    if len(tokenize(text)) < 3:
        raise HTTPException(status_code=400, detail="Document text needs at least a few words.")
    return insert_document(title, text)


@app.delete("/api/library/{doc_id}")
def delete_document(doc_id: int):
    with db() as conn:
        cursor = conn.execute("DELETE FROM documents WHERE id = ?", (doc_id,))
    if cursor.rowcount == 0:
        raise HTTPException(status_code=404, detail="Document not found.")
    return {"deleted": doc_id}


@app.post("/api/library/samples")
def add_samples():
    existing = {doc["title"] for doc in list_documents()}
    added = 0
    for title, text in SAMPLE_DOCUMENTS:
        if title not in existing:
            insert_document(title, text)
            added += 1
    return {"added": added, "documents": list_documents()}


@app.post("/api/check")
def check_text(payload: CheckIn):
    text = payload.text.strip()
    if len(tokenize(text)) < 3:
        raise HTTPException(status_code=400, detail="Add some text to check.")
    documents = load_documents_for_analysis()
    if not documents:
        raise HTTPException(
            status_code=400,
            detail="The reference library is empty. Add documents in the Reference library tab first.",
        )
    return analyze(text, documents)
