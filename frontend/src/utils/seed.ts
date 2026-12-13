/** Maior seed que a própria API sorteia. */
export const MAX_SEED = 2 ** 31 - 1

export type SeedResult = { ok: true; seed: number | undefined } | { ok: false; message: string }

/** Campo vazio é válido e significa "deixe a API sortear". */
export function parseSeed(input: string): SeedResult {
  const text = input.trim()
  if (text === '') return { ok: true, seed: undefined }
  const seed = Number(text)
  if (!/^\d+$/.test(text) || seed > MAX_SEED) {
    return { ok: false, message: `Use um número inteiro de 0 a ${MAX_SEED}, ou deixe em branco.` }
  }
  return { ok: true, seed }
}
