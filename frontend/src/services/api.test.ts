import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, fetchGrammar, fetchThemes, generateCordel } from './api'

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => vi.stubGlobal('fetch', fetchMock))
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.resetModules()
  fetchMock.mockReset()
})

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

describe('cliente da API', () => {
  it('busca os temas na URL padrão', async () => {
    const themes = [{ id: 'sertao', name: 'Sertão', description: '' }]
    fetchMock.mockResolvedValue(json(themes))

    await expect(fetchThemes()).resolves.toEqual(themes)
    expect(fetchMock.mock.calls[0][0]).toBe('http://localhost:8000/api/themes')
  })

  it('omite a seed do corpo quando ela não foi informada', async () => {
    fetchMock.mockResolvedValue(json({}))
    await generateCordel({ theme: 'sertao', seed: undefined })
    expect(fetchMock.mock.calls[0][1]?.body).toBe('{"theme":"sertao"}')
  })

  it('envia a seed zero', async () => {
    fetchMock.mockResolvedValue(json({}))
    await generateCordel({ theme: 'sertao', seed: 0 })
    expect(fetchMock.mock.calls[0][1]?.body).toBe('{"theme":"sertao","seed":0}')
  })

  it('explica quando a API está fora do ar', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
    const error = await fetchThemes().catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: null, message: expect.stringContaining('não respondeu') })
  })

  it('repassa o detalhe enviado pela API', async () => {
    fetchMock.mockResolvedValue(json({ detail: "Tema 'x' não encontrado." }, 404))
    await expect(fetchGrammar('x')).rejects.toMatchObject({
      status: 404,
      message: "Tema 'x' não encontrado.",
    })
  })

  it('usa mensagem genérica quando o detalhe é uma lista de validação', async () => {
    fetchMock.mockResolvedValue(json({ detail: [{ msg: 'invalid' }] }, 422))
    await expect(generateCordel({ theme: 'sertao' })).rejects.toThrow('A API respondeu com o erro 422.')
  })

  it('não chama a rede no modo mock', async () => {
    vi.stubEnv('VITE_USE_MOCK', 'true')
    vi.resetModules()
    const mocked = await import('./api')

    const cordel = await mocked.generateCordel({ theme: 'folclore', seed: 7 })
    expect(cordel).toMatchObject({ theme: 'folclore', seed: 7 })
    expect(await mocked.fetchThemes()).toHaveLength(4)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
