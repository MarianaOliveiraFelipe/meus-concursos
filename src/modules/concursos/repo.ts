import { db } from '../../db/db'

export const criarConcurso = (nome: string) => db.concursos.add({ nome, arquivado: false })

export const excluirConcurso = (id: number) =>
  db.transaction('rw', db.tables, async () => {
    await db.topicos.where({ concursoId: id }).delete()
    await db.materias.where({ concursoId: id }).delete()
    await db.ciclo.where({ concursoId: id }).delete()
    await db.tarefas.where({ concursoId: id }).delete()
    await db.registros.where({ concursoId: id }).delete()
    await db.erros.where({ concursoId: id }).delete()
    await db.revisoes.where({ concursoId: id }).delete()
    await db.concursos.delete(id)
  })

/** Copia matérias e tópicos; ignora matérias que já existem no destino. */
export const copiarMaterias = (origem: number, destino: number) =>
  db.transaction('rw', db.materias, db.topicos, async () => {
    const atuais = await db.materias.where({ concursoId: destino }).toArray()
    const nomes = new Set(atuais.map(m => m.nome.toLowerCase()))
    for (const m of await db.materias.where({ concursoId: origem }).toArray()) {
      if (nomes.has(m.nome.toLowerCase())) continue
      const materiaId = await db.materias.add({ concursoId: destino, nome: m.nome })
      const topicos = await db.topicos.where({ materiaId: m.id }).toArray()
      const novos = new Map<number, number>()
      for (const t of [...topicos.filter(t => !t.paiId), ...topicos.filter(t => t.paiId)])
        novos.set(t.id, (await db.topicos.add({ concursoId: destino, materiaId: materiaId!, nome: t.nome, paiId: t.paiId && novos.get(t.paiId) }))!)
    }
  })
