"""Testes unitários do parser BNF modular e do validador formal da GLC (Issue #1)."""

from __future__ import annotations

from pathlib import Path

import pytest

from src.models import BNFSyntaxError, Grammar, non_terminal, terminal
from src.parser import parse_bnf_file, parse_bnf_files, parse_bnf_string
from src.validator import validate_grammar


class TestBNFParser:
    def test_parse_valid_simple_grammar_and_formal_tuple(self) -> None:
        source = """
        # Comentário inicial
        @meta name "Teste"
        @meta description "Gramática simples de exemplo"

        <Cordel> ::= <Titulo> "\\n\\n" <Estrofe>
        <Titulo> ::= "A Peleja do Sertão" | "O Vaqueiro Valente"
        <Estrofe> ::= "Verso um" "\\n" "Verso dois" # comentário inline
        """
        grammar = parse_bnf_string(source)

        assert grammar.S == "<Cordel>"
        assert grammar.V == ["<Cordel>", "<Titulo>", "<Estrofe>"]
        assert "\n\n" in grammar.Sigma
        assert "\n" in grammar.Sigma
        assert "A Peleja do Sertão" in grammar.Sigma
        assert len(grammar.R["<Titulo>"]) == 2
        assert grammar.metadata == {
            "name": "Teste",
            "description": "Gramática simples de exemplo",
        }

    def test_parse_multiline_productions_with_and_without_pipe(self) -> None:
        source = """
        <Cordel> ::= <Sextilha>
        <Sextilha> ::= <VersoA> "\\n"
                       <VersoB> "\\n"
                       <VersoA>
        <VersoA> ::= "Linha A1"
                   | "Linha A2"
        <VersoB> ::= "Linha B1"
                   | "Linha B2"
        """
        grammar = parse_bnf_string(source)

        assert len(grammar.productions["<Sextilha>"]) == 1
        assert len(grammar.productions["<Sextilha>"][0]) == 5
        assert len(grammar.productions["<VersoA>"]) == 2
        assert len(grammar.productions["<VersoB>"]) == 2

        report = validate_grammar(grammar)
        assert report.valid is True
        assert report.errors == []

    def test_parse_modular_grammar_via_include_and_file_list(self, tmp_path: Path) -> None:
        base_file = tmp_path / "base.bnf"
        temas_dir = tmp_path / "temas"
        temas_dir.mkdir()
        tema_file = temas_dir / "exemplo.bnf"

        base_file.write_text(
            '<Cordel> ::= <Titulo> "\\n\\n" <Corpo>\n',
            encoding="utf-8",
        )
        tema_file.write_text(
            '@meta name "Exemplo"\n'
            '@include "../base.bnf"\n'
            '<Titulo> ::= "Cordel Modular"\n'
            '<Corpo> ::= "Primeiro verso" "\\n" "Segundo verso"\n',
            encoding="utf-8",
        )

        # Carregamento via @include no tema
        g_include = parse_bnf_file(tema_file)
        assert validate_grammar(g_include).valid is True
        assert g_include.metadata["name"] == "Exemplo"
        assert len(g_include.productions["<Cordel>"]) == 1

        # Carregamento combinado explícito não duplica base.bnf já incluído
        g_combined = parse_bnf_files([base_file, tema_file])
        assert validate_grammar(g_combined).valid is True
        assert len(g_combined.productions["<Cordel>"]) == 1

    def test_syntax_errors_include_filename_and_line(self) -> None:
        bad_rule = '<Cordel> "sem operador"'
        with pytest.raises(BNFSyntaxError) as exc_info:
            parse_bnf_string(bad_rule, filename="erro.bnf")
        assert exc_info.value.filename == "erro.bnf"
        assert exc_info.value.line_number == 1

        unclosed_string = '<Cordel> ::= "string sem fechar\n'
        with pytest.raises(BNFSyntaxError) as exc_unclosed:
            parse_bnf_string(unclosed_string, filename="aspas.bnf")
        assert exc_unclosed.value.line_number == 1

        empty_alt = '<Cordel> ::= "ok" | \n'
        with pytest.raises(BNFSyntaxError) as exc_empty:
            parse_bnf_string(empty_alt, filename="vazia.bnf")
        assert exc_empty.value.line_number == 1

    def test_circular_include_raises_syntax_error(self, tmp_path: Path) -> None:
        a = tmp_path / "a.bnf"
        b = tmp_path / "b.bnf"
        a.write_text('@include "b.bnf"\n<Cordel> ::= "oi"\n', encoding="utf-8")
        b.write_text('@include "a.bnf"\n<Outro> ::= "ola"\n', encoding="utf-8")

        with pytest.raises(BNFSyntaxError, match="Inclusão circular"):
            parse_bnf_file(a)


class TestGrammarValidator:
    def test_missing_start_symbol_fails(self) -> None:
        grammar = parse_bnf_string('<Titulo> ::= "Sem Cordel"')
        report = validate_grammar(grammar)

        assert report.valid is False
        assert any("<Cordel>" in err for err in report.errors)

    def test_undefined_non_terminal_fails(self) -> None:
        grammar = parse_bnf_string('<Cordel> ::= <Titulo> "\\n" <Inexistente>\n<Titulo> ::= "Oi"')
        report = validate_grammar(grammar)

        assert report.valid is False
        assert any("<Inexistente>" in err for err in report.errors)

    def test_empty_production_fails(self) -> None:
        grammar = Grammar(
            non_terminals=["<Cordel>"],
            terminals=[],
            productions={"<Cordel>": [[]]},
            start_symbol="<Cordel>",
        )
        report = validate_grammar(grammar)

        assert report.valid is False
        assert any("vazia" in err.lower() for err in report.errors)

    def test_direct_and_indirect_infinite_cycle_without_base_case_fails(self) -> None:
        direct_cycle = parse_bnf_string("<Cordel> ::= <Cordel>")
        report_direct = validate_grammar(direct_cycle)
        assert report_direct.valid is False
        assert any("improdutivo" in err.lower() or "ciclo" in err.lower() for err in report_direct.errors)

        indirect_cycle = parse_bnf_string(
            """
            <Cordel> ::= <A>
            <A> ::= <B> " fim"
            <B> ::= <A>
            """
        )
        report_indirect = validate_grammar(indirect_cycle)
        assert report_indirect.valid is False
        assert any("<A>" in err for err in report_indirect.errors)
        assert any("<B>" in err for err in report_indirect.errors)

    def test_productive_recursion_and_unreachable_emit_warnings_only(self) -> None:
        grammar = parse_bnf_string(
            """
            <Cordel> ::= <Lista>
            <Lista> ::= "verso" "\\n" <Lista> | "verso final"
            <NaoUsado> ::= "ninguem chama"
            """
        )
        report = validate_grammar(grammar)

        assert report.valid is True
        assert report.errors == []
        assert any("Recursão com caso base" in w for w in report.warnings)
        assert any("<NaoUsado>" in w for w in report.warnings)

    def test_grammar_constructed_programmatically_validates(self) -> None:
        grammar = Grammar(
            non_terminals=["<Cordel>", "<Linha>"],
            terminals=["Era uma vez"],
            productions={
                "<Cordel>": [[non_terminal("<Linha>")]],
                "<Linha>": [[terminal("Era uma vez")]],
            },
        )
        report = validate_grammar(grammar)
        assert report.valid is True
        assert report.errors == []
        assert report.warnings == []
