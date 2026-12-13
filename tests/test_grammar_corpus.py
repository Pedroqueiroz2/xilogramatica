"""Testes de integridade do corpus dos 4 temas: sertao, folclore, cotidiano e tecnologia (Issue #4)."""

from __future__ import annotations

import re
from pathlib import Path

import pytest

from src.generator import generate_cordel
from src.models import Grammar
from src.parser import parse_bnf_file
from src.validator import validate_grammar

GRAMMAR_DIR = Path(__file__).resolve().parent.parent / "grammar"
TEMAS_DIR = GRAMMAR_DIR / "temas"

THEMES = {
    "sertao": "Sertão",
    "folclore": "Folclore",
    "cotidiano": "Cotidiano",
    "tecnologia": "Tecnologia",
}

SEEDS = range(1, 21)

RHYME_SUFFIXES = ("ão", "ar", "or", "ia", "er", "ado")


def _detect_rhyme_family(verse: str) -> str | None:
    cleaned = re.sub(r"[^\wÀ-ÿ]+$", "", verse.strip().lower())
    for suffix in RHYME_SUFFIXES:
        if cleaned.endswith(suffix):
            return suffix
    return None


def _last_word(verse: str) -> str:
    cleaned = re.sub(r"[^\wÀ-ÿ]+$", "", verse.strip().lower())
    return cleaned.split()[-1] if cleaned else ""


def _load_theme(theme: str) -> Grammar:
    return parse_bnf_file(TEMAS_DIR / f"{theme}.bnf")


class TestGrammarCorpus:
    def test_corpus_contains_exactly_the_four_themes(self) -> None:
        assert sorted(path.stem for path in TEMAS_DIR.glob("*.bnf")) == sorted(THEMES)

    @pytest.mark.parametrize("theme", THEMES)
    def test_theme_grammar_validates_with_zero_errors_and_zero_warnings(self, theme: str) -> None:
        grammar = _load_theme(theme)
        report = validate_grammar(grammar)

        assert report.valid is True
        assert report.errors == []
        assert report.warnings == []
        assert grammar.start_symbol == "<Cordel>"
        assert grammar.metadata.get("name") == THEMES[theme]
        assert grammar.metadata.get("description", "").strip() != ""

    @pytest.mark.parametrize("theme", THEMES)
    def test_generated_cordeis_follow_abcbdb_sextilha_without_leftover_non_terminals(
        self, theme: str
    ) -> None:
        grammar = _load_theme(theme)
        poems: set[str] = set()
        rhyme_families: set[str] = set()

        for seed in SEEDS:
            result = generate_cordel(grammar, theme=theme, seed=seed)
            poems.add(result.poem)

            assert not re.search(r"<[^<>\n]*>", result.poem)

            assert result.title.strip() != ""
            assert "\n" not in result.title
            assert result.stats.stanza_count == 4
            assert len(result.stanzas) == 4
            assert result.stats.max_depth_reached >= 5

            for stanza in result.stanzas:
                assert len(stanza) == 6
                b1, b2, b3 = stanza[1], stanza[3], stanza[5]
                fam1 = _detect_rhyme_family(b1)
                fam2 = _detect_rhyme_family(b2)
                fam3 = _detect_rhyme_family(b3)

                assert fam1 is not None
                assert fam1 == fam2 == fam3
                assert len({_last_word(b1), _last_word(b2), _last_word(b3)}) == 3
                rhyme_families.add(fam1)

        assert len(poems) == len(SEEDS)
        assert len(rhyme_families) >= 5
