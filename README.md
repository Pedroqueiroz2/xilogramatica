# Xilogramática

Gerador automático de literatura de cordel baseado em **Gramáticas Livres de Contexto (GLCs)**, desenvolvido para o **Projeto 02** da disciplina **Linguagens Formais e Computabilidade** (UFPB — Prof. Andrei Formiga).

## Sobre o Projeto

O **Xilogramática** aplica a geração de textos estruturados por meio de Gramáticas Livres de Contexto para compor folhetos de cordel completos. A gramática define tanto a macroestrutura narrativa (**Título**, **Apresentação**, **Conflito**, **Peleja** e **Desfecho**) quanto o esquema de rimas em **sextilha (`ABCBDB`)** e a composição hierárquica dos versos.

Formalmente, cada tema é modelado como uma 4-tupla $G = (V, \Sigma, R, S)$, onde:

- **$V$ (Não-terminais):** elementos narrativos, sextilhas por família de rima, versos composicionais e pools disjuntos de terminações de rima.
- **$\Sigma$ (Terminais):** fragmentos de versos, conectivos, palavras de rima e quebras de linha que compõem o folheto final.
- **$R$ (Produções):** regras de derivação modularizadas em arquivos `.bnf` (`grammar/base.bnf` + `grammar/temas/<tema>.bnf`).
- **$S$ (Símbolo inicial):** `<Cordel>`.

### Modelagem da Sextilha `ABCBDB` (100% em GLC)

Para garantir as rimas estritamente dentro do poder expressivo de uma GLC (sem validação pós-geração) e evitar a repetição da mesma palavra rimada na estrofe, cada ato seleciona uma entre **6 famílias de rima** (`-AO`, `-AR`, `-OR`, `-IA`, `-ER`, `-ADO`) usando slots disjuntos (`B1`, `B2`, `B3`):

```bnf
<Cordel>       ::= <Titulo> "\n\n" <Apresentacao> "\n\n" <Conflito> "\n\n" <Peleja> "\n\n" <Desfecho>
<Apresentacao> ::= <Apres_Sextilha_AO> | <Apres_Sextilha_AR> | <Apres_Sextilha_OR>
                 | <Apres_Sextilha_IA> | <Apres_Sextilha_ER> | <Apres_Sextilha_ADO>

<Apres_Sextilha_AO> ::= <Abertura_Cordel> "\n"
                        <Apres_B1_AO>     "\n"
                        <Apres_C>         "\n"
                        <Apres_B2_AO>     "\n"
                        <Apres_D>         "\n"
                        <Apres_B3_AO>
```

## Funcionalidades

- **Geração determinística por `seed`:** derivação aleatória mais à esquerda a partir de `<Cordel>` com reprodução exata de qualquer folheto pela semente.
- **4 temas narrativos completos:** **Sertão**, **Folclore**, **Cotidiano** e **Tecnologia**, com versos composicionais em múltiplos níveis de derivação.
- **Parser BNF modular e validador formal:** suporte a `@include`, `@meta`, comentários `#`, produções multi-linha e detecção de símbolos indefinidos, produções vazias e ciclos sem caso base / símbolos improdutivos (além de proteção `max_depth` em tempo de execução).
- **Interface web em estética de cordel/xilogravura** com 4 abas integradas:
  - **Folheto:** leitura do cordel gerado, seleção de tema e `seed`, botão de copiar texto e modo de impressão/PDF (`@media print`).
  - **Passo a Passo:** player interativo da derivação (`Primeiro`, `Anterior`, `Play/Pause`, `Próximo`, `Último`, velocidade, slider, lista e filtro por não-terminal).
  - **Árvore de Derivação:** visualização hierárquica interativa com zoom, pan, colapso de subárvores e painel de inspeção de cada nó.
  - **Gramática Formal:** inspeção de $G = (V, \Sigma, R, S)$, status do validador e busca interativa pelas produções $R$.

## Estrutura do Repositório

