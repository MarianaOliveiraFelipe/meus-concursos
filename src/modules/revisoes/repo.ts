import { useEffect } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Concurso, type Revisao } from '../../db/db'
import { hoje } from '../ciclo/repo'
import { caminho } from '../materias/conteudos'

export const PADRAO = [1, 7, 30]
export const LIMITE = 10

export function somarDias(data: string, n: number) {
  const d = new Date(data + 'T12:00')
  d.setDate(d.getDate() + n)
  return d.toLocaleDateString('sv')
}
const dias = (de: string, ate: string) => Math.round((Date.parse(ate) - Date.parse(de)) / 864e5)

/** Agenda uma matéria, conteúdo ou tópico. Reagendar substitui só o que ainda está pendente. */
export const agendar = (c: Concurso, tipo: 'materia' | 'topico', alvoId: number, inicio: string) =>
  db.transaction('rw', db.revisoes, async () => {
    await db.revisoes.where({ concursoId: c.id }).filter(r => r.tipo === tipo && r.alvoId === alvoId && !r.feitaEm).delete()
    await db.revisoes.bulkAdd((c.intervalos ?? PADRAO).map((n, i) => ({ concursoId: c.id, tipo, alvoId, etapa: i + 1, data: somarDias(inicio, n), feitaEm: '' })))
  })

/** Apaga agendamentos antigos de questões avulsas e de itens excluídos. */
const limpar = (concursoId: number) =>
  db.transaction('rw', db.revisoes, db.topicos, db.materias, async () => {
    const topicos = await db.topicos.where({ concursoId }).toArray()
    const materias = await db.materias.where({ concursoId }).toArray()
    await db.revisoes.where({ concursoId }).filter(r => !(r.tipo === 'materia' ? materias : r.tipo === 'topico' ? topicos : []).some(x => x.id === r.alvoId)).delete()
  })

export const concluir = (r: Revisao) =>
  db.transaction('rw', db.revisoes, async () => {
    const atraso = Math.max(0, dias(r.data, hoje()))
    const proximas = await db.revisoes.where({ concursoId: r.concursoId })
      .filter(x => x.tipo === r.tipo && x.alvoId === r.alvoId && x.etapa > r.etapa && !x.feitaEm).toArray()
    for (const p of proximas) await db.revisoes.update(p.id, { data: somarDias(p.data, atraso) })
    await db.revisoes.update(r.id, { feitaEm: hoje() })
  })

export function useRevisoes(c: Concurso) {
  useEffect(() => { limpar(c.id) }, [c.id])
  return useLiveQuery(async () => {
    const concursoId = c.id
    const revisoes = await db.revisoes.where({ concursoId }).toArray()
    const erros = await db.erros.where({ concursoId }).toArray()
    const topicos = await db.topicos.where({ concursoId }).toArray()
    const materias = await db.materias.where({ concursoId }).toArray()
    return revisoes.flatMap(r => {
      const topico = r.tipo === 'topico' ? topicos.find(t => t.id === r.alvoId) : undefined
      const materiaId = r.tipo === 'materia' ? r.alvoId : topico?.materiaId
      const materia = materias.find(m => m.id === materiaId)
      if (!materia) return []
      const ids = new Set(topicos.filter(t => t.id === topico?.id || t.paiId === topico?.id).map(t => t.id))
      const ligados = erros.filter(e => topico ? ids.has(e.topicoId ?? 0) : e.materiaId === materia.id)
      return [{ ...r, materiaId: materia.id, materia: materia.nome,
        titulo: topico ? caminho(topicos, topico.id) : materia.nome,
        nivel: !topico ? 'Matéria' : topico.paiId ? 'Tópico' : 'Conteúdo',
        detalhe: ligados.map(e => `• ${[e.identificador, e.enunciado, e.explicacao, e.revisao].filter(Boolean).join(' | ')}`).join('\n'),
        erros: ligados.length }]
    }).sort((a, b) => a.data.localeCompare(b.data))
  }, [c.id]) ?? []
}
export type Item = ReturnType<typeof useRevisoes>[number]
