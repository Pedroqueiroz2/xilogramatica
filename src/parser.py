"""Parser BNF modular para construção da 4-tupla formal G = (V, Sigma, R, S)."""

from __future__ import annotations

import re
from dataclasses import dataclass
from pathlib import Path
from typing import Sequence

from src.models import BNFSyntaxError, Grammar, Symbol, non_terminal, terminal

_NON_TERMINAL_RE = re.compile(r"<[A-Za-z0-9_]+>")
_META_KEY_RE = re.compile(r"[A-Za-z_][A-Za-z0-9_]*")

_ESCAPE_MAP = {
    "n": "\n",
    "t": "\t",
    "r": "\r",
    '"': '"',
    "\\": "\\",
}


@dataclass(frozen=True)
class _Token:
    kind: str  # "NON_TERMINAL" | "TERMINAL" | "ASSIGN" | "PIPE"
    value: str
    line: int


def _parse_string_literal(line: str, start: int, filename: str, line_no: int) -> tuple[str, int]:
    """Lê uma string literal delimitada por aspas duplas a partir do índice `start`."""
    chars: list[str] = []
    idx = start + 1  # pula a aspa inicial
    length = len(line)

    while idx < length:
        ch = line[idx]
        if ch == "\\":
            idx += 1
            if idx >= length:
                raise BNFSyntaxError(
                    "Sequência de escape incompleta dentro de literal.",
                    filename,
                    line_no,
                )
            esc = line[idx]
            if esc not in _ESCAPE_MAP:
                raise BNFSyntaxError(
                    f"Sequência de escape inválida '\\{esc}'.",
                    filename,
                    line_no,
                )
            chars.append(_ESCAPE_MAP[esc])
            idx += 1
        elif ch == '"':
            return "".join(chars), idx + 1
        else:
            chars.append(ch)
            idx += 1

    raise BNFSyntaxError("String literal não fechada (aspas duplas ausentes).", filename, line_no)


def _tokenize_line(line: str, filename: str, line_no: int) -> list[_Token]:
    """Converte uma linha de produção BNF em tokens (ignorando comentários '#')."""
    tokens: list[_Token] = []
    idx = 0
    length = len(line)

    while idx < length:
        ch = line[idx]

        if ch in (" ", "\t", "\r"):
            idx += 1
            continue

        if ch == "#":
            break

        if line.startswith("::=", idx):
            tokens.append(_Token("ASSIGN", "::=", line_no))
            idx += 3
            continue

        if ch == "|":
            tokens.append(_Token("PIPE", "|", line_no))
            idx += 1
            continue

        if ch == '"':
            value, next_idx = _parse_string_literal(line, idx, filename, line_no)
            tokens.append(_Token("TERMINAL", value, line_no))
            idx = next_idx
            continue

        if ch == "<":
            match = _NON_TERMINAL_RE.match(line, idx)
            if not match:
                raise BNFSyntaxError(
                    "Não-terminal malformado (use o formato '<Nome>', apenas letras, dígitos e '_').",
                    filename,
                    line_no,
                )
            tokens.append(_Token("NON_TERMINAL", match.group(0), line_no))
            idx = match.end()
            continue

        raise BNFSyntaxError(
            f"Caractere inesperado '{ch}' na definição BNF.",
            filename,
            line_no,
        )

    return tokens


