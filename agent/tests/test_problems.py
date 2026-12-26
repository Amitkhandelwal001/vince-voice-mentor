"""The mentor's private notes must be complete, and safe to give hints from."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / "src"))
sys.path.insert(0, str(Path(__file__).parent.parent / "scripts"))

from export_notes import TARGET, notes_as_json

from agent import Mentor
from problems import DEFAULT_PROBLEM_ID, PROBLEMS, problem_catalog


def test_ten_problems_of_each_difficulty() -> None:
    levels = [p.difficulty for p in PROBLEMS.values()]
    assert levels == ["Easy"] * 10 + ["Medium"] * 10 + ["Hard"] * 10
    assert DEFAULT_PROBLEM_ID in PROBLEMS


def test_every_note_is_complete() -> None:
    for p in PROBLEMS.values():
        assert p.title and p.statement and p.insight and p.optimal, p.id
        assert p.signature.startswith("function "), p.id
        assert len(p.pitfalls) >= 2, p.id
        # A question, then the concept, then the steps.
        assert len(p.hint_ladder) == 3, p.id
        assert p.hint_ladder[0].endswith("?"), p.id


def test_the_mentor_can_open_every_problem() -> None:
    description = Mentor.open_problem.info.description
    for problem_id in PROBLEMS:
        assert f"{problem_id} (" in description
    assert problem_catalog() in description


def test_the_web_app_has_the_same_notes() -> None:
    # If this fails, run: uv run python scripts/export_notes.py
    assert TARGET.read_text(encoding="utf-8") == notes_as_json()
