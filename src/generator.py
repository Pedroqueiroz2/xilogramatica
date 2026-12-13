"""Motor de derivação aleatória à esquerda com registro de passo a passo e árvore de derivação."""

from __future__ import annotations

import random

from src.models import (
    DerivationResult,
    DerivationStats,
    DerivationStep,
    Grammar,
    GrammarValidationError,
    MaxDepthExceededError,
    Symbol,
    TreeNode,
    format_production,
    non_terminal,
)
from src.validator import validate_grammar


def _extract_title_and_stanzas(poem: str) -> tuple[str, list[list[str]]]:
    """Extrai o título (primeiro bloco) e as estrofes (blocos seguintes separados por linha em branco)."""
    blocks = [block.strip() for block in poem.strip().split("\n\n") if block.strip()]
    if not blocks:
        return "", []

    title = blocks[0]
    stanzas: list[list[str]] = []
    for block in blocks[1:]:
        verses = [line.strip() for line in block.splitlines() if line.strip()]
        if verses:
            stanzas.append(verses)

    return title, stanzas


def generate_cordel(
    grammar: Grammar,
    theme: str = "custom",
    seed: int | None = None,
    max_depth: int = 50,
    validate: bool = True,
) -> DerivationResult:
    """Executa uma derivação aleatória mais à esquerda a partir de S = grammar.start_symbol.

    Args:
        grammar: Gramática Livre de Contexto G = (V, Sigma, R, S).
        theme: Identificador do tema para compor o resultado.
        seed: Semente opcional para reprodutibilidade exata da derivação.
        max_depth: Profundidade máxima permitida na árvore de derivação.
        validate: Quando True, executa `validate_grammar` antes de derivar.

    Returns:
        DerivationResult com poema final, estrofes, estatísticas, passos e árvore de derivação.
    """
    if max_depth < 1:
        raise ValueError("max_depth deve ser um inteiro maior ou igual a 1.")

    if validate:
        report = validate_grammar(grammar)
        if not report.valid:
            raise GrammarValidationError(report)

    actual_seed = seed if seed is not None else random.SystemRandom().randint(1, 2**31 - 1)
    rng = random.Random(actual_seed)

    root = TreeNode(
        id="node-0",
        symbol=grammar.start_symbol,
        is_terminal=False,
    )
    node_counter = 1

    # Cada entrada mantém (símbolo, nó correspondente na árvore, profundidade na árvore)
    current: list[tuple[Symbol, TreeNode, int]] = [
        (non_terminal(grammar.start_symbol), root, 0)
    ]
    steps: list[DerivationStep] = []
    max_depth_reached = 0

    while True:
        # Derivação mais à esquerda: encontra o primeiro não-terminal da forma sentencial
        expanded_idx: int | None = None
        for idx, (sym, _, _) in enumerate(current):
            if sym.is_non_terminal:
                expanded_idx = idx
                break

        if expanded_idx is None:
            break

        sym, node, depth = current[expanded_idx]
        if depth >= max_depth:
            raise MaxDepthExceededError(max_depth=max_depth, symbol=sym.value)

        alternatives = grammar.productions.get(sym.value)
        if not alternatives:
            raise MaxDepthExceededError(max_depth=max_depth, symbol=sym.value)

        chosen_alt = rng.choice(alternatives)
        production_str = format_production(sym.value, chosen_alt)
        node.rule_applied = production_str

        child_depth = depth + 1
        if child_depth > max_depth_reached:
            max_depth_reached = child_depth

        child_entries: list[tuple[Symbol, TreeNode, int]] = []
        for child_sym in chosen_alt:
            child_node = TreeNode(
                id=f"node-{node_counter}",
                symbol=child_sym.value,
                is_terminal=child_sym.is_terminal,
            )
            node_counter += 1
            node.children.append(child_node)
            child_entries.append((child_sym, child_node, child_depth))

        current[expanded_idx : expanded_idx + 1] = child_entries

        steps.append(
            DerivationStep(
                step=len(steps),
                non_terminal=sym.value,
                production=production_str,
                sentential_form=[entry[0].value for entry in current],
                expanded_index=expanded_idx,
            )
        )

    poem = "".join(entry[0].value for entry in current)
    title, stanzas = _extract_title_and_stanzas(poem)
    stats = DerivationStats(
        total_steps=len(steps),
        max_depth_reached=max_depth_reached,
        stanza_count=len(stanzas),
    )

    return DerivationResult(
        theme=theme,
        seed=actual_seed,
        title=title,
        poem=poem,
        stanzas=stanzas,
        stats=stats,
        steps=steps,
        tree=root,
    )