def _parse_directive(
    stripped: str,
    filename: str,
    line_no: int,
) -> tuple[str, list[str]]:
    """Analisa diretivas '@include \"caminho\"' ou '@meta chave \"valor\"'."""
    if stripped.startswith("@include"):
        rest = stripped[len("@include") :].lstrip()
        if not rest.startswith('"'):
            raise BNFSyntaxError(
                'Sintaxe inválida em @include. Use: @include "caminho/arquivo.bnf".',
                filename,
                line_no,
            )
        target, end_idx = _parse_string_literal(rest, 0, filename, line_no)
        trailing = rest[end_idx:].lstrip()
        if trailing and not trailing.startswith("#"):
            raise BNFSyntaxError(
                "Conteúdo inesperado após o caminho em @include.",
                filename,
                line_no,
            )
        if not target.strip():
            raise BNFSyntaxError("Caminho vazio na diretiva @include.", filename, line_no)
        return "include", [target]

    if stripped.startswith("@meta"):
        rest = stripped[len("@meta") :].lstrip()
        key_match = _META_KEY_RE.match(rest)
        if not key_match:
            raise BNFSyntaxError(
                'Sintaxe inválida em @meta. Use: @meta chave "valor".',
                filename,
                line_no,
            )
        key = key_match.group(0)
        after_key = rest[key_match.end() :].lstrip()
        if not after_key.startswith('"'):
            raise BNFSyntaxError(
                f'Valor de @meta "{key}" deve ser uma string entre aspas duplas.',
                filename,
                line_no,
            )
        value, end_idx = _parse_string_literal(after_key, 0, filename, line_no)
        trailing = after_key[end_idx:].lstrip()
        if trailing and not trailing.startswith("#"):
            raise BNFSyntaxError(
                "Conteúdo inesperado após o valor em @meta.",
                filename,
                line_no,
            )
        return "meta", [key, value]

    directive_name = stripped.split(None, 1)[0]
    raise BNFSyntaxError(f"Diretiva desconhecida '{directive_name}'.", filename, line_no)


def _parse_source_into(
    source: str,
    filename: str,
    base_dir: Path | None,
    productions: dict[str, list[list[Symbol]]],
    metadata: dict[str, str],
    visited_files: set[Path],
    active_stack: list[Path],
) -> None:
    """Analisa uma fonte BNF e acumula produções e metadados nas coleções fornecidas."""
    current_lhs: str | None = None
    current_alt: list[Symbol] | None = None
    last_rule_line = 1

    def flush_current_alternative(error_line: int) -> None:
        nonlocal current_alt
        if current_lhs is None or current_alt is None:
            return
        if len(current_alt) == 0:
            raise BNFSyntaxError(
                f"Alternativa vazia na produção de {current_lhs}.",
                filename,
                error_line,
            )
        productions.setdefault(current_lhs, []).append(current_alt)
        current_alt = None

    for line_no, raw_line in enumerate(source.splitlines(), start=1):
        stripped = raw_line.strip()
        if not stripped or stripped.startswith("#"):
            continue

        if stripped.startswith("@"):
            flush_current_alternative(last_rule_line)
            current_lhs = None
            kind, args = _parse_directive(stripped, filename, line_no)
            if kind == "meta":
                metadata[args[0]] = args[1]
            elif kind == "include":
                if base_dir is None:
                    raise BNFSyntaxError(
                        "Diretiva @include não é suportada ao analisar string sem diretório base.",
                        filename,
                        line_no,
                    )
                include_path = (base_dir / args[0]).resolve()
                if include_path in active_stack:
                    chain = " -> ".join(str(p.name) for p in [*active_stack, include_path])
                    raise BNFSyntaxError(
                        f"Inclusão circular detectada: {chain}.",
                        filename,
                        line_no,
                    )
                if not include_path.exists():
                    raise BNFSyntaxError(
                        f"Arquivo incluído não encontrado: '{args[0]}'.",
                        filename,
                        line_no,
                    )
                if include_path not in visited_files:
                    _parse_file_into(
                        include_path,
                        productions=productions,
                        metadata=metadata,
                        visited_files=visited_files,
                        active_stack=active_stack,
                    )
            continue

        tokens = _tokenize_line(raw_line, filename, line_no)
        if not tokens:
            continue

        has_assign = any(tok.kind == "ASSIGN" for tok in tokens)

        if has_assign:
            flush_current_alternative(last_rule_line)
            if len(tokens) < 2 or tokens[0].kind != "NON_TERMINAL" or tokens[1].kind != "ASSIGN":
                raise BNFSyntaxError(
                    "Produção deve iniciar com '<NaoTerminal> ::='.",
                    filename,
                    line_no,
                )
            current_lhs = tokens[0].value
            productions.setdefault(current_lhs, [])
            current_alt = []
            last_rule_line = line_no
            rhs_tokens = tokens[2:]
        else:
            if current_lhs is None:
                raise BNFSyntaxError(
                    "Símbolos fora de uma produção. Esperado '<NaoTerminal> ::='.",
                    filename,
                    line_no,
                )
            if current_alt is None:
                current_alt = []
            last_rule_line = line_no
            rhs_tokens = tokens

        for tok in rhs_tokens:
            if tok.kind == "ASSIGN":
                raise BNFSyntaxError(
                    "Operador '::=' inesperado no lado direito da produção.",
                    filename,
                    line_no,
                )
            if tok.kind == "PIPE":
                if current_alt is None or len(current_alt) == 0:
                    raise BNFSyntaxError(
                        f"Alternativa vazia antes de '|' na produção de {current_lhs}.",
                        filename,
                        line_no,
                    )
                productions.setdefault(current_lhs, []).append(current_alt)
                current_alt = []
            elif tok.kind == "NON_TERMINAL":
                assert current_alt is not None
                current_alt.append(non_terminal(tok.value))
            elif tok.kind == "TERMINAL":
                assert current_alt is not None
                current_alt.append(terminal(tok.value))

    flush_current_alternative(last_rule_line)


