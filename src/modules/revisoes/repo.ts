import { useEffect } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Concurso, type Revisao } from '../../db/db'
import { caminho } from '../materias/conteudos'
import { hoje } from '../ciclo/repo'

export const PADRAO = [1, 7, 30]
export const LIMITE = 10

export function somarDias(data: string, n: number) {
  const d = new Date(data + 'T12:00')
  d.setDate(d.getDate() + n)
  return d.toLocaleDateString('sv')
}
const dias = (de: string, ate: string) => Math.round((Date.parse(ate) - Date.parse(de)) / 864e5)

export const agendar = (c: Concurso, tipo: Revisao['tipo'], alvoId: number, inicio: string) =>
  db.revisoes.bulkAdd((c.intervalos ?? PADRAO).map((n, i) => ({ concursoId: c.id, tipo, alvoId, etapa: i + 1, data: somarDias(inicio, n), feitaEm: '' })))

/** Agenda erros novos e apaga revisões de tópicos ou erros excluídos. */
const sincronizar = (c: Concurso) =>
  db.transaction('rw', db.revisoes, db.erros, db.topicos, async () => {
    const revisoes = await db.revisoes.where({ concursoId: c.id }).toArray()
    const erros = await db.erros.where({ concursoId: c.id }).toArray()
    const topicos = await db.topicos.where({ concursoId: c.id }).toArray()
    const existe = (r: Revisao) => (r.tipo === 'erro' ? erros : topicos).some(x => x.id === r.alvoId)
    await db.revisoes.bulkDelete(revisoes.filter(r => !existe(r)).map(r => r.id))
    for (const e of erros)
      if (!revisoes.some(r => r.tipo === 'erro' && r.alvoId === e.id)) await agendar(c, 'erro', e.id, e.criadoEm)
  })

/** Conclui a revisão; se atrasou, empurra as próximas etapas pelo mesmo número de dias. */
export const concluir = (r: Revisao) =>
  db.transaction('rw', db.revisoes, async () => {
    const atraso = Math.max(0, dias(r.data, hoje()))
    const proximas = (await db.revisoes.where({ concursoId: r.concursoId }).toArray())
      .filter(x => x.tipo === r.tipo && x.alvoId === r.alvoId && x.etapa > r.etapa && !x.feitaEm)
    for (const p of proximas) await db.revisoes.update(p.id, { data: somarDias(p.data, atraso) })
    await db.revisoes.update(r.id, { feitaEm: hoje() })
  })

export function useRevisoes(c: Concurso) {
  useEffect(() => { sincronizar(c) }, [c.id])
  return useLiveQuery(async () => {
    const [revisoes, erros, topicos, materias] = await Promise.all(
      [db.revisoes, db.erros, db.topicos, db.materias].map(t => (t as typeof db.revisoes).where({ concursoId: c.id }).toArray())) as any[]
    return (revisoes as Revisao[]).flatMap(r => {
      const alvo = (r.tipo === 'erro' ? erros : topicos).find((x: any) => x.id === r.alvoId)
      if (!alvo) return []
      return [{ ...r,
        materiaId: alvo.materiaId as number,
        topicoId: (r.tipo === 'erro' ? alvo.topicoId : alvo.id) as number | undefined,
        conteudo: caminho(topicos, r.tipo === 'erro' ? alvo.topicoId : alvo.id),
        materia: (materias.find((m: any) => m.id === alvo.materiaId)?.nome ?? '') as string,
        titulo: (r.tipo === 'erro' ? alvo.identificador || alvo.enunciado.slice(0, 60) || 'Erro sem título' : caminho(topicos, alvo.id)) as string,
        detalhe: (r.tipo === 'erro' ? [alvo.enunciado, alvo.explicacao, alvo.revisao].filter(Boolean).join('\n\n') : '') as string }]
    }).sort((a, b) => a.data.localeCompare(b.data))
  }, [c.id]) ?? []
}
export type Item = ReturnType<typeof useRevisoes>[number]
