import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Concurso } from '../../db/db'
import { Adicionar, Icone, Ponto, cartao, confirmar, cor, pedir } from '../../shared/ui'
import { RevisoesHoje } from '../revisoes/RevisoesHoje'
import { caminho, useConteudos } from '../materias/conteudos'
import { Timer } from '../ciclo/Timer'
import { avancar, hoje, useCiclo } from '../ciclo/repo'

export function Hoje({ concurso }: { concurso: Concurso }) {
  const { blocos, atual, nome } = useCiclo(concurso)
  const dia = hoje()
  const conteudos = useConteudos(concurso.id)
  const tarefas = useLiveQuery(async () =>
    (await db.tarefas.where({ concursoId: concurso.id }).toArray()).filter(t => t.data === dia || !t.feita), [concurso.id, dia]) ?? []
  const feitas = tarefas.filter(t => t.feita).length
  const i = blocos.findIndex(b => b.id === atual?.id)
  const proximos = [...blocos.slice(i + 1), ...blocos.slice(0, i)].slice(0, 3)

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[3fr_2fr]">
      {atual ? (
        <section className={cartao + ' space-y-4 !p-7'} style={{ backgroundImage: `linear-gradient(135deg, color-mix(in srgb, ${cor(atual.materiaId)} 18%, transparent), transparent 65%)` }}>
          <p className="flex items-center gap-2 text-sm font-medium text-suave"><Ponto id={atual.materiaId} />Agora no ciclo</p>
          <p className="text-4xl font-extrabold tracking-tight">{nome(atual.materiaId)}</p>
          <p className="text-suave">{caminho(conteudos, atual.topicoId) && `${caminho(conteudos, atual.topicoId)}, `}{atual.minutos} minutos</p>
          <Timer key={`${atual.id}-${atual.minutos}`} chave={`timer-${atual.id}`} minutos={atual.minutos}
            onConcluir={min => avancar(concurso.id, { texto: `${nome(atual.materiaId)}, ${min} min`, materiaId: atual.materiaId, minutos: min })} onPular={() => avancar(concurso.id)} />
          {proximos.length > 0 && <div className="flex flex-wrap items-center gap-3 border-t border-borda pt-3 text-sm text-suave">
            <span>Depois:</span>
            {proximos.map(b => <span key={b.id} className="flex items-center gap-1.5"><Ponto id={b.materiaId} />{nome(b.materiaId)}</span>)}
          </div>}
        </section>
      ) : <p className={cartao + ' text-suave'}>Monte seu ciclo na seção Ciclo para ver a próxima matéria aqui.</p>}

      <section className={cartao + ' space-y-3'}>
        <div className="flex justify-between"><h2 className="font-semibold">Tarefas</h2><span className="rounded-full bg-acento/12 px-3 py-0.5 text-sm font-semibold text-acento">{feitas} de {tarefas.length}</span></div>
        <div className="h-1.5 overflow-hidden rounded-full bg-borda" role="progressbar" aria-label="Progresso das tarefas" aria-valuenow={feitas} aria-valuemax={tarefas.length}><div className="h-full bg-acento transition-all" style={{ width: `${tarefas.length ? (feitas / tarefas.length) * 100 : 0}%` }} /></div>
        <Adicionar rotulo="Nova tarefa" onAdd={texto => db.tarefas.add({ concursoId: concurso.id, data: dia, texto, feita: 0 })} />
        {tarefas.length === 0 && <p className="py-4 text-center text-sm text-suave">Nada por aqui. Adicione a primeira tarefa do dia.</p>}
        <ul>
          {tarefas.map(t => (
            <li key={t.id} className="flex items-center gap-3 border-t border-borda py-2">
              <input type="checkbox" className="size-5 accent-acento" checked={!!t.feita} aria-label={t.texto}
                onChange={() => db.tarefas.update(t.id, { feita: t.feita ? 0 : 1, data: dia })} />
              <span className={'flex-1 ' + (t.feita ? 'text-suave line-through' : '')}>{t.texto}</span>
              <Icone nome="editar" rotulo="Editar" onClick={async () => { const n = await pedir('Editar tarefa', t.texto); if (n) db.tarefas.update(t.id, { texto: n }) }} />
              <Icone nome="excluir" rotulo="Excluir" onClick={async () => { if (await confirmar('Excluir esta tarefa?')) db.tarefas.delete(t.id) }} />
            </li>
          ))}
        </ul>
      </section>
      <RevisoesHoje concurso={concurso} />
    </div>
  )
}