def _parse_file_into(
    path: Path,
    productions: dict[str, list[list[Symbol]]],
    metadata: dict[str, str],
    visited_files: set[Path],
    active_stack: list[Path],
) -> None:
    resolved = path.resolve()
    if resolved in visited_files:
        return

    visited_files.add(resolved)
    active_stack.append(resolved)
    try:
        content = resolved.read_text(encoding="utf-8")
        _parse_source_into(
            source=content,
            filename=str(resolved),
            base_dir=resolved.parent,
            productions=productions,
            metadata=metadata,
            visited_files=visited_files,
            active_stack=active_stack,
        )
    finally:
        active_stack.pop()


def _build_grammar(
    productions: dict[str, list[list[Symbol]]],
    metadata: dict[str, str],
    start_symbol: str,
) -> Grammar:
    non_terminals_seen: dict[str, None] = {}
    terminals_seen: dict[str, None] = {}

    for lhs in productions:
        non_terminals_seen[lhs] = None

    for alternatives in productions.values():
        for alt in alternatives:
            for sym in alt:
                if sym.is_non_terminal:
                    non_terminals_seen[sym.value] = None
                else:
                    terminals_seen[sym.value] = None

    return Grammar(
        non_terminals=list(non_terminals_seen.keys()),
        terminals=list(terminals_seen.keys()),
        productions=productions,
        start_symbol=start_symbol,
        metadata=metadata,
    )


def parse_bnf_string(
    source: str,
    filename: str = "<string>",
    start_symbol: str = "<Cordel>",
    base_dir: Path | None = None,
) -> Grammar:
    """Analisa uma definição BNF em string e retorna a estrutura formal Grammar."""
    productions: dict[str, list[list[Symbol]]] = {}
    metadata: dict[str, str] = {}
    _parse_source_into(
        source=source,
        filename=filename,
        base_dir=base_dir,
        productions=productions,
        metadata=metadata,
        visited_files=set(),
        active_stack=[],
    )
    return _build_grammar(productions, metadata, start_symbol)


def parse_bnf_file(path: Path | str, start_symbol: str = "<Cordel>") -> Grammar:
    """Carrega um arquivo .bnf (resolvendo diretivas @include) e retorna a Grammar."""
    file_path = Path(path)
    if not file_path.exists():
        raise FileNotFoundError(f"Arquivo BNF não encontrado: {file_path}")

    productions: dict[str, list[list[Symbol]]] = {}
    metadata: dict[str, str] = {}
    _parse_file_into(
        path=file_path,
        productions=productions,
        metadata=metadata,
        visited_files=set(),
        active_stack=[],
    )
    return _build_grammar(productions, metadata, start_symbol)


def parse_bnf_files(paths: Sequence[Path | str], start_symbol: str = "<Cordel>") -> Grammar:
    """Carrega e combina múltiplos arquivos .bnf modulares em uma única Grammar."""
    productions: dict[str, list[list[Symbol]]] = {}
    metadata: dict[str, str] = {}
    visited_files: set[Path] = set()
    active_stack: list[Path] = []

    for raw_path in paths:
        file_path = Path(raw_path)
        if not file_path.exists():
            raise FileNotFoundError(f"Arquivo BNF não encontrado: {file_path}")
        _parse_file_into(
            path=file_path,
            productions=productions,
            metadata=metadata,
            visited_files=visited_files,
            active_stack=active_stack,
        )

    return _build_grammar(productions, metadata, start_symbol)
