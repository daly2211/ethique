# Plagiarism Checker

A small plagiarism detection tool for a class project. It compares a submitted text against a reference library and reports how similar it is, with the passages that matched.

## Run

Windows (PowerShell):

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app:app --port 8000
```

macOS / Linux:

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m uvicorn app:app --port 8000
```

Open http://localhost:8000. Go to **Reference library** and click **Load sample documents** for a quick demo, then paste a text on the **Check** tab. Interactive API docs are at http://localhost:8000/docs.

## How it works

- **Library.** Reference documents are stored in SQLite (`data/library.db`, created on first run). Text is compared word by word after lowercasing and splitting on non-alphanumeric characters, so accents and non-English text (the samples include French) work without extra setup.
- **Document score.** For each library document: `0.6 × TF-IDF cosine (lexical) + 0.4 × word 3-shingle containment (sequence)`. Both components are shown under each source.
- **Passage matching.** Every text is split into sentences. Each submitted sentence is compared with every library sentence using `0.5 × bag-of-words cosine + 0.5 × 3-shingle containment`. Sentences scoring at or above `0.40` are listed as matched passages with the best source sentence.
- **Verdict.** The overall score is the highest score found, either a whole-document score or a passage match. Below 20%: low similarity. 20% to 45%: partial similarity. 45% and above: high similarity. Scores are signals for review, not proof of plagiarism.

## Project documents

- `docs/rapport.pdf` – project report in French (8 pages, A4). Source: `docs/rapport.html`.
- `docs/presentation.pdf` – 10-slide presentation in French (16:9). Source: `docs/presentation.html`, screenshots in `docs/assets/`.
- `docs/demo.mp4` – 1 minute screen demo of the application (1280×720, H.264).

## Files

| File | Purpose |
| --- | --- |
| `app.py` | FastAPI routes, SQLite library, static file serving |
| `similarity.py` | Tokenizer, TF-IDF, shingles, passage matching, verdict |
| `samples.py` | Three sample reference documents |
| `static/index.html` | Single page markup: Check and Reference library views |
| `static/styles.css` | Design tokens and styles |
| `static/app.js` | UI logic, API calls, rendering |
| `.commandcode/design/` | Design system reference (`design-system.md`, `design-system.html`) |
