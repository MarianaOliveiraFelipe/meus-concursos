/** Resposta: A a E, ou "-" para em branco. No gabarito, "X" é questão anulada (conta como acerto). */
export const limparRespostas = (s: string) => s.toUpperCase().replace(/[^A-E-]/g, '')
export const limparGabarito = (s: string) => s.toUpperCase().replace(/[^A-EX-]/g, '')

export type Situacao = 'certa' | 'errada' | 'branca' | 'pendente'
export function situacao(resposta: string, gabarito?: string): Situacao {
  if (gabarito === 'X') return 'certa'
  if (resposta === '-') return 'branca'
  if (!gabarito || gabarito === '-') return 'pendente'
  return resposta === gabarito ? 'certa' : 'errada'
}

export function corrigir(respostas: string, gabarito: string) {
  const lista = [...respostas].map((r, i) => situacao(r, gabarito[i]))
  const contar = (s: Situacao) => lista.filter(x => x === s).length
  return { total: lista.length, certas: contar('certa'), erradas: contar('errada') }
}

export const aproveitamento = (certas: number, erradas: number) =>
  certas + erradas ? `${Math.round((certas / (certas + erradas)) * 100)}%` : 'sem correção'
