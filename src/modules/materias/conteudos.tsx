import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Topico } from '../../db/db'
import { campo } from '../../shared/ui'

export const caminho = (lista: Topico[], id?: number) => {
  const item = lista.find(t => t.id === id)
  if (!item) return ''
  const pai = lista.find(t => t.id === item.paiId)
  return pai ? `${pai.nome} › ${item.nome}` : item.nome
}

export const useConteudos = (concursoId: number) =>
  useLiveQuery(() => db.topicos.where({ concursoId }).toArray(), [concursoId]) ?? []

export function SeletorConteudo({ lista, materiaId, valor, onChange }: { lista: Topico[]; materiaId: number; valor?: number; onChange: (id: number) => void }) {
  const daMateria = lista.filter(t => t.materiaId === materiaId)
  return (
    <select className={campo} value={valor || 0} disabled={!daMateria.length} onChange={e => onChange(Number(e.target.value))} aria-label="Conteúdo ou tópico">
      <option value={0}>{daMateria.length ? 'Conteúdo (opcional)' : 'Sem conteúdos'}</option>
      {daMateria.filter(t => !t.paiId).flatMap(c => [c, ...daMateria.filter(t => t.paiId === c.id)]).map(t =>
        <option key={t.id} value={t.id}>{caminho(lista, t.id)}</option>)}
    </select>
  )
}
