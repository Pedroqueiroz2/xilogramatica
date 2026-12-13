"""Testes automatizados do motor de derivação e da API REST FastAPI (Issue #2)."""

from __future__ import annotations

import re
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from src.api import create_app
from src.generator import generate_cordel
from src.models import GrammarValidationError, MaxDepthExceededError, TreeNode
from src.parser import parse_bnf_string

SAMPLE_BASE_BNF = """
<Cordel> ::= <Titulo> "\\n\\n" <Apresentacao> "\\n\\n" <Desfecho>
<Apresentacao> ::= <Sextilha_AO>
<Desfecho> ::= <Sextilha_AR>

<Sextilha_AO> ::= <Verso_A> "\\n"
                  <Verso_AO_1> "\\n"
                  <Verso_C> "\\n"
                  <Verso_AO_2> "\\n"
                  <Verso_D> "\\n"
                  <Verso_AO_3>

<Sextilha_AR> ::= <Verso_A> "\\n"
                  <Verso_AR_1> "\\n"
                  <Verso_C> "\\n"
                  <Verso_AR_2> "\\n"
                  <Verso_D> "\\n"
                  <Verso_AR_3>
"""

SAMPLE_TEMA_BNF = """
@meta name "Sertão Teste"
@meta description "Tema de teste para validação do motor e da API."
@include "../base.bnf"

<Titulo> ::= "A Peleja de " <Heroi> " no Sertão"
           | "A Saga de " <Heroi> " na Caatinga"

<Heroi> ::= "Zé Vaqueiro" | "Chico Valente"

<Verso_A> ::= "Peço licença ao leitor" | "Ouça bem, meu bom amigo"
<Verso_C> ::= "Pelas terras do nordeste" | "Sob o sol que não descansa"
<Verso_D> ::= "Com coragem no olhar" | "Sem temer nenhum perigo"

<Verso_AO_1> ::= "Pra falar de " <Heroi> " no sertão" | "Pra cantar o povo deste chão"
<Verso_AO_2> ::= "Que carrega fé no coração" | "Com viola firme e devoção"
<Verso_AO_3> ::= "Transformando a vida em canção" | "Deixando uma nobre lição"

<Verso_AR_1> ::= "Viu a chuva enfim chegar" | "Fez a festa começar"
<Verso_AR_2> ::= "E o povo todo a cantar" | "Com alegria sem igual no ar"
<Verso_AR_3> ::= "Pra ninguém nunca esquecer nem chorar" | "E essa história eternizar"
"""


def _collect_leaves(node: TreeNode) -> str:
    if node.is_terminal:
        return node.symbol
    return "".join(_collect_leaves(child) for child in node.children)


def _create_fixture_grammar_dir(tmp_path: Path) -> Path:
    grammar_dir = tmp_path / "grammar"
    temas_dir = grammar_dir / "temas"
    temas_dir.mkdir(parents=True)
    (grammar_dir / "base.bnf").write_text(SAMPLE_BASE_BNF, encoding="utf-8")
    (temas_dir / "sertao_teste.bnf").write_text(SAMPLE_TEMA_BNF, encoding="utf-8")
    return grammar_dir


