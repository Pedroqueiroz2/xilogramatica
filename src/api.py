"""API REST em FastAPI para geração e inspeção de cordéis por GLC."""

from __future__ import annotations

import os
import re
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from src.generator import generate_cordel
from src.models import (
    BNFSyntaxError,
    Grammar,
    GrammarValidationError,
    MaxDepthExceededError,
)
from src.parser import parse_bnf_file, parse_bnf_files
from src.validator import validate_grammar

DEFAULT_GRAMMAR_DIR = Path(__file__).resolve().parent.parent / "grammar"
_THEME_ID_RE = re.compile(r"^[A-Za-z0-9_-]+$")
_TERMINALS_SAMPLE_LIMIT = 30


class ThemeInfo(BaseModel):
    id: str
    name: str
    description: str


class GenerateRequest(BaseModel):
    theme: str = Field(..., min_length=1, description="Identificador do tema (ex.: sertao).")
    seed: int | None = Field(default=None, description="Semente opcional para reprodutibilidade.")
    max_depth: int = Field(
        default=50,
        ge=1,
        le=500,
        description="Profundidade máxima permitida durante a derivação.",
    )


def _get_cors_origins() -> list[str]:
    origins = ["http://localhost:5173", "http://127.0.0.1:5173"]
    extra = os.getenv("CORS_ORIGINS", "")
    if extra:
        for item in extra.split(","):
            cleaned = item.strip()
            if cleaned and cleaned not in origins:
                origins.append(cleaned)
    return origins


def _load_theme_grammar(theme: str, grammar_dir: Path) -> Grammar:
    if not _THEME_ID_RE.match(theme):
        raise HTTPException(status_code=404, detail=f"Tema '{theme}' não encontrado.")

    theme_path = grammar_dir / "temas" / f"{theme}.bnf"
    if not theme_path.is_file():
        raise HTTPException(status_code=404, detail=f"Tema '{theme}' não encontrado.")

    base_path = grammar_dir / "base.bnf"
    try:
        if base_path.is_file():
            return parse_bnf_files([base_path, theme_path])
        return parse_bnf_file(theme_path)
    except BNFSyntaxError as exc:
        raise HTTPException(status_code=422, detail=f"Erro de sintaxe na gramática: {exc}") from exc


def _discover_themes(grammar_dir: Path) -> list[ThemeInfo]:
    temas_dir = grammar_dir / "temas"
    if not temas_dir.is_dir():
        return []

    themes: list[ThemeInfo] = []
    for bnf_file in sorted(temas_dir.glob("*.bnf")):
        theme_id = bnf_file.stem
        name = theme_id.capitalize()
        description = f"Tema de cordel: {name}"
        try:
            grammar = _load_theme_grammar(theme_id, grammar_dir)
            name = grammar.metadata.get("name", name)
            description = grammar.metadata.get("description", description)
        except HTTPException:
            pass
        themes.append(ThemeInfo(id=theme_id, name=name, description=description))

    return themes


def create_app(grammar_dir: Path | None = None) -> FastAPI:
    """Cria e configura a instância da aplicação FastAPI."""
    resolved_grammar_dir = Path(grammar_dir) if grammar_dir is not None else DEFAULT_GRAMMAR_DIR

    application = FastAPI(
        title="Xilogramática API",
        description=(
            "API REST do gerador automático de literatura de cordel baseado em "
            "Gramáticas Livres de Contexto G = (V, Sigma, R, S)."
        ),
        version="0.1.0",
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=_get_cors_origins(),
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @application.get("/api/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    @application.get("/api/themes", response_model=list[ThemeInfo])
    def list_themes() -> list[ThemeInfo]:
        return _discover_themes(resolved_grammar_dir)

    @application.post("/api/generate")
    def generate(request: GenerateRequest) -> dict[str, Any]:
        grammar = _load_theme_grammar(request.theme, resolved_grammar_dir)
        try:
            result = generate_cordel(
                grammar=grammar,
                theme=request.theme,
                seed=request.seed,
                max_depth=request.max_depth,
                validate=True,
            )
        except GrammarValidationError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc
        except MaxDepthExceededError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc

        return result.to_dict()

    @application.get("/api/grammar/{theme}")
    def get_grammar(theme: str) -> dict[str, Any]:
        grammar = _load_theme_grammar(theme, resolved_grammar_dir)
        report = validate_grammar(grammar)

        readable_terminals = [t for t in grammar.terminals if t.strip()]
        terminals_sample = (
            readable_terminals[:_TERMINALS_SAMPLE_LIMIT]
            if readable_terminals
            else grammar.terminals[:_TERMINALS_SAMPLE_LIMIT]
        )

        productions_payload = [
            {
                "lhs": lhs,
                "alternatives": [[sym.value for sym in alt] for alt in alternatives],
            }
            for lhs, alternatives in grammar.productions.items()
        ]

        return {
            "theme": theme,
            "start_symbol": grammar.start_symbol,
            "non_terminals": grammar.non_terminals,
            "terminals_count": len(grammar.terminals),
            "terminals_sample": terminals_sample,
            "productions": productions_payload,
            "validation": report.to_dict(),
        }

    return application


app = create_app()
