"""Copies the mentor's private notes to the web app, for the text chat.

src/problems.py is the only place to edit them. Run this after a change:

    uv run python scripts/export_notes.py
"""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / "src"))

from problems import PROBLEMS

TARGET = Path(__file__).parent.parent.parent / "web/lib/mentor/notes.json"


def notes_as_json() -> str:
    notes = {
        p.id: {
            "insight": p.insight,
            "pitfalls": p.pitfalls,
            "hints": p.hint_ladder,
            "optimal": p.optimal,
        }
        for p in PROBLEMS.values()
    }
    return json.dumps(notes, indent=2, ensure_ascii=False) + "\n"


if __name__ == "__main__":
    TARGET.write_text(notes_as_json(), encoding="utf-8")
    print(f"{len(PROBLEMS)} notes written to {TARGET}")