class TestDerivationGenerator:
    def test_same_seed_is_100_percent_deterministic(self) -> None:
        grammar = parse_bnf_string(SAMPLE_BASE_BNF + "\n" + SAMPLE_TEMA_BNF.replace('@include "../base.bnf"', ""))

        result_a = generate_cordel(grammar, theme="sertao_teste", seed=42)
        result_b = generate_cordel(grammar, theme="sertao_teste", seed=42)

        assert result_a.to_dict() == result_b.to_dict()
        assert result_a.seed == 42
        assert result_a.stats.stanza_count == 2
        assert all(len(stanza) == 6 for stanza in result_a.stanzas)
        assert not re.search(r"<[A-Za-z0-9_]+>", result_a.poem)

    def test_steps_and_tree_are_consistent_with_poem(self) -> None:
        grammar = parse_bnf_string(SAMPLE_BASE_BNF + "\n" + SAMPLE_TEMA_BNF.replace('@include "../base.bnf"', ""))
        result = generate_cordel(grammar, theme="sertao_teste", seed=7)

        assert result.steps[0].step == 0
        assert result.steps[0].non_terminal == "<Cordel>"
        assert result.steps[0].expanded_index == 0
        assert result.tree.id == "node-0"
        assert result.tree.symbol == "<Cordel>"
        assert result.tree.is_terminal is False
        assert result.tree.rule_applied is not None

        # Último passo da derivação reconstruindo exatamente o poema final
        assert "".join(result.steps[-1].sentential_form) == result.poem
        # Folhas da árvore reconstruindo exatamente o poema final
        assert _collect_leaves(result.tree) == result.poem
        assert result.stats.total_steps == len(result.steps)
        assert result.stats.max_depth_reached >= 4

    def test_max_depth_protection_raises_error(self) -> None:
        recursive_grammar = parse_bnf_string(
            """
            <Cordel> ::= <Linha>
            <Linha> ::= "a" <Linha> | "a" <Linha> | "fim"
            """
        )
        # Com max_depth=1, expandir <Linha> (profundidade 1) excede imediatamente o limite
        with pytest.raises(MaxDepthExceededError) as exc_info:
            generate_cordel(recursive_grammar, seed=1, max_depth=1)
        assert exc_info.value.max_depth == 1
        assert exc_info.value.symbol == "<Linha>"

    def test_invalid_grammar_rejected_before_derivation(self) -> None:
        bad_grammar = parse_bnf_string("<Cordel> ::= <Ciclo>\n<Ciclo> ::= <Ciclo>")
        with pytest.raises(GrammarValidationError):
            generate_cordel(bad_grammar, seed=1)


class TestFastAPIEndpoints:
    def test_list_themes_returns_200(self, tmp_path: Path) -> None:
        client = TestClient(create_app(grammar_dir=_create_fixture_grammar_dir(tmp_path)))

        response = client.get("/api/themes")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) == 1
        assert data[0] == {
            "id": "sertao_teste",
            "name": "Sertão Teste",
            "description": "Tema de teste para validação do motor e da API.",
        }

    def test_generate_endpoint_contract_and_determinism(self, tmp_path: Path) -> None:
        client = TestClient(create_app(grammar_dir=_create_fixture_grammar_dir(tmp_path)))

        res1 = client.post("/api/generate", json={"theme": "sertao_teste", "seed": 42})
        res2 = client.post("/api/generate", json={"theme": "sertao_teste", "seed": 42})

        assert res1.status_code == 200
        assert res2.status_code == 200
        payload = res1.json()
        assert payload == res2.json()

        for field in ("theme", "seed", "title", "poem", "stanzas", "stats", "steps", "tree"):
            assert field in payload
        assert payload["theme"] == "sertao_teste"
        assert payload["seed"] == 42
        assert payload["stats"]["stanza_count"] == 2
        assert len(payload["stanzas"]) == 2
        assert all(len(stanza) == 6 for stanza in payload["stanzas"])

    def test_grammar_endpoint_contract(self, tmp_path: Path) -> None:
        client = TestClient(create_app(grammar_dir=_create_fixture_grammar_dir(tmp_path)))

        response = client.get("/api/grammar/sertao_teste")
        assert response.status_code == 200
        data = response.json()

        assert data["theme"] == "sertao_teste"
        assert data["start_symbol"] == "<Cordel>"
        assert "<Cordel>" in data["non_terminals"]
        assert data["terminals_count"] > 0
        assert len(data["terminals_sample"]) > 0
        assert isinstance(data["productions"], list)
        assert data["validation"]["valid"] is True
        assert data["validation"]["errors"] == []

    def test_error_status_codes_404_and_422(self, tmp_path: Path) -> None:
        client = TestClient(create_app(grammar_dir=_create_fixture_grammar_dir(tmp_path)))

        # Tema inexistente -> 404
        assert client.post("/api/generate", json={"theme": "inexistente"}).status_code == 404
        assert client.get("/api/grammar/inexistente").status_code == 404

        # max_depth insuficiente -> 422
        too_shallow = client.post(
            "/api/generate",
            json={"theme": "sertao_teste", "seed": 42, "max_depth": 2},
        )
        assert too_shallow.status_code == 422

        # Payload inválido (max_depth = 0) -> 422
        invalid_payload = client.post(
            "/api/generate",
            json={"theme": "sertao_teste", "max_depth": 0},
        )
        assert invalid_payload.status_code == 422
