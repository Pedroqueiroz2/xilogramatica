"""Modelos formais de Gramática Livre de Contexto G = (V, Sigma, R, S) e estruturas de derivação."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Sequence


def escape_terminal(text: str) -> str:
    """Formata um símbolo terminal como literal BNF entre aspas duplas."""
    escaped = (
        text.replace("\\", "\\\\")
        .replace('"', '\\"')
        .replace("\n", "\\n")
        .replace("\t", "\\t")
        .replace("\r", "\\r")
    )
    return f'"{escaped}"'


@dataclass(frozen=True)
class Symbol:
    """Representa um símbolo da gramática (terminal ou não-terminal)."""

    value: str
    is_terminal: bool

    @property
    def is_non_terminal(self) -> bool:
        return not self.is_terminal

    def format_bnf(self) -> str:
        """Retorna a representação BNF do símbolo."""
        if self.is_terminal:
            return escape_terminal(self.value)
        return self.value


def non_terminal(name: str) -> Symbol:
    """Cria um símbolo não-terminal (ex.: '<Cordel>')."""
    return Symbol(value=name, is_terminal=False)


def terminal(text: str) -> Symbol:
    """Cria um símbolo terminal (texto literal)."""
    return Symbol(value=text, is_terminal=True)


def format_production(lhs: str, alternative: Sequence[Symbol]) -> str:
    """Formata uma regra de produção específica no estilo 'LHS ::= RHS'."""
    rhs = " ".join(symbol.format_bnf() for symbol in alternative)
    return f"{lhs} ::= {rhs}"


@dataclass
class Grammar:
    """Representação formal da 4-tupla G = (V, Sigma, R, S)."""

    non_terminals: list[str]
    terminals: list[str]
    productions: dict[str, list[list[Symbol]]]
    start_symbol: str = "<Cordel>"
    metadata: dict[str, str] = field(default_factory=dict)

    @property
    def V(self) -> list[str]:
        """Conjunto ordenado de não-terminais V."""
        return self.non_terminals

    @property
    def Sigma(self) -> list[str]:
        """Conjunto ordenado de terminais Sigma."""
        return self.terminals

    @property
    def R(self) -> dict[str, list[list[Symbol]]]:
        """Mapeamento de produções R (lhs -> alternativas)."""
        return self.productions

    @property
    def S(self) -> str:
        """Símbolo inicial S."""
        return self.start_symbol


@dataclass
class ValidationReport:
    """Relatório estruturado do validador de GLC."""

    valid: bool
    errors: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)

    def to_dict(self) -> dict[str, Any]:
        return {
            "valid": self.valid,
            "errors": list(self.errors),
            "warnings": list(self.warnings),
        }


@dataclass
class DerivationStep:
    """Registra um passo individual da derivação mais à esquerda."""

    step: int
    non_terminal: str
    production: str
    sentential_form: list[str]
    expanded_index: int

    def to_dict(self) -> dict[str, Any]:
        return {
            "step": self.step,
            "non_terminal": self.non_terminal,
            "production": self.production,
            "sentential_form": list(self.sentential_form),
            "expanded_index": self.expanded_index,
        }


@dataclass
class TreeNode:
    """Nó da árvore de derivação gerada pela GLC."""

    id: str
    symbol: str
    is_terminal: bool
    rule_applied: str | None = None
    children: list[TreeNode] = field(default_factory=list)

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "symbol": self.symbol,
            "is_terminal": self.is_terminal,
            "rule_applied": self.rule_applied,
            "children": [child.to_dict() for child in self.children],
        }


@dataclass
class DerivationStats:
    """Métricas resumidas da derivação de um cordel."""

    total_steps: int
    max_depth_reached: int
    stanza_count: int

    def to_dict(self) -> dict[str, int]:
        return {
            "total_steps": self.total_steps,
            "max_depth_reached": self.max_depth_reached,
            "stanza_count": self.stanza_count,
        }


@dataclass
class DerivationResult:
    """Resultado completo da geração de um folheto de cordel."""

    theme: str
    seed: int
    title: str
    poem: str
    stanzas: list[list[str]]
    stats: DerivationStats
    steps: list[DerivationStep]
    tree: TreeNode

    def to_dict(self) -> dict[str, Any]:
        return {
            "theme": self.theme,
            "seed": self.seed,
            "title": self.title,
            "poem": self.poem,
            "stanzas": [list(stanza) for stanza in self.stanzas],
            "stats": self.stats.to_dict(),
            "steps": [step.to_dict() for step in self.steps],
            "tree": self.tree.to_dict(),
        }


class XilogramaticaError(Exception):
    """Exceção base do projeto Xilogramática."""


class BNFSyntaxError(XilogramaticaError):
    """Erro de sintaxe durante o parsing de arquivos .bnf."""

    def __init__(self, detail: str, filename: str = "<string>", line_number: int = 1) -> None:
        self.detail = detail
        self.filename = filename
        self.line_number = line_number
        super().__init__(f"{filename}:{line_number}: {detail}")


class GrammarValidationError(XilogramaticaError):
    """Erro lançado quando uma gramática inválida é usada na derivação."""

    def __init__(self, report: ValidationReport) -> None:
        self.report = report
        summary = "; ".join(report.errors) if report.errors else "Gramática inválida."
        super().__init__(f"Gramática inválida: {summary}")


class MaxDepthExceededError(XilogramaticaError):
    """Erro lançado quando a derivação excede o limite configurado de profundidade."""

    def __init__(self, max_depth: int, symbol: str) -> None:
        self.max_depth = max_depth
        self.symbol = symbol
        super().__init__(
            f"Limite máximo de profundidade ({max_depth}) excedido ao expandir {symbol}."
        )
