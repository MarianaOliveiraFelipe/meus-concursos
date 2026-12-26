import { db, type Concurso } from '../../db/db'
import { Backup } from '../backup/Backup'
import { campo, cartao, confirmar, link, pedir } from '../../shared/ui'
import { copiarMaterias, excluirConcurso } from './repo'

export const Arquivados = ({ concursos }: { concursos: Concurso[] }) => <>
  {concursos.filter(c => c.arquivado).map(c => (
    <p key={c.id} className="flex items-center gap-3 text-sm text-suave">{c.nome} (arquivado)
      <button className={link} onClick={() => db.concursos.update(c.id, { arquivado: false })}>Restaurar</button></p>
  ))}
</>

export function Ajustes({ atual, concursos }: { atual: Concurso; concursos: Concurso[] }) {
  return (
    <>
      <section className={cartao + ' space-y-3'}>
        <h2 className="font-semibold">{atual.nome}</h2>
        {concursos.length > 1 && (
          <div className="flex"><select className={campo} value="" aria-label="Copiar matérias de outro concurso" onChange={e => copiarMaterias(Number(e.target.value), atual.id)}>
            <option value="" disabled>Copiar matérias de outro concurso</option>
            {concursos.filter(c => c.id !== atual.id).map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select></div>
        )}
        <div className="flex flex-wrap gap-2">
          <button className={link} onClick={async () => { const n = await pedir('Nome do concurso', atual.nome); if (n) db.concursos.update(atual.id, { nome: n }) }}>Renomear</button>
          <button className={link} onClick={() => db.concursos.update(atual.id, { arquivado: true })}>Arquivar</button>
          <button className={link + ' text-red-600'} onClick={async () => { if (await confirmar(`Excluir "${atual.nome}" e todo o conteúdo dele?`)) excluirConcurso(atual.id) }}>Excluir concurso</button>
        </div>
      </section>
      <Arquivados concursos={concursos} />
      <Backup />
    </>
  )
}
