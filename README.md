# xilogramatica

Gerador automático de literatura de cordel baseado em **Gramáticas Livres de Contexto (GLCs)**, desenvolvido para o **Projeto 02** da disciplina **Linguagens Formais e Computabilidade** (UFPB — Prof. Andrei Formiga).

## Sobre o Projeto

O projeto aplica o conceito de geração de textos estruturados por meio de Gramáticas Livres de Contexto para compor folhetos de cordel completos. A gramática define tanto a macroestrutura narrativa (título, apresentação, conflito, peleja e desfecho) quanto o esquema de rimas das estrofes.

Formalmente, a gramática é definida pela 4-tupla $G = (V, \Sigma, R, S)$, onde:

- **$V$ (Não-terminais):** elementos estruturais da narrativa e famílias de versos agrupadas por terminação de rima.
- **$\Sigma$ (Terminais):** versos, conectivos e pontuação que compõem o poema final.
- **$R$ (Produções):** regras de derivação que expandem a estrutura do cordel.
- **$S$ (Símbolo inicial):** `<Cordel>`.

### Exemplo de Modelagem (Sextilha `ABCBDB`)

Para manter as rimas estritamente dentro do poder expressivo de uma GLC (sem validação pós-geração), as estrofes são parametrizadas por famílias de terminações:

```bnf
<Cordel>       ::= <Titulo> "\n\n" <Apresentacao> "\n\n" <Conflito> "\n\n" <Desfecho>
<Apresentacao> ::= <Sextilha_AO> | <Sextilha_AR> | <Sextilha_OR>

<Sextilha_AO>  ::= <Verso_Livre> "\n"
                   <Verso_AO>    "\n"
                   <Verso_Livre> "\n"
                   <Verso_AO>    "\n"
                   <Verso_Livre> "\n"
                   <Verso_AO>
```

## Funcionalidades

- Geração aleatória de folhetos de cordel a partir de derivações da GLC.
- Suporte a diferentes temas narrativos (ex.: sertão, folclore, cotidiano, tecnologia).
- Validador de gramática com proteção contra recursão infinita.
- Modo de inspeção para visualizar o passo a passo (ou árvore) de derivação do poema gerado.

## Estrutura do Repositório

```text
folheto-livre/
├── grammar/        # Definições da GLC (regras de produção e banco de versos)
├── src/            # Motor de parsing, validação e derivação
├── tests/          # Testes automatizados de derivação e integridade da gramática
└── README.md
```

## Como Executar

1. Clone o repositório:

```bash
git clone [https://github.com/SEU-USUARIO/folheto-livre.git](https://github.com/SEU-USUARIO/folheto-livre.git)
cd folheto-livre
```

2. Instale as dependências:

```bash
# Exemplo (ajuste conforme a stack escolhida):
# pip install -r requirements.txt
# npm install
```

3. Execute o gerador:

```bash
# Exemplo:
# python src/main.py
# npm run dev
```

## Vídeo de Apresentação

- Link do vídeo: `[Inserir link aqui]`
