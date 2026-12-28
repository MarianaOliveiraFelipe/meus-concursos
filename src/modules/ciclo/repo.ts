import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Concurso } from '../../db/db'

export const hoje = () => new Date().toLocaleDateString('sv')

export function useCiclo(concurso: Concurso) {
  const dados = useLiveQuery(async () => ({
    blocos: (await db.ciclo.where({ concursoId: concurso.id }).toArray()).sort((a, b) => a.ordem - b.ordem),
    materias: await db.materias.where({ concursoId: concurso.id }).toArray(),
  }), [concurso.id])
  const blocos = dados?.blocos ?? []
  const materias = dados?.materias ?? []
  const nome = (id: number) => materias.find(m => m.id === id)?.nome ?? ''
  const atual = blocos.find(b => b.id === concurso.cicloAtual) ?? blocos[0]
  return { blocos, materias, nome, atual }
}

/** Passa ao próximo bloco. Com registro, anota o bloco atual como feito hoje. */
export const avancar = (concursoId: number, registro?: { texto: string; materiaId: number; minutos: number }) =>
  db.transaction('rw', db.concursos, db.ciclo, db.tarefas, async () => {
    const blocos = (await db.ciclo.where({ concursoId }).toArray()).sort((a, b) => a.ordem - b.ordem)
    if (!blocos.length) return
    const concurso = await db.concursos.get(concursoId)
    const i = Math.max(0, blocos.findIndex(b => b.id === concurso?.cicloAtual))
    if (registro) await db.tarefas.add({ concursoId, data: hoje(), feita: 1, ...registro })
    await db.concursos.update(concursoId, { cicloAtual: blocos[(i + 1) % blocos.length].id })
  })
