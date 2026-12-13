"""Validador formal de Gramáticas Livres de Contexto (GLCs)."""

from __future__ import annotations

import re
from collections import deque

from src.models import Grammar, ValidationReport

_NON_TERMINAL_RE = re.compile(r"^<[A-Za-z0-9_]+>$")


def _compute_productive_symbols(grammar: Grammar) -> set[str]:
    """Calcula o conjunto P de não-terminais produtivos (que derivam cadeias finitas de terminais)."""
    productive: set[str] = set()
    changed = True

    while changed:
        changed = False
        for lhs, alternatives in grammar.productions.items():
            if lhs in productive:
                continue
            for alt in alternatives:
                if not alt:
                    continue
                if all(sym.is_terminal or sym.value in productive for sym in alt):
                    productive.add(lhs)
                    changed = True
                    break

    return productive


def _find_productive_cycles(grammar: Grammar, productive: set[str]) -> list[list[str]]:
    """Detecta ciclos entre não-terminais produtivos (recursão com caso base)."""
    adjacency: dict[str, list[str]] = {}
    for lhs in productive:
        deps: list[str] = []
        seen: set[str] = set()
        for alt in grammar.productions.get(lhs, []):
            for sym in alt:
                if sym.is_non_terminal and sym.value in productive and sym.value not in seen:
                    seen.add(sym.value)
                    deps.append(sym.value)
        adjacency[lhs] = deps

    state: dict[str, int] = {node: 0 for node in productive}  # 0=unvisited, 1=visiting, 2=done
    stack: list[str] = []
    cycles: list[list[str]] = []
    reported_signatures: set[frozenset[str]] = set()

    def dfs(node: str) -> None:
        state[node] = 1
        stack.append(node)
        for neighbor in adjacency.get(node, []):
            if state[neighbor] == 1:
                cycle_start = stack.index(neighbor)
                cycle = stack[cycle_start:] + [neighbor]
                sig = frozenset(cycle)
                if sig not in reported_signatures:
                    reported_signatures.add(sig)
                    cycles.append(cycle)
            elif state[neighbor] == 0:
                dfs(neighbor)
        stack.pop()
        state[node] = 2

    for node in grammar.productions:
        if node in productive and state[node] == 0:
            dfs(node)

    return cycles


def _compute_reachable_symbols(grammar: Grammar) -> set[str]:
    """Calcula os não-terminais alcançáveis a partir do símbolo inicial S via BFS."""
    if grammar.start_symbol not in grammar.productions:
        return set()

    reachable: set[str] = {grammar.start_symbol}
    queue: deque[str] = deque([grammar.start_symbol])

    while queue:
        current = queue.popleft()
        for alt in grammar.productions.get(current, []):
            for sym in alt:
                if (
                    sym.is_non_terminal
                    and sym.value in grammar.productions
                    and sym.value not in reachable
                ):
                    reachable.add(sym.value)
                    queue.append(sym.value)

    return reachable


def validate_grammar(grammar: Grammar) -> ValidationReport:
    """Valida integridade estrutural e formal da GLC G = (V, Sigma, R, S).

    Verificações executadas:
    - Existência do símbolo inicial S (padrão: <Cordel>).
    - Produções vazias ou LHS malformados.
    - Não-terminais referenciados no lado direito sem regra definida.
    - Símbolos improdutivos / ciclos sem caso base (ponto fixo de geração).
    - Avisos (warnings) para ciclos produtivos (recursão com caso base) e símbolos inalcançáveis.
    """
    errors: list[str] = []
    warnings: list[str] = []

    defined = set(grammar.productions.keys())

    # 1. Existência do símbolo inicial
    if grammar.start_symbol not in defined:
        errors.append(
            f"Símbolo inicial {grammar.start_symbol} não está definido nas produções da gramática."
        )

    # 2. Validação de LHS e produções vazias/inválidas
    for lhs, alternatives in grammar.productions.items():
        if not _NON_TERMINAL_RE.match(lhs):
            errors.append(f"Lado esquerdo inválido '{lhs}': deve seguir o formato '<Nome>'.")
        if not alternatives:
            errors.append(f"Não-terminal {lhs} não possui nenhuma alternativa de produção.")
            continue
        for idx, alt in enumerate(alternatives, start=1):
            if len(alt) == 0:
                errors.append(f"Produção vazia detectada em {lhs} (alternativa {idx}).")

    # 3. Não-terminais referenciados sem definição
    undefined_reported: set[tuple[str, str]] = set()
    for lhs, alternatives in grammar.productions.items():
        for alt in alternatives:
            for sym in alt:
                if sym.is_non_terminal and sym.value not in defined:
                    pair = (lhs, sym.value)
                    if pair not in undefined_reported:
                        undefined_reported.add(pair)
                        errors.append(
                            f"Não-terminal indefinido {sym.value} referenciado na produção de {lhs}."
                        )

    # 4. Símbolos improdutivos e ciclos sem caso base
    productive = _compute_productive_symbols(grammar)
    for lhs in grammar.productions:
        if lhs not in productive:
            errors.append(
                f"Símbolo improdutivo ou ciclo sem caso base detectado em {lhs}: "
                "não é possível derivar uma cadeia finita de terminais."
            )

    # 5. Aviso sobre ciclos produtivos (recursão com caso base)
    for cycle in _find_productive_cycles(grammar, productive):
        cycle_path = " -> ".join(cycle)
        warnings.append(
            f"Recursão com caso base detectada ({cycle_path}); "
            "a derivação dependerá do limite max_depth."
        )

    # 6. Aviso sobre símbolos inalcançáveis a partir de S
    if grammar.start_symbol in defined:
        reachable = _compute_reachable_symbols(grammar)
        for lhs in grammar.productions:
            if lhs not in reachable:
                warnings.append(
                    f"Não-terminal inalcançável a partir de {grammar.start_symbol}: {lhs}."
                )

    return ValidationReport(
        valid=len(errors) == 0,
        errors=errors,
        warnings=warnings,
    )
