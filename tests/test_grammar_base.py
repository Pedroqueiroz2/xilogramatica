"""Testes de integridade da gramática base e do tema-modelo sertao (Issue #3)."""

from __future__ import annotations

import re
from pathlib import Path

from fastapi.testclient import TestClient

from src.api import app
from src.generator import generate_cordel
from src.parser import parse_bnf_file
from src.validator import validate_grammar

GRAMMAR_DIR = Path(__file__).resolve().parent.parent / "grammar"
SERTAO_PATH = GRAMMAR_DIR / "temas" / "sertao.bnf"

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


class TestBaseAndSertaoGrammar:
    def test_sertao_grammar_loads_and_validates_with_zero_errors_and_zero_warnings(self) -> None:
        grammar = parse_bnf_file(SERTAO_PATH)
        report = validate_grammar(grammar)

        assert report.valid is True
        assert report.errors == []
        assert report.warnings == []
        assert grammar.start_symbol == "<Cordel>"
        assert grammar.metadata.get("name") == "Sertão"
        assert "description" in grammar.metadata

    def test_generated_cordeis_follow_abcbdb_sextilha_and_multi_level_tree(self) -> None:
        grammar = parse_bnf_file(SERTAO_PATH)
        poems: set[str] = set()

        for seed in range(1, 26):
            result = generate_cordel(grammar, theme="sertao", seed=seed)
            poems.add(result.poem)

            # Sem símbolos não-terminais remanescentes
            assert not re.search(r"<[A-Za-z0-9_]+>", result.poem)

            # Macroestrutura: título + 4 estrofes (Apresentação, Conflito, Peleja, Desfecho)
            assert result.title.strip() != ""
            assert result.stats.stanza_count == 4
            assert len(result.stanzas) == 4

            # Árvore rica com múltiplos níveis (Macroestrutura -> Ato -> Sextilha -> Verso -> Léxico/Rima)
            assert result.stats.max_depth_reached >= 5

            # Cada estrofe tem exatamente 6 versos e esquema ABCBDB sem repetir palavra rimada
            for stanza in result.stanzas:
                assert len(stanza) == 6
                b1, b2, b3 = stanza[1], stanza[3], stanza[5]
                fam1 = _detect_rhyme_family(b1)
                fam2 = _detect_rhyme_family(b2)
                fam3 = _detect_rhyme_family(b3)

                assert fam1 is not None
                assert fam1 == fam2 == fam3
                assert len({_last_word(b1), _last_word(b2), _last_word(b3)}) == 3

        # Diversidade: 25 seeds produzem múltiplos cordéis distintos
        assert len(poems) == 25

    def test_live_api_endpoints_with_real_sertao_grammar(self) -> None:
        client = TestClient(app)

        themes_res = client.get("/api/themes")
        assert themes_res.status_code == 200
        themes = themes_res.json()
        assert any(t["id"] == "sertao" and t["name"] == "Sertão" for t in themes)

        grammar_res = client.get("/api/grammar/sertao")
        assert grammar_res.status_code == 200
        grammar_data = grammar_res.json()
        assert grammar_data["validation"]["valid"] is True
        assert grammar_data["validation"]["errors"] == []
        assert grammar_data["terminals_count"] >= 100

        gen_res = client.post("/api/generate", json={"theme": "sertao", "seed": 42})
        assert gen_res.status_code == 200
        cordel = gen_res.json()
        assert cordel["theme"] == "sertao"
        assert cordel["seed"] == 42
        assert cordel["stats"]["stanza_count"] == 4
        assert all(len(stanza) == 6 for stanza in cordel["stanzas"])