```text
xilogramatica/
├── grammar/
│   ├── base.bnf                 # Macroestrutura, 6 famílias de rima e sextilhas ABCBDB
│   └── temas/
│       ├── sertao.bnf           # Tema Sertão
│       ├── folclore.bnf         # Tema Folclore
│       ├── cotidiano.bnf        # Tema Cotidiano
│       └── tecnologia.bnf       # Tema Tecnologia
├── src/
│   ├── models.py                # 4-tupla G = (V, Sigma, R, S) e modelos de derivação
│   ├── parser.py                # Parser BNF modular (@include, @meta, multi-linha)
│   ├── validator.py             # Validador de GLC (ponto fixo de produtividade e alcançabilidade)
│   ├── generator.py             # Motor de derivação à esquerda (steps, tree, seed, max_depth)
│   └── api.py                   # API REST em FastAPI
├── tests/
│   ├── test_parser_validator.py # Testes do parser e validador
│   ├── test_generator_api.py    # Testes do motor de derivação e endpoints FastAPI
│   ├── test_grammar_base.py     # Testes da base.bnf e do tema sertao
│   └── test_grammar_corpus.py   # Testes de integridade dos 4 temas
├── frontend/                    # Aplicação React + Vite + TypeScript
│   ├── src/
│   │   ├── components/          # Folheto, controles, player passo a passo, árvore e gramática
│   │   ├── views/               # Abas principais da aplicação
│   │   ├── services/            # Cliente HTTP da API FastAPI
│   │   ├── context/             # Estado compartilhado do cordel
│   │   ├── types/               # Tipagens TypeScript do contrato JSON
│   │   └── mocks/               # Fixtures opcionais de desenvolvimento
│   ├── .env.example
│   └── package.json
├── pyproject.toml
├── requirements.txt
└── README.md
```

## Endpoints da API (FastAPI)

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/api/health` | Verificação de disponibilidade da API |
| `GET` | `/api/themes` | Lista os temas disponíveis em `grammar/temas/` (`id`, `name`, `description`) |
| `POST` | `/api/generate` | Gera um cordel (`theme`, `seed` e `max_depth` opcionais) retornando poema, estrofes, `stats`, `steps` e `tree` |
| `GET` | `/api/grammar/{theme}` | Retorna a definição formal $G = (V, \Sigma, R, S)$, produções e relatório do validador |

## Como Executar

### Pré-requisitos

- **Python 3.10+**
- **Node.js 20+** e **npm**

### 1. Clone o repositório

```bash
git clone https://github.com/Pedroqueiroz2/xilogramatica.git
cd xilogramatica
```

### 2. Backend (Python + FastAPI)

Crie e ative o ambiente virtual, instale as dependências e inicie o servidor:

**Windows (PowerShell):**
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn src.api:app --reload
```

**Linux / macOS:**
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn src.api:app --reload
```

A API ficará disponível em `http://localhost:8000` (documentação Swagger em `http://localhost:8000/docs`).

### 3. Frontend (React + Vite + TypeScript)

Em outro terminal, a partir da raiz do projeto:

```bash
cd frontend
npm install
npm run dev
```

A interface web ficará disponível em `http://localhost:5173`, conectada por padrão à API em `http://localhost:8000`.

> Caso queira customizar a URL da API ou testar com dados mockados sem subir o backend, copie `frontend/.env.example` para `frontend/.env.local` e ajuste `VITE_API_URL` / `VITE_USE_MOCK`.

## Como Rodar os Testes

### Backend e integridade das gramáticas (`pytest`)

Com o ambiente virtual ativado na raiz do projeto:

```bash
pytest
```

### Frontend (`vitest` e build de produção)

Dentro da pasta `frontend/`:

```bash
npm test
npm run build
```

## Integrantes do Grupo

- **André N** ([@AndrewNha](https://github.com/AndrewNha)) — Corpus dos temas (`folclore`, `cotidiano`, `tecnologia`) e testes de integridade
- **Filipe Queiroga** ([@Filipejqueiroga](https://github.com/Filipejqueiroga)) — Setup do frontend, identidade visual de cordel/xilogravura, aba Folheto e exportação/impressão
- **Guilherme Gomes** ([@GuiGomesD](https://github.com/GuiGomesD)) — Abas de inspeção formal (Passo a Passo, Árvore de Derivação interativa e Gramática Formal)
- **Pedro Henrique** ([@Pedroqueiroz2](https://github.com/Pedroqueiroz2)) — Parser BNF modular, validador de GLC, motor de derivação, API FastAPI, `base.bnf` e tema `sertao`

## Vídeo de Apresentação

- Link do vídeo: `[Inserir link aqui]`
