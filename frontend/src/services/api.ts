import type { GenerateRequest, GenerateResponse, GrammarInfo, Theme } from '../types/cordel'

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/+$/, '')
const TIMEOUT_MS = 15_000

export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

/** Erro com mensagem pronta para exibir ao usuário. */
export class ApiError extends Error {
  /** Código HTTP, ou `null` quando a API nem chegou a responder. */
  readonly status: number | null

  constructor(message: string, status: number | null = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

/** O FastAPI devolve `detail` como texto nos erros da aplicação e como lista nos de validação. */
async function readDetail(response: Response): Promise<string | null> {
  try {
    const body: unknown = await response.json()
    if (body && typeof body === 'object' && 'detail' in body && typeof body.detail === 'string') {
      return body.detail
    }
  } catch {
    // Corpo vazio ou que não é JSON: vale a mensagem genérica.
  }
  return null
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch {
    throw new ApiError(
      `A API não respondeu em ${API_URL}. Confira se o servidor está rodando e tente de novo.`,
    )
  }

  if (!response.ok) {
    const detail = await readDetail(response)
    throw new ApiError(detail ?? `A API respondeu com o erro ${response.status}.`, response.status)
  }

  try {
    return (await response.json()) as T
  } catch {
    throw new ApiError('A API devolveu uma resposta que não é JSON.', response.status)
  }
}

// O import dinâmico mantém os dados de exemplo fora do pacote principal.
const loadMocks = () => import('../mocks/sampleCordel')

export async function fetchThemes(): Promise<Theme[]> {
  if (USE_MOCK) return (await loadMocks()).sampleThemes
  return request<Theme[]>('/api/themes')
}

export async function generateCordel(params: GenerateRequest): Promise<GenerateResponse> {
  if (USE_MOCK) return (await loadMocks()).mockGenerate(params)
  return request<GenerateResponse>('/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  })
}

export async function fetchGrammar(theme: string): Promise<GrammarInfo> {
  if (USE_MOCK) return (await loadMocks()).mockGrammar(theme)
  return request<GrammarInfo>(`/api/grammar/${encodeURIComponent(theme)}`)
}
